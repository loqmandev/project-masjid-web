import { useState } from 'react'
import Header from './Header'
import Footer from './Footer'
import CompanyDetails from './CompanyDetails'
import PublicStats from './PublicStats'
import { PressLinks } from './TrustStrip'
import { Container } from './ui/Section'
import { COMPANY, partnerProfileUrl } from '@/lib/company'
import { partnersCopy } from '@/lib/partners-copy'
import type { PublicStats as Stats } from '@/lib/public-stats'
import './rakan.css'

const copy = partnersCopy('ms').partners
const examples = [
  ['01-Cerita','Satu masjid, satu kisah, satu judul','Klik ke halaman buku jika penjejakan tersedia. Klik bukan jualan.', 'Masjid Jamek Sultan Abdul Samad dibuka pada 23 Disember 1909. Cuba lihat dua menaranya. Jalur merah jambu dan putih itu terhasil daripada susunan bata dan plaster.'],
  ['02-Warisan','Kenali masjid di sepanjang laluan','Lokasi yang dibuka dalam panduan jika penjejakan tersedia.', 'Mulakan perjalanan di Masjid Jamek Sultan Abdul Samad. Kenali dua sungai di sisinya, Sungai Klang dan Sungai Gombak, sebelum memilih lokasi seterusnya.'],
  ['03-Komuniti','Taja penghasilan cerita','Cerita yang diterbitkan dan jumlah klik jika diukur, bukan rekod lawatan individu.', 'Pembaca boleh menikmati cerita secara percuma. Penghargaan kepada penaja dipaparkan berasingan daripada isi cerita.'],
]

function Enquiry({ topic }: { topic: string }) {
  const [draft, setDraft] = useState('')
  const [fields, setFields] = useState(['','',''])
  const labels = ['Jenama atau organisasi', 'Lokasi dan tarikh cadangan', 'Matlamat, bajet atau bentuk sumbangan']
  const hints = ['Nama organisasi', 'Contoh: Shah Alam, Ramadan 2027', 'Apa yang anda harap dapat dicapai?']
  const message = `Assalamualaikum Loqman, saya berminat untuk berbincang tentang kerjasama dengan Jejak Masjid.\nMinat: ${topic}\n${draft}`
  const encoded = encodeURIComponent(message)
  return <section className="contact" id="idea">
    <div className="eyebrow">HUBUNGI PENGASAS</div><h2>Ceritakan idea anda.</h2>
    <p>Minat: <strong>{topic}</strong> · <a href="#ways-heading">Tukar</a></p>
    <p>Isi mana-mana ruangan yang sesuai. Semak mesej sebelum membukanya di WhatsApp atau e-mel. Tiada mesej dihantar secara automatik.</p>
    {labels.map((label,i) => {
      const Field = i === 2 ? 'textarea' : 'input'
      return <label key={label}>{label}<Field placeholder={hints[i]} maxLength={i===2 ? 400 : 100} value={fields[i]} onChange={e=>{
        const next = [...fields]; next[i]=e.target.value; setFields(next); setDraft('')
      }}/></label>
    })}
    <button type="button" className="btn" onClick={()=>setDraft(fields.map((v,i)=>v.trim()?`${labels[i]}: ${v.trim()}`:'').filter(Boolean).join('\n') || 'Boleh kita bincang?')}>Sediakan mesej →</button>
    <div aria-live="polite">{draft && <><p id="msg">{message}</p><div className="row">
      <a className="btn" target="_blank" rel="noreferrer" href={`${COMPANY.whatsapp}?text=${encoded}`}>Buka WhatsApp ↗</a>
      <a href={`mailto:${COMPANY.email}?subject=Kerjasama%20Jejak%20Masjid&body=${encoded}`}>Buka e-mel ↗</a>
    </div></>}</div>
    <p><a href="#maklumat-syarikat">{copy.contact}</a> terus tanpa borang.</p>
  </section>
}

export default function Rakan({ stats }: { stats: Stats | null }) {
  const [topic, select] = useState(0)
  return <><Header/><main id="main-content">
    <div className="jm-rakan"><div className="inner">
      <div className="hero"><div><div className="eyebrow">RAKAN KERJASAMA</div><h1>{copy.hero}</h1>
        <p>Kami mencari penerbit yang ada cerita tempatan dan jenama yang ingin menaja penghasilannya. Ideanya, sesiapa pun boleh membaca secara percuma tanpa perlu daftar masuk di masjid.</p>
        <p><strong>Masih di peringkat cadangan.</strong> Mari kita bentuk bersama.</p>
        <div className="row"><a className="btn" href="#idea">Bincang dengan Loqman ↓</a><a download href={partnerProfileUrl('ms')!}>{copy.pdf} ↓</a></div>
      </div><div className="panel"><strong>646</strong><p>pengguna merekodkan kunjungan di Selangor, Kuala Lumpur atau Putrajaya.</p><hr/><p><b>438 daripada mereka</b> merekodkan kunjungan di lebih daripada satu lokasi di kawasan ini.</p><small>24 Nov – 23 Dis 2026 · Analisis Jejak Masjid<br/>Aktiviti direkodkan, bukan jaminan capaian.</small></div></div>
      <section aria-labelledby="ways-heading"><div className="eyebrow">CONTOH KERJASAMA</div><h2 id="ways-heading">{copy.waysTitle}</h2>
        <div className="choices">{copy.ways.map((w,i)=><button type="button" key={w.title} aria-pressed={topic===i} onClick={()=>select(i)}>{w.title}</button>)}</div>
        {copy.ways.map((w,i)=>{const [image,title,metric,reader]=examples[i];return <article key={image} hidden={topic!==i}>
          <div className="showcase"><img loading="lazy" width="1080" height="1350" src={`/rakan-2026/${image}.png`} alt={`Konsep ${w.title} pada skrin utama Jejak Masjid, belum dalam aplikasi`}/>
          <div><div className="card"><h3>{title}</h3><p>{w.body}</p><b>Ukuran yang dicadangkan</b><p>{metric}</p></div>
          <details><summary>Contoh pengalaman pembaca</summary><p>{reader}</p>{i!==2 && <small><a href="https://rolkl.jwp.gov.my/ms/posts/masjid-jamek">Sumber sejarah: River of Life</a></small>}</details></div></div>
        </article>})}<p><small>Contoh untuk perbincangan. Pelaksanaan tertakluk kepada persetujuan dan ketersediaan fungsi.</small></p>
      </section>
      <section><h2>Apa yang boleh dilaporkan?</h2><p>Dalam cabaran Jejak Masjid pada 9–30 November 2026, <b>761 daripada 1,013 peserta</b> merekodkan sekurang-kurangnya satu kunjungan selepas menyertai cabaran. Daripada 761 itu, <b>616</b> kembali pada hari berbeza.</p>
        <details><summary>Bagaimana angka ini dikira?</summary><p>Analisis profil unik dengan rekod daftar masuk lengkap sekurang-kurangnya 10 minit dan daftar keluar berdekatan. Rekod demo, rekod dimasukkan kemudian dan lokasi bertanda simulasi dikecualikan. Kunjungan boleh berlaku di lokasi yang sama. Tarikh mengikut waktu Malaysia.</p><p>Ini aktiviti selepas penyertaan, bukan bukti ibadah atau kesan tajaan. Angka kajian bertarikh ini berbeza daripada statistik platform yang dikemas kini secara berkala di bawah.</p></details>
        <details><summary>Adakah penaja menerima maklumat individu?</summary><p>Tidak. Laporan penaja hanya menunjukkan jumlah keseluruhan. Kumpulan kecil dilindungi dan rekod lawatan peribadi tidak dikongsi. Tiada nilai tunai atau ganjaran untuk ibadah.</p></details>
        <details><summary>Bagaimana dengan yuran?</summary><p>Kita boleh bincang pertukaran promosi atau kempen berbayar. {copy.stepsNote}</p></details>
      </section>
      <section><h2>{copy.stepsTitle}</h2><ol>{copy.steps.map(step=><li key={step}>{step}</li>)}</ol></section>
      <Enquiry topic={copy.ways[topic].title}/>
      <h2>{copy.whoTitle}</h2><p>{copy.who}</p>
    </div></div>
    <PublicStats locale="ms" stats={stats} summary/>
    <Container className="py-12"><PressLinks locale="ms" className="text-sm"/><CompanyDetails locale="ms"/><p className="my-6">{copy.closing} <a className="underline" href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a> · <a className="underline" href={COMPANY.whatsapp}>WhatsApp</a></p></Container>
  </main><Footer/></>
}
