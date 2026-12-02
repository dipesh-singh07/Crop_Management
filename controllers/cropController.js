const Crop = require('../models/Crop');
const Activity = require('../models/Activity');
const Expense = require('../models/Expense');
const { calculateCropEstimates, computeCropBudgetSummary } = require('../utils/calculator');

const createCrop = async (req, res, next) => {
  try {
    const {
      name,
      season,
      landArea,
      landUnit,
      sowingDate,
      expectedHarvestDate,
      status,
      estimatedYieldPerUnit,
      estimatedPricePerUnit,
      notes
    } = req.body;

    if (!name || !landArea || !sowingDate || !expectedHarvestDate) {
      return res.status(400).json({
        success: false,
        message: 'Please provide crop name, land area, sowing date, and expected harvest date'
      });
    }

    const sowing = new Date(sowingDate);
    const harvest = new Date(expectedHarvestDate);
    if (isNaN(sowing.getTime()) || isNaN(harvest.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide valid sowing and expected harvest dates'
      });
    }
    if (harvest < sowing) {
      return res.status(400).json({
        success: false,
        message: 'Expected harvest date cannot be earlier than sowing date'
      });
    }

    const durationDays = Math.max(1, Math.round((harvest - sowing) / (1000 * 60 * 60 * 24)));

    const crop = await Crop.create({
      user: req.user.id,
      name: name.trim(),
      season: season || 'Rabi',
      landArea: Number(landArea),
      landUnit: landUnit || req.user.preferredLandUnit || 'acres',
      sowingDate: sowing,
      durationDays,
      expectedHarvestDate: harvest,
      status: status || 'planned',
      estimatedYieldPerUnit: Number(estimatedYieldPerUnit) || 0,
      estimatedPricePerUnit: Number(estimatedPricePerUnit) || 0,
      notes: notes ? notes.trim() : ''
    });

    res.status(201).json({
      success: true,
      message: 'Crop record created successfully',
      data: crop
    });
  } catch (error) {
    next(error);
  }
};

const getCrops = async (req, res, next) => {
  try {

    const query = { user: req.user.id };

    if (req.query.status) {
      query.status = req.query.status.toLowerCase();
    }

    if (req.query.search) {
      query.name = { $regex: req.query.search.trim(), $options: 'i' };
    }

    const crops = await Crop.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: crops.length,
      data: crops
    });
  } catch (error) {
    next(error);
  }
};

const getCrop = async (req, res, next) => {
  try {

    const crop = await Crop.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!crop) {
      return res.status(404).json({
        success: false,
        message: `Crop not found with id of ${req.params.id}`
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

const updateCrop = async (req, res, next) => {
  try {

    let crop = await Crop.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!crop) {
      return res.status(404).json({
        success: false,
        message: `Crop not found with id of ${req.params.id}`
      });
    }

    const newSowingDate = req.body.sowingDate ? new Date(req.body.sowingDate) : crop.sowingDate;
    const newHarvestDate = req.body.expectedHarvestDate ? new Date(req.body.expectedHarvestDate) : crop.expectedHarvestDate;

    if (isNaN(newSowingDate.getTime()) || isNaN(newHarvestDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format provided'
      });
    }

    if (newHarvestDate < newSowingDate) {
      return res.status(400).json({
        success: false,
        message: 'Expected harvest date cannot be earlier than sowing date'
      });
    }

    const allowedFields = [
      'name',
      'season',
      'landArea',
      'landUnit',
      'sowingDate',
      'expectedHarvestDate',
      'status',
      'estimatedYieldPerUnit',
      'estimatedPricePerUnit',
      'actualHarvestDate',
      'actualYield',
      'actualSellingPrice',
      'notes'
    ];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });
    if (req.body.sowingDate || req.body.expectedHarvestDate) {
      updates.durationDays = Math.max(1, Math.round((newHarvestDate - newSowingDate) / (1000 * 60 * 60 * 24)));
    }
    if (updates.status === 'harvested' && !updates.actualHarvestDate && !crop.actualHarvestDate) {
      updates.actualHarvestDate = new Date();
    }

    crop = await Crop.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: updates },
      {
        new: true,
        runValidators: true
      }
    );

    res.status(200).json({
      success: true,
      message: 'Crop updated successfully',
      data: crop
    });
  } catch (error) {
    next(error);
  }
};

const deleteCrop = async (req, res, next) => {
  try {

    const crop = await Crop.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!crop) {
      return res.status(404).json({
        success: false,
        message: `Crop not found with id of ${req.params.id}`
      });
    }

    await Activity.deleteMany({ crop: crop._id });

    await crop.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Crop and all associated activity records deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

const getCropEstimate = async (req, res, next) => {
  try {

    const crop = await Crop.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!crop) {
      return res.status(404).json({
        success: false,
        message: `Crop not found with id of ${req.params.id}`
      });
    }

    const [activities, expenses] = await Promise.all([
      Activity.find({ crop: crop._id, user: req.user.id }),
      Expense.find({ crop: crop._id, user: req.user.id })
    ]);

    const budget = computeCropBudgetSummary(activities, expenses);

    const calculation = calculateCropEstimates(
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
      crop: {
        id: crop._id,
        name: crop.name,
        status: crop.status,
        landUnit: crop.landUnit || 'acres'
      },
      estimate: calculation
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createCrop,
  getCrops,
  getCrop,
  updateCrop,
  deleteCrop,
  getCropEstimate
};
