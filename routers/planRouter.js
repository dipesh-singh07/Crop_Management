const express = require('express');
const router = express.Router();

const {
  getCatalog,
  getCatalogById,
  generatePlan,
  getCropPlan,
  updatePlanActivities
} = require('../controllers/planController');

const { protect } = require('../middleware/auth');

router.get('/catalog', getCatalog);
router.get('/catalog/:id', getCatalogById);

router.post('/generate', protect, generatePlan);
router.get('/:cropId', protect, getCropPlan);
router.put('/:cropId/activities', protect, updatePlanActivities);

module.exports = router;
