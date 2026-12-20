
const {
  Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder,
  PermissionFlagsBits, ChannelType, EmbedBuilder, ActionRowBuilder,
  ButtonBuilder, ButtonStyle
} = require("discord.js");
const fs = require("node:fs");
const path = require("node:path");

const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;

if (!TOKEN || !CLIENT_ID) {
  console.error("Missing DISCORD_TOKEN or CLIENT_ID.");
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const DATA_FILE = path.join(__dirname, "data.json");
let db = { guilds: {}, users: {} };

function loadData() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      db = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    }
  } catch (error) {
    console.error("Data loading error:", error);
  }
}

function saveData() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
  } catch (error) {
    console.error("Data saving error:", error);
  }
}

function guildData(id) {
  db.guilds[id] ??= {};
  return db.guilds[id];
}

function userData(guildId, userId) {
  const key = `${guildId}:${userId}`;
  db.users[key] ??= { xp: 0, level: 0, lastMessage: 0 };
  return db.users[key];
}

function isAdmin(interaction) {
  return interaction.memberPermissions?.has(
    PermissionFlagsBits.Administrator
  );
}

function adminOnly(interaction) {
  return interaction.reply({
    content: "❌ هذا الأمر للمشرفين فقط.",
    ephemeral: true
  });
}

const commands = [
  new SlashCommandBuilder().setName("ping").setDescription("اختبار البوت"),
  new SlashCommandBuilder().setName("server").setDescription("معلومات السيرفر"),
  new SlashCommandBuilder().setName("help").setDescription("أوامر الملكي"),

  new SlashCommandBuilder().setName("welcome-set")
    .setDescription("تحديد روم الترحيب")
    .addChannelOption(o => o.setName("channel")
      .setDescription("روم الترحيب")
      .addChannelTypes(ChannelType.GuildText)
      .setRequired(true)),

  new SlashCommandBuilder().setName("level")
    .setDescription("عرض المستوى")
    .addUserOption(o => o.setName("member")
      .setDescription("العضو")),

  new SlashCommandBuilder().setName("leaderboard")
    .setDescription("المتصدرون"),

  new SlashCommandBuilder().setName("coinflip")
    .setDescription("رمي العملة"),

  new SlashCommandBuilder().setName("roll")
    .setDescription("رمي النرد"),

  new SlashCommandBuilder().setName("quiz")
    .setDescription("سؤال ثقافي"),

  new SlashCommandBuilder().setName("ticket-panel")
    .setDescription("إنشاء لوحة التذاكر"),

  new SlashCommandBuilder().setName("ticket-close")
    .setDescription("إغلاق التذكرة"),

  new SlashCommandBuilder().setName("announce")
    .setDescription("إرسال إعلان")
    .addChannelOption(o => o.setName("channel")
      .setDescription("روم الإعلان")
      .addChannelTypes(ChannelType.GuildText)
      .setRequired(true))
    .addStringOption(o => o.setName("message")
      .setDescription("نص الإعلان")
      .setMaxLength(1800)
      .setRequired(true)),

  new SlashCommandBuilder().setName("clear")
    .setDescription("حذف الرسائل")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption(o => o.setName("number")
      .setDescription("عدد الرسائل")
      .setMinValue(1).setMaxValue(100).setRequired(true)),

  new SlashCommandBuilder().setName("timeout")
    .setDescription("إسكات عضو")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName("member")
      .setDescription("العضو").setRequired(true))
    .addIntegerOption(o => o.setName("minutes")
      .setDescription("المدة بالدقائق")
      .setMinValue(1).setMaxValue(10080).setRequired(true))
    .addStringOption(o => o.setName("reason")
      .setDescription("السبب")),

  new SlashCommandBuilder().setName("kick")
    .setDescription("طرد عضو")
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption(o => o.setName("member")
      .setDescription("العضو").setRequired(true))
    .addStringOption(o => o.setName("reason")
      .setDescription("السبب")),

  new SlashCommandBuilder().setName("ban")
    .setDescription("حظر عضو")
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption(o => o.setName("member")
      .setDescription("العضو").setRequired(true))
    .addStringOption(o => o.setName("reason")
      .setDescription("السبب")),

  new SlashCommandBuilder().setName("role-add")
    .setDescription("إعطاء رتبة")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addUserOption(o => o.setName("member")
      .setDescription("العضو").setRequired(true))
    .addRoleOption(o => o.setName("role")
      .setDescription("الرتبة").setRequired(true)),

  new SlashCommandBuilder().setName("role-remove")
    .setDescription("سحب رتبة")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addUserOption(o => o.setName("member")
      .setDescription("العضو").setRequired(true))
    .addRoleOption(o => o.setName("role")
      .setDescription("الرتبة").setRequired(true)),

  new SlashCommandBuilder().setName("event")
    .setDescription("نشر فعالية")
    .addStringOption(o => o.setName("title")
      .setDescription("العنوان").setRequired(true).setMaxLength(100))
    .addStringOption(o => o.setName("details")
      .setDescription("التفاصيل").setRequired(true).setMaxLength(1500))
    .addStringOption(o => o.setName("time")
      .setDescription("الموعد").setMaxLength(100))
].map(c => c.toJSON());

loadData();

client.once("ready", async () => {
  console.log(`AlMalakiBot ready as ${client.user.tag}`);

  try {
    const rest = new REST({ version: "10" }).setToken(TOKEN);
    await rest.put(
      Routes.applicationCommands(CLIENT_ID),
      { body: commands }
    );
    console.log("Commands registered.");
  } catch (error) {
    console.error(error);
  }
});

client.on("guildMemberAdd", async member => {
  const config = guildData(member.guild.id);
  const channelId = config.welcomeChannelId || member.guild.systemChannelId;
  if (!channelId) return;

  const channel = await member.guild.channels.fetch(channelId).catch(() => null);
  if (!channel || !channel.isTextBased()) return;

  const embed = new EmbedBuilder()
    .setColor(0xD4AF37)
    .setTitle("👑 حيّاك الله في سيرفر الملكي")
    .setDescription(`يا هلا ومرحبا ${member}!\nنورت سيرفرنا ✨`)
    .setThumbnail(member.user.displayAvatarURL())
    .setFooter({ text: "الملكي • أهلًا بك بيننا" })
    .setTimestamp();

  channel.send({ embeds: [embed] }).catch(console.error);
});

client.on("messageCreate", async message => {
  if (!message.guild || message.author.bot) return;

  const user = userData(message.guild.id, message.author.id);
  const now = Date.now();

  if (now - user.lastMessage < 60000) return;

  user.lastMessage = now;
  user.xp += Math.floor(Math.random() * 6) + 5;

  const nextLevel = Math.floor(0.1 * Math.sqrt(user.xp));

  if (nextLevel > user.level) {
    user.level = nextLevel;
    message.channel.send(
      `🎉 مبروك ${message.author}! وصلت للمستوى ${user.level} 👑`
    ).catch(() => {});
  }

  saveData();
});

client.on("interactionCreate", async interaction => {
  try {
    if (interaction.isButton()) {
      if (interaction.customId === "open_ticket") {
        const existing = interaction.guild.channels.cache.find(c =>
          c.name === `ticket-${interaction.user.id}`
        );

        if (existing) {
          return interaction.reply({
            content: `لديك تذكرة مفتوحة: ${existing}`,
            ephemeral: true
          });
        }

        const channel = await interaction.guild.channels.create({
          name: `ticket-${interaction.user.id}`,
          type: ChannelType.GuildText,
          permissionOverwrites: [
            {
              id: interaction.guild.roles.everyone.id,
              deny: [PermissionFlagsBits.ViewChannel]
            },
            {
              id: interaction.user.id,
              allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.ReadMessageHistory
              ]
            },
            {
              id: client.user.id,
              allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.ManageChannels
              ]
            }
          ]
        });

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId("close_ticket")
            .setLabel("إغلاق التذكرة")
            .setStyle(ButtonStyle.Danger)
        );

        await channel.send({
          content: `أهلًا ${interaction.user}، اكتب تفاصيل طلبك.`,
          components: [row]
        });

        return interaction.reply({
          content: `تم فتح تذكرتك: ${channel}`,
          ephemeral: true
        });
      }

      if (interaction.customId === "close_ticket") {
        if (!interaction.channel.name.startsWith("ticket-")) {
          return interaction.reply({
            content: "هذا الزر داخل التذكرة فقط.",
            ephemeral: true
          });
        }

        await interaction.reply("سيتم إغلاق التذكرة بعد 3 ثوانٍ.");
        setTimeout(() => {
          interaction.channel.delete().catch(() => {});
        }, 3000);
        return;
      }
    }

    if (!interaction.isChatInputCommand()) return;

    const { commandName, guild } = interaction;

    if (commandName === "ping") {
      return interaction.reply(`🏓 سرعة الملكي: ${client.ws.ping}ms`);
    }

    if (commandName === "server") {
      const embed = new EmbedBuilder()
        .setColor(0xD4AF37)
        .setTitle(`👑 ${guild.name}`)
        .setDescription(`👥 عدد الأعضاء: **${guild.memberCount}**`);

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (commandName === "help") {
      return interaction.reply({
        content: `👑 **أوامر بوت الملكي**
/ping • /server • /help
/welcome-set • /level • /leaderboard
/coinflip • /roll • /quiz
/ticket-panel • /ticket-close
/announce • /event • /clear
/timeout • /kick • /ban
/role-add • /role-remove`,
        ephemeral: true
      });
    }

    if (commandName === "welcome-set") {
      if (!isAdmin(interaction)) return adminOnly(interaction);

      const channel = interaction.options.getChannel("channel");
      guildData(guild.id).welcomeChannelId = channel.id;
      saveData();

      return interaction.reply({
        content: `✅ تم تحديد روم الترحيب: ${channel}`,
        ephemeral: true
      });
    }

    if (commandName === "level") {
      const target = interaction.options.getUser("member") || interaction.user;
      const data = userData(guild.id, target.id);

      return interaction.reply(
        `👑 مستوى ${target}: **${data.level}** | النقاط: **${data.xp} XP**`
      );
    }

    if (commandName === "leaderboard") {
      const top = Object.entries(db.users)
        .filter(([key]) => key.startsWith(`${guild.id}:`))
        .map(([key, value]) => ({
          id: key.split(":")[1],
          ...value
        }))
        .sort((a, b) => b.xp - a.xp)
        .slice(0, 10);

      const lines = top.length
        ? top.map((u, i) =>
            `**${i + 1}.** <@${u.id}> — مستوى ${u.level} (${u.xp} XP)`
          )
        : ["لا توجد نقاط بعد."];

      return interaction.reply({
        content: `🏆 **متصدرون الملكي**\n${lines.join("\n")}`
      });
    }

    if (commandName === "coinflip") {
      return interaction.reply(
        `🪙 النتيجة: **${Math.random() < 0.5 ? "صورة" : "كتابة"}**`
      );
    }

    if (commandName === "roll") {
      return interaction.reply(
        `🎲 نتيجتك: **${Math.floor(Math.random() * 6) + 1}**`
      );
    }

    if (commandName === "quiz") {
      const questions = [
        ["ما عاصمة المملكة العربية السعودية؟", "الرياض"],
        ["كم عدد أيام الأسبوع؟", "7"],
        ["ما الكوكب الأحمر؟", "المريخ"]
      ];

      const q = questions[Math.floor(Math.random() * questions.length)];

      return interaction.reply(
        `🧠 **سؤال الملكي:** ${q[0]}\nالإجابة: ||${q[1]}||`
      );
    }

    if (commandName === "ticket-panel") {
      if (!isAdmin(interaction)) return adminOnly(interaction);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("open_ticket")
          .setLabel("فتح تذكرة")
          .setEmoji("🎫")
          .setStyle(ButtonStyle.Primary)
      );

      const embed = new EmbedBuilder()
        .setColor(0xD4AF37)
        .setTitle("🎫 خدمة تذاكر الملكي")
        .setDescription("اضغط الزر أدناه لفتح تذكرة خاصة.");

      await interaction.channel.send({
        embeds: [embed],
        components: [row]
      });

      return interaction.reply({
        content: "✅ تم إنشاء لوحة التذاكر.",
        ephemeral: true
      });
    }

    if (commandName === "ticket-close") {
      if (!interaction.channel.name.startsWith("ticket-")) {
        return interaction.reply({
          content: "هذا الأمر داخل روم التذكرة فقط.",
          ephemeral: true
        });
      }

      await interaction.reply("سيتم إغلاق التذكرة بعد 3 ثوانٍ.");

      setTimeout(() => {
        interaction.channel.delete().catch(() => {});
      }, 3000);

      return;
    }

    if (commandName === "announce") {
      if (!isAdmin(interaction)) return adminOnly(interaction);

      const channel = interaction.options.getChannel("channel");
      const message = interaction.options.getString("message");

      const embed = new EmbedBuilder()
        .setColor(0xD4AF37)
        .setTitle("📢 إعلان الملكي")
        .setDescription(message)
        .setTimestamp();

      await channel.send({ embeds: [embed] });

      return interaction.reply({
        content: "✅ تم إرسال الإعلان.",
        ephemeral: true
      });
    }

    if (commandName === "event") {
      if (!isAdmin(interaction)) return adminOnly(interaction);

      const title = interaction.options.getString("title");
      const details = interaction.options.getString("details");
      const time = interaction.options.getString("time") || "يحدد لاحقًا";

      const embed = new EmbedBuilder()
        .setColor(0xD4AF37)
        .setTitle(`🎉 ${title}`)
        .setDescription(`${details}\n\n🕒 **الموعد:** ${time}`)
        .setFooter({ text: "فعاليات الملكي" })
        .setTimestamp();

      await interaction.channel.send({ embeds: [embed] });

      return interaction.reply({
        content: "✅ تم نشر الفعالية.",
        ephemeral: true
      });
    }

    if (commandName === "clear") {
      if (!interaction.memberPermissions.has(
        PermissionFlagsBits.ManageMessages
      )) {
        return interaction.reply({
          content: "❌ ما عندك صلاحية إدارة الرسائل.",
          ephemeral: true
        });
      }

      const amount = interaction.options.getInteger("number");

      await interaction.deferReply({ ephemeral: true });

      const deleted = await interaction.channel.bulkDelete(amount, true);

      return interaction.editReply(
        `✅ تم حذف ${deleted.size} رسالة.`
      );
    }

    if (commandName === "timeout") {
      const member = interaction.options.getMember("member");
      const minutes = interaction.options.getInteger("minutes");
      const reason = interaction.options.getString("reason") || "بدون سبب";

      if (!member) {
        return interaction.reply({
          content: "لم أجد العضو.",
          ephemeral: true
        });
      }

      await member.timeout(minutes * 60000, reason);

      return interaction.reply({
        content: `🔇 تم إسكات ${member.user.tag} لمدة ${minutes} دقيقة.`,
        ephemeral: true
      });
    }

    if (commandName === "kick" || commandName === "ban") {
      const member = interaction.options.getMember("member");
      const reason = interaction.options.getString("reason") || "بدون سبب";

      if (!member) {
        return interaction.reply({
          content: "لم أجد العضو.",
          ephemeral: true
        });
      }

      if (commandName === "kick") await member.kick(reason);
      else await member.ban({ reason });

      return interaction.reply({
        content: `✅ تم ${commandName === "kick" ? "طرد" : "حظر"} العضو ${member.user.tag}.`,
        ephemeral: true
      });
    }

    if (commandName === "role-add" || commandName === "role-remove") {
      const member = interaction.options.getMember("member");
      const role = interaction.options.getRole("role");

      if (!member) {
        return interaction.reply({
          content: "لم أجد العضو.",
          ephemeral: true
        });
      }

      if (
        role.managed ||
        role.position >= interaction.guild.members.me.roles.highest.position
      ) {
        return interaction.reply({
          content: "❌ لا أستطيع تعديل هذه الرتبة.",
          ephemeral: true
        });
      }

      if (commandName === "role-add") await member.roles.add(role);
      else await member.roles.remove(role);

      return interaction.reply({
        content: `✅ تم تحديث رتبة ${member}.`,
        ephemeral: true
      });
    }

  } catch (error) {
    console.error("Interaction error:", error);

    const message = "❌ حصل خطأ أثناء تنفيذ الأمر.";

    if (interaction.deferred || interaction.replied) {
      interaction.followUp({
        content: message,
        ephemeral: true
      }).catch(() => {});
    } else {
      interaction.reply({
        content: message,
        ephemeral: true
      }).catch(() => {});
    }
  }
});

client.login(TOKEN);
