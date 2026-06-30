/**
 * setImageCheckerEnabled command handler for AntiGrottosBot_3000
 * - Lets administrators set whether the checker functionality is enabled for their guild.
 */

import { MessageFlags, SlashCommandBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('setimagecheckerenabled')
  .setDescription('Enables or disables the image checker for the guild. This will allow the bot to check for spam images, timeout users, and delete messages if enabled.')
  .addBooleanOption(option =>
    option.setName('enabled')
      .setDescription('Whether to enable or disable the image checker.')
      .setRequired(true)
  );

/**
 * @param {import('discord.js').CommandInteraction} interaction
 * @param {import('../../config.js').Config} config
 * @returns {Promise<void>}
 */
export async function execute(interaction, config) {
  const enabled = interaction.options.getBoolean('enabled');
  const guildConfig = config.getGuildConfig(interaction.guild.id);
  guildConfig.imageCheckerEnabled = enabled;
  config.saveConfig();

  await interaction.reply({ content: `Image checker has been ${enabled ? 'enabled' : 'disabled'}.`, flags: [MessageFlags.Ephemeral] });
}