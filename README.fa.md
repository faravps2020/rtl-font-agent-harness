<div align="center" dir="rtl">

# RTL Font Agent Harness

[English](README.md) · **فارسی**

[![Platform](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D4?logo=windows11&logoColor=white)](#پیش‌نیازها)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white)](#پیش‌نیازها)
[![npm dependencies](https://img.shields.io/badge/npm%20dependencies-none-success)](#پیش‌نیازها)
[![Local only](https://img.shields.io/badge/network-local--only-blueviolet)](#حریم-خصوصی-و-ایمنی)
[![Agent harnesses](https://img.shields.io/badge/agent%20harnesses-17-orange)](#برنامه‌های-پشتیبانی‌شده)

**راست‌به‌چپ، فونت فارسی و عرض راحتِ گفت‌وگو برای همان برنامه‌های ایجنت دسکتاپی که هر روز استفاده می‌کنید.**

</div>

<div dir="rtl">

پنل RTL Font Agent Harness یک ابزار محلی ویندوز است که به برنامه‌های کدنویسی و گفت‌وگوی ایجنت دسکتاپ — Claude Desktop، Codex، Antigravity، DeepSeek Harness، Cursor، Kiro، OpenCode، Vibe، Hermes Agent، WorkBuddy AI، QwenWork، AutoClaw و چند برنامهٔ دیگر — کمک می‌کند **گفت‌وگوهای فارسی و راست‌به‌چپ** را درست نشان دهند: جهت خودکار راست‌به‌چپ، ۱۵ فونت فارسی با مجوز آزاد (پیش‌فرض: وزیرمتن) و عرض واکنش‌گرای گفت‌وگو؛ تنظیمات هر برنامه جداگانه ذخیره می‌شود.

<p dir="rtl">
  <a href="docs/harnesses/claude-desktop.md" title="Claude Desktop"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/claude-color.png" width="36" height="36" alt="Claude Desktop"></a>
  <a href="docs/harnesses/codex.md" title="Codex Desktop"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/codex-color.png" width="36" height="36" alt="Codex Desktop"></a>
  <a href="docs/harnesses/gemini.md" title="Gemini Desktop"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/gemini-color.png" width="36" height="36" alt="Gemini Desktop"></a>
  <a href="docs/harnesses/cursor.md" title="Cursor"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/dark/cursor.png"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/cursor.png" width="36" height="36" alt="Cursor"></picture></a>
  <a href="docs/harnesses/deepseek.md" title="DeepSeek Harness"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/deepseek-color.png" width="36" height="36" alt="DeepSeek Harness"></a>
  <a href="docs/harnesses/antigravity.md" title="Antigravity"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/antigravity-color.png" width="36" height="36" alt="Antigravity"></a>
  <a href="docs/harnesses/opencode.md" title="OpenCode Desktop"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/dark/opencode.png"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/opencode.png" width="36" height="36" alt="OpenCode Desktop"></picture></a>
  <a href="docs/harnesses/kimi.md" title="Kimi Desktop"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/kimi-color.png" width="36" height="36" alt="Kimi Desktop"></a>
  <a href="docs/harnesses/qwenwork.md" title="QwenWork"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/qwen-color.png" width="36" height="36" alt="QwenWork"></a>
  <a href="docs/harnesses/kiro.md" title="Kiro"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/kiro-color.png" width="36" height="36" alt="Kiro"></a>
  <a href="docs/harnesses/vibe.md" title="Mistral Vibe Desktop"><img src="https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/b9/f3/4d/b9f34d61-235e-d689-c6e6-a3364be326d6/chat-0-0-1x_U007epad-0-1-85-220.png/100x100bb.jpg" width="36" height="36" alt="Mistral Vibe Desktop"></a>
  <a href="docs/harnesses/hermes.md" title="Hermes Agent"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/dark/hermesagent.png"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/hermesagent.png" width="36" height="36" alt="Hermes Agent"></picture></a>
  <a href="docs/harnesses/t3code.md" title="T3 Code"><img src="https://t3.codes/apple-touch-icon.png" width="36" height="36" alt="T3 Code"></a>
  <a href="docs/harnesses/workbuddy.md" title="WorkBuddy AI"><img src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/workbuddy-color.png" width="36" height="36" alt="WorkBuddy AI"></a>
  <a href="docs/harnesses/accio.md" title="Accio Work"><img src="https://s.alicdn.com/@img/imgextra/i4/O1CN01L3EOoU1IfPQXGpYhJ_!!6000000000920-55-tps-24-24.svg_300x300.jpg" width="36" height="36" alt="Accio Work"></a>
  <a href="docs/harnesses/autoclaw.md" title="AutoClaw"><img src="https://autoclaw.z.ai/apple-touch-icon.png" width="36" height="36" alt="AutoClaw"></a>
  <a href="docs/harnesses/craftanything.md" title="Craft Anything"><img src="https://craft-anything.com/assets/favicon.svg" width="36" height="36" alt="Craft Anything"></a>
</p>

**بقیه به‌زودی.**

برای ارتباط با مدیر پروژه در تلگرام به [@FaraVPs](https://t.me/FaraVPs) پیام بدهید.

<p align="center"><img src="docs/screenshots/panel-home.jpg" width="760" alt="پنل RTL Font Agent Harness — صفحهٔ اصلی و کارت برنامه‌ها"></p>

## چرا این پنل ساخته شد

بیشتر برنامه‌های ایجنت دسکتاپ برای زبان انگلیسی ساخته شده‌اند. سؤال فارسی که بنویسید، متن چپ‌چین می‌ماند، فونت لاتین حروف فارسی را خراب نشان می‌دهد و ستون گفت‌وگو یا بیش از حد باریک است یا بیش از حد کشیده. این پنل هر سه مشکل را از یک جا حل می‌کند، بدون اینکه خودتان سورس برنامه را دستی ویرایش کنید، و همیشه یک پشتیبان تأییدشده نگه می‌دارد تا بتوانید به حالت اول برگردید.

## ویژگی‌ها

- **جهت خودکار متن** — هر پیام، پاراگراف، فهرست، جدول، عنوان و کادر تایپ از روی متن خودش راست‌به‌چپ یا چپ‌به‌راست علامت می‌خورد. جمله‌های انگلیسی، نشانی‌ها، مسیرهای ویندوز و بلوک‌های کد جهت طبیعی چپ‌به‌راست خودشان را نگه می‌دارند.
- **۱۵ فونت فارسی همراه برنامه** — وزیرمتن (پیش‌فرض)، شبنم، ساحل، صمیم، پرستو، تنها، ناهید، گندم، میخک، نیکا، آراد، استعداد، بهداد، گنج‌نامه و شهاب؛ همگی با مجوز SIL Open Font License. بار اول برای حساب ویندوز شما و بدون نیاز به دسترسی مدیر نصب می‌شوند. فونت‌های نصب‌شدهٔ خود ویندوز را هم می‌توانید انتخاب کنید.
- **عرض گفت‌وگو به اندازهٔ پنجره** — حالت پر کردن پنجره یا عرض دلخواه با سقف پیکسلی؛ در پنجرهٔ باریک، ستون خودش کوچک می‌شود. لغزنده‌های اندازهٔ قلم و فاصلهٔ خطوط هم هست و پیش‌نمایش زنده دقیقاً با همان رندرر و استایلی اجرا می‌شود که در برنامه تزریق می‌شود.
- **ایمنی از پیش طراحی‌شده** — پیش از هر تغییر، از فایل اصلی برنامه با هش SHA-256 پشتیبان گرفته می‌شود. دکمهٔ **بازگردانی نسخهٔ اصلی** ابتدا هش را بررسی می‌کند و دقیقاً همان بایت‌ها را برمی‌گرداند. نسخه‌ای که پنل نشناسد، «ناسازگار» گزارش می‌شود و اصلاً دست نمی‌خورد.
- **اعمال دوباره پس از به‌روزرسانی** — برای هر برنامه می‌توانید فعالش کنید تا پنل بعد از نصب نسخهٔ سازگار و بسته‌شدن برنامه، تنظیمات ذخیره‌شده را خودکار دوباره اعمال کند.
- **کاملاً محلی** — سرور کوچکی روی `127.0.0.1` با توکن یک‌بارمصرف برای هر اجرا و Content-Security-Policy سخت‌گیرانه. بدون حساب کاربری، بدون تلمتری، بدون فونت یا اسکریپت اینترنتی. تنظیمات در `%LOCALAPPDATA%\RTL Font Agent Harness` ذخیره می‌شود.
- **پنل دوزبانه** — رابط انگلیسی و فارسی، چهار حالت ظاهری (مطابق سیستم، روشن، تیره و مطالعهٔ کاغذی گرم) و چیدمان راست‌به‌چپ برای فارسی.

## برنامه‌های پشتیبانی‌شده

| برنامه | پنل چه کاری انجام می‌دهد | نسخهٔ بررسی‌شده |
|---|---|---|
| **T3 Code** | برنامه را پیدا و اجرا می‌کند و به **Settings → Appearance** خودش راهنمایی می‌کند (فونت، اندازه، عرض چت و تم). چیزی پچ نمی‌شود. | 0.1.12 (Beta) |
| **Hermes Agent** | افزونهٔ محلی راست‌به‌چپ، فونت فارسی و حالت «پر کردن پنجره» را برای گفتگو و کادر تایپ، از جمله صفحهٔ گفتگوی جدید، اضافه می‌کند. افزونه در اجرای عادی هم بارگذاری می‌شود. | Desktop 1.0.8 · MSIX 2026.8478.2506.0 · plugin r3 |
| **Antigravity** | هاب گفت‌وگوی برنامه را برای جهت راست‌به‌چپ و فونت فارسی پچ می‌کند. تنظیم عرض گفت‌وگو (Narrow، Default، Wide و Fill) حالا در خود Antigravity قرار دارد و پچ به آن دست نمی‌زند. | 2.43.1 · patch r5 |
| **DeepSeek Harness** | نمای گفت‌وگو را پچ می‌کند: جهت، فونت و عرض پر کردن پنجره. | 0.3.0-rc.2 · patch r5 |
| **QwenWork** | گفت‌وگوها، نشست‌ها، عنوان‌ها و نوار کناری را پچ می‌کند. اگر برنامه در Program Files باشد، پنل را با **Run as administrator** اجرا کنید. | 2.1.0 · patch r7 |
| **AutoClaw** | Tasks را پچ می‌کند: عنوان گفت‌وگوها، جدول‌ها، پیام‌ها و کادر تایپ. | 2.6.1 · patch r3 |
| **OpenCode Desktop** | عرض گفت‌وگو، جهت متن و فونت پیام‌ها، عنوان‌ها، کارت سؤال و کادر تایپ را پچ می‌کند. | 2.4.5 · patch r1 |
| **Cursor** | نمای Agent و چت داخل IDE را پچ می‌کند: جهت متن، فونت و عرض گفت‌وگو. | 3.32.24 · patch r1 |
| **Kiro** | وب‌ویوهای گفت‌وگوی داخلی Kiro را پچ می‌کند (دیگر به افزونهٔ جداگانهٔ Niro RTL نیاز نیست). | 1.4.178 · patch r1 |
| **Vibe** | جهت متن، فونت فارسی و عرض گفت‌وگو را در Mistral Vibe Desktop تنظیم می‌کند. پنل از فایل اجرایی و بستهٔ برنامه پشتیبان می‌گیرد و هش ASAR را در فایل اجرایی به‌روز می‌کند. | 1.13.0 · patch r2 |
| **Accio Work** | جهت متن، فونت فارسی و عرض گفت‌وگو را در چت و کادر تایپ تنظیم می‌کند. برای نصب در Program Files پنل را با دسترسی مدیر اجرا کنید. | 0.42.1 · patch r2 |
| **WorkBuddy AI** | اسنیپت DevTools برای جهت، فونت و عرض چت می‌سازد و می‌تواند Developer Tools داخلی WorkBuddy را هم فعال کند. | 5.12.5 · snippet r2 |
| **Claude Desktop** | یک اسنیپت DevTools می‌سازد که **Chat، Cowork و Code** را یکسان تنظیم می‌کند. | 18.35363.2.0 · snippet r4 |
| **Codex Desktop** | «باز کردن با تنظیمات چت» پیام‌های قدیمی و جدید را راست‌چین می‌کند و عرض گفتگو و کادر تایپ را برای همان نشست تنظیم می‌کند. پنل بعد از به‌روزرسانی از Microsoft Store دوباره سازگاری را می‌سنجد. فونت محتوا از طریق تم Appearance تنظیم می‌شود. | 26.1215.9514.0 |
| **Kimi Desktop** | برنامهٔ ویندوز را اجرا می‌کند و چت وب را جداگانه در پنجره یا زبانهٔ Chrome باز می‌کند. افزونهٔ RTL AI Studio جهت متن و فونت چت وب را تنظیم می‌کند. | 3.2.31 |
| **Gemini Desktop** | برنامهٔ ویندوز را اجرا می‌کند و چت وب را جداگانه در پنجره یا زبانهٔ Chrome باز می‌کند. افزونهٔ RTL AI Studio جهت متن، فونت و عرض چت وب را تنظیم می‌کند. | 1.29.2 |
| **Craft Anything** | برنامه را پیدا، تأیید و اجرا می‌کند؛ رابط بومی آن قابل پچ نیست. | 0.6.1 |

نسخه‌های بالا همان بیلدهایی هستند که بررسی سازگاری رویشان تأیید شده است. بیلدهای تازه‌تر هنگام اعمال دوباره بررسی می‌شوند: اگر به‌روزرسانی، نشانه‌هایی را که پنل به آن‌ها وصل می‌شود جابه‌جا کرده باشد، پنل نسخه را «ناسازگار» اعلام می‌کند و چیزی نمی‌نویسد.

<p align="center"><img src="docs/screenshots/harness-antigravity.jpg" width="760" alt="صفحهٔ Antigravity: کارت نصب، پیش‌نمایش زندهٔ گفت‌وگوی فارسی و تنظیمات ظاهر چت"></p>

## شروع سریع

1. نسخهٔ ۲۰ یا بالاتر [Node.js](https://nodejs.org) را نصب کنید — پروژه هیچ وابستگی npm ندارد.
2. پروژه را بگیرید: `git clone https://github.com/faravps2020/rtl-font-agent-harness.git` یا از **Code → Download ZIP** استفاده کنید و زیپ را استخراج کنید.
3. در پوشهٔ پروژه روی **`Start-RTL-Panel.cmd`** دوبار کلیک کنید. مرورگر پنل را باز می‌کند و در همان اجرای اول، فونت‌های همراه برای حساب ویندوز شما نصب می‌شوند.
4. کارت برنامه‌ای را که می‌خواهید انتخاب کنید و نسخه و مسیر تشخیص‌داده‌شده را ببینید. اگر تشخیص خودکار درست نبود، فایل اجرایی را انتخاب کنید یا مسیر را دستی وارد کنید.
5. برنامه را ببندید، روی **اعمال تنظیمات** بزنید (اگر نسخهٔ جدیدتری از پچ موجود باشد، عنوانش **به‌روزرسانی پچ** می‌شود) و بعد برنامه را از خود پنل یا میان‌بر همیشگی‌تان باز کنید.

- برای **Codex Desktop**، برنامه را از کنار ساعت ویندوز کامل ببندید و «باز کردن با تنظیمات چت» را بزنید. برای اجرای مستقل با تنظیمات ذخیره‌شده، میان‌بر را اجرا کنید و پنجرهٔ کنسول را در طول نشست باز نگه دارید. اگر اجرا خطا داد، «گزارش آخرین اجرای ویژه» را در کارت Codex ببینید. [میان‌بر مستقل Codex](app/harnesses/codex/Open%20Codex%20with%20chat%20settings.cmd)
- برای **Hermes Agent**، «اعمال تنظیمات چت و باز کردن» را بزنید تا افزونه نصب یا به‌روز شود. در اجرای عادی بعدی، هرمس افزونه را بارگذاری می‌کند.
- برای **Gemini و Kimi**، پروفایل Chrome را که RTL AI Studio در آن فعال است انتخاب کنید و چت وب را از پنل باز کنید.

> فایل `app/panel/index.html` را مستقیم باز نکنید. فقط صفحه‌ای که `Start-RTL-Panel.cmd` باز می‌کند به تشخیص نصب و تغییر فایل‌ها دسترسی دارد.

### پیش‌نیازها

- ویندوز ۱۰ یا ۱۱
- Node.js نسخهٔ ۲۰ یا بالاتر (نیازی به `npm install` نیست)
- دسترسی مدیر فقط برای برنامه‌هایی که در `Program Files` نصب شده‌اند (مثلاً QwenWork)

## چطور کار می‌کند

<div dir="ltr">

```text
Start-RTL-Panel.cmd ──► node app/server/server.mjs ──► http://127.0.0.1:<port>/ در مرورگر شما
                                     │
   پنل مرورگر (app/panel)            │  API محلی با توکن یک‌بارمصرف
   کارت‌ها → تنظیمات → پیش‌نمایش     │  /api/harnesses  /api/state  /api/scan  /api/select
                                     │  /api/save  /api/install  /api/restore  /api/launch  /api/fonts
                                     ▼
   app/server/  discovery.mjs · install.mjs · asar.mjs · msix.mjs · fonts.mjs · state.mjs
                                     │
                                     ▼
   app/harnesses/<id>/  — بازرس اختصاصی هر برنامه (این بیلد پشتیبانی می‌شود؟ کجا وصل شویم؟) + کد هوک
                                     │
                                     ▼  برنامهٔ پچ‌شده عادی بالا می‌آید و هنگام اجرا این را اجرا می‌کند:
   app/inject/electron-hook.cjs ─► insertCSS(chat.css) + renderer.js (جهت، فونت، عرض)
```

</div>

هر برنامه یکی از شش نوع تحویل را می‌گیرد:

| نوع | دکمهٔ اعمال چه می‌کند | برنامه‌ها |
|---|---|---|
| `patch` | از آرشیو یا فایل ورودی برنامه با نام `.bak` و هش SHA-256 پشتیبان می‌گیرد، بعد هوک و فایل‌های لازم را نصب می‌کند. بازگردانی همان فایل اصلی را برمی‌گرداند. | Antigravity، DeepSeek Harness، QwenWork، AutoClaw، OpenCode، Cursor، Kiro، Vibe، Accio Work |
| `plugin` | یک افزونهٔ محلی دسکتاپ در پوشهٔ Hermes شما می‌سازد. | Hermes Agent |
| `snippet` | یک اسنیپت جاوااسکریپت می‌سازد که در DevTools → **Sources → Snippets** می‌چسبانید. | Claude Desktop، WorkBuddy AI |
| `native` | تم فونت محتوا را می‌سازد و جهت و عرض چت را برای نشست بازشده از پنل اعمال می‌کند. | Codex Desktop |
| `builtin` | چیزی برای پچ نیست — تنظیمات در خود برنامه هست؛ پنل پیدا می‌کند، اجرا می‌کند و راهنمایی می‌دهد. | T3 Code |
| `diagnostics` | نصب را پیدا می‌کند، نسخه را تأیید می‌کند و می‌گوید چه امکانی ممکن است. | Kimi Desktop، Gemini Desktop، Craft Anything |

داخل برنامهٔ پچ‌شده، `electron-hook.cjs` به پنجرهٔ مورداعتماد برنامه وصل می‌شود و هنگام `dom-ready` استایل و رندرر مشترک `renderer.js` را تزریق می‌کند. رندرر متغیرهای CSS فونت، اندازه، ارتفاع سطر و عرض را روی `<html>` می‌گذارد، فونت‌های همراه را ثبت می‌کند و هر عنصر هدف را بر اساس متن خودش با `data-rtl-es-dir="rtl|ltr"` علامت می‌زند (نشانی‌ها، مسیرها و کد در تشخیص جهت رأی ندارند). فایل تنظیمات زیر نظر است، بنابراین **ذخیره** در پنل ظرف یک ثانیه روی گفت‌وگوهای باز اثر می‌گذارد.

## حریم خصوصی و ایمنی

- **هیچ چیز از رایانهٔ شما خارج نمی‌شود.** سرور فقط روی `127.0.0.1` گوش می‌دهد، درخواست‌هایی را که `Host` آن‌ها نشانی خودش نیست رد می‌کند، برای هر POST توکن تصادفی همان اجرا و `Origin` منطبق می‌خواهد و Content-Security-Policy سخت‌گیرانه می‌فرستد.
- **بدون حساب کاربری، بدون تحلیل آماری، بدون تلمتری.** فونت‌ها، اسکریپت‌ها و استایل‌ها از پوشهٔ پروژه سرو می‌شوند — نه CDN، نه Google Fonts.
- **پشتیبان تأییدشده.** هنگام اعمال، نسخهٔ برنامه، هش SHA-256 فایل اصلی و شمارهٔ بازبینی کنار هوک ثبت می‌شود. بازگردانی پیش از برگرداندن فایل اصلی، هش را بررسی می‌کند.
- **کنترل محتاطانهٔ فرایندها.** بستن یا پایان اجباری فقط فرایندهایی را هدف می‌گیرد که مسیر کامل فایل اجرایی‌شان با نصب انتخاب‌شده یکی باشد.
- **داده‌های شما پیش خودتان می‌ماند.** تنظیمات پنل در `%LOCALAPPDATA%\RTL Font Agent Harness` نوشته می‌شود (قابل تغییر با `RTL_ES_STATE_DIR`).

## فونت‌ها و مجوزها

همهٔ فونت‌های همراه پروژه با مجوز **SIL Open Font License 1.1** هستند و فایل مجوز کنار هر خانواده در `app/fonts/<family>/` قرار دارد.

- **همراه پروژه:** وزیرمتن، شبنم، ساحل، صمیم، پرستو، تنها، ناهید، گندم، میخک، نیکا، آراد، استعداد، بهداد، گنج‌نامه، شهاب.
- **همراه پروژه نیست:** ایران‌یکان فونت تجاری است و در این مخزن قرار ندارد. اگر نسخهٔ دارای مجوز دارید، فایل‌های `.ttf` آن را در `app/fonts/iranyekan/` بگذارید؛ پنل آن را به‌صورت فونت سیستم (`IRANYekanWeb`) نصب می‌کند و هرگز در پچ‌ها جاسازی نمی‌کند.
- **حذف فونت‌های همراه** در هر زمان: `node app\server\server.mjs fonts uninstall` (فقط فایل‌ها و مقادیر رجیستری‌ای که همین پروژه ساخته حذف می‌شوند).

## خط فرمان

<div dir="ltr">

```powershell
node app\server\server.mjs status  --harness qwenwork     # تشخیص نصب و خواندن وضعیت (فقط خواندنی)
node app\server\server.mjs check   --harness qwenwork     # ساخت و اعتبارسنجی پچ در حافظه (فقط خواندنی)
node app\server\server.mjs install --harness deepseek --path "C:\Path\To\DeepSeek Harness"
node app\server\server.mjs restore --harness antigravity
node app\server\server.mjs fonts [status|install|reinstall|uninstall]
```

</div>

متغیرهای محیطی: `RTL_ES_STATE_DIR` (پوشهٔ داده‌های کاربر)، `RTL_ES_PORT` (پورت ثابت پنل)، `RTL_ES_NO_BROWSER=1` (باز نکردن مرورگر) و مسیرهای اختیاری نصب برای هر برنامه مانند `RTL_ES_INSTALL_DIR`، `RTL_ES_DEEPSEEK_DIR`، `RTL_ES_QWENWORK_DIR`، `RTL_ES_AUTOCLAW_DIR`، `RTL_ES_OPENCODE_DIR`، `RTL_ES_CURSOR_DIR`، `RTL_ES_KIRO_DIR`، `RTL_ES_KIMI_DIR`، `RTL_ES_GEMINI_DIR`، `RTL_ES_WORKBUDDY_DIR`، `RTL_ES_CLAUDE_DIR`، `RTL_ES_CODEX_DIR`، `RTL_ES_CRAFTANYTHING_DIR`.

## مستندات

| سند | چه چیزی به شما می‌دهد |
|---|---|
| [docs/README.fa.md](docs/README.fa.md) | راهنمای کامل کاربر (فارسی) |
| [docs/README.md](docs/README.md) | فهرست مستندات و نقشهٔ پوشه‌ها |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | معماری پنل، نصب‌کننده، پچ‌ها و کد تزریق‌شده |
| [docs/harnesses/](docs/harnesses/README.md) | یک صفحه برای هر برنامه: هویت، جدول نسخه‌ها، روش فعلی راست‌چینی/فونت/عرض و کارهایی که هنگام شکستن پچ پس از به‌روزرسانی باید کرد |
| [docs/CONTRIBUTING-AGENTS.md](docs/CONTRIBUTING-AGENTS.md) | قواعد کار برای مشارکت‌کنندگان و ایجنت‌های هوش مصنوعی |
| [docs/TRANSLATING.md](docs/TRANSLATING.md) | افزودن زبان تازه به پنل |
| [docs/LEGACY-APPROACHES.md](docs/LEGACY-APPROACHES.md) | روش‌های قدیمی‌تر (Stylus، یوزراسکریپت‌ها، پچ‌کننده‌های ASAR، افزونه‌ها) برای مراجعه |
| [docs/AGENT-LOG.md](docs/AGENT-LOG.md) | گزارش زمانی تغییرات و آنچه تأیید شده است |

## مشارکت

از Issue و Pull Request استقبال می‌شود. اگر زبان، صفحهٔ برنامه یا اصلاحی اضافه می‌کنید، [docs/CONTRIBUTING-AGENTS.md](docs/CONTRIBUTING-AGENTS.md) را رعایت کنید و این‌ها را اجرا کنید:

<div dir="ltr">

```powershell
node app\tools\verify-docs.mjs
node app\server\server.mjs check --harness <id>
```

</div>

## مجوز

هنوز مجوز متن‌بازی برای کد این مخزن اعلام نشده است. فونت‌های همراه پروژه با مجوز SIL Open Font License 1.1 منتشر می‌شوند (فایل مجوز در `app/fonts/<family>/`).

## سلب مسئولیت

این یک پروژهٔ مستقل است و هیچ وابستگی، تأیید یا حمایتی از سوی سازندگان برنامه‌های پشتیبانی‌شده ندارد. همهٔ نام‌ها و نشان‌های تجاری متعلق به صاحبانشان است. تغییر در برنامه‌ها با مسئولیت خودتان است — پنل همیشه پشتیبان تأییدشده و بازگردانی یک‌کلیکی نگه می‌دارد، ولی به‌روزرسانی برنامه می‌تواند در هر زمان پچ را از بین ببرد.

<sub>فونت روی گیت‌هاب: گیت‌هاب استایل و فونت سفارشی را از README حذف می‌کند، پس وزیرمتن از داخل مخزن به همهٔ بازدیدکنندگان تحمیل نمی‌شود؛ برای دیدن متن‌ها با وزیرمتن، استایل اختیاری <a href="docs/github-vazirmatn.user.css">docs/github-vazirmatn.user.css</a> را با افزونهٔ Stylus نصب کنید.</sub>

</div>
