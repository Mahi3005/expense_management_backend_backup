const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const { 
  createUser, 
  getCompanyUsers, 
  assignManager,
  createApprovalFlow,
  getApprovalFlows 
} = require('../controllers/adminController');

const router = express.Router();

router.use(auth);
router.use(authorize('admin'));

router.post('/users', createUser);
router.get('/users', getCompanyUsers);
router.post('/assign-manager', assignManager);
router.post('/approval-flows', createApprovalFlow);
router.get('/approval-flows', getApprovalFlows);

module.exports = router;