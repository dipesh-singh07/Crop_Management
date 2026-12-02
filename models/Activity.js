const mongoose = require('mongoose');

/**
 * =========================================================================
 * ACTIVITY MODEL (Farming Activity Entity - Extended for Crop Planning)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Defines the MongoDB schema and model for farming activities.
 * It serves dual purposes:
 * 1. Crop Planning Schedule: Pre-populated milestone activities generated
 *    from the crop catalog with scheduled dates and estimated costs.
 * 2. Activity Tracking: Farmer can select/deselect, adjust dates and costs,
 *    and mark tasks as pending, completed, or skipped.
 * 
 * WHY WE EXTENDED THIS MODEL (INSTEAD OF CREATING A DUPLICATE):
 * Extending the existing Activity model preserves all existing activity
 * APIs, routes, and views, while unlocking full planning lifecycle tracking.
 * =========================================================================
 */

const ActivitySchema = new mongoose.Schema(
  {
    // The farmer who owns this activity record
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Activity must be associated with a user'],
      index: true
    },

    // The specific crop this activity belongs to
    crop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Crop',
      required: [true, 'Activity must be linked to a specific crop'],
      index: true
    },

    // Descriptive title of the activity
    title: {
      type: String,
      trim: true,
      default: ''
    },

    // Category of expense / planning classification
    category: {
      type: String,
      enum: ['seeds', 'irrigation', 'fertilizer', 'labour', 'pest-control', 'machinery', 'other'],
      default: 'other',
      index: true
    },

    // Specific activity action type (backwards-compatible with previous enum)
    type: {
      type: String,
      required: [true, 'Please specify the activity type'],
      enum: {
        values: [
          'irrigation',
          'fertilizer',
          'pest-control',
          'land-preparation',
          'seed-treatment',
          'sowing',
          'weed-management',
          'harvest',
          'other'
        ],
        message: '{VALUE} is not a supported activity type'
      },
      index: true
    },

    // Growth stage / milestone (e.g. "Pre-sowing", "Vegetative / Tillering", "Flowering", "Harvest")
    stage: {
      type: String,
      trim: true,
      default: 'General'
    },

    // Details or agronomic notes
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: ''
    },

    // Quantity used or duration (e.g. 50 kg, 3 hours)
    quantity: {
      type: Number,
      default: 0,
      min: [0, 'Quantity cannot be negative']
    },

    unit: {
      type: String,
      trim: true,
      default: ''
    },

    // Scheduled planning date
    scheduledDate: {
      type: Date,
      default: Date.now
    },

    // Actual execution date (when activity took place)
    date: {
      type: Date,
      default: Date.now
    },

    // Execution status in the farmer's crop plan
    status: {
      type: String,
      enum: {
        values: ['pending', 'completed', 'skipped'],
        message: '{VALUE} is not a valid status. Choose pending, completed, or skipped.'
      },
      default: 'pending',
      index: true
    },

    // Financial Planning vs Actual Tracking
    estimatedCost: {
      type: Number,
      default: 0,
      min: [0, 'Estimated cost cannot be negative']
    },

    // Actual cost incurred (backwards compatible with 'cost')
    actualCost: {
      type: Number,
      default: 0,
      min: [0, 'Actual cost cannot be negative']
    },

    cost: {
      type: Number,
      default: 0,
      min: [0, 'Cost cannot be negative']
    },

    // Whether the farmer included this activity in their personalized plan
    isSelected: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

const TYPE_TO_CATEGORY = {
  irrigation: 'irrigation',
  fertilizer: 'fertilizer',
  'pest-control': 'pest-control',
  'land-preparation': 'machinery',
  'seed-treatment': 'seeds',
  sowing: 'seeds',
  'weed-management': 'labour',
  harvest: 'labour',
  other: 'other'
};

/**
 * PRE-SAVE SYNC HOOK:
 * Keeps `cost` and `actualCost` in sync, generates a readable title if missing,
 * and maps category from type when not explicitly set.
 */
ActivitySchema.pre('save', function (next) {
  if (!this.title && this.type) {
    this.title = this.type
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
  if ((!this.category || this.category === 'other') && this.type && TYPE_TO_CATEGORY[this.type]) {
    this.category = TYPE_TO_CATEGORY[this.type];
  }
  if (this.isModified('actualCost') && !this.isModified('cost')) {
    this.cost = this.actualCost;
  } else if (this.isModified('cost') && !this.isModified('actualCost')) {
    this.actualCost = this.cost;
  } else if (this.isNew && this.cost && !this.actualCost) {
    this.actualCost = this.cost;
  } else if (this.isNew && this.actualCost && !this.cost) {
    this.cost = this.actualCost;
  }
  next();
});

/**
 * COMPOUND INDEXES FOR FILTERING AND DASHBOARD PERFORMANCE:
 */
ActivitySchema.index({ crop: 1, scheduledDate: 1 });
ActivitySchema.index({ user: 1, status: 1, scheduledDate: 1 });
ActivitySchema.index({ user: 1, date: -1 });

module.exports = mongoose.model('Activity', ActivitySchema);
