const Crop = require('../models/Crop');
const CropCatalog = require('../models/CropCatalog');
const Activity = require('../models/Activity');
const Expense = require('../models/Expense');
const { toAcres, computeCropBudgetSummary } = require('../utils/calculator');

/**
 * =========================================================================
 * PLAN CONTROLLER (controllers/planController.js)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Powers the Smart Crop Planning and Cost Calculator engine:
 * 1. getCatalog: Lists available reference crops from the knowledge base.
 * 2. getCatalogById: Fetches detailed agronomic guidelines for a reference crop.
 * 3. generatePlan: Takes { cropCatalogId, landArea, sowingDate } from the farmer,
 *    calculates seed requirement, computes approximate harvest window, generates
 *    scheduled milestone activities with estimated costs, and saves the plan.
 * 4. getCropPlan: Fetches the entire crop plan with irrigation schedule,
 *    fertilizer plan, activity checklist, and categorized budget breakdown
 *    (Estimated vs Actual cost comparison).
 * 5. updatePlanActivities: Allows the farmer to select/deselect activities, adjust
 *    estimated costs, and update scheduled dates.
 * 
 * STRICT TENANT ISOLATION:
 * Plans, activities, and expenses are strictly filtered by `{ user: req.user.id }`.
 * =========================================================================
 */

/**
 * @desc    Get all crops from knowledge catalog
 * @route   GET /api/plans/catalog
 * @access  Private / Public
 */
const getCatalog = async (req, res, next) => {
  try {
    const catalog = await CropCatalog.find().sort({ name: 1 });
    res.status(200).json({
      success: true,
      count: catalog.length,
      data: catalog
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single catalog crop details with agronomic guidelines
 * @route   GET /api/plans/catalog/:id
 * @access  Private
 */
const getCatalogById = async (req, res, next) => {
  try {
    const crop = await CropCatalog.findById(req.params.id);
    if (!crop) {
      return res.status(404).json({
        success: false,
        message: 'Crop catalog entry not found'
      });
    }
    res.status(200).json({
      success: true,
      data: crop
    });
  } catch (error) {
    next(error);
  }
};

const createPersonalizedCropPlan = async ({
  userId,
  cropCatalogId,
  landArea,
  landUnit = 'acres',
  sowingDate,
  customName,
  notes
}) => {
  if (!cropCatalogId || !landArea || !sowingDate) {
    const err = new Error('Please provide crop, land area, and sowing date');
    err.statusCode = 400;
    throw err;
  }

  const area = parseFloat(landArea);
  if (isNaN(area) || area <= 0) {
    const err = new Error('Land area must be a positive number');
    err.statusCode = 400;
    throw err;
  }

  const normalizedUnit = ['acres', 'hectares', 'bigha'].includes(landUnit) ? landUnit : 'acres';
  const areaInAcres = toAcres(area, normalizedUnit);

  const sowing = new Date(sowingDate);
  if (isNaN(sowing.getTime())) {
    const err = new Error('Invalid sowing date provided');
    err.statusCode = 400;
    throw err;
  }

  const catalog = await CropCatalog.findById(cropCatalogId);
  if (!catalog) {
    const err = new Error('Selected crop not found in catalog');
    err.statusCode = 404;
    throw err;
  }

  const durationDays = catalog.durationDays || 120;
  const approximateHarvestDate = new Date(sowing.getTime() + durationDays * 24 * 60 * 60 * 1000);

  const seedPerAcre = catalog.seedRequirementPerAcre ? catalog.seedRequirementPerAcre.quantity : 0;
  const seedUnit = catalog.seedRequirementPerAcre ? catalog.seedRequirementPerAcre.unit : 'kg';
  const totalSeedRequired = Math.round(areaInAcres * seedPerAcre * 100) / 100;

  const crop = await Crop.create({
    user: userId,
    cropCatalog: catalog._id,
    name: customName && customName.trim() ? customName.trim() : catalog.name,
    season: catalog.season,
    landArea: area,
    landUnit: normalizedUnit,
    sowingDate: sowing,
    durationDays,
    expectedHarvestDate: approximateHarvestDate,
    seedRequirement: {
      quantity: totalSeedRequired,
      unit: seedUnit
    },
    status: 'planned',
    estimatedYieldPerUnit: 0,
    estimatedPricePerUnit: 0,
    totalEstimatedCost: 0,
    totalActualCost: 0,
    notes: notes ? notes.trim() : ''
  });

  const activitiesToCreate = [];
  let cumulativeEstimatedCost = 0;

  if (catalog.recommendedActivities && catalog.recommendedActivities.length > 0) {
    for (const template of catalog.recommendedActivities) {
      const scheduledDate = new Date(sowing.getTime() + (template.timingDaysOffset || 0) * 24 * 60 * 60 * 1000);
      const estimatedCost = Math.round((template.estimatedCostPerAcre || 0) * areaInAcres);
      cumulativeEstimatedCost += estimatedCost;

      let actType = 'other';
      if (template.category === 'irrigation') actType = 'irrigation';
      else if (template.category === 'fertilizer') actType = 'fertilizer';
      else if (template.category === 'pest-control') actType = 'pest-control';
      else if (template.category === 'seeds') actType = 'sowing';
      else if (template.category === 'machinery') actType = 'land-preparation';
      else if (template.category === 'labour') actType = 'harvest';

      activitiesToCreate.push({
        user: userId,
        crop: crop._id,
        title: template.title,
        category: template.category,
        type: actType,
        stage: template.title,
        description: template.description || '',
        scheduledDate,
        date: scheduledDate,
        estimatedCost,
        actualCost: 0,
        cost: 0,
        status: 'pending',
        isSelected: true
      });
    }
  }

  let createdActivities = [];
  if (activitiesToCreate.length > 0) {
    createdActivities = await Activity.insertMany(activitiesToCreate);
  }

  crop.totalEstimatedCost = cumulativeEstimatedCost;
  await crop.save();

  return {
    crop,
    catalog,
    area,
    areaInAcres,
    normalizedUnit,
    sowing,
    approximateHarvestDate,
    totalSeedRequired,
    seedUnit,
    cumulativeEstimatedCost,
    createdActivities
  };
};

/**
 * Shared helper: builds crop plan details, progress metrics, and unified budget breakdown.
 */
const buildCropPlanData = async (cropId, userId) => {
  const crop = await Crop.findOne({
    _id: cropId,
    user: userId
  }).populate('cropCatalog');

  if (!crop) {
    return null;
  }

  const [activities, expenses] = await Promise.all([
    Activity.find({ crop: crop._id, user: userId }).sort({ scheduledDate: 1, createdAt: 1 }),
    Expense.find({ crop: crop._id, user: userId }).sort({ date: -1 })
  ]);

  const budget = computeCropBudgetSummary(activities, expenses);

  if (crop.totalEstimatedCost !== budget.totalEstimated || crop.totalActualCost !== budget.totalActual) {
    crop.totalEstimatedCost = budget.totalEstimated;
    crop.totalActualCost = budget.totalActual;
    await crop.save();
  }

  const sowingMs = new Date(crop.sowingDate).getTime();
  const harvestMs = new Date(crop.expectedHarvestDate).getTime();
  const nowMs = Date.now();
  const totalDays = Math.max(1, Math.round((harvestMs - sowingMs) / (1000 * 60 * 60 * 24)));
  const elapsedDays = Math.max(0, Math.round((nowMs - sowingMs) / (1000 * 60 * 60 * 24)));
  const daysRemaining = Math.round((harvestMs - nowMs) / (1000 * 60 * 60 * 24));
  const progressPercent = crop.status === 'harvested'
    ? 100
    : Math.min(100, Math.max(0, Math.round((elapsedDays / totalDays) * 100)));

  const completedTasks = activities.filter((a) => a.status === 'completed').length;
  const selectedTasks = activities.filter((a) => a.isSelected !== false).length;

  return {
    crop,
    catalog: crop.cropCatalog,
    activities,
    expenses,
    budget,
    timeline: {
      totalDays,
      elapsedDays: Math.min(totalDays, elapsedDays),
      daysRemaining,
      progressPercent,
      completedTasks,
      selectedTasks
    }
  };
};

/**
 * @desc    Generate personalized crop plan for a farmer
 * @route   POST /api/plans/generate
 * @access  Private (Farmer only)
 */
const generatePlan = async (req, res, next) => {
  try {
    const { cropCatalogId, landArea, landUnit, sowingDate, customName, notes } = req.body;
    const result = await createPersonalizedCropPlan({
      userId: req.user.id,
      cropCatalogId,
      landArea,
      landUnit: landUnit || req.user.preferredLandUnit || 'acres',
      sowingDate,
      customName,
      notes
    });

    res.status(201).json({
      success: true,
      message: `Crop plan generated for ${result.crop.name}`,
      data: {
        crop: result.crop,
        catalog: {
          name: result.catalog.name,
          season: result.catalog.season,
          recommendedSowingPeriod: result.catalog.recommendedSowingPeriod,
          durationDays: result.catalog.durationDays,
          harvestPeriod: result.catalog.harvestPeriod,
          irrigationStages: result.catalog.irrigationStages,
          fertilizerSchedule: result.catalog.fertilizerSchedule,
          pestDiseaseManagement: result.catalog.pestDiseaseManagement,
          disclaimer: result.catalog.disclaimer
        },
        calculated: {
          landArea: result.area,
          landUnit: result.normalizedUnit,
          areaInAcres: result.areaInAcres,
          sowingDate: result.sowing,
          approximateHarvestDate: result.approximateHarvestDate,
          totalSeedRequired: `${result.totalSeedRequired} ${result.seedUnit}`,
          totalEstimatedCost: result.cumulativeEstimatedCost
        },
        activities: result.createdActivities
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get detailed crop plan, activity checklist, and cost comparison (Est vs Act)
 * @route   GET /api/plans/:cropId
 * @access  Private (Farmer only)
 */
const getCropPlan = async (req, res, next) => {
  try {
    const planData = await buildCropPlanData(req.params.cropId, req.user.id);

    if (!planData) {
      return res.status(404).json({
        success: false,
        message: 'Crop plan not found'
      });
    }

    res.status(200).json({
      success: true,
      data: planData
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update activity checklist selection and estimated costs in a crop plan
 * @route   PUT /api/plans/:cropId/activities
 * @access  Private (Farmer only)
 */
const updatePlanActivities = async (req, res, next) => {
  try {
    const crop = await Crop.findOne({ _id: req.params.cropId, user: req.user.id });
    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop not found' });
    }

    const { activities } = req.body; // Array of { activityId, isSelected, estimatedCost, scheduledDate }

    if (Array.isArray(activities)) {
      for (const item of activities) {
        if (!item.activityId) continue;
        const updateData = {};
        if (typeof item.isSelected === 'boolean') updateData.isSelected = item.isSelected;
        if (item.estimatedCost !== undefined) {
          const parsedCost = parseFloat(item.estimatedCost);
          if (!isNaN(parsedCost) && parsedCost >= 0) {
            updateData.estimatedCost = parsedCost;
          }
        }
        if (item.scheduledDate) {
          const parsedDate = new Date(item.scheduledDate);
          if (!isNaN(parsedDate.getTime())) {
            updateData.scheduledDate = parsedDate;
          }
        }

        await Activity.updateOne(
          { _id: item.activityId, crop: crop._id, user: req.user.id },
          { $set: updateData }
        );
      }
    }

    // Recalculate total estimated cost & actual cost cleanly
    const [allActivities, allExpenses] = await Promise.all([
      Activity.find({ crop: crop._id, user: req.user.id }),
      Expense.find({ crop: crop._id, user: req.user.id })
    ]);

    const budget = computeCropBudgetSummary(allActivities, allExpenses);
    crop.totalEstimatedCost = budget.totalEstimated;
    crop.totalActualCost = budget.totalActual;
    await crop.save();

    res.status(200).json({
      success: true,
      message: 'Plan activities updated successfully',
      totalEstimatedCost: budget.totalEstimated,
      budget
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCatalog,
  getCatalogById,
  generatePlan,
  getCropPlan,
  updatePlanActivities,
  createPersonalizedCropPlan,
  buildCropPlanData
};
