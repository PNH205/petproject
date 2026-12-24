const mongoose = require('mongoose');
const User = require('../models/User');
const Package = require('../models/Package');
const Booking = require('../models/Booking');
const CrewSchedule = require('../models/CrewSchedule');
const Photo = require('../models/Photo');
const Payment = require('../models/Payment');
const BookingLog = require('../models/BookingLog');
const Notification = require('../models/Notification');

const MODELS = [User, Package, Booking, CrewSchedule, Photo, Payment, BookingLog, Notification];

async function connectDb(uri) {
  await mongoose.connect(uri);
  // Chờ tạo xong index, đặc biệt là các index duy nhất.
  await Promise.all(MODELS.map((m) => m.init()));
}

module.exports = { connectDb, disconnectDb: () => mongoose.disconnect() };
