const LAND_UNITS = { acres: 1, hectares: 2.47105, bigha: 0.625 };
const CATEGORIES = ['seeds', 'irrigation', 'fertilizer', 'labour', 'pest-control', 'machinery', 'other'];

function pick(source, keys) {
  const result = {};
  for (const key of keys) {
    if (source[key] !== undefined) result[key] = source[key];
  }
  return result;
}

function round2(num) {
  return Math.round((Number(num) || 0) * 100) / 100;
}

function toAcres(landArea, landUnit = 'acres') {
  return Math.round((Number(landArea) || 0) * (LAND_UNITS[landUnit] || 1) * 1000) / 1000;
}

function calculateCropEstimates(landArea, yieldPerUnit, pricePerUnit, actualCosts = 0, estimatedCosts = 0, actualYield = 0, actualPrice = 0) {
  const area = Number(landArea) || 0;
  const unitYield = Number(yieldPerUnit) || 0;
  const unitPrice = Number(pricePerUnit) || 0;
  const totalYield = area * unitYield;
  const estimatedRevenue = totalYield * unitPrice;
  const expenseBasis = (Number(actualCosts) || 0) > 0 ? Number(actualCosts) : (Number(estimatedCosts) || 0);
  const realizedYield = Number(actualYield) || 0;
  const realizedPrice = Number(actualPrice) || 0;
  const actualRevenue = realizedYield * realizedPrice;

  return {
    landArea: area,
    yieldPerUnit: unitYield,
    pricePerUnit: unitPrice,
    totalYield: round2(totalYield),
    totalExpenses: round2(actualCosts),
    totalEstimatedCosts: round2(estimatedCosts),
    expenseBasis: round2(expenseBasis),
    estimatedRevenue: round2(estimatedRevenue),
    estimatedProfit: round2(estimatedRevenue - expenseBasis),
    actualYield: round2(realizedYield),
    actualSellingPrice: round2(realizedPrice),
    actualRevenue: round2(actualRevenue),
    actualProfit: round2(actualRevenue - (Number(actualCosts) || 0))
  };
}

function computeCropBudgetSummary(activities = [], expenses = []) {
  const breakdown = {};
  for (const cat of CATEGORIES) {
    breakdown[cat] = { estimated: 0, actual: 0, difference: 0 };
  }

  const linkedIds = new Set();
  for (const exp of expenses) {
    if (exp.activity) linkedIds.add(String(exp.activity._id || exp.activity));
    const cat = breakdown[exp.category] ? exp.category : 'other';
    breakdown[cat].actual += Number(exp.amount) || 0;
  }

  for (const act of activities) {
    const cat = breakdown[act.category] ? act.category : 'other';
    if (act.isSelected !== false) {
      breakdown[cat].estimated += Number(act.estimatedCost) || 0;
    }
    if (!linkedIds.has(String(act._id))) {
      breakdown[cat].actual += Number(act.actualCost ?? act.cost) || 0;
    }
  }

  let totalEstimated = 0;
  let totalActual = 0;
  for (const cat of CATEGORIES) {
    breakdown[cat].estimated = round2(breakdown[cat].estimated);
    breakdown[cat].actual = round2(breakdown[cat].actual);
    breakdown[cat].difference = round2(breakdown[cat].actual - breakdown[cat].estimated);
    totalEstimated += breakdown[cat].estimated;
    totalActual += breakdown[cat].actual;
  }

  return {
    breakdown,
    totalEstimated: round2(totalEstimated),
    totalActual: round2(totalActual),
    totalDifference: round2(totalActual - totalEstimated)
  };
}

async function syncCropTotals(cropId, userId) {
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
    { $set: { totalEstimatedCost: budget.totalEstimated, totalActualCost: budget.totalActual } }
  );
  return budget;
}

module.exports = {
  pick,
  toAcres,
  calculateCropEstimates,
  computeCropBudgetSummary,
  syncCropTotals
};
