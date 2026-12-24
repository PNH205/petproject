const { Router } = require('express');
const controller = require('../controllers/photoController');
const { authenticate, authorize } = require('../middlewares/auth');
const { singleImage } = require('../middlewares/upload');
const validate = require('../middlewares/validate');
const schemas = require('../validators/photo');
const { idParams } = require('../validators/common');

// API theo từng ảnh. API theo album nằm trong bookingRoutes.
const router = Router();
router.use(authenticate);
router.put('/:id/selection', authorize('customer'), validate({ params: idParams, body: schemas.setSelection }), controller.setSelection);
router.put('/:id/final', authorize('admin', 'staff'), singleImage('photo'), validate({ params: idParams }), controller.uploadFinal);
router.put('/:id/revision', authorize('customer'), validate({ params: idParams, body: schemas.setRevision }), controller.setRevision);
router.get('/:id/download', validate({ params: idParams, query: schemas.downloadPhoto }), controller.download);
router.delete('/:id', authorize('admin', 'staff'), validate({ params: idParams }), controller.remove);

module.exports = router;
