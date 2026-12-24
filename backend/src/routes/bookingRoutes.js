const { Router } = require('express');
const controller = require('../controllers/bookingController');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const schemas = require('../validators/booking');
const { idParams } = require('../validators/common');

const router = Router();
const customerOnly = authorize('customer');

router.use(authenticate);
router.post('/', customerOnly, validate({ body: schemas.createBooking }), controller.create);
router.get('/', validate({ query: schemas.listBookings }), controller.list);
router.get('/:id', validate({ params: idParams }), controller.get);
router.put('/:id', customerOnly, validate({ params: idParams, body: schemas.updateBooking }), controller.update);
router.get('/:id/logs', validate({ params: idParams }), controller.logs);

module.exports = router;
