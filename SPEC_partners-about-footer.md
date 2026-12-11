# SPEC: Footer operator line, home page fixes, Partners page, About page

Owner request 2026-12-11 (copy drafted in the owner's research thread, approved for handoff by the owner).
Repo: `project-masjid-web` (TanStack Start on Cloudflare Workers, jejakmasjid.my). BM is the default
locale at `/`, English under `/en` (see existing `kolaborasi.tsx` / `en_.collaboration.tsx`).

Copy below is final: use it word for word. Brand rules: `BRAND.md` and `../BRAND_COLOURS.md`.

## Branch and delivery

- Branch `feature/partners-about-footer` from **`origin/develop`** (fetch first; the local checkout is on an
  old branch, use a fresh worktree under `../.hermes/worktrees/web-partners-about`). Merge back into `develop`
  only when the owner says so. Never touch `main`. Never deploy to production.
- Preview: `wrangler versions upload` (preview URL, takes no production traffic). If preview URLs are not
  enabled for the Worker, say so and give a local `pnpm dev` route list instead. Do not run `wrangler deploy`.
- `pnpm test` and `pnpm build` must pass.

## Part 1: Footer and home page

1. Footer, every page (BM and EN pages respectively):
   - BM: "Jejak Masjid dikendalikan oleh Jejak Manfaat Digital Solutions (SSM 202603263114). Pengasas: Loqman Al Hakim Aripin."
   - EN: "Jejak Masjid is operated by Jejak Manfaat Digital Solutions (SSM 202603263114). Founder: Loqman Al Hakim Aripin."
   - Keep the contact address admin@jejakmasjid.my.
   - Add no new social links (the owner has not named any accounts yet).
2. Home page fixes:
   - Prayer countdown currently renders "Maghrib 7:0712": the time runs into a stray "12". Find the cause
     (likely a seconds/hour fragment or a missing separator) and fix it so the time reads cleanly.
   - Blog teaser ends with a stray string "KJKGPYAGSPMRKBKD". Find where it comes from (post data, excerpt
     builder, an id leaking into text) and remove it at the source.
   - Ratings block:
     - BM: "4.8 ★ · 53 penilaian App Store" and "4.8 ★ · 71 ulasan Google Play", with "Disemak 11 Disember 2026".
     - EN: "4.8 ★ · 53 App Store ratings" and "4.8 ★ · 71 Google Play reviews", with "Checked 11 December 2026".
   - Reviews: add a space in "goldenrayedlilyApp Store" (name and store label run together), and write every
     review date in one format, with the year (e.g. "11 Disember 2026" / "11 December 2026").

## Part 2: Partners page

Replaces `/kolaborasi`, which must **301 redirect** to `/rakan`; `/en/collaboration` redirects to
`/en/partners`. New pages: `/rakan` (BM) and `/en/partners` (EN). Update header/footer links, sitemap,
hreflang alternates and canonical. Prices: none on the page. Partner logos: no logo section.

- Hero, BM: "Bawa lebih ramai jemaah ke masjid, dan lihat hasilnya dalam angka."
- Hero, EN: "Bring more people to the masjid, and see it in the numbers."
- Under the hero: the live 30-day figures from the home page stats block (reuse that component/data), with their date.
- Buttons, BM: "Muat turun profil rakan kongsi (PDF)" and "Hubungi kami".
- Buttons, EN: "Download partner profile (PDF)" and "Contact us".
- PDFs: the two partner profiles (EN and BM) are not available yet. Use placeholder links in one constant
  (e.g. `PARTNER_PROFILE_PDF = { ms: "", en: "" }`); while empty, hide the PDF button rather than link a 404.
  "Hubungi kami" / "Contact us" links to the company details section (or mailto:admin@jejakmasjid.my).

Who we are:
- BM: "Pengguna Jejak Masjid mencari tempat solat berdekatan, sama ada di rumah, di tempat kerja atau dalam perjalanan, mendaftar masuk apabila tiba, dan menyimpan rekod peribadi masjid dan surau yang pernah mereka singgahi. Aplikasi ini dibangunkan dan diuruskan di Putrajaya oleh pengasasnya, Loqman Al Hakim Aripin, dan dikendalikan oleh Jejak Manfaat Digital Solutions."
- EN: "People use Jejak Masjid to find a place to pray close to home, at work or on the road, check in when they arrive, and keep a private record of where they have prayed. The app is built and run in Putrajaya by its founder, Loqman Al Hakim Aripin, and operated by Jejak Manfaat Digital Solutions."

Ways to work with us (BM heading "Cara bekerjasama dengan kami"; EN "Ways to work with us"):
- Cabaran tajaan / Sponsored challenge
  - BM: "Cabaran dalam aplikasi bagi tempoh tertentu atas nama organisasi anda, dengan lencana untuk peserta dan hadiah yang anda sediakan."
  - EN: "A time-bound challenge in the app under your name, with badges for participants and prizes you provide."
- Kempen masjid / Mosque campaign
  - BM: "Senarai masjid pilihan anda, seperti masjid warisan, masjid pelancongan atau masjid hari terbuka, dengan lencana bagi setiap masjid yang dikunjungi."
  - EN: "A set of masjid you choose, such as heritage, tourism or open-day mosques, with a badge for each one visited."
- Paparan di Laman Utama / Featured on Home
  - BM: "Program atau acara anda dipaparkan di skrin utama aplikasi bagi tempoh yang dipersetujui, dengan pautan ke masjid yang terlibat."
  - EN: "Your programme or event shown on the app's Home screen for an agreed period, linked to the masjid involved."

How a partnership runs (BM "Bagaimana kerjasama berjalan"; EN "How a partnership runs"), numbered:
1. BM: "Kita bersetuju tentang matlamat, masjid yang terlibat, tarikh dan ukuran kejayaan." EN: "We agree the goal, the masjid involved, the dates and what success looks like."
2. BM: "Kami sediakan cabaran atau kempen dalam aplikasi, bersama nama organisasi anda dan hadiah, jika ada." EN: "We set up the challenge or campaign in the app, with your name and any prizes."
3. BM: "Orang ramai berkunjung dan mendaftar masuk di lokasi. Setiap kunjungan hanya dikira selepas 10 minit di masjid." EN: "People visit and check in on site. Each visit counts only after 10 minutes at the masjid."
4. BM: "Anda menerima laporan jumlah peserta, kunjungan lengkap dan masjid yang dicapai, mengikut negeri dan minggu." EN: "You receive a report with participants, completed visits and masjid reached, by state and week."

Note under the steps:
- BM: "Skop dan yuran dipersetujui bagi setiap kempen. Laporan hanya mengandungi jumlah keseluruhan, bukan rekod kunjungan individu."
- EN: "Scope and fees are agreed for each campaign. Reports contain totals only, never an individual's visits."

Our principles (BM "Prinsip kami"; EN "Our principles") — define once in a shared module, reused by About:
- Amanah — BM: "Lokasi hanya digunakan semasa pengguna mendaftar masuk dan melengkapkan kunjungan, tidak sekali-kali di latar belakang. Rakan kongsi hanya melihat jumlah keseluruhan, bukan individu." EN: "Location is used only when someone checks in and completes a visit, never in the background. Partners see totals, never people."
- Jujur — BM: "Kunjungan hanya dikira selepas sekurang-kurangnya 10 minit di lokasi. Setiap angka yang kami terbitkan disertakan tarikh, dan angka kecil tidak dipaparkan." EN: "A visit counts only after at least 10 minutes on site. Every figure we publish carries a date, and small numbers are hidden."
- Ikhlas — BM: "Tiada wang tunai, syiling atau nilai tebus bagi solat. Penaja membiayai program dan hadiah, bukan ibadah." EN: "No cash, coins or redeemable value for prayer. Sponsors fund programmes and prizes, not worship."
- Untuk semua — BM: "Percuma digunakan, untuk masjid dan surau di setiap negeri, di tempat sendiri atau ketika bermusafir." EN: "Free to use, for masjid and surau in every state, at home or when travelling."

Press: reuse the existing "Dipaparkan di" press links component.

Company details (BM "Maklumat syarikat"; EN "Company details") — shared module, reused by About:
- Operated by / Dikendalikan oleh: Jejak Manfaat Digital Solutions
- SSM: 202603263114 (JM1051015-M)
- Address / Alamat: PPAM Seruling, Jalan Seruling P5A/5, Presint 5, 62200 Putrajaya, W.P. Putrajaya
- Contact / Hubungi: Loqman Al Hakim Aripin, Pengasas / Founder
- Email / E-mel: admin@jejakmasjid.my
- Phone and WhatsApp / Telefon dan WhatsApp: +60 11-6623 9600 (tel: and https://wa.me/601166239600 links)

Closing line, BM: "Untuk berbincang tentang kempen, hubungi Loqman terus melalui e-mel atau WhatsApp." EN: "To discuss a campaign, email or WhatsApp Loqman directly."

## Part 3: About page (built, NOT published)

`/tentang` (BM) and `/en/about` (EN). Build it, but keep it unpublished: behind a flag (e.g. env var
`ABOUT_PAGE_ENABLED`, default off → 404 in production, not in sitemap, not linked). Enable it in the
preview only if that is simple; otherwise say how to view it.

- Visi: "Setiap masjid dan surau mudah dijumpai, dan lebih ramai orang singgah dan kembali."
- Vision: "Every masjid and surau easy to find, and more people stopping by and coming back."
- Misi: "Kami membina aplikasi percuma untuk mencari masjid dan surau berdekatan, merekod kunjungan secara peribadi dan jujur, dan bekerjasama dengan masjid, institusi dan jenama untuk mengadakan program yang membawa jemaah ke masjid."
- Mission: "We build a free app to find nearby masjid and surau, keep an honest and private record of each visit, and work with mosques, institutions and brands on programmes that bring people to the masjid."
- Values: the four principles above, same text.
- Company details: same block as Partners.
- Founder story (120–180 words), photo, one-paragraph bio and launch month: the owner will supply these.
  Leave clearly marked placeholders in one content file; do not invent any of it.

## Out of scope

Privacy policy (PDPA) changes. Shop site (separate spec). No production deploy.

## Report back

Branch + head commit, preview URL(s), list of routes changed, the causes found for the "7:0712" and
"KJKGPYAGSPMRKBKD" bugs, and anything not done.
