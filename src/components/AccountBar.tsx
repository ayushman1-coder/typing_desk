'use client'

import Link from 'next/link'
import { useAccountContext } from '../lib/accountContext'
import { t, type UiLang } from '../lib/i18n'

/** The way to the account page in the menu. Nothing is shown until sign-in is open. */
export function AccountBar({ uiLang }: { uiLang: UiLang }) {
  const copy = t(uiLang)
  const { configured, error, name, signedIn, syncing } = useAccountContext()
  if (!configured && !signedIn) return null
  return (
    <Link href="/account" className="side-link hidden min-w-0 lg:flex">
      {signedIn ? (
        <>
          <span className="truncate text-ink">{name}</span>
          <span className="ml-auto shrink-0 text-sm" role="status">
            {syncing ? copy.accountSaving : error ? copy.accountNotSaved : ''}
          </span>
        </>
      ) : (
        copy.accountSignIn
      )}
    </Link>
  )
}
