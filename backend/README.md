# Meme Generator OAuth Backend

This Node.js backend handles OAuth authentication for the HubSpot Meme Generator app.

## Features

- ✅ HubSpot OAuth 2.0 Authorization Code flow
- ✅ Automatic token refresh
- ✅ Secure state parameter validation
- ✅ In-memory token storage (development)
- ✅ **Meme generation using ImgFlip API**
- ✅ **HubSpot File Manager integration**
- ✅ RESTful API endpoints
- ✅ Error handling and logging

## Prerequisites

- Node.js 18+ 
- A HubSpot app with OAuth enabled
- HubSpot Developer Account
- **ImgFlip account** (free at https://imgflip.com/signup)

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and add your credentials:
   ```env
   # HubSpot App
   CLIENT_ID=your_hubspot_client_id_here
   CLIENT_SECRET=your_hubspot_client_secret_here
   REDIRECT_URI=http://localhost:3000/oauth-callback
   
   # ImgFlip API (get free account at https://imgflip.com/signup)
   IMG_FLIP_USERNAME=your_imgflip_username
   IMG_FLIP_PASSWORD=your_imgflip_password
   
   PORT=3000
   ```

3. **Update HubSpot App Settings:**
   - Go to your HubSpot app settings
   - Add `http://localhost:3000/oauth-callback` to your redirect URLs
   - Ensure your app has the required scopes: `oauth`, `crm.objects.contacts.read`, `crm.objects.contacts.write`, `files`

## Running the Server

**Development mode (with auto-reload):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

The server will start on `http://localhost:3000`

## OAuth Flow

### 1. Installation
Visit `http://localhost:3000/auth/install` to start the OAuth flow.

### 2. Authorization
Users will be redirected to HubSpot to authorize your app.

### 3. Callback
After authorization, users are redirected back to `/oauth-callback` with an authorization code.

### 4. Token Exchange
The server automatically exchanges the authorization code for access and refresh tokens.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Welcome page with setup instructions |
| `GET` | `/auth/install` | Initiate OAuth flow |
| `GET` | `/oauth-callback` | Handle OAuth callback |
| `GET` | `/test-api/:userId` | Test API connection |
| `GET` | `/api/memes` | **Get all available memes (with filtering & pagination)** |
| `GET` | `/api/memes?raw=true` | **Get all memes (raw format, matches get-memes.js)** |
| `GET` | `/api/memes/templates` | **Get popular meme templates** |
| `GET` | `/api/memes/search?q=term` | **Search memes by name** |
| `GET` | `/api/memes/stats` | **Get meme statistics** |
| `POST` | `/api/memes/generate/:userId` | **Generate a meme** |
| `GET` | `/api/hubspot/:userId/contacts` | Get HubSpot contacts |
| `GET` | `/health` | Health check |

## Usage Examples

### Test API Connection
After installation, test the connection:
```bash
curl http://localhost:3000/test-api/YOUR_USER_ID
```

### Get All Available Memes (Enhanced)
```bash
# Get all memes with pagination
curl "http://localhost:3000/api/memes?limit=10&offset=0"

# Get memes in raw format (matches get-memes.js)
curl "http://localhost:3000/api/memes?raw=true"

# Filter by box count
curl "http://localhost:3000/api/memes?minBoxCount=2&maxBoxCount=3"

# Search memes
curl "http://localhost:3000/api/memes/search?q=drake"
```

### Get Meme Templates (Popular)
```bash
curl http://localhost:3000/api/memes/templates
```

### Get Meme Statistics
```bash
curl http://localhost:3000/api/memes/stats
```

### Generate a Meme
```bash
curl -X POST http://localhost:3000/api/generate-meme/YOUR_USER_ID \
  -H "Content-Type: application/json" \
  -d '{
    "template_id": "61579",
    "boxes": ["One does not simply", "Generate memes via API"],
    "boxes_length": 2,
    "name": "My First Meme",
    "dankness": 5
  }'
```

### Get Contacts
```bash
curl http://localhost:3000/api/hubspot/YOUR_USER_ID/contacts?limit=10
```

## Security Features

- **State Parameter**: Prevents CSRF attacks during OAuth flow
- **Token Expiration**: Automatic token refresh before expiration
- **Secure Storage**: Tokens stored securely (use database in production)

## Production Considerations

### 1. Database Storage
Replace in-memory storage with a secure database:

```javascript
// Example with MongoDB/Mongoose
const tokenSchema = new mongoose.Schema({
  userId: String,
  accessToken: String,
  refreshToken: String,
  expiresAt: Date,
  scopes: String
});
```

### 2. HTTPS
Use HTTPS in production:
- Update `REDIRECT_URI` to use `https://`
- Configure SSL certificates
- Use reverse proxy (nginx, Apache)

### 3. Environment Variables
- Use secure secret management (AWS Secrets Manager, etc.)
- Never commit `.env` files
- Use different credentials per environment

### 4. Logging
Add structured logging:
```javascript
const winston = require('winston');
// Configure proper logging
```

### 5. Rate Limiting
Add rate limiting to prevent abuse:
```javascript
const rateLimit = require('express-rate-limit');
// Configure rate limits
```

## Error Handling

The server handles common OAuth errors:
- Invalid state parameters
- Missing authorization codes
- Token refresh failures
- API request failures

Check server logs for detailed error information.

## Integration with HubSpot App

Your HubSpot app components can make requests to this backend:

```javascript
// In your card or settings component
const response = await hubspot.fetch(`/api/hubspot/${userId}/contacts`);
```

Make sure to add your backend URL to the `permittedUrls.fetch` array in your app's configuration.

## Troubleshooting

### Common Issues

1. **"Invalid state parameter"**
   - State tokens expire after 10 minutes
   - Don't reuse authorization URLs

2. **"Token refresh failed"**
   - Check CLIENT_SECRET is correct
   - Verify app is still authorized in HubSpot

3. **"API test failed"**
   - Check app has required scopes
   - Verify user has permissions

### Debug Mode

Set `NODE_ENV=development` for detailed logging.

## Support

- [HubSpot Developer Documentation](https://developers.hubspot.com/)
- [OAuth Troubleshooting Guide](https://developers.hubspot.com/docs/apps/developer-platform/build-apps/authentication/oauth/working-with-oauth)