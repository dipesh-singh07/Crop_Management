const express = require('express');
const router = express.Router();

/**
 * =========================================================================
 * CROP ROUTER (routers/cropRouter.js)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Directs all /api/crops requests to the corresponding cropController methods.
 * 
 * WHY WE NEED THIS:
 * Keeps routing modular and separated from business logic.
 * 
 * SECURITY PATTERN:
 * Notice: `router.use(protect)`.
 * This Express pattern automatically mounts the `protect` middleware on ALL
 * sub-routes defined in this router. No unauthenticated user can reach any
 * crop endpoint.
 * =========================================================================
 */

const {
  createCrop,
  getCrops,
  getCrop,
  updateCrop,
  deleteCrop,
  getCropEstimate
} = require('../controllers/cropController');

const { protect } = require('../middleware/auth');

// Apply authentication middleware to all crop routes below
router.use(protect);

// Collection routes: /api/crops
router.route('/')
  .post(createCrop)  // Add a new crop record
  .get(getCrops);    // List crops (with ?status= and ?search= support)

// Stretch goal route: /api/crops/:id/estimate
router.get('/:id/estimate', getCropEstimate);

// Individual item routes: /api/crops/:id
router.route('/:id')
  .get(getCrop)       // Get single crop
  .put(updateCrop)     // Update crop
  .delete(deleteCrop); // Delete crop

module.exports = router;
