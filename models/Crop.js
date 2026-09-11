const mongoose = require('mongoose');

/**
 * =========================================================================
 * CROP MODEL (Crop Entity)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Defines the MongoDB schema and model for crops planted and managed by a farmer.
 * It tracks:
 * - Ownership (which farmer owns this crop record).
 * - Basic metadata (crop name, land area).
 * - Key calendar milestones (sowing date, expected harvest date).
 * - Lifecycle status (planned, growing, ready, harvested).
 * - Economic forecast estimates (expected yield per unit area, expected unit price)
 *   for our stretch goal calculator.
 * 
 * WHY WE NEED THIS:
 * - Data Integrity: Ensures land areas are positive numbers, required dates are present,
 *   and status only takes valid values.
 * - Strict Authorization/Tenant Isolation: The `user` field links the record directly
 *   to the logged-in farmer.
 * 
 * HOW IT CONNECTS:
 * - Belongs to `User` via `user` field (One User -> Many Crops).
 * - Has many `Activity` records linked to it (One Crop -> Many Activities).
 * - Used by controllers/cropController.js, dashboardController.js, and views.
 * =========================================================================
 */

const CropSchema = new mongoose.Schema(
  {
    // The farmer who owns this crop record
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Crop must belong to a registered farmer'],
      index: true // Indexing by user makes fetching all crops for a farmer fast (O(log n))
    },

    // Name of the crop (e.g., "Basmati Rice", "Mustard", "Wheat")
    name: {
      type: String,
      required: [true, 'Please enter a crop name'],
      trim: true,
      maxlength: [100, 'Crop name cannot exceed 100 characters']
    },

    // Area of land allocated for this crop (e.g., in acres or hectares)
    landArea: {
      type: Number,
      required: [true, 'Please enter land area (e.g., in acres)'],
      min: [0.01, 'Land area must be greater than 0']
    },

    // Date when seeds were sown
    sowingDate: {
      type: Date,
      required: [true, 'Please provide sowing date']
    },

    // Estimated date when crop will be ready for harvest
    expectedHarvestDate: {
      type: Date,
      required: [true, 'Please provide expected harvest date'],
      validate: {
        validator: function (value) {
          // Harvest date must be on or after the sowing date
          return !this.sowingDate || value >= this.sowingDate;
        },
        message: 'Expected harvest date cannot be earlier than sowing date'
      }
    },

    // Current lifecycle stage of the crop
    status: {
      type: String,
      enum: {
        values: ['planned', 'growing', 'ready', 'harvested'],
        message: '{VALUE} is not a valid status. Choose planned, growing, ready, or harvested.'
      },
      default: 'planned',
      index: true // Indexed to make filtering queries like ?status=growing lightning fast
    },

    // Stretch Goal: Expected yield per unit area (e.g., quintals per acre)
    estimatedYieldPerUnit: {
      type: Number,
      default: 0,
      min: [0, 'Estimated yield per unit area cannot be negative']
    },

    // Stretch Goal: Expected selling market price per unit of yield (e.g., ₹ per quintal)
    estimatedPricePerUnit: {
      type: Number,
      default: 0,
      min: [0, 'Estimated price per unit cannot be negative']
    }
  },
  {
    timestamps: true // Tracks createdAt and updatedAt automatically
  }
);

/**
 * INDEXING FOR SPEED AND ISOLATION:
 * Compound index on user + status allows instant retrieval when a farmer
 * views their dashboard or filters crops by status.
 */
CropSchema.index({ user: 1, status: 1 });

/**
 * PRE-REMOVE / CASCADE DELETION HOOK:
 * When a crop is deleted, we also delete all associated activities
 * to prevent orphaned activity documents from remaining in the database.
 */
CropSchema.pre('deleteOne', { document: true, query: false }, async function (next) {
  await this.model('Activity').deleteMany({ crop: this._id });
  next();
});

module.exports = mongoose.model('Crop', CropSchema);
