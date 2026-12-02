const Crop = require('../models/Crop');
const CropCatalog = require('../models/CropCatalog');
const Activity = require('../models/Activity');
const Expense = require('../models/Expense');
const { toAcres, computeCropBudgetSummary } = require('../utils/calculator');

const CATEGORY_TO_TYPE = {
  irrigation: 'irrigation',
  fertilizer: 'fertilizer',
  'pest-control': 'pest-control',
  seeds: 'sowing',
  machinery: 'land-preparation',
  labour: 'harvest'
};

function addDays(baseDate, days) {
  return new Date(baseDate.getTime() + (days || 0) * 86400000);
}

async function createPersonalizedCropPlan({ userId, cropCatalogId, landArea, landUnit = 'acres', sowingDate, customName, notes }) {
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

  const normalizedUnit = ['acres', 'hectares', 'bigha'].includes(landUnit) ? landUnit : 'acres';
  const areaInAcres = toAcres(area, normalizedUnit);
  const durationDays = catalog.durationDays || 120;
  const approximateHarvestDate = addDays(sowing, durationDays);

  const seedPerAcre = catalog.seedRequirementPerAcre?.quantity || 0;
  const seedUnit = catalog.seedRequirementPerAcre?.unit || 'kg';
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
    seedRequirement: { quantity: totalSeedRequired, unit: seedUnit },
    status: 'planned',
    notes: notes ? notes.trim() : ''
  });

  let cumulativeEstimatedCost = 0;
  const templates = (catalog.recommendedActivities || []).map((t) => {
    const scheduledDate = addDays(sowing, t.timingDaysOffset);
    const estimatedCost = Math.round((t.estimatedCostPerAcre || 0) * areaInAcres);
    cumulativeEstimatedCost += estimatedCost;
    return {
      user: userId,
      crop: crop._id,
      title: t.title,
      category: t.category,
      type: CATEGORY_TO_TYPE[t.category] || 'other',
      stage: t.title,
      description: t.description || '',
      scheduledDate,
      date: scheduledDate,
      estimatedCost,
      actualCost: 0,
      cost: 0,
      status: 'pending',
      isSelected: true
    };
  });

  const createdActivities = templates.length ? await Activity.insertMany(templates) : [];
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
}

async function buildCropPlanData(cropId, userId) {
  const crop = await Crop.findOne({ _id: cropId, user: userId }).populate('cropCatalog');
  if (!crop) return null;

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
  const totalDays = Math.max(1, Math.round((harvestMs - sowingMs) / 86400000));
  const elapsedDays = Math.max(0, Math.round((Date.now() - sowingMs) / 86400000));
  const daysRemaining = Math.round((harvestMs - Date.now()) / 86400000);
  const progressPercent = crop.status === 'harvested' ? 100 : Math.min(100, Math.round((elapsedDays / totalDays) * 100));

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
      completedTasks: activities.filter((a) => a.status === 'completed').length,
      selectedTasks: activities.filter((a) => a.isSelected !== false).length
    }
  };
}

const planController = {
  getCatalog: async (req, res, next) => {
    try {
      const catalog = await CropCatalog.find().sort({ name: 1 });
      res.status(200).json({ success: true, count: catalog.length, data: catalog });
    } catch (error) {
      next(error);
    }
  },

  getCatalogById: async (req, res, next) => {
    try {
      const crop = await CropCatalog.findById(req.params.id);
      if (!crop) return res.status(404).json({ success: false, message: 'Crop catalog entry not found' });
      res.status(200).json({ success: true, data: crop });
    } catch (error) {
      next(error);
    }
  },

  generatePlan: async (req, res, next) => {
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
          catalog: result.catalog,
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
  },

  getCropPlan: async (req, res, next) => {
    try {
      const planData = await buildCropPlanData(req.params.cropId, req.user.id);
      if (!planData) return res.status(404).json({ success: false, message: 'Crop plan not found' });
      res.status(200).json({ success: true, data: planData });
    } catch (error) {
      next(error);
    }
  },

  updatePlanActivities: async (req, res, next) => {
    try {
      const crop = await Crop.findOne({ _id: req.params.cropId, user: req.user.id });
      if (!crop) return res.status(404).json({ success: false, message: 'Crop not found' });

      if (Array.isArray(req.body.activities)) {
        for (const item of req.body.activities) {
          if (!item.activityId) continue;
          const updates = {};
          if (typeof item.isSelected === 'boolean') updates.isSelected = item.isSelected;
          const cost = parseFloat(item.estimatedCost);
          if (!isNaN(cost) && cost >= 0) updates.estimatedCost = cost;
          if (item.scheduledDate && !isNaN(new Date(item.scheduledDate))) {
            updates.scheduledDate = new Date(item.scheduledDate);
          }
          await Activity.updateOne({ _id: item.activityId, crop: crop._id, user: req.user.id }, { $set: updates });
        }
      }

      const [activities, expenses] = await Promise.all([
        Activity.find({ crop: crop._id, user: req.user.id }),
        Expense.find({ crop: crop._id, user: req.user.id })
      ]);
      const budget = computeCropBudgetSummary(activities, expenses);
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
  },

  createPersonalizedCropPlan,
  buildCropPlanData
};

module.exports = planController;
