const mongoose = require('mongoose');

const ExpenseSchema = new mongoose.Schema(
  {

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Expense must belong to a user'],
      index: true
    },

    crop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Crop',
      required: [true, 'Expense must be linked to a crop'],
      index: true
    },

    activity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Activity',
      default: null
    },

    category: {
      type: String,
      required: [true, 'Please select an expense category'],
      enum: {
        values: ['seeds', 'irrigation', 'fertilizer', 'labour', 'pest-control', 'machinery', 'other'],
        message: '{VALUE} is not a valid expense category'
      },
      index: true
    },

    description: {
      type: String,
      required: [true, 'Please provide an expense description'],
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters']
    },

    amount: {
      type: Number,
      required: [true, 'Please enter the expense amount'],
      min: [0.01, 'Expense amount must be greater than 0']
    },

    date: {
      type: Date,
      default: Date.now,
      required: [true, 'Expense date is required']
    },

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

ExpenseSchema.index({ crop: 1, date: -1 });
ExpenseSchema.index({ user: 1, category: 1 });

module.exports = mongoose.model('Expense', ExpenseSchema);
