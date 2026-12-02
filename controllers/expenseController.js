const Expense = require('../models/Expense');
const Crop = require('../models/Crop');
const Activity = require('../models/Activity');
const { pick, syncCropTotals } = require('../utils/calculator');

async function syncExpenseLinks(cropId, activityId, userId) {
  if (activityId) {
    const actExpenses = await Expense.find({ activity: activityId, user: userId });
    const actTotal = Math.round(actExpenses.reduce((sum, e) => sum + (e.amount || 0), 0) * 100) / 100;
    await Activity.updateOne({ _id: activityId, user: userId }, { $set: { actualCost: actTotal, cost: actTotal } });
  }
  const budget = await syncCropTotals(cropId, userId);
  return budget.totalActual;
}

const expenseController = {
  createExpense: async (req, res, next) => {
    try {
      const { crop: cropId, category, description, amount, date, activity: activityId, receiptNumber } = req.body;
      if (!cropId || !category || !description || amount === undefined) {
        return res.status(400).json({ success: false, message: 'Please provide crop ID, category, description, and amount' });
      }

      const numAmount = parseFloat(amount);
      if (isNaN(numAmount) || numAmount <= 0) {
        return res.status(400).json({ success: false, message: 'Expense amount must be greater than 0' });
      }

      const crop = await Crop.findOne({ _id: cropId, user: req.user.id });
      if (!crop) return res.status(404).json({ success: false, message: 'Target crop not found or access denied' });

      if (activityId) {
        const activity = await Activity.findOne({ _id: activityId, crop: crop._id, user: req.user.id });
        if (!activity) return res.status(404).json({ success: false, message: 'Linked activity not found on this crop' });
      }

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

      const totalActual = await syncExpenseLinks(crop._id, activityId || null, req.user.id);
      res.status(201).json({ success: true, message: 'Expense recorded successfully', data: expense, cropTotalActualCost: totalActual });
    } catch (error) {
      next(error);
    }
  },

  getExpenses: async (req, res, next) => {
    try {
      const query = { user: req.user.id };
      if (req.query.cropId) query.crop = req.query.cropId;
      if (req.query.category) query.category = req.query.category.toLowerCase();

      const expenses = await Expense.find(query)
        .populate('crop', 'name status landArea')
        .populate('activity', 'title category')
        .sort({ date: -1 });

      const totalAmount = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
      res.status(200).json({ success: true, count: expenses.length, totalAmount, data: expenses });
    } catch (error) {
      next(error);
    }
  },

  getExpense: async (req, res, next) => {
    try {
      const expense = await Expense.findOne({ _id: req.params.id, user: req.user.id })
        .populate('crop', 'name status landArea')
        .populate('activity', 'title category');

      if (!expense) return res.status(404).json({ success: false, message: 'Expense record not found' });
      res.status(200).json({ success: true, data: expense });
    } catch (error) {
      next(error);
    }
  },

  updateExpense: async (req, res, next) => {
    try {
      const existing = await Expense.findOne({ _id: req.params.id, user: req.user.id });
      if (!existing) return res.status(404).json({ success: false, message: 'Expense record not found' });

      const updates = pick(req.body, ['category', 'description', 'amount', 'date', 'receiptNumber']);
      if (updates.amount !== undefined) {
        const numAmount = parseFloat(updates.amount);
        if (isNaN(numAmount) || numAmount <= 0) {
          return res.status(400).json({ success: false, message: 'Expense amount must be greater than 0' });
        }
        updates.amount = numAmount;
      }

      const expense = await Expense.findOneAndUpdate(
        { _id: req.params.id, user: req.user.id },
        { $set: updates },
        { new: true, runValidators: true }
      );

      const newTotal = await syncExpenseLinks(expense.crop, expense.activity, req.user.id);
      res.status(200).json({ success: true, message: 'Expense updated successfully', data: expense, cropTotalActualCost: newTotal });
    } catch (error) {
      next(error);
    }
  },

  deleteExpense: async (req, res, next) => {
    try {
      const expense = await Expense.findOne({ _id: req.params.id, user: req.user.id });
      if (!expense) return res.status(404).json({ success: false, message: 'Expense record not found' });

      const { crop, activity } = expense;
      await expense.deleteOne();
      const newTotal = await syncExpenseLinks(crop, activity, req.user.id);

      res.status(200).json({ success: true, message: 'Expense deleted successfully', cropTotalActualCost: newTotal });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = expenseController;
