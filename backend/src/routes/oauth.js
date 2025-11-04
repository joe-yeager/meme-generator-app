const express = require('express');
const oauthService = require('../services/oauthService');
const hubspotService = require('../services/hubspotService');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

/**
 * Step 1: Initiate OAuth flow
 * Redirects user to HubSpot's authorization server
 */
router.get('/install', (req, res) => {
  try {
    const authUrl = oauthService.generateAuthUrl();
    console.log('Redirecting to HubSpot OAuth:', authUrl);
    res.redirect(authUrl);
  } catch (error) {
    console.error('Error generating auth URL:', error.message);
    res.status(500).json({
      error: 'Failed to generate authorization URL',
      details: error.message
    });
  }
});

/**
 * Step 2: Handle OAuth callback
 * Receives authorization code and exchanges it for tokens
 */
router.get('/callback', async (req, res) => {
  const { code, state, error } = req.query;
  
  // Handle authorization errors
  if (error) {
    console.error('OAuth authorization error:', error);
    return res.status(400).json({
      error: 'Authorization failed',
      details: error
    });
  }
  
  // Validate state parameter
  if (!oauthService.validateState(state)) {
    console.error('Invalid or missing state parameter');
    return res.status(400).json({
      error: 'Invalid state parameter'
    });
  }
  
  if (!code) {
    console.error('No authorization code received');
    return res.status(400).json({
      error: 'No authorization code received'
    });
  }
  
  try {
    // Exchange authorization code for tokens
    const tokenResponse = await oauthService.exchangeCodeForTokens(code);
    
    // Generate a unique user ID and store tokens
    const userId = oauthService.generateUserId();
    oauthService.storeTokens(userId, tokenResponse);
    
    console.log('OAuth flow completed successfully for user:', userId);
    
    // Redirect to success page
    res.send(`
      <html>
        <head><title>Installation Complete</title></head>
        <body>
          <h1>Meme Generator App Installed Successfully!</h1>
          <p>Your app has been authorized and is ready to use.</p>
          <p>User ID: <code>${userId}</code></p>
          <p><a href="/test-api/${userId}">Test API Connection</a></p>
          <script>
            // Store user ID in localStorage for testing
            localStorage.setItem('hubspot_user_id', '${userId}');
          </script>
        </body>
      </html>
    `);
    
  } catch (error) {
    console.error('Token exchange failed:', error.response?.data || error.message);
    res.status(500).json({
      error: 'Token exchange failed',
      details: error.response?.data || error.message
    });
  }
});

/**
 * Test API endpoint to verify OAuth is working
 */
router.get('/test/:userId', requireAuth, async (req, res) => {
  try {
    // Test API call to HubSpot
    const contactsResponse = await hubspotService.getContacts(req.accessToken, { limit: 5 });
    
    res.json({
      success: true,
      message: 'API connection successful',
      userId: req.userId,
      contactCount: contactsResponse.results?.length || 0,
      contacts: contactsResponse.results?.map(contact => ({
        id: contact.id,
        firstname: contact.properties?.firstname,
        lastname: contact.properties?.lastname,
        email: contact.properties?.email
      })) || []
    });
    
  } catch (error) {
    console.error('API test failed:', error.response?.data || error.message);
    res.status(500).json({
      error: 'API test failed',
      details: error.response?.data || error.message
    });
  }
});

/**
 * Get user information and token status
 */
router.get('/user/:userId', requireAuth, (req, res) => {
  try {
    const tokenData = oauthService.getTokenData(req.userId);
    
    res.json({
      success: true,
      userId: req.userId,
      tokenExpiry: new Date(tokenData.expiresAt).toISOString(),
      scopes: tokenData.scopes,
      isExpired: tokenData.expiresAt < Date.now()
    });
  } catch (error) {
    console.error('Error getting user info:', error.message);
    res.status(500).json({
      error: 'Failed to get user information',
      details: error.message
    });
  }
});

/**
 * Logout user (remove tokens)
 */
router.delete('/logout/:userId', (req, res) => {
  try {
    const { userId } = req.params;
    const removed = oauthService.removeTokens(userId);
    
    res.json({
      success: true,
      message: removed ? 'User logged out successfully' : 'User was not logged in'
    });
  } catch (error) {
    console.error('Error logging out user:', error.message);
    res.status(500).json({
      error: 'Failed to logout user',
      details: error.message
    });
  }
});

module.exports = router;