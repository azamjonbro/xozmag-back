const Product = require('../models/Product.model');
const Category = require('../models/Category.model');
const { resolvePrices, withDisplayPrice, legacyPrices } = require('../utils/productPrice');

function buildImageUrls(files) {
  const list = files?.images || files?.image || files;
  const arr = Array.isArray(list) ? list : list ? [list] : [];
  if (!arr.length) return [];
  return [
    {
      url: `/api/uploads/products/${arr[0].filename}`,
      alt: arr[0].originalname,
    },
  ];
}

async function createProduct(req, res, next) {
  try {
    const { name, category, stock, sold, isActive } = req.body;
    if (!name || !category) {
      return res.status(400).json({ message: 'Mahsulot nomi va kategoriya kerak' });
    }

    const prices = resolvePrices(req.body);
    if (prices.error) {
      return res.status(400).json({ message: prices.error });
    }

    const resolved = await resolveCategoryId(category);
    if (resolved.error) {
      return res.status(400).json({ message: resolved.error });
    }

    const images = buildImageUrls(req.files);
    if (!images.length) {
      return res.status(400).json({ message: 'Mahsulot rasmi kerak' });
    }

    const product = await Product.create({
      name,
      category: resolved.categoryId,
      costPrice: prices.costPrice,
      wholesalePrice: prices.wholesalePrice,
      retailPrice: prices.retailPrice,
      stock,
      sold,
      images,
      isActive: isActive !== undefined ? isActive === true || isActive === 'true' : true,
    });

    await product.populate('category', 'name image');
    res.status(201).json(withDisplayPrice(product, req.user?.customerType));
  } catch (error) {
    next(error);
  }
}

function trimProductForList(product, lite, customerType) {
  const doc = withDisplayPrice(product, customerType);
  if (lite && Array.isArray(doc.images) && doc.images.length > 1) {
    doc.images = doc.images.slice(0, 1);
  }
  return doc;
}

function buildProductListFilter(req) {
  const lite = req.query.lite === '1' || req.query.lite === 'true';
  const scope = req.query.scope;
  const isAdmin = req.user?.role === 'admin';

  if (scope === 'deleted' && isAdmin) {
    return { isDeleted: true };
  }

  if (isAdmin && !lite) {
    return { isDeleted: { $ne: true } };
  }

  return {
    isActive: { $ne: false },
    isDeleted: { $ne: true },
  };
}

async function getProducts(req, res) {
  try {
    const lite = req.query.lite === '1' || req.query.lite === 'true';
    const filter = buildProductListFilter(req);

    if (req.query.category) {
      filter.category = req.query.category;
    }

    const customerType = req.user?.role === 'user' ? req.user.customerType : null;

    let query = Product.find(filter)
      .populate('category', lite ? 'name image' : 'name image slug')
      .sort({ createdAt: -1 });

    if (lite) {
      query = query
        .select('name category costPrice wholesalePrice retailPrice stock sold images isActive createdAt')
        .lean();
    }

    const products = await query;
    const payload = products.map((p) => {
      const normalized = legacyPrices(p);
      return lite ? trimProductForList(normalized, lite, customerType) : normalized;
    });
    res.json(payload);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Mahsulotlar olinmadi' });
  }
}

async function getProductById(req, res) {
  try {
    const product = await Product.findById(req.params.id).populate('category', 'name image');
    if (!product) {
      return res.status(404).json({ message: 'Mahsulot topilmadi' });
    }
    const isAdmin = req.user?.role === 'admin';
    if (!isAdmin && (product.isDeleted || product.isActive === false)) {
      return res.status(404).json({ message: 'Mahsulot topilmadi' });
    }
    const customerType = req.user?.role === 'user' ? req.user.customerType : null;
    res.json(withDisplayPrice(product, customerType));
  } catch (error) {
    res.status(500).json({ message: error.message || 'Mahsulot olinmadi' });
  }
}

async function resolveCategoryId(category) {
  let categoryId = category;
  if (typeof category === 'string' && !category.match(/^[0-9a-fA-F]{24}$/)) {
    const categoryDoc = await Category.findOne({ name: category });
    if (!categoryDoc) return { error: 'Kategoriya topilmadi' };
    if (!categoryDoc.isActive) return { error: 'Kategoriya faol emas' };
    categoryId = categoryDoc._id;
  } else {
    const categoryDoc = await Category.findById(categoryId);
    if (!categoryDoc) return { error: 'Kategoriya topilmadi' };
    if (!categoryDoc.isActive) return { error: 'Kategoriya faol emas' };
  }
  return { categoryId };
}

async function updateProduct(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Mahsulot topilmadi' });
    }
    if (product.isDeleted) {
      return res.status(400).json({ message: 'O\'chirilgan mahsulotni tahrirlab bo\'lmaydi. Avval qaytaring.' });
    }

    const { name, category, stock, sold, isActive } = req.body;

    if (category) {
      const resolved = await resolveCategoryId(category);
      if (resolved.error) {
        return res.status(400).json({ message: resolved.error });
      }
      product.category = resolved.categoryId;
    }

    if (name !== undefined) product.name = name;
    if (stock !== undefined) product.stock = Number(stock);
    if (sold !== undefined) product.sold = Number(sold);
    if (isActive !== undefined) {
      product.isActive = isActive === true || isActive === 'true';
    }

    if (
      req.body.costPrice !== undefined ||
      req.body.wholesalePrice !== undefined ||
      req.body.retailPrice !== undefined
    ) {
      const prices = resolvePrices({
        costPrice: req.body.costPrice ?? product.costPrice,
        wholesalePrice: req.body.wholesalePrice ?? product.wholesalePrice,
        retailPrice: req.body.retailPrice ?? product.retailPrice,
      });
      if (prices.error) {
        return res.status(400).json({ message: prices.error });
      }
      product.costPrice = prices.costPrice;
      product.wholesalePrice = prices.wholesalePrice;
      product.retailPrice = prices.retailPrice;
    }

    const newImages = buildImageUrls(req.files);
    if (newImages.length) {
      product.images = newImages;
    }

    await product.save();
    await product.populate('category', 'name image');
    res.json(withDisplayPrice(product, req.user?.customerType));
  } catch (error) {
    next(error);
  }
}

async function deleteProduct(req, res) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Mahsulot topilmadi' });
    }
    if (product.isDeleted) {
      return res.status(400).json({ message: 'Mahsulot allaqachon o\'chirilgan' });
    }
    product.isDeleted = true;
    product.deletedAt = new Date();
    product.isActive = false;
    await product.save();
    await product.populate('category', 'name image');
    res.json({ message: 'Mahsulot o\'chirildi', product });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Mahsulot o\'chirilmadi' });
  }
}

async function restoreProduct(req, res) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Mahsulot topilmadi' });
    }
    if (!product.isDeleted) {
      return res.status(400).json({ message: 'Mahsulot o\'chirilmagan' });
    }
    product.isDeleted = false;
    product.deletedAt = undefined;
    product.isActive = true;
    await product.save();
    await product.populate('category', 'name image');
    res.json({ message: 'Mahsulot qaytarildi', product });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Mahsulot qaytarilmadi' });
  }
}

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  restoreProduct,
};
