'use client'

import { useEffect, useRef } from 'react'
import { useAccountContext } from '../lib/accountContext'
import { api } from '../lib/api'
import type { UiLang } from '../lib/i18n'

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: Record<string, unknown>) => void
          renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void
        }
      }
    }
  }
}

const GOOGLE_SCRIPT = 'https://accounts.google.com/gsi/client'

/** Loaded only on the account page after the visitor agrees, so nobody else contacts Google. */
function googleScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GOOGLE_SCRIPT
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      script.remove()
      reject(new Error('blocked'))
    }
    document.head.append(script)
  })
}

/** Google's own button. The password is typed at Google and never reaches this site. */
export function GoogleButton({ uiLang, onFail }: { uiLang: UiLang; onFail: () => void }) {
  const { clientId, signIn } = useAccountContext()
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let gone = false
    void (async () => {
      const [reply] = await Promise.all([
        api<{ nonce: string }>('/api/auth/nonce', 'POST'),
        googleScript(),
      ]).catch(() => [null])
      const google = window.google?.accounts?.id
      if (gone || !host.current) return
      if (!reply?.ok || !google) {
        onFail()
        return
      }
      google.initialize({
        client_id: clientId,
        nonce: reply.data.nonce,
        ux_mode: 'popup',
        auto_select: false,
        callback: (answer: { credential?: string }) => {
          if (answer.credential) void signIn(answer.credential)
        },
      })
      host.current.replaceChildren()
      google.renderButton(host.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        locale: uiLang === 'hi' ? 'hi' : 'en',
        width: 260,
      })
    })()
    return () => {
      gone = true
    }
  }, [clientId, onFail, signIn, uiLang])

  return <div ref={host} className="min-h-11" />
}
