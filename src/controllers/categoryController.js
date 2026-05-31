const Category = require('../models/Category.model');

function buildSlug(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function categoryImageFromFile(file) {
  if (!file) return undefined;
  return {
    url: `/api/uploads/categories/${file.filename}`,
    alt: file.originalname,
  };
}

async function createCategory(req, res) {
  try {
    const { name, slug, isActive } = req.body;
    if (!name) {
      return res.status(400).json({ message: 'Kategoriya nomi kerak' });
    }

    const category = await Category.create({
      name,
      slug: slug ? slug.trim().toLowerCase() : buildSlug(name),
      image: categoryImageFromFile(req.file),
      createdBy: req.user?._id,
      isActive: isActive !== undefined ? isActive === true || isActive === 'true' : true,
    });

    res.status(201).json(category);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Kategoriya allaqachon mavjud' });
    }
    res.status(500).json({ message: error.message || 'Kategoriya yaratishda xatolik' });
  }
}

async function getCategories(req, res) {
  try {
    const filter = {};
    if (req.query.active === '1' || req.query.active === 'true') {
      filter.isActive = true;
    }
    const categories = await Category.find(filter).sort({ name: 1 }).lean();
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Kategoriya ro\'yhati olinmadi' });
  }
}

async function getCategoryById(req, res) {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Kategoriya topilmadi' });
    }
    res.json(category);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Kategoriya olinmadi' });
  }
}

async function updateCategory(req, res) {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Kategoriya topilmadi' });
    }

    const { name, slug, isActive } = req.body;
    if (name !== undefined) category.name = name;
    if (slug !== undefined) category.slug = slug.trim().toLowerCase();
    if (isActive !== undefined) {
      category.isActive = isActive === true || isActive === 'true';
    }
    const newImage = categoryImageFromFile(req.file);
    if (newImage) category.image = newImage;

    await category.save();
    res.json(category);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Kategoriya allaqachon mavjud' });
    }
    res.status(500).json({ message: error.message || 'Kategoriya yangilanmadi' });
  }
}

async function deleteCategory(req, res) {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Kategoriya topilmadi' });
    }
    category.isActive = false;
    await category.save();
    res.json({ message: 'Kategoriya o\'chirildi', category });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Kategoriya o\'chirilmadi' });
  }
}

module.exports = {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
};
