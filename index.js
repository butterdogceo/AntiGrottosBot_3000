/**
 * This Discord bot listens for messages in a specific channel, and bans users who post messages.
 * This helps catch spam bots that send messages in every channel.
 */

require('dotenv').config();

const { Client, GatewayIntentBits, Partials } = require('discord.js');
const client = new Client({ 
  intents: [
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.Guilds
  ],
  partials: [
    Partials.Channel
  ]
});

const banChannelId = process.env.AUTOBAN_CHANNEL_ID; // Channel to monitor
const logChannelId = process.env.LOG_CHANNEL_ID; // Channel to log bans

function sendLog(message) {
  const logChannel = client.channels.cache.get(logChannelId);
  if (logChannel) {
    logChannel.send(message);
  } else {
    console.error('Log channel not found. Please check the LOG_CHANNEL_ID environment variable.');
  }
}

client.on('ready', () => {
  console.log(`I ARE READY. LOGGED IN AS ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  // Ignore messages from bots
  if (message.author.bot) return;

  // Ignore administrators and moderators
  if (message.member.permissions.has('ADMINISTRATOR') || message.member.permissions.has('MANAGE_MESSAGES')) {
    return;
  }

  // Check if the message is in the specified channel
  if (message.channel.id !== banChannelId) {
    return;
  }

  try {
    // Ban the user who sent the message
    message.guild.members.ban(message.author.id, {
      reason: 'Posting in the ban channel',
      deleteMessageDays: 7 * 24 * 60 * 60, // Delete previous messages from the user in the last 7 days
    }).then(() => {
      console.log(`Banned user ${message.author.tag} for posting in the ban channel.`);
      sendLog(`Banned user ${message.author.tag} for posting in the ban channel.`);
    }).catch((error) => {
      console.error(`Failed to ban user ${message.author.tag}:`, error);
      sendLog(`Failed to ban user ${message.author.tag}: ${error.message}`);
    });
  } catch (error) {
    console.error(`Failed to ban user ${message.author.tag}:`, error);
  }
});

// Log in to Discord with your bot token
client.login(process.env.DISCORD_BOT_TOKEN).catch((error) => {
  console.error('Failed to log in:', error);
  process.exit(1);
});