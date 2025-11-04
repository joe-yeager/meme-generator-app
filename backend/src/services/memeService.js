const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const crypto = require('crypto');
const config = require('../config/config');

class MemeService {
  /**
   * Create a meme using ImgFlip API
   */
  async createMeme(formState) {
    const numBoxes = Number.parseInt(formState.boxes_length);
    const boxes = {};
    
    for (let i = 0; i < numBoxes; ++i) {
      boxes[`boxes[${i}][text]`] = formState.boxes[i] || '';
    }

    const { data } = await axios.post(config.imgflip.captionImageUrl, null, {
      params: {
        username: config.imgflip.username,
        password: config.imgflip.password,
        template_id: formState.template_id,
        ...boxes,
      },
    });
    
    return data;
  }

  /**
   * Download image from URL to local file
   */
  async downloadImage(memeData) {
    const { data: imageBlob } = await axios({
      url: memeData.data.url,
      method: 'GET',
      responseType: 'arraybuffer',
    });

    const buffer = Buffer.from(imageBlob);
    const id = crypto.randomBytes(16).toString('hex');
    const filePath = `${config.files.tempDir}/${id}.jpg`;
    
    // Ensure uploads directory exists
    if (!fs.existsSync(config.files.uploadsDir)) {
      fs.mkdirSync(config.files.uploadsDir, { recursive: true });
    }
    
    fs.writeFileSync(filePath, buffer);
    return filePath;
  }

  /**
   * Upload image to HubSpot File Manager
   */
  async uploadToHubSpotFileManager(filePath, accessToken) {
    const formData = new FormData();
    formData.append('file', fs.createReadStream(filePath));
    formData.append('folderPath', 'memes');
    formData.append('options', JSON.stringify({
      access: 'PUBLIC_INDEXABLE',
      overwrite: false,
    }));

    const response = await axios.post(
      `${config.hubspot.apiBaseUrl}/files/v3/files`,
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          'Authorization': `Bearer ${accessToken}`,
        },
      }
    );

    return response.data.url;
  }

  /**
   * Create a custom meme object in HubSpot (if custom objects are configured)
   */
  async createCustomMemeObject(formState, memeUrl, accessToken) {
    // This would require a custom object to be set up in HubSpot
    // For now, we'll skip this step and just log the meme data
    console.log('Meme created:', { 
      name: formState.name, 
      url: memeUrl, 
      dankness: formState.dankness 
    });
    return { success: true };
  }

  /**
   * Get popular meme templates from ImgFlip
   */
  async getMemeTemplates(limit = 20) {
    const response = await axios.get(config.imgflip.getMemesUrl);
    
    if (!response.data.success) {
      throw new Error(response.data.error_message || 'Failed to fetch meme templates');
    }

    // Return limited number of popular memes
    const templates = response.data.data.memes.slice(0, limit).map(meme => ({
      id: meme.id,
      name: meme.name,
      url: meme.url,
      width: meme.width,
      height: meme.height,
      box_count: meme.box_count
    }));
    
    return templates;
  }

  /**
   * Get all available memes from ImgFlip (full list)
   * This matches the functionality of the original get-memes.js function
   */
  async getAllMemes() {
    const response = await axios.get(config.imgflip.getMemesUrl);
    
    if (!response.data.success) {
      throw new Error(response.data.error_message || 'Failed to fetch memes');
    }

    // Return the full memes array as received from ImgFlip
    return response.data.data.memes;
  }

  /**
   * Get memes with filtering and pagination options
   */
  async getMemes(options = {}) {
    const {
      limit,
      offset = 0,
      search,
      minBoxCount,
      maxBoxCount
    } = options;

    let memes = await this.getAllMemes();

    // Apply filters
    if (search) {
      const searchLower = search.toLowerCase();
      memes = memes.filter(meme => 
        meme.name.toLowerCase().includes(searchLower)
      );
    }

    if (minBoxCount !== undefined) {
      memes = memes.filter(meme => meme.box_count >= minBoxCount);
    }

    if (maxBoxCount !== undefined) {
      memes = memes.filter(meme => meme.box_count <= maxBoxCount);
    }

    // Apply pagination
    const totalCount = memes.length;
    
    if (offset > 0) {
      memes = memes.slice(offset);
    }

    if (limit && limit > 0) {
      memes = memes.slice(0, limit);
    }

    return {
      memes: memes,
      totalCount: totalCount,
      returnedCount: memes.length,
      offset: offset,
      limit: limit
    };
  }

  /**
   * Generate a complete meme (create, download, upload, store)
   */
  async generateMeme(formState, accessToken) {
    // Step 1: Create meme using ImgFlip
    console.log('Creating meme with ImgFlip...');
    const memeData = await this.createMeme(formState);

    if (!memeData.success) {
      throw new Error(memeData.data || 'Meme generation failed');
    }

    // Step 2: Download the generated image
    console.log('Downloading generated meme image...');
    const filePath = await this.downloadImage(memeData);

    try {
      // Step 3: Upload to HubSpot File Manager
      console.log('Uploading to HubSpot File Manager...');
      const memeUrl = await this.uploadToHubSpotFileManager(filePath, accessToken);

      // Step 4: Create custom meme object (optional)
      await this.createCustomMemeObject(formState, memeUrl, accessToken);

      return {
        success: true,
        memeUrl: memeUrl,
        message: 'Meme generated successfully!'
      };

    } finally {
      // Step 5: Clean up temporary file
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
  }

  /**
   * Validate meme generation request
   */
  validateMemeRequest(formState) {
    const errors = [];

    if (!formState.template_id) {
      errors.push('Missing required field: template_id');
    }

    if (!formState.boxes || !formState.boxes_length) {
      errors.push('Missing required fields: boxes and boxes_length');
    }

    if (formState.boxes && formState.boxes_length) {
      const expectedBoxes = parseInt(formState.boxes_length);
      if (formState.boxes.length < expectedBoxes) {
        errors.push(`Expected ${expectedBoxes} text boxes, got ${formState.boxes.length}`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors: errors
    };
  }

  /**
   * Clean up old temporary files
   */
  cleanupTempFiles(maxAge = 3600000) { // 1 hour default
    if (!fs.existsSync(config.files.tempDir)) {
      return;
    }

    const files = fs.readdirSync(config.files.tempDir);
    const now = Date.now();

    files.forEach(file => {
      const filePath = `${config.files.tempDir}/${file}`;
      const stats = fs.statSync(filePath);
      
      if (now - stats.mtime.getTime() > maxAge) {
        try {
          fs.unlinkSync(filePath);
          console.log(`Cleaned up old temp file: ${file}`);
        } catch (error) {
          console.warn(`Failed to clean up temp file ${file}:`, error.message);
        }
      }
    });
  }
}

module.exports = new MemeService();