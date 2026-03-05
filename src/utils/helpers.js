/**
 * Extract Jira issue key from text
 * @param {string} text - Text to search
 * @returns {string|null} - Issue key or null
 */
function extractJiraKey(text) {
    const regex = /([A-Z]+-\d+)/;
    const match = text.match(regex);
    return match ? match[1] : null;
  }
  
  /**
   * Detect media type from URL
   * @param {string} url - Media URL
   * @returns {string} - 'image' or 'video'
   */
  function detectMediaType(url) {
    const videoExtensions = ['mp4', 'mov', 'avi', 'mkv', 'webm'];
    const extension = url.split('.').pop().toLowerCase();
    return videoExtensions.includes(extension) ? 'video' : 'image';
  }
  
  /**
   * Parse scheduled date and time to Date object
   * @param {string} dateStr - Date string (YYYY-MM-DD)
   * @param {string} timeStr - Time string (HH:MM)
   * @returns {Date}
   */
  function parseScheduledDateTime(dateStr, timeStr) {
    const [year, month, day] = dateStr.split('-').map(Number);
    const [hours, minutes] = timeStr.split(':').map(Number);
    return new Date(year, month - 1, day, hours, minutes);
  }
  
  /**
   * Sleep for specified milliseconds
   * @param {number} ms - Milliseconds to sleep
   * @returns {Promise}
   */
  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
  
  /**
   * Retry a function with exponential backoff
   * @param {Function} fn - Async function to retry
   * @param {number} maxRetries - Maximum retry attempts
   * @returns {Promise}
   */
  async function retryWithBackoff(fn, maxRetries = 3) {
    for (let i = 0; i < maxRetries; i++) {
      try {
        return await fn();
      } catch (error) {
        if (i === maxRetries - 1) throw error;
        const delay = Math.pow(2, i) * 1000; // 1s, 2s, 4s
        console.log(`Retry attempt ${i + 1} after ${delay}ms`);
        await sleep(delay);
      }
    }
  }
  
  module.exports = {
    extractJiraKey,
    detectMediaType,
    parseScheduledDateTime,
    sleep,
    retryWithBackoff,
  };
  