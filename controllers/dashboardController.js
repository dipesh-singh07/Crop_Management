const mongoose = require('mongoose');
const Crop = require('../models/Crop');
const Activity = require('../models/Activity');

/**
 * =========================================================================
 * DASHBOARD CONTROLLER (controllers/dashboardController.js)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Aggregates high-level farm metrics and summaries for the logged-in farmer:
 * 1. Total crop count.
 * 2. Crops grouped by lifecycle status (planned, growing, ready, harvested).
 * 3. Upcoming harvests (crops with harvest dates approaching in the future).
 * 4. Recent farming activities feed.
 * 5. Cumulative operational investment (total expenses logged across all activities).
 * 
 * WHY WE NEED THIS:
 * The dashboard is the command center for the farmer. Rather than forcing the client
 * to make 4 or 5 separate API requests, this controller bundles all vital data
 * into a single fast, optimized payload.
 * 
 * PERFORMANCE STRATEGY:
 * We use Promise.all() to run database queries concurrently rather than sequentially.
 * This cuts response latency significantly.
 * =========================================================================
 */

/**
 * @desc    Get aggregated dashboard summary for authenticated farmer
 * @route   GET /api/dashboard
 * @access  Private (Farmer only)
 */
const getDashboard = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Start of today

    // Run independent aggregation queries concurrently using Promise.all()
    const [
      totalCrops,
      statusBreakdown,
      upcomingHarvests,
      recentActivities,
      totalExpensesResult
    ] = await Promise.all([
      // 1. Total crops count for this farmer
      Crop.countDocuments({ user: userId }),

      // 2. Count crops grouped by status using MongoDB Aggregation Pipeline
      Crop.aggregate([
        { $match: { user: new mongoose.Types.ObjectId(userId) } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),

      // 3. Upcoming harvests: active crops whose harvest date is today or in the future
      Crop.find({
        user: userId,
        status: { $ne: 'harvested' }, // Exclude already harvested crops
        expectedHarvestDate: { $gte: today }
      })
        .sort({ expectedHarvestDate: 1 }) // Chronological order (nearest first)
        .limit(5),

      // 4. Most recent farming activities
      Activity.find({ user: userId })
        .populate('crop', 'name status')
        .sort({ date: -1, createdAt: -1 })
        .limit(5),

      // 5. Total operational expenses incurred across all farming activities
      Activity.aggregate([
        { $match: { user: new mongoose.Types.ObjectId(userId) } },
        { $group: { _id: null, totalSpent: { $sum: '$cost' } } }
      ])
    ]);

    // Format the status breakdown into a clean key-value object
    const cropsByStatus = {
      planned: 0,
      growing: 0,
      ready: 0,
      harvested: 0
    };

    statusBreakdown.forEach((group) => {
      if (cropsByStatus.hasOwnProperty(group._id)) {
        cropsByStatus[group._id] = group.count;
      }
    });

    const totalOperationalCost = totalExpensesResult.length > 0
      ? totalExpensesResult[0].totalSpent
      : 0;

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalCrops,
          activeCrops: cropsByStatus.growing + cropsByStatus.ready + cropsByStatus.planned,
          totalOperationalCost: Math.round(totalOperationalCost * 100) / 100
        },
        cropsByStatus,
        upcomingHarvests,
        recentActivities
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboard
};
