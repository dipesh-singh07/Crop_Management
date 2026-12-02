const mongoose = require('mongoose');

const CropCatalogSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Crop catalog name is required'],
      unique: true,
      trim: true
    },
    scientificName: {
      type: String,
      trim: true,
      default: ''
    },
    season: {
      type: String,
      required: true,
      enum: ['Rabi', 'Kharif', 'Zaid', 'Year-round']
    },
    soilTypes: {
      type: [String],
      default: []
    },
    waterRequirement: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Medium'
    },
    expectedYieldRangePerAcre: {
      type: String,
      trim: true,
      default: ''
    },
    recommendedSowingPeriod: {
      type: String,
      required: true,
      trim: true
    },
    durationDays: {
      type: Number,
      required: true,
      min: [20, 'Duration must be at least 20 days']
    },
    harvestPeriod: {
      type: String,
      trim: true,
      default: ''
    },

    seedRequirementPerAcre: {
      quantity: { type: Number, required: true },
      unit: { type: String, default: 'kg', trim: true }
    },
    estimatedSeedCostPerUnit: {
      type: Number,
      default: 0
    },

    irrigationStages: [
      {
        stage: { type: String, required: true },
        timingDays: { type: Number, required: true },
        description: { type: String, default: '' },
        estimatedCostPerAcre: { type: Number, default: 0 }
      }
    ],

    fertilizerSchedule: [
      {
        name: { type: String, required: true },
        stage: { type: String, required: true },
        timingDays: { type: Number, required: true },
        quantityPerAcre: { type: Number, default: 0 },
        unit: { type: String, default: 'kg' },
        estimatedCostPerAcre: { type: Number, default: 0 }
      }
    ],

    pestDiseaseManagement: [
      {
        issue: { type: String, required: true },
        type: { type: String, default: 'preventive' },
        timingDays: { type: Number, default: 0 },
        treatment: { type: String, default: '' },
        estimatedCostPerAcre: { type: Number, default: 0 }
      }
    ],

    recommendedActivities: [
      {
        title: { type: String, required: true },
        category: {
          type: String,
          enum: ['seeds', 'irrigation', 'fertilizer', 'labour', 'pest-control', 'machinery', 'other'],
          required: true
        },
        timingDaysOffset: { type: Number, default: 0 },
        description: { type: String, default: '' },
        estimatedCostPerAcre: { type: Number, default: 0 }
      }
    ],

    disclaimer: {
      type: String,
      default: 'Reference data only. Actual duration, yield, and input requirements depend on local climate, seed variety, soil type, and farming practices.'
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('CropCatalog', CropCatalogSchema);
