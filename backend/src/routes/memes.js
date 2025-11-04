const express = require('express');
const memeService = require('../services/memeService');
const { requireAuth, validateBody } = require('../middleware/auth');

const router = express.Router();

/**
 * Generate Meme Endpoint
 * POST /api/memes/generate/:userId
 */
router.post('/generate/:userId', 
  requireAuth, 
  validateBody(['template_id', 'boxes', 'boxes_length']), 
  async (req, res) => {
    const formState = req.body;

    // Validate meme request
    const validation = memeService.validateMemeRequest(formState);
    if (!validation.isValid) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.errors
      });
    }

    try {
      const result = await memeService.generateMeme(formState, req.accessToken);
      res.json(result);
    } catch (error) {
      console.error('Meme generation error:', error.response?.data || error.message);
      
      res.status(500).json({
        error: 'Meme generation failed',
        details: error.response?.data || error.message
      });
    }
  }
);

/**
 * Get all available memes (full list) - matches get-memes.js functionality
 * GET /api/memes
 */
router.get('/', async (req, res) => {
  try {
    const {
      limit,
      offset,
      search,
      minBoxCount,
      maxBoxCount,
      raw
    } = req.query;

    // If raw=true, return the exact format from the original get-memes.js
    if (raw === 'true') {
      const memes = await memeService.getAllMemes();
      return res.json({
        type: 'SUCCESS',
        body: memes
      });
    }

    // Enhanced version with filtering and pagination
    const options = {
      limit: limit ? parseInt(limit) : undefined,
      offset: offset ? parseInt(offset) : 0,
      search,
      minBoxCount: minBoxCount ? parseInt(minBoxCount) : undefined,
      maxBoxCount: maxBoxCount ? parseInt(maxBoxCount) : undefined
    };

    const result = await memeService.getMemes(options);
    
    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    console.error('Error fetching memes:', error.message);
    res.status(500).json({
      type: 'ERROR',
      body: error.message,
      error: 'Failed to fetch memes',
      details: error.message
    });
  }
});

/**
 * Get popular meme templates from ImgFlip
 * GET /api/memes/templates
 */
router.get('/templates', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const templates = await memeService.getMemeTemplates(limit);
    
    res.json({
      success: true,
      count: templates.length,
      templates: templates
    });
  } catch (error) {
    console.error('Error fetching meme templates:', error.message);
    res.status(500).json({
      error: 'Failed to fetch meme templates',
      details: error.message
    });
  }
});

/**
 * Get specific meme template by ID
 * GET /api/memes/templates/:templateId
 */
router.get('/templates/:templateId', async (req, res) => {
  try {
    const templates = await memeService.getMemeTemplates(100); // Get more to find specific one
    const template = templates.find(t => t.id === req.params.templateId);
    
    if (!template) {
      return res.status(404).json({
        error: 'Template not found',
        templateId: req.params.templateId
      });
    }
    
    res.json({
      success: true,
      template: template
    });
  } catch (error) {
    console.error('Error fetching meme template:', error.message);
    res.status(500).json({
      error: 'Failed to fetch meme template',
      details: error.message
    });
  }
});

/**
 * Search memes by name
 * GET /api/memes/search?q=searchterm
 */
router.get('/search', async (req, res) => {
  try {
    const { q: search, limit, offset } = req.query;
    
    if (!search) {
      return res.status(400).json({
        error: 'Search query is required',
        message: 'Use ?q=searchterm parameter'
      });
    }

    const options = {
      search,
      limit: limit ? parseInt(limit) : 50,
      offset: offset ? parseInt(offset) : 0
    };

    const result = await memeService.getMemes(options);
    
    res.json({
      success: true,
      searchTerm: search,
      ...result
    });
  } catch (error) {
    console.error('Error searching memes:', error.message);
    res.status(500).json({
      error: 'Failed to search memes',
      details: error.message
    });
  }
});

/**
 * Get meme statistics
 * GET /api/memes/stats
 */
router.get('/stats', async (req, res) => {
  try {
    const allMemes = await memeService.getAllMemes();
    
    const boxCountDistribution = {};
    let totalBoxCount = 0;
    
    allMemes.forEach(meme => {
      const boxCount = meme.box_count;
      boxCountDistribution[boxCount] = (boxCountDistribution[boxCount] || 0) + 1;
      totalBoxCount += boxCount;
    });

    res.json({
      success: true,
      stats: {
        totalMemes: allMemes.length,
        averageBoxCount: Math.round((totalBoxCount / allMemes.length) * 100) / 100,
        boxCountDistribution,
        mostCommonBoxCount: Object.keys(boxCountDistribution).reduce((a, b) => 
          boxCountDistribution[a] > boxCountDistribution[b] ? a : b
        )
      }
    });
  } catch (error) {
    console.error('Error fetching meme stats:', error.message);
    res.status(500).json({
      error: 'Failed to fetch meme statistics',
      details: error.message
    });
  }
});

/**
 * Clean up temporary files
 * POST /api/memes/cleanup
 */
router.post('/cleanup', (req, res) => {
  try {
    const maxAge = parseInt(req.body.maxAge) || 3600000; // 1 hour default
    memeService.cleanupTempFiles(maxAge);
    
    res.json({
      success: true,
      message: 'Cleanup completed'
    });
  } catch (error) {
    console.error('Error during cleanup:', error.message);
    res.status(500).json({
      error: 'Cleanup failed',
      details: error.message
    });
  }
});

/**
 * Validate meme parameters
 * POST /api/memes/validate
 */
router.post('/validate', (req, res) => {
  try {
    const validation = memeService.validateMemeRequest(req.body);
    res.json({
      valid: validation.isValid,
      errors: validation.errors
    });
  } catch (error) {
    console.error('Error validating meme request:', error.message);
    res.status(500).json({
      error: 'Validation failed',
      details: error.message
    });
  }
});

module.exports = router;