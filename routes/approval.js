const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const { processApproval, getPendingApprovals } = require('../controllers/expenseController');

const router = express.Router();

router.use(auth);

router.post('/process', auth, processApproval);
router.get('/pending', auth, getPendingApprovals);

module.exports = router;