const express = require('express');
const {
  createFinanceNote,
  getFinanceNotes,
  updateFinanceNote,
  deleteFinanceNote,
} = require('../controllers/financeController');
const authMiddleware = require('../middlewares/authMiddleware');
const adminMiddleware = require('../middlewares/adminMiddleware');

const router = express.Router();

router.use(authMiddleware, adminMiddleware);
router.post('/', createFinanceNote);
router.get('/', getFinanceNotes);
router.patch('/:id', updateFinanceNote);
router.delete('/:id', deleteFinanceNote);

module.exports = router;
