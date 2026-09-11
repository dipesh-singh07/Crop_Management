const express = require('express');
const router = express.Router();

/**
 * =========================================================================
 * DASHBOARD ROUTER (routers/dashboardRouter.js)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Routes /api/dashboard requests to the dashboardController.
 * 
 * WHY WE NEED THIS:
 * Keeps routing strictly decoupled from aggregation logic.
 * Enforces the `protect` middleware on the entire dashboard router.
 * =========================================================================
 */

const { getDashboard } = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

// Protect all dashboard routes
router.use(protect);

// GET /api/dashboard
router.get('/', getDashboard);

module.exports = router;
