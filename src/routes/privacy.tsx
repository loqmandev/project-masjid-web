import { createFileRoute } from '@tanstack/react-router'
import PageLayout from '@/components/PageLayout'
import PrivacyPolicy from '@/components/PrivacyPolicy'
import { PRIVACY_ALTERNATES } from '@/lib/i18n'
import { PRIVACY_UPDATED } from '@/lib/privacy'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/privacy')({
  head: () =>
    seo({
      title: 'Privacy Policy',
      path: PRIVACY_ALTERNATES.en,
      alternates: PRIVACY_ALTERNATES,
      description:
        'How Jejak Masjid collects, uses and protects your information, including location data, masjid visit history and account details.',
    }),
  component: PrivacyPolicyPage,
})

function PrivacyPolicyPage() {
  return (
    <PageLayout
      eyebrow="Legal"
      title="Privacy Policy"
      updated={PRIVACY_UPDATED.en}
      intro="What we collect, why we collect it, and what we never do with it."
      actions={
        <p className="mt-4 text-sm">
          <a href={PRIVACY_ALTERNATES.ms} lang="ms" className="text-deep-foreground underline">
            Baca dalam Bahasa Melayu
          </a>
        </p>
      }
    >
      <PrivacyPolicy />
    </PageLayout>
  )
}
