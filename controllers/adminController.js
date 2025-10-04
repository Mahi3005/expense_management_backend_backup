const User = require('../models/User');
const Company = require('../models/Company');
const ApprovalFlow = require('../models/ApprovalFlow');

exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role, managerEmail } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    let manager = null;
    if (managerEmail) {
      manager = await User.findOne({ email: managerEmail, company: req.user.company._id });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'employee',
      company: req.user.company._id,
      manager: manager ? manager._id : null
    });

    res.status(201).json({
      status: 'success',
      data: { user }
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.getCompanyUsers = async (req, res) => {
  try {
    const users = await User.find({ company: req.user.company._id })
      .select('-password')
      .populate('manager', 'name email')
      .populate('company', 'name currency');

    res.json({
      status: 'success',
      results: users.length,
      data: { users }
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.assignManager = async (req, res) => {
  try {
    const { employeeEmail, managerEmail } = req.body;

    const employee = await User.findOne({ email: employeeEmail, company: req.user.company._id });
    const manager = await User.findOne({ email: managerEmail, company: req.user.company._id });

    if (!employee || !manager) {
      return res.status(404).json({ message: "User not found in company" });
    }

    employee.manager = manager._id;
    await employee.save();

    res.json({
      status: 'success',
      message: `Manager ${manager.name} assigned to ${employee.name}`
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.createApprovalFlow = async (req, res) => {
  try {
    const { name, type, minAmount, maxAmount, approverIds } = req.body;
    
    // Get approver users
    const approvers = [];
    for (let i = 0; i < approverIds.length; i++) {
      const user = await User.findById(approverIds[i]);
      if (user) {
        approvers.push({
          user: user._id,
          sequence: i + 1,
          required: true
        });
      }
    }

    const approvalFlow = await ApprovalFlow.create({
      company: req.user.company._id,
      name,
      type: type || 'sequential',
      minAmount: minAmount || 0,
      maxAmount: maxAmount || null,
      approvers
    });

    res.status(201).json({
      status: 'success',
      data: { approvalFlow }
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.getApprovalFlows = async (req, res) => {
  try {
    const approvalFlows = await ApprovalFlow.find({ company: req.user.company._id })
      .populate('approvers.user', 'name email role')
      .sort({ createdAt: -1 });

    res.json({
      status: 'success',
      results: approvalFlows.length,
      data: { approvalFlows }
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};