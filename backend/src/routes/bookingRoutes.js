const { Router } = require('express');
const controller = require('../controllers/bookingController');
const photoController = require('../controllers/photoController');
const { authenticate, authorize } = require('../middlewares/auth');
const { imageBatch } = require('../middlewares/upload');
const validate = require('../middlewares/validate');
const schemas = require('../validators/booking');
const { listPhotos } = require('../validators/photo');
const { idParams } = require('../validators/common');

const router = Router();
const customerOnly = authorize('customer');
const adminOnly = authorize('admin');
const studioOnly = authorize('admin', 'staff');
const withId = (body) => validate({ params: idParams, body });

router.use(authenticate);
router.post('/', customerOnly, validate({ body: schemas.createBooking }), controller.create);
router.get('/', validate({ query: schemas.listBookings }), controller.list);
router.get('/:id', validate({ params: idParams }), controller.get);
router.put('/:id', customerOnly, validate({ params: idParams, body: schemas.updateBooking }), controller.update);
router.post('/:id/confirm', adminOnly, withId(schemas.setSchedule), controller.confirm);
router.post('/:id/reject', adminOnly, withId(schemas.withReason), controller.reject);
router.post('/:id/cancel', authorize('customer', 'admin'), withId(schemas.withReason), controller.cancel);
router.put('/:id/schedule', adminOnly, withId(schemas.setSchedule), controller.reschedule);
router.put('/:id/editor', adminOnly, withId(schemas.setEditor), controller.setEditor);
router.post('/:id/mark-shot', studioOnly, validate({ params: idParams }), controller.markShot);
router.post('/:id/publish-draft', studioOnly, validate({ params: idParams }), controller.publishDraft);
router.post('/:id/submit-selection', customerOnly, validate({ params: idParams }), controller.submitSelection);
router.post('/:id/reopen-selection', adminOnly, withId(schemas.withReason), controller.reopenSelection);
router.post('/:id/publish-final', studioOnly, validate({ params: idParams }), controller.publishFinal);
router.post('/:id/request-revision', customerOnly, validate({ params: idParams }), controller.requestRevision);
router.post('/:id/approve', customerOnly, validate({ params: idParams }), controller.approve);
router.get('/:id/photos', validate({ params: idParams, query: listPhotos }), photoController.list);
router.post('/:id/photos', studioOnly, imageBatch('photos', 10), validate({ params: idParams }), photoController.uploadDrafts);
router.get('/:id/logs', validate({ params: idParams }), controller.logs);

module.exports = router;
