# Paper2Audio & Whiteboard Studio — نسخة الويب (GitHub Pages)

هذه النسخة مقسّمة ومنظّفة من الملف الواحد لتعمل كموقع ويب ثابت (**Static Web App**) على **GitHub Pages** مجاناً، مع الحفاظ الكامل على نفس جودة توليد المشاهد وإخراج Gemini (`AIDirectorV3` / `ArtDirectorV3` / `GitHubSceneRepo`).

## ما الذي تحسّن في هذه النسخة؟
- **تقليص حجم الصفحة الأساسية بشكل كبير:** فصلنا حزم الأيقونات والـ doodles المضغوطة (`wb-icon-pack.b64` و`wb-doodle-pack.b64` بحجم يتجاوز **1 MB**) وصورة اليد (`hand-pen.png`) إلى مجلد `assets/`.
- **حل قيود `file:///`:** عند فتح الأداة عبر رابط `https://` على GitHub Pages، يسمح المتصفح بتشغيل **Kokoro AI Web Worker** في الخلفية دون تجمّد الشاشة.
- **تنظيم الكود لتسهيل التطوير المستقبلي:**
  - `index.html` — واجهة الاستوديو الكاملة.
  - `audio.html` — رابط مباشر يفتح استوديو الصوت و PDF مباشرة (`?mode=audio`).
  - `assets/css/styles.css` — ملف التنسيقات.
  - `assets/packs/` — حزم الأيقونات والـ doodles المفصولة (تُحمَّل عبر `fetch`).
  - `assets/hand-pen.png` — صورة اليد المرسومة.
  - `js/01-config.js` — الإعدادات والنصوص النموذجية وحالة التطبيق.
  - `js/02-audio-studio.js` — استوديو الصوت و PDF ومحرك Kokoro AI وتصدير MP3.
  - `js/03-story-engine.js` — محرك القصص والكرتون واستيراد الروابط والترجمة.
  - `js/04-whiteboard.js` — محرك السبورة البيضاء والتصدير وإدارة المشروع.
  - `js/05-ai-director.js` — محركات الذكاء الاصطناعي (`AIDirectorV3`, `ArtDirectorV3`, `GitHubSceneRepo`, `WB3_renderScenePlan`).

## طريقة الرفع على GitHub Pages (خلال دقيقتين)
1. أنشئ مستودعاً جديداً (Repository) على حسابك في GitHub (يمكن جعله **Public** للاستضافة المجانية).
2. اضغط **Add file → Upload files** وارفع محتويات هذا المجلد بالكامل (بما فيها ملف `.nojekyll` ومجلدا `assets/` و`js/`).
3. ادخل إلى **Settings → Pages**.
4. تحت **Build and deployment** اختر:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` ومجلد `/ (root)`
5. اضغط **Save**، وبعد دقيقة تقريباً سيظهر رابط موقعك جاهزاً (`https://USERNAME.github.io/REPO-NAME/`).

## الخصوصية والأمان
- كل المعالجة تتم داخل متصفحك فقط، ولا يُرسل أي نص أو صوت أو مفتاح **Gemini API** إلى أي خادم خاص.
- احتفظ دائماً بنسخة احتياطية من ملفك الأصلي الواحد على جهازك.
