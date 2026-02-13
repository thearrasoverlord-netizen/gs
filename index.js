require('dotenv').config();
const express = require('express');
const { Client, GatewayIntentBits, Events, EmbedBuilder } = require('discord.js');

// =======================
// EXPRESS (para Render 24/7)
// =======================
const app = express();
app.get('/', (req, res) => res.send('Bot running'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Server started"));

// =======================
// DISCORD BOT
// =======================
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages
  ]
});

// Cuando el bot está listo
client.once(Events.ClientReady, () => {
  console.log(`Logged in as ${client.user.tag}`);
});

// Embed de bienvenida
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

// Enviar DM cuando alguien entra
client.on(Events.GuildMemberAdd, async (member) => {
  try {
    await member.send({ embeds: [getWelcomeEmbed()] });
  } catch (err) {
    console.log("Could not send DM to", member.user.tag);
  }
});

// Slash commands
client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "ping") {
    await interaction.reply(`🏓 Pong! ${client.ws.ping}ms`);
  }

  if (interaction.commandName === "dm") {
    try {
      await interaction.user.send({ embeds: [getWelcomeEmbed()] });
      await interaction.reply({ content: "📩 DM sent!", ephemeral: true });
    } catch {
      await interaction.reply({ content: "❌ I couldn't DM you.", ephemeral: true });
    }
  }
});

// Login
client.login(process.env.TOKEN);
