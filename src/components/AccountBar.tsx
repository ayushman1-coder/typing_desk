'use client'

import { useEffect, useRef } from 'react'
import { useAccountContext } from '../lib/accountContext'
import { t, type UiLang } from '../lib/i18n'

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string
            callback: (response: { credential: string }) => void
            ux_mode?: 'popup' | 'redirect'
            auto_select?: boolean
            cancel_on_tap_outside?: boolean
          }) => void
          renderButton: (
            parent: HTMLElement,
            options: Record<string, string | number>,
          ) => void
          cancel: () => void
        }
      }
    }
  }
}

const GOOGLE_SCRIPT = 'https://accounts.google.com/gsi/client'

/** Loaded only when sign-in is offered, so nobody else's browser contacts Google. */
function loadGoogleScript(onReady: () => void): () => void {
  let script = document.querySelector<HTMLScriptElement>(`script[src="${GOOGLE_SCRIPT}"]`)
  if (!script) {
    script = document.createElement('script')
    script.src = GOOGLE_SCRIPT
    script.async = true
    document.head.append(script)
  }
  script.addEventListener('load', onReady)
  return () => script.removeEventListener('load', onReady)
}

type Props = {
  uiLang?: UiLang
  hideNote?: boolean
}

export function AccountBar({ uiLang = 'en', hideNote = false }: Props) {
  const copy = t(uiLang)
  const account = useAccountContext()
  const { clientId, completeGoogleSignIn, configured, signedIn } = account
  const buttonHost = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!configured || !clientId || signedIn) return

    const mountButton = () => {
      const google = window.google?.accounts?.id
      if (!buttonHost.current || !google) return
      buttonHost.current.replaceChildren()
      google.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response?.credential) void completeGoogleSignIn(response.credential)
        },
        ux_mode: 'popup',
        auto_select: false,
        cancel_on_tap_outside: true,
      })
      google.renderButton(buttonHost.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        shape: 'rectangular',
        logo_alignment: 'left',
        width: 220,
      })
    }
    mountButton()
    return loadGoogleScript(mountButton)
  }, [clientId, completeGoogleSignIn, configured, signedIn])

  if (account.loading && !account.signedIn && !account.configured) {
    if (hideNote) return null
    return (
      <div className="px-2 text-ink-soft">
        {copy.accountLoading}
      </div>
    )
  }

  if (account.signedIn && account.viewer) {
    const label =
      account.profileName || account.viewer.name || account.viewer.email
    return (
      <div className="flex max-w-full flex-wrap items-center gap-2 rounded-2xl bg-panel px-3 py-1.5">
        {account.viewer.picture ? (
          // A 28px Google avatar gains nothing from the image optimiser.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={account.viewer.picture}
            alt=""
            width={28}
            height={28}
            className="h-7 w-7 rounded-full"
            referrerPolicy="no-referrer"
          />
        ) : null}
        <div className="min-w-0">
          <p className="truncate text-base font-semibold leading-tight text-ink">{label}</p>
          <p className="truncate text-[13px] leading-tight text-ink-soft">
            {account.syncing
              ? copy.accountSyncing
              : account.lastSync
                ? copy.accountSynced
                : copy.accountSignedIn}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void account.syncLocalProgress()}
          disabled={account.syncing}
          className="min-h-11 rounded-xl px-2.5 font-semibold text-brand hover:bg-panel-muted disabled:opacity-50"
        >
          {copy.accountSync}
        </button>
        <button
          type="button"
          onClick={() => void account.signOut()}
          className="min-h-11 rounded-xl px-2.5 font-semibold text-ink-soft hover:bg-panel-muted hover:text-ink"
        >
          {copy.accountSignOut}
        </button>
        {account.error ? (
          <p className="basis-full text-base text-coral" role="status">
            {account.error}
          </p>
        ) : null}
      </div>
    )
  }

  return (
    <div className="flex max-w-full flex-col items-start gap-1">
      {account.configured ? (
        <div ref={buttonHost} className="min-h-10 min-w-[220px]" />
      ) : !hideNote ? (
        <p className="max-w-[18rem] text-base leading-snug text-ink-soft">
          {copy.accountNotConfigured}
        </p>
      ) : null}
      {account.error ? (
        <p className="text-base text-coral" role="status">
          {account.error}
        </p>
      ) : null}
    </div>
  )
}
