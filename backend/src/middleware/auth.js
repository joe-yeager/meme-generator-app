const oauthService = require('../services/oauthService');

/**
 * Middleware to validate OAuth token and ensure user is authenticated
 */
const requireAuth = async (req, res, next) => {
  try {
    const { userId } = req.params;
    
    if (!userId) {
      return res.status(400).json({
        error: 'User ID is required'
      });
    }

    // Get valid access token (will refresh if needed)
    const accessToken = await oauthService.getValidAccessToken(userId);
    
    // Attach token and userId to request for use in route handlers
    req.accessToken = accessToken;
    req.userId = userId;
    
    next();
  } catch (error) {
    console.error('Authentication failed:', error.message);
    
    if (error.message === 'No tokens found for user') {
      return res.status(401).json({
        error: 'User not authenticated',
        message: 'Please complete OAuth flow first'
      });
    }

    if (error.message === 'Token refresh failed') {
      return res.status(401).json({
        error: 'Authentication expired',
        message: 'Please re-authenticate'
      });
    }

    return res.status(500).json({
      error: 'Authentication error',
      details: error.message
    });
  }
};

/**
 * Middleware to validate request body
 */
const validateBody = (requiredFields = []) => {
  return (req, res, next) => {
    const missingFields = [];
    
    requiredFields.forEach(field => {
      if (!req.body[field]) {
        missingFields.push(field);
      }
    });

    if (missingFields.length > 0) {
      return res.status(400).json({
        error: 'Missing required fields',
        missingFields: missingFields
      });
    }

    next();
  };
};

/**
 * Middleware to validate query parameters
 */
const validateQuery = (requiredParams = []) => {
  return (req, res, next) => {
    const missingParams = [];
    
    requiredParams.forEach(param => {
      if (!req.query[param]) {
        missingParams.push(param);
      }
    });

    if (missingParams.length > 0) {
      return res.status(400).json({
        error: 'Missing required query parameters',
        missingParams: missingParams
      });
    }

    next();
  };
};

/**
 * Error handling middleware
 */
const errorHandler = (error, req, res, next) => {
  console.error('Unhandled error:', error);
  
  // Handle Axios errors
  if (error.response) {
    return res.status(error.response.status || 500).json({
      error: 'API request failed',
      details: error.response.data || error.message
    });
  }

  // Handle validation errors
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation error',
      details: error.message
    });
  }

  // Default error response
  res.status(500).json({
    error: 'Internal server error',
    details: error.message
  });
};

module.exports = {
  requireAuth,
  validateBody,
  validateQuery,
  errorHandler
};