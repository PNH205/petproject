const { Router } = require('express');
const controller = require('../controllers/notificationController');
const { authenticate } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const schemas = require('../validators/notification');
const { idParams } = require('../validators/common');

const router = Router();
router.use(authenticate);
router.get('/', validate({ query: schemas.listNotifications }), controller.list);
router.put('/read-all', controller.markAllRead);
router.put('/:id/read', validate({ params: idParams }), controller.markRead);

module.exports = router;
