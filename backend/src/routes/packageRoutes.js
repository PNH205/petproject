const { Router } = require('express');
const controller = require('../controllers/packageController');
const { authenticate, optionalAuthenticate, authorize } = require('../middlewares/auth');
const { singleImage } = require('../middlewares/upload');
const validate = require('../middlewares/validate');
const schemas = require('../validators/package');
const { idParams } = require('../validators/common');

const router = Router();
const adminOnly = [authenticate, authorize('admin')];

router.get('/', optionalAuthenticate, validate({ query: schemas.listPackages }), controller.list);
router.get('/:id', optionalAuthenticate, validate({ params: idParams }), controller.get);
router.post('/', adminOnly, singleImage('cover'), validate({ body: schemas.createPackage }), controller.create);
router.put('/:id', adminOnly, singleImage('cover'), validate({ params: idParams, body: schemas.updatePackage }), controller.update);
router.delete('/:id', adminOnly, validate({ params: idParams }), controller.deactivate);

module.exports = router;
