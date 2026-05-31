const FinanceNote = require('../models/FinanceNote.model');
const Payment = require('../models/Payment.model');
const User = require('../models/User.model');
const { getUserBalance, syncDeliveredDebtsForUsers } = require('../utils/userFinance');

async function resolveShopName(shopName, relatedUser) {
  if (relatedUser) {
    const user = await User.findById(relatedUser);
    if (!user) {
      return { error: 'Foydalanuvchi topilmadi' };
    }
    const label = user.shopAddress || `${user.first_name} (${user.phone})`;
    return { shopName: shopName?.trim() || label, relatedUser: user._id };
  }
  if (!shopName?.trim()) {
    return { error: 'Do\'kon nomi yoki foydalanuvchi tanlanishi kerak' };
  }
  return { shopName: shopName.trim(), relatedUser: undefined };
}

async function createFinanceNote(req, res) {
  try {
    const { shopName, type, amount, note, relatedUser } = req.body;
    if (amount === undefined) {
      return res.status(400).json({ message: 'Summa kiritilishi kerak' });
    }

    const resolved = await resolveShopName(shopName, relatedUser);
    if (resolved.error) {
      return res.status(400).json({ message: resolved.error });
    }

    const created = await FinanceNote.create({
      shopName: resolved.shopName,
      type: type || 'receivable',
      amount: Number(amount),
      note,
      relatedUser: resolved.relatedUser,
      createdBy: req.user._id,
    });

    await created.populate('relatedUser', 'first_name phone shopAddress');
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Moliyaviy yozuv yaratilmadi' });
  }
}

async function getFinanceNotes(req, res) {
  try {
    const { type, q, relatedUser } = req.query;
    const filter = {};
    if (type && ['receivable', 'payable'].includes(type)) filter.type = type;
    if (q) filter.shopName = { $regex: q, $options: 'i' };
    if (relatedUser) filter.relatedUser = relatedUser;

    const notes = await FinanceNote.find(filter)
      .populate('relatedUser', 'first_name phone shopAddress')
      .populate('order', 'total status createdAt')
      .populate('createdBy', 'first_name')
      .sort({ createdAt: -1 });

    res.json(notes);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Moliyaviy yozuvlar olinmadi' });
  }
}

async function getUserFinanceSummary(req, res) {
  try {
    const userId = req.params.userId;
    const user = await User.findById(userId).select('first_name phone shopAddress customerType role');
    if (!user || user.role === 'admin') {
      return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });
    }

    await syncDeliveredDebtsForUsers([userId], req.user._id);
    const balance = await getUserBalance(userId);

    const [debts, payments] = await Promise.all([
      FinanceNote.find({ relatedUser: userId, type: 'receivable' })
        .populate('order', 'total status createdAt')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      Payment.find({ user: userId })
        .populate('createdBy', 'first_name')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
    ]);

    res.json({
      user: {
        id: String(user._id),
        first_name: user.first_name,
        phone: user.phone,
        shopAddress: user.shopAddress,
        customerType: user.customerType,
      },
      ...balance,
      debts,
      payments,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Moliyaviy ma\'lumot olinmadi' });
  }
}

async function recordPayment(req, res) {
  try {
    const { userId, amount, note } = req.body;
    const targetUserId = userId || req.body.relatedUser;

    if (!targetUserId) {
      return res.status(400).json({ message: 'Foydalanuvchi tanlanishi kerak' });
    }
    const payAmount = Number(amount);
    if (!payAmount || payAmount <= 0) {
      return res.status(400).json({ message: 'To\'lov summasi kiritilishi kerak' });
    }

    const user = await User.findById(targetUserId);
    if (!user || user.role === 'admin') {
      return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });
    }

    await syncDeliveredDebtsForUsers([user._id], req.user._id);

    const payment = await Payment.create({
      user: user._id,
      amount: payAmount,
      note: note?.trim() || undefined,
      createdBy: req.user._id,
    });

    await payment.populate('user', 'first_name phone shopAddress');
    await payment.populate('createdBy', 'first_name');

    const balance = await getUserBalance(user._id);

    res.status(201).json({ payment, balance });
  } catch (error) {
    res.status(500).json({ message: error.message || 'To\'lov saqlanmadi' });
  }
}

async function getPayments(req, res) {
  try {
    const { userId, limit = '100' } = req.query;
    const filter = {};
    if (userId) filter.user = userId;

    const payments = await Payment.find(filter)
      .populate('user', 'first_name phone shopAddress')
      .populate('createdBy', 'first_name')
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit) || 100, 200));

    res.json(payments);
  } catch (error) {
    res.status(500).json({ message: error.message || 'To\'lovlar olinmadi' });
  }
}

async function updateFinanceNote(req, res) {
  try {
    const { shopName, type, amount, note, relatedUser } = req.body;
    const financeNote = await FinanceNote.findById(req.params.id);
    if (!financeNote) {
      return res.status(404).json({ message: 'Yozuv topilmadi' });
    }
    if (financeNote.order) {
      return res.status(400).json({ message: 'Buyurtmaga bog\'langan qarzni tahrirlab bo\'lmaydi' });
    }

    if (relatedUser !== undefined || shopName !== undefined) {
      const resolved = await resolveShopName(
        shopName !== undefined ? shopName : financeNote.shopName,
        relatedUser !== undefined ? relatedUser : financeNote.relatedUser
      );
      if (resolved.error) {
        return res.status(400).json({ message: resolved.error });
      }
      financeNote.shopName = resolved.shopName;
      financeNote.relatedUser = resolved.relatedUser;
    }

    if (type !== undefined) financeNote.type = type;
    if (amount !== undefined) financeNote.amount = Number(amount);
    if (note !== undefined) financeNote.note = note;

    await financeNote.save();
    await financeNote.populate('relatedUser', 'first_name phone shopAddress');
    res.json(financeNote);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Yozuv yangilanmadi' });
  }
}

async function deleteFinanceNote(req, res) {
  try {
    const financeNote = await FinanceNote.findById(req.params.id);
    if (!financeNote) {
      return res.status(404).json({ message: 'Yozuv topilmadi' });
    }
    if (financeNote.order) {
      return res.status(400).json({ message: 'Buyurtmaga bog\'langan qarzni o\'chirib bo\'lmaydi' });
    }
    await financeNote.deleteOne();
    res.json({ message: 'Yozuv o\'chirildi' });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Yozuv o\'chirilmadi' });
  }
}

module.exports = {
  createFinanceNote,
  getFinanceNotes,
  getUserFinanceSummary,
  recordPayment,
  getPayments,
  updateFinanceNote,
  deleteFinanceNote,
};
