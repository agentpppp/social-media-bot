require('dotenv').config();

module.exports = {
  // Discord
  discord: {
    token: process.env.DISCORD_BOT_TOKEN,
    channels: {
      approved: process.env.DISCORD_CHANNEL_APPROVED,
      scheduled: process.env.DISCORD_CHANNEL_SCHEDULED,
      published: process.env.DISCORD_CHANNEL_PUBLISHED,
      failed: process.env.DISCORD_CHANNEL_FAILED,
      mediaStorage: process.env.DISCORD_CHANNEL_MEDIA_STORAGE,
    },
  },

  // Jira
  jira: {
    baseUrl: process.env.JIRA_BASE_URL,
    email: process.env.JIRA_EMAIL,
    apiToken: process.env.JIRA_API_TOKEN,
    auth: Buffer.from(
      `${process.env.JIRA_EMAIL}:${process.env.JIRA_API_TOKEN}`
    ).toString('base64'),
    fields: {
      business: process.env.JIRA_FIELD_BUSINESS,
      platform: process.env.JIRA_FIELD_PLATFORM,
      scheduledDate: process.env.JIRA_FIELD_SCHEDULED_DATE,
      scheduledTime: process.env.JIRA_FIELD_SCHEDULED_TIME,
      caption: process.env.JIRA_FIELD_CAPTION,
      postId: process.env.JIRA_FIELD_POST_ID,
      publishedAt: process.env.JIRA_FIELD_PUBLISHED_AT,
      platformUrl: process.env.JIRA_FIELD_PLATFORM_URL,
    },
    transitions: {
      scheduled: process.env.JIRA_TRANSITION_SCHEDULED,
      published: process.env.JIRA_TRANSITION_PUBLISHED,
      failed: process.env.JIRA_TRANSITION_FAILED,
    },
  },

  // Meta Accounts
  metaAccounts: {
    '12345678': {
      instagram: {
        accountId: process.env.ACME_IG_ACCOUNT_ID,
        token: process.env.ACME_IG_TOKEN,
      },
      facebook: {
        pageId: process.env.ACME_FB_PAGE_ID,
        token: process.env.ACME_FB_TOKEN,
      },
    },
    'srtygfdfgtrfvr': {
      instagram: {
        accountId: process.env.BETA_IG_ACCOUNT_ID,
        token: process.env.BETA_IG_TOKEN,
      },
      facebook: {
        pageId: process.env.BETA_FB_PAGE_ID,
        token: process.env.BETA_FB_TOKEN,
      },
    },
    'Gamma LLC': {
      instagram: {
        accountId: process.env.GAMMA_IG_ACCOUNT_ID,
        token: process.env.GAMMA_IG_TOKEN,
      },
      facebook: {
        pageId: process.env.GAMMA_FB_PAGE_ID,
        token: process.env.GAMMA_FB_TOKEN,
      },
    },
  },
};
