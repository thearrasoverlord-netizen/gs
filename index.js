require('dotenv').config();
const express = require('express');
const {
  Client,
  GatewayIntentBits,
  Events,
  EmbedBuilder,
  REST,
  Routes,
  SlashCommandBuilder
} = require('discord.js');

// =======================
// EXPRESS (Render keep alive)
// =======================
const app = express();
app.get('/', (req, res) => res.send('Bot running'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Server started"));

// =======================
// DISCORD CLIENT
// =======================
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages
  ]
});

// =======================
// ECONOMY SYSTEM (memory)
// =======================
const balances = new Map();
const dailyCooldowns = new Map();

function getBalance(userId) {
  if (!balances.has(userId)) {
    balances.set(userId, 1000); // Starting Orbs
  }
  return balances.get(userId);
}

function setBalance(userId, amount) {
  balances.set(userId, amount);
}

function getDailyReward() {
  const roll = Math.random() * 100;

  if (roll < 40) return Math.floor(Math.random() * 41) + 10;      // 10-50 (40%)
  if (roll < 70) return Math.floor(Math.random() * 50) + 51;      // 51-100 (30%)
  if (roll < 90) return Math.floor(Math.random() * 100) + 101;    // 101-200 (20%)
  if (roll < 98) return Math.floor(Math.random() * 300) + 201;    // 201-500 (8%)
  if (roll < 99.5) return Math.floor(Math.random() * 300) + 501;  // 501-800 (1.5%)

  return Math.floor(Math.random() * 200) + 801; // 801-1000 (0.5%)
}
// =======================
// WELCOME EMBED
// =======================
function getWelcomeEmbed() {
  return new EmbedBuilder()
    .setColor(0x00ffcc)
    .setTitle("🚀🔥 WELCOME TO GAME SPHERE 🔥🚀")
    .setDescription(
`Think you’ve got what it takes? 👀  
This isn’t just a server… it’s a battle arena for legends.

🎮 **Game Sphere is where gamers unite to:**
💥 Flex insane scores  
🏆 Dominate weekly events  
⚔️ Compete in epic challenges  
🎉 Chill, vibe, and squad up  

We’ve got players grinding in:
🟩 Minecraft  
🌐 .io Games  
🎮 Roblox  

💎 **Why join?**
• Active & hype community  
• Weekly competitions & rewards  
• Fun events that actually slap  
• New friends, new rivals, new legends  

**So what are you waiting for?**  
Invite your friends 👉 https://discord.gg/c7C5D7cYbU`
    )
    .setFooter({ text: "Game Sphere" });
}

// =======================
// REGISTER SLASH COMMANDS (auto)
// =======================
const commands = [
  new SlashCommandBuilder()
  .setName('daily')
  .setDescription('Get daily rewards!'),
  
  new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Shows the bot latency'),

  new SlashCommandBuilder()
    .setName('dm')
    .setDescription('Sends you the Game Sphere welcome message'),

  new SlashCommandBuilder()
    .setName('b')
    .setDescription('Shows your Orb balance'),

  new SlashCommandBuilder()
    .setName('ht')
    .setDescription('Play Heads or Tails and bet Orbs')
    .addStringOption(option =>
      option.setName('choice')
        .setDescription('Choose heads or tails')
        .setRequired(true)
        .addChoices(
          { name: 'Heads', value: 'heads' },
          { name: 'Tails', value: 'tails' }
        ))
    .addIntegerOption(option =>
      option.setName('bet')
        .setDescription('Amount of Orbs to bet')
        .setRequired(true)
    )
].map(cmd => cmd.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

async function registerCommands() {
  try {
    console.log("Registering slash commands...");
    await rest.put(
      Routes.applicationCommands(process.env.CLIENT_ID),
      { body: commands }
    );
    console.log("Slash commands registered!");
  } catch (error) {
    console.error(error);
  }
}

// =======================
// EVENTS
// =======================
client.once(Events.ClientReady, async () => {
  console.log(`Logged in as ${client.user.tag}`);
  await registerCommands();
});

// Welcome DM when user joins
client.on(Events.GuildMemberAdd, async (member) => {
  try {
    await member.send({ embeds: [getWelcomeEmbed()] });
  } catch {
    console.log(`Could not DM ${member.user.tag}`);
  }
});

// Slash command handling
client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;

// /ping
if (interaction.commandName === "ping") {
  const sent = await interaction.reply({
    content: "🏓 Pong!",
    fetchReply: true
  });

  const responseTime = sent.createdTimestamp - interaction.createdTimestamp;

  return interaction.editReply(
    `🏓 Pong!\n-# Lat: ${client.ws.ping}ms | Response time: ${responseTime}ms`
  );
}
  // /dm
  if (interaction.commandName === "dm") {
    try {
      await interaction.user.send({ embeds: [getWelcomeEmbed()] });
      return interaction.reply({ content: "📩 Check your DMs!", ephemeral: true });
    } catch {
      return interaction.reply({ content: "❌ I couldn't DM you.", ephemeral: true });
    }
  }

  // /b
  if (interaction.commandName === "b") {
    const balance = getBalance(interaction.user.id);
    return interaction.reply(`💰 Your balance: **${balance} Orbs**`);
  }
  // /daily
  if (interaction.commandName === "daily") {
  const userId = interaction.user.id;

  const lastClaim = dailyCooldowns.get(userId);
  const now = Date.now();

  const cooldown = 24 * 60 * 60 * 1000; // 24 horas

  if (lastClaim && now - lastClaim < cooldown) {
    const remaining = cooldown - (now - lastClaim);

    const hours = Math.floor(remaining / 3600000);
    const minutes = Math.floor((remaining % 3600000) / 60000);

    return interaction.reply({
      content: `⏳ You already claimed your daily reward!\nCome back in **${hours}h ${minutes}m**.`,
      ephemeral: true
    });
  }

  const reward = getDailyReward();

  let balance = getBalance(userId);
  balance += reward;

  setBalance(userId, balance);
  dailyCooldowns.set(userId, now);

  return interaction.reply(
    `🎁 Daily Reward!\nYou received **${reward} Orbs**!\n💰 New balance: **${balance} Orbs**`
  );
}
  // /ht
  if (interaction.commandName === "ht") {
    const choice = interaction.options.getString("choice");
    const bet = interaction.options.getInteger("bet");

    const userId = interaction.user.id;
    let balance = getBalance(userId);

    if (bet <= 0) {
      return interaction.reply({ content: "Bet must be greater than 0.", ephemeral: true });
    }

    if (bet > balance) {
      return interaction.reply({
        content: `You only have **${balance} Orbs**.`,
        ephemeral: true
      });
    }

    const result = Math.random() < 0.5 ? "heads" : "tails";

    let message = `🪙 Result: **${result.toUpperCase()}**\n`;

    if (choice === result) {
      balance += bet;
      message += `🎉 You won **${bet} Orbs!**`;
    } else {
      balance -= bet;
      message += `😢 You lost **${bet} Orbs.**`;
    }

    setBalance(userId, balance);

    message += `\n💰 New balance: **${balance} Orbs**`;

    return interaction.reply(message);
  }
});

// =======================
// LOGIN
// =======================
client.login(process.env.TOKEN);
