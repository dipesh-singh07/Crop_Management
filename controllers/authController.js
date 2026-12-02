const User = require('../models/User');

function getCookieOptions() {
  const days = parseInt(process.env.JWT_COOKIE_EXPIRE || '7', 10);
  return {
    expires: new Date(Date.now() + days * 24 * 60 * 60 * 1000),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  };
}

function sendTokenResponse(user, statusCode, res, message) {
  const token = user.getSignedJwtToken();
  const userObj = user.toObject ? user.toObject() : { ...user };
  delete userObj.password;

  res.status(statusCode).cookie('token', token, getCookieOptions()).json({
    success: true,
    message,
    token,
    data: { user: userObj }
  });
}

const authController = {
  register: async (req, res, next) => {
    try {
      const { name, email, password } = req.body;
      if (!name || !email || !password) {
        return res.status(400).json({ success: false, message: 'Please provide name, email, and password' });
      }
      if (await User.findOne({ email: email.toLowerCase() })) {
        return res.status(400).json({ success: false, message: 'An account with this email address already exists' });
      }
      const user = await User.create({ name, email, password, role: 'farmer' });
      sendTokenResponse(user, 201, res, 'Farmer account registered successfully');
    } catch (error) {
      next(error);
    }
  },

  login: async (req, res, next) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Please provide both email and password' });
      }
      const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
      if (!user || !(await user.matchPassword(password))) {
        return res.status(401).json({ success: false, message: 'Invalid email or password' });
      }
      sendTokenResponse(user, 200, res, 'Logged in successfully');
    } catch (error) {
      next(error);
    }
  },

  logout: async (req, res, next) => {
    try {
      res.cookie('token', 'none', { expires: new Date(Date.now() + 5000), httpOnly: true });
      if (req.accepts('html') && !req.is('json')) {
        return res.redirect('/login');
      }
      res.status(200).json({ success: true, message: 'Logged out successfully' });
    } catch (error) {
      next(error);
    }
  },

  getMe: async (req, res) => {
    res.status(200).json({ success: true, data: { user: req.user } });
  },

  updateProfile: async (req, res, next) => {
    try {
      const updates = {};
      if (req.body.name && req.body.name.trim()) updates.name = req.body.name.trim();
      if (['acres', 'hectares', 'bigha'].includes(req.body.preferredLandUnit)) {
        updates.preferredLandUnit = req.body.preferredLandUnit;
      }
      if (req.body.farmLocation && typeof req.body.farmLocation === 'object') {
        updates.farmLocation = {
          name: (req.body.farmLocation.name || '').trim(),
          latitude: req.body.farmLocation.latitude ?? null,
          longitude: req.body.farmLocation.longitude ?? null
        };
      }
      const user = await User.findByIdAndUpdate(req.user.id, { $set: updates }, { new: true, runValidators: true }).select('-password');
      res.status(200).json({ success: true, message: 'Profile updated successfully', data: { user } });
    } catch (error) {
      next(error);
    }
  },

  getCookieOptions
};

module.exports = authController;
