const Crop = require('../models/Crop');
const Activity = require('../models/Activity');
const { calculateCropEstimates } = require('../utils/calculator');

/**
 * =========================================================================
 * CROP CONTROLLER (controllers/cropController.js)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Encapsulates all business logic for Crop management:
 * 1. createCrop: Adds a new crop record for the authenticated farmer.
 * 2. getCrops: Fetches all crops belonging to the farmer with search & filter.
 * 3. getCrop: Fetches a single crop by ID with ownership verification.
 * 4. updateCrop: Updates crop details while enforcing tenant isolation.
 * 5. deleteCrop: Deletes a crop and cascades deletion to linked activities.
 * 6. getCropEstimate: (Stretch Goal) Computes yield, revenue, costs, and profit.
 * 
 * WHY WE NEED THIS:
 * - Direct adherence to layered MVC architecture.
 * - Enforces the Golden Rule of Tenant Isolation:
 *   Every database operation strictly queries by `{ _id, user: req.user.id }`
 *   to guarantee Farmer A can NEVER view or mutate Farmer B's crops.
 * =========================================================================
 */

/**
 * @desc    Create a new crop
 * @route   POST /api/crops
 * @access  Private (Farmer only)
 */
const createCrop = async (req, res, next) => {
  try {
    const {
      name,
      landArea,
      sowingDate,
      expectedHarvestDate,
      status,
      estimatedYieldPerUnit,
      estimatedPricePerUnit
    } = req.body;

    // 1. Validate required fields
    if (!name || !landArea || !sowingDate || !expectedHarvestDate) {
      return res.status(400).json({
        success: false,
        message: 'Please provide crop name, land area, sowing date, and expected harvest date'
      });
    }

    // 2. Validate dates order
    if (new Date(expectedHarvestDate) < new Date(sowingDate)) {
      return res.status(400).json({
        success: false,
        message: 'Expected harvest date cannot be earlier than sowing date'
      });
    }

    // 3. Create crop record associated directly with authenticated user
    const crop = await Crop.create({
      user: req.user.id, // Enforces ownership from JWT session
      name,
      landArea,
      sowingDate,
      expectedHarvestDate,
      status: status || 'planned',
      estimatedYieldPerUnit: estimatedYieldPerUnit || 0,
      estimatedPricePerUnit: estimatedPricePerUnit || 0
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

/**
 * @desc    Get all crops for the logged-in farmer (Supports search & filter)
 * @route   GET /api/crops
 * @access  Private
 * 
 * QUERY PARAMETERS:
 * - ?status=growing (Filter by planned, growing, ready, harvested)
 * - ?search=wheat   (Search crop by name case-insensitively)
 */
const getCrops = async (req, res, next) => {
  try {
    // 1. Start with tenant filter: only fetch crops of THIS logged-in farmer
    const query = { user: req.user.id };

    // 2. Filter by status if provided in query string
    if (req.query.status) {
      query.status = req.query.status.toLowerCase();
    }

    // 3. Search by name (case-insensitive regular expression) if provided
    if (req.query.search) {
      query.name = { $regex: req.query.search.trim(), $options: 'i' };
    }

    // 4. Execute query sorted by creation date (newest first)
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

/**
 * @desc    Get single crop by ID
 * @route   GET /api/crops/:id
 * @access  Private
 */
const getCrop = async (req, res, next) => {
  try {
    // Look up crop by ID AND user ID to guarantee Farmer A cannot see Farmer B's crop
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

/**
 * @desc    Update crop details or status
 * @route   PUT /api/crops/:id
 * @access  Private
 */
const updateCrop = async (req, res, next) => {
  try {
    // 1. Verify ownership before updating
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

    // 2. Validate dates if both or either are being updated
    const newSowingDate = req.body.sowingDate || crop.sowingDate;
    const newHarvestDate = req.body.expectedHarvestDate || crop.expectedHarvestDate;

    if (new Date(newHarvestDate) < new Date(newSowingDate)) {
      return res.status(400).json({
        success: false,
        message: 'Expected harvest date cannot be earlier than sowing date'
      });
    }

    // 3. Update document with schema validators enforced
    crop = await Crop.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      {
        new: true, // Returns the updated document
        runValidators: true // Enforces Mongoose schema validations on update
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

/**
 * @desc    Delete crop record and its associated farming activities
 * @route   DELETE /api/crops/:id
 * @access  Private
 */
const deleteCrop = async (req, res, next) => {
  try {
    // 1. Locate crop with ownership check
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

    // 2. Cascade delete all linked activity logs for this crop
    await Activity.deleteMany({ crop: crop._id });

    // 3. Delete the crop document itself
    await crop.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Crop and all associated activity records deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Calculate yield, operational costs, revenue, and profit estimates (Stretch Goal)
 * @route   GET /api/crops/:id/estimate
 * @access  Private
 */
const getCropEstimate = async (req, res, next) => {
  try {
    // 1. Find crop with ownership check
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

    // 2. Aggregate all recorded operational activity costs (irrigation, fertilizer, pest-control)
    const activities = await Activity.find({
      crop: crop._id,
      user: req.user.id
    });

    const totalActivityCosts = activities.reduce((sum, item) => sum + (item.cost || 0), 0);

    // 3. Perform calculation using our clean calculator utility
    const calculation = calculateCropEstimates(
      crop.landArea,
      crop.estimatedYieldPerUnit,
      crop.estimatedPricePerUnit,
      totalActivityCosts
    );

    res.status(200).json({
      success: true,
      crop: {
        id: crop._id,
        name: crop.name,
        status: crop.status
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
