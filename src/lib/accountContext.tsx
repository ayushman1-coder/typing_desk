'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { useAccount } from '../hooks/useAccount'

type AccountApi = ReturnType<typeof useAccount>

const AccountContext = createContext<AccountApi | null>(null)

export function AccountProvider({ children }: { children: ReactNode }) {
  const account = useAccount()
  return (
    <AccountContext.Provider value={account}>{children}</AccountContext.Provider>
  )
}

export function useAccountContext(): AccountApi {
  const ctx = useContext(AccountContext)
  if (!ctx) {
    throw new Error('useAccountContext must be used within AccountProvider')
  }
  return ctx
}
