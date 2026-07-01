const express = require('express');
const { body } = require('express-validator');
const {
  getPlans,
  createPlan,
  updatePlan,
  deletePlan,
  subscribe,
  getMyMemberships,
  cancelMembership,
} = require('../controllers/membershipController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

const router = express.Router();

const planValidation = [
  body('name').trim().notEmpty().withMessage('Plan name is required'),
  body('price').isFloat({ min: 0 }).withMessage('price must be a positive number'),
  body('durationInDays').isInt({ min: 1 }).withMessage('durationInDays must be at least 1'),
];

router.get('/plans', getPlans);
router.post('/plans', protect, authorize('admin'), planValidation, createPlan);
router.put('/plans/:id', protect, authorize('admin'), updatePlan);
router.delete('/plans/:id', protect, authorize('admin'), deletePlan);

router.post('/subscribe', protect, subscribe);
router.get('/mine', protect, getMyMemberships);
router.patch('/:id/cancel', protect, cancelMembership);

module.exports = router;
