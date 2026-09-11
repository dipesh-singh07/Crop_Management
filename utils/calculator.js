/**
 * Yield and Profit Estimator Utility
 * 
 * Stretch Goal helper to calculate estimated crop yields, operational costs,
 * expected gross revenue, and projected net profit.
 */
const calculateCropEstimates = (landArea, yieldPerUnit, pricePerUnit, totalActivityCosts = 0) => {
  const area = Number(landArea) || 0;
  const unitYield = Number(yieldPerUnit) || 0;
  const unitPrice = Number(pricePerUnit) || 0;
  const activityCosts = Number(totalActivityCosts) || 0;

  // 1. Total Estimated Yield (e.g. area in acres * quintals per acre)
  const totalYield = area * unitYield;

  // 2. Estimated Revenue (Total Yield * Price per unit)
  const estimatedRevenue = totalYield * unitPrice;

  // 3. Estimated Profit (Estimated Revenue - Recorded/Estimated Operational Costs)
  const estimatedProfit = estimatedRevenue - activityCosts;

  return {
    landArea: area,
    yieldPerUnit: unitYield,
    pricePerUnit: unitPrice,
    totalYield: Math.round(totalYield * 100) / 100,
    totalExpenses: Math.round(activityCosts * 100) / 100,
    estimatedRevenue: Math.round(estimatedRevenue * 100) / 100,
    estimatedProfit: Math.round(estimatedProfit * 100) / 100
  };
};

module.exports = {
  calculateCropEstimates
};
