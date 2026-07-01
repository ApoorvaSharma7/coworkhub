/**
 * Seeds the database with demo users, workspaces, rooms, and a membership plan.
 * Run with: npm run seed
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');

const User = require('../models/User');
const Workspace = require('../models/Workspace');
const Room = require('../models/Room');
const { MembershipPlan } = require('../models/Membership');
const Booking = require('../models/Booking');
const { Membership } = require('../models/Membership');

const run = async () => {
  await connectDB();

  console.log('Clearing existing data...');
  await Promise.all([
    User.deleteMany({}),
    Workspace.deleteMany({}),
    Room.deleteMany({}),
    MembershipPlan.deleteMany({}),
    Booking.deleteMany({}),
    Membership.deleteMany({}),
  ]);

  console.log('Creating users...');
  const admin = await User.create({
    name: 'Admin User',
    email: 'admin@coworkhub.dev',
    password: 'password123',
    role: 'admin',
  });

  const owner = await User.create({
    name: 'Olivia Owner',
    email: 'owner@coworkhub.dev',
    password: 'password123',
    role: 'owner',
  });

  const member = await User.create({
    name: 'Max Member',
    email: 'member@coworkhub.dev',
    password: 'password123',
    role: 'member',
  });

  console.log('Creating workspaces...');
  const workspace1 = await Workspace.create({
    name: 'Horizon Hub',
    description: 'A bright, quiet space in the heart of downtown, ideal for focused work.',
    location: 'Sector 17, Chandigarh',
    amenities: ['Wi-Fi', 'Coffee', 'Printer', 'Parking'],
    owner: owner._id,
  });

  const workspace2 = await Workspace.create({
    name: 'Northline Coworks',
    description: 'Modern coworking space with dedicated meeting rooms and a rooftop lounge.',
    location: 'Model Town, Ludhiana',
    amenities: ['Wi-Fi', 'Whiteboard', 'Projector', 'Snacks'],
    owner: owner._id,
  });

  console.log('Creating rooms/desks...');
  await Room.insertMany([
    { workspace: workspace1._id, name: 'Desk A1', type: 'desk', capacity: 1, pricePerHour: 5 },
    { workspace: workspace1._id, name: 'Desk A2', type: 'desk', capacity: 1, pricePerHour: 5 },
    { workspace: workspace1._id, name: 'Boardroom', type: 'meeting_room', capacity: 8, pricePerHour: 25 },
    { workspace: workspace2._id, name: 'Desk B1', type: 'desk', capacity: 1, pricePerHour: 6 },
    { workspace: workspace2._id, name: 'Huddle Room', type: 'meeting_room', capacity: 4, pricePerHour: 18 },
  ]);

  console.log('Creating membership plans...');
  await MembershipPlan.insertMany([
    { name: 'Basic', description: 'Pay-as-you-go access', price: 0, durationInDays: 30, perks: ['Book any desk'] },
    {
      name: 'Pro',
      description: 'For regular coworkers',
      price: 49,
      durationInDays: 30,
      perks: ['10% off bookings', 'Priority support'],
    },
    {
      name: 'Business',
      description: 'For small teams',
      price: 149,
      durationInDays: 30,
      perks: ['20% off bookings', 'Free meeting room credits', 'Dedicated support'],
    },
  ]);

  console.log('Seed complete. Demo accounts (password: password123):');
  console.log(`  Admin:  ${admin.email}`);
  console.log(`  Owner:  ${owner.email}`);
  console.log(`  Member: ${member.email}`);

  await mongoose.connection.close();
  process.exit(0);
};

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
