const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test_secret';
process.env.SESSION_SECRET = 'test_session_secret';
process.env.NODE_ENV = 'test';

let mongoServer;
let app;
let ownerToken;
let memberToken;
let workspaceId;
let roomId;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongoServer.getUri();
  await mongoose.connect(process.env.MONGO_URI);
  app = require('../server');

  // Create an owner and a member to use across tests
  const ownerRes = await request(app).post('/api/auth/register').send({
    name: 'Test Owner',
    email: 'owner-test@example.com',
    password: 'password123',
    role: 'owner',
  });
  ownerToken = ownerRes.body.token;

  const memberRes = await request(app).post('/api/auth/register').send({
    name: 'Test Member',
    email: 'member-test@example.com',
    password: 'password123',
  });
  memberToken = memberRes.body.token;
});

afterAll(async () => {
  await mongoose.connection.close();
  await mongoServer.stop();
});

describe('Workspace + Room API', () => {
  it('rejects workspace creation from a member (RBAC)', async () => {
    const res = await request(app)
      .post('/api/workspaces')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ name: 'Should Fail', location: 'Nowhere' });
    expect(res.statusCode).toBe(403);
  });

  it('allows an owner to create a workspace', async () => {
    const res = await request(app)
      .post('/api/workspaces')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Test Hub', location: 'Ludhiana', amenities: ['Wi-Fi'] });
    expect(res.statusCode).toBe(201);
    expect(res.body.name).toBe('Test Hub');
    workspaceId = res.body._id;
  });

  it('allows the owner to add a room to their workspace', async () => {
    const res = await request(app)
      .post(`/api/workspaces/${workspaceId}/rooms`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Desk 1', type: 'desk', capacity: 1, pricePerHour: 5 });
    expect(res.statusCode).toBe(201);
    roomId = res.body._id;
  });

  it('lists workspaces publicly with pagination metadata', async () => {
    const res = await request(app).get('/api/workspaces');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(res.body).toHaveProperty('pagination');
  });
});

describe('Booking API', () => {
  it('lets a member book an available desk', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ roomId, date: '2026-08-01', startTime: '09:00', endTime: '11:00' });
    expect(res.statusCode).toBe(201);
    expect(res.body.totalPrice).toBe(10);
  });

  it('rejects an overlapping booking for the same desk/time', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ roomId, date: '2026-08-01', startTime: '10:00', endTime: '12:00' });
    expect(res.statusCode).toBe(409);
  });

  it("returns the member's booking history", async () => {
    const res = await request(app)
      .get('/api/bookings/mine')
      .set('Authorization', `Bearer ${memberToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });
});
