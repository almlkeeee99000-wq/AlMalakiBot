
const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits
} = require("discord.js");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers
  ]
});

const commands = [
  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("اختبار سرعة بوت الملكي"),

  new SlashCommandBuilder()
    .setName("server")
    .setDescription("معلومات السيرفر"),

  new SlashCommandBuilder()
    .setName("clear")
    .setDescription("حذف الرسائل")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption(option =>
      option.setName("number")
        .setDescription("عدد الرسائل")
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100)
    )
].map(command => command.toJSON());

client.once("ready", async () => {
  console.log(`الملكي جاهز: ${client.user.tag}`);

  const rest = new REST({ version: "10" })
    .setToken(process.env.DISCORD_TOKEN);

  await rest.put(
    Routes.applicationCommands(process.env.CLIENT_ID),
    { body: commands }
  );

  console.log("تم تسجيل أوامر الملكي 👑");
});

client.on("guildMemberAdd", async member => {
  const channel = member.guild.systemChannel;
  if (!channel) return;

  channel.send(`👑 يا هلا ومرحبا بـ ${member} في سيرفرنا الملكي!`);
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "ping") {
    return interaction.reply(
      `🏓 سرعة الملكي: ${client.ws.ping}ms`
    );
  }

  if (interaction.commandName === "server") {
    return interaction.reply({
      content:
        `👑 **${interaction.guild.name}**\n` +
        `👥 عدد الأعضاء: ${interaction.guild.memberCount}`,
      ephemeral: true
    });
  }

  if (interaction.commandName === "clear") {
    if (!interaction.memberPermissions.has(
      PermissionFlagsBits.ManageMessages
    )) {
      return interaction.reply({
        content: "❌ ما عندك صلاحية حذف الرسائل.",
        ephemeral: true
      });
    }

    const number = interaction.options.getInteger("number");
    await interaction.channel.bulkDelete(number, true);

    return interaction.reply({
      content: `✅ تم حذف ${number} رسالة.`,
      ephemeral: true
    });
  }
});

client.login(process.env.DISCORD_TOKEN);
