const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * =========================================================================
 * AUTHENTICATION MIDDLEWARE (middleware/auth.js)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Intercepts incoming requests to protected routes to verify the requester's
 * identity using JSON Web Tokens (JWT).
 * 
 * WHY WE NEED THIS:
 * - Security: Guarantees that private APIs (crops, activities, dashboard) can
 *   only be accessed by logged-in users.
 * - Contextual Request Enrichment: Attaches the authenticated user object (`req.user`)
 *   to the request object so subsequent controllers know exactly WHO is making the request.
 * 
 * WHAT HAPPENS WHEN A REQUEST HITS THIS MIDDLEWARE:
 * 1. Checks if a token exists in either:
 *    a) HTTP-Only Cookie (`req.cookies.token`) - used by browser web pages
 *    b) Authorization Header (`Bearer <token>`) - used by mobile apps or Postman
 * 2. If no token is found, immediately returns HTTP 401 (Unauthorized).
 * 3. Verifies the token's cryptographic signature against `process.env.JWT_SECRET`.
 * 4. Decodes the user ID and queries MongoDB to ensure the user still exists.
 * 5. Attaches the user document to `req.user`.
 * 6. Calls `next()` to hand execution over to the controller.
 * =========================================================================
 */

const isApiRequest = (req) => {
  if (req.originalUrl && req.originalUrl.startsWith('/api/')) {
    return true;
  }
  const accept = req.headers.accept || '';
  return accept.includes('application/json') && !accept.includes('text/html');
};

const protect = async (req, res, next) => {
  let token;

  // 1. Check for token in Authorization Bearer header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    // Extract token part from "Bearer <token>"
    token = req.headers.authorization.split(' ')[1];
  }
  // 2. Or check for token in HTTP-Only Cookie
  else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  // If no token found in either place, deny access
  if (!token || token === 'none') {
    if (!isApiRequest(req)) {
      return res.redirect('/login');
    }

    return res.status(401).json({
      success: false,
      message: 'Access denied. Please log in to access this resource.'
    });
  }

  try {
    // 3. Verify token signature
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 4. Fetch user from database to ensure account still exists
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      if (!isApiRequest(req)) {
        res.clearCookie('token');
        return res.redirect('/login');
      }

      return res.status(401).json({
        success: false,
        message: 'The user belonging to this token no longer exists.'
      });
    }

    // 5. Attach authenticated user to the request object
    req.user = user;

    // 6. Proceed to the next middleware or controller
    next();
  } catch (error) {
    console.error('Auth verification error:', error.message);

    if (!isApiRequest(req)) {
      res.clearCookie('token');
      return res.redirect('/login');
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session token. Please log in again.'
    });
  }
};

module.exports = {
  protect
};
