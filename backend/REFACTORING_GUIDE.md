# Server Refactoring Guide

This document explains the refactored structure of the Node.js backend server.

## 📁 New Directory Structure

```
backend/
├── server.js                 # Main entry point (refactored)
├── server-original.js        # Original monolithic server (backup)
├── package.json
├── .env.example
├── README.md
├── REFACTORING_GUIDE.md     # This file
└── src/
    ├── config/
    │   └── config.js         # Centralized configuration
    ├── services/
    │   ├── oauthService.js   # OAuth operations
    │   ├── memeService.js    # Meme generation logic
    │   └── hubspotService.js # HubSpot API calls
    ├── routes/
    │   ├── oauth.js          # Authentication routes
    │   ├── memes.js          # Meme generation routes
    │   └── hubspot.js        # HubSpot API routes
    ├── middleware/
    │   └── auth.js           # Authentication & validation middleware
    └── utils/
        └── helpers.js        # Utility functions
```

## 🔧 What Changed

### Before (Monolithic)
- Single 550+ line `server.js` file
- Mixed concerns (OAuth, memes, API calls, configuration)
- Hard to maintain and test
- No separation of business logic

### After (Modular)
- **Main server**: 220 lines (routing and startup)
- **Services**: Business logic separated by domain
- **Routes**: Clean endpoint definitions
- **Middleware**: Reusable authentication and validation
- **Configuration**: Centralized environment management
- **Utilities**: Common helper functions

## 📋 File Breakdown

### `server.js` (Main Entry Point)
- Application setup and middleware
- Route registration
- Error handling
- Server startup and shutdown
- Documentation homepage

### `src/config/config.js`
- Environment variable management
- Configuration constants
- API endpoints and URLs

### `src/services/`

#### `oauthService.js`
- OAuth URL generation
- Token exchange and refresh
- State parameter validation
- Token storage and retrieval

#### `memeService.js`
- ImgFlip API integration
- Image download and processing
- HubSpot File Manager uploads
- Meme validation
- Temporary file cleanup

#### `hubspotService.js`
- HubSpot API abstraction
- Contacts, companies, deals operations
- File management
- Custom objects support

### `src/routes/`

#### `oauth.js`
- `/auth/install` - Start OAuth flow
- `/auth/callback` - Handle callbacks
- `/auth/test/:userId` - Test connections
- `/auth/user/:userId` - User info
- `/auth/logout/:userId` - Logout

#### `memes.js`
- `/api/memes/templates` - Get templates
- `/api/memes/generate/:userId` - Generate memes
- `/api/memes/validate` - Validate parameters
- `/api/memes/cleanup` - File cleanup

#### `hubspot.js`
- `/api/hubspot/:userId/contacts` - Contacts
- `/api/hubspot/:userId/companies` - Companies
- `/api/hubspot/:userId/deals` - Deals
- `/api/hubspot/:userId/files` - Files
- `/api/hubspot/:userId/account` - Account info

### `src/middleware/auth.js`
- `requireAuth` - Authentication middleware
- `validateBody` - Request validation
- `validateQuery` - Query parameter validation
- `errorHandler` - Global error handling

### `src/utils/helpers.js`
- Error response formatting
- Environment validation
- Request logging
- String sanitization
- Retry mechanisms

## 🚀 Benefits of Refactoring

### 1. **Maintainability**
- Each file has a single responsibility
- Easy to locate and modify specific functionality
- Clear separation of concerns

### 2. **Testability**
- Services can be unit tested independently
- Mock dependencies easily
- Focused test files for each module

### 3. **Scalability**
- Easy to add new routes or services
- Modular architecture supports growth
- Consistent patterns across modules

### 4. **Code Reusability**
- Services can be used across different routes
- Middleware can be applied selectively
- Utilities are shared across the application

### 5. **Error Handling**
- Centralized error handling
- Consistent error responses
- Better debugging capabilities

### 6. **Development Experience**
- Cleaner code organization
- Better IDE navigation
- Easier code reviews

## 🔄 Backward Compatibility

The refactored server maintains full backward compatibility:

### Legacy Route Redirects
```javascript
// Old: /test-api/:userId
// New: /auth/test/:userId (redirects automatically)

// Old: /api/generate-meme/:userId  
// New: /api/memes/generate/:userId (redirects with POST)

// Old: /api/meme-templates
// New: /api/memes/templates (redirects)

// Old: /oauth-callback
// New: /auth/callback (forwards request)
```

### API Responses
- All existing endpoints return the same response format
- No breaking changes to existing integrations
- Same authentication mechanisms

## 🧪 Testing the Refactored Server

### 1. Start the Server
```bash
cd backend
npm install
npm run dev
```

### 2. Check Homepage
Visit `http://localhost:3000` to see the new documentation page with endpoint listings.

### 3. Test OAuth Flow
1. Visit `/auth/install`
2. Complete HubSpot authorization
3. Use returned user ID for API calls

### 4. Test Meme Generation
```bash
# Get templates
curl http://localhost:3000/api/memes/templates

# Generate meme
curl -X POST http://localhost:3000/api/memes/generate/YOUR_USER_ID \
  -H "Content-Type: application/json" \
  -d '{
    "template_id": "61579",
    "boxes": ["Refactored", "Successfully!"],
    "boxes_length": 2
  }'
```

## 🔧 Development Workflow

### Adding New Features

1. **New Service**: Add to `src/services/`
2. **New Routes**: Add to `src/routes/`
3. **New Middleware**: Add to `src/middleware/`
4. **Update Config**: Modify `src/config/config.js`
5. **Register Routes**: Import in `server.js`

### Example: Adding a new service

```javascript
// src/services/newService.js
class NewService {
  async newMethod() {
    // Implementation
  }
}
module.exports = new NewService();

// src/routes/newRoutes.js
const newService = require('../services/newService');
const router = express.Router();

router.get('/endpoint', async (req, res) => {
  const result = await newService.newMethod();
  res.json(result);
});

module.exports = router;

// server.js
const newRoutes = require('./src/routes/newRoutes');
app.use('/api/new', newRoutes);
```

## 🚨 Migration Notes

1. **Original File**: Backed up as `server-original.js`
2. **Dependencies**: No new dependencies added
3. **Environment**: Same `.env` variables required
4. **Deployment**: Same deployment process

The refactoring is purely structural - no functional changes were made to preserve compatibility while improving code organization.