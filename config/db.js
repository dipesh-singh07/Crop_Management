const mongoose = require('mongoose');

/**
 * Connect to MongoDB Atlas database
 * 
 * What it does: Establishes a singleton Mongoose connection to MongoDB.
 * Why we need it: Decouples database connection logic from server.js so server.js
 * stays clean, focused only on HTTP application lifecycle.
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
