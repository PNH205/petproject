const mongoose = require('mongoose');
const User = require('../models/User');
const Package = require('../models/Package');

async function connectDb(uri) {
  await mongoose.connect(uri);
  // Chờ tạo xong index, đặc biệt là index duy nhất của email.
  await Promise.all([User.init(), Package.init()]);
}

module.exports = { connectDb, disconnectDb: () => mongoose.disconnect() };
