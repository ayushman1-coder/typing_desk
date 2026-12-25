'use client'

import type { ReactNode } from 'react'
import { useUiLang } from '../hooks/useUiLang'
import type { UiLang } from '../lib/i18n'
import { InfoPage } from './InfoPage'

export type PolicySection = { id: string; title: string; text?: string; points?: string[] }
export type Policy = { title: string; lead: string; updated: string; sections: PolicySection[] }

/** A page of rules: headings that can be linked to, each with a text or a list. */
export function PolicyPage({
  text,
  after,
}: {
  text: Record<UiLang, Policy>
  after?: (lang: UiLang) => ReactNode
}) {
  const [uiLang, setUiLang] = useUiLang()
  const policy = text[uiLang]
  return (
    <InfoPage uiLang={uiLang} onLang={setUiLang} title={policy.title} lead={policy.lead}>
      <p className="mt-3 text-ink-soft">{policy.updated}</p>
      {policy.sections.map((section) => (
        <section key={section.id} id={section.id} className="mt-8 scroll-mt-6">
          <h2 className="title text-xl text-ink">{section.title}</h2>
          {section.text && <p className="mt-3 leading-relaxed text-ink-soft">{section.text}</p>}
          {section.points && (
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-ink-soft">
              {section.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
      {after?.(uiLang)}
    </InfoPage>
  )
}
