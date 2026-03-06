const axios = require('axios');
const config = require('../config/constants');
const { detectMediaType, sleep } = require('../utils/helpers');

class MetaService {
  constructor() {
    this.baseUrl = 'https://graph.facebook.com/v19.0';
  }

  /**
   * Get Meta account credentials for business
   */
  getAccount(business, platform) {
    const account = config.metaAccounts[business];
    
    if (!account) {
      throw new Error(`No Meta account configured for business: ${business}`);
    }

    if (platform === 'Instagram') {
      return {
        accountId: account.instagram.accountId,
        token: account.instagram.token,
      };
    } else if (platform === 'Facebook') {
      return {
        accountId: account.facebook.pageId,
        token: account.facebook.token,
      };
    }

    throw new Error(`Unknown platform: ${platform}`);
  }

  /**
   * Publish to Instagram
   */
  async publishToInstagram(business, caption, mediaUrls) {
    const { accountId, token } = this.getAccount(business, 'Instagram');

    if (mediaUrls.length === 1) {
      // Single media
      const mediaType = detectMediaType(mediaUrls[0]);
      
      if (mediaType === 'video') {
        return await this.publishInstagramVideo(accountId, token, mediaUrls[0], caption);
      } else {
        return await this.publishInstagramImage(accountId, token, mediaUrls[0], caption);
      }
    } else {
      // Carousel
      return await this.publishInstagramCarousel(accountId, token, mediaUrls, caption);
    }
  }

  /**
   * Publish single image to Instagram
   */
  async publishInstagramImage(accountId, token, imageUrl, caption) {
    try {
      // Step 1: Create container
      console.log('📸 Creating Instagram image container...');
      const captionString = typeof caption === 'string' ? caption : "";
      const containerResponse = await axios.post(
        `${this.baseUrl}/${accountId}/media`,
        null,
        {
          params: {
            image_url: imageUrl,
            caption: captionString,
            access_token: token,
          },
        }
      );

      const containerId = containerResponse.data.id;
      console.log('✅ Container created:', containerId);

      // Step 2: Publish
      console.log('📤 Publishing to Instagram...');
      
      const publishResponse = await axios.post(
        `${this.baseUrl}/${accountId}/media_publish`,
        null,
        {
          params: {
            creation_id: containerId,
            access_token: token,
          },
        }
      );

      const postId = publishResponse.data.id;
      const postUrl = `https://www.instagram.com/p/${postId}/`;

      console.log('✅ Published to Instagram:', postUrl);
      return postUrl;
    } catch (error) {
      console.error('Error publishing Instagram image:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Publish video to Instagram
   */
  async publishInstagramVideo(accountId, token, videoUrl, caption) {
    try {
      // Step 1: Create video container
      console.log('🎥 Creating Instagram video container...');
      
      const containerResponse = await axios.post(
        `${this.baseUrl}/${accountId}/media`,
        null,
        {
          params: {
            media_type: 'VIDEO',
            video_url: videoUrl,
            caption: caption,
            access_token: token,
          },
        }
      );

      const containerId = containerResponse.data.id;
      console.log('✅ Container created:', containerId);

      // Step 2: Wait for video processing
      console.log('⏳ Waiting for video processing...');
      
      let statusCode = 'IN_PROGRESS';
      let attempts = 0;
      const maxAttempts = 60; // 5 minutes max

      while (statusCode === 'IN_PROGRESS' && attempts < maxAttempts) {
        await sleep(5000); // Wait 5 seconds
        attempts++;

        const statusResponse = await axios.get(
          `${this.baseUrl}/${containerId}`,
          {
            params: {
              fields: 'status_code',
              access_token: token,
            },
          }
        );

        statusCode = statusResponse.data.status_code;
        console.log(`Video status: ${statusCode} (${attempts}/${maxAttempts})`);
      }

      if (statusCode !== 'FINISHED') {
        throw new Error(`Video processing failed with status: ${statusCode}`);
      }

      // Step 3: Publish
      console.log('📤 Publishing video to Instagram...');
      
      const publishResponse = await axios.post(
        `${this.baseUrl}/${accountId}/media_publish`,
        null,
        {
          params: {
            creation_id: containerId,
            access_token: token,
          },
        }
      );

      const postId = publishResponse.data.id;
      const postUrl = `https://www.instagram.com/p/${postId}/`;

      console.log('✅ Published video to Instagram:', postUrl);
      return postUrl;
    } catch (error) {
      console.error('Error publishing Instagram video:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Publish carousel to Instagram
   */
  async publishInstagramCarousel(accountId, token, mediaUrls, caption) {
    try {
      console.log(`📸 Creating Instagram carousel with ${mediaUrls.length} items...`);

      // Step 1: Create child containers
      const childrenIds = [];

      for (const mediaUrl of mediaUrls) {
        const mediaType = detectMediaType(mediaUrl);
        
        const params = {
          is_carousel_item: true,
          access_token: token,
        };

        if (mediaType === 'video') {
          params.media_type = 'VIDEO';
          params.video_url = mediaUrl;
        } else {
          params.image_url = mediaUrl;
        }

        const itemResponse = await axios.post(
          `${this.baseUrl}/${accountId}/media`,
          null,
          { params }
        );

        childrenIds.push(itemResponse.data.id);
        console.log(`✅ Created carousel item: ${itemResponse.data.id}`);
      }

      // Wait a bit for all items to process
      await sleep(5000);

      // Step 2: Create carousel container
      console.log('📦 Creating carousel container...');
      
      const carouselResponse = await axios.post(
        `${this.baseUrl}/${accountId}/media`,
        null,
        {
          params: {
            media_type: 'CAROUSEL',
            children: childrenIds.join(','),
            caption: caption,
            access_token: token,
          },
        }
      );

      const carouselId = carouselResponse.data.id;
      console.log('✅ Carousel container created:', carouselId);

      // Step 3: Publish carousel
      console.log('📤 Publishing carousel...');
      
      const publishResponse = await axios.post(
        `${this.baseUrl}/${accountId}/media_publish`,
        null,
        {
          params: {
            creation_id: carouselId,
            access_token: token,
          },
        }
      );

      const postId = publishResponse.data.id;
      const postUrl = `https://www.instagram.com/p/${postId}/`;

      console.log('✅ Published carousel to Instagram:', postUrl);
      return postUrl;
    } catch (error) {
      console.error('Error publishing Instagram carousel:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Publish to Facebook
   */
  async publishToFacebook(business, caption, mediaUrls) {
    const { accountId, token } = this.getAccount(business, 'Facebook');

    if (mediaUrls.length === 1) {
      const mediaType = detectMediaType(mediaUrls[0]);
      
      if (mediaType === 'video') {
        return await this.publishFacebookVideo(accountId, token, mediaUrls[0], caption);
      } else {
        return await this.publishFacebookPhoto(accountId, token, mediaUrls[0], caption);
      }
    } else {
      // Multiple photos
      return await this.publishFacebookAlbum(accountId, token, mediaUrls, caption);
    }
  }

  /**
   * Publish photo to Facebook
   */
  async publishFacebookPhoto(pageId, token, photoUrl, message) {
    try {
         const captionString = typeof message === 'string' ? message : String(message);
        
      const response = await axios.post(
        `${this.baseUrl}/${pageId}/photos`,
        null,
        {
          params: {
            url: photoUrl,
            message: captionString,
            access_token: token,
          },
        }
      );

      const postId = response.data.post_id;
      const postUrl = `https://www.facebook.com/${postId}`;
      console.log('✅ Published to Facebook:', postUrl);
      return postUrl;
    } catch (error) {
      console.error('Error publishing Facebook photo:', error.response?.data || error.message,message);
      throw error;
    }
  }

  /**
   * Publish video to Facebook
   */
  async publishFacebookVideo(pageId, token, videoUrl, description) {
    try {
      console.log('🎥 Publishing video to Facebook...');
      
      const response = await axios.post(
        `${this.baseUrl}/${pageId}/videos`,
        null,
        {
          params: {
            file_url: videoUrl,
            description: description,
            access_token: token,
          },
        }
      );

      const videoId = response.data.id;
      const postUrl = `https://www.facebook.com/${videoId}`;

      console.log('✅ Published video to Facebook:', postUrl);
      return postUrl;
    } catch (error) {
      console.error('Error publishing Facebook video:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Publish photo album to Facebook
   */
  async publishFacebookAlbum(pageId, token, photoUrls, message) {
    try {
      console.log(`📸 Creating Facebook album with ${photoUrls.length} photos...`);

      // Step 1: Upload photos without publishing
      const photoIds = [];

      for (const photoUrl of photoUrls) {
        const mediaType = detectMediaType(photoUrl);
        
        // Skip videos (Facebook doesn't support mixed albums)
        if (mediaType === 'video') {
          console.log('⚠️ Skipping video in photo album');
          continue;
        }

        const response = await axios.post(
          `${this.baseUrl}/${pageId}/photos`,
          null,
          {
            params: {
              url: photoUrl,
              published: false,
              access_token: token,
            },
          }
        );

        photoIds.push(response.data.id);
        console.log(`✅ Uploaded photo: ${response.data.id}`);
      }

      if (photoIds.length === 0) {
        throw new Error('No photos to publish in album');
      }

      // Step 2: Create feed post with attached media
      const attachedMedia = photoIds.map((id) => ({ media_fbid: id }));

      const postResponse = await axios.post(
        `${this.baseUrl}/${pageId}/feed`,
        null,
        {
          params: {
            message: message,
            attached_media: JSON.stringify(attachedMedia),
            access_token: token,
          },
        }
      );

      const postId = postResponse.data.id;
      const postUrl = `https://www.facebook.com/${postId}`;

      console.log('✅ Published album to Facebook:', postUrl);
      return postUrl;
    } catch (error) {
      console.error('Error publishing Facebook album:', error.response?.data || error.message);
      throw error;
    }
  }
}

module.exports = new MetaService();
