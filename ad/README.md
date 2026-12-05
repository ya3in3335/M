# إعلان MED-K — 9:16 · 38 ث · 60fps

| المشهد | الإطارات | الفكرة |
|---|---|---|
| Hook | 0–360 | «تحب تشارجي…» ثم أسئلة تنفجر على الإيقاع: جواهر فري فاير؟ شدات ببجي؟ نتفليكس؟ حسابات وعملات؟ |
| Premise | 360–720 | «كلش في بلاصة وحدة» → ضربة الشعار (موجات + وميض + اهتزاز) → «سوق الخدمات الرقمية في الجزائر» |
| Proof | 720–1200 | لقطات حقيقية من التطبيق داخل هاتف ثلاثي الأبعاد: الأقسام ثم صفحة الباقات و«اكتب ID اللاعب» |
| Inventory | 1200–1560 | لوحة فاتحة بالأقسام الخمسة الحقيقية |
| Trust | 1560–1920 | بائعين معتمدين · إشعارات فورية · تخلّص بطريقتك |
| Lockup | 1920–2280 | الشعار + لمعة ضوء + MED-K × appnova + «حمّل التطبيق درك» |

- الإيقاع 120 BPM: كل مشهد يبدأ على بداية مازورة (120 إطار). كل الأرقام في `src/compositions/ad/spec.json`.
- الألوان من تطبيق MED-K نفسه؛ الخطوط: Reem Kufi (عناوين)، Cairo (نصوص، خط التطبيق)، Inter (لاتيني) — كلها OFL.
- الصوت مُولَّد بالكود (`tools/make_audio.py`): موسيقى A minor + مؤثرات؛ مواضعها في `audio-cues.json` ويقرؤها Remotion والمُصيِّر معاً.
- التعليق الصوتي: Fish Audio (صوت «DZ» الجزائري للإعلانات، نموذج s2.1-pro-free) بالدارجة، جملة لكل مشهد (`public/audio/vo1..6.wav`، النص في `tools/vo-lines.tsv`). بدون موسيقى: كلام + مؤثرات حركة فقط (hit، pop، swish، shimmer، impact، riser، chime)، كل مؤثر على حركته. الصوت مضبوط على -14 LUFS.

## التصيير
- Remotion: `npx remotion render src/index.ts MedkAd out/final_advertisement.mp4`
- بدون إنترنت: `node tools/build.mjs && node tools/render.mjs` (Playwright + ffmpeg). `tools/remotion-shim.tsx` يحاكي جزء Remotion المستعمل فقط؛ `src/` لا يستورد أي شيء من `tools/`.

## إعلان البائعين — `MedkSellersAd` · 30 ث

| المشهد | الإطارات | الفكرة |
|---|---|---|
| Hook | 0–360 | رسائل الزبائن تتراكم (+99) — «مازال تبيع في الميساجات؟» |
| Pivot | 360–600 | «خلاص!» ثم الشعار — «ولّي بائع في MED-K» |
| Products | 600–960 | لوحة المنتجات الحقيقية للبائع: باكاجات أو بالكمية |
| Payments | 960–1320 | «الدراهم يدخلو ليك نيشان»: بريدي موب · CCP · RedotPay |
| Notify | 1320–1560 | إشعار «طلب جديد» + محادثة مع الزبون |
| Lockup | 1560–1800 | MED-K × appnova · «للبائعين الموثوقين فقط — بدعوة من الإدارة» · «راسلنا وولّي بائع» |

الصوت: Fish Audio «DZ» (`public/audio/svo1..6.wav`، النص في `tools/vo-lines-sellers.tsv`)، بدون موسيقى.
التصيير: `node tools/build.mjs && node tools/render.mjs --comp sellers` — أو `npx remotion render src/index.ts MedkSellersAd`.

## خمس فيديوهات قصيرة — `MedkPromo1..5` (13–16 ث)

محرّك واحد (`Promo.tsx`) يقرأ `promos.json`: كل «مشهد» (كلمات، شعار، هاتف، بطاقات، قائمة، محادثة، مراحل، إشعار، خاتمة) يبدأ على كلمة من التعليق الصوتي (توقيتات الكلمات من ElevenLabs). المؤثرات الصوتية تُستنتج تلقائياً من المشاهد.

| # | الموضوع | الصوت |
|---|---|---|
| 1 | شحن الألعاب (فري فاير، ببجي، الباكاجات، ID اللاعب) | ElevenLabs «Tariq» — `public/audio/promo/vo1.wav` |
| 2 | الاشتراكات (Netflix، YouTube، Spotify) | vo2 |
| 3 | الأمان (بائعين معتمدين، الوصل، تتبّع الطلب) | vo3 |
| 4 | للبائعين (متجرك الخاص، الدفع المباشر، الإشعارات) | vo4 |
| 5 | العلامة (كل الخدمات + appnova) | vo5 |

التصيير: `node tools/build.mjs && node tools/render.mjs --comp promo --i 0` (0..4) — أو `npx remotion render src/index.ts MedkPromo1`.
