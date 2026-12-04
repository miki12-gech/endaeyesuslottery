# እንዳ ኢየሱስ ግቢ ጉባኤ — ቋሚ ዲጂታል ሎተሪ ሲስተም (Permanent Multi-Lottery CMS)

ሙሉ በሙሉ በ**0 ብር ወጪ** (Next.js + Neon PostgreSQL + Telegram Bot + Vercel) የሚሰራ፣ ሁሉም የሎተሪ መረጃዎች፣ ሽልማቶች፣ የባንክ/ቴሌብር አካውንቶች እና ስልክ ቁጥሮች ከ**Admin Dashboard** የሚተዳደሩበት ዘመናዊ የሎተሪ ዌብሳይት።

---

## በ Antigravity IDE እንዴት እንደሚከፍቱት እና እንደሚያስጀምሩት

1. **ZIP ፋይሉን Extract ያድርጉ** እና `enda-eyesus-lottery` የሚለውን ፎልደር በ **Antigravity IDE** ይክፈቱ።
2. **`.env.local` ፋይል** ቀድሞውኑ በሰጡት Neon Database URL እና Telegram Bot Token ተሞልቶ ተዘጋጅቷል።
3. በAntigravity IDE **Terminal** ውስጥ እነዚህን 3 ትዕዛዞች በቅደም ተከተል Run ያድርጉ፦

```bash
npm install
npm run db:init
npm run dev
```

4. አሁን Browser ይክፈቱ፦
   - **ዋናው ዌብሳይት:** `http://localhost:3000`
   - **የአድሚን ገጽ (Admin CMS):** `http://localhost:3000/admin`
   - **የመጀመሪያ የአድሚን የይለፍ ቃል:** `admin1234` *(ከገቡ በኋላ ቅንብሮች/Settings ውስጥ መቀየር ይችላሉ)*

---

## በAdmin ገጽ ውስጥ ምን ምን ማድረግ ይቻላል?

- **ሎተሪዎችን ማስተዳደር፦** አዲስ ሎተሪ መፍጠር፣ መሰየም/ማስተካከል፣ ዋጋ/ግብ/የዕጣ ቀን መወሰን፣ መደምሰስ፣ ሽልማቶችን መጨመር/መሰረዝ፣ እና በዕጣ ቀን በ**Random Draw** አሸናፊዎችን አውጥቶ በዌብሳይቱ ላይ መለጠፍ።
- **ባንክ እና ቴሌብር፦** የCBE፣ ቴሌብር፣ አቢሲኒያ፣ ወጋገን ወዘተ አካውንቶችን መጨመር፣ ማስተካከል፣ መደበቅ ወይም መሰረዝ።
- **ትዕዛዞች እና ደረሰኞች፦** የተላኩ ደረሰኞችን ማየት፣ በአንድ ንክኪ **ማጽደቅ / ውድቅ ማድረግ**፣ የወረቀት ትኬቶችን መመዝገብ፣ በስልክ ቀጥታ **SMS** መላክ እና ሁሉንም ትኬቶች በ**Excel/CSV** ማውረድ።
- **ቅንብሮች፦** የግቢ ጉባኤውን ስም፣ መፈክር፣ ስልክ ቁጥሮች፣ የቴሌግራም ቻናል እና የኮሚቴውን ቴሌግራም ግሩፕ Chat ID ማስገባት።

---

## ወደ Vercel (ነጻ Hosting) መስቀል እና Telegram Bot ማገናኘት

1. ፕሮጀክቱን ወደ GitHub (Private Repo) Push ያድርጉ *(ማሳሰቢያ: `.env.local` በ`.gitignore` ስለተከለከለ ወደ GitHub አይወጣም)*።
2. [Vercel](https://vercel.com) ላይ Import ያድርጉ እና በ`.env.local` ውስጥ ያሉትን Environment Variables ወደ Vercel Settings -> Environment Variables ያስገቡ።
3. Deploy እንደሆነ፣ `@endaeyesuslottery_bot`ን ወደ ኮሚቴው **Private Telegram Group** ጨምረው **Admin** ያድርጉት።
4. የእርስዎን Vercel አድራሻ (`https://your-app.vercel.app`) በ`/admin` -> **ቅንብሮች** -> **Telegram Bot Webhook ማገናኛ** ውስጥ አስገብተው **Webhook አገናኝ** ቁልፍን አንድ ጊዜ ይጫኑ።
5. አሁን በቴሌግራም ግሩፑ ውስጥ `/chatid` ብለው ሲጽፉ ቦቱ የግሩፑን `Chat ID` (`-100...`) ይሰጥዎታል። ያንን ቁጥር `/admin` -> **ቅንብሮች** ውስጥ ሲያስቀምጡ፣ ማንኛውም አዲስ ደረሰኝ በቀጥታ ከ **«✅ አጽድቅ / ❌ ውድቅ»** ቁልፎች ጋር ወደ ግሩፑ ይላካል!
