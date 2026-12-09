import type { Block, Inline } from '@/lib/blog'

/** Renders gated blog blocks (see `gateBlocks`). Text is React-escaped; no raw HTML is ever injected. */
export function BlogMarkdown({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.kind) {
          case 'heading':
            return b.level === 2 ? (
              <h2 key={i} id={b.id} className="scroll-mt-24">
                <Inlines nodes={b.children} />
              </h2>
            ) : (
              <h3 key={i} id={b.id} className="scroll-mt-24">
                <Inlines nodes={b.children} />
              </h3>
            )
          case 'paragraph':
            return (
              <p key={i}>
                <Inlines nodes={b.children} />
              </p>
            )
          case 'list':
            return (
              <ul key={i}>
                {b.items.map((item, j) => (
                  <li key={j}>
                    <Inlines nodes={item} />
                  </li>
                ))}
              </ul>
            )
          case 'button':
            return (
              <p key={i}>
                <a
                  href={b.href}
                  data-blog-button=""
                  className="jm-press inline-flex min-h-11 items-center justify-center rounded-full border border-border-strong px-5 py-2 font-display text-sm font-extrabold text-foreground no-underline transition-colors hover:border-primary hover:bg-primary-tint"
                >
                  {b.label}
                </a>
              </p>
            )
        }
      })}
    </>
  )
}

function Inlines({ nodes }: { nodes: Inline[] }) {
  return (
    <>
      {nodes.map((n, i) => {
        switch (n.kind) {
          case 'text':
            return n.text
          case 'strong':
            return (
              <strong key={i}>
                <Inlines nodes={n.children} />
              </strong>
            )
          case 'em':
            return (
              <em key={i}>
                <Inlines nodes={n.children} />
              </em>
            )
          case 'link': {
            const external = /^https?:\/\//.test(n.href) && !n.href.startsWith('https://jejakmasjid.my')
            return (
              <a key={i} href={n.href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                <Inlines nodes={n.children} />
              </a>
            )
          }
        }
      })}
    </>
  )
}
