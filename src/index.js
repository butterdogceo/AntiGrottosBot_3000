/**
 * Anti-spam Discord bot.
 * - Automatically bans users who post in a specific channel.
 * - Responds to DMs with either AI-generated responses or preset responses.
 * - Logs ban actions to a specified log channel.
 */

import 'dotenv/config';
import { ChannelType, Client, Events, GatewayIntentBits, MessageFlags, Partials, PermissionFlagsBits, REST, Routes } from 'discord.js';
import { Bot as AppleiDotBot } from "./models/apple-idot.js";
import botResponses from './data/responses.js';
import { Config } from './config.js';
import { checkImageAttachment } from './checker.js';
import fs from 'node:fs';
import path from 'node:path';

const __dirname = import.meta.dirname;

const client = new Client({ 
  intents: [
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.Guilds,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [
    Partials.Channel
  ]
});

const config = new Config('./config.json');
const token = process.env.DISCORD_BOT_TOKEN; // Bot token
const dogAiBot = new AppleiDotBot();
const timeoutDuration = 10 * 60 * 1000;

const commandMap = new Map();
const commands = [];
const foldersPath = path.join(__dirname, 'commands');
const commandFolders = fs.readdirSync(foldersPath);
const rest = new REST({ version: '10' }).setToken(token);

function sendLog(message, logChannelId) {
  if (!logChannelId) {
    return;
  }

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
    aiOrPresetResponse ? dogAiBot.respond(message.content) : botResponses[Math.floor(Math.random() * botResponses.length)]
  );
}

async function registerCommands() {
  for (const folder of commandFolders) {
    const commandsPath = path.join(foldersPath, folder);
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

    for (const file of commandFiles) {
      const filePath = path.join(commandsPath, file);
      const command = await import(`file://${filePath}`);
      if ('data' in command && 'execute' in command) {
        commands.push(command.data.toJSON());
        commandMap.set(command.data.name, command);
      } else {
        console.warn(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
      }
    }
  }
}

/**
 * Event Listeners
 */

client.on(Events.MessageCreate, async (message) => {
  // Ignore messages from bots
  if (message.author.bot) return;

  // Handle DMs separately
  if (message.channel.type === ChannelType.DM) {
    await handleDM(message).catch((error) => {
      console.error(`Failed to send DM response to ${message.author.tag}:`, error);
    });
    return;
  }

  const guildConfig = config.getGuildConfig(message.guild.id);

  // Ignore those with Administrator or ManageMessages permissions if enabled in the config
  if (guildConfig.ignoreAdmins !== false
    && (message.member.permissions.has(PermissionFlagsBits.Administrator) || message.member.permissions.has(PermissionFlagsBits.ManageMessages))
  ) {
    return;
  }

  const logChannelId = guildConfig.logChannelId;
  if (guildConfig.banChannelEnabled && message.channel.id === guildConfig.banChannelId) {
    // Ban channel handling
    const banChannelId = guildConfig.banChannelId;
    
    // Check if the message is in the specified channel
    if (message.channel.id !== banChannelId) {
      return;
    }

    const author = message.author;
    try {
      // Ban the user who sent the message
      await message.guild.members.ban(author.id, {
        reason: 'Posting in the ban channel',
        deleteMessageSeconds: 7 * 24 * 60 * 60, // Delete previous messages from the user in the last 7 days
      });

      const logMessage = `Banned user ${author.tag} for posting in the ban channel.`;
      console.log(logMessage);
      sendLog(logMessage, logChannelId);
    } catch (error) {
      const logMessage = `Failed to ban user ${author.tag}: ${error.message}`;
      console.error(logMessage);
      sendLog(logMessage, logChannelId);
    }
  } else if (guildConfig.imageCheckerEnabled && message.attachments.size > 0) {
    // Image checker handling
    try {
      const isSpam = await checkImageAttachment(message);
      if (!isSpam) return;

      // Timeout the user for posting a spam image
      await message.member.timeout(timeoutDuration, 'Posting spam image');

      // Delete the message containing the spam image
      await message.delete();

      // Log the action
      const logMessage = `Timed out user ${message.author.tag} and deleted their message for posting a spam image.`;
      console.log(logMessage);
      sendLog(logMessage, logChannelId);
    } catch (error) {
      const logMessage = `Failed to check image attachment from user ${message.author.tag} in message ${message.url} : ${error.message}`;
      console.error(logMessage);
      sendLog(logMessage, logChannelId);
    }
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  // Ensure user has permission to execute the command
  if (!(interaction.member.permissions.has(PermissionFlagsBits.Administrator) || interaction.member.permissions.has(PermissionFlagsBits.ManageMessages))) {
    await interaction.reply({ content: 'You do not have permission to execute this command.', flags: [MessageFlags.Ephemeral] });
    return;
  }
  
  // Find command in the command map
  const command = commandMap.get(interaction.commandName);
  if (!command) {
    console.error(`No command matching ${interaction.commandName} was found.`);
    return;
  }
  
  try {
    await command.execute(interaction, config);
  } catch (error) {
    console.error(`Error executing ${interaction.commandName}:`, error);
    await interaction.reply({ content: 'There was an error while executing this command!', flags: [MessageFlags.Ephemeral] });
  }
});

client.on(Events.Error, (error) => {
  console.error('Encountered an error:', error);
});

/**
 * Initialization
 */

client.on(Events.ClientReady, () => {
  console.log(`I ARE READY. LOGGED IN AS ${client.user.tag}`);

  (async () => {
    await registerCommands();
    
    // Add application commands for each guild the bot is in
    const guilds = client.guilds.cache.map(guild => guild.id);
    for (const guildId of guilds) {
      try {
        await rest.put(
          Routes.applicationGuildCommands(client.user.id, guildId),
          { body: commands },
        );
      } catch (error) {
        console.error(`Failed to register application commands for guild ${guildId}:`, error);
      }
    }
  })();
});

/**
 * Basic console commands
 */

process.stdin.on('data', (data) => {
  const input = data.toString().trim();
  switch (input) {
    case 'exit':
      console.log('Exiting...');
      process.exit(0);
      break;
    case 'help':
      console.log('Available commands:');
      console.log('\texit - Exit the bot');
      console.log('\thelp - Show this help message');
      console.log('\tstatus - Show bot status');
      break;
    case 'status':
      console.log(`Bot is logged in as ${client.user.tag}`);
      break;
    default:
      console.log(`Unknown command: ${input}. Type 'help' for a list of available commands.`);
      break;
  }
});

// Log in to Discord with your bot token
client.login(process.env.DISCORD_BOT_TOKEN).catch((error) => {
  console.error('Failed to log in:', error);
  process.exit(1);
});