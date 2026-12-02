const Crop = require('../models/Crop');
const Activity = require('../models/Activity');
const Expense = require('../models/Expense');
const { pick, calculateCropEstimates, computeCropBudgetSummary } = require('../utils/calculator');

const ALLOWED_FIELDS = [
  'name', 'season', 'landArea', 'landUnit', 'sowingDate', 'expectedHarvestDate',
  'status', 'estimatedYieldPerUnit', 'estimatedPricePerUnit',
  'actualHarvestDate', 'actualYield', 'actualSellingPrice', 'notes'
];

const cropController = {
  createCrop: async (req, res, next) => {
    try {
      const { name, landArea, sowingDate, expectedHarvestDate } = req.body;
      if (!name || !landArea || !sowingDate || !expectedHarvestDate) {
        return res.status(400).json({ success: false, message: 'Please provide crop name, land area, sowing date, and expected harvest date' });
      }

      const sowing = new Date(sowingDate);
      const harvest = new Date(expectedHarvestDate);
      if (isNaN(sowing) || isNaN(harvest) || harvest < sowing) {
        return res.status(400).json({ success: false, message: 'Expected harvest date cannot be earlier than sowing date' });
      }

      const data = pick(req.body, ALLOWED_FIELDS);
      data.user = req.user.id;
      data.name = name.trim();
      data.landArea = Number(landArea);
      data.landUnit = data.landUnit || req.user.preferredLandUnit || 'acres';
      data.sowingDate = sowing;
      data.expectedHarvestDate = harvest;
      data.durationDays = Math.max(1, Math.round((harvest - sowing) / 86400000));

      const crop = await Crop.create(data);
      res.status(201).json({ success: true, message: 'Crop record created successfully', data: crop });
    } catch (error) {
      next(error);
    }
  },

  getCrops: async (req, res, next) => {
    try {
      const query = { user: req.user.id };
      if (req.query.status) query.status = req.query.status.toLowerCase();
      if (req.query.search) query.name = { $regex: req.query.search.trim(), $options: 'i' };

      const crops = await Crop.find(query).sort({ createdAt: -1 });
      res.status(200).json({ success: true, count: crops.length, data: crops });
    } catch (error) {
      next(error);
    }
  },

  getCrop: async (req, res, next) => {
    try {
      const crop = await Crop.findOne({ _id: req.params.id, user: req.user.id });
      if (!crop) return res.status(404).json({ success: false, message: 'Crop not found' });
      res.status(200).json({ success: true, data: crop });
    } catch (error) {
      next(error);
    }
  },

  updateCrop: async (req, res, next) => {
    try {
      const existing = await Crop.findOne({ _id: req.params.id, user: req.user.id });
      if (!existing) return res.status(404).json({ success: false, message: 'Crop not found' });

      const sowing = req.body.sowingDate ? new Date(req.body.sowingDate) : existing.sowingDate;
      const harvest = req.body.expectedHarvestDate ? new Date(req.body.expectedHarvestDate) : existing.expectedHarvestDate;
      if (isNaN(sowing) || isNaN(harvest) || harvest < sowing) {
        return res.status(400).json({ success: false, message: 'Expected harvest date cannot be earlier than sowing date' });
      }

      const updates = pick(req.body, ALLOWED_FIELDS);
      if (req.body.sowingDate || req.body.expectedHarvestDate) {
        updates.durationDays = Math.max(1, Math.round((harvest - sowing) / 86400000));
      }
      if (updates.status === 'harvested' && !updates.actualHarvestDate && !existing.actualHarvestDate) {
        updates.actualHarvestDate = new Date();
      }

      const crop = await Crop.findOneAndUpdate(
        { _id: req.params.id, user: req.user.id },
        { $set: updates },
        { new: true, runValidators: true }
      );
      res.status(200).json({ success: true, message: 'Crop updated successfully', data: crop });
    } catch (error) {
      next(error);
    }
  },

  deleteCrop: async (req, res, next) => {
    try {
      const crop = await Crop.findOne({ _id: req.params.id, user: req.user.id });
      if (!crop) return res.status(404).json({ success: false, message: 'Crop not found' });

      await crop.deleteOne();
      res.status(200).json({ success: true, message: 'Crop and all associated records deleted successfully' });
    } catch (error) {
      next(error);
    }
  },

  getCropEstimate: async (req, res, next) => {
    try {
      const crop = await Crop.findOne({ _id: req.params.id, user: req.user.id });
      if (!crop) return res.status(404).json({ success: false, message: 'Crop not found' });

      const [activities, expenses] = await Promise.all([
        Activity.find({ crop: crop._id, user: req.user.id }),
        Expense.find({ crop: crop._id, user: req.user.id })
      ]);

      const budget = computeCropBudgetSummary(activities, expenses);
      const estimate = calculateCropEstimates(
        crop.landArea,
        crop.estimatedYieldPerUnit,
        crop.estimatedPricePerUnit,
        budget.totalActual,
        budget.totalEstimated,
        crop.actualYield,
        crop.actualSellingPrice
      );

      res.status(200).json({
        success: true,
        crop: { id: crop._id, name: crop.name, status: crop.status, landUnit: crop.landUnit || 'acres' },
        estimate
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = cropController;
