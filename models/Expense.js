const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    required: true
  },
  convertedAmount: {
    type: Number,
    required: true
  },
  category: {
    type: String,
    required: true
  },
  receiptImage: {
  type: String
},
receiptOCRData: {
  type: Object
},
  description: {
    type: String,
    required: true
  },
  expenseDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'cancelled'],
    default: 'pending'
  },
  currentApproverIndex: {
    type: Number,
    default: 0
  },
  approvalSequence: [{
    approver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    sequence: {
      type: Number,
      required: true
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },
    comments: String,
    approvedAt: Date
  }],
  receiptImage: String
}, {
  timestamps: true
});

// Virtual for current approver
expenseSchema.virtual('currentApprover').get(function() {
  if (this.approvalSequence.length > 0 && this.currentApproverIndex < this.approvalSequence.length) {
    return this.approvalSequence[this.currentApproverIndex].approver;
  }
  return null;
});

module.exports = mongoose.model('Expense', expenseSchema);