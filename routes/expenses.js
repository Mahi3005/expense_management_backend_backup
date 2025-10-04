const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const { 
  submitExpense, 
  getMyExpenses, 
  getPendingApprovals,
  uploadReceipt,
  getTeamExpenses
} = require('../controllers/expenseController');
const upload = require('../middleware/upload');

const router = express.Router();

router.use(auth);

// File upload for receipts
router.post('/upload-receipt', upload.single('receipt'), uploadReceipt);

// Expense submission and management
router.post('/submit', submitExpense);
router.get('/my-expenses', getMyExpenses);
router.get('/pending-approvals', getPendingApprovals);
router.get('/team-expenses', authorize('manager', 'admin'), getTeamExpenses);

module.exports = router;