const { Router } = require('express');
const controller = require('../controllers/statsController');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const schemas = require('../validators/stats');

const router = Router();
router.use(authenticate, authorize('admin'));
router.get('/overview', validate({ query: schemas.overview }), controller.overview);

module.exports = router;
