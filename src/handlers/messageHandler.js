const { extractJiraKey } = require('../utils/helpers');
const jiraService = require('../services/jira');
const discordService = require('../services/discord');
const schedulerService = require('../services/scheduler');
const config = require('../config/constants');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

class MessageHandler {
  /**
   * Handle incoming message
   */
  async handleMessage(message) {
    // Ignore bot messages
    if (message.author.bot) return;

    // Only process messages in approved channel
    if (message.channelId !== config.discord.channels.approved) return;

    // Extract Jira key
    const issueKey = extractJiraKey(message.content);
    
    if (!issueKey) {
      console.log('No Jira key found in message');
      return;
    }

    console.log(`📨 Processing approved post: ${issueKey}`);

    try {
      // Step 1: Fetch issue from Jira
      const issue = await jiraService.getIssue(issueKey);

      console.log('Issue details:', {
        key: issue.key,
        business: issue.business,
        platforms: issue.platforms,
        scheduled: `${issue.scheduledDate} ${issue.scheduledTime}`,
      });

      // Step 2: Download attachments and upload to Discord CDN
      const mediaUrls = await this.processAttachments(issue.attachments);

      if (mediaUrls.length === 0) {
        await message.react('❌');
        await discordService.sendMessage(
          config.discord.channels.failed,
          `❌ **No media found for ${issueKey} **`
        );
        return;
      }

      // Step 3: Schedule the post
      schedulerService.schedulePost(issue, mediaUrls);

      // Step 4: Update Jira
      await jiraService.transitionIssue(issueKey, config.jira.transitions.scheduled);

      // Step 5: React and notify
      await message.react('✅');

      await discordService.sendMessage(
        config.discord.channels.scheduled,
        `✅ **Scheduled:** \`${issueKey}\`\n` +
        `📅 ${issue.scheduledDate} at ${issue.scheduledTime}\n` +
        `🏢 ${issue.business}\n` +
        `📱 ${issue.platforms.join(', ')}`
      );

      console.log(`✅ Successfully scheduled ${issueKey}`);
    } catch (error) {
      console.error(`Error processing ${issueKey}:`, error);

      await message.react('❌');

      await discordService.sendMessage(
        config.discord.channels.failed,
        `❌ **Failed to schedule ${issueKey}:** ${error.message}`
      );
    }
  }

  /**
   * Process Jira attachments - download and upload to Discord CDN
   */
 async processAttachments(attachments) {
  const mediaUrls = [];
  const tempDir = path.join(__dirname, '../../temp');

  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }

  for (const attachment of attachments) {
    try {
      // Check if it's a Google Drive link (from Platform URL field)
      if (typeof attachment === 'string' && attachment.includes('drive.google.com')) {
        console.log(`📥 Processing Google Drive link: ${attachment}`);
        
        // Extract file ID and download
        const fileId = this.extractGoogleDriveId(attachment);
        const downloadUrl = `https://drive.google.com/uc?export=download&id=${fileId}`;
        
        // Download the file
        const response = await axios({
          method: 'GET',
          url: downloadUrl,
          responseType: 'arraybuffer',
        });

        // Save temporarily
        const filename = `drive_image_${Date.now()}.jpg`;
        const tempPath = path.join(tempDir, filename);
        fs.writeFileSync(tempPath, response.data);

        // Upload to Discord CDN
        console.log(`📤 Uploading to Discord CDN: ${filename}`);
        const discordUrl = await discordService.uploadToDiscordCDN(tempPath);
        mediaUrls.push(discordUrl);

        // Clean up
        fs.unlinkSync(tempPath);
      }
    } catch (error) {
      console.error(`Error processing Google Drive link:`, error.message);
    }
  }

  return mediaUrls;
}

extractGoogleDriveId(url) {
  const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

}

module.exports = new MessageHandler();
