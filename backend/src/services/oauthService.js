const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
const config = require('../config/config');

// In-memory storage for demo purposes (use a database in production)
const tokenStorage = new Map();
const stateStorage = new Map();

class OAuthService {
  /**
   * Generate authorization URL for HubSpot OAuth
   */
  generateAuthUrl() {
    // Generate a unique state parameter for security
    const state = uuidv4();
    
    // Store the state temporarily
    stateStorage.set(state, { timestamp: Date.now() });
    
    // Clean up expired states
    this.cleanupExpiredStates();
    
    // Build the authorization URL
    const authUrl = config.hubspot.authUrl +
      `?client_id=${encodeURIComponent(config.hubspot.clientId)}` +
      `&scope=${encodeURIComponent(config.hubspot.scopes)}` +
      `&redirect_uri=${encodeURIComponent(config.hubspot.redirectUri)}` +
      `&state=${encodeURIComponent(state)}`;
    
    return authUrl;
  }

  /**
   * Validate state parameter
   */
  validateState(state) {
    if (!state || !stateStorage.has(state)) {
      return false;
    }
    
    // Clean up the used state
    stateStorage.delete(state);
    return true;
  }

  /**
   * Exchange authorization code for tokens
   */
  async exchangeCodeForTokens(code) {
    const formData = new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: config.hubspot.clientId,
      client_secret: config.hubspot.clientSecret,
      redirect_uri: config.hubspot.redirectUri,
      code: code
    });
    
    const response = await axios.post(config.hubspot.tokenUrl, formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });
    
    return response.data;
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshAccessToken(refreshToken) {
    const formData = new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: config.hubspot.clientId,
      client_secret: config.hubspot.clientSecret,
      redirect_uri: config.hubspot.redirectUri,
      refresh_token: refreshToken
    });
    
    const response = await axios.post(config.hubspot.tokenUrl, formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });
    
    return response.data;
  }

  /**
   * Store user tokens
   */
  storeTokens(userId, tokenData) {
    tokenStorage.set(userId, {
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      expiresAt: Date.now() + (tokenData.expires_in * 1000),
      scopes: config.hubspot.scopes
    });
  }

  /**
   * Get valid access token for a user (refresh if needed)
   */
  async getValidAccessToken(userId) {
    const tokenData = tokenStorage.get(userId);
    if (!tokenData) {
      throw new Error('No tokens found for user');
    }
    
    // Check if token is expired (with buffer)
    const bufferTime = Date.now() + config.tokens.refreshBuffer;
    if (tokenData.expiresAt < bufferTime) {
      console.log('Access token expired, refreshing...');
      
      try {
        const newTokens = await this.refreshAccessToken(tokenData.refreshToken);
        
        // Update stored tokens
        this.storeTokens(userId, newTokens);
        
        return newTokens.access_token;
      } catch (error) {
        console.error('Token refresh failed:', error.response?.data || error.message);
        throw new Error('Token refresh failed');
      }
    }
    
    return tokenData.accessToken;
  }

  /**
   * Generate a new user ID
   */
  generateUserId() {
    return uuidv4();
  }

  /**
   * Clean up expired state tokens
   */
  cleanupExpiredStates() {
    const expiredTime = Date.now() - config.tokens.stateExpiration;
    for (const [key, value] of stateStorage.entries()) {
      if (value.timestamp < expiredTime) {
        stateStorage.delete(key);
      }
    }
  }

  /**
   * Get stored token data for debugging
   */
  getTokenData(userId) {
    return tokenStorage.get(userId);
  }

  /**
   * Remove user tokens (logout)
   */
  removeTokens(userId) {
    return tokenStorage.delete(userId);
  }

  /**
   * Get all stored user IDs (for debugging)
   */
  getAllUserIds() {
    return Array.from(tokenStorage.keys());
  }
}

module.exports = new OAuthService();