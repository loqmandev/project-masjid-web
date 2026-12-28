/** Versi Bahasa Melayu Dasar Privasi. Kekalkan selari dengan PrivacyPolicy.tsx (versi Inggeris). */
const PrivacyPolicyMs = () => {
  return (
    <>

        <h2>1. Pengenalan</h2>
        <p>
          Selamat datang ke Jejak Masjid. Kami komited untuk melindungi privasi anda. Dasar Privasi ini menerangkan cara kami mengumpul, menggunakan, mendedahkan dan melindungi maklumat anda apabila anda menggunakan aplikasi mudah alih dan laman web kami (secara keseluruhannya, "Perkhidmatan"). Sila baca dasar ini dengan teliti. Jika anda tidak bersetuju dengan terma dasar privasi ini, sila jangan gunakan Perkhidmatan.
        </p>

        <h2>2. Maklumat yang Kami Kumpul</h2>
        <h3>Data Peribadi</h3>
        <p>
          Kami mengumpul maklumat yang boleh mengenal pasti diri anda ("Data Peribadi") yang anda berikan secara sukarela apabila anda mendaftar dengan Perkhidmatan, menyatakan minat untuk mendapatkan maklumat tentang kami atau produk dan perkhidmatan kami, mengambil bahagian dalam aktiviti di Perkhidmatan, atau menghubungi kami.
        </p>
        <p>
          Data Peribadi yang kami kumpul bergantung pada konteks interaksi anda dengan kami dan Perkhidmatan, pilihan yang anda buat, serta produk dan ciri yang anda gunakan. Data Peribadi yang mungkin kami kumpul termasuk:
        </p>
        <ul>
          <li>Alamat e-mel dan pengecam unik daripada penyedia pihak ketiga anda (Google atau Apple), yang digunakan sebagai pengecam akaun anda.</li>
          <li>Nama pengguna yang anda cipta dalam aplikasi (berasingan daripada nama profil yang diberikan oleh perkhidmatan pihak ketiga).</li>
          <li>Gambar profil, yang boleh diambil daripada penyedia pihak ketiga anda (Google, Apple) atau dimuat naik sendiri oleh anda.</li>
        </ul>

        <h3>Data Lokasi</h3>
        <p>
          Semasa anda menggunakan aplikasi, kami menggunakan lokasi peranti anda untuk menunjukkan masjid berdekatan dan waktu solat bagi kawasan anda, serta untuk mengesahkan bahawa daftar masuk (check-in) dan daftar keluar (check-out) benar-benar berlaku di masjid yang anda pilih.
        </p>
        <p>
          Untuk menjawab permintaan senarai masjid berdekatan atau waktu solat, peranti anda menghantar lokasinya ke pelayan kami. Kami menggunakannya hanya untuk menjawab permintaan itu dan tidak menyimpannya.
        </p>
        <p>
          Apabila anda daftar masuk, kami menyimpan koordinat daftar masuk dan daftar keluar anda, ketepatan yang dilaporkan oleh peranti anda, alamat IP anda dan ejen pengguna (user agent) peranti anda, bersama rekod kunjungan tersebut. Pada Android, kami juga menyimpan sama ada telefon anda melaporkan lokasi simulasi (mock). Jika sesuatu cubaan daftar masuk ditolak (contohnya kerana anda terlalu jauh dari masjid, ketepatan lokasi yang dilaporkan oleh telefon anda terlalu rendah, anda baru sahaja daftar masuk, atau lokasi anda berubah lebih pantas daripada yang mungkin dilalui, yang boleh menandakan lokasi palsu), kami menyimpan koordinat, ketepatan, alamat IP dan ejen pengguna bagi cubaan yang ditolak itu. Inilah yang membolehkan sesuatu kunjungan disahkan, bukan sekadar didakwa, dan cara kami mengesan lokasi GPS palsu.
        </p>
        <p>
          Jika anda melaporkan masjid atau surau yang tiada dalam aplikasi, kami menyimpan lokasi yang anda tandakan untuknya. Jika anda memulakan kunjungan di situ, lokasi daftar masuk dan daftar keluarnya disimpan dengan cara yang sama.
        </p>
        <p>
          <strong>Lokasi latar belakang.</strong> Jejak Masjid menggunakan lokasi anda di latar belakang hanya jika anda membenarkan akses lokasi "Always" (iPhone) atau "Allow all the time" (Android). Lokasi itu kemudian digunakan hanya untuk perkara berikut:
        </p>
        <ul>
          <li>
            <strong>Nearby Masjid Reminders</strong> (peringatan masjid berdekatan), jika anda menghidupkannya. Telefon anda mengesan apabila anda tiba berhampiran masjid, walaupun aplikasi ditutup, dan mengingatkan anda untuk daftar masuk. Semasa anda bergerak, telefon anda juga meminta senarai masjid berdekatan daripada pelayan kami, seperti yang diterangkan di atas, supaya peringatan dan masjid terdekat yang dipaparkan dalam widget aplikasi sentiasa terkini.
          </li>
          <li>
            <strong>Check-out Reminders</strong> (peringatan daftar keluar), selepas anda daftar masuk. Telefon anda mengesan apabila anda meninggalkan masjid itu dan mengingatkan anda untuk daftar keluar. Jika "Check out automatically when I leave" dihidupkan, aplikasi akan membuat daftar keluar bagi pihak anda, dan lokasi anda pada ketika itu disimpan bersama daftar keluar tersebut seperti yang diterangkan di atas.
          </li>
        </ul>
        <p>
          Lokasi latar belakang tidak akan sekali-kali mendaftar masuk anda secara automatik. Anda boleh mematikan Nearby Masjid Reminders, Check-out Reminders dan daftar keluar automatik pada bila-bila masa di Settings (Tetapan) aplikasi, atau menukar akses lokasi dalam tetapan telefon anda.
        </p>
        <p>
          <strong>Motion &amp; Fitness.</strong> Pada iPhone, apabila anda menghidupkan Nearby Masjid Reminders, aplikasi akan meminta akses Motion &amp; Fitness (pergerakan dan kecergasan). Jika anda membenarkannya, aplikasi menggunakannya untuk mengenal pasti sama ada anda berada dalam kenderaan, supaya anda tidak diingatkan semasa memandu melepasi masjid. Data pergerakan ini digunakan hanya pada telefon anda dan tidak dihantar kepada kami. Laporan ranap dan ralat kami (lihat di bawah) mungkin mencatatkan bahawa sesuatu peringatan dilangkau kerana anda kelihatan sedang memandu. Pada Android, aplikasi tidak menggunakan pengecaman aktiviti; sebaliknya ia menggunakan kelajuan yang dilaporkan bersama lokasi anda.
        </p>
        <p>
          Kami tidak menjual data lokasi dan kami tidak berkongsinya dengan pengiklan atau penyedia analitik. Aplikasi ini tidak mengandungi SDK pengiklanan atau penjejakan merentas aplikasi. Namun, aplikasi ini menggunakan dua perkhidmatan pihak ketiga:
        </p>
        <ul>
          <li>
            <strong>Sentry</strong>, untuk laporan ranap (crash) dan ralat. Apabila aplikasi ranap atau menghadapi ralat, laporan dihantar kepada Sentry dengan butiran teknikal seperti ralat itu, model peranti, sistem pengendalian dan versi aplikasi anda, serta sama ada aplikasi sedang dibuka atau berjalan di latar belakang. Sentry juga mengira sesi aplikasi supaya kami dapat melihat kekerapan aplikasi ranap. Aplikasi ini ditetapkan untuk membuang koordinat lokasi dan bahagian pertanyaan (query) alamat web, yang boleh mengandungi lokasi anda, daripada laporan ini, dan tidak menyertakan nama, e-mel atau ID akaun anda. Lihat <a href="https://sentry.io/privacy/" target="_blank" rel="noopener">Dasar Privasi Sentry</a>.
          </li>
          <li>
            <strong>RevenueCat</strong>, untuk memproses langganan dalam aplikasi apabila langganan ditawarkan dalam aplikasi. RevenueCat digunakan hanya apabila anda membuka skrin langganan. RevenueCat kemudian menerima ID profil Jejak Masjid anda (satu kod, bukan nama atau e-mel anda), butiran pembelian anda daripada Apple atau Google dan maklumat asas peranti, supaya langganan anda dapat disahkan dan dipulihkan. Lihat <a href="https://www.revenuecat.com/privacy/" target="_blank" rel="noopener">Dasar Privasi RevenueCat</a>.
          </li>
        </ul>
        <p id="travel-mode">
          <strong>Travel Mode.</strong> Travel Mode ialah ciri pilihan yang, apabila tersedia dalam aplikasi, boleh membantu melindungi streak solat anda pada hari anda tidak dapat daftar masuk kerana sedang dalam perjalanan. Ia menggunakan lokasi anda hanya semasa aplikasi dibuka, tidak sekali-kali di latar belakang, dan ia memulakan perjalanan hanya selepas anda menjawab ya.
        </p>
        <p>
          Apabila anda membuka aplikasi, peranti anda membandingkan lokasinya dengan masjid tempat anda biasanya daftar masuk. Kami menentukan masjid ini daripada sejarah daftar masuk anda sendiri dan menghantarnya ke peranti anda, dan perbandingan itu dibuat pada peranti anda. Jika anda kelihatan berada jauh daripadanya, aplikasi akan bertanya sama ada anda sedang dalam perjalanan. Untuk menyemak sama ada terdapat masjid atau surau berdaftar berhampiran anda, peranti anda mungkin menghantar lokasinya ke pelayan kami. Kami menggunakannya hanya untuk menjawab semakan itu dan tidak menyimpannya.
        </p>
        <p>
          Kami merekodkan perjalanan hanya jika anda menjawab ya. Kami kemudian merekodkan masa perjalanan bermula dan tamat, julat jarak (contohnya "lebih 300 km") dan sama ada daftar masuk terhad di tempat anda berada, tetapi bukan lokasi anda. Semasa perjalanan aktif, setiap kali anda membuka aplikasi, peranti anda memaklumkan kepada kami, dalam bentuk anggaran yang sama, sama ada anda masih berada jauh atau telah kembali. Kami menggunakan maklumat ini hanya untuk menentukan sama ada Travel Mode boleh melindungi streak solat. Kami juga menyimpan jawapan anda kepada "Are you travelling?", dengan ID berkod dan bukan nama atau e-mel anda, untuk menilai keberkesanan Travel Mode. Kami tidak menggunakan maklumat ini untuk pengiklanan dan tidak berkongsinya, kecuali dengan penyedia pengehosan kami. Anda boleh menghentikan Travel Mode pada bila-bila masa di Settings (Tetapan) aplikasi.
        </p>
        <p>
          <strong>Penggunaan aplikasi.</strong> Apabila anda log masuk, kami merekodkan hari-hari anda membuka aplikasi, bersama jenis peranti anda (iOS atau Android) dan versi aplikasi. Kami menggunakan maklumat ini hanya untuk memahami berapa ramai orang menggunakan Jejak Masjid dan ciri yang mereka gunakan. Maklumat ini disimpan di pelayan kami sendiri dengan ID berkod, bukan nama atau e-mel anda, dan ia tidak sekali-kali mengandungi lokasi anda. Kami tidak berkongsinya atau menggunakannya untuk pengiklanan. Kami memadamkannya dalam masa 7 hari selepas anda memadamkan akaun anda.
        </p>
        <p>
          Data lokasi yang disertakan bersama kunjungan anda disimpan selagi akaun anda wujud. Memadamkan akaun anda akan memadamkan rekod kunjungan anda dan data lokasi yang disertakan bersamanya.
        </p>

        <h3>Sejarah Kunjungan Masjid</h3>
        <p>
          Kami menyimpan rekod masjid yang telah anda kunjungi. Secara lalai, sejarah kunjungan anda adalah peribadi kepada akaun anda dan tidak boleh dilihat oleh pengguna lain.
        </p>
        <p>
          Terdapat satu pengecualian yang anda kawal. Jika anda menyertai Prayer Circle, daftar masuk anda yang telah lengkap akan dipaparkan dalam aktiviti bersama Circle itu kepada ahlinya, dan satu tetapan berasingan menentukan sama ada nama masjid dipaparkan atau disembunyikan. Jika anda tidak menyertai mana-mana Circle, sejarah anda kekal peribadi.
        </p>

        <h3>Data Penggunaan</h3>
        <p>
          Apabila anda mengakses Perkhidmatan, kami mungkin mengumpul maklumat tertentu secara automatik, termasuk alamat IP anda, jenis pelayar, sistem pengendalian, masa akses dan halaman yang anda lihat sejurus sebelum dan selepas mengakses Perkhidmatan.
        </p>
        <p>
          Halaman masjid boleh memaparkan peta daripada Google Maps. Apabila peta dimuatkan, Google menerima alamat IP anda dan mungkin menetapkan kuki, tertakluk kepada <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Dasar Privasi Google</a>.
        </p>
        <p>
          Jika anda menyokong Jejak Masjid melalui CHIP di laman web kami, kami menghantar alamat e-mel dan jumlah sumbangan anda kepada CHIP supaya CHIP dapat memproses bayaran dan menghantar resit kepada anda melalui e-mel. Anda memasukkan nama penuh dan butiran pembayaran di halaman CHIP, bukan di laman kami. Kami tidak menyimpan nama atau alamat e-mel anda di laman web kami, tetapi kami boleh melihatnya bersama sumbangan anda dalam akaun CHIP kami. Lihat <a href="https://www.chip-in.asia/privacy-policy" target="_blank" rel="noopener">Dasar Privasi CHIP</a>.
        </p>
        <p>
          Kami tidak meminta maklumat tentang bangsa, etnik, kesihatan atau kewangan anda. Jejak Masjid merekodkan masjid yang anda kunjungi dan, apabila anda daftar masuk pada waktu solat, solat yang anda hadiri serta streak solat anda. Maklumat ini boleh menggambarkan amalan agama anda. Kami menggunakannya hanya untuk menyediakan ciri-ciri ini kepada anda, menyimpannya secara peribadi kepada akaun anda seperti yang diterangkan di atas, dan tidak sekali-kali menggunakannya untuk pengiklanan.
        </p>

        <h2>3. Cara Kami Menggunakan Maklumat Anda</h2>
        <p>Kami menggunakan maklumat yang kami kumpul atau terima:</p>
        <ul>
          <li>Untuk memudahkan pendaftaran akaun dan log masuk melalui pengesahan tanpa kata laluan (kod OTP yang dihantar ke e-mel) atau penyedia OAuth (Google, Apple).</li>
          <li><strong>Penting:</strong> Kami TIDAK menyimpan kata laluan dalam pangkalan data kami. Semua pengesahan adalah tanpa kata laluan.</li>
          <li>Untuk mencari masjid berdekatan dan menunjukkan waktu solat bagi kawasan anda menggunakan lokasi peranti anda, untuk mengesahkan daftar masuk dan daftar keluar, dan, jika anda membenarkan lokasi latar belakang, untuk menghantar Nearby Masjid Reminders dan Check-out Reminders (lihat Data Lokasi di atas untuk maklumat yang disimpan).</li>
          <li>Untuk merekodkan sejarah kunjungan masjid peribadi anda sebagai rujukan anda sendiri.</li>
          <li>Untuk memaparkan nama pengguna dan gambar profil anda di papan pendahulu (jika anda memilih untuk menyertainya).</li>
          <li>Untuk menghantar komunikasi pemasaran dan promosi kepada anda (jika anda memilih untuk menerimanya).</li>
          <li>Untuk menjawab pertanyaan anda dan memberikan sokongan.</li>
          <li>Untuk meminta maklum balas dan menghubungi anda tentang penggunaan Perkhidmatan kami.</li>
          <li>Untuk menyediakan, mengendalikan dan menyelenggara Perkhidmatan kami.</li>
          <li>Untuk menambah baik, memperibadikan dan mengembangkan Perkhidmatan kami.</li>
          <li>Untuk memahami dan menganalisis cara anda menggunakan Perkhidmatan kami.</li>
        </ul>

        <h2>4. Papan Pendahulu dan Paparan Awam</h2>
        <p>
          Perkhidmatan kami termasuk ciri papan pendahulu (leaderboard) yang memaparkan maklumat pengguna tertentu. Berikut perkara yang perlu anda ketahui:
        </p>
        <ul>
          <li><strong>Maklumat yang Dipaparkan:</strong> Papan pendahulu memaparkan nama pengguna anda (yang dicipta dalam aplikasi, bukan nama profil pihak ketiga anda) dan gambar profil anda.</li>
          <li><strong>Gambar Profil:</strong> Gambar profil anda boleh diambil daripada penyedia pihak ketiga anda (Google, Apple) atau dimuat naik sendiri oleh anda.</li>
          <li><strong>Pilihan Privasi:</strong> Anda boleh memilih untuk menyembunyikan nama anda di papan pendahulu. Apabila pilihan ini dihidupkan, nama anda akan dipaparkan sebagai "Anonymous" atau nama ganti, bukan nama pengguna anda.</li>
          <li><strong>Ulasan:</strong> Ulasan yang anda tulis dalam aplikasi (penilaian bintang dan tip ringkas anda) adalah umum. Ulasan itu dipaparkan dalam aplikasi dan di halaman masjid di jejakmasjid.my, tanpa nama anda.</li>
          <li><strong>Yang TIDAK Dikongsi:</strong> Sejarah kunjungan masjid, alamat e-mel dan pengecam unik anda TIDAK SEKALI-KALI dipaparkan di papan pendahulu atau dikongsi dengan pengguna lain.</li>
        </ul>

        <h2>5. Pendedahan Maklumat Anda</h2>
        <p>
          Kami tidak menjual, memperdagangkan, menyewakan atau memindahkan Data Peribadi anda kepada pihak luar tanpa persetujuan anda, kecuali seperti yang diterangkan dalam Dasar Privasi ini.
        </p>
        <p>
          <strong>Komitmen Privasi:</strong>
        </p>
        <ul>
          <li>Sejarah kunjungan masjid anda TIDAK SEKALI-KALI dikongsi dengan pengguna lain.</li>
          <li>Papan pendahulu hanya memaparkan maklumat umum (nama pengguna, gambar profil) yang boleh anda pilih untuk disembunyikan.</li>
          <li>Kami menyimpan lokasi anda seperti yang diterangkan di bawah Data Lokasi, dan kami tidak sekali-kali menjualnya atau menggunakannya untuk pengiklanan. Kami berkongsinya hanya dengan penyedia perkhidmatan yang memprosesnya bagi pihak kami: penyedia pengehosan kami dan, apabila anda melaporkan masjid atau surau yang tiada dalam aplikasi, Google Maps dan perkhidmatan semakan AI yang membantu kami menyemak tempat yang anda laporkan.</li>
        </ul>
        <ul>
          <li>
            <strong>Menurut Undang-undang atau untuk Melindungi Hak:</strong> Jika kami percaya bahawa pendedahan maklumat tentang anda perlu untuk mematuhi proses undang-undang, menyiasat atau memulihkan kemungkinan pelanggaran dasar kami, atau melindungi hak, harta dan keselamatan orang lain, kami boleh berkongsi maklumat anda seperti yang dibenarkan atau dikehendaki oleh mana-mana undang-undang, peraturan atau regulasi yang terpakai.
          </li>
          <li>
            <strong>Penyedia Perkhidmatan Pihak Ketiga:</strong> Kami boleh berkongsi maklumat anda dengan pihak ketiga yang melaksanakan perkhidmatan untuk kami atau bagi pihak kami, termasuk pemprosesan bayaran, analisis data, penghantaran e-mel, perkhidmatan pengehosan, khidmat pelanggan dan bantuan pemasaran. Kami tidak menggunakan analitik pihak ketiga yang menjejak aktiviti anda merentasi laman web.
          </li>
        </ul>
        <p>
          Bagi tujuan pengesahan Google OAuth, kami menyatakan dengan jelas bahawa:
          <ul>
            <li>Kami hanya mengakses alamat e-mel dan maklumat profil asas anda (nama, gambar profil) untuk memudahkan pendaftaran akaun dan log masuk anda.</li>
            <li>Kami tidak memindahkan data ini kepada mana-mana pihak ketiga lain.</li>
            <li>Kami tidak menggunakan data ini untuk pengiklanan yang diperibadikan.</li>
            <li>Kami tidak menjual data pengguna.</li>
            <li>Kami hanya menggunakan data ini untuk menyediakan fungsi teras Jejak Masjid, iaitu membantu anda merekod dan mengingati kunjungan anda ke masjid.</li>
          </ul>
        </p>

        <h2>6. Keselamatan Data</h2>
        <p>
          Kami menggunakan langkah keselamatan pentadbiran, teknikal dan fizikal untuk membantu melindungi Data Peribadi anda. Walaupun kami telah mengambil langkah yang munasabah untuk melindungi Data Peribadi yang anda berikan, sila ambil maklum bahawa walau apa pun usaha kami, tiada langkah keselamatan yang sempurna atau tidak boleh ditembusi, dan tiada kaedah penghantaran data yang dapat dijamin bebas daripada pintasan atau sebarang bentuk penyalahgunaan lain.
        </p>

        <h2>7. Hak Anda</h2>
        <p>
          Anda berhak untuk mengakses, mengemas kini atau memadamkan Data Peribadi anda yang kami simpan. Anda boleh berbuat demikian dengan menghubungi kami secara terus.
        </p>

        <h2>8. Perubahan kepada Dasar Privasi Ini</h2>
        <p>
          Kami mungkin mengemas kini Dasar Privasi kami dari semasa ke semasa. Kami akan memaklumkan sebarang perubahan dengan menyiarkan Dasar Privasi yang baharu di halaman ini dan mengemas kini tarikh "Kemas kini terakhir".
        </p>

        <h2>9. Hubungi Kami</h2>
        <p>
          Jika anda mempunyai sebarang soalan atau cadangan tentang Dasar Privasi kami, sila hubungi kami di <a href="mailto:admin@jejakmasjid.my">admin@jejakmasjid.my</a>
        </p>
    </>
  );
};

export default PrivacyPolicyMs;
