import { COMPANY, ssmLine } from '@/lib/company'
import { partnersCopy } from '@/lib/partners-copy'
import type { Locale } from '@/lib/i18n'

/** Company details block shared by Partners and About. */
export default function CompanyDetails({ locale, id = 'maklumat-syarikat', headingId = 'company-heading' }: { locale: Locale; id?: string; headingId?: string }) {
  const copy = partnersCopy(locale)
  const labels = copy.company
  const rows: [string, React.ReactNode][] = [
    [labels.operatedBy, COMPANY.operator],
    [labels.ssm, ssmLine()],
    [labels.address, COMPANY.address.map((line, index) => <span key={line} className="block">{line}{index < COMPANY.address.length - 1 ? ',' : ''}</span>)],
    [labels.contact, `${COMPANY.founder}, ${labels.founder}`],
    [labels.email, <a key="email" className="underline underline-offset-4" href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>],
    [labels.phone, <span key="phone"><a className="underline underline-offset-4" href={COMPANY.phoneTel}>{COMPANY.phoneDisplay}</a>{' · '}<a className="underline underline-offset-4" href={COMPANY.whatsapp}>WhatsApp</a></span>],
  ]
  return <section id={id} aria-labelledby={headingId} className="scroll-mt-24">
    <h2 id={headingId} className="text-2xl sm:text-3xl">{copy.partners.companyTitle}</h2>
    <dl className="mt-6 grid gap-x-8 gap-y-5 rounded-[20px] border border-border bg-surface p-7 sm:grid-cols-[12rem_1fr] sm:p-9">
      {rows.map(([label, value]) => <div key={label} className="contents">
        <dt className="text-sm font-semibold text-muted-foreground">{label}</dt>
        <dd className="break-words leading-relaxed">{value}</dd>
      </div>)}
    </dl>
  </section>
}
