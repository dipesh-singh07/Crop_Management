const User = require('../models/User');

/**
 * =========================================================================
 * AUTH CONTROLLER (controllers/authController.js)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Handles user onboarding and session management:
 * 1. register: Creates a new farmer account and logs them in.
 * 2. login: Verifies credentials and creates a JWT session.
 * 3. logout: Clears session cookie.
 * 4. getMe: Returns the currently authenticated user's profile.
 * 
 * WHY WE NEED THIS:
 * Separates HTTP request handling and business logic from the routing layer.
 * Routers simply forward requests here, keeping the codebase organized and modular.
 * 
 * COOKIE SECURITY STRATEGY:
 * We use `httpOnly: true` cookies. This protects the session token against
 * Cross-Site Scripting (XSS) attacks because JavaScript in the browser cannot read it.
 * =========================================================================
 */

/**
 * Helper function: sendTokenResponse
 * 
 * WHAT IT DOES:
 * 1. Generates a signed JWT token from the user instance.
 * 2. Prepares secure cookie options (httpOnly, expiry).
 * 3. Sets the cookie in the HTTP response.
 * 4. Sends a standard JSON response with user details and token.
 */
const getCookieOptions = () => {
  const cookieExpireDays = parseInt(process.env.JWT_COOKIE_EXPIRE || '7', 10);
  return {
    expires: new Date(Date.now() + cookieExpireDays * 24 * 60 * 60 * 1000),
    httpOnly: true, // Prevents client-side scripts from reading the cookie
    secure: process.env.NODE_ENV === 'production', // Use HTTPS in production
    sameSite: 'lax'
  };
};

const sendTokenResponse = (user, statusCode, res, message = 'Success') => {
  // Create token using our User model instance method
  const token = user.getSignedJwtToken();

  // Remove password from returned user object
  const userObj = user.toObject ? user.toObject() : { ...user };
  delete userObj.password;

  res
    .status(statusCode)
    .cookie('token', token, getCookieOptions())
    .json({
      success: true,
      message,
      token,
      data: {
        user: userObj
      }
    });
};

/**
 * @desc    Register a new farmer
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // 1. Basic Validation
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password'
      });
    }

    // 2. Check if farmer with this email already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists'
      });
    }

    // 3. Create user (password is automatically hashed by UserSchema pre-save hook)
    const user = await User.create({
      name,
      email,
      password,
      role: 'farmer'
    });

    // 4. Return token and set cookie
    sendTokenResponse(user, 201, res, 'Farmer account registered successfully');
  } catch (error) {
    // Pass errors to centralized errorHandler middleware
    next(error);
  }
};

/**
 * @desc    Login farmer
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // 1. Validate email and password presence
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password'
      });
    }

    // 2. Check for user in database (explicitly include password since select: false in schema)
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // 3. Verify password match using bcrypt
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // 4. Issue session token and cookie
    sendTokenResponse(user, 200, res, 'Logged in successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Log out current user / clear cookie
 * @route   POST /api/auth/logout, GET /api/auth/logout
 * @access  Public (or Authenticated)
 */
const logout = async (req, res, next) => {
  try {
    // Overwrite the 'token' cookie with a dummy value that expires immediately
    res.cookie('token', 'none', {
      expires: new Date(Date.now() + 5 * 1000), // expires in 5 seconds
      httpOnly: true
    });

    // If client is requesting via browser navigation, redirect to login page
    if (req.accepts('html') && !req.is('json')) {
      return res.redirect('/login');
    }

    res.status(200).json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get currently logged-in user profile
 * @route   GET /api/auth/me
 * @access  Private (Requires protect middleware)
 */
const getMe = async (req, res, next) => {
  try {
    // req.user was set by protect middleware
    res.status(200).json({
      success: true,
      data: {
        user: req.user
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update farmer profile / farm location / preferred land unit
 * @route   PUT /api/auth/profile
 * @access  Private
 */
const updateProfile = async (req, res, next) => {
  try {
    const { name, preferredLandUnit, farmLocation } = req.body;
    const updates = {};

    if (name && name.trim()) {
      updates.name = name.trim();
    }
    if (preferredLandUnit && ['acres', 'hectares', 'bigha'].includes(preferredLandUnit)) {
      updates.preferredLandUnit = preferredLandUnit;
    }
    if (farmLocation && typeof farmLocation === 'object') {
      updates.farmLocation = {
        name: (farmLocation.name || '').trim(),
        latitude: farmLocation.latitude !== undefined && farmLocation.latitude !== null ? Number(farmLocation.latitude) : null,
        longitude: farmLocation.longitude !== undefined && farmLocation.longitude !== null ? Number(farmLocation.longitude) : null
      };
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password');

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: { user }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  getCookieOptions
};
