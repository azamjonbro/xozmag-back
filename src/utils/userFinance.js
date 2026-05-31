const mongoose = require('mongoose');
const FinanceNote = require('../models/FinanceNote.model');
const Payment = require('../models/Payment.model');
const User = require('../models/User.model');
const Order = require('../models/Order.model');

function toObjectIds(ids) {
  return ids
    .filter((id) => id && mongoose.Types.ObjectId.isValid(String(id)))
    .map((id) => new mongoose.Types.ObjectId(String(id)));
}

async function sumReceivableByUsers(userIds) {
  if (!userIds.length) return {};
  const rows = await FinanceNote.aggregate([
    { $match: { relatedUser: { $in: toObjectIds(userIds) }, type: 'receivable' } },
    { $group: { _id: '$relatedUser', total: { $sum: '$amount' } } },
  ]);
  return Object.fromEntries(rows.map((r) => [String(r._id), r.total]));
}

async function sumPaymentsByUsers(userIds) {
  if (!userIds.length) return {};
  const rows = await Payment.aggregate([
    { $match: { user: { $in: toObjectIds(userIds) } } },
    { $group: { _id: '$user', total: { $sum: '$amount' } } },
  ]);
  return Object.fromEntries(rows.map((r) => [String(r._id), r.total]));
}

async function attachBalances(users) {
  const ids = users.map((u) => u.id);
  const [debtMap, paidMap] = await Promise.all([
    sumReceivableByUsers(ids),
    sumPaymentsByUsers(ids),
  ]);
  return users.map((u) => {
    const debtTotal = debtMap[u.id] || 0;
    const paidTotal = paidMap[u.id] || 0;
    return {
      ...u,
      debtTotal,
      paidTotal,
      balance: Math.max(0, debtTotal - paidTotal),
    };
  });
}

async function getUserBalance(userId) {
  const id = String(userId);
  const [debtMap, paidMap] = await Promise.all([
    sumReceivableByUsers([id]),
    sumPaymentsByUsers([id]),
  ]);
  const debtTotal = debtMap[id] || 0;
  const paidTotal = paidMap[id] || 0;
  return {
    debtTotal,
    paidTotal,
    balance: Math.max(0, debtTotal - paidTotal),
  };
}

async function syncDeliveredDebtsForUsers(userIds, createdBy) {
  if (!userIds.length) return;
  const orders = await Order.find({
    user: { $in: toObjectIds(userIds) },
    status: 'delivered',
  }).select('user total status items');
  for (const order of orders) {
    await createOrderDebt(order, createdBy);
  }
}

async function createOrderDebt(order, createdBy) {
  if (order.status !== 'delivered') return null;

  const existing = await FinanceNote.findOne({ order: order._id });
  if (existing) return existing;

  const user = await User.findById(order.user);
  if (!user) return null;

  const shopName = user.shopAddress || `${user.first_name} (${user.phone})`;

  return FinanceNote.create({
    shopName,
    type: 'receivable',
    amount: order.total,
    relatedUser: user._id,
    order: order._id,
    note: `Buyurtma — topshirilgan, jami ${order.total} so'm`,
    createdBy,
  });
}

module.exports = {
  attachBalances,
  getUserBalance,
  createOrderDebt,
  syncDeliveredDebtsForUsers,
  sumReceivableByUsers,
  sumPaymentsByUsers,
};
