import type { Locale } from './i18n'

/** Partners and About page copy. Final text from SPEC_partners-about-footer.md, used word for word. */
const ms = {
  partners: {
    title: 'Rakan kongsi',
    description: 'Bawa lebih ramai jemaah ke masjid, dan lihat hasilnya dalam angka. Cabaran tajaan, kempen masjid dan paparan di Laman Utama Jejak Masjid.',
    hero: 'Bawa lebih ramai jemaah ke masjid, dan lihat hasilnya dalam angka.',
    pdf: 'Muat turun profil rakan kongsi (PDF)',
    contact: 'Hubungi kami',
    whoTitle: 'Siapa kami',
    who: 'Pengguna Jejak Masjid mencari tempat solat berdekatan, sama ada di rumah, di tempat kerja atau dalam perjalanan, mendaftar masuk apabila tiba, dan menyimpan rekod peribadi masjid dan surau yang pernah mereka singgahi. Aplikasi ini dibangunkan dan diuruskan di Putrajaya oleh pengasasnya, Loqman Al Hakim Aripin, dan dikendalikan oleh Jejak Manfaat Digital Solutions.',
    waysTitle: 'Cara bekerjasama dengan kami',
    ways: [
      { title: 'Cabaran tajaan', body: 'Cabaran dalam aplikasi bagi tempoh tertentu atas nama organisasi anda, dengan lencana untuk peserta dan hadiah yang anda sediakan.' },
      { title: 'Kempen masjid', body: 'Senarai masjid pilihan anda, seperti masjid warisan, masjid pelancongan atau masjid hari terbuka, dengan lencana bagi setiap masjid yang dikunjungi.' },
      { title: 'Paparan di Laman Utama', body: 'Program atau acara anda dipaparkan di skrin utama aplikasi bagi tempoh yang dipersetujui, dengan pautan ke masjid yang terlibat.' },
    ],
    stepsTitle: 'Bagaimana kerjasama berjalan',
    steps: [
      'Kita bersetuju tentang matlamat, masjid yang terlibat, tarikh dan ukuran kejayaan.',
      'Kami sediakan cabaran atau kempen dalam aplikasi, bersama nama organisasi anda dan hadiah, jika ada.',
      'Orang ramai berkunjung dan mendaftar masuk di masjid. Kunjungan kempen hanya dikira selepas 15 minit di situ.',
      'Anda menerima laporan jumlah peserta, kunjungan lengkap dan masjid yang dicapai, mengikut negeri dan minggu.',
    ],
    stepsNote: 'Skop dan yuran dipersetujui bagi setiap kempen. Laporan hanya mengandungi jumlah keseluruhan, bukan rekod kunjungan individu.',
    principlesTitle: 'Prinsip kami',
    companyTitle: 'Maklumat syarikat',
    closing: 'Untuk berbincang tentang kempen, hubungi Loqman terus melalui e-mel atau WhatsApp.',
    statsLabel: 'Angka 30 hari',
  },
  company: {
    operatedBy: 'Dikendalikan oleh', ssm: 'SSM', address: 'Alamat', contact: 'Hubungi', founder: 'Pengasas',
    email: 'E-mel', phone: 'Telefon dan WhatsApp',
  },
  about: {
    title: 'Tentang kami',
    description: 'Visi, misi dan prinsip Jejak Masjid, serta maklumat syarikat.',
    visionTitle: 'Visi', vision: 'Setiap masjid dan surau mudah dijumpai, dan lebih ramai orang singgah dan kembali.',
    missionTitle: 'Misi', mission: 'Kami membina aplikasi percuma untuk mencari masjid dan surau berdekatan, merekod kunjungan secara peribadi dan jujur, dan bekerjasama dengan masjid, institusi dan jenama untuk mengadakan program yang membawa jemaah ke masjid.',
    valuesTitle: 'Prinsip kami',
    founderTitle: 'Pengasas', launch: 'Dilancarkan',
  },
} as const

const en = {
  partners: {
    title: 'Partners',
    description: 'Bring more people to the masjid, and see it in the numbers. Sponsored challenges, mosque campaigns and Featured on Home in Jejak Masjid.',
    hero: 'Bring more people to the masjid, and see it in the numbers.',
    pdf: 'Download partner profile (PDF)',
    contact: 'Contact us',
    whoTitle: 'Who we are',
    who: 'People use Jejak Masjid to find a place to pray close to home, at work or on the road, check in when they arrive, and keep a private record of where they have prayed. The app is built and run in Putrajaya by its founder, Loqman Al Hakim Aripin, and operated by Jejak Manfaat Digital Solutions.',
    waysTitle: 'Ways to work with us',
    ways: [
      { title: 'Sponsored challenge', body: 'A time-bound challenge in the app under your name, with badges for participants and prizes you provide.' },
      { title: 'Mosque campaign', body: 'A set of masjid you choose, such as heritage, tourism or open-day mosques, with a badge for each one visited.' },
      { title: 'Featured on Home', body: 'Your programme or event shown on the app’s Home screen for an agreed period, linked to the masjid involved.' },
    ],
    stepsTitle: 'How a partnership runs',
    steps: [
      'We agree the goal, the masjid involved, the dates and what success looks like.',
      'We set up the challenge or campaign in the app, with your name and any prizes.',
      'People visit and check in at the masjid. A campaign visit counts only after 15 minutes there.',
      'You receive a report with participants, completed visits and masjid reached, by state and week.',
    ],
    stepsNote: 'Scope and fees are agreed for each campaign. Reports contain totals only, never an individual’s visits.',
    principlesTitle: 'Our principles',
    companyTitle: 'Company details',
    closing: 'To discuss a campaign, email or WhatsApp Loqman directly.',
    statsLabel: '30-day figures',
  },
  company: {
    operatedBy: 'Operated by', ssm: 'SSM', address: 'Address', contact: 'Contact', founder: 'Founder',
    email: 'Email', phone: 'Phone and WhatsApp',
  },
  about: {
    title: 'About us',
    description: 'The vision, mission and principles of Jejak Masjid, and company details.',
    visionTitle: 'Vision', vision: 'Every masjid and surau easy to find, and more people stopping by and coming back.',
    missionTitle: 'Mission', mission: 'We build a free app to find nearby masjid and surau, keep an honest and private record of each visit, and work with mosques, institutions and brands on programmes that bring people to the masjid.',
    valuesTitle: 'Our principles',
    founderTitle: 'Founder', launch: 'Launched',
  },
} as const

export const PARTNERS_COPY = { ms, en } satisfies Record<Locale, unknown>
export const partnersCopy = (locale: Locale) => PARTNERS_COPY[locale]
