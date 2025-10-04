const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database connection
const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/expense-management';

mongoose
  .connect(mongoURI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.error('MongoDB connection error:', err));

// Debug routes (add before other routes)
app.get('/api/debug/users', async (req, res) => {
  try {
    const User = require('./models/User');
    const users = await User.find({}).populate('company', 'name currency').select('name email role company manager');
    res.json({ users });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.post('/api/test/assign-manager', async (req, res) => {
  try {
    const User = require('./models/User');
    const { employeeEmail, managerEmail } = req.body;
    
    const employee = await User.findOne({ email: employeeEmail });
    const manager = await User.findOne({ email: managerEmail });
    
    if (!employee || !manager) {
      return res.status(404).json({ message: "User not found" });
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
});

// Serve static files for uploads
app.use('/uploads', express.static('uploads'));

// Create uploads directory if it doesn't exist
const fs = require('fs');
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/expenses', require('./routes/expenses'));
app.use('/api/approval', require('./routes/approval'));
app.use('/api/admin', require('./routes/admin'));

// Basic route
app.get('/', (req, res) => {
  res.json({ message: 'Expense Management API is running!' });
});

// Handle 404
app.use((req, res, next) => {
  res.status(404).json({ error: 'Route not found' });
});

// Handle errors
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});