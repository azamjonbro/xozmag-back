const FinanceNote = require('../models/FinanceNote.model');
const User = require('../models/User.model');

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
    const { type, q } = req.query;
    const filter = {};
    if (type && ['receivable', 'payable'].includes(type)) filter.type = type;
    if (q) filter.shopName = { $regex: q, $options: 'i' };

    const notes = await FinanceNote.find(filter)
      .populate('relatedUser', 'first_name phone shopAddress')
      .populate('createdBy', 'first_name')
      .sort({ createdAt: -1 });

    res.json(notes);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Moliyaviy yozuvlar olinmadi' });
  }
}

async function updateFinanceNote(req, res) {
  try {
    const { shopName, type, amount, note, relatedUser } = req.body;
    const financeNote = await FinanceNote.findById(req.params.id);
    if (!financeNote) {
      return res.status(404).json({ message: 'Yozuv topilmadi' });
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
    const financeNote = await FinanceNote.findByIdAndDelete(req.params.id);
    if (!financeNote) {
      return res.status(404).json({ message: 'Yozuv topilmadi' });
    }
    res.json({ message: 'Yozuv o\'chirildi' });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Yozuv o\'chirilmadi' });
  }
}

module.exports = {
  createFinanceNote,
  getFinanceNotes,
  updateFinanceNote,
  deleteFinanceNote,
};
