const axios = require('axios');
const config = require('../config/config');

class HubSpotService {
  /**
   * Make authenticated API call to HubSpot
   */
  async makeApiCall(endpoint, accessToken, options = {}) {
    const url = `${config.hubspot.apiBaseUrl}${endpoint}`;
    
    const requestConfig = {
      method: options.method || 'GET',
      url: url,
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    };

    const response = await axios(requestConfig);
    return response.data;
  }

  /**
   * Get contacts from HubSpot
   */
  async getContacts(accessToken, params = {}) {
    return await this.makeApiCall('/crm/v3/objects/contacts', accessToken, {
      params: {
        limit: 10,
        ...params
      }
    });
  }

  /**
   * Get companies from HubSpot
   */
  async getCompanies(accessToken, params = {}) {
    return await this.makeApiCall('/crm/v3/objects/companies', accessToken, {
      params: {
        limit: 10,
        ...params
      }
    });
  }

  /**
   * Get deals from HubSpot
   */
  async getDeals(accessToken, params = {}) {
    return await this.makeApiCall('/crm/v3/objects/deals', accessToken, {
      params: {
        limit: 10,
        ...params
      }
    });
  }

  /**
   * Create a contact in HubSpot
   */
  async createContact(accessToken, contactData) {
    return await this.makeApiCall('/crm/v3/objects/contacts', accessToken, {
      method: 'POST',
      data: {
        properties: contactData
      }
    });
  }

  /**
   * Update a contact in HubSpot
   */
  async updateContact(accessToken, contactId, contactData) {
    return await this.makeApiCall(`/crm/v3/objects/contacts/${contactId}`, accessToken, {
      method: 'PATCH',
      data: {
        properties: contactData
      }
    });
  }

  /**
   * Upload file to HubSpot File Manager
   */
  async uploadFile(accessToken, fileStream, options = {}) {
    const FormData = require('form-data');
    const formData = new FormData();
    
    formData.append('file', fileStream);
    formData.append('folderPath', options.folderPath || '/');
    formData.append('options', JSON.stringify({
      access: options.access || 'PUBLIC_INDEXABLE',
      overwrite: options.overwrite || false,
    }));

    return await this.makeApiCall('/files/v3/files', accessToken, {
      method: 'POST',
      data: formData,
      headers: {
        ...formData.getHeaders(),
      }
    });
  }

  /**
   * Get files from HubSpot File Manager
   */
  async getFiles(accessToken, params = {}) {
    return await this.makeApiCall('/files/v3/files', accessToken, {
      params: {
        limit: 10,
        ...params
      }
    });
  }

  /**
   * Get account information
   */
  async getAccountInfo(accessToken) {
    return await this.makeApiCall('/account-info/v3/details', accessToken);
  }

  /**
   * Test API connection
   */
  async testConnection(accessToken) {
    try {
      const response = await this.getContacts(accessToken, { limit: 1 });
      return {
        success: true,
        message: 'API connection successful',
        data: response
      };
    } catch (error) {
      return {
        success: false,
        message: 'API connection failed',
        error: error.response?.data || error.message
      };
    }
  }

  /**
   * Create custom object (if configured)
   */
  async createCustomObject(accessToken, objectType, properties) {
    return await this.makeApiCall(`/crm/v3/objects/${objectType}`, accessToken, {
      method: 'POST',
      data: {
        properties: properties
      }
    });
  }

  /**
   * Get custom objects
   */
  async getCustomObjects(accessToken, objectType, params = {}) {
    return await this.makeApiCall(`/crm/v3/objects/${objectType}`, accessToken, {
      params: {
        limit: 10,
        ...params
      }
    });
  }
}

module.exports = new HubSpotService();