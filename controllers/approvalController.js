const Expense = require('../models/Expense');
const User = require('../models/User');

exports.approveExpense = async (req, res) => {
  try {
    const { expenseId, action, comments } = req.body;
    const { _id: approverId } = req.user;

    const expense = await Expense.findById(expenseId)
      .populate('employee', 'name email')
      .populate('currentApprover', 'name email');

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    if (expense.status !== 'pending') {
      return res.status(400).json({ message: 'Expense already processed' });
    }

    // Simple approval logic for now
    if (action === 'approve') {
      expense.status = 'approved';
    } else if (action === 'reject') {
      expense.status = 'rejected';
    } else {
      return res.status(400).json({ message: 'Invalid action. Use "approve" or "reject"' });
    }

    // Update approval sequence
    if (expense.approvalSequence && expense.approvalSequence.length > 0) {
      expense.approvalSequence.forEach(seq => {
        if (seq.approver.toString() === approverId.toString()) {
          seq.status = action === 'approve' ? 'approved' : 'rejected';
          seq.comments = comments;
          seq.approvedAt = new Date();
        }
      });
    }

    await expense.save();

    res.json({
      status: 'success',
      data: { 
        expense,
        message: `Expense ${action}d successfully` 
      }
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.getPendingApprovals = async (req, res) => {
  try {
    const expenses = await Expense.find({ 
      currentApprover: req.user._id,
      status: 'pending'
    })
    .populate('employee', 'name email')
    .sort({ createdAt: -1 });

    res.json({
      status: 'success',
      results: expenses.length,
      data: { expenses }
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};