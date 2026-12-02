const mongoose = require('mongoose');

const connectDB = async () => {
  const primaryUri = process.env.MONGO_URI;
  const fallbackUri = process.env.MONGO_FALLBACK_URI;

  try {
    let conn;
    try {
      conn = await mongoose.connect(primaryUri, {
        serverSelectionTimeoutMS: 5000
      });
      console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    } catch (primaryErr) {
      if (fallbackUri && process.env.NODE_ENV !== 'production') {
        console.warn(`⚠️ Primary MongoDB unavailable (${primaryErr.message}). Falling back to local MongoDB...`);
        conn = await mongoose.connect(fallbackUri, {
          serverSelectionTimeoutMS: 5000
        });
        console.log(`✅ Local MongoDB Connected: ${conn.connection.host}`);
      } else {
        throw primaryErr;
      }
    }

    const CropCatalog = require('../models/CropCatalog');
    const { defaultCropCatalog } = require('../utils/cropCatalogData');
    const catalogCount = await CropCatalog.countDocuments();
    if (catalogCount === 0) {
      await CropCatalog.insertMany(defaultCropCatalog);
      console.log('🌾 Seeded Crop Catalog Knowledge Base with reference crops.');
    } else {

      for (const item of defaultCropCatalog) {
        await CropCatalog.updateOne(
          { name: item.name },
          {
            $set: {
              soilTypes: item.soilTypes || [],
              waterRequirement: item.waterRequirement || 'Medium',
              expectedYieldRangePerAcre: item.expectedYieldRangePerAcre || ''
            }
          }
        );
      }
    }
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
