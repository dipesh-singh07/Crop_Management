const express = require('express');
const router = express.Router();

/**
 * =========================================================================
 * ACTIVITY ROUTER (routers/activityRouter.js)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Routes all /api/activities requests to activityController methods.
 * 
 * WHY WE NEED THIS:
 * Preserves strict Blinkit clone architecture:
 * Client -> Router -> Middleware -> Controller -> Model
 * 
 * All routes here are automatically protected with the `protect` middleware.
 * =========================================================================
 */

const {
  createActivity,
  getActivities,
  getActivity,
  updateActivity,
  updateActivityStatus,
  deleteActivity
} = require('../controllers/activityController');

const { protect } = require('../middleware/auth');

// Protect all activity endpoints
router.use(protect);

// Collection endpoints: /api/activities
router.route('/')
  .post(createActivity)  // Log a new activity
  .get(getActivities);   // Retrieve activities (supports ?cropId= and ?type=)

// Status toggle endpoint: /api/activities/:id/status
router.patch('/:id/status', updateActivityStatus);

// Individual item endpoints: /api/activities/:id
router.route('/:id')
  .get(getActivity)      // Get single activity details
  .put(updateActivity)    // Update activity record
  .delete(deleteActivity);// Delete activity record

module.exports = router;
