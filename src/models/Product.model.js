const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Mahsulot nomi kerak'],
      trim: true,
      maxlength: [120, 'Mahsulot nomi 120 belgidan kam bo\'lishi kerak'],
    },
    // slug: {
    //   type: String,
    //   required: [true, 'Slug kerak'],
    //   unique: true,
    //   lowercase: true,
    //   trim: true,
    // },
    // description: {
    //   type: String,
    //   required: [true, 'Mahsulot tavsifi kerak'],
    //   trim: true,
    //   maxlength: [2000, 'Tavsif 2000 belgidan ortiq bo\'lmasligi kerak'],
    // },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Kategoriya kerak'],
    },
    brand: {
      type: String,
      trim: true,
      maxlength: [60, 'Brend nomi 60 belgidan kam bo\'lishi kerak'],
    },
    price: {
      type: Number,
      required: [true, 'Narx kerak'],
      min: [0, 'Narx manfiy bo\'lmasligi kerak'],
    },
    // discountPrice: {
    //   type: Number,
    //   min: [0, 'Chegirma narxi manfiy bo\'lmasligi kerak'],
    //   validate: {
    //     validator: function (value) {
    //       return !value || value < this.price;
    //     },
    //     message: 'Chegirma narxi asosiy narxdan kichik bo\'lishi kerak',
    //   },
    // },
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
    // attributes: [
    //   {
    //     key: {
    //       type: String,
    //       trim: true,
    //     },
    //     value: {
    //       type: String,
    //       trim: true,
    //     },
    //   },
    // ],
    isActive: {
      type: Boolean,
      default: true,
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

productSchema.index({ slug: 1 });
productSchema.index({ name: 'text', description: 'text' });

productSchema.virtual('priceAfterDiscount').get(function () {
  if (this.discountPrice && this.discountPrice < this.price) {
    return this.discountPrice;
  }
  return this.price;
});


productSchema.pre('validate', async function () {
  const Category = mongoose.model('Category');
  if (!this.category) {
    throw new Error('Kategoriya kerak');
  }
  const cat = await Category.findById(this.category);
  if (!cat) {
    throw new Error('Kategoriya topilmadi');
  }
  if (!cat.isActive) {
    throw new Error('Kategoriya faol emas');
  }
});

module.exports = mongoose.model('Product', productSchema);
