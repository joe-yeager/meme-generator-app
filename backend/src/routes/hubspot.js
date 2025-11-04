const express = require('express');
const hubspotService = require('../services/hubspotService');
const { requireAuth, validateBody } = require('../middleware/auth');

const router = express.Router();

/**
 * Get contacts from HubSpot
 * GET /api/hubspot/:userId/contacts
 */
router.get('/:userId/contacts', requireAuth, async (req, res) => {
  try {
    const response = await hubspotService.getContacts(req.accessToken, req.query);
    res.json(response);
  } catch (error) {
    console.error('HubSpot API error:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: 'HubSpot API error',
      details: error.response?.data || error.message
    });
  }
});

/**
 * Get companies from HubSpot
 * GET /api/hubspot/:userId/companies
 */
router.get('/:userId/companies', requireAuth, async (req, res) => {
  try {
    const response = await hubspotService.getCompanies(req.accessToken, req.query);
    res.json(response);
  } catch (error) {
    console.error('HubSpot API error:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: 'HubSpot API error',
      details: error.response?.data || error.message
    });
  }
});

/**
 * Get deals from HubSpot
 * GET /api/hubspot/:userId/deals
 */
router.get('/:userId/deals', requireAuth, async (req, res) => {
  try {
    const response = await hubspotService.getDeals(req.accessToken, req.query);
    res.json(response);
  } catch (error) {
    console.error('HubSpot API error:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: 'HubSpot API error',
      details: error.response?.data || error.message
    });
  }
});

/**
 * Create a contact in HubSpot
 * POST /api/hubspot/:userId/contacts
 */
router.post('/:userId/contacts', 
  requireAuth, 
  validateBody(['email']), 
  async (req, res) => {
    try {
      const response = await hubspotService.createContact(req.accessToken, req.body);
      res.status(201).json(response);
    } catch (error) {
      console.error('HubSpot API error:', error.response?.data || error.message);
      res.status(error.response?.status || 500).json({
        error: 'HubSpot API error',
        details: error.response?.data || error.message
      });
    }
  }
);

/**
 * Update a contact in HubSpot
 * PATCH /api/hubspot/:userId/contacts/:contactId
 */
router.patch('/:userId/contacts/:contactId', requireAuth, async (req, res) => {
  try {
    const { contactId } = req.params;
    const response = await hubspotService.updateContact(req.accessToken, contactId, req.body);
    res.json(response);
  } catch (error) {
    console.error('HubSpot API error:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: 'HubSpot API error',
      details: error.response?.data || error.message
    });
  }
});

/**
 * Get files from HubSpot File Manager
 * GET /api/hubspot/:userId/files
 */
router.get('/:userId/files', requireAuth, async (req, res) => {
  try {
    const response = await hubspotService.getFiles(req.accessToken, req.query);
    res.json(response);
  } catch (error) {
    console.error('HubSpot API error:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: 'HubSpot API error',
      details: error.response?.data || error.message
    });
  }
});

/**
 * Get account information
 * GET /api/hubspot/:userId/account
 */
router.get('/:userId/account', requireAuth, async (req, res) => {
  try {
    const response = await hubspotService.getAccountInfo(req.accessToken);
    res.json(response);
  } catch (error) {
    console.error('HubSpot API error:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: 'HubSpot API error',
      details: error.response?.data || error.message
    });
  }
});

/**
 * Create custom object (if configured)
 * POST /api/hubspot/:userId/objects/:objectType
 */
router.post('/:userId/objects/:objectType', requireAuth, async (req, res) => {
  try {
    const { objectType } = req.params;
    const response = await hubspotService.createCustomObject(req.accessToken, objectType, req.body);
    res.status(201).json(response);
  } catch (error) {
    console.error('HubSpot API error:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: 'HubSpot API error',
      details: error.response?.data || error.message
    });
  }
});

/**
 * Get custom objects
 * GET /api/hubspot/:userId/objects/:objectType
 */
router.get('/:userId/objects/:objectType', requireAuth, async (req, res) => {
  try {
    const { objectType } = req.params;
    const response = await hubspotService.getCustomObjects(req.accessToken, objectType, req.query);
    res.json(response);
  } catch (error) {
    console.error('HubSpot API error:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: 'HubSpot API error',
      details: error.response?.data || error.message
    });
  }
});

/**
 * Test HubSpot API connection
 * GET /api/hubspot/:userId/test
 */
router.get('/:userId/test', requireAuth, async (req, res) => {
  try {
    const result = await hubspotService.testConnection(req.accessToken);
    res.json(result);
  } catch (error) {
    console.error('HubSpot connection test failed:', error.message);
    res.status(500).json({
      success: false,
      error: 'Connection test failed',
      details: error.message
    });
  }
});

module.exports = router;