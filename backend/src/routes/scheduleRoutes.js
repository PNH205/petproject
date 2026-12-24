const { Router } = require('express');
const controller = require('../controllers/scheduleController');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const schemas = require('../validators/schedule');
const { idParams } = require('../validators/common');

const router = Router();
router.use(authenticate, authorize('admin', 'staff'));
router.get('/', validate({ query: schemas.listSchedules }), controller.list);
router.get('/available-staff', authorize('admin'), validate({ query: schemas.availableStaff }), controller.availableStaff);
router.post('/day-offs', validate({ body: schemas.createDayOff }), controller.createDayOff);
router.delete('/day-offs/:id', validate({ params: idParams }), controller.deleteDayOff);

module.exports = router;
