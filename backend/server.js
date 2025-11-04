const express = require('express');
const cors = require('cors');
const multer = require('multer');
const config = require('./src/config/config');
const { validateEnvironmentVariables, logRequest } = require('./src/utils/helpers');
const { errorHandler } = require('./src/middleware/auth');

// Import routes
const oauthRoutes = require('./src/routes/oauth');
const memeRoutes = require('./src/routes/memes');
const hubspotRoutes = require('./src/routes/hubspot');

// Validate environment variables
if (!validateEnvironmentVariables()) {
  process.exit(1);
}

const app = express();

// Configure multer for file uploads
const upload = multer({ dest: config.files.uploadsDir });

// Global middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(logRequest);

// Serve static files
app.use(express.static('public'));

// Routes
app.use('/auth', oauthRoutes);
// OAuth callback route (direct mapping for HubSpot redirect)
app.get('/oauth-callback', (req, res) => {
  // Forward to the callback handler in oauth routes
  req.url = '/callback';
  oauthRoutes(req, res);
});
app.use('/api/memes', memeRoutes);
app.use('/api/hubspot', hubspotRoutes);

// Legacy routes for backward compatibility
app.get('/test-api/:userId', (req, res) => {
  res.redirect(`/auth/test/${req.params.userId}`);
});

app.post('/api/generate-meme/:userId', (req, res) => {
  res.redirect(307, `/api/memes/generate/${req.params.userId}`);
});

app.get('/api/meme-templates', (req, res) => {
  res.redirect(`/api/memes/templates`);
});

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    env: config.server.nodeEnv,
    version: process.env.npm_package_version || '1.0.0'
  });
});

/**
 * Root endpoint with documentation
 */
app.get('/', (req, res) => {
  res.send(`
    <html>
      <head>
        <title>Meme Generator OAuth Backend</title>
        <style>
          body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
          code { background: #f4f4f4; padding: 2px 4px; border-radius: 3px; }
          .endpoint { background: #f8f8f8; padding: 10px; margin: 5px 0; border-radius: 5px; }
          .method { font-weight: bold; color: #2196F3; }
          .auth-required { color: #FF9800; font-size: 0.8em; }
        </style>
      </head>
      <body>
        <h1>🎭 HubSpot Meme Generator OAuth Backend</h1>
        <p>This is the OAuth backend for the HubSpot Meme Generator app.</p>
        
        <h2>🚀 Quick Start</h2>
        <ol>
          <li>Copy <code>.env.example</code> to <code>.env</code></li>
          <li>Add your HubSpot app's Client ID and Client Secret</li>
          <li>Add your ImgFlip username and password</li>
          <li>Update your HubSpot app settings to use <code>${config.hubspot.redirectUri}</code> as a redirect URL</li>
        </ol>
        
        <h2>🔗 Test Installation</h2>
        <p><a href="/auth/install" style="background: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Install/Authorize App</a></p>
        
        <h2>📋 API Endpoints</h2>
        
        <h3>Authentication</h3>
        <div class="endpoint">
          <span class="method">GET</span> <code>/auth/install</code> - Start OAuth flow
        </div>
        <div class="endpoint">
          <span class="method">GET</span> <code>/auth/callback</code> - Handle OAuth callback
        </div>
        <div class="endpoint">
          <span class="method">GET</span> <code>/auth/test/:userId</code> - Test API connection <span class="auth-required">🔐 Auth Required</span>
        </div>
        <div class="endpoint">
          <span class="method">GET</span> <code>/auth/user/:userId</code> - Get user info <span class="auth-required">🔐 Auth Required</span>
        </div>
        <div class="endpoint">
          <span class="method">DELETE</span> <code>/auth/logout/:userId</code> - Logout user
        </div>
        
        <h3>Meme Generation</h3>
        <div class="endpoint">
          <span class="method">GET</span> <code>/api/memes</code> - Get all available memes (with filtering & pagination)
        </div>
        <div class="endpoint">
          <span class="method">GET</span> <code>/api/memes?raw=true</code> - Get all memes (raw format, matches get-memes.js)
        </div>
        <div class="endpoint">
          <span class="method">GET</span> <code>/api/memes/templates</code> - Get popular meme templates
        </div>
        <div class="endpoint">
          <span class="method">GET</span> <code>/api/memes/templates/:templateId</code> - Get specific template
        </div>
        <div class="endpoint">
          <span class="method">GET</span> <code>/api/memes/search?q=term</code> - Search memes by name
        </div>
        <div class="endpoint">
          <span class="method">GET</span> <code>/api/memes/stats</code> - Get meme statistics
        </div>
        <div class="endpoint">
          <span class="method">POST</span> <code>/api/memes/generate/:userId</code> - Generate a meme <span class="auth-required">🔐 Auth Required</span>
        </div>
        <div class="endpoint">
          <span class="method">POST</span> <code>/api/memes/validate</code> - Validate meme parameters
        </div>
        <div class="endpoint">
          <span class="method">POST</span> <code>/api/memes/cleanup</code> - Clean up temporary files
        </div>
        
        <h3>HubSpot API</h3>
        <div class="endpoint">
          <span class="method">GET</span> <code>/api/hubspot/:userId/contacts</code> - Get contacts <span class="auth-required">🔐 Auth Required</span>
        </div>
        <div class="endpoint">
          <span class="method">POST</span> <code>/api/hubspot/:userId/contacts</code> - Create contact <span class="auth-required">🔐 Auth Required</span>
        </div>
        <div class="endpoint">
          <span class="method">GET</span> <code>/api/hubspot/:userId/companies</code> - Get companies <span class="auth-required">🔐 Auth Required</span>
        </div>
        <div class="endpoint">
          <span class="method">GET</span> <code>/api/hubspot/:userId/deals</code> - Get deals <span class="auth-required">🔐 Auth Required</span>
        </div>
        <div class="endpoint">
          <span class="method">GET</span> <code>/api/hubspot/:userId/files</code> - Get files <span class="auth-required">🔐 Auth Required</span>
        </div>
        <div class="endpoint">
          <span class="method">GET</span> <code>/api/hubspot/:userId/account</code> - Get account info <span class="auth-required">🔐 Auth Required</span>
        </div>
        <div class="endpoint">
          <span class="method">GET</span> <code>/api/hubspot/:userId/test</code> - Test connection <span class="auth-required">🔐 Auth Required</span>
        </div>
        
        <h3>System</h3>
        <div class="endpoint">
          <span class="method">GET</span> <code>/health</code> - Health check
        </div>
        
        <h2>📚 Documentation</h2>
        <p>For detailed usage examples and setup instructions, see the <code>README.md</code> file.</p>
        
        <h2>🛠️ Configuration Status</h2>
        <ul>
          <li>HubSpot Client ID: ${config.hubspot.clientId ? '✅ Configured' : '❌ Missing'}</li>
          <li>HubSpot Client Secret: ${config.hubspot.clientSecret ? '✅ Configured' : '❌ Missing'}</li>
          <li>ImgFlip Username: ${config.imgflip.username ? '✅ Configured' : '❌ Missing'}</li>
          <li>ImgFlip Password: ${config.imgflip.password ? '✅ Configured' : '❌ Missing'}</li>
        </ul>
        
        <footer style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #eee; color: #666;">
          <p>Environment: ${config.server.nodeEnv} | Port: ${config.server.port}</p>
        </footer>
      </body>
    </html>
  `);
});

// Error handling middleware (must be last)
app.use(errorHandler);

// Start server
const server = app.listen(config.server.port, () => {
  console.log(`🚀 Meme Generator OAuth Backend running on port ${config.server.port}`);
  console.log(`📱 Install URL: http://localhost:${config.server.port}/auth/install`);
  console.log(`🔄 Redirect URI configured: ${config.hubspot.redirectUri}`);
  console.log(`🌍 Environment: ${config.server.nodeEnv}`);
  
  // Startup health check
  console.log('\n🔍 Configuration Check:');
  console.log(`   HubSpot Client ID: ${config.hubspot.clientId ? '✅ Set' : '❌ Missing'}`);
  console.log(`   HubSpot Client Secret: ${config.hubspot.clientSecret ? '✅ Set' : '❌ Missing'}`);
  console.log(`   ImgFlip Username: ${config.imgflip.username ? '✅ Set' : '❌ Missing'}`);
  console.log(`   ImgFlip Password: ${config.imgflip.password ? '✅ Set' : '❌ Missing'}`);
  
  if (!config.hubspot.clientId || !config.hubspot.clientSecret || !config.imgflip.username || !config.imgflip.password) {
    console.warn('\n⚠️  WARNING: Some required environment variables are missing!');
    console.warn('⚠️  Copy .env.example to .env and add your credentials.');
  } else {
    console.log('\n✅ All configuration variables are set!');
  }
  
  console.log('\n🎭 Ready to generate memes!\n');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n🛑 SIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('✅ Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\n🛑 SIGINT received, shutting down gracefully...');
  server.close(() => {
    console.log('✅ Process terminated');
    process.exit(0);
  });
});

module.exports = app;