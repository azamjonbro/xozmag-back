const express = require('express');
const {
  createFinanceNote,
  getFinanceNotes,
  getUserFinanceSummary,
  recordPayment,
  getPayments,
  updateFinanceNote,
  deleteFinanceNote,
} = require('../controllers/financeController');
const authMiddleware = require('../middlewares/authMiddleware');
const adminMiddleware = require('../middlewares/adminMiddleware');

const router = express.Router();

router.use(authMiddleware, adminMiddleware);
router.get('/payments', getPayments);
router.post('/payments', recordPayment);
router.get('/users/:userId/summary', getUserFinanceSummary);
router.post('/', createFinanceNote);
router.get('/', getFinanceNotes);
router.patch('/:id', updateFinanceNote);
router.delete('/:id', deleteFinanceNote);

module.exports = router;
