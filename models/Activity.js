const mongoose = require('mongoose');

/**
 * =========================================================================
 * ACTIVITY MODEL (Farming Activity Entity)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Defines the MongoDB schema and model for farming events performed on a crop.
 * Supported activity types:
 * 1. 'irrigation'  (watering the field)
 * 2. 'fertilizer'  (adding nutrients like NPK, Urea, Compost)
 * 3. 'pest-control'(spraying pesticides/fungicides/herbicides)
 * 
 * It tracks:
 * - Direct ownership (`user` and `crop` reference).
 * - What was done (`type`, `description`).
 * - Economic impact (`quantity` used, direct operational `cost`).
 * - Event date (`date`).
 * 
 * WHY WE NEED THIS:
 * - Audit Trail: Helps the farmer track historical field interventions.
 * - Cost Estimation (Stretch Goal): Aggregating `cost` across all activities gives
 *   the true input cost incurred for each crop, enabling real-time profit calculations.
 * - Tenant Security: Storing both `user` and `crop` enables direct ownership checks
 *   without needing multi-hop database queries.
 * 
 * HOW IT CONNECTS:
 * - Belongs to `Crop` via `crop` field.
 * - Belongs to `User` via `user` field.
 * - Used by controllers/activityController.js, dashboardController.js, and views.
 * =========================================================================
 */

const ActivitySchema = new mongoose.Schema(
  {
    // The farmer who performed and logged the activity
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Activity must be associated with a user'],
      index: true
    },

    // The specific crop this activity was performed on
    crop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Crop',
      required: [true, 'Activity must be linked to a specific crop'],
      index: true
    },

    // Category of farming activity
    type: {
      type: String,
      required: [true, 'Please specify the activity type'],
      enum: {
        values: ['irrigation', 'fertilizer', 'pest-control'],
        message: '{VALUE} is not a supported activity type. Allowed: irrigation, fertilizer, pest-control'
      },
      index: true
    },

    // Details about the activity (e.g., "Applied 50kg Urea", "Drip irrigation for 3 hours")
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: ''
    },

    // Measured volume, weight, or duration (e.g., 50 kg or 2 hours)
    quantity: {
      type: Number,
      default: 0,
      min: [0, 'Quantity cannot be negative']
    },

    // Expense incurred for this activity (e.g., fertilizer purchase cost or labor charge)
    cost: {
      type: Number,
      default: 0,
      min: [0, 'Cost cannot be negative']
    },

    // When the activity took place (defaults to the present moment)
    date: {
      type: Date,
      default: Date.now,
      required: [true, 'Activity date is required']
    }
  },
  {
    timestamps: true // Tracks when this log record was created/modified
  }
);

/**
 * COMPOUND INDEXES:
 * 1. Fast lookup for all activities belonging to a single crop: { crop: 1, date: -1 }
 * 2. Fast lookup for all activities belonging to a farmer: { user: 1, date: -1 }
 */
ActivitySchema.index({ crop: 1, date: -1 });
ActivitySchema.index({ user: 1, date: -1 });

module.exports = mongoose.model('Activity', ActivitySchema);
