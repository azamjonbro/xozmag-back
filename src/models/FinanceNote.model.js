const mongoose = require('mongoose');

const financeNoteSchema = new mongoose.Schema(
  {
    shopName: {
      type: String,
      required: [true, 'Do\'kon nomi kerak'],
      trim: true,
      maxlength: [140, 'Do\'kon nomi juda uzun'],
    },
    type: {
      type: String,
      enum: ['receivable', 'payable'],
      required: true,
      default: 'receivable',
    },
    amount: {
      type: Number,
      required: true,
      min: [0, 'Miqdor manfiy bo\'lmasligi kerak'],
    },
    note: {
      type: String,
      trim: true,
      maxlength: [1000, 'Izoh juda uzun'],
    },
    relatedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      sparse: true,
      unique: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('FinanceNote', financeNoteSchema);
