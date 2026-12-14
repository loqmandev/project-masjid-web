import { PRINCIPLES, PRINCIPLES_CLOSING } from '@/lib/company'
import type { Locale } from '@/lib/i18n'

/** The four principles, shared by Partners ("Prinsip kami") and About (values). */
export default function Principles({ locale, title, id }: { locale: Locale; title: string; id: string }) {
  return <section aria-labelledby={id}>
    <h2 id={id} className="text-2xl sm:text-3xl">{title}</h2>
    <dl className="mt-6 grid gap-5 sm:grid-cols-2">
      {PRINCIPLES[locale].map(item => <div key={item.name} className="rounded-[20px] border border-border bg-surface p-7">
        <dt className="font-display text-xl font-extrabold">{item.name}</dt>
        <dd className="mt-3 leading-relaxed text-muted-foreground">{item.body}</dd>
      </div>)}
    </dl>
    <p className="mt-5 max-w-3xl leading-relaxed text-muted-foreground">{PRINCIPLES_CLOSING[locale]}</p>
  </section>
}
