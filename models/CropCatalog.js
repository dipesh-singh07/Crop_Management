const mongoose = require('mongoose');

/**
 * =========================================================================
 * CROP CATALOG MODEL (Crop Knowledge Entity)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Stores agronomic reference knowledge for supported crops (Wheat, Rice,
 * Maize, Potato, Tomato, Mustard, etc.).
 * 
 * For each crop, it encapsulates:
 * 1. Seasonal guidelines (season, recommended sowing window).
 * 2. Approximate growth duration in days.
 * 3. Seed requirements and approximate seed unit cost.
 * 4. Recommended irrigation milestones and timings.
 * 5. Recommended fertilizer/nutrient stages and quantities.
 * 6. Pest and disease guidance.
 * 7. Standard field activity templates with approximate cost per acre.
 * 
 * IMPORTANT AGRONOMIC PRINCIPLE:
 * All numerical estimates are treated as REFERENCE / APPROXIMATE data.
 * The schema includes a disclaimer field making it explicit that actual
 * requirements vary by crop variety, soil, weather, and irrigation methods.
 * =========================================================================
 */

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
      trim: true // e.g. "October - November" or "June - July"
    },
    durationDays: {
      type: Number,
      required: true,
      min: [20, 'Duration must be at least 20 days'] // Approximate maturity days
    },
    harvestPeriod: {
      type: String,
      trim: true,
      default: ''
    },
    // Seed rate guidelines
    seedRequirementPerAcre: {
      quantity: { type: Number, required: true },
      unit: { type: String, default: 'kg', trim: true }
    },
    estimatedSeedCostPerUnit: {
      type: Number,
      default: 0 // Approximate cost per kg or packet
    },

    // Irrigation milestone stages
    irrigationStages: [
      {
        stage: { type: String, required: true }, // e.g., "Crown Root Initiation"
        timingDays: { type: Number, required: true }, // Days after sowing (DAS)
        description: { type: String, default: '' },
        estimatedCostPerAcre: { type: Number, default: 0 }
      }
    ],

    // Fertilizer & nutrient schedule
    fertilizerSchedule: [
      {
        name: { type: String, required: true }, // e.g., "Urea", "DAP", "MOP"
        stage: { type: String, required: true }, // e.g., "Basal dose at sowing"
        timingDays: { type: Number, required: true }, // Days after sowing
        quantityPerAcre: { type: Number, default: 0 },
        unit: { type: String, default: 'kg' },
        estimatedCostPerAcre: { type: Number, default: 0 }
      }
    ],

    // Pest & disease management guidelines
    pestDiseaseManagement: [
      {
        issue: { type: String, required: true }, // e.g., "Termites / Rust"
        type: { type: String, default: 'preventive' },
        timingDays: { type: Number, default: 0 },
        treatment: { type: String, default: '' },
        estimatedCostPerAcre: { type: Number, default: 0 }
      }
    ],

    // Complete activity template for generating farmer plans
    recommendedActivities: [
      {
        title: { type: String, required: true },
        category: {
          type: String,
          enum: ['seeds', 'irrigation', 'fertilizer', 'labour', 'pest-control', 'machinery', 'other'],
          required: true
        },
        timingDaysOffset: { type: Number, default: 0 }, // Days relative to sowing (e.g., -5 for land prep, +21 for 1st irrigation)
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
