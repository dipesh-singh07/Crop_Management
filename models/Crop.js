const mongoose = require('mongoose');

const CropSchema = new mongoose.Schema(
  {

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Crop must belong to a registered farmer'],
      index: true
    },

    cropCatalog: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CropCatalog',
      default: null
    },

    name: {
      type: String,
      required: [true, 'Please enter a crop name'],
      trim: true,
      maxlength: [100, 'Crop name cannot exceed 100 characters']
    },

    season: {
      type: String,
      enum: ['Rabi', 'Kharif', 'Zaid', 'Year-round', 'Other'],
      default: 'Rabi'
    },

    landArea: {
      type: Number,
      required: [true, 'Please enter land area (e.g., in acres)'],
      min: [0.01, 'Land area must be greater than 0']
    },

    landUnit: {
      type: String,
      enum: {
        values: ['acres', 'hectares', 'bigha'],
        message: '{VALUE} is not a supported land unit'
      },
      default: 'acres'
    },

    sowingDate: {
      type: Date,
      required: [true, 'Please provide sowing date']
    },

    durationDays: {
      type: Number,
      default: 120,
      min: [1, 'Duration must be at least 1 day']
    },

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

    seedRequirement: {
      quantity: { type: Number, default: 0 },
      unit: { type: String, default: 'kg' }
    },

    status: {
      type: String,
      enum: {
        values: ['planned', 'growing', 'ready', 'harvested'],
        message: '{VALUE} is not a valid status. Choose planned, growing, ready, or harvested.'
      },
      default: 'planned',
      index: true
    },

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

    estimatedYieldPerUnit: {
      type: Number,
      default: 0,
      min: [0, 'Estimated yield per unit area cannot be negative']
    },

    estimatedPricePerUnit: {
      type: Number,
      default: 0,
      min: [0, 'Estimated price per unit cannot be negative']
    },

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

CropSchema.index({ user: 1, status: 1 });
CropSchema.index({ user: 1, sowingDate: -1 });

CropSchema.pre('deleteOne', { document: true, query: false }, async function (next) {
  await this.model('Activity').deleteMany({ crop: this._id });
  await this.model('Expense').deleteMany({ crop: this._id });
  next();
});

module.exports = mongoose.model('Crop', CropSchema);
