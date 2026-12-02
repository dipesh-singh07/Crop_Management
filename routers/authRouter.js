const express = require('express');
const router = express.Router();

/**
 * =========================================================================
 * AUTH ROUTER (routers/authRouter.js)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Maps HTTP authentication routes to their corresponding controller actions.
 * 
 * WHY WE NEED THIS:
 * Adheres strictly to the Blinkit clone layered architecture:
 * Client -> Router -> Middleware -> Controller -> Model
 * 
 * The router has ZERO business logic; its only responsibility is routing
 * incoming URLs to the right controller function.
 * =========================================================================
 */

const {
  register,
  login,
  logout,
  getMe,
  updateProfile
} = require('../controllers/authController');

const { protect } = require('../middleware/auth');

// Public Routes (Anyone can access)
router.post('/register', register);
router.post('/login', login);

// Logout (Supports both POST and GET for easy browser link clicks)
router.post('/logout', logout);
router.get('/logout', logout);

// Private Routes (Requires valid JWT token)
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

module.exports = router;
