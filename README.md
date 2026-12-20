
# بوت الملكي 👑

## التشغيل
1. ارفع `index.js` و`package.json` إلى جذر مستودع GitHub.
2. في FadeHost أضف متغيري البيئة:
   - `DISCORD_TOKEN` = توكن البوت (سري، لا تشاركه).
   - `CLIENT_ID` = Application ID من Discord Developer Portal.
3. اجعل أمر التشغيل `npm start` إن طلبت الاستضافة ذلك.
4. نفّذ Redeploy وانتظر ظهور Running.

## الصلاحيات والـ Intents
فعّل في Discord Developer Portal:
- Server Members Intent
- Message Content Intent

امنح البوت الصلاحيات اللازمة في السيرفر، وارفع رتبة البوت فوق الرتب التي سيُديرها.
الأوامر الإدارية تحتاج صلاحيات Discord المناسبة.

## أوامر
`/ping`, `/server`, `/help`, `/welcome-set`, `/level`, `/leaderboard`,
`/coinflip`, `/roll`, `/quiz`, `/ticket-panel`, `/ticket-close`,
`/announce`, `/event`, `/clear`, `/timeout`, `/kick`, `/ban`,
`/role-add`, `/role-remove`.

## ملاحظات مهمة
- هذا إصدار أولي شامل للميزات النصية والإدارية الأساسية. جرّبه في سيرفر خاص أولًا.
- بيانات المستويات وإعداد روم الترحيب تُحفظ في `data.json` داخل بيئة الاستضافة. إذا كانت الاستضافة لا تحفظ الملفات بين عمليات النشر فقد تحتاج قاعدة بيانات دائمة.
- الموسيقى غير مفعّلة في هذا الإصدار؛ تحتاج خادم صوت خارجي (مثل Lavalink) ومصدر بث متوافق، وقد لا تسمح الاستضافة الحالية بتشغيله مجانًا.
- أمر `/quiz` يعرض الإجابة مخفية في نفس الرسالة حاليًا؛ يمكن تطويره لاحقًا إلى لعبة تفاعلية.
