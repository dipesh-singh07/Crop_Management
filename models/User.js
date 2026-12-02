const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

/**
 * =========================================================================
 * USER MODEL (Farmer Entity)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Defines the MongoDB schema and model for authenticated farmers.
 * It includes:
 * 1. Field validation (name, email, password, role).
 * 2. Pre-save middleware hook to automatically hash passwords with bcrypt before saving.
 * 3. Instance method to compare plain-text password with hashed password during login.
 * 4. Instance method to generate signed JSON Web Tokens (JWT).
 * 
 * WHY WE NEED THIS:
 * - Direct database integrity: Guarantees every user has a unique email and valid data.
 * - Security: Passwords should NEVER be stored in plain text in any database.
 * - Encapsulation: Model methods keep password hashing and JWT creation logic clean and
 *   reusable, rather than duplicating it inside controllers.
 * 
 * HOW IT CONNECTS:
 * - Used by controllers/authController.js for registration, login, and profile lookup.
 * - Referenced by Crop.js and Activity.js as the owner of records.
 * =========================================================================
 */

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a name'],
      trim: true,
      maxlength: [50, 'Name cannot exceed 50 characters']
    },
    email: {
      type: String,
      required: [true, 'Please provide an email address'],
      unique: true, // Prevents two users with the same email
      trim: true,
      lowercase: true, // Automatically converts Email to lowercase to prevent duplicates like Test@a.com and test@a.com
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid email address'
      ]
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false // By default, do NOT return password in queries (e.g., User.find()) for security
    },
    role: {
      type: String,
      enum: {
        values: ['farmer'],
        message: '{VALUE} is not a supported role'
      },
      default: 'farmer' // Default role is farmer as per single-role requirement
    },
    farmLocation: {
      name: { type: String, trim: true, default: '' },
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null }
    },
    preferredLandUnit: {
      type: String,
      enum: ['acres', 'hectares', 'bigha'],
      default: 'acres'
    }
  },
  {
    timestamps: true // Automatically creates and updates createdAt and updatedAt fields
  }
);

/**
 * PRE-SAVE HOOK: Password Hashing
 * 
 * WHAT HAPPENS HERE:
 * Before a User document is saved to MongoDB (via .save() or User.create()):
 * 1. Checks if the password field was modified (new user or password changed).
 * 2. If not modified (e.g., updating user name), it skips re-hashing.
 * 3. Generates a salt with 10 rounds.
 * 4. Replaces the plain text password with the resulting hash.
 */
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

/**
 * INSTANCE METHOD: matchPassword
 * 
 * WHAT IT DOES:
 * Compares an entered plain-text password with the stored hashed password.
 * 
 * WHY WE NEED IT:
 * Bcrypt hashes are one-way (irreversible). To verify credentials at login,
 * bcrypt hashes the entered password with the salt from the stored hash and checks equality.
 */
UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

/**
 * INSTANCE METHOD: getSignedJwtToken
 * 
 * WHAT IT DOES:
 * Creates and signs a JSON Web Token (JWT) containing the user's ID and role.
 * 
 * WHY WE NEED IT:
 * Stateless session management. The client receives this token in an HTTP-only cookie,
 * allowing subsequent requests to authenticate without server-side session storage.
 */
UserSchema.methods.getSignedJwtToken = function () {
  return jwt.sign(
    { id: this._id, role: this.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

module.exports = mongoose.model('User', UserSchema);
