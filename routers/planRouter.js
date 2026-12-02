const express = require('express');
const router = express.Router();
const planController = require('../controllers/planController');
const { protect } = require('../middleware/auth');

router.get('/catalog', planController.getCatalog);
router.get('/catalog/:id', planController.getCatalogById);
router.post('/generate', protect, planController.generatePlan);
router.get('/:cropId', protect, planController.getCropPlan);
router.put('/:cropId/activities', protect, planController.updatePlanActivities);

module.exports = router;
