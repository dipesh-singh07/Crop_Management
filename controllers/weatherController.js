const User = require('../models/User');
const { geocodeLocation, getWeatherForecast } = require('../utils/weatherService');

/**
 * @desc    Get live weather forecast for saved user location or query ?location=
 * @route   GET /api/weather
 * @access  Private
 */
const getWeather = async (req, res, next) => {
  try {
    const queryLocation = (req.query.location || '').trim();

    if (queryLocation) {
      const geo = await geocodeLocation(queryLocation);
      if (!geo.available) {
        return res.status(200).json({
          success: true,
          data: {
            available: false,
            configured: true,
            locationName: queryLocation,
            reason: geo.reason
          }
        });
      }
      if (!geo.found) {
        return res.status(404).json({
          success: false,
          message: geo.reason
        });
      }

      const forecast = await getWeatherForecast(
        geo.location.latitude,
        geo.location.longitude,
        geo.location.name
      );

      return res.status(200).json({
        success: true,
        data: forecast,
        resolvedLocation: geo.location
      });
    }

    const saved = req.user.farmLocation;
    if (!saved || saved.latitude === null || saved.latitude === undefined) {
      return res.status(200).json({
        success: true,
        data: {
          available: false,
          configured: false,
          reason: 'Set your farm location to view live weather insights.'
        }
      });
    }

    const forecast = await getWeatherForecast(saved.latitude, saved.longitude, saved.name);
    res.status(200).json({
      success: true,
      data: forecast
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Geocode and save user's farm location for dashboard weather insights
 * @route   PUT /api/weather/location
 * @access  Private
 */
const saveFarmLocation = async (req, res, next) => {
  try {
    const { location } = req.body;
    if (!location || !location.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a city, town, or district name'
      });
    }

    const geo = await geocodeLocation(location.trim());
    if (!geo.available) {
      return res.status(503).json({
        success: false,
        message: geo.reason || 'Weather geocoding service is currently unreachable.'
      });
    }
    if (!geo.found) {
      return res.status(404).json({
        success: false,
        message: geo.reason
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { farmLocation: geo.location } },
      { new: true }
    ).select('-password');

    const forecast = await getWeatherForecast(
      geo.location.latitude,
      geo.location.longitude,
      geo.location.name
    );

    res.status(200).json({
      success: true,
      message: `Farm location set to ${geo.location.name}`,
      data: {
        location: user.farmLocation,
        forecast
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWeather,
  saveFarmLocation
};
