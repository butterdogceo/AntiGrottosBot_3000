/**
 * Per-guild configuration handler for AntiGrottosBot_3000
 * - Stores and retrieves configuration settings for each guild.
 * - Uses a JSON file for persistent storage.
 */

import fs from 'node:fs';
import path from 'node:path';

export class Config {
  constructor(configFilePath) {
    this.configFilePath = configFilePath;
    this.configData = {};
    this.loadConfig();
  }

  loadConfig() {
    try {
      if (fs.existsSync(this.configFilePath)) {
        const rawData = fs.readFileSync(this.configFilePath, 'utf-8');
        this.configData = JSON.parse(rawData);
      }
    } catch (error) {
      console.error(`Failed to load config from ${this.configFilePath}:`, error);
    }
  }

  saveConfig() {
    try {
      const rawData = JSON.stringify(this.configData, null, 2);
      fs.writeFileSync(this.configFilePath, rawData, 'utf-8');
    } catch (error) {
      console.error(`Failed to save config to ${this.configFilePath}:`, error);
    }
  }

  getGuildConfig(guildId) {
    if (!this.configData[guildId]) {
      this.configData[guildId] = {};
    }
    return this.configData[guildId];
  }
}