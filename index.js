try {
  require('dotenv').config();
} catch (_) {}

const {
  Client,
  Events,
  GatewayIntentBits,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  REST,
  Routes,
  SlashCommandBuilder,
} = require('discord.js');

const { DISCORD_TOKEN, CLIENT_ID, GUILD_ID } = process.env;

if (!DISCORD_TOKEN || !CLIENT_ID) {
  console.error('❌ تأكد من وجود DISCORD_TOKEN و CLIENT_ID في إعدادات البيئة (Settings).');
  process.exit(1);
}

const ROLES_CONFIG = [
  { key: 'founder', name: '👑 مؤسس', color: 0xfacc15, hoist: true, permissions: [PermissionFlagsBits.Administrator] },
  { key: 'admin', name: '🛡️ إدارة عليا', color: 0xe11d48, hoist: true, permissions: [PermissionFlagsBits.Administrator] },
  {
    key: 'mod',
    name: '⚔️ مشرف',
    color: 0x2563eb,
    hoist: true,
    permissions: [
      PermissionFlagsBits.KickMembers,
      PermissionFlagsBits.BanMembers,
      PermissionFlagsBits.ManageMessages,
      PermissionFlagsBits.ManageChannels,
    ],
  },
  { key: 'vip', name: '💎 خاص', color: 0xa855f7, hoist: true, permissions: [] },
  { key: 'fps', name: '🔫 شوترات', color: 0xef4444, hoist: false, permissions: [] },
  { key: 'coop', name: '🤝 تعاوني', color: 0x10b981, hoist: false, permissions: [] },
  { key: 'member', name: '🎮 لاعب', color: 0x6b7280, hoist: false, permissions: [] },
];

const MUSIC_PRESETS = {
  chill: { title: '🎧 هدوء وتركيز', note: 'مناسب للجلسات الطويلة والتختيم' },
  gaming: { title: '⚡ حماس ألعاب', note: 'مناسب للشوترات والرانكد' },
  lofi: { title: '🌙 لوفي ليلي', note: 'مناسب للدردشة المتأخرة' },
};

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

const commands = [
  new SlashCommandBuilder()
    .setName('بناء-من-الصفر')
    .setDescription('مسح الرومات والرتب القديمة وبناء سيرفر ألعاب من الصفر (بدون تغيير الاسم أو الصورة)')
    .addStringOption((o) =>
      o
        .setName('تأكيد')
        .setDescription('اختر نعم لتأكيد إعادة البناء')
        .setRequired(true)
        .addChoices(
          { name: 'نعم - امسح وابنِ من الصفر', value: 'yes' },
          { name: 'إلغاء', value: 'no' }
        )
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  new SlashCommandBuilder()
    .setName('روم')
    .setDescription('إنشاء روم كتابي أو صوتي داخل قسم تختاره')
    .addStringOption((o) => o.setName('الاسم').setDescription('اسم الروم').setRequired(true))
    .addStringOption((o) =>
      o
        .setName('النوع')
        .setDescription('كتابي أو صوتي')
        .setRequired(true)
        .addChoices(
          { name: 'كتابي', value: 'text' },
          { name: 'صوتي', value: 'voice' }
        )
    )
    .addChannelOption((o) =>
      o
        .setName('القسم')
        .setDescription('القسم الذي يوضع فيه الروم')
        .addChannelTypes(ChannelType.GuildCategory)
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  new SlashCommandBuilder()
    .setName('روم-خاص')
    .setDescription('إنشاء روم خاص لا تدخله إلا رتبة محددة')
    .addStringOption((o) => o.setName('الاسم').setDescription('اسم الروم').setRequired(true))
    .addRoleOption((o) => o.setName('الرتبة').setDescription('الرتبة المسموحة').setRequired(true))
    .addStringOption((o) =>
      o
        .setName('النوع')
        .setDescription('كتابي أو صوتي')
        .setRequired(true)
        .addChoices(
          { name: 'كتابي', value: 'text' },
          { name: 'صوتي', value: 'voice' }
        )
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  new SlashCommandBuilder()
    .setName('قرعة')
    .setDescription('اختيار فائز أو رقم عشوائي للألعاب')
    .addIntegerOption((o) =>
      o.setName('الحد-الأقصى').setDescription('رقم من 1 إلى الحد الأقصى').setMinValue(2).setMaxValue(10000).setRequired(false)
    )
    .addStringOption((o) => o.setName('خيارات').setDescription('أسماء مفصولة بفاصلة مثال: أحمد, سارة, خالد').setRequired(false)),

  new SlashCommandBuilder()
    .setName('حجرة-ورقة-مقص')
    .setDescription('العب حجرة ورقة مقص مع البوت')
    .addStringOption((o) =>
      o
        .setName('اختيارك')
        .setDescription('اختر')
        .setRequired(true)
        .addChoices(
          { name: 'حجرة 🪨', value: 'rock' },
          { name: 'ورقة 📄', value: 'paper' },
          { name: 'مقص ✂️', value: 'scissors' }
        )
    ),

  new SlashCommandBuilder()
    .setName('فريق')
    .setDescription('توزيع لاعبين على فرق للألعاب')
    .addStringOption((o) =>
      o.setName('اللاعبون').setDescription('أسماء مفصولة بفاصلة').setRequired(true)
    )
    .addIntegerOption((o) =>
      o.setName('عدد-الفرق').setDescription('عدد الفرق').setMinValue(2).setMaxValue(8).setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName('موسيقى')
    .setDescription('بطاقة تشغيل/قائمة موسيقى للجلسات')
    .addStringOption((o) =>
      o
        .setName('المود')
        .setDescription('نوع الجلسة')
        .setRequired(true)
        .addChoices(
          { name: 'هدوء وتركيز', value: 'chill' },
          { name: 'حماس ألعاب', value: 'gaming' },
          { name: 'لوفي ليلي', value: 'lofi' }
        )
    )
    .addStringOption((o) => o.setName('رابط').setDescription('رابط مقطع أو قائمة تشغيل (اختياري)').setRequired(false)),
].map((cmd) => cmd.toJSON());

async function wipeGuildStructure(guild, botMember) {
  const channels = await guild.channels.fetch().catch(() => guild.channels.cache);
  for (const [, channel] of channels) {
    if (channel) {
      await channel.delete('إعادة بناء سيرفر ألعاب من الصفر').catch(() => null);
    }
  }

  const roles = await guild.roles.fetch().catch(() => guild.roles.cache);
  const botHighestPos = botMember?.roles?.highest?.position ?? 0;

  for (const [, role] of roles) {
    if (!role) continue;
    if (role.id === guild.roles.everyone.id) continue;
    if (role.managed) continue;
    if (role.position >= botHighestPos) continue;
    await role.delete('إعادة بناء سيرفر ألعاب من الصفر').catch(() => null);
  }
}

async function createPrivateRoom(guild, name, roleId, kind) {
  const isVoice = kind === 'voice';
  return guild.channels.create({
    name,
    type: isVoice ? ChannelType.GuildVoice : ChannelType.GuildText,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
      {
        id: roleId,
        allow: isVoice
          ? [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak]
          : [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
      },
    ],
  });
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

client.once(Events.ClientReady, async (readyClient) => {
  console.log(`✅ تم تشغيل البوت: ${readyClient.user.tag}`);
  try {
    const rest = new REST({ version: '10' }).setToken(DISCORD_TOKEN);
    if (GUILD_ID) {
      await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
      console.log('✅ تم تسجيل أوامر السيرفر بنجاح.');
    } else {
      await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
      console.log('✅ تم تسجيل الأوامر العامة (قد يستغرق ظهورها في ديسكورد بضع دقائق).');
    }
  } catch (error) {
    console.error('❌ خطأ أثناء تسجيل الأوامر:', error);
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (interaction.isButton() && interaction.customId.startsWith('music_')) {
    const action = interaction.customId.replace('music_', '');
    const labels = {
      play: '▶️ تم تسجيل طلب التشغيل في الجلسة.',
      skip: '⏭️ تم طلب تخطي المقطع.',
      stop: '⏹️ تم إيقاف بطاقة الجلسة.',
    };
    return interaction.reply({ content: labels[action] || 'تم.', flags: MessageFlags.Ephemeral });
  }

  if (!interaction.isChatInputCommand() || !interaction.guild) return;
  const guild = interaction.guild;

  if (interaction.commandName === 'بناء-من-الصفر') {
    const confirm = interaction.options.getString('تأكيد', true);
    if (confirm !== 'yes') {
      return interaction.reply({ content: 'تم إلغاء العملية؛ لم يتم تعديل أي شيء.', flags: MessageFlags.Ephemeral });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      const botMember = guild.members.me ?? (await guild.members.fetchMe().catch(() => null));
      if (!botMember?.permissions.has(PermissionFlagsBits.Administrator)) {
        return interaction.editReply('❌ يجب أن يملك البوت صلاحية Administrator قبل البناء من الصفر.');
      }

      await wipeGuildStructure(guild, botMember);

      const rolesMap = {};
      for (const cfg of ROLES_CONFIG) {
        rolesMap[cfg.key] = await guild.roles.create({
          name: cfg.name,
          color: cfg.color,
          hoist: cfg.hoist,
          permissions: cfg.permissions,
        });
      }

      const basePos = Math.max(1, botMember.roles.highest.position - 1);
      await guild.roles
        .setPositions(
          ROLES_CONFIG.map((cfg, idx) => ({
            role: rolesMap[cfg.key].id,
            position: Math.max(1, basePos - idx),
          }))
        )
        .catch(() => null);

      const infoCat = await guild.channels.create({ name: '📌 المعلومات', type: ChannelType.GuildCategory });
      for (const n of ['الترحيب', 'القوانين', 'البطولات-والأخبار']) {
        await guild.channels.create({
          name: n,
          type: ChannelType.GuildText,
          parent: infoCat.id,
          permissionOverwrites: [{ id: guild.roles.everyone.id, deny: [PermissionFlagsBits.SendMessages] }],
        });
      }

      const gamesCat = await guild.channels.create({ name: '🎮 الألعاب', type: ChannelType.GuildCategory });
      for (const n of ['شات-الألعاب', 'البحث-عن-تيم', 'كليبات-ولقطات', 'تختيم-قصص', 'بناء-وتصميم']) {
        await guild.channels.create({ name: n, type: ChannelType.GuildText, parent: gamesCat.id });
      }
      for (const v of [
        { name: 'سكواد-1', userLimit: 4 },
        { name: 'سكواد-2', userLimit: 4 },
        { name: 'سكواد-3', userLimit: 4 },
        { name: 'تعاوني-صوتي', userLimit: 8 },
        { name: 'تختيم-صوتي', userLimit: 6 },
      ]) {
        await guild.channels.create({
          name: v.name,
          type: ChannelType.GuildVoice,
          parent: gamesCat.id,
          userLimit: v.userLimit,
        });
      }

      const mediaCat = await guild.channels.create({ name: '🎵 الترفيه والموسيقى', type: ChannelType.GuildCategory });
      await guild.channels.create({ name: 'طلبات-الموسيقى', type: ChannelType.GuildText, parent: mediaCat.id });
      await guild.channels.create({ name: 'صوتي-موسيقى', type: ChannelType.GuildVoice, parent: mediaCat.id });

      const vipCat = await guild.channels.create({
        name: '💎 القسم الخاص',
        type: ChannelType.GuildCategory,
        permissionOverwrites: [
          { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
          { id: rolesMap.founder.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect] },
          { id: rolesMap.admin.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect] },
          { id: rolesMap.mod.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect] },
          { id: rolesMap.vip.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect] },
        ],
      });
      await guild.channels.create({ name: 'مجلس-الخاص', type: ChannelType.GuildText, parent: vipCat.id });
      await guild.channels.create({ name: 'روم-خاص-صوتي', type: ChannelType.GuildVoice, parent: vipCat.id });

      const staffCat = await guild.channels.create({
        name: '🛡️ الإدارة',
        type: ChannelType.GuildCategory,
        permissionOverwrites: [
          { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
          { id: rolesMap.founder.id, allow: [PermissionFlagsBits.ViewChannel] },
          { id: rolesMap.admin.id, allow: [PermissionFlagsBits.ViewChannel] },
          { id: rolesMap.mod.id, allow: [PermissionFlagsBits.ViewChannel] },
        ],
      });
      await guild.channels.create({ name: 'الدعم-والتذاكر', type: ChannelType.GuildText, parent: staffCat.id });
      await guild.channels.create({ name: 'سجل-الإدارة', type: ChannelType.GuildText, parent: staffCat.id });

      return interaction.editReply('✅ تم بناء السيرفر بالرتب والرومات والألعاب والموسيقى والقسم الخاص (بدون تغيير الاسم أو الصورة).');
    } catch (error) {
      console.error('❌ خطأ أثناء البناء من الصفر:', error);
      return interaction.editReply('❌ تعذر إكمال البناء. تأكد أن رتبة البوت أعلى من الرتب ومعه صلاحية Administrator.');
    }
  }

  if (interaction.commandName === 'روم') {
    const name = interaction.options.getString('الاسم', true);
    const kind = interaction.options.getString('النوع', true);
    const parent = interaction.options.getChannel('القسم');

    try {
      const channel = await guild.channels.create({
        name,
        type: kind === 'voice' ? ChannelType.GuildVoice : ChannelType.GuildText,
        parent: parent?.id,
      });
      return interaction.reply({ content: `✅ تم إنشاء الروم ${channel}.`, flags: MessageFlags.Ephemeral });
    } catch (error) {
      console.error('❌ خطأ أثناء إنشاء الروم:', error);
      return interaction.reply({ content: '❌ تعذر إنشاء الروم. تأكد من صلاحية Manage Channels.', flags: MessageFlags.Ephemeral });
    }
  }

  if (interaction.commandName === 'روم-خاص') {
    const name = interaction.options.getString('الاسم', true);
    const role = interaction.options.getRole('الرتبة', true);
    const kind = interaction.options.getString('النوع', true);

    try {
      const channel = await createPrivateRoom(guild, name, role.id, kind);
      return interaction.reply({
        content: `🔒 تم إنشاء الروم الخاص ${channel} لرتبة **${role.name}**.`,
        flags: MessageFlags.Ephemeral,
      });
    } catch (error) {
      console.error('❌ خطأ أثناء إنشاء الروم الخاص:', error);
      return interaction.reply({ content: '❌ تعذر إنشاء الروم الخاص. تأكد من صلاحية Manage Channels.', flags: MessageFlags.Ephemeral });
    }
  }

  if (interaction.commandName === 'قرعة') {
    const optionsText = interaction.options.getString('خيارات');
    if (optionsText) {
      const list = optionsText.split(',').map((s) => s.trim()).filter(Boolean);
      if (list.length < 2) {
        return interaction.reply({ content: 'اكتب خيارين على الأقل مفصولة بفاصلة.', flags: MessageFlags.Ephemeral });
      }
      const winner = list[Math.floor(Math.random() * list.length)];
      return interaction.reply(`🎉 الفائز في القرعة: **${winner}**`);
    }
    const max = interaction.options.getInteger('الحد-الأقصى') ?? 100;
    const pick = Math.floor(Math.random() * max) + 1;
    return interaction.reply(`🎲 الرقم المختار: **${pick}** (من 1 إلى ${max})`);
  }

  if (interaction.commandName === 'حجرة-ورقة-مقص') {
    const userChoice = interaction.options.getString('اختيارك', true);
    const choices = ['rock', 'paper', 'scissors'];
    const botChoice = choices[Math.floor(Math.random() * choices.length)];
    const ar = { rock: 'حجرة 🪨', paper: 'ورقة 📄', scissors: 'مقص ✂️' };

    let result = 'تعادل!';
    if (
      (userChoice === 'rock' && botChoice === 'scissors') ||
      (userChoice === 'paper' && botChoice === 'rock') ||
      (userChoice === 'scissors' && botChoice === 'paper')
    ) {
      result = 'أنت الفائز! 🏆';
    } else if (userChoice !== botChoice) {
      result = 'فاز البوت! 🤖';
    }

    return interaction.reply(`اختيارك: **${ar[userChoice]}** | اختيار البوت: **${ar[botChoice]}**\nالنتيجة: **${result}**`);
  }

  if (interaction.commandName === 'فريق') {
    const raw = interaction.options.getString('اللاعبون', true);
    const players = shuffle(raw.split(',').map((s) => s.trim()).filter(Boolean));
    const teamCount = Math.min(interaction.options.getInteger('عدد-الفرق') ?? 2, Math.max(2, players.length));

    if (players.length < 2) {
      return interaction.reply({ content: 'أدخل لاعبين على الأقل مفصولة بفاصلة.', flags: MessageFlags.Ephemeral });
    }

    const teams = Array.from({ length: teamCount }, () => []);
    players.forEach((p, idx) => teams[idx % teamCount].push(p));

    const embed = new EmbedBuilder()
      .setTitle('⚔️ توزيع الفرق')
      .setColor(0x10b981)
      .addFields(
        teams.map((members, i) => ({
          name: `فريق ${i + 1}`,
          value: members.length ? members.join('\n') : '—',
          inline: true,
        }))
      );

    return interaction.reply({ embeds: [embed] });
  }

  if (interaction.commandName === 'موسيقى') {
    const mode = interaction.options.getString('المود', true);
    const link = interaction.options.getString('رابط');
    const preset = MUSIC_PRESETS[mode] || MUSIC_PRESETS.chill;

    const embed = new EmbedBuilder()
      .setTitle(preset.title)
      .setDescription(`${preset.note}${link ? `\n🔗 ${link}` : ''}`)
      .setColor(0x2563eb);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('music_play').setLabel('تشغيل').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('music_skip').setLabel('تخطي').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('music_stop').setLabel('إيقاف').setStyle(ButtonStyle.Danger)
    );

    return interaction.reply({ embeds: [embed], components: [row] });
  }
});

client.login(DISCORD_TOKEN);
