const Category = require('../models/Category.model');

function buildSlug(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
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
      createdBy: req.user?._id,
      isActive: isActive !== undefined ? isActive : true,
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
    const categories = await Category.find({}).sort({ name: 1 });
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

module.exports = { createCategory, getCategories, getCategoryById };
