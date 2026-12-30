import type { Locale } from '@/lib/i18n'

// Approved Bigbold artwork. Retain real text for headings, selection and assistive technology.
// View boxes are in thousandths of an em. No font file is required to render the artwork.
const artwork = {
  hero: {
    ms: {
      text: 'JOM SINGGAH DI MASJID.',
      width: 7975,
      height: 1834
    },
    en: {
      text: 'FIND A MOSQUE NEAR YOU.',
      width: 8820,
      height: 1834
    }
  },
  features: {
    ms: {
      text: 'CIRI APLIKASI',
      width: 7884,
      height: 790
    },
    en: {
      text: 'APP FEATURES',
      width: 8175,
      height: 790
    }
  },
  widgets: {
    ms: {
      text: 'WAKTU SOLAT SEKILAS PANDANG.',
      width: 11117,
      height: 1834
    },
    en: {
      text: 'PRAYER TIMES AT A GLANCE.',
      width: 8293,
      height: 1834
    }
  },
  wrapped: {
    ms: {
      text: 'IMBAS KEMBALI TAHUN ANDA.',
      width: 9186,
      height: 1834
    },
    en: {
      text: 'YOUR YEAR IN VISITS.',
      width: 6484,
      height: 1834
    }
  },
  faq: {
    ms: {
      text: 'NAK TAHU LAGI?',
      width: 5936,
      height: 1834
    },
    en: {
      text: 'ANY QUESTIONS?',
      width: 7162,
      height: 1834
    }
  },
  cta: {
    ms: {
      text: 'JOM SINGGAH.',
      width: 8370,
      height: 790
    },
    en: {
      text: 'COME ON IN.',
      width: 7147,
      height: 790
    }
  }
} as const

export function BrandTitle({ name, locale }: { name: keyof typeof artwork; locale: Locale }) {
  const { text, width, height } = artwork[name][locale]
  return (
    <span className="jm-title" style={{ width: `${width / 1000}em` }}>
      <span className="sr-only">{text}</span>
      <svg aria-hidden="true" width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="currentColor">
        <use href={`/revamp/titles.svg#${name}-${locale}`} />
      </svg>
    </span>
  )
}
