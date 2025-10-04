const mongoose = require('mongoose');

const approvalFlowSchema = new mongoose.Schema({
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['sequential', 'conditional'],
    required: true
  },
  minAmount: {
    type: Number,
    default: 0
  },
  maxAmount: {
    type: Number
  },
  approvers: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    sequence: {
      type: Number,
      required: true
    },
    required: {
      type: Boolean,
      default: true
    }
  }],
  rules: {
    approvalPercentage: {
      type: Number,
      default: 100
    },
    specificApprover: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('ApprovalFlow', approvalFlowSchema);