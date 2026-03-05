const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const config = require('../config/constants');

class DiscordService {
  constructor() {
    this.client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
      ],
    });
  }

  /**
   * Initialize Discord client
   */
  async initialize() {
    await this.client.login(config.discord.token);
    console.log('✅ Discord bot logged in as:', this.client.user.tag);
  }

  /**
   * Get client instance
   */
  getClient() {
    return this.client;
  }

  /**
   * Send a simple text message
   */
  async sendMessage(channelId, content) {
    try {
      const channel = await this.client.channels.fetch(channelId);
      await channel.send(content);
    } catch (error) {
      console.error('Error sending message:', error.message);
    }
  }

  /**
   * Send an embed message
   */
  async sendEmbed(channelId, { title, description, fields, color }) {
    try {
      const channel = await this.client.channels.fetch(channelId);
      
      const embed = new EmbedBuilder()
        .setTitle(title)
        .setDescription(description)
        .setColor(color || 0x5865F2)
        .setTimestamp();

      if (fields) {
        fields.forEach((field) => {
          embed.addFields({
            name: field.name,
            value: field.value,
            inline: field.inline || false,
          });
        });
      }

      await channel.send({ embeds: [embed] });
    } catch (error) {
      console.error('Error sending embed:', error.message);
    }
  }

  /**
   * Add reaction to a message
   */
  async addReaction(channelId, messageId, emoji) {
    try {
      const channel = await this.client.channels.fetch(channelId);
      const message = await channel.messages.fetch(messageId);
      await message.react(emoji);
    } catch (error) {
      console.error('Error adding reaction:', error.message);
    }
  }

  /**
   * Upload file to Discord and get CDN URL
   */
  async uploadToDiscordCDN(filePath) {
    try {
      const channel = await this.client.channels.fetch(
        config.discord.channels.mediaStorage
      );
      
      const message = await channel.send({
        files: [filePath],
      });

      const attachment = message.attachments.first();
      
      if (!attachment) {
        throw new Error('No attachment in message');
      }

      console.log('📎 Uploaded to Discord CDN:', attachment.url);
      return attachment.url;
    } catch (error) {
      console.error('Error uploading to Discord CDN:', error.message);
      throw error;
    }
  }

  /**
   * Download file from URL and upload to Discord CDN
   */
  async downloadAndUploadToCDN(url, filename) {
    const tempDir = path.join(__dirname, '../../temp');
    
    // Create temp directory if it doesn't exist
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const tempFilePath = path.join(tempDir, filename);

    try {
      // Download file
      const response = await axios({
        method: 'GET',
        url: url,
        responseType: 'stream',
      });

      const writer = fs.createWriteStream(tempFilePath);
      response.data.pipe(writer);

      await new Promise((resolve, reject) => {
        writer.on('finish', resolve);
        writer.on('error', reject);
      });

      console.log('📥 Downloaded:', filename);

      // Upload to Discord
      const discordUrl = await this.uploadToDiscordCDN(tempFilePath);

      // Clean up temp file
      fs.unlinkSync(tempFilePath);

      return discordUrl;
    } catch (error) {
      // Clean up on error
      if (fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath);
      }
      throw error;
    }
  }
}

module.exports = new DiscordService();
