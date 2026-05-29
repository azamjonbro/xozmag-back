const mongoose = require('mongoose');

const orderHistoryRecordSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    items: {
      type: [
        {
          product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product',
            required: true,
          },
          name: { type: String, required: true, trim: true },
          price: { type: Number, required: true, min: 0 },
          qty: { type: Number, required: true, min: 1, default: 1 },
          total: { type: Number, required: true, min: 0 },
        },
      ],
      required: true,
    },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, default: 0, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'],
    },
    paymentMethod: { type: String, trim: true, default: 'cash' },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    shippingAddress: { type: String, trim: true, required: true },
    note: { type: String, trim: true },
    archivedAt: { type: Date, default: Date.now },
    archivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    history: {
      type: [
        {
          status: {
            type: String,
            required: true,
            enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'],
          },
          note: { type: String, trim: true },
          changedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
          },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('OrderHistory', orderHistoryRecordSchema);
