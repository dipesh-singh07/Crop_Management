const Activity = require('../models/Activity');
const Crop = require('../models/Crop');
const { syncCropTotals } = require('../utils/calculator');

/**
 * =========================================================================
 * ACTIVITY CONTROLLER (controllers/activityController.js - Extended)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Handles CRUD and status updates for farming activities:
 * 1. createActivity: Logs an ad-hoc or scheduled activity.
 * 2. getActivities: Lists activities with filters (?cropId, ?type, ?status, ?category).
 * 3. getActivity: Fetches single activity details.
 * 4. updateActivity: Updates activity fields, status, or costs.
 * 5. updateActivityStatus: Quick toggle for pending/completed/skipped.
 * 6. deleteActivity: Deletes an activity.
 * =========================================================================
 */

/**
 * @desc    Log a new farming activity
 * @route   POST /api/activities
 * @access  Private (Farmer only)
 */
const createActivity = async (req, res, next) => {
  try {
    const {
      crop: cropId,
      type,
      title,
      category,
      stage,
      description,
      quantity,
      cost,
      estimatedCost,
      actualCost,
      scheduledDate,
      date,
      status
    } = req.body;

    // 1. Validate required inputs
    if (!cropId || !type) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both crop ID and activity type'
      });
    }

    // 2. CRITICAL SECURITY CHECK: Verify crop exists and belongs to authenticated farmer
    const crop = await Crop.findOne({
      _id: cropId,
      user: req.user.id
    });

    if (!crop) {
      return res.status(404).json({
        success: false,
        message: `Crop not found or you do not have permission to log activities for crop ${cropId}`
      });
    }

    // 3. Create activity
    const parsedCost = Number(cost !== undefined ? cost : actualCost) || 0;
    const activity = await Activity.create({
      user: req.user.id,
      crop: crop._id,
      title: title || '',
      category: category || 'other',
      type,
      stage: stage || 'General',
      description: description || '',
      quantity: Number(quantity) || 0,
      unit: req.body.unit || '',
      cost: parsedCost,
      estimatedCost: Number(estimatedCost) || 0,
      actualCost: parsedCost,
      scheduledDate: scheduledDate || date || Date.now(),
      date: date || scheduledDate || Date.now(),
      status: status || (parsedCost > 0 && !status ? 'completed' : 'pending'),
      isSelected: true
    });

    await syncCropTotals(crop._id, req.user.id);

    // Populate crop basic info in response
    await activity.populate('crop', 'name status landArea landUnit');

    res.status(201).json({
      success: true,
      message: 'Farming activity logged successfully',
      data: activity
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all activities for the logged-in farmer
 * @route   GET /api/activities
 * @access  Private
 * 
 * QUERY PARAMETERS:
 * - ?cropId=...   (Filter by crop)
 * - ?type=...     (Filter by type)
 * - ?status=...   (Filter by status: pending, completed, skipped)
 * - ?category=... (Filter by category: irrigation, fertilizer, labour, etc.)
 */
const getActivities = async (req, res, next) => {
  try {
    const query = { user: req.user.id };

    if (req.query.cropId) query.crop = req.query.cropId;
    if (req.query.type) query.type = req.query.type.toLowerCase();
    if (req.query.status) query.status = req.query.status.toLowerCase();
    if (req.query.category) query.category = req.query.category.toLowerCase();

    const activities = await Activity.find(query)
      .populate('crop', 'name status landArea')
      .sort({ scheduledDate: 1, date: -1 });

    res.status(200).json({
      success: true,
      count: activities.length,
      data: activities
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single activity by ID
 * @route   GET /api/activities/:id
 * @access  Private
 */
const getActivity = async (req, res, next) => {
  try {
    const activity = await Activity.findOne({
      _id: req.params.id,
      user: req.user.id
    }).populate('crop', 'name status landArea');

    if (!activity) {
      return res.status(404).json({
        success: false,
        message: `Activity record not found with id of ${req.params.id}`
      });
    }

    res.status(200).json({
      success: true,
      data: activity
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an activity record
 * @route   PUT /api/activities/:id
 * @access  Private
 */
const updateActivity = async (req, res, next) => {
  try {
    let activity = await Activity.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!activity) {
      return res.status(404).json({
        success: false,
        message: `Activity record not found with id of ${req.params.id}`
      });
    }

    // If changing crop, verify ownership of new crop
    if (req.body.crop && req.body.crop.toString() !== activity.crop.toString()) {
      const cropExists = await Crop.findOne({
        _id: req.body.crop,
        user: req.user.id
      });

      if (!cropExists) {
        return res.status(404).json({
          success: false,
          message: 'Target crop not found or does not belong to your account'
        });
      }
    }

    // Whitelist allowed fields to prevent mass assignment
    const allowedFields = [
      'crop',
      'title',
      'category',
      'type',
      'stage',
      'description',
      'quantity',
      'unit',
      'scheduledDate',
      'date',
      'status',
      'estimatedCost',
      'actualCost',
      'cost',
      'isSelected'
    ];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (updates.cost !== undefined && updates.actualCost === undefined) {
      updates.actualCost = Number(updates.cost) || 0;
    } else if (updates.actualCost !== undefined && updates.cost === undefined) {
      updates.cost = Number(updates.actualCost) || 0;
    }

    const previousCropId = activity.crop;
    activity = await Activity.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: updates },
      {
        new: true,
        runValidators: true
      }
    ).populate('crop', 'name status');

    await syncCropTotals(activity.crop._id || activity.crop, req.user.id);
    if (String(previousCropId) !== String(activity.crop._id || activity.crop)) {
      await syncCropTotals(previousCropId, req.user.id);
    }

    res.status(200).json({
      success: true,
      message: 'Activity updated successfully',
      data: activity
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Quick toggle activity status (pending, completed, skipped)
 * @route   PATCH /api/activities/:id/status
 * @access  Private
 */
const updateActivityStatus = async (req, res, next) => {
  try {
    const { status, actualCost } = req.body;
    if (!status || !['pending', 'completed', 'skipped'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Valid status required: pending, completed, or skipped'
      });
    }

    const updateFields = { status };
    if (actualCost !== undefined && !isNaN(parseFloat(actualCost))) {
      updateFields.actualCost = parseFloat(actualCost);
      updateFields.cost = parseFloat(actualCost);
    }
    if (status === 'completed') {
      updateFields.date = new Date();
    }

    const activity = await Activity.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: updateFields },
      { new: true, runValidators: true }
    );

    if (!activity) {
      return res.status(404).json({ success: false, message: 'Activity not found' });
    }

    await syncCropTotals(activity.crop, req.user.id);

    res.status(200).json({
      success: true,
      message: `Activity marked as ${status}`,
      data: activity
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete an activity record
 * @route   DELETE /api/activities/:id
 * @access  Private
 */
const deleteActivity = async (req, res, next) => {
  try {
    const activity = await Activity.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!activity) {
      return res.status(404).json({
        success: false,
        message: `Activity record not found with id of ${req.params.id}`
      });
    }

    const cropId = activity.crop;
    await activity.deleteOne();
    await syncCropTotals(cropId, req.user.id);

    res.status(200).json({
      success: true,
      message: 'Activity record deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createActivity,
  getActivities,
  getActivity,
  updateActivity,
  updateActivityStatus,
  deleteActivity
};
