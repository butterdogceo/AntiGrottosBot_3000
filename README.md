# Anti Grotto's Bot 3000

A Discord bot that detects and moderates spam accounts. Created to combat the MrBeast gambling scam that has been spreading on Discord.

## Features

### Ban Channel

Channel that automatically bans users who post a message.

- Can be enabled or disabled with the `/setBanChannelEnabled` command.
- Can be set with the `/setBanChannel` command.

### Image Checker

Checks all messages for images that have a 60% match to a reference image of the common MrBeast gambling scam.

- Can be enabled or disabled with the `/setImageCheckerEnabled` command.

## Commands

- `/setBanChannelEnabled <true|false>`: Enables or disables the ban channel feature.
- `/setBanChannel <channel>`: Sets the ban channel.
- `/setIgnoreAdmins <true|false>`: Enables or disables ignoring admins for the image checker or ban channel features.
- `/setImageCheckerEnabled <true|false>`: Enables or disables the image checker feature
- `/setLogChannel <channel>`: Sets the log channel for the bot to log actions taken.
