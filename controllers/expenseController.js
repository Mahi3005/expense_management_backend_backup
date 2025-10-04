const Expense = require('../models/Expense');
const User = require('../models/User');
const ApprovalFlow = require('../models/ApprovalFlow');
const { convertCurrency } = require('../utils/currencyConverter');

exports.submitExpense = async (req, res) => {
  try {
    const { amount, currency, category, description, expenseDate } = req.body;
    
    // Real currency conversion using external API
    const convertedAmount = await convertCurrency(amount, currency, req.user.company.currency);

    // Find appropriate approval flow based on amount
    const approvalFlow = await ApprovalFlow.findOne({
      company: req.user.company._id,
      minAmount: { $lte: convertedAmount },
      $or: [
        { maxAmount: { $gte: convertedAmount } },
        { maxAmount: null }
      ],
      isActive: true
    }).populate('approvers.user');

    let approvalSequence = [];

    if (approvalFlow && approvalFlow.approvers.length > 0) {
      // Create approval sequence from flow
      approvalSequence = approvalFlow.approvers.map(approver => ({
        approver: approver.user._id,
        sequence: approver.sequence,
        status: 'pending'
      })).sort((a, b) => a.sequence - b.sequence);
    } else {
      // FALLBACK: Look for approvers across companies for demo
      const adminUser = await User.findOne({ 
        role: 'admin', 
        _id: { $ne: req.user._id }  // Don't use current user as approver
      });
      
      if (adminUser) {
        approvalSequence.push({
          approver: adminUser._id,
          sequence: 1,
          status: 'pending'
        });
      }

      // Add finance manager as second approver if exists (across companies)
      const financeManager = await User.findOne({ 
        email: "finance@test.com",
        _id: { $ne: req.user._id }  // Don't use current user as approver
      });
      
      if (financeManager) {
        approvalSequence.push({
          approver: financeManager._id,
          sequence: 2,
          status: 'pending'
        });
      }

      // If still no approvers, use the assigned manager (even if different company)
      if (approvalSequence.length === 0 && req.user.manager) {
        const managerUser = await User.findById(req.user.manager);
        if (managerUser) {
          approvalSequence.push({
            approver: managerUser._id,
            sequence: 1,
            status: 'pending'
          });
        }
      }
    }

    const expense = await Expense.create({
      employee: req.user._id,
      company: req.user.company._id,
      amount,
      currency,
      convertedAmount,
      category,
      description,
      expenseDate,
      approvalSequence,
      currentApproverIndex: approvalSequence.length > 0 ? 0 : -1
    });

    res.status(201).json({
      status: 'success',
      data: { expense }
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.getMyExpenses = async (req, res) => {
  try {
    const expenses = await Expense.find({ employee: req.user._id })
      .populate('approvalSequence.approver', 'name email')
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

exports.getPendingApprovals = async (req, res) => {
  try {
    const expenses = await Expense.find({ 
      'approvalSequence.approver': req.user._id,
      'approvalSequence.status': 'pending',
      status: 'pending'
    })
    .populate('employee', 'name email')
    .populate('approvalSequence.approver', 'name email')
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

exports.getTeamExpenses = async (req, res) => {
  try {
    // Get all employees who report to this manager
    const teamEmployees = await User.find({ 
      manager: req.user._id,
      company: req.user.company._id 
    }).select('_id');

    const employeeIds = teamEmployees.map(emp => emp._id);

    const teamExpenses = await Expense.find({
      employee: { $in: employeeIds }
    })
    .populate('employee', 'name email')
    .populate('approvalSequence.approver', 'name email')
    .sort({ createdAt: -1 });

    res.json({
      status: 'success',
      results: teamExpenses.length,
      data: { expenses: teamExpenses }
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Enhanced approval function
exports.processApproval = async (req, res) => {
  try {
    const { expenseId, action, comments } = req.body;
    const { _id: approverId } = req.user;

    const expense = await Expense.findById(expenseId)
      .populate('employee', 'name email')
      .populate('approvalSequence.approver', 'name email');

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    if (expense.status !== 'pending') {
      return res.status(400).json({ message: 'Expense already processed' });
    }

    // Find current approver in sequence
    const currentApproval = expense.approvalSequence[expense.currentApproverIndex];
    
    if (!currentApproval || currentApproval.approver._id.toString() !== approverId.toString()) {
      return res.status(403).json({ message: 'Not authorized to approve this expense at this stage' });
    }

    // Update current approver's decision
    currentApproval.status = action === 'approve' ? 'approved' : 'rejected';
    currentApproval.comments = comments;
    currentApproval.approvedAt = new Date();

    if (action === 'reject') {
      // Rejection stops the flow
      expense.status = 'rejected';
    } else {
      // Approval - move to next approver or complete
      if (expense.currentApproverIndex < expense.approvalSequence.length - 1) {
        expense.currentApproverIndex += 1;
      } else {
        // All approvers have approved
        expense.status = 'approved';
      }
    }

    await expense.save();

    res.json({
      status: 'success',
      data: { 
        expense,
        message: `Expense ${action}d. ${expense.status === 'pending' ? 'Moved to next approver.' : 'Flow completed.'}` 
      }
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.uploadReceipt = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // Simulate OCR processing
    const ocrData = {
      amount: Math.random() * 100 + 50, // Mock extracted amount
      date: new Date().toISOString().split('T')[0],
      merchant: 'Mock Restaurant',
      category: 'Food & Dining',
      confidence: 0.85
    };

    res.json({
      status: 'success',
      data: {
        filename: req.file.filename,
        path: `/uploads/${req.file.filename}`,
        ocrData: ocrData
      }
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};