/**
 * =========================================================================
 * WEATHER SERVICE (utils/weatherService.js)
 * =========================================================================
 *
 * Fetches real-time weather and 5-day forecast from Open-Meteo (free, no API key).
 * Includes short-lived in-memory caching, strict timeouts, and honest
 * unavailable handling when external network access fails.
 * =========================================================================
 */

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const weatherCache = new Map();

const WMO_WEATHER_LABELS = {
  0: { label: 'Clear Sky', icon: '☀️' },
  1: { label: 'Mainly Clear', icon: '🌤️' },
  2: { label: 'Partly Cloudy', icon: '⛅' },
  3: { label: 'Overcast', icon: '☁️' },
  45: { label: 'Fog', icon: '🌫️' },
  48: { label: 'Depositing Rime Fog', icon: '🌫️' },
  51: { label: 'Light Drizzle', icon: '🌦️' },
  53: { label: 'Moderate Drizzle', icon: '🌦️' },
  55: { label: 'Dense Drizzle', icon: '🌧️' },
  61: { label: 'Slight Rain', icon: '🌧️' },
  63: { label: 'Moderate Rain', icon: '🌧️' },
  65: { label: 'Heavy Rain', icon: '⛈️' },
  71: { label: 'Slight Snow', icon: '🌨️' },
  80: { label: 'Rain Showers', icon: '🌦️' },
  81: { label: 'Moderate Showers', icon: '🌧️' },
  82: { label: 'Violent Showers', icon: '⛈️' },
  95: { label: 'Thunderstorm', icon: '⛈️' }
};

const getWeatherMeta = (code) => {
  return WMO_WEATHER_LABELS[code] || { label: 'Variable Conditions', icon: '🌡️' };
};

const fetchWithTimeout = async (url, timeoutMs = 4000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Generates practical, non-prescriptive field advisories from live forecast metrics.
 */
const buildFieldAdvisories = (current, daily) => {
  const advisories = [];
  const nextRainProb = daily?.[0]?.precipitationProbability ?? 0;
  const nextRainMm = daily?.[0]?.precipitationSum ?? 0;

  if (nextRainProb >= 60 || nextRainMm >= 5) {
    advisories.push('High rain chance ahead — consider postponing foliar spraying or top-dressing fertilizer to avoid wash-off.');
  } else if ((current.windSpeed ?? 0) >= 20) {
    advisories.push('Breezy conditions detected — avoid pesticide spraying during peak winds to prevent spray drift.');
  } else {
    advisories.push('Dry / low-wind window — generally favorable for routine field inspection, spraying, or harvesting.');
  }

  if ((current.temperature ?? 0) >= 36) {
    advisories.push('High daytime temperatures — schedule irrigation during early morning or evening to reduce evaporation loss.');
  }

  if ((current.humidity ?? 0) >= 85) {
    advisories.push('High relative humidity — monitor susceptible crops closely for fungal issues such as blight or rust.');
  }

  return advisories;
};

/**
 * Resolves a city/town name to coordinates using Open-Meteo Geocoding API.
 */
const geocodeLocation = async (locationName) => {
  const trimmed = (locationName || '').trim();
  if (!trimmed) {
    return { available: false, reason: 'Location name is required' };
  }

  const baseUrl = process.env.OPEN_METEO_GEOCODE_URL || 'https://geocoding-api.open-meteo.com/v1/search';
  const url = `${baseUrl}?name=${encodeURIComponent(trimmed)}&count=1&language=en&format=json`;

  try {
    const data = await fetchWithTimeout(url, 4000);
    if (!data.results || data.results.length === 0) {
      return { available: true, found: false, reason: `No location matched "${trimmed}"` };
    }
    const match = data.results[0];
    const displayName = [match.name, match.admin1, match.country].filter(Boolean).join(', ');
    return {
      available: true,
      found: true,
      location: {
        name: displayName,
        latitude: match.latitude,
        longitude: match.longitude
      }
    };
  } catch (err) {
    return {
      available: false,
      reason: 'Weather geocoding service is currently unreachable.'
    };
  }
};

/**
 * Fetches live weather and 5-day forecast for coordinates.
 */
const getWeatherForecast = async (latitude, longitude, locationName = '') => {
  if (latitude === null || latitude === undefined || longitude === null || longitude === undefined) {
    return {
      available: false,
      configured: false,
      reason: 'Set your farm location to view live weather insights.'
    };
  }

  const cacheKey = `${Number(latitude).toFixed(2)},${Number(longitude).toFixed(2)}`;
  const cached = weatherCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return { ...cached.payload, locationName: locationName || cached.payload.locationName };
  }

  const baseUrl = process.env.OPEN_METEO_FORECAST_URL || 'https://api.open-meteo.com/v1/forecast';
  const url =
    `${baseUrl}?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}` +
    '&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max' +
    '&timezone=auto&forecast_days=5';

  try {
    const data = await fetchWithTimeout(url, 4000);
    const curr = data.current || {};
    const currMeta = getWeatherMeta(curr.weather_code);

    const current = {
      temperature: curr.temperature_2m,
      humidity: curr.relative_humidity_2m,
      precipitation: curr.precipitation,
      windSpeed: curr.wind_speed_10m,
      weatherCode: curr.weather_code,
      condition: currMeta.label,
      icon: currMeta.icon
    };

    const dailyData = data.daily || {};
    const days = (dailyData.time || []).map((dateStr, idx) => {
      const code = dailyData.weather_code?.[idx];
      const meta = getWeatherMeta(code);
      return {
        date: dateStr,
        tempMax: dailyData.temperature_2m_max?.[idx],
        tempMin: dailyData.temperature_2m_min?.[idx],
        precipitationSum: dailyData.precipitation_sum?.[idx] ?? 0,
        precipitationProbability: dailyData.precipitation_probability_max?.[idx] ?? 0,
        condition: meta.label,
        icon: meta.icon
      };
    });

    const payload = {
      available: true,
      configured: true,
      locationName: locationName || `${Number(latitude).toFixed(2)}, ${Number(longitude).toFixed(2)}`,
      fetchedAt: new Date().toISOString(),
      current,
      daily: days,
      advisories: buildFieldAdvisories(current, days),
      source: 'Open-Meteo Live Weather API'
    };

    weatherCache.set(cacheKey, { timestamp: Date.now(), payload });
    return payload;
  } catch (err) {
    return {
      available: false,
      configured: true,
      locationName,
      reason: 'Live weather service is currently unavailable. Please verify network connectivity and try again.'
    };
  }
};

module.exports = {
  geocodeLocation,
  getWeatherForecast
};
