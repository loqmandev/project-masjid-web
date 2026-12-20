import { createFileRoute } from '@tanstack/react-router'
import PageLayout from '@/components/PageLayout'
import PrivacyPolicyMs from '@/components/PrivacyPolicyMs'
import { PRIVACY_ALTERNATES } from '@/lib/i18n'
import { PRIVACY_UPDATED } from '@/lib/privacy'
import { seo } from '@/lib/seo'

/** Bahasa Melayu twin of /privacy (PDPA s7(3): the notice is published in both languages). */
export const Route = createFileRoute('/privasi')({
  head: () =>
    seo({
      title: 'Dasar Privasi',
      path: PRIVACY_ALTERNATES.ms,
      alternates: PRIVACY_ALTERNATES,
      description:
        'Cara Jejak Masjid mengumpul, menggunakan dan melindungi maklumat anda, termasuk data lokasi, sejarah kunjungan masjid dan butiran akaun.',
    }),
  component: DasarPrivasiPage,
})

function DasarPrivasiPage() {
  return (
    <PageLayout
      eyebrow="Perundangan"
      title="Dasar Privasi"
      updated={PRIVACY_UPDATED.ms}
      updatedLabel="Kemas kini terakhir"
      intro="Apa yang kami kumpul, mengapa kami mengumpulnya, dan apa yang tidak sekali-kali kami lakukan dengannya."
      actions={
        <p className="mt-4 text-sm">
          <a href={PRIVACY_ALTERNATES.en} lang="en" className="text-deep-foreground underline">
            Read in English
          </a>
        </p>
      }
    >
      <PrivacyPolicyMs />
    </PageLayout>
  )
}
