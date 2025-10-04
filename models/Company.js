const mongoose = require('mongoose');

const companySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  country: {
    type: String,
    required: true
  },
  currency: {
    type: String,
    required: true,
    default: 'USD'
  },
  admin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
    // Removed required: true to fix circular dependency
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Company', companySchema);