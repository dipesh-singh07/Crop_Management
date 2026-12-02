const jwt = require('jsonwebtoken');
const User = require('../models/User');

const isApiRequest = (req) => {
  if (req.originalUrl && req.originalUrl.startsWith('/api/')) {
    return true;
  }
  const accept = req.headers.accept || '';
  return accept.includes('application/json') && !accept.includes('text/html');
};

const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {

    token = req.headers.authorization.split(' ')[1];
  }

  else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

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

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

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

    req.user = user;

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
