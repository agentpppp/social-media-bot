const discordService = require('./src/services/discord');
const messageHandler = require('./src/handlers/messageHandler');

async function main() {
  console.log('🤖 Starting Social Media Publisher Bot...');
  console.log('');

  try {
    // Initialize Discord
    await discordService.initialize();

    // Register event handlers
    const client = discordService.getClient();

    client.on('messageCreate', async (message) => {
      await messageHandler.handleMessage(message);
    });

    client.on('error', (error) => {
      console.error('Discord client error:', error);
    });

    console.log('');
    console.log('✅ Bot is online and listening!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  } catch (error) {
    console.error('Failed to start bot:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down bot...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n👋 Shutting down bot...');
  process.exit(0);
});

// Start the bot
main();
