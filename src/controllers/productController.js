const Product = require('../models/Product.model');
const Category = require('../models/Category.model');

function buildImageUrls(files) {
  if (!Array.isArray(files)) return [];
  return files.map((file) => ({
    url: `/uploads/products/${file.filename}`,
    alt: file.originalname,
  }));
}

function parseMaybeJson(value) {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    try {
      return JSON.parse(trimmed);
    } catch (e) {
      return null;
    }
  }
  // Agar JSON ko'rinishmasa va bo'sh bo'lmasa, null qaytarish (xato ishlatiladigan)
  return null;
}

async function createProduct(req, res, next) {
  try {
    const { name, category, brand, price, stock, sold, isActive } = req.body;
    if (!name || !category || !price) {
      return res.status(400).json({ message: 'Mahsulot nomi, kategoriya va narx kerak' });
    }

    let categoryId = category;

    // Agar category string bo'lsa (nomiga qarab) topish
    if (typeof category === 'string' && !category.match(/^[0-9a-fA-F]{24}$/)) {
      const categoryDoc = await Category.findOne({ name: category });
      if (!categoryDoc) {
        return res.status(400).json({ message: 'Kategoriya topilmadi' });
      }
      if (!categoryDoc.isActive) {
        return res.status(400).json({ message: 'Kategoriya faol emas' });
      }
      categoryId = categoryDoc._id;
    } else {
      // Agar category ObjectId bo'lsa to'g'riligi tekshirish
      const categoryDoc = await Category.findById(categoryId);
      if (!categoryDoc) {
        return res.status(400).json({ message: 'Kategoriya topilmadi' });
      }
      if (!categoryDoc.isActive) {
        return res.status(400).json({ message: 'Kategoriya faol emas' });
      }
    }

    // const parsedAttributes = parseMaybeJson(attributes);
    // const parsedMeta = parseMaybeJson(meta);
    // if (attributes && parsedAttributes === null) {
    //   return res.status(400).json({ message: 'attributes maydoni JSON array formatda bo\'lishi kerak: [{"key":"...","value":"..."}]' });
    // }
    // if (meta && parsedMeta === null) {
    //   return res.status(400).json({ message: 'meta maydoni JSON object formatda bo\'lishi kerak: {"key":"value"}' });
    // }

    const images = buildImageUrls(req.files?.images);
    const product = await Product.create({
      name,
      category: categoryId,
      brand,
      price,
      stock,
      sold,
      images,
      isActive: isActive !== undefined ? isActive : true,
    });

    await product.populate('category');
    res.status(201).json(product);
  } catch (error) {
    next(error);
  }
}

function trimProductForList(product, lite) {
  const doc = product.toObject ? product.toObject() : { ...product };
  if (lite && Array.isArray(doc.images) && doc.images.length > 1) {
    doc.images = doc.images.slice(0, 1);
  }
  return doc;
}

async function getProducts(req, res) {
  try {
    const lite = req.query.lite === '1' || req.query.lite === 'true';
    const filter = lite ? { isActive: { $ne: false } } : {};

    let query = Product.find(filter).populate('category', lite ? 'name' : undefined).sort({ createdAt: -1 });

    if (lite) {
      query = query.select('name category brand price stock sold images isActive createdAt').lean();
    }

    const products = await query;
    const payload = lite ? products.map((p) => trimProductForList(p, true)) : products;
    res.json(payload);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Mahsulotlar olinmadi' });
  }
}

async function getProductById(req, res) {
  try {
    const product = await Product.findById(req.params.id).populate('category');
    if (!product) {
      return res.status(404).json({ message: 'Mahsulot topilmadi' });
    }
    res.json(product);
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

    const { name, category, brand, price, stock, sold, isActive } = req.body;

    if (category) {
      const resolved = await resolveCategoryId(category);
      if (resolved.error) {
        return res.status(400).json({ message: resolved.error });
      }
      product.category = resolved.categoryId;
    }

    if (name !== undefined) product.name = name;
    if (brand !== undefined) product.brand = brand;
    if (price !== undefined) product.price = Number(price);
    if (stock !== undefined) product.stock = Number(stock);
    if (sold !== undefined) product.sold = Number(sold);
    if (isActive !== undefined) {
      product.isActive = isActive === true || isActive === 'true';
    }

    const newImages = buildImageUrls(req.files?.images);
    if (newImages.length) {
      product.images = [...(product.images || []), ...newImages];
    }

    await product.save();
    await product.populate('category');
    res.json(product);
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
    product.isActive = false;
    await product.save();
    res.json({ message: 'Mahsulot o\'chirildi', product });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Mahsulot o\'chirilmadi' });
  }
}

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};
