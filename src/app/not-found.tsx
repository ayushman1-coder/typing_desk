import Link from 'next/link'
import { TrainScene, Sign } from '../components/TrainScene'

export default function NotFound() {
  return (
    <main>
      <TrainScene progress={0.4} height="h-[24rem]" sign={<Sign big>404</Sign>}>
        <div className="relative z-20 mx-auto max-w-6xl px-4 pt-8 text-ink sm:px-6 sm:pt-12">
          <h1 className="title max-w-[12em] text-4xl sm:text-5xl">The train does not stop here</h1>
          <p className="mt-3 max-w-md text-lg font-medium">
            This page does not exist. Go back to Typing Desk and keep typing.
          </p>
          <Link href="/" className="btn btn-main mt-5">
            Go to Typing Desk
          </Link>
        </div>
      </TrainScene>
    </main>
  )
}
