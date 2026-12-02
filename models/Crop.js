const mongoose = require('mongoose');

/**
 * =========================================================================
 * CROP MODEL (FarmCrop Entity - Extended for Smart Crop Planning)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Defines the MongoDB schema and model for a farmer's crop cultivation plan.
 * 
 * EXTENSIONS FOR SMART CROP PLANNING:
 * 1. `cropCatalog`: Links to the agronomic knowledge base (CropCatalog).
 * 2. `season`: Crop season (Rabi, Kharif, Zaid, Year-round).
 * 3. `durationDays`: Approximate crop growth duration in days.
 * 4. `seedRequirement`: Calculated required seed volume (e.g. 5 acres * 45 kg = 225 kg).
 * 5. `totalEstimatedCost`: Sum of all planned activities/inputs (Seed + Irrigation + Fertilizer + Labour etc.).
 * 6. `totalActualCost`: Sum of all recorded actual expenses.
 * 7. Cascade deletion: Deleting a crop automatically cleans up its associated `Activity`
 *    AND `Expense` records.
 * 
 * BACKWARDS COMPATIBILITY:
 * All previously existing fields, indexes, and behaviors are preserved 100%.
 * Custom crop names entered by farmers continue to work seamlessly.
 * =========================================================================
 */

const CropSchema = new mongoose.Schema(
  {
    // The farmer who owns this crop record
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Crop must belong to a registered farmer'],
      index: true
    },

    // Optional reference to CropCatalog agronomic knowledge base
    cropCatalog: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CropCatalog',
      default: null
    },

    // Name of the crop (e.g., "Wheat", "Basmati Rice", "Mustard")
    name: {
      type: String,
      required: [true, 'Please enter a crop name'],
      trim: true,
      maxlength: [100, 'Crop name cannot exceed 100 characters']
    },

    // Crop season
    season: {
      type: String,
      enum: ['Rabi', 'Kharif', 'Zaid', 'Year-round', 'Other'],
      default: 'Rabi'
    },

    // Area of land allocated for this crop (e.g., in acres or hectares)
    landArea: {
      type: Number,
      required: [true, 'Please enter land area (e.g., in acres)'],
      min: [0.01, 'Land area must be greater than 0']
    },

    // Unit of land measurement
    landUnit: {
      type: String,
      enum: {
        values: ['acres', 'hectares', 'bigha'],
        message: '{VALUE} is not a supported land unit'
      },
      default: 'acres'
    },

    // Date when seeds were or will be sown
    sowingDate: {
      type: Date,
      required: [true, 'Please provide sowing date']
    },

    // Approximate duration in days from sowing to harvest
    durationDays: {
      type: Number,
      default: 120,
      min: [1, 'Duration must be at least 1 day']
    },

    // Approximate expected harvest date (Sowing Date + Duration Days)
    expectedHarvestDate: {
      type: Date,
      required: [true, 'Please provide expected harvest date'],
      validate: {
        validator: function (value) {
          return !this.sowingDate || value >= this.sowingDate;
        },
        message: 'Expected harvest date cannot be earlier than sowing date'
      }
    },

    // Calculated seed requirement for the entire land area
    seedRequirement: {
      quantity: { type: Number, default: 0 },
      unit: { type: String, default: 'kg' }
    },

    // Current lifecycle stage of the crop
    status: {
      type: String,
      enum: {
        values: ['planned', 'growing', 'ready', 'harvested'],
        message: '{VALUE} is not a valid status. Choose planned, growing, ready, or harvested.'
      },
      default: 'planned',
      index: true
    },

    // Financial Planning Totals
    totalEstimatedCost: {
      type: Number,
      default: 0,
      min: 0
    },

    totalActualCost: {
      type: Number,
      default: 0,
      min: 0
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
    },

    // Actual harvest realization (recorded once crop is harvested)
    actualHarvestDate: {
      type: Date,
      default: null
    },

    actualYield: {
      type: Number,
      default: 0,
      min: [0, 'Actual yield cannot be negative']
    },

    actualSellingPrice: {
      type: Number,
      default: 0,
      min: [0, 'Actual selling price cannot be negative']
    },

    notes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
      default: ''
    }
  },
  {
    timestamps: true
  }
);

/**
 * COMPOUND INDEXES FOR MULTI-TENANT QUERY SPEED:
 */
CropSchema.index({ user: 1, status: 1 });
CropSchema.index({ user: 1, sowingDate: -1 });

/**
 * CASCADE DELETION HOOK:
 * When a crop is deleted, also remove all linked activities and expenses
 * to prevent orphaned records in MongoDB.
 */
CropSchema.pre('deleteOne', { document: true, query: false }, async function (next) {
  await this.model('Activity').deleteMany({ crop: this._id });
  await this.model('Expense').deleteMany({ crop: this._id });
  next();
});

module.exports = mongoose.model('Crop', CropSchema);
