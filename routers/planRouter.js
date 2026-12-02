const express = require('express');
const router = express.Router();

/**
 * =========================================================================
 * PLAN ROUTER (routers/planRouter.js)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Routes all /api/plans requests to planController methods:
 * 1. GET  /api/plans/catalog              -> List reference crops from catalog
 * 2. GET  /api/plans/catalog/:id          -> Detailed agronomic reference data
 * 3. POST /api/plans/generate             -> Generate a personalized crop plan
 * 4. GET  /api/plans/:cropId              -> Retrieve crop plan & budget breakdown
 * 5. PUT  /api/plans/:cropId/activities   -> Update plan activity selection & costs
 * 
 * WHY WE NEED THIS:
 * Keeps routing modular and clean according to our Blinkit clone architecture:
 * Client -> Router -> Middleware -> Controller -> Model
 * =========================================================================
 */

const {
  getCatalog,
  getCatalogById,
  generatePlan,
  getCropPlan,
  updatePlanActivities
} = require('../controllers/planController');

const { protect } = require('../middleware/auth');

// Public / Semi-public Catalog Routes (Browse available crops)
router.get('/catalog', getCatalog);
router.get('/catalog/:id', getCatalogById);

// Protected Planning Operations (Requires authenticated farmer)
router.post('/generate', protect, generatePlan);
router.get('/:cropId', protect, getCropPlan);
router.put('/:cropId/activities', protect, updatePlanActivities);

module.exports = router;
