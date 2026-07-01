const { validationResult } = require('express-validator');
const asyncHandler = require('../utils/asyncHandler');
const { MembershipPlan, Membership } = require('../models/Membership');

// @desc    List all active membership plans
// @route   GET /api/memberships/plans
// @access  Public
const getPlans = asyncHandler(async (req, res) => {
  const plans = await MembershipPlan.find({ isActive: true }).sort({ price: 1 });
  res.json(plans);
});

// @desc    Create a membership plan
// @route   POST /api/memberships/plans
// @access  Private (admin)
const createPlan = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  const { name, description, price, durationInDays, perks } = req.body;
  const plan = await MembershipPlan.create({ name, description, price, durationInDays, perks });
  res.status(201).json(plan);
});

// @desc    Update a membership plan
// @route   PUT /api/memberships/plans/:id
// @access  Private (admin)
const updatePlan = asyncHandler(async (req, res) => {
  const plan = await MembershipPlan.findById(req.params.id);
  if (!plan) return res.status(404).json({ message: 'Plan not found' });

  const fields = ['name', 'description', 'price', 'durationInDays', 'perks', 'isActive'];
  fields.forEach((field) => {
    if (req.body[field] !== undefined) plan[field] = req.body[field];
  });

  await plan.save();
  res.json(plan);
});

// @desc    Delete a membership plan
// @route   DELETE /api/memberships/plans/:id
// @access  Private (admin)
const deletePlan = asyncHandler(async (req, res) => {
  const plan = await MembershipPlan.findById(req.params.id);
  if (!plan) return res.status(404).json({ message: 'Plan not found' });
  await plan.deleteOne();
  res.json({ message: 'Plan removed' });
});

// @desc    Subscribe the logged-in user to a plan
// @route   POST /api/memberships/subscribe
// @access  Private
const subscribe = asyncHandler(async (req, res) => {
  const { planId } = req.body;
  const plan = await MembershipPlan.findById(planId);
  if (!plan || !plan.isActive) {
    return res.status(404).json({ message: 'Plan not found or inactive' });
  }

  const startDate = new Date();
  const endDate = new Date(startDate.getTime() + plan.durationInDays * 24 * 60 * 60 * 1000);

  const membership = await Membership.create({
    user: req.user._id,
    plan: plan._id,
    startDate,
    endDate,
    status: 'active',
  });

  res.status(201).json(membership);
});

// @desc    Get logged-in user's membership history
// @route   GET /api/memberships/mine
// @access  Private
const getMyMemberships = asyncHandler(async (req, res) => {
  const memberships = await Membership.find({ user: req.user._id })
    .populate('plan')
    .sort({ createdAt: -1 });
  res.json(memberships);
});

// @desc    Cancel a membership
// @route   PATCH /api/memberships/:id/cancel
// @access  Private
const cancelMembership = asyncHandler(async (req, res) => {
  const membership = await Membership.findById(req.params.id);
  if (!membership) return res.status(404).json({ message: 'Membership not found' });

  if (membership.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not authorized' });
  }

  membership.status = 'cancelled';
  await membership.save();
  res.json({ message: 'Membership cancelled', membership });
});

module.exports = {
  getPlans,
  createPlan,
  updatePlan,
  deletePlan,
  subscribe,
  getMyMemberships,
  cancelMembership,
};
