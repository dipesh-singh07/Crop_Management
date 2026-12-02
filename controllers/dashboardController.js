const Crop = require('../models/Crop');
const Activity = require('../models/Activity');
const Expense = require('../models/Expense');
const { toAcres, computeCropBudgetSummary } = require('../utils/calculator');

/**
 * =========================================================================
 * DASHBOARD CONTROLLER (controllers/dashboardController.js)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Aggregates high-level farm metrics, upcoming harvests, pending task
 * reminders, and unified financial summaries for the logged-in farmer.
 * Exports `getDashboardData(userId)` so both `/api/dashboard` and SSR `/dashboard`
 * share one authoritative aggregation path.
 * =========================================================================
 */

const getDashboardData = async (userId) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [crops, allActivities, allExpenses, upcomingHarvests, recentActivities, upcomingTasks] =
    await Promise.all([
      Crop.find({ user: userId }).sort({ createdAt: -1 }),
      Activity.find({ user: userId }).select('category estimatedCost actualCost cost isSelected status scheduledDate'),
      Expense.find({ user: userId }).select('category amount activity'),
      Crop.find({
        user: userId,
        status: { $ne: 'harvested' },
        expectedHarvestDate: { $gte: today }
      })
        .sort({ expectedHarvestDate: 1 })
        .limit(5),
      Activity.find({ user: userId })
        .populate('crop', 'name status')
        .sort({ date: -1, createdAt: -1 })
        .limit(6),
      Activity.find({
        user: userId,
        status: 'pending',
        isSelected: { $ne: false },
        scheduledDate: { $lte: nextWeek }
      })
        .populate('crop', 'name status')
        .sort({ scheduledDate: 1 })
        .limit(8)
    ]);

  const cropsByStatus = {
    planned: 0,
    growing: 0,
    ready: 0,
    harvested: 0
  };

  let totalLandAreaAcres = 0;
  crops.forEach((crop) => {
    if (Object.prototype.hasOwnProperty.call(cropsByStatus, crop.status)) {
      cropsByStatus[crop.status] += 1;
    }
    totalLandAreaAcres += toAcres(crop.landArea, crop.landUnit || 'acres');
  });

  const budget = computeCropBudgetSummary(allActivities, allExpenses);

  let pendingTasksCount = 0;
  let overdueTasksCount = 0;
  allActivities.forEach((act) => {
    if (act.status === 'pending' && act.isSelected !== false) {
      pendingTasksCount += 1;
      if (act.scheduledDate && new Date(act.scheduledDate) < today) {
        overdueTasksCount += 1;
      }
    }
  });

  return {
    summary: {
      totalCrops: crops.length,
      activeCrops: cropsByStatus.growing + cropsByStatus.ready + cropsByStatus.planned,
      totalLandAreaAcres: Math.round(totalLandAreaAcres * 100) / 100,
      totalPlannedBudget: budget.totalEstimated,
      totalOperationalCost: budget.totalActual,
      pendingTasksCount,
      overdueTasksCount
    },
    cropsByStatus,
    costByCategory: budget.breakdown,
    upcomingHarvests,
    upcomingTasks,
    recentActivities
  };
};

/**
 * @desc    Get aggregated dashboard summary for authenticated farmer
 * @route   GET /api/dashboard
 * @access  Private (Farmer only)
 */
const getDashboard = async (req, res, next) => {
  try {
    const data = await getDashboardData(req.user.id);

    res.status(200).json({
      success: true,
      data
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboard,
  getDashboardData
};
