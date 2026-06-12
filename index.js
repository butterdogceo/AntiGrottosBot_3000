/**
 * This Discord bot listens for messages in a specific channel, and bans users who post messages.
 * This helps catch spam bots that send messages in every channel.
 */

import 'dotenv/config';
import { Client, GatewayIntentBits, Partials, ChannelType } from 'discord.js';
import { Bot as AppleiDotBot } from "./models/apple-idot.js";
import gifResponses from './data/responses.js';

const client = new Client({ 
  intents: [
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.Guilds,
    GatewayIntentBits.DirectMessages
  ],
  partials: [
    Partials.Channel
  ]
});

const banChannelId = process.env.AUTOBAN_CHANNEL_ID; // Channel to monitor
const logChannelId = process.env.LOG_CHANNEL_ID; // Channel to log bans
const token = process.env.DISCORD_BOT_TOKEN; // Bot token
const dmResponses = [
  'sybau',
  'Sotp',
  'NO',
  'I Disagree',
  'I Do Not Consent',
  'I Do Not Consent To This',
  'I Do Not Consent To This Action',
  'I Do Not Consent To This Action Being Taken Against Me',
  'I Do Not Consent To This Action Being Taken Against Me By This Bot',
  'I Do Not Consent To This Action Being Taken Against Me By This Bot Or Any Other Bot',
  'I Do Not Consent To This Action Being Taken Against Me By This Bot Or Any Other Bot Or Any Human',
  'I Do Not Consent To This Action Being Taken Against Me By This Bot Or Any Other Bot Or Any Human Or Any Entity',
  'I Do Not Consent To This Action Being Taken Against Me By This Bot Or Any Other Bot Or Any Human Or Any Entity Or Any Force',
  'I Do Not Consent To This Action Being Taken Against Me By This Bot Or Any Other Bot Or Any Human Or Any Entity Or Any Force Or Any Power',
  'Racism',
  'Sexism',
  'Homophobia',
  'Transphobia',
  'Ableism',
  'Bigotry',
  'Hate Speech',
  'Discrimination',
  'I Do Not Consent To This Action Being Taken Against Me By This Bot Or Any Other Bot Or Any Human Or Any Entity Or Any Force Or Any Power Or Any Form Of Oppression',
  'Apple iPhone',
  'Android',
  'Windows',
  'Linux',
  'MacOS',
  'I Do Not Consent To This Action Being Taken Against Me By This Bot Or Any Other Bot Or Any Human Or Any Entity Or Any Force Or Any Power Or Any Form Of Oppression Or Any Form Of Discrimination',
  'Facebook',
  'Twitter',
  'Instagram',
  'TikTok',
  'Snapchat',
  'Reddit',
  'Discord',
  'I Do Not Consent To This Action Being Taken Against Me By This Bot Or Any Other Bot Or Any Human Or Any Entity Or Any Force Or Any Power Or Any Form Of Oppression Or Any Form Of Discrimination Or Any Form Of Censorship',
  'Greeb Greeb',
  'Blorp Blorp',
  'Flibber Flabber',
  'Zorp Zorp',
  'Wibble Wobble',
  'Doodle Daddle',
  'Snorf Snarf',
  'Bibble Babble',
  'Gobbledygook',
  'Mumbo Jumbo',
  'Eliminate',
  'Obliterate',
  'Annihilate',
  'Exterminate',
  'Eradicate',
  'Decimate',
  'Vaporize',
  'https://cdn.discordapp.com/attachments/1312993706701492256/1386913185172291666/da6de031-6b13-47e3-b051-ae01b5ad21dc.webp',
  'https://cdn.discordapp.com/attachments/1305421741400526899/1383903911198589118/attachment-5.gif',
  'https://cdn.discordapp.com/attachments/1332680648397164544/1487116306670157886/6np8d1q.gif',
  'https://tenor.com/view/blud-bill-collector-shlawg-meme-don-pollo-gif-12556236227381293344',
  'https://cdn.discordapp.com/attachments/1229654103987327006/1386960417972027462/togif.gif',
  'https://tenor.com/view/batman-fake-false-fact-checked-fact-gif-3692826964065029091',
  ...gifResponses
];

const dogAiBot = new AppleiDotBot();

function sendLog(message) {
  const logChannel = client.channels.cache.get(logChannelId);
  if (logChannel) {
    logChannel.send(message);
  } else {
    console.error('Log channel not found. Please check the LOG_CHANNEL_ID environment variable.');
  }
}

/**
 * @param {import('discord.js').Message} message 
 * @returns {Promise<void>} 
 */
async function handleDM(message) {
  const aiOrPresetResponse = Math.random() < 0.5;
  await message.channel.send(
    aiOrPresetResponse ? dogAiBot.respond(message.content) : dmResponses[Math.floor(Math.random() * dmResponses.length)]
  );
}

client.on('ready', () => {
  console.log(`I ARE READY. LOGGED IN AS ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  // Ignore messages from bots
  if (message.author.bot) return;

  // Handle DMs separately
  if (message.channel.type === ChannelType.DM) {
    await handleDM(message).catch((error) => {
      console.error(`Failed to send DM response to ${message.author.tag}:`, error);
    });
    return;
  }

  // Ignore administrators and moderators
  if (message.member.permissions.has('Administrator') || message.member.permissions.has('ManageMessages')) {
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
      deleteMessageSeconds: 7 * 24 * 60 * 60, // Delete previous messages from the user in the last 7 days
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