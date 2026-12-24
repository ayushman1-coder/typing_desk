'use client'

import { Logo } from '../components/Icons'

/** Shown in place of a page that failed, so nobody is left with an empty screen. */
export default function PageError() {
  return (
    <main className="mx-auto max-w-5xl px-4 pt-16 sm:px-8 sm:pt-24">
      <Logo className="h-10 w-10" />
      <h1 className="title mt-8 text-3xl text-ink sm:text-4xl">This page could not open</h1>
      <p className="mt-3 max-w-md text-ink-soft">
        Load it again. Your saved progress is still on this device.
      </p>
      <p lang="hi" className="mt-2 max-w-md text-ink-soft">
        पेज नहीं खुला। इसे फिर से लोड करें। आपकी प्रगति इसी उपकरण पर सुरक्षित है।
      </p>
      <button type="button" onClick={() => window.location.reload()} className="btn btn-main mt-7">
        Load again
      </button>
    </main>
  )
}
