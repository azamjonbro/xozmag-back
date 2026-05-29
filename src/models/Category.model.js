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
    // description: {
    //   type: String,
    //   trim: true,
    //   maxlength: [1000, 'Tavsif juda uzun'],
    // },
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

// helper to fetch products for this category
categorySchema.methods.getProducts = function () {
  return mongoose.model('Product').find({ category: this._id });
};

module.exports = mongoose.model('Category', categorySchema);
