import { IBADAH_ALTERNATES, type Locale } from './i18n'

export type FeatureScreen = {
  id: string
  title: string
  copy: string
  alt: string
  // Vertical bounds in thousandths of the original. Screens without bounds open only in the viewer.
  focus?: readonly [from: number, to: number]
  action?: { label: string; href: string } | { label: string; sample: 'conversation' | 'register' }
}

function gallery(locale: Locale) {
  const t = (ms: string, en: string) => locale === 'ms' ? ms : en
  const featured: FeatureScreen[] = [
    {
      id: 'nearby',
      focus: [238, 802],
      title: t('Masjid dan surau berdekatan', 'Nearby mosques and prayer rooms'),
      copy: t('Cari masjid dan surau pada peta. Tekan penanda lokasi untuk menyemak jarak dan mendapatkan arah.', 'Find a mosque or prayer room on the map. Tap a pin to see how far away it is and get directions.'),
      alt: t('Peta dengan penanda masjid, jarak dan butang arah.', 'Map with a selected mosque, its distance and the Directions button.'),
    },
    {
      id: 'saved',
      focus: [122, 780],
      title: 'Wishlist',
      copy: t('Senaraikan masjid dan surau yang ingin dikunjungi. Kongsi senarai dengan rakan dan lihat tempat yang sudah anda singgahi.', 'Save places you’d like to visit and share your list with friends. Each place gets ticked off when you complete a visit.'),
      alt: t('Wishlist dengan senarai tempat, tanda kunjungan dan pilihan untuk berkongsi.', 'A saved Wishlist with places, visit checkboxes and a Share button.'),
    },
    {
      id: 'profile',
      focus: [126, 595],
      title: t('Profil masjid', 'Mosque profiles'),
      copy: t('Lihat rekod solat anda di setiap masjid mengikut waktu. Anda juga boleh menyemak program dan ulasan pengunjung di situ.', 'See which prayers you’ve recorded at a mosque and how often. You can also check upcoming programmes and read visitor reviews.'),
      alt: t('Profil masjid dengan arah, butang Wishlist dan rekod kunjungan mengikut waktu solat.', 'Mosque profile with directions, a Wishlist button and personal prayer counts.'),
    },
    {
      id: 'sharing',
      focus: [122, 598],
      title: 'Prayer Circle',
      copy: t('Kongsi rekod daftar masuk dengan keluarga atau rakan dalam kumpulan kecil untuk saling memberi semangat. Anda boleh merahsiakan nama masjid.', 'Create a small group with family or friends to share check-ins and encourage one another. You choose whether to show the mosque’s name.'),
      alt: t('Pilihan untuk berkongsi nama masjid dan menerima notifikasi semasa menyertai Prayer Circle.', 'Prayer Circle controls for sharing mosque names and receiving check-in notifications.'),
      action: { label: t('Lihat contoh perbualan', 'See a sample conversation'), sample: 'conversation' },
    },
    {
      id: 'review',
      focus: [98, 520],
      title: t('Ulasan pengunjung', 'Visitor reviews'),
      copy: t('Selepas daftar keluar, beri penilaian dan kongsi tip tentang masjid untuk membantu pengunjung lain.', 'After you check out, rate your visit and leave a helpful tip for the next visitor.'),
      alt: t('Borang ulasan selepas kunjungan dengan penilaian bintang dan ruang untuk tip.', 'Post-visit review form with a star rating and an optional tip.'),
    },
    {
      id: 'train',
      focus: [236, 517],
      title: t('Masjid dekat stesen', 'Mosques near stations'),
      copy: t('Pilih stesen untuk melihat masjid dan surau berdekatan. Bandingkan anggaran masa berjalan kaki dari stesen ke setiap tempat.', 'Choose a station to see nearby mosques and prayer rooms. Compare the estimated walking time from the station to each one.'),
      alt: t('Senarai tempat solat berdekatan stesen dengan anggaran masa berjalan kaki.', 'A station’s list of nearby places to pray, each with an estimated walking time.'),
      action: { label: t('Cari stesen', 'Find a station'), href: '/panduan-tren' },
    },
  ]
  const examples: FeatureScreen[] = [
    {
      id: 'today',
      focus: [123, 359],
      title: t('Waktu solat', 'Prayer times'),
      copy: t('Semak jadual lima waktu mengikut lokasi anda dan lihat baki masa sebelum masuk waktu solat seterusnya.', 'Check the five daily prayer times for your location and see how long you have until the next prayer.'),
      alt: t('Jadual waktu solat harian dan kiraan masa ke solat seterusnya.', 'Daily prayer schedule with a countdown to the next prayer.'),
    },
    {
      id: 'collections',
      focus: [266, 722],
      title: t('Pasport digital', 'Digital passport'),
      copy: t('Setiap kali anda daftar masuk, kunjungan itu direkodkan dalam pasport. Lihat semula masjid yang pernah dikunjungi dan lencana yang dikumpul.', 'Each check-in adds a visit to your passport. Look back at the mosques you’ve visited and the badges you’ve collected.'),
      alt: t('Koleksi dalam pasport termasuk masjid yang pernah dikunjungi, lencana dan sejarah daftar masuk.', 'Passport collections including visited mosques, badges and check-in history.'),
    },
    {
      id: 'programs',
      focus: [46, 295],
      title: t('Program masjid', 'Mosque programmes'),
      copy: t('Cari kuliah, kelas dan aktiviti di masjid berdekatan atau yang anda ikuti. Semak jadual dan daftar dalam aplikasi jika pendaftaran dibuka.', 'Find talks, classes and activities at nearby mosques or ones you follow. Check the schedule and sign up in the app when registration is open.'),
      alt: t('Jadual mingguan dengan penapis untuk program berdekatan dan masjid yang diikuti.', 'Weekly programme schedule with filters for nearby mosques and those you follow.'),
      action: { label: t('Lihat contoh pendaftaran', 'See a registration example'), sample: 'register' },
    },
    {
      id: 'community',
      focus: [299, 563],
      title: t('Komuniti', 'Community'),
      copy: t('Cari rakan dan ikuti pengumuman Jejak Masjid. Buka Jejak Ibadah di sini untuk mendaftar minat bagi akikah.', 'Find friends and read updates from Jejak Masjid. Open Jejak Ibadah here to register your interest in akikah.'),
      alt: t('Bahagian rakan, papan pengumuman dan pautan Jejak Ibadah dalam Komuniti.', 'Friends, announcements and the Jejak Ibadah link in Community.'),
      action: { label: t('Tentang Jejak Ibadah', 'About Jejak Ibadah'), href: IBADAH_ALTERNATES[locale] },
    },
    {
      id: 'register',
      title: t('Pendaftaran program', 'Programme registration'),
      copy: t('Semak tarikh, tempat dan kekosongan sebelum mendaftar.', 'Check the date, venue and available places before signing up.'),
      alt: t('Butiran program dan butang pendaftaran.', 'Programme details and registration button.'),
    },
    {
      id: 'conversation',
      title: 'Prayer Circle',
      copy: t('Ahli kumpulan boleh membalas daftar masuk dengan kata-kata semangat.', 'Circle members can reply to a check-in with a message of encouragement.'),
      alt: t('Contoh perbualan kumpulan dengan daftar masuk dan balasan ahli.', 'Sample group conversation with a check-in and a reply from another member.'),
    },
  ]
  return {
    featured, examples,
    hint: t('Tekan gambar untuk melihat skrin penuh.', 'Tap an image to see the full screen.'),
    expand: t('Lihat skrin penuh', 'See full screen'),
    expandSample: t('Lihat skrin penuh dengan data ujian', 'See full screen with sample data'),
    previous: t('Sebelumnya', 'Previous'),
    next: t('Seterusnya', 'Next'),
    close: t('Tutup', 'Close'),
    all: t('Lihat semua ciri', 'See all features'),
    more: t('Ciri lain', 'More features'),
    testLabel: t('Data ujian', 'Test data'),
    testNote: t('Paparan di bawah menggunakan data ujian.', 'These screenshots use sample data.'),
    source: t('Versi ujian Android · Disember 2026. Lokasi sebenar dengan contoh rekod kunjungan.', 'Android test build · December 2026. Real locations, sample visit history.'),
  }
}

export const featureGallery = { ms: gallery('ms'), en: gallery('en') }
export type Gallery = (typeof featureGallery)[Locale]
