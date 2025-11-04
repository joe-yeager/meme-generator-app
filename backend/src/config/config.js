require('dotenv').config();

module.exports = {
  // Server Configuration
  server: {
    port: process.env.PORT || 3000,
    nodeEnv: process.env.NODE_ENV || 'development'
  },

  // HubSpot OAuth Configuration
  hubspot: {
    clientId: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    redirectUri: process.env.REDIRECT_URI || 'http://localhost:3000/oauth-callback',
    scopes: 'oauth crm.objects.contacts.read crm.objects.contacts.write files',
    authUrl: 'https://app.hubspot.com/oauth/authorize',
    tokenUrl: 'https://api.hubapi.com/oauth/v1/token',
    apiBaseUrl: 'https://api.hubapi.com'
  },

  // ImgFlip Configuration
  imgflip: {
    username: process.env.IMG_FLIP_USERNAME,
    password: process.env.IMG_FLIP_PASSWORD,
    apiUrl: 'https://api.imgflip.com',
    captionImageUrl: 'https://api.imgflip.com/caption_image',
    getMemesUrl: 'https://api.imgflip.com/get_memes'
  },

  // File Configuration
  files: {
    uploadsDir: 'uploads',
    tempDir: 'uploads'
  },

  // Token Configuration
  tokens: {
    // Buffer time before token expiration (5 minutes)
    refreshBuffer: 5 * 60 * 1000,
    // State token expiration (10 minutes)
    stateExpiration: 10 * 60 * 1000
  }
};