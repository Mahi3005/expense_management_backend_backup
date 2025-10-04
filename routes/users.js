const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const { getCountriesCurrencies } = require('../utils/currencyConverter');

const router = express.Router();

router.use(auth);

// Get user profile
router.get('/me', (req, res) => {
  res.json({ user: req.user });
});

// Get countries and currencies for dropdowns
router.get('/countries-currencies', async (req, res) => {
  try {
    const countries = await getCountriesCurrencies();
    res.json({
      status: 'success',
      data: { countries }
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;