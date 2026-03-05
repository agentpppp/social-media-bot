const schedule = require('node-schedule');
const { parseScheduledDateTime } = require('../utils/helpers');
const metaService = require('./meta');
const jiraService = require('./jira');
const discordService = require('./discord');
const config = require('../config/constants');

class SchedulerService {
  constructor() {
    this.scheduledJobs = new Map();
  }

  /**
   * Schedule a post
   */
  schedulePost(issue, mediaUrls) {
    const { key, scheduledDate, scheduledTime } = issue;

    // Parse scheduled time
    const scheduledDateTime = parseScheduledDateTime(scheduledDate, scheduledTime);

    console.log(`⏰ Scheduling ${key} for ${scheduledDateTime}`);

    // Create scheduled job
    const job = schedule.scheduleJob(scheduledDateTime, async () => {
      console.log(`🚀 Publishing scheduled post: ${key}`);
      await this.publishPost(issue, mediaUrls);
      this.scheduledJobs.delete(key);
    });

    this.scheduledJobs.set(key, job);
  }

  /**
   * Cancel a scheduled post
   */
  cancelScheduledPost(issueKey) {
    const job = this.scheduledJobs.get(issueKey);
    
    if (job) {
      job.cancel();
      this.scheduledJobs.delete(issueKey);
      console.log(`❌ Cancelled scheduled post: ${issueKey}`);
    }
  }

  /**
   * Publish a post to all platforms
   */
  async publishPost(issue, mediaUrls) {
    const { key, business, platforms, caption } = issue;
    const results = [];

    try {
      // Publish to each platform
      for (const platform of platforms) {
        console.log(`📤 Publishing ${key} to ${platform}...`);

        try {
          let postUrl;

          if (platform === 'Instagram') {
            postUrl = await metaService.publishToInstagram(business, caption, mediaUrls);
          } else if (platform === 'Facebook') {
            postUrl = await metaService.publishToFacebook(business, caption, mediaUrls);
          } else {
            console.warn(`Unknown platform: ${platform}`);
            continue;
          }

          results.push({ platform, success: true, url: postUrl });
        } catch (error) {
          console.error(`Failed to publish to ${platform}:`, error.message);
          results.push({ platform, success: false, error: error.message });
        }
      }

      // Check if all succeeded
      const allSucceeded = results.every((r) => r.success);

      if (allSucceeded) {
        // Success - update Jira
        await jiraService.transitionIssue(key, config.jira.transitions.published);
        
        const comment = `✅ Successfully published to:\n${results
          .map((r) => `• ${r.platform}: ${r.url}`)
          .join('\n')}`;
        
        await jiraService.addComment(key, comment);

        // Update Published At field
        await jiraService.updateField(
          key,
          config.jira.fields.publishedAt,
          new Date().toISOString()
        );

        // Notify Discord
        await discordService.sendEmbed(config.discord.channels.published, {
          title: '✅ Post Published',
          description: `**${key}**`,
          fields: results.map((r) => ({
            name: r.platform,
            value: `[View Post](${r.url})`,
            inline: true,
          })),
          color: 0x00ff00, // Green
        });
      } else {
        // Partial or complete failure
        await jiraService.transitionIssue(key, config.jira.transitions.failed);
        
        const comment = `❌ Publishing failed:\n${results
          .map((r) => `• ${r.platform}: ${r.success ? r.url : r.error}`)
          .join('\n')}`;
        
        await jiraService.addComment(key, comment);

        // Notify Discord
        await discordService.sendEmbed(config.discord.channels.failed, {
          title: '❌ Publishing Failed',
          description: `**${key}**`,
          fields: results.map((r) => ({
            name: r.platform,
            value: r.success ? `✅ ${r.url}` : `❌ ${r.error}`,
            inline: false,
          })),
          color: 0xff0000, // Red
        });
      }
    } catch (error) {
      console.error(`Error publishing ${key}:`, error);
      
      await jiraService.transitionIssue(key, config.jira.transitions.failed);
      await jiraService.addComment(key, `❌ Error: ${error.message}`);
      
      await discordService.sendMessage(
        config.discord.channels.failed,
        `❌ **Error publishing ${key}:** ${error.message}`
      );
    }
  }
}

module.exports = new SchedulerService();
