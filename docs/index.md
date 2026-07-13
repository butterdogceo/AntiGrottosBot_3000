# Anti Grotto's Bot 3000

*Documentation last updated: July 12th, 2026.*

Anti Grotto's Bot 3000 is a Discord bot designed to combat the recent surge of Mr Beast gambling scams. It provides features to automatically moderate messages that contain images related to these scams, as well as a ban channel that can automatically ban users who post messages.

## Features

### Ban Channel

Channel that automatically bans users who post a message. This helps prevent against bots that post in every channel.

- Can be enabled or disabled with the `/setBanChannelEnabled` command.
- Can be set with the `/setBanChannel` command.

### Image Checker

Checks all messages for images that have at least a 60% match to any reference images of the common MrBeast gambling scam. This automatically scans all new messages, deletes any that match the reference images, times out the user for 10 minutes, and logs the action in the log channel.

- Can be enabled or disabled with the `/setImageCheckerEnabled` command.

## Commands

- `/setBanChannelEnabled <true|false>`: Enables or disables the ban channel feature.
- `/setBanChannel <channel>`: Sets the ban channel.
- `/setIgnoreAdmins <true|false>`: Enables or disables ignoring admins for the image checker or ban channel features.
- `/setImageCheckerEnabled <true|false>`: Enables or disables the image checker feature
- `/setLogChannel <channel>`: Sets the log channel for the bot to log actions taken.

## Documents

- [Terms of Service](TERMS.md) - Understand the rules and guidelines for using our bot and services.
- [Privacy Policy](PRIVACY.md) - Learn how we handle your personal information and protect your privacy while using our bot.

## Frequently Asked Questions

### Why does the image checker only time out users?

This is done to prevent false positives, as it's possible the image checker may incorrectly flag an image. We've personally not encountered any false positives, but it's never impossible.

### Why does the bot not check message text?

The bot is designed to focus on images, as the MrBeast gambling scams are primarily image-based. Checking text could lead to a higher rate of false positives and may not be as effective in combating these specific scams. If this is a feature you'd like to see, please reach out to us with your feedback. We may consider this if there is enough demand for it.

### The bot is not logging actions in the log channel, what should I do?

If the bot is not logging actions in the log channel, first, check the obvious: did you set a log channel with the `/setLogChannel` command? If you did, check the bot's permissions in that channel. The bot needs permission to send messages in the log channel to log actions. If the issue persists, please contact our support team for further assistance.

### The bot is not banning users in the ban channel, what should I do?

If the bot is not banning users in the ban channel, first, check the obvious: did you set a ban channel with the `/setBanChannel` command? If you did, check the bot's permissions in that channel. The bot needs permission to ban members and view messages in the ban channel to perform this action. If the issue persists, please contact our support team for further assistance.

## Contact

If you have any questions, concerns, or feedback regarding this bot, you can reach out to us through the following channels:

- ButterDogCo Discord: [https://discord.butterdogco.com](https://discord.butterdogco.com)
- Email: [keegan@butterdogco.com](mailto:keegan@butterdogco.com)
