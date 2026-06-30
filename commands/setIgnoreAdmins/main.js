/**
 * setIgnoreAdmins command handler for AntiGrottosBot_3000
 * - Lets administrators set whether the checker and ban channel should ignore messages from users with Administrator or ManageMessages permissions
 */

import { MessageFlags, SlashCommandBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('setignoreadmins')
  .setDescription('Set whether the checker and ban channel should ignore messages from users with Administrator or ManageMessages permissions.')
  .addBooleanOption(option =>
    option.setName('enabled')
      .setDescription('Whether to ignore messages from users with Administrator or ManageMessages permissions.')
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
  guildConfig.ignoreAdmins = enabled;
  config.saveConfig();

  await interaction.reply({ content: `Ignore admins has been ${enabled ? 'enabled' : 'disabled'}.`, flags: [MessageFlags.Ephemeral] });
}