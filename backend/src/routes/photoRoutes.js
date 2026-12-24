const { Router } = require('express');
const controller = require('../controllers/photoController');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { setSelection } = require('../validators/photo');
const { idParams } = require('../validators/common');

// API theo từng ảnh. API theo album nằm trong bookingRoutes.
const router = Router();
router.use(authenticate);
router.put('/:id/selection', authorize('customer'), validate({ params: idParams, body: setSelection }), controller.setSelection);
router.delete('/:id', authorize('admin', 'staff'), validate({ params: idParams }), controller.remove);

module.exports = router;
