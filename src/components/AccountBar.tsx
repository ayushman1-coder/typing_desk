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
    if (typeof window === 'undefined') return

    let cancelled = false
    let tries = 0

    const mountButton = () => {
      if (cancelled || !buttonHost.current || !window.google?.accounts?.id) {
        return false
      }
      buttonHost.current.replaceChildren()
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response?.credential) {
            void completeGoogleSignIn(response.credential)
          }
        },
        ux_mode: 'popup',
        auto_select: false,
        cancel_on_tap_outside: true,
      })
      window.google.accounts.id.renderButton(buttonHost.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        shape: 'rectangular',
        logo_alignment: 'left',
        width: 220,
      })
      return true
    }

    const tick = () => {
      if (mountButton()) return
      tries += 1
      if (tries < 40) window.setTimeout(tick, 150)
    }
    tick()

    return () => {
      cancelled = true
    }
  }, [clientId, completeGoogleSignIn, configured, signedIn])

  if (account.loading && !account.signedIn && !account.configured) {
    if (hideNote) return null
    return (
      <div className="desk-panel px-3.5 py-2 text-sm text-pending">
        {copy.accountLoading}
      </div>
    )
  }

  if (account.signedIn && account.viewer) {
    const label =
      account.profileName || account.viewer.name || account.viewer.email
    return (
      <div className="desk-panel flex max-w-full flex-wrap items-center gap-2 px-3 py-2">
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
          <p className="truncate text-sm font-semibold text-ink">{label}</p>
          <p className="truncate text-[11px] text-pending">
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
          className="rounded-lg bg-teal/15 px-2.5 py-1.5 text-xs font-semibold text-teal hover:bg-teal/25 disabled:opacity-50"
        >
          {copy.accountSync}
        </button>
        <button
          type="button"
          onClick={() => void account.signOut()}
          className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-pending hover:bg-panel-muted hover:text-ink"
        >
          {copy.accountSignOut}
        </button>
        {account.error ? (
          <p className="basis-full text-xs text-coral" role="status">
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
        <p className="max-w-[16rem] text-[11px] leading-snug text-ink-soft">
          {copy.accountNotConfigured}
        </p>
      ) : null}
      {account.error ? (
        <p className="text-xs text-coral" role="status">
          {account.error}
        </p>
      ) : null}
    </div>
  )
}
