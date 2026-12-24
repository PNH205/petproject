const { Router } = require('express');
const controller = require('../controllers/userController');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const schemas = require('../validators/user');
const { idParams } = require('../validators/common');

const router = Router();
router.use(authenticate, authorize('admin'));
router.get('/', validate({ query: schemas.listUsers }), controller.list);
router.post('/', validate({ body: schemas.createStaff }), controller.create);
router.put('/:id', validate({ params: idParams, body: schemas.updateUser }), controller.update);
router.put('/:id/status', validate({ params: idParams, body: schemas.setStatus }), controller.setStatus);

module.exports = router;
