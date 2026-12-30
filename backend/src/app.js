const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const packageRoutes = require('./routes/packageRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const scheduleRoutes = require('./routes/scheduleRoutes');
const photoRoutes = require('./routes/photoRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const statsRoutes = require('./routes/statsRoutes');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

function createApp() {
  const app = express();
  app.set('trust proxy', env.trustProxy); // Sai số này thì giới hạn đăng nhập đếm nhầm IP.
  app.use(helmet());
  app.use(cors({ origin: env.corsOrigins }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/v1/health', (req, res) => res.json({ data: { status: 'ok', ip: req.ip } }));
  app.use('/api/v1/auth', authRoutes());
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/packages', packageRoutes);
  app.use('/api/v1/bookings', bookingRoutes);
  app.use('/api/v1/schedules', scheduleRoutes);
  app.use('/api/v1/photos', photoRoutes);
  app.use('/api/v1/payments', paymentRoutes);
  app.use('/api/v1/notifications', notificationRoutes);
  app.use('/api/v1/stats', statsRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = createApp;
