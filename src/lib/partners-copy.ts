import type { Locale } from './i18n'

/** Partners and About page copy. Final text from SPEC_partners-about-footer.md, used word for word. */
const ms = {
  partners: {
    title: 'Rakan kongsi',
    description: 'Terokai cadangan Misi 100,000 KM dan peluang kerjasama bersama Jejak Masjid melalui kempen, produk, kandungan, program komuniti atau teknologi.',
    hero: 'Bantu orang ramai singgah di masjid.',
    pdf: 'Ringkasan percubaan (PDF)',
    contact: 'Hubungi kami',
    whoTitle: 'Siapa kami',
    who: 'Pengguna Jejak Masjid mencari tempat solat berdekatan, sama ada di rumah, di tempat kerja atau dalam perjalanan, mendaftar masuk apabila tiba, dan menyimpan rekod peribadi masjid dan surau yang pernah mereka singgahi. Aplikasi ini dibangunkan dan diuruskan di Putrajaya oleh pengasasnya, Loqman Al Hakim Aripin, dan dikendalikan oleh Jejak Manfaat Digital Solutions.',
    waysTitle: 'Apa matlamat anda?',
    ways: [
      { title: 'Terbitkan cerita', body: 'Pilih satu judul tentang sejarah tempatan. Kita boleh perkenalkan petikan berlesen dan pautan ke halaman buku supaya pembaca boleh meneroka selanjutnya.' },
      { title: 'Teroka warisan', body: 'Kongsikan lokasi dan kisah yang dibenarkan. Kita boleh susun panduan supaya pembaca boleh memilih persinggahan sebelum bertolak.' },
      { title: 'Taja cerita', body: 'Biayai penulisan atau ilustrasi untuk bacaan percuma. Nama penaja dinyatakan dengan jelas. Semakan fakta kekal di bawah tanggungjawab editorial Jejak Masjid.' },
    ],
    stepsTitle: 'Bagaimana kita bermula?',
    steps: [
      'Kongsikan tujuan, lokasi dan tarikh cadangan.',
      'Kita semak kesesuaian, hak bahan dan fungsi yang tersedia.',
      'Kita persetujui skop, kos, tanggungjawab dan ukuran kejayaan secara bertulis.',
      'Selepas program, kita bincangkan hasil dan apa yang boleh diperbaiki.',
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
    description: 'Create one useful guide with Jejak Masjid. Check a detail, agree on the wording and share it with both communities. No fee for the pilot.',
    hero: 'One guide, two communities.',
    pdf: 'Download partner profile (PDF)',
    contact: 'Contact us',
    whoTitle: 'Who we are',
    who: 'People use Jejak Masjid to find a place to pray close to home, at work or on the road, check in when they arrive, and keep a private record of where they have prayed. The app is built and run in Putrajaya by its founder, Loqman Al Hakim Aripin, and operated by Jejak Manfaat Digital Solutions.',
    waysTitle: 'What could we make together?',
    ways: [
      { title: 'Finding the surau', body: 'Confirm a floor, landmark and accessible route. We turn your directions into a card visitors can save. Corrections are welcome even if you never share it.' },
      { title: 'A community tip', body: 'Check a practical tip that answers a question your team often receives. We write the post and link to your original guidance.' },
      { title: 'One masjid, one story', body: 'Recommend a title or check a short local story. We credit the source. No book excerpts, images or logos without permission.' },
    ],
    stepsTitle: 'How the pilot works',
    steps: [
      'Pick one reader question and the channel each side can use.',
      'We draft one shareable card and a caption. You check the facts.',
      'Both sides approve the final wording, credit, link and date in writing. Each shares once.',
      'After seven days, we compare the public posts and any available aggregate link taps. We do not promise reach or sales.',
    ],
    stepsNote: 'There is no fee for this pilot. No installation, custom software or access to personal records is required. In-app campaigns are not included.',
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
