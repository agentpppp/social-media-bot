const axios = require('axios');
const config = require('../config/constants');

class JiraService {
  constructor() {
    this.baseUrl = config.jira.baseUrl;
    this.headers = {
      Authorization: `Basic ${config.jira.auth}`,
      'Content-Type': 'application/json',
    };
  }

  /**
   * Get issue details by key
   */
  async getIssue(issueKey) {
    try {
      const response = await axios.get(
        `${this.baseUrl}/rest/api/3/issue/${issueKey}`,
        { headers: this.headers }
      );

      const issue = response.data;
      const fields = issue.fields;
console.log(`📎 Platform URL value:`, fields[config.jira.fields.platformUrl]);
console.log(`📎 Attachments array:`, fields[config.jira.fields.platformUrl] ? [fields[config.jira.fields.platformUrl]] : []); 
      return {
        key: issueKey,
        summary: fields.summary,
        business: fields[config.jira.fields.business]?.[0]?.value || null,
        platforms: fields[config.jira.fields.platform]?.map((p) => p.value) || [],
        scheduledDate: fields[config.jira.fields.scheduledDate],
        scheduledTime:fields[config.jira.fields.scheduledTime]? new Date(fields[config.jira.fields.scheduledTime]) .toTimeString().slice(0,5): null,
        caption: fields[config.jira.fields.caption],
        attachments: fields[config.jira.fields.platformUrl] ? [fields[config.jira.fields.platformUrl]] : [],
      };
    } catch (error) {
      console.error(`Error fetching Jira issue ${issueKey}:`, error.message);
      throw error;
    }
  }

  /**
   * Download attachment from Jira
   */
  async downloadAttachment(attachmentUrl) {
    try {
      const response = await axios({
        method: 'GET',
        url: attachmentUrl,
        headers: { Authorization: this.headers.Authorization },
        responseType: 'arraybuffer',
      });

      return response.data;
    } catch (error) {   
      console.error('Error downloading attachment:', error.message);
      throw error;
    }
  }

  /**
   * Transition issue to new status
   */
  async transitionIssue(issueKey, transitionId) {
    try {
      await axios.post(
        `${this.baseUrl}/rest/api/3/issue/${issueKey}/transitions`,
        {
          transition: { id: transitionId },
        },
        { headers: this.headers }
      );

      console.log(`✅ Transitioned ${issueKey} to status ${transitionId}`);
    } catch (error) {
      console.error(`Error transitioning issue ${issueKey}:`, error.message);
      throw error;
    }
  }

  /**
   * Add comment to issue
   */
  async addComment(issueKey, commentText) {
    try {
      await axios.post(
        `${this.baseUrl}/rest/api/3/issue/${issueKey}/comment`,
        {
          body: {
            type: 'doc',
            version: 1,
            content: [
              {
                type: 'paragraph',
                content: [
                  {
                    type: 'text',
                    text: commentText,
                  },
                ],
              },
            ],
          },
        },
        { headers: this.headers }
      );

      console.log(`💬 Added comment to ${issueKey}`);
    } catch (error) {
      console.error(`Error adding comment to ${issueKey}:`, error.message);
    }
  }

  /**
   * Update custom field
   */
  async updateField(issueKey, fieldId, value) {
    try {
      await axios.put(
        `${this.baseUrl}/rest/api/3/issue/${issueKey}`,
        {
          fields: {
            [fieldId]: value,
          },
        },
        { headers: this.headers }
      );

      console.log(`✏️ Updated field ${fieldId} for ${issueKey}`);
    } catch (error) {
      console.error(`Error updating field for ${issueKey}:`, error.message);
    }
  }
}

module.exports = new JiraService();
