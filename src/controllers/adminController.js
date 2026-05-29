const User = require('../models/User.model');
const Order = require('../models/Order.model');
const Product = require('../models/Product.model');
const FinanceNote = require('../models/FinanceNote.model');

function formatUser(user) {
  return {
    id: user._id,
    first_name: user.first_name,
    phone: user.phone,
    role: user.role,
    shopAddress: user.shopAddress,
    chat_id: user.chat_id,
    isApproved: user.isApproved,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

async function getStats(req, res) {
  try {
    const [
      usersTotal,
      usersPending,
      usersApproved,
      ordersPending,
      ordersConfirmed,
      ordersDelivered,
      ordersTotal,
      productsTotal,
      productsActive,
      financeNotes,
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'user', isApproved: false }),
      User.countDocuments({ role: 'user', isApproved: true }),
      Order.countDocuments({ status: 'pending' }),
      Order.countDocuments({ status: 'confirmed' }),
      Order.countDocuments({ status: 'delivered' }),
      Order.countDocuments({}),
      Product.countDocuments({}),
      Product.countDocuments({ isActive: true }),
      FinanceNote.find({}),
    ]);

    const receivable = financeNotes
      .filter((n) => n.type === 'receivable')
      .reduce((s, n) => s + Number(n.amount || 0), 0);
    const payable = financeNotes
      .filter((n) => n.type === 'payable')
      .reduce((s, n) => s + Number(n.amount || 0), 0);

    res.json({
      users: { total: usersTotal, pending: usersPending, approved: usersApproved },
      orders: {
        total: ordersTotal,
        pending: ordersPending,
        confirmed: ordersConfirmed,
        delivered: ordersDelivered,
      },
      products: { total: productsTotal, active: productsActive },
      finance: { receivable, payable, balance: receivable - payable },
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Statistika olinmadi' });
  }
}

async function getUsers(req, res) {
  try {
    const { status, q } = req.query;
    const filter = { role: 'user' };
    if (status === 'pending') filter.isApproved = false;
    if (status === 'approved') filter.isApproved = true;
    if (q) {
      filter.$or = [
        { first_name: { $regex: q, $options: 'i' } },
        { phone: { $regex: q, $options: 'i' } },
        { shopAddress: { $regex: q, $options: 'i' } },
      ];
    }

    const users = await User.find(filter).sort({ createdAt: -1 });
    res.json(users.map(formatUser));
  } catch (error) {
    res.status(500).json({ message: error.message || 'Foydalanuvchilar olinmadi' });
  }
}

async function getUserById(req, res) {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role !== 'user') {
      return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });
    }
    res.json(formatUser(user));
  } catch (error) {
    res.status(500).json({ message: error.message || 'Foydalanuvchi olinmadi' });
  }
}

async function approveUser(req, res) {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role !== 'user') {
      return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });
    }
    user.isApproved = true;
    user.isActive = true;
    await user.save();
    res.json(formatUser(user));
  } catch (error) {
    res.status(500).json({ message: error.message || 'Tasdiqlashda xatolik' });
  }
}

async function rejectUser(req, res) {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role !== 'user') {
      return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });
    }
    user.isApproved = false;
    user.isActive = false;
    await user.save();
    res.json(formatUser(user));
  } catch (error) {
    res.status(500).json({ message: error.message || 'Rad etishda xatolik' });
  }
}

async function getUserOrders(req, res) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });
    }
    const orders = await Order.find({ user: user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Buyurtmalar olinmadi' });
  }
}

module.exports = {
  getStats,
  getUsers,
  getUserById,
  approveUser,
  rejectUser,
  getUserOrders,
};
