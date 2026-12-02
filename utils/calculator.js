/**
 * Yield, Budget, and Profit Estimator Utility
 *
 * Helpers to calculate estimated crop yields, operational costs,
 * expected gross revenue, projected net profit, and unified budget breakdowns.
 */

const LAND_UNIT_TO_ACRES = {
  acres: 1,
  hectares: 2.47105,
  bigha: 0.625
};

const BUDGET_CATEGORIES = [
  'seeds',
  'irrigation',
  'fertilizer',
  'labour',
  'pest-control',
  'machinery',
  'other'
];

const toAcres = (landArea, landUnit = 'acres') => {
  const area = Number(landArea) || 0;
  const factor = LAND_UNIT_TO_ACRES[landUnit] || 1;
  return Math.round(area * factor * 1000) / 1000;
};

const calculateCropEstimates = (
  landArea,
  yieldPerUnit,
  pricePerUnit,
  totalActualCosts = 0,
  totalEstimatedCosts = 0,
  actualYield = 0,
  actualSellingPrice = 0
) => {
  const area = Number(landArea) || 0;
  const unitYield = Number(yieldPerUnit) || 0;
  const unitPrice = Number(pricePerUnit) || 0;
  const actualCosts = Number(totalActualCosts) || 0;
  const estimatedCosts = Number(totalEstimatedCosts) || 0;

  // 1. Total Estimated Yield (area * expected yield per unit area)
  const totalYield = area * unitYield;

  // 2. Estimated Revenue (Total Yield * Price per unit)
  const estimatedRevenue = totalYield * unitPrice;

  // 3. Use actual expenses if recorded, otherwise fall back to planned estimated cost for projection
  const expenseBasis = actualCosts > 0 ? actualCosts : estimatedCosts;
  const estimatedProfit = estimatedRevenue - expenseBasis;

  // 4. Actual harvest realization (if recorded)
  const realizedYield = Number(actualYield) || 0;
  const realizedPrice = Number(actualSellingPrice) || 0;
  const actualRevenue = realizedYield * realizedPrice;
  const actualProfit = actualRevenue - actualCosts;

  return {
    landArea: area,
    yieldPerUnit: unitYield,
    pricePerUnit: unitPrice,
    totalYield: Math.round(totalYield * 100) / 100,
    totalExpenses: Math.round(actualCosts * 100) / 100,
    totalEstimatedCosts: Math.round(estimatedCosts * 100) / 100,
    expenseBasis: Math.round(expenseBasis * 100) / 100,
    estimatedRevenue: Math.round(estimatedRevenue * 100) / 100,
    estimatedProfit: Math.round(estimatedProfit * 100) / 100,
    actualYield: Math.round(realizedYield * 100) / 100,
    actualSellingPrice: Math.round(realizedPrice * 100) / 100,
    actualRevenue: Math.round(actualRevenue * 100) / 100,
    actualProfit: Math.round(actualProfit * 100) / 100
  };
};

/**
 * Computes categorized Estimated vs Actual cost breakdown without double-counting:
 * - Estimated comes from selected planned activities (`isSelected !== false`).
 * - Actual comes from all Expense documents PLUS any Activity.cost for activities
 *   that do NOT have linked Expense records.
 */
const computeCropBudgetSummary = (activities = [], expenses = []) => {
  const breakdown = {};
  BUDGET_CATEGORIES.forEach((cat) => {
    breakdown[cat] = { estimated: 0, actual: 0, difference: 0 };
  });

  let totalEstimated = 0;
  const linkedActivityIds = new Set();

  expenses.forEach((exp) => {
    if (exp.activity) {
      linkedActivityIds.add(String(exp.activity._id || exp.activity));
    }
    const cat = breakdown[exp.category] ? exp.category : 'other';
    const amt = Number(exp.amount) || 0;
    breakdown[cat].actual += amt;
  });

  activities.forEach((act) => {
    const cat = breakdown[act.category] ? act.category : 'other';
    if (act.isSelected !== false) {
      const est = Number(act.estimatedCost) || 0;
      breakdown[cat].estimated += est;
      totalEstimated += est;
    }

    const actId = String(act._id);
    if (!linkedActivityIds.has(actId)) {
      const actActual = Number(act.actualCost ?? act.cost) || 0;
      if (actActual > 0) {
        breakdown[cat].actual += actActual;
      }
    }
  });

  let totalActual = 0;
  BUDGET_CATEGORIES.forEach((cat) => {
    breakdown[cat].estimated = Math.round(breakdown[cat].estimated * 100) / 100;
    breakdown[cat].actual = Math.round(breakdown[cat].actual * 100) / 100;
    breakdown[cat].difference =
      Math.round((breakdown[cat].actual - breakdown[cat].estimated) * 100) / 100;
    totalActual += breakdown[cat].actual;
  });

  totalEstimated = Math.round(totalEstimated * 100) / 100;
  totalActual = Math.round(totalActual * 100) / 100;

  return {
    breakdown,
    totalEstimated,
    totalActual,
    totalDifference: Math.round((totalActual - totalEstimated) * 100) / 100
  };
};

/**
 * Synchronizes a Crop's totalEstimatedCost and totalActualCost in MongoDB.
 */
const syncCropTotals = async (cropId, userId) => {
  const Activity = require('../models/Activity');
  const Expense = require('../models/Expense');
  const Crop = require('../models/Crop');

  const [activities, expenses] = await Promise.all([
    Activity.find({ crop: cropId, user: userId }).select('category estimatedCost actualCost cost isSelected'),
    Expense.find({ crop: cropId, user: userId }).select('category amount activity')
  ]);

  const budget = computeCropBudgetSummary(activities, expenses);

  await Crop.updateOne(
    { _id: cropId, user: userId },
    {
      $set: {
        totalEstimatedCost: budget.totalEstimated,
        totalActualCost: budget.totalActual
      }
    }
  );

  return budget;
};

module.exports = {
  LAND_UNIT_TO_ACRES,
  BUDGET_CATEGORIES,
  toAcres,
  calculateCropEstimates,
  computeCropBudgetSummary,
  syncCropTotals
};
