const { Router } = require('express');
const controller = require('../controllers/bookingController');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const schemas = require('../validators/booking');
const { idParams } = require('../validators/common');

const router = Router();
const customerOnly = authorize('customer');
const adminOnly = authorize('admin');
const withId = (body) => validate({ params: idParams, body });

router.use(authenticate);
router.post('/', customerOnly, validate({ body: schemas.createBooking }), controller.create);
router.get('/', validate({ query: schemas.listBookings }), controller.list);
router.get('/:id', validate({ params: idParams }), controller.get);
router.put('/:id', customerOnly, validate({ params: idParams, body: schemas.updateBooking }), controller.update);
router.post('/:id/confirm', adminOnly, withId(schemas.setSchedule), controller.confirm);
router.post('/:id/reject', adminOnly, withId(schemas.closeBooking), controller.reject);
router.post('/:id/cancel', authorize('customer', 'admin'), withId(schemas.closeBooking), controller.cancel);
router.put('/:id/schedule', adminOnly, withId(schemas.setSchedule), controller.reschedule);
router.put('/:id/editor', adminOnly, withId(schemas.setEditor), controller.setEditor);
router.get('/:id/logs', validate({ params: idParams }), controller.logs);

module.exports = router;
