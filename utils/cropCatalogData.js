/**
 * =========================================================================
 * CROP CATALOG REFERENCE DATASET (utils/cropCatalogData.js)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Provides realistic, approximate agronomic baseline reference data for major
 * Indian crops (Wheat, Rice, Maize, Potato, Tomato, Mustard).
 * 
 * IMPORTANT AGRONOMIC PRINCIPLE:
 * These numbers represent realistic standard agricultural averages.
 * They are explicitly marked as APPROXIMATE REFERENCE DATA.
 * Actual farm results vary by region, seed variety, soil fertility,
 * rainfall, weather, and irrigation methods.
 * =========================================================================
 */

const defaultCropCatalog = [
  {
    name: 'Wheat',
    scientificName: 'Triticum aestivum',
    season: 'Rabi',
    soilTypes: ['Loamy', 'Clay Loam', 'Alluvial'],
    waterRequirement: 'Medium',
    expectedYieldRangePerAcre: '16 - 22 quintals/acre (approx. regional baseline)',
    recommendedSowingPeriod: '15 October - 15 November',
    durationDays: 120, // Approx 115 - 130 days
    harvestPeriod: 'March - April',
    seedRequirementPerAcre: {
      quantity: 45, // 40 - 50 kg/acre
      unit: 'kg'
    },
    estimatedSeedCostPerUnit: 55, // Approx ₹55 / kg for certified seed
    irrigationStages: [
      {
        stage: 'Crown Root Initiation (CRI)',
        timingDays: 21,
        description: 'Most critical stage for irrigation (20-25 days after sowing)',
        estimatedCostPerAcre: 800
      },
      {
        stage: 'Tillering Stage',
        timingDays: 45,
        description: 'Encourages tiller formation and root expansion',
        estimatedCostPerAcre: 700
      },
      {
        stage: 'Late Jointing Stage',
        timingDays: 65,
        description: 'Crucial for stem elongation and earhead development',
        estimatedCostPerAcre: 700
      },
      {
        stage: 'Flowering & Grain Filling',
        timingDays: 85,
        description: 'Watering during grain formation enhances test weight',
        estimatedCostPerAcre: 800
      }
    ],
    fertilizerSchedule: [
      {
        name: 'DAP & MOP (Basal Dose)',
        stage: 'At Sowing',
        timingDays: 0,
        quantityPerAcre: 50,
        unit: 'kg',
        estimatedCostPerAcre: 1500
      },
      {
        name: 'Urea (1st Top Dressing)',
        stage: 'First Irrigation (CRI)',
        timingDays: 22,
        quantityPerAcre: 30,
        unit: 'kg',
        estimatedCostPerAcre: 350
      },
      {
        name: 'Urea (2nd Top Dressing)',
        stage: 'Late Jointing Stage',
        timingDays: 55,
        quantityPerAcre: 30,
        unit: 'kg',
        estimatedCostPerAcre: 350
      }
    ],
    pestDiseaseManagement: [
      {
        issue: 'Termites & Aphids',
        type: 'preventive',
        timingDays: 30,
        treatment: 'Chlorpyrifos seed treatment or spray if pest incidence appears',
        estimatedCostPerAcre: 500
      },
      {
        issue: 'Yellow Rust / Brown Rust',
        type: 'curative',
        timingDays: 70,
        treatment: 'Propiconazole 25% EC spray upon first sign of pustules',
        estimatedCostPerAcre: 700
      }
    ],
    recommendedActivities: [
      {
        title: 'Land Preparation & Ploughing',
        category: 'machinery',
        timingDaysOffset: -7,
        description: 'Deep ploughing with cultivator followed by harrowing and leveling',
        estimatedCostPerAcre: 1500
      },
      {
        title: 'Seed Treatment & Sowing',
        category: 'seeds',
        timingDaysOffset: 0,
        description: 'Treat seeds with fungicide (Thiram/Bavistin) and sow at 4-5cm depth',
        estimatedCostPerAcre: 2500 // Includes seed cost + sowing machine
      },
      {
        title: 'Basal Fertilizer Application',
        category: 'fertilizer',
        timingDaysOffset: 0,
        description: 'Apply full dose of phosphorus & potash with 1/3rd nitrogen at sowing',
        estimatedCostPerAcre: 1500
      },
      {
        title: '1st Irrigation (Crown Root Stage)',
        category: 'irrigation',
        timingDaysOffset: 21,
        description: 'Water thoroughly at CRI stage',
        estimatedCostPerAcre: 800
      },
      {
        title: 'Weed Management (Herbicide Spray)',
        category: 'pest-control',
        timingDaysOffset: 32,
        description: 'Apply recommended herbicide for broadleaf and narrow-leaf weeds',
        estimatedCostPerAcre: 700
      },
      {
        title: '1st Top Dressing of Nitrogen (Urea)',
        category: 'fertilizer',
        timingDaysOffset: 35,
        description: 'Broadcast Urea after first irrigation when soil is workable',
        estimatedCostPerAcre: 400
      },
      {
        title: '2nd Irrigation (Tillering)',
        category: 'irrigation',
        timingDaysOffset: 45,
        description: 'Provide irrigation during peak tillering',
        estimatedCostPerAcre: 700
      },
      {
        title: '3rd Irrigation (Jointing)',
        category: 'irrigation',
        timingDaysOffset: 65,
        description: 'Provide irrigation during stem extension',
        estimatedCostPerAcre: 700
      },
      {
        title: 'Disease Monitoring & Foliar Spray',
        category: 'pest-control',
        timingDaysOffset: 75,
        description: 'Inspect for rust or blight and spray fungicide if needed',
        estimatedCostPerAcre: 600
      },
      {
        title: '4th Irrigation (Grain Filling)',
        category: 'irrigation',
        timingDaysOffset: 85,
        description: 'Essential irrigation to ensure plumb, heavy grains',
        estimatedCostPerAcre: 800
      },
      {
        title: 'Harvesting & Threshing',
        category: 'labour',
        timingDaysOffset: 120,
        description: 'Combine harvester or manual cutting when moisture drops below 14%',
        estimatedCostPerAcre: 2200
      }
    ],
    disclaimer: 'Reference data only. Actual duration, yield, and input requirements depend on local climate, seed variety, soil type, and farming practices.'
  },
  {
    name: 'Rice (Paddy)',
    scientificName: 'Oryza sativa',
    season: 'Kharif',
    soilTypes: ['Clayey', 'Clay Loam', 'Alluvial'],
    waterRequirement: 'High',
    expectedYieldRangePerAcre: '18 - 25 quintals/acre (approx. regional baseline)',
    recommendedSowingPeriod: '15 May - 30 June (Nursery)',
    durationDays: 135,
    harvestPeriod: 'October - November',
    seedRequirementPerAcre: {
      quantity: 15, // For transplanting: 12-15 kg/acre
      unit: 'kg'
    },
    estimatedSeedCostPerUnit: 90,
    irrigationStages: [
      {
        stage: 'Transplanting & Root Establishment',
        timingDays: 0,
        description: 'Maintain 2-3 cm standing water in field',
        estimatedCostPerAcre: 1000
      },
      {
        stage: 'Tillering Stage',
        timingDays: 25,
        description: 'Maintain shallow water layer for tiller proliferation',
        estimatedCostPerAcre: 800
      },
      {
        stage: 'Panicle Initiation & Flowering',
        timingDays: 60,
        description: 'Most water-sensitive period; avoid moisture stress',
        estimatedCostPerAcre: 900
      },
      {
        stage: 'Milky & Dough Stage',
        timingDays: 95,
        description: 'Keep soil moist; drain water 10-14 days before harvest',
        estimatedCostPerAcre: 800
      }
    ],
    fertilizerSchedule: [
      {
        name: 'DAP, MOP & Zinc Sulphate',
        stage: 'Basal Dose at Puddling',
        timingDays: 0,
        quantityPerAcre: 50,
        unit: 'kg',
        estimatedCostPerAcre: 1800
      },
      {
        name: 'Urea (1st Split)',
        stage: 'Active Tillering (3 weeks after transplanting)',
        timingDays: 21,
        quantityPerAcre: 35,
        unit: 'kg',
        estimatedCostPerAcre: 400
      },
      {
        name: 'Urea (2nd Split)',
        stage: 'Panicle Initiation Stage',
        timingDays: 50,
        quantityPerAcre: 35,
        unit: 'kg',
        estimatedCostPerAcre: 400
      }
    ],
    pestDiseaseManagement: [
      {
        issue: 'Stem Borer & Leaf Folder',
        type: 'curative',
        timingDays: 40,
        treatment: 'Apply Cartap Hydrochloride or Chlorantraniliprole granules',
        estimatedCostPerAcre: 850
      },
      {
        issue: 'Blast & Sheath Blight',
        type: 'curative',
        timingDays: 70,
        treatment: 'Spray Hexaconazole or Tricyclazole upon initial symptoms',
        estimatedCostPerAcre: 900
      }
    ],
    recommendedActivities: [
      {
        title: 'Nursery Raising & Seed Treatment',
        category: 'seeds',
        timingDaysOffset: -25,
        description: 'Raise healthy seedlings in nursery bed with treated seeds',
        estimatedCostPerAcre: 1800
      },
      {
        title: 'Field Puddling & Land Preparation',
        category: 'machinery',
        timingDaysOffset: -2,
        description: 'Puddle the field twice with rotavator to create impermeable hardpan',
        estimatedCostPerAcre: 2000
      },
      {
        title: 'Seedling Transplanting',
        category: 'labour',
        timingDaysOffset: 0,
        description: 'Transplant 2-3 seedlings per hill at 20x15 cm spacing',
        estimatedCostPerAcre: 2500
      },
      {
        title: 'Basal Fertilizer Application',
        category: 'fertilizer',
        timingDaysOffset: 0,
        description: 'Apply DAP, Potash, and Zinc during final puddling',
        estimatedCostPerAcre: 1800
      },
      {
        title: 'Water Management (Tillering Stage)',
        category: 'irrigation',
        timingDaysOffset: 20,
        description: 'Maintain adequate water depth for vegetative tillering',
        estimatedCostPerAcre: 800
      },
      {
        title: 'First Top Dressing (Urea)',
        category: 'fertilizer',
        timingDaysOffset: 25,
        description: 'Broadcast 1st split of Nitrogen fertilizer',
        estimatedCostPerAcre: 400
      },
      {
        title: 'Weed Management & De-weeding',
        category: 'labour',
        timingDaysOffset: 30,
        description: 'Cono-weeder or manual rogueing of barnyard grass',
        estimatedCostPerAcre: 1000
      },
      {
        title: 'Stem Borer & Pest Control Spray',
        category: 'pest-control',
        timingDaysOffset: 45,
        description: 'Preventive/curative treatment for stem borer and gall midge',
        estimatedCostPerAcre: 850
      },
      {
        title: 'Second Top Dressing (Urea)',
        category: 'fertilizer',
        timingDaysOffset: 55,
        description: 'Broadcast 2nd split of Nitrogen at panicle initiation',
        estimatedCostPerAcre: 400
      },
      {
        title: 'Flowering Stage Irrigation',
        category: 'irrigation',
        timingDaysOffset: 70,
        description: 'Critical watering to avoid grain abortion',
        estimatedCostPerAcre: 800
      },
      {
        title: 'Fungicide Spray (Blast / Blight)',
        category: 'pest-control',
        timingDaysOffset: 85,
        description: 'Foliar spray to prevent neck blast and sheath blight',
        estimatedCostPerAcre: 900
      },
      {
        title: 'Paddy Harvesting & Threshing',
        category: 'labour',
        timingDaysOffset: 135,
        description: 'Reaping with combine harvester or manual threshing',
        estimatedCostPerAcre: 2800
      }
    ],
    disclaimer: 'Reference data only. Actual duration, yield, and input requirements depend on local climate, seed variety, soil type, and farming practices.'
  },
  {
    name: 'Maize (Corn)',
    scientificName: 'Zea mays',
    season: 'Kharif',
    soilTypes: ['Loamy', 'Sandy Loam', 'Alluvial'],
    waterRequirement: 'Medium',
    expectedYieldRangePerAcre: '15 - 24 quintals/acre (approx. regional baseline)',
    recommendedSowingPeriod: '15 June - 15 July',
    durationDays: 105,
    harvestPeriod: 'September - October',
    seedRequirementPerAcre: {
      quantity: 8,
      unit: 'kg'
    },
    estimatedSeedCostPerUnit: 250, // Hybrid maize seeds
    irrigationStages: [
      {
        stage: 'Knee-high Stage',
        timingDays: 30,
        description: 'Rapid vegetative growth requires regular moisture',
        estimatedCostPerAcre: 700
      },
      {
        stage: 'Tasseling & Silking',
        timingDays: 55,
        description: 'Most critical stage; moisture stress leads to barren cobs',
        estimatedCostPerAcre: 800
      },
      {
        stage: 'Grain Filling Stage',
        timingDays: 75,
        description: 'Determines kernel weight and cob fullness',
        estimatedCostPerAcre: 700
      }
    ],
    fertilizerSchedule: [
      {
        name: 'DAP, Potash & Zinc',
        stage: 'Basal Dose',
        timingDays: 0,
        quantityPerAcre: 50,
        unit: 'kg',
        estimatedCostPerAcre: 1600
      },
      {
        name: 'Urea (Knee-high stage)',
        stage: 'Top dressing 1',
        timingDays: 30,
        quantityPerAcre: 35,
        unit: 'kg',
        estimatedCostPerAcre: 400
      },
      {
        name: 'Urea (Tasseling stage)',
        stage: 'Top dressing 2',
        timingDays: 55,
        quantityPerAcre: 35,
        unit: 'kg',
        estimatedCostPerAcre: 400
      }
    ],
    pestDiseaseManagement: [
      {
        issue: 'Fall Armyworm (FAW)',
        type: 'curative',
        timingDays: 20,
        treatment: 'Whorl application of Emamectin Benzoate or Spinetoram',
        estimatedCostPerAcre: 950
      }
    ],
    recommendedActivities: [
      {
        title: 'Land Preparation & Ridging',
        category: 'machinery',
        timingDaysOffset: -5,
        description: 'Ploughing and making ridges & furrows for proper drainage',
        estimatedCostPerAcre: 1600
      },
      {
        title: 'Sowing on Ridges',
        category: 'seeds',
        timingDaysOffset: 0,
        description: 'Dibbling seeds at 60x20 cm spacing along ridge flanks',
        estimatedCostPerAcre: 2200
      },
      {
        title: 'Fall Armyworm (FAW) Scouting & Spray',
        category: 'pest-control',
        timingDaysOffset: 18,
        description: 'Monitor young whorls and spray bio-pesticide or insecticide',
        estimatedCostPerAcre: 950
      },
      {
        title: 'Intercultural & Earthing Up',
        category: 'labour',
        timingDaysOffset: 30,
        description: 'Weeding and piling soil around stem base for root anchorage',
        estimatedCostPerAcre: 1000
      },
      {
        title: 'First Top Dressing (Urea)',
        category: 'fertilizer',
        timingDaysOffset: 32,
        description: 'Apply nitrogen before irrigation at knee-high stage',
        estimatedCostPerAcre: 400
      },
      {
        title: 'Tasseling & Silking Irrigation',
        category: 'irrigation',
        timingDaysOffset: 55,
        description: 'Provide timely irrigation as silks emerge',
        estimatedCostPerAcre: 800
      },
      {
        title: 'Cob Harvesting & De-husking',
        category: 'labour',
        timingDaysOffset: 105,
        description: 'Harvest cobs when sheath turns brownish straw color',
        estimatedCostPerAcre: 2000
      }
    ],
    disclaimer: 'Reference data only. Actual duration, yield, and input requirements depend on local climate, seed variety, soil type, and farming practices.'
  },
  {
    name: 'Mustard',
    scientificName: 'Brassica juncea',
    season: 'Rabi',
    soilTypes: ['Sandy Loam', 'Loamy', 'Alluvial'],
    waterRequirement: 'Low',
    expectedYieldRangePerAcre: '6 - 9 quintals/acre (approx. regional baseline)',
    recommendedSowingPeriod: '15 September - 15 October',
    durationDays: 110,
    harvestPeriod: 'February - March',
    seedRequirementPerAcre: {
      quantity: 2,
      unit: 'kg'
    },
    estimatedSeedCostPerUnit: 180,
    irrigationStages: [
      {
        stage: 'Pre-flowering Stage',
        timingDays: 30,
        description: 'Branching phase; light irrigation recommended',
        estimatedCostPerAcre: 600
      },
      {
        stage: 'Pod Formation (Siliqua)',
        timingDays: 60,
        description: 'Moisture ensures maximum oil content and seed filling',
        estimatedCostPerAcre: 600
      }
    ],
    fertilizerSchedule: [
      {
        name: 'DAP, Sulphur & MOP',
        stage: 'Basal Dose',
        timingDays: 0,
        quantityPerAcre: 40,
        unit: 'kg',
        estimatedCostPerAcre: 1400
      },
      {
        name: 'Urea',
        stage: 'Top Dressing at 1st Irrigation',
        timingDays: 32,
        quantityPerAcre: 30,
        unit: 'kg',
        estimatedCostPerAcre: 350
      }
    ],
    pestDiseaseManagement: [
      {
        issue: 'Mustard Aphid & White Rust',
        type: 'curative',
        timingDays: 50,
        treatment: 'Dimethoate spray for aphids and Mancozeb for white rust',
        estimatedCostPerAcre: 650
      }
    ],
    recommendedActivities: [
      {
        title: 'Fine Seedbed Preparation',
        category: 'machinery',
        timingDaysOffset: -5,
        description: 'Requires pulverized, moist seedbed for tiny mustard seeds',
        estimatedCostPerAcre: 1200
      },
      {
        title: 'Line Sowing with Fertilizer Drill',
        category: 'seeds',
        timingDaysOffset: 0,
        description: 'Sow at 30 cm row spacing with basal fertilizer and sulphur',
        estimatedCostPerAcre: 1200
      },
      {
        title: 'Thinning & Rogueing',
        category: 'labour',
        timingDaysOffset: 15,
        description: 'Thin plants to maintain 10 cm inter-plant distance',
        estimatedCostPerAcre: 600
      },
      {
        title: 'First Irrigation & Top Dressing',
        category: 'irrigation',
        timingDaysOffset: 30,
        description: 'Apply light irrigation followed by nitrogen top dressing',
        estimatedCostPerAcre: 950
      },
      {
        title: 'Aphid Monitoring & Pest Control',
        category: 'pest-control',
        timingDaysOffset: 50,
        description: 'Check inflorescence for aphids and apply insecticide if ETL crossed',
        estimatedCostPerAcre: 650
      },
      {
        title: 'Second Irrigation (Pod Filling)',
        category: 'irrigation',
        timingDaysOffset: 65,
        description: 'Watering during siliqua development for high oil percentage',
        estimatedCostPerAcre: 600
      },
      {
        title: 'Harvesting & Threshing',
        category: 'labour',
        timingDaysOffset: 110,
        description: 'Harvest in morning hours to prevent shattering of dry pods',
        estimatedCostPerAcre: 1800
      }
    ],
    disclaimer: 'Reference data only. Actual duration, yield, and input requirements depend on local climate, seed variety, soil type, and farming practices.'
  },
  {
    name: 'Potato',
    scientificName: 'Solanum tuberosum',
    season: 'Rabi',
    soilTypes: ['Sandy Loam', 'Loamy', 'Alluvial'],
    waterRequirement: 'Medium',
    expectedYieldRangePerAcre: '80 - 110 quintals/acre (approx. regional baseline)',
    recommendedSowingPeriod: '15 October - 10 November',
    durationDays: 95,
    harvestPeriod: 'January - February',
    seedRequirementPerAcre: {
      quantity: 1200, // Seed tubers: 10 - 12 quintals (1000 - 1200 kg)
      unit: 'kg'
    },
    estimatedSeedCostPerUnit: 22,
    irrigationStages: [
      {
        stage: 'Stolon Formation',
        timingDays: 20,
        description: 'Light irrigation to promote underground stolons',
        estimatedCostPerAcre: 700
      },
      {
        stage: 'Tuber Bulking Stage',
        timingDays: 45,
        description: 'Critical tuber enlargement stage; steady moisture needed',
        estimatedCostPerAcre: 750
      },
      {
        stage: 'Late Tuber Maturity',
        timingDays: 70,
        description: 'Taper off watering to allow skin curing',
        estimatedCostPerAcre: 600
      }
    ],
    fertilizerSchedule: [
      {
        name: 'NPK 12:32:16 & FYM',
        stage: 'Basal Dose',
        timingDays: 0,
        quantityPerAcre: 100,
        unit: 'kg',
        estimatedCostPerAcre: 3200
      },
      {
        name: 'Urea & MOP',
        stage: 'Earthing Up Stage',
        timingDays: 30,
        quantityPerAcre: 50,
        unit: 'kg',
        estimatedCostPerAcre: 700
      }
    ],
    pestDiseaseManagement: [
      {
        issue: 'Late Blight (Phytophthora infestans)',
        type: 'preventive',
        timingDays: 40,
        treatment: 'Prophylactic spray of Mancozeb / Cymoxanil before foggy cold spells',
        estimatedCostPerAcre: 1200
      }
    ],
    recommendedActivities: [
      {
        title: 'Deep Tillage & Ridge Making',
        category: 'machinery',
        timingDaysOffset: -5,
        description: 'Well-pulverized soil ridges for tuber expansion',
        estimatedCostPerAcre: 2000
      },
      {
        title: 'Tuber Seed Treatment & Planting',
        category: 'seeds',
        timingDaysOffset: 0,
        description: 'Plant treated sprouted seed tubers on ridges at 60x20 cm',
        estimatedCostPerAcre: 3500
      },
      {
        title: 'First Irrigation',
        category: 'irrigation',
        timingDaysOffset: 8,
        description: 'Light irrigation without submerging ridge tops',
        estimatedCostPerAcre: 700
      },
      {
        title: 'Earthing Up & Weed Removal',
        category: 'labour',
        timingDaysOffset: 30,
        description: 'Cover developing tubers with soil to avoid greening',
        estimatedCostPerAcre: 1500
      },
      {
        title: 'Late Blight Preventive Spray',
        category: 'pest-control',
        timingDaysOffset: 42,
        description: 'Protective fungicide spray during cold foggy weather',
        estimatedCostPerAcre: 1200
      },
      {
        title: 'Tuber Bulking Irrigation',
        category: 'irrigation',
        timingDaysOffset: 55,
        description: 'Keep ridges moist to maximize tuber size',
        estimatedCostPerAcre: 750
      },
      {
        title: 'Haulm Cutting (De-haulming)',
        category: 'labour',
        timingDaysOffset: 85,
        description: 'Cut green foliage 10 days before digging for skin hardening',
        estimatedCostPerAcre: 800
      },
      {
        title: 'Potato Digging & Grading',
        category: 'labour',
        timingDaysOffset: 95,
        description: 'Tractor digger or manual harvesting and sorting',
        estimatedCostPerAcre: 3200
      }
    ],
    disclaimer: 'Reference data only. Actual duration, yield, and input requirements depend on local climate, seed variety, soil type, and farming practices.'
  },
  {
    name: 'Tomato',
    scientificName: 'Solanum lycopersicum',
    season: 'Year-round',
    soilTypes: ['Loamy', 'Sandy Loam', 'Red Loam'],
    waterRequirement: 'Medium',
    expectedYieldRangePerAcre: '100 - 150 quintals/acre (approx. regional baseline)',
    recommendedSowingPeriod: 'August - September / November - December',
    durationDays: 110,
    harvestPeriod: 'Multiple pickings over 40 days',
    seedRequirementPerAcre: {
      quantity: 0.15, // 100-150 grams for hybrid seeds
      unit: 'kg'
    },
    estimatedSeedCostPerUnit: 6000, // ₹6000 / 100-150g hybrid seed packet
    irrigationStages: [
      {
        stage: 'Establishment Stage',
        timingDays: 5,
        description: 'Frequent light waterings after transplanting',
        estimatedCostPerAcre: 700
      },
      {
        stage: 'Flowering Stage',
        timingDays: 40,
        description: 'Avoid over-irrigation to prevent blossom drop',
        estimatedCostPerAcre: 600
      },
      {
        stage: 'Fruit Development & Ripening',
        timingDays: 65,
        description: 'Regular uniform watering prevents blossom end rot and cracking',
        estimatedCostPerAcre: 800
      }
    ],
    fertilizerSchedule: [
      {
        name: 'DAP, MOP & Micronutrients',
        stage: 'Basal Dose',
        timingDays: 0,
        quantityPerAcre: 60,
        unit: 'kg',
        estimatedCostPerAcre: 2200
      },
      {
        name: 'Water Soluble Fertilizer (19:19:19)',
        stage: 'Vegetative to Flowering',
        timingDays: 35,
        quantityPerAcre: 15,
        unit: 'kg',
        estimatedCostPerAcre: 1200
      }
    ],
    pestDiseaseManagement: [
      {
        issue: 'Fruit Borer (Helicoverpa) & Whitefly',
        type: 'curative',
        timingDays: 45,
        treatment: 'Pheromone traps and targeted spray of Chlorantraniliprole',
        estimatedCostPerAcre: 1100
      }
    ],
    recommendedActivities: [
      {
        title: 'Nursery Raising in Pro-trays',
        category: 'seeds',
        timingDaysOffset: -28,
        description: 'Raise hybrid seedlings in coco-peat trays under net',
        estimatedCostPerAcre: 2200
      },
      {
        title: 'Field Preparation & Raised Beds',
        category: 'machinery',
        timingDaysOffset: -3,
        description: 'Form raised beds with basal fertilizer and drip/mulch if available',
        estimatedCostPerAcre: 1800
      },
      {
        title: 'Transplanting Seedlings',
        category: 'labour',
        timingDaysOffset: 0,
        description: 'Plant 25-day-old seedlings at 60x45 cm spacing in evening',
        estimatedCostPerAcre: 1400
      },
      {
        title: 'Staking & Trellising Support',
        category: 'machinery',
        timingDaysOffset: 25,
        description: 'Erect bamboo stakes and twine to keep plants upright',
        estimatedCostPerAcre: 2500
      },
      {
        title: 'Fertigation & Nutrient Spray',
        category: 'fertilizer',
        timingDaysOffset: 35,
        description: 'Apply water-soluble 19:19:19 and Calcium-Boron for fruit set',
        estimatedCostPerAcre: 1200
      },
      {
        title: 'Fruit Borer & Sucking Pest Management',
        category: 'pest-control',
        timingDaysOffset: 50,
        description: 'Install pheromone traps and spray eco-friendly insecticide',
        estimatedCostPerAcre: 1100
      },
      {
        title: 'First Picking & Packing',
        category: 'labour',
        timingDaysOffset: 75,
        description: 'Harvest fruits at breaker or pink stage for market transport',
        estimatedCostPerAcre: 1500
      },
      {
        title: 'Second & Subsequent Harvest Pickings',
        category: 'labour',
        timingDaysOffset: 95,
        description: 'Regular interval pickings over fruiting flush',
        estimatedCostPerAcre: 2000
      }
    ],
    disclaimer: 'Reference data only. Actual duration, yield, and input requirements depend on local climate, seed variety, soil type, and farming practices.'
  }
];

module.exports = {
  defaultCropCatalog
};
