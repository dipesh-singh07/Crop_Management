const Activity = require('../models/Activity');
const Crop = require('../models/Crop');

/**
 * =========================================================================
 * ACTIVITY CONTROLLER (controllers/activityController.js)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Handles CRUD operations for farming activities (irrigation, fertilizer, pest-control).
 * 
 * WHY WE NEED THIS:
 * - Activity records represent real-world work done on a crop.
 * - Enforces relational integrity: An activity can ONLY be logged for a crop that
 *   actually exists and belongs to the authenticated farmer.
 * - Tracks input costs and quantities for operational auditing and financial calculations.
 * 
 * RELATIONAL VERIFICATION WORKFLOW:
 * Before creating or updating an activity:
 * 1. Read the provided `crop` ID.
 * 2. Look up the crop in MongoDB with: `{ _id: cropId, user: req.user.id }`.
 * 3. If no matching crop exists, immediately reject with HTTP 404.
 * 4. Only if the crop is verified as belonging to this farmer do we proceed.
 * =========================================================================
 */

/**
 * @desc    Log a new farming activity
 * @route   POST /api/activities
 * @access  Private (Farmer only)
 */
const createActivity = async (req, res, next) => {
  try {
    const { crop: cropId, type, description, quantity, cost, date } = req.body;

    // 1. Validate required inputs
    if (!cropId || !type) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both crop ID and activity type (irrigation, fertilizer, pest-control)'
      });
    }

    // 2. CRITICAL SECURITY CHECK: Verify the crop exists AND belongs to THIS logged-in farmer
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

    // 3. Create the activity linked to both farmer and crop
    const activity = await Activity.create({
      user: req.user.id,
      crop: crop._id,
      type,
      description: description || '',
      quantity: quantity || 0,
      cost: cost || 0,
      date: date || Date.now()
    });

    // Populate crop basic info in response for instant UI rendering
    await activity.populate('crop', 'name status landArea');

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
 * @desc    Get all activities for the logged-in farmer (Supports filtering by crop and type)
 * @route   GET /api/activities
 * @access  Private
 * 
 * QUERY PARAMETERS:
 * - ?cropId=64a1... (Filter activities for a specific crop)
 * - ?type=fertilizer (Filter by activity type)
 */
const getActivities = async (req, res, next) => {
  try {
    // 1. Tenant boundary: only fetch activities logged by THIS farmer
    const query = { user: req.user.id };

    // 2. Filter by crop if provided
    if (req.query.cropId) {
      query.crop = req.query.cropId;
    }

    // 3. Filter by activity type if provided
    if (req.query.type) {
      query.type = req.query.type.toLowerCase();
    }

    // 4. Execute query with crop population, sorted by date (newest first)
    const activities = await Activity.find(query)
      .populate('crop', 'name status landArea')
      .sort({ date: -1, createdAt: -1 });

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
    // 1. Check if activity exists and belongs to the farmer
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

    // 2. If client is updating the crop link, verify the new crop also belongs to this farmer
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

    // 3. Update activity with validation
    activity = await Activity.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      {
        new: true,
        runValidators: true
      }
    ).populate('crop', 'name status');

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

    await activity.deleteOne();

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
  deleteActivity
};
