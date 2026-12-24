const { before, after, beforeEach } = require('node:test');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const request = require('supertest');

process.env.JWT_SECRET = 'chi-dung-cho-kiem-thu';
process.env.CLOUDINARY_URL = ''; // Kiểm thử không bao giờ gọi Cloudinary thật.

const { connectDb } = require('../src/config/db');
const createApp = require('../src/app');
const User = require('../src/models/User');
const Package = require('../src/models/Package');
const { hashPassword } = require('../src/services/authService');

const PASSWORD = 'matkhau123';
const ctx = {};

function setup() {
  let mongo;
  let passwordHash;
  before(async () => {
    mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    await connectDb(mongo.getUri('test'));
    passwordHash = await hashPassword(PASSWORD);
  });
  after(async () => {
    await mongoose.disconnect();
    await mongo?.stop();
  });
  beforeEach(async () => {
    await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
    ctx.api = request(createApp()); // App mới để bộ đếm đăng nhập không dính giữa các ca.
    ctx.makeUser = async (role, extra = {}) => {
      const user = await User.create({
        fullName: `Test ${role}`, email: `${role}@test.vn`, phone: '0912345678', role, passwordHash, ...extra,
      });
      const res = await ctx.api.post('/api/v1/auth/login').send({ email: user.email, password: PASSWORD });
      return { user, auth: { Authorization: `Bearer ${res.body.data.token}` } };
    };
    ctx.makePackage = (extra = {}) => Package.create({
      name: 'Chân dung', description: 'Mô tả', category: 'portrait', price: 1000000,
      durationMinutes: 60, includedPhotos: 10, extraPhotoPrice: 50000, maxRevisions: 1, ...extra,
    });
    // Gửi yêu cầu chụp qua API; trả nguyên response để ca kiểm thử tự kiểm tra.
    ctx.postBooking = (auth, packageId, extra = {}) => ctx.api.post('/api/v1/bookings').set(auth).send({
      packageId, preferredDate: '2099-01-15', preferredSlot: 'morning',
      locationType: 'studio', peopleCount: 2, ...extra,
    });
    // Tạo nhanh nhân viên không cần đăng nhập.
    ctx.makeStaff = (name, positions) => User.create({
      fullName: name, email: `${name}@test.vn`, phone: '0912345678', role: 'staff', positions, passwordHash,
    });
  });
  return ctx;
}

module.exports = { setup, PASSWORD };
