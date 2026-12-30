import { useState } from 'react'
import Header from './Header'
import Footer from './Footer'
import CompanyDetails from './CompanyDetails'
import { validPublicStats, statsDate, statsNumber } from '@/lib/public-stats'
import { PressLinks } from './TrustStrip'
import { Container } from './ui/Section'
import { COMPANY, partnerProfileUrl } from '@/lib/company'
import type { Locale } from '@/lib/i18n'
import { partnersCopy } from '@/lib/partners-copy'
import type { PublicStats as Stats } from '@/lib/public-stats'
import './rakan.css'

const copy = partnersCopy('ms').partners
const ideas = [
  [
    'Kempen',
    'Kempen bersama untuk musim balik kampung',
    'Kongsi tema, tempoh dan sasaran kempen. Bantu sebarkan jemputan melalui saluran anda.',
    'Bahan kempen untuk dikongsi, kredit jenama dan ringkasan penyertaan mengikut skop yang dipersetujui.',
  ],
  [
    'Produk',
    'Kit perjalanan untuk keluarga',
    'Sediakan kelengkapan musafir untuk diedarkan oleh penganjur program komuniti.',
    'Penghargaan pada bahan program dan ringkasan bilangan kit yang diedarkan oleh penganjur.',
  ],
  [
    'Kandungan',
    'Satu masjid, satu cerita',
    'Penerbit atau kedai buku pilih satu judul yang membantu pembaca mengenali sejarah masjid.',
    'Kad cerita untuk dikongsi dengan kredit dan pautan ke halaman buku yang dipersetujui.',
  ],
  [
    'Komuniti & CSR',
    'Panduan mesra pengguna kerusi roda',
    'Bantu semak laluan dari tempat letak kereta ke pintu masuk bersama komuniti setempat.',
    'Panduan yang boleh digunakan oleh pengunjung dan senarai lokasi yang berjaya disemak.',
  ],
  [
    'Teknologi',
    'Permudah tetamu mencari surau',
    'Kongsi contoh perjalanan pelanggan dalam laman tempahan anda.',
    'Cadangan pautan ke panduan sedia ada dan teks untuk e-mel tempahan. Integrasi khas dibincangkan berasingan.',
  ],
] as const
const draftLimit = 1200
const general = 'kerjasama dengan Jejak Masjid'
const intro = (topic: string) =>
  `Salam Loqman, saya berminat untuk berbincang tentang ${topic}.`

/** This is the live guide visitors can open, separate from the proposed campaign. */
export function GuideCard({ locale }: { locale: Locale }) {
  return (
    <a className="jm-guide-card" href="/stesen/masjid-jamek">
      <img src="/revamp/jamek.webp" width={810} height={579} alt="" />
      <span className="jm-guide-lines">
        <span>KJ</span> <span>AG</span> <span>SP</span>
        {locale === 'ms' ? 'Stesen Masjid Jamek' : 'Masjid Jamek station'}
      </span>
      <b>Masjid Jamek Sultan Abdul Samad</b>
      <span>{locale === 'ms' ? 'Buka panduan sebenar' : 'See a live station guide (Malay)'} ↗</span>
    </a>
  )
}

export default function Rakan({ stats }: { stats: Stats | null }) {
  const data = validPublicStats(stats),
    number = statsNumber('ms')
  const [selected, setSelected] = useState(0)
  const [, title, give, get] = ideas[selected]
  const [topic, setTopic] = useState(general)
  const [message, setMessage] = useState(intro(general))
  const encoded = encodeURIComponent(message)
  function choose(next: string) {
    const old = intro(topic)
    // Only replace our own greeting. Never prepend to or truncate a visitor's text.
    if (message && !message.startsWith(old)) return
    const updated = intro(next) + message.slice(old.length)
    if (updated.length > draftLimit) return
    setMessage(updated)
    setTopic(next)
  }
  return (
    <>
      <Header />
      <main id="main-content" className="jm-interior jm-rakan">
        <div className="r-wrap">
          <div className="jm-paper">
            <div className="r-grid r-inner">
              <div>
                <div className="k">Rakan kerjasama</div>
                <h1 className="jm-display">
                  Bantu orang ramai <br />
                  <em>singgah di masjid.</em>
                </h1>
                <p>
                  Jejak Masjid ialah aplikasi percuma untuk mencari masjid dan
                  surau. Bersama jenama anda, kami boleh hasilkan panduan untuk
                  pelanggan, anjurkan kempen atau jayakan program komuniti.
                </p>
                <a className="btn" href="#peluang">
                  Pilih cara kerjasama ↓
                </a>
                <a id="idea" onClick={() => choose(general)} href="#hubungi">
                  Saya ada idea ↗
                </a>
                <a className="jm-campaign-link" href="#misi">
                  Terokai cadangan kempen ↓
                </a>
              </div>
              <GuideCard locale="ms" />
            </div>
          </div>
          <div className="r-inner">
            {data && (
              <section
                id="angka"
                className="band"
                aria-label="Aktiviti dalam aplikasi"
              >
                <div className="row">
                  <div className="k">Aktiviti dalam aplikasi · 30 hari</div>
                  <a href="/#angka">
                    <time dateTime={data.computedAt}>
                      {statsDate(data.computedAt, 'ms')} MYT
                    </time>{' '}
                    ↗
                  </a>
                </div>
                <div className="numbers">
                  <div>
                    <strong>
                      {number.format(data.visits30d.activeVisitors)}
                    </strong>{' '}
                    pengunjung aktif
                  </div>
                  <div>
                    <strong>{number.format(data.visits30d.completed)}</strong>{' '}
                    kunjungan selesai
                  </div>
                  <div>
                    <strong>
                      {number.format(data.visits30d.uniqueMasjids)}
                    </strong>{' '}
                    masjid berbeza dikunjungi
                  </div>
                </div>
                <small>
                  Semua negara. Kunjungan termasuk lawatan berulang. Angka ini
                  bukan anggaran capaian iklan.
                </small>
              </section>
            )}
            <section className="r-block" id="misi">
              <div className="k">Jejak Masjid Malaysia · Dalam perancangan</div>
              <h2>Apa makna 100,000 km?</h2>
              <div className="pair">
                <div>
                  <p>
                    Bayangkan seorang musafir singgah di masjid sepanjang
                    perjalanan pulang ke kampung. Seorang lagi kembali ke masjid
                    taman setiap hari. Kedua-duanya boleh menyertai misi ini.
                  </p>
                  <p>
                    Sasaran bersama ialah 100,000 km, berdasarkan anggaran jarak
                    garis lurus antara lokasi kunjungan yang layak di Malaysia.
                    Kami tidak menjejaki laluan sebenar.
                  </p>
                  <b>
                    Kembali ke masjid yang sama pada hari lain tetap dikira
                    sebagai hari kunjungan, walaupun jarak tidak bertambah.
                  </b>
                </div>
                <figure className="poster">
                  <span>Cadangan kempen · Terbuka untuk kerjasama</span>
                  <div>Jejak Masjid Malaysia</div>
                  <b>Misi 100,000 KM</b>
                  <img src="/rakan-2026/misi.svg" alt="" loading="lazy" width={600} height={400} />
                </figure>
              </div>
              <div className="band mt-6">
                <h3>Contoh untuk jenama pelancongan</h3>
                <p>
                  Pasukan anda pilih satu laluan popular. Kami sediakan
                  panduan persinggahan dengan kredit kepada jenama anda untuk
                  dikongsi kepada pelanggan sebelum mereka bertolak.
                </p>
                <p>
                  Kita boleh semak jumlah klik jika tersedia. Bagi kempen,
                  kita boleh bersetuju untuk melaporkan jumlah peserta dan
                  berapa ramai yang kembali pada hari lain.
                </p>
                <a href="#hubungi" onClick={() => choose('Misi 100,000 KM')}>
                  Bincang tentang misi ini →
                </a>
              </div>
            </section>
            <section className="r-block" id="peluang">
              <div className="k">Peluang kerjasama</div>
              <h2>Apa yang sesuai untuk pasukan anda?</h2>
              <p>
                Pilih satu contoh untuk lihat apa yang boleh kita hasilkan
                bersama. Tak semestinya bermula dengan tajaan wang.
              </p>
              <div className="tabs" role="group" aria-label="Jenis kerjasama">
                {ideas.map(([name], i) => (
                  <button
                    type="button"
                    key={name}
                    aria-pressed={i === selected}
                    onClick={() => {
                      setSelected(i)
                      choose(ideas[i][1])
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <div className="detail" aria-live="polite">
                <h3 id="idea-title">{title}</h3>
                <div className="pair">
                  <div>
                    <b>Peranan anda</b>
                    <p>{give}</p>
                  </div>
                  <div>
                    <b>Hasil untuk anda</b>
                    <p>{get}</p>
                  </div>
                </div>
                <a id="choose" href="#hubungi" onClick={() => choose(title)}>
                  Bincang idea ini →
                </a>
              </div>
            </section>
            <section className="r-block">
              <div className="k">Contoh kerja Jejak Masjid</div>
              <h2>Turun di LRT Masjid Jamek?</h2>
              <p>
                Contoh panduan yang hotel boleh hantar kepada tetamu sebelum
                mereka tiba. Mereka boleh pilih tempat solat berdekatan dan
                semak arah tanpa memuat turun aplikasi.
              </p>
              <a href="/stesen/masjid-jamek">Buka panduan sebenar ↗</a>
              <small style={{ marginTop: 12 }}>
                Contoh sedia ada, bukan kerjasama rasmi dengan pihak stesen.
              </small>
            </section>
            <section className="r-block">
              <h2>Sebelum kita mula</h2>
              <details>
                <summary>{copy.stepsTitle}</summary>
                <ol>
                  {copy.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </details>
              <details>
                <summary>{copy.whoTitle}</summary>
                <p>{copy.who}</p>
              </details>
              <details>
                <summary>Perlu ada bajet?</summary>
                <p>
                  Untuk percubaan Panduan Singgah, tiada yuran. Anda semak satu
                  fakta, kami sediakan satu kad dan kapsyen dengan satu pusingan
                  pindaan. Selepas dipersetujui, setiap pihak kongsi sekali. Kos
                  untuk kempen lain dibincangkan mengikut skop.
                </p>
                <a download href={partnerProfileUrl('ms')!}>
                  Ringkasan Panduan Singgah (PDF) ↗
                </a>
              </details>
              <details>
                <summary>Di mana nama jenama akan dipaparkan?</summary>
                <p>
                  Kita setujui kredit, pautan, saluran dan tarikh secara
                  bertulis sebelum terbit. Penempatan dalam aplikasi, penggunaan
                  logo dan iklan berbayar tidak termasuk secara automatik.
                </p>
              </details>
              <details>
                <summary>Bagaimana hasil kerjasama dinilai?</summary>
                <p>
                  Untuk panduan, kita semak siaran kedua-dua pihak dan klik yang
                  tersedia selepas tujuh hari. Untuk kempen, kita tentukan
                  ukuran bersama sebelum mula. Tiada jaminan capaian atau
                  jualan. Rekod kunjungan individu tidak dikongsi.
                </p>
              </details>
            </section>
            <section className="contact" id="hubungi">
              <h2>Jom bincang dengan Loqman.</h2>
              <p>
                Ceritakan sedikit tentang pasukan anda dan siapa yang anda nak
                bantu. Tak perlu sediakan kertas cadangan.
              </p>
              <label htmlFor="message">Draf mesej anda</label>
              <textarea
                id="message"
                rows={4}
                maxLength={draftLimit}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              <div className="row">
                <a
                  className="btn"
                  id="wa"
                  href={`${COMPANY.whatsapp}?text=${encoded}`}
                >
                  WhatsApp Loqman ↗
                </a>
                <a
                  id="email"
                  href={`mailto:${COMPANY.email}?subject=Kerjasama%20Jejak%20Masjid&body=${encoded}`}
                >
                  {COMPANY.email} ↗
                </a>
              </div>
              <small>
                Semak mesej sebelum hantar di WhatsApp atau aplikasi e-mel.
                Tiada mesej dihantar secara automatik.
              </small>
            </section>
            <p>
              {copy.closing} <a href="#maklumat-syarikat">{copy.contact}</a>
            </p>
          </div>
        </div>
        <Container className="py-12">
          <PressLinks locale="ms" className="text-sm" />
          <CompanyDetails locale="ms" />
        </Container>
      </main>
      <Footer />
    </>
  )
}
