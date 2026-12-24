const { Router } = require('express');
const controller = require('../controllers/paymentController');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { withReason } = require('../validators/booking');
const { idParams } = require('../validators/common');

// API theo từng khoản tiền. API theo đơn nằm trong bookingRoutes.
const router = Router();
router.use(authenticate, authorize('admin'));
router.post('/:id/confirm', validate({ params: idParams }), controller.confirm);
router.post('/:id/reject', validate({ params: idParams, body: withReason }), controller.reject);
router.post('/:id/void', validate({ params: idParams, body: withReason }), controller.voidPayment);

module.exports = router;
