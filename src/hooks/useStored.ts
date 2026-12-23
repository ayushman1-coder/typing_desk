import { useMemo, useSyncExternalStore } from 'react'
import { runsVersion, subscribeRuns } from '../lib/storageKeys'

const never = () => () => {}

/**
 * Read a browser-only value (localStorage, device type) without a hydration error:
 * the server and the first paint use `fallback`, then React swaps in the real one.
 */
export function useStored<T extends string | number | boolean>(read: () => T, fallback: T): T {
  return useSyncExternalStore(never, read, () => fallback)
}

const yes = () => true

/**
 * The same for objects such as the run history. Pass stable functions and values
 * from module scope, and change `version` when the stored data may have changed.
 */
export function useLocalData<T>(read: () => T, fallback: T, version: string | number = 0): T {
  const inBrowser = useStored(yes, false)
  // A run is also saved while its page is closing, after the next page has rendered.
  const runs = useSyncExternalStore(subscribeRuns, runsVersion, () => 0)
  const stamp = `${version}|${runs}`
  return useMemo(
    () => (inBrowser && stamp ? read() : fallback),
    [inBrowser, read, fallback, stamp],
  )
}
