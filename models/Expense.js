const mongoose = require('mongoose');

/**
 * =========================================================================
 * EXPENSE MODEL (Actual Expense Tracking Entity)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Defines the MongoDB schema and model for recording actual farm expenses.
 * Allows the farmer to record real financial outlays (e.g. fertilizer purchase,
 * tractor fuel, pump diesel, labor wages) against a crop and an optional activity.
 * 
 * WHY WE NEED THIS:
 * Feature 7 requires comparing Estimated Cultivation Cost vs Actual Expenses
 * and showing the Difference (Variance) per crop and on the dashboard.
 * 
 * RELATIONAL LINKS:
 * - Belongs to `User` (tenant isolation).
 * - Belongs to `Crop` (which crop this expense was spent on).
 * - Optionally links to an `Activity` (e.g. expense for "First Irrigation").
 * =========================================================================
 */

const ExpenseSchema = new mongoose.Schema(
  {
    // The farmer who incurred and logged the expense
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Expense must belong to a user'],
      index: true
    },

    // The crop this expense was spent on
    crop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Crop',
      required: [true, 'Expense must be linked to a crop'],
      index: true
    },

    // Optional link to a specific planned activity
    activity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Activity',
      default: null
    },

    // Expense categorization
    category: {
      type: String,
      required: [true, 'Please select an expense category'],
      enum: {
        values: ['seeds', 'irrigation', 'fertilizer', 'labour', 'pest-control', 'machinery', 'other'],
        message: '{VALUE} is not a valid expense category'
      },
      index: true
    },

    // Description of the transaction
    description: {
      type: String,
      required: [true, 'Please provide an expense description'],
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters']
    },

    // Actual expenditure amount in ₹
    amount: {
      type: Number,
      required: [true, 'Please enter the expense amount'],
      min: [0.01, 'Expense amount must be greater than 0']
    },

    // Transaction date
    date: {
      type: Date,
      default: Date.now,
      required: [true, 'Expense date is required']
    },

    // Optional invoice or receipt reference
    receiptNumber: {
      type: String,
      trim: true,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

/**
 * COMPOUND INDEXES FOR FAST REPORTING & SUMMARY AGGREGATIONS:
 */
ExpenseSchema.index({ crop: 1, date: -1 });
ExpenseSchema.index({ user: 1, category: 1 });

module.exports = mongoose.model('Expense', ExpenseSchema);
