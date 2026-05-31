const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Mahsulot nomi kerak'],
      trim: true,
      maxlength: [120, 'Mahsulot nomi 120 belgidan kam bo\'lishi kerak'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Kategoriya kerak'],
    },
    costPrice: {
      type: Number,
      required: [true, 'Kelish narxi kerak'],
      min: [0, 'Narx manfiy bo\'lmasligi kerak'],
    },
    wholesalePrice: {
      type: Number,
      required: [true, 'Optom narx kerak'],
      min: [0, 'Narx manfiy bo\'lmasligi kerak'],
    },
    retailPrice: {
      type: Number,
      required: [true, 'Bir dona narx kerak'],
      min: [0, 'Narx manfiy bo\'lmasligi kerak'],
    },
    stock: {
      type: Number,
      required: [true, 'Omborda mavjud miqdor kerak'],
      min: [0, 'Miqdor manfiy bo\'lmasligi kerak'],
      default: 0,
    },
    sold: {
      type: Number,
      default: 0,
      min: [0, 'Sotilgan mahsulot soni manfiy bo\'lmasligi kerak'],
    },
    images: [
      {
        url: {
          type: String,
          required: [true, 'Mahsulot rasmi URL kerak'],
          trim: true,
        },
        alt: {
          type: String,
          trim: true,
          default: 'Mahsulot rasmi',
        },
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
    },
    meta: {
      type: Map,
      of: String,
      default: {},
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

productSchema.index({ category: 1, isActive: 1, isDeleted: 1 });

productSchema.pre('validate', async function () {
  const Category = mongoose.model('Category');
  if (!this.category) throw new Error('Kategoriya kerak');
  const cat = await Category.findById(this.category);
  if (!cat) throw new Error('Kategoriya topilmadi');
  if (!cat.isActive) throw new Error('Kategoriya faol emas');
  if (this.images?.length > 1) {
    this.images = [this.images[0]];
  }
});

module.exports = mongoose.model('Product', productSchema);
