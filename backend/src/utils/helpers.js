const config = require('../config/config');

/**
 * Format error response
 */
const formatErrorResponse = (error, defaultMessage = 'An error occurred') => {
  if (error.response) {
    // Axios error with response
    return {
      status: error.response.status,
      error: error.response.data?.message || defaultMessage,
      details: error.response.data || error.message
    };
  }
  
  if (error.request) {
    // Network error
    return {
      status: 500,
      error: 'Network error',
      details: 'Unable to connect to service'
    };
  }
  
  // Generic error
  return {
    status: 500,
    error: defaultMessage,
    details: error.message
  };
};

/**
 * Validate environment variables
 */
const validateEnvironmentVariables = () => {
  const required = [
    'CLIENT_ID',
    'CLIENT_SECRET',
    'IMG_FLIP_USERNAME',
    'IMG_FLIP_PASSWORD'
  ];
  
  const missing = required.filter(env => !process.env[env]);
  
  if (missing.length > 0) {
    console.error('⚠️  Missing required environment variables:', missing.join(', '));
    console.error('⚠️  Please check your .env file');
    return false;
  }
  
  return true;
};

/**
 * Log request information for debugging
 */
const logRequest = (req, res, next) => {
  if (config.server.nodeEnv === 'development') {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    if (Object.keys(req.body).length > 0) {
      console.log('Body:', JSON.stringify(req.body, null, 2));
    }
    if (Object.keys(req.query).length > 0) {
      console.log('Query:', req.query);
    }
  }
  next();
};

/**
 * Generate success response
 */
const successResponse = (data, message = 'Success') => {
  return {
    success: true,
    message,
    data
  };
};

/**
 * Generate error response
 */
const errorResponse = (error, message = 'Error occurred') => {
  return {
    success: false,
    error: message,
    details: error
  };
};

/**
 * Clean string for safe usage
 */
const sanitizeString = (str) => {
  if (typeof str !== 'string') return str;
  
  // Remove potentially dangerous characters
  return str.replace(/[<>]/g, '').trim();
};

/**
 * Validate email address
 */
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Parse and validate integer
 */
const parseInteger = (value, defaultValue = 0, min = null, max = null) => {
  const parsed = parseInt(value);
  
  if (isNaN(parsed)) {
    return defaultValue;
  }
  
  if (min !== null && parsed < min) {
    return min;
  }
  
  if (max !== null && parsed > max) {
    return max;
  }
  
  return parsed;
};

/**
 * Generate random string
 */
const generateRandomString = (length = 8) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return result;
};

/**
 * Check if object is empty
 */
const isEmpty = (obj) => {
  if (!obj) return true;
  
  if (Array.isArray(obj)) {
    return obj.length === 0;
  }
  
  if (typeof obj === 'object') {
    return Object.keys(obj).length === 0;
  }
  
  return !obj;
};

/**
 * Sleep for specified milliseconds
 */
const sleep = (ms) => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

/**
 * Retry function with exponential backoff
 */
const retry = async (fn, maxRetries = 3, baseDelay = 1000) => {
  let lastError;
  
  for (let i = 0; i <= maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      if (i === maxRetries) {
        throw error;
      }
      
      // Exponential backoff
      const delay = baseDelay * Math.pow(2, i);
      console.log(`Retry ${i + 1}/${maxRetries} after ${delay}ms...`);
      await sleep(delay);
    }
  }
  
  throw lastError;
};

module.exports = {
  formatErrorResponse,
  validateEnvironmentVariables,
  logRequest,
  successResponse,
  errorResponse,
  sanitizeString,
  isValidEmail,
  parseInteger,
  generateRandomString,
  isEmpty,
  sleep,
  retry
};