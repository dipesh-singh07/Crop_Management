const Expense = require('../models/Expense');
const Crop = require('../models/Crop');
const Activity = require('../models/Activity');
const { syncCropTotals } = require('../utils/calculator');

/**
 * =========================================================================
 * EXPENSE CONTROLLER (controllers/expenseController.js)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Handles CRUD operations for actual farm expenditures.
 * - Records individual expenditures with category and description.
 * - Links to Crop and optional Activity.
 * - Automatically keeps Activity actualCost and Crop totalActualCost up to date.
 * - Enforces strict tenant isolation ({ user: req.user.id }).
 * =========================================================================
 */

/**
 * Helper: Recalculate linked activity's actualCost/cost and parent Crop totals
 */
const syncExpenseLinks = async (cropId, activityId, userId) => {
  if (activityId) {
    const actExpenses = await Expense.find({ activity: activityId, user: userId });
    const actTotal = Math.round(actExpenses.reduce((sum, e) => sum + (e.amount || 0), 0) * 100) / 100;
    await Activity.updateOne(
      { _id: activityId, user: userId },
      { $set: { actualCost: actTotal, cost: actTotal } }
    );
  }
  const budget = await syncCropTotals(cropId, userId);
  return budget.totalActual;
};

/**
 * @desc    Record a new actual expense
 * @route   POST /api/expenses
 * @access  Private (Farmer only)
 */
const createExpense = async (req, res, next) => {
  try {
    const { crop: cropId, category, description, amount, date, activity: activityId, receiptNumber } = req.body;

    // 1. Validation
    if (!cropId || !category || !description || amount === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Please provide crop ID, category, description, and amount'
      });
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Expense amount must be greater than 0'
      });
    }

    // 2. Verify crop belongs to authenticated farmer
    const crop = await Crop.findOne({ _id: cropId, user: req.user.id });
    if (!crop) {
      return res.status(404).json({
        success: false,
        message: 'Target crop not found or access denied'
      });
    }

    // 3. Optional: Verify activity belongs to this crop and user
    if (activityId) {
      const activityExists = await Activity.findOne({
        _id: activityId,
        crop: crop._id,
        user: req.user.id
      });
      if (!activityExists) {
        return res.status(404).json({
          success: false,
          message: 'Linked activity not found on this crop'
        });
      }
    }

    // 4. Create the Expense document
    const expense = await Expense.create({
      user: req.user.id,
      crop: crop._id,
      activity: activityId || null,
      category,
      description,
      amount: numAmount,
      date: date || Date.now(),
      receiptNumber: receiptNumber || ''
    });

    // 5. Synchronize linked activity (if any) and parent Crop totalActualCost
    const totalActual = await syncExpenseLinks(crop._id, activityId || null, req.user.id);

    res.status(201).json({
      success: true,
      message: 'Expense recorded successfully',
      data: expense,
      cropTotalActualCost: totalActual
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all expenses for the farmer (Supports ?cropId= and ?category=)
 * @route   GET /api/expenses
 * @access  Private
 */
const getExpenses = async (req, res, next) => {
  try {
    const query = { user: req.user.id };

    if (req.query.cropId) query.crop = req.query.cropId;
    if (req.query.category) query.category = req.query.category.toLowerCase();

    const expenses = await Expense.find(query)
      .populate('crop', 'name status landArea')
      .populate('activity', 'title category')
      .sort({ date: -1 });

    const totalAmount = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

    res.status(200).json({
      success: true,
      count: expenses.length,
      totalAmount,
      data: expenses
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single expense by ID
 * @route   GET /api/expenses/:id
 * @access  Private
 */
const getExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findOne({
      _id: req.params.id,
      user: req.user.id
    })
      .populate('crop', 'name status landArea')
      .populate('activity', 'title category');

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: 'Expense record not found'
      });
    }

    res.status(200).json({
      success: true,
      data: expense
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an expense record
 * @route   PUT /api/expenses/:id
 * @access  Private
 */
const updateExpense = async (req, res, next) => {
  try {
    let expense = await Expense.findOne({ _id: req.params.id, user: req.user.id });
    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense record not found' });
    }

    const allowedFields = ['category', 'description', 'amount', 'date', 'receiptNumber'];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (updates.amount !== undefined) {
      const numAmount = parseFloat(updates.amount);
      if (isNaN(numAmount) || numAmount <= 0) {
        return res.status(400).json({ success: false, message: 'Expense amount must be greater than 0' });
      }
      updates.amount = numAmount;
    }

    expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    // Recalculate linked activity and crop actual total
    const newTotal = await syncExpenseLinks(expense.crop, expense.activity, req.user.id);

    res.status(200).json({
      success: true,
      message: 'Expense updated successfully',
      data: expense,
      cropTotalActualCost: newTotal
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete an expense record
 * @route   DELETE /api/expenses/:id
 * @access  Private
 */
const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findOne({ _id: req.params.id, user: req.user.id });
    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense record not found' });
    }

    const cropId = expense.crop;
    const activityId = expense.activity;
    await expense.deleteOne();

    // Recalculate linked activity and parent Crop actual cost
    const newTotal = await syncExpenseLinks(cropId, activityId, req.user.id);

    res.status(200).json({
      success: true,
      message: 'Expense deleted successfully',
      cropTotalActualCost: newTotal
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createExpense,
  getExpenses,
  getExpense,
  updateExpense,
  deleteExpense
};
