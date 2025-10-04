const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Company = require('../models/Company');

const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'expense-secret', {
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
  });
};

exports.register = async (req, res) => {
  try {
    const { name, email, password, country, currency, role } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Check if this is the first user (should be admin)
    const userCount = await User.countDocuments();
    const userRole = userCount === 0 ? 'admin' : (role || 'employee');

    let company;
    
    if (userRole === 'admin') {
      // Create company for admin
      company = await Company.create({
        name: `${name}'s Company`,
        country: country || 'United States',
        currency: currency || 'USD'
      });
    } else {
      // For employees, find existing company (you'll need to handle this)
      // For now, let's use the first company found
      company = await Company.findOne();
      if (!company) {
        return res.status(400).json({ message: 'No company found. Please create an admin user first.' });
      }
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role: userRole,  // ← Now it's dynamic!
      company: company._id,
      currency: currency || 'USD'
    });

    // Update company with admin reference if admin
    if (userRole === 'admin') {
      company.admin = user._id;
      await company.save();
    }

    const token = signToken(user._id);

    res.status(201).json({
      status: 'success',
      token,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          company: company
        }
      }
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email }).populate('company');
    if (!user || !(await user.correctPassword(password, user.password))) {
      return res.status(401).json({ message: 'Incorrect email or password' });
    }

    const token = signToken(user._id);

    res.json({
      status: 'success',
      token,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          company: user.company
        }
      }
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};