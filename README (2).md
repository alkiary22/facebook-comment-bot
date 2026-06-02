# 🤖 Facebook Comment Auto-Reply Bot

بوت يرد تلقائياً على كل تعليق يصير على صفحتك بالفيسبوك، بالإنجليزي.
يشتغل بالذكاء الاصطناعي (OpenAI) أو بقوالب جاهزة، وينشر على **Render** مجاناً.

---

## ✨ المميزات

- ✅ يرد على **كل تعليق** أوتوماتيك (إنجليزي)
- 🤖 ذكاء اصطناعي ذكي (يفهم التعليق ويرد بسياق) — اختياري
- 📝 قوالب جاهزة كـ fallback (مجاني، بدون API)
- 🚫 ما يرد على تعليقاته هو (إلا لو فعّلت الخيار)
- 🚫 ما يرد مرتين على نفس التعليق (يحفظ الـ IDs)
- 🪵 يحفظ الردود على disk عشان ما تضيع بعد restart
- ⚡ يرد بـ ack فوري (200) لتجنب retries من فيسبوك
- 🔌 سهل التركيب على Render (free/starter)

---

## 🏗️ بنية المشروع

```
facebook-comment-bot/
├── index.js              # Server entry
├── src/
│   ├── config.js         # Env vars
│   ├── webhook.js        # Facebook webhook (verify + receive)
│   ├── store.js          # Storage + Graph API client
│   └── reply.js          # AI + template reply engine
├── data/                 # Auto-created, stores replied comment IDs
├── .env.example          # Environment template
├── render.yaml           # Render deployment config
├── package.json
└── README.md
```

---

## 🚀 خطوات التركيب (3 مراحل)

### المرحلة 1️⃣ — أنشئ Facebook App واحصل على Tokens

#### 1. أنشئ Facebook App
1. روح [developers.facebook.com](https://developers.facebook.com) → **My Apps** → **Create App**
2. اختر **Other** → **Next** → **Business** (أو Other، كله يصير)
3. سمّيه مثلاً `Comment Bot`، أكمل الإنشاء

#### 2. أضف Webhooks product
1. من القائمة اليسار → **Add Product** → **Webhooks** → **Set Up**
2. اختر **Page** → **Subscribe to this object**
3. في **Callback URL** حط: `https://<اسم-مشروعك-على-render>.onrender.com/webhook`
   - ⚠️  مؤقتاً: حط `https://example.com/webhook`، نعدّله بعد ما ننشر على Render
4. في **Verify Token** حط نفس الستring اللي بتحطه في `VERIFY_TOKEN` بعدين (مثلاً `my_secret_bot_token_2026`)
5. **Subscribe** للأحداث التالية:
   - `feed` ← **مهم جداً** هذا اللي يجيب التعليقات

#### 3. احصل على Page Access Token
1. من القائمة → **Tools** → **Graph API Explorer**
2. فوق يمين: اختر تطبيقك
3. في **User or Page** → اختر صفحتك (أو اختر User وامنح صلاحيات)
4. في **Permissions** فعّل:
   - `pages_show_list`
   - `pages_read_engagement`
   - `pages_manage_engagement`
5. اضغط **Generate Access Token** → وافق على كل الأذونات
6. **انسخ الـ Token** (طويل، يبدأ بـ `EAA...`)

> 💡 الـ token اللي طلع قصير العمر. نحوّله لـ long-lived:

```bash
curl -X GET "https://graph.facebook.com/v19.0/oauth/access_token?grant_type=fb_exchange_token&client_id=YOUR_APP_ID&client_secret=YOUR_APP_SECRET&fb_exchange_token=SHORT_LIVED_TOKEN"
```

الـ response فيه `access_token` طويل العمر (60 يوم).

#### 4. احصل على Page ID
- روح لصفحتك على فيسبوك → **About** → **Page Transparency** → انسخ **Page ID**

---

### المرحلة 2️⃣ — ارفع الكود على GitHub

1. أنشئ repo جديد على GitHub (private مثلاً)
2. ارفع كل ملفات المشروع:
   ```bash
   cd facebook-comment-bot
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USER/YOUR_REPO.git
   git push -u origin main
   ```

---

### المرحلة 3️⃣ — انشر على Render

#### 1. أنشئ Web Service
1. روح [render.com](https://render.com) → **New +** → **Web Service**
2. اربط GitHub واختر الـ repo
3. Render يكتشف `render.yaml` تلقائياً ويقرأ الإعدادات
4. **أو** عبيها يدوي:
   - **Environment:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** Free (يكفي للتجربة) أو Starter ($7/شهر — موصى به)

#### 2. أضف Environment Variables
في **Environment** → **Add Environment Variable**:

| Key | Value |
|-----|-------|
| `VERIFY_TOKEN` | نفس الستring اللي حطيته في Facebook (مثلاً `my_secret_bot_token_2026`) |
| `PAGE_ID` | رقم الـ Page ID |
| `PAGE_ACCESS_TOKEN` | الـ long-lived token |
| `OPENAI_API_KEY` | (اختياري) من platform.openai.com |
| `OPENAI_MODEL` | `gpt-4o-mini` |
| `REPLY_TO_OWN_COMMENTS` | `false` |

#### 3. اضغط **Create Web Service**
انتظر 2-3 دقائق لين يصير الـ deploy. تحت بيظهر لك URL مثل:
```
https://facebook-comment-bot-xxxx.onrender.com
```

#### 4. اختبر الـ endpoint
افتح في المتصفح:
```
https://facebook-comment-bot-xxxx.onrender.com/
```
لازم تشوف JSON يقول `status: ok`.

#### 5. حدّث Webhook URL في Facebook
1. ارجع لـ Facebook App → **Webhooks** → **Page**
2. غيّر **Callback URL** إلى:
   ```
   https://facebook-comment-bot-xxxx.onrender.com/webhook
   ```
3. اضغط **Test** → لازم يطلع ✅ Verified

---

## ✅ اختبار البوت

1. روح لصفحتك
2. اكتب تعليق على أي بوست (من حساب ثاني أو اطلب من صديقك)
3. خلال ثوانٍ، البوت يرد

تابع اللوق في Render Dashboard → **Logs** tab.

---

## 🛠️ تخصيصات

### تغيير أسلوب الرد
عدّل `BOT_PERSONALITY` في Environment Variables:
```
BOT_PERSONALITY=You are a witty, sarcastic brand voice. Reply in English, keep it short and punchy.
```

### رد على كل تعليق بما فيه ردود الصفحة نفسها
غيّر `REPLY_TO_OWN_COMMENTS` إلى `true`.

### استخدام Groq (بديل مجاني لـ OpenAI)
1. عدّل `src/reply.js`:
   ```js
   const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
     // ...
     headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
   });
   ```
2. استخدم `llama-3.1-70b-versatile` أو `mixtral-8x7b-32768`

### منع الرد على بوستات معينة
عدّل `src/webhook.js` وأضف فلتر على `postId`:
```js
const ignoredPosts = new Set(['POST_ID_1', 'POST_ID_2']);
if (ignoredPosts.has(postId)) continue;
```

---

## 💰 التكلفة

- **Render Free plan:** مجاني، لكن السيرفر يوقف بعد 15 دقيقة بدون activity. للتجربة OK.
- **Render Starter plan:** $7/شهر، شغّال 24/7 ← **موصى به للإنتاج**
- **OpenAI API:** gpt-4o-mini تقريباً $0.15 لكل مليون input token. كل رد يكلف ~$0.0001
- **بدون OpenAI:** مجاني تماماً (قوالب)

---

## ⚠️ ملاحظات مهمة

1. **Page Access Token ينتهي** — long-lived tokens تدوم 60 يوم. حط reminder لتجديده.
2. **سياسة فيسبوك** — التأكد إن البوت ما يخرق قوانين المنصة (سبام، كلام مسيء...).
3. **Rate limits** — فيسبوك يسمح بـ 200 طلب/ساعة لكل page. البوت عادي ما يوصل لهالحد.
4. **Persistent disk** — في Render Free، الـ disk يطير مع كل deploy. لو تبي تحفظ الـ replied.json، فعّل Persistent Disk ($1/شهر) أو استخدم DB (MongoDB Atlas مجاني).

---

## 🆘 حل المشاكل

| المشكلة | الحل |
|---------|------|
| Webhook verification fails | تأكد `VERIFY_TOKEN` متطابق في الكود والـ Facebook App |
| `(#100) Missing permission` | تأكد الـ token فيه `pages_manage_engagement` |
| `Invalid OAuth access token` | جدد الـ long-lived token |
| ما يرد على التعليقات | تأكد `feed` subscribed في Webhooks، وأن الـ Page معمول له Subscribe في الـ App |
| Render السيرفر يوقف | ارفع للخطة Starter أو فعّل health check (موجود في render.yaml) |

---

## 📄 الترخيص

MIT — استخدمه، عدّل، انشر، بيع، أي شي.
