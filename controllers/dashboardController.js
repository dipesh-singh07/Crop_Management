const Crop = require('../models/Crop');
const Activity = require('../models/Activity');
const Expense = require('../models/Expense');
const { toAcres, computeCropBudgetSummary } = require('../utils/calculator');

async function getDashboardData(userId) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const nextWeek = new Date(today.getTime() + 7 * 86400000);

  const [crops, activities, expenses, upcomingHarvests, recentActivities, upcomingTasks] = await Promise.all([
    Crop.find({ user: userId }).sort({ createdAt: -1 }),
    Activity.find({ user: userId }).select('category estimatedCost actualCost cost isSelected status scheduledDate'),
    Expense.find({ user: userId }).select('category amount activity'),
    Crop.find({ user: userId, status: { $ne: 'harvested' }, expectedHarvestDate: { $gte: today } })
      .sort({ expectedHarvestDate: 1 })
      .limit(5),
    Activity.find({ user: userId }).populate('crop', 'name status').sort({ date: -1, createdAt: -1 }).limit(6),
    Activity.find({ user: userId, status: 'pending', isSelected: { $ne: false }, scheduledDate: { $lte: nextWeek } })
      .populate('crop', 'name status')
      .sort({ scheduledDate: 1 })
      .limit(8)
  ]);

  const cropsByStatus = { planned: 0, growing: 0, ready: 0, harvested: 0 };
  let totalLandAreaAcres = 0;

  for (const crop of crops) {
    if (cropsByStatus[crop.status] !== undefined) cropsByStatus[crop.status] += 1;
    totalLandAreaAcres += toAcres(crop.landArea, crop.landUnit || 'acres');
  }

  const budget = computeCropBudgetSummary(activities, expenses);
  const activePending = activities.filter((a) => a.status === 'pending' && a.isSelected !== false);
  const overdueTasksCount = activePending.filter((a) => a.scheduledDate && new Date(a.scheduledDate) < today).length;

  return {
    summary: {
      totalCrops: crops.length,
      activeCrops: cropsByStatus.growing + cropsByStatus.ready + cropsByStatus.planned,
      totalLandAreaAcres: Math.round(totalLandAreaAcres * 100) / 100,
      totalPlannedBudget: budget.totalEstimated,
      totalOperationalCost: budget.totalActual,
      pendingTasksCount: activePending.length,
      overdueTasksCount
    },
    cropsByStatus,
    costByCategory: budget.breakdown,
    upcomingHarvests,
    upcomingTasks,
    recentActivities
  };
}

const dashboardController = {
  getDashboard: async (req, res, next) => {
    try {
      const data = await getDashboardData(req.user.id);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },
  getDashboardData
};

module.exports = dashboardController;
