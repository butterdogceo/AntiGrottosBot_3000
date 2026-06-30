/**
 * setBanChannel command handler for AntiGrottosBot_3000
 * - Lets administrators set the ban channel for their guild.
 */

import { MessageFlags, SlashCommandBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('setbanchannel')
  .setDescription('Sets the ban channel for the guild.')
  .addChannelOption(option =>
    option.setName('channel')
      .setDescription('The channel to set as the ban channel.')
      .setRequired(true)
  );

/**
 * @param {import('discord.js').CommandInteraction} interaction
 * @param {import('../../config.js').Config} config
 * @returns {Promise<void>}
 */
export async function execute(interaction, config) {
  const channel = interaction.options.getChannel('channel');
  if (!channel || channel.type !== 0) { // 0 is the type for text channels
    await interaction.reply({ content: 'Please select a valid text channel.', flags: [MessageFlags.Ephemeral] });
    return;
  }

  const guildConfig = config.getGuildConfig(interaction.guild.id);
  guildConfig.banChannelId = channel.id;
  config.saveConfig();

  await interaction.reply({ content: `Ban channel has been set to ${channel}.`, flags: [MessageFlags.Ephemeral] });
}