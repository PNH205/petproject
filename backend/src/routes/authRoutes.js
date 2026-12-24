const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const controller = require('../controllers/authController');
const { authenticate } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const schemas = require('../validators/user');
const ApiError = require('../utils/ApiError');

module.exports = () => {
  const router = Router();
  // Chỉ đếm các lần đăng nhập thất bại.
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new ApiError(429, 'TOO_MANY_ATTEMPTS', 'Thử quá nhiều lần, vui lòng đợi 15 phút')),
  });

  router.post('/register', validate({ body: schemas.register }), controller.register);
  router.post('/login', loginLimiter, validate({ body: schemas.login }), controller.login);
  router.get('/me', authenticate, controller.me);
  router.put('/me', authenticate, validate({ body: schemas.updateMe }), controller.updateMe);
  router.put('/password', authenticate, validate({ body: schemas.changePassword }), controller.changePassword);
  return router;
};
