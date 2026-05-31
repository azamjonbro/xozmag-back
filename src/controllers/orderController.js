const Order = require('../models/Order.model');
const OrderHistory = require('../models/OrderHistory.model');
const { createOrderDebt } = require('../utils/userFinance');

function parseJsonField(value) {
  if (!value) return undefined;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return undefined;
    }
  }
  return value;
}

async function createOrder(req, res) {
  try {
    const { items, shippingAddress, contactPhone, paymentMethod, deliveryFee, discount, note } = req.body;
    const orderItems = parseJsonField(items);
    if (!Array.isArray(orderItems) || orderItems.length === 0) {
      return res.status(400).json({ message: 'Buyurtmada kamida bitta mahsulot bo\'lishi kerak' });
    }

    const normalizedItems = orderItems.map((item) => ({
      product: item.product,
      name: item.name,
      price: item.price,
      qty: item.qty || 1,
      total: item.price * (item.qty || 1),
    }));

    const subtotal = normalizedItems.reduce((sum, item) => sum + item.total, 0);
    const total = subtotal + Number(deliveryFee || 0) - Number(discount || 0);

    const order = await Order.create({
      user: req.user._id,
      items: normalizedItems,
      subtotal,
      deliveryFee: Number(deliveryFee || 0),
      discount: Number(discount || 0),
      total,
      shippingAddress,
      contactPhone,
      paymentMethod: paymentMethod || 'cash',
      note,
      history: [{ status: 'pending', note: 'Buyurtma qabul qilindi', changedBy: req.user._id }],
    });

    await OrderHistory.create({
      order: order._id,
      user: req.user._id,
      items: normalizedItems,
      subtotal,
      deliveryFee: Number(deliveryFee || 0),
      discount: Number(discount || 0),
      total,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      shippingAddress: order.shippingAddress,
      note: order.note,
      history: order.history,
    });

    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Buyurtma yaratishda xatolik' });
  }
}

const HISTORY_STATUSES = ['delivered', 'shipped'];

async function getUserOrders(req, res) {
  try {
    const orders = await Order.find({ user: req.user._id })
      .select('-history')
      .sort({ createdAt: -1 })
      .lean();
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Buyurtmalar olinmadi' });
  }
}

async function getAdminOrders(req, res) {
  try {
    const { status, scope } = req.query;
    const filter = {};

    if (status) {
      filter.status = status;
    } else if (scope === 'active') {
      filter.status = { $nin: HISTORY_STATUSES };
    } else if (scope === 'history') {
      filter.status = { $in: HISTORY_STATUSES };
    }

    const orders = await Order.find(filter)
      .select('-history')
      .populate('user', 'first_name phone shopAddress')
      .sort({ createdAt: -1 })
      .lean();

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Buyurtmalar olinmadi' });
  }
}

async function getOrderById(req, res) {
  try {
    const order = await Order.findById(req.params.id).populate('user', 'first_name phone role');
    if (!order) {
      return res.status(404).json({ message: 'Buyurtma topilmadi' });
    }

    if (String(order.user._id) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Bu buyurtmani ko\'rishga ruxsat yo\'q' });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Buyurtma olinmadi' });
  }
}

async function updateOrderStatus(req, res) {
  try {
    const { status, note } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Buyurtma topilmadi' });
    }

    const prevStatus = order.status;
    order.status = status || order.status;
    order.history.push({ status: order.status, note: note || 'Status yangilandi', changedBy: req.user._id });
    await order.save();

    if (order.status === 'delivered' && prevStatus !== 'delivered') {
      await createOrderDebt(order, req.user._id);
    }

    await OrderHistory.create({
      order: order._id,
      user: req.user._id,
      items: order.items,
      subtotal: order.subtotal,
      deliveryFee: order.deliveryFee,
      discount: order.discount,
      total: order.total,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      shippingAddress: order.shippingAddress,
      note: note || '',
      history: order.history,
    });

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Buyurtma holatini yangilashda xatolik' });
  }
}

async function getOrderHistory(req, res) {
  try {
    const history = await OrderHistory.find({ order: req.params.id }).sort({ createdAt: -1 });
    res.json(history);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Buyurtma tarixini olib bo\'lmadi' });
  }
}

module.exports = {
  createOrder,
  getUserOrders,
  getAdminOrders,
  getOrderById,
  updateOrderStatus,
  getOrderHistory,
};
