const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Kategoriya nomi kerak'],
      trim: true,
      unique: true,
      maxlength: [100, 'Kategoriya nomi 100 belgidan ortiq bo\'lmasligi kerak'],
    },
    slug: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
    },
    image: {
      url: { type: String, trim: true },
      alt: { type: String, trim: true, default: 'Kategoriya rasmi' },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

categorySchema.index({ name: 1 });

categorySchema.methods.getProducts = function () {
  return mongoose.model('Product').find({ category: this._id, isActive: { $ne: false } });
};

module.exports = mongoose.model('Category', categorySchema);
