import { useMemo, useState } from 'react'
import { LEARN_LESSONS, type TextMode } from './data/texts'
import { HistoryPanel } from './components/HistoryPanel'
import { KeyboardHeatmap } from './components/KeyboardHeatmap'
import { Results } from './components/Results'
import { TypingArea } from './components/TypingArea'
import { useTypingTest } from './hooks/useTypingTest'
import { loadHistory } from './lib/storage'
import type { TestResult } from './lib/stats'

type Duration = 30 | 60 | 120

export default function App() {
  const [textMode, setTextMode] = useState<TextMode>('real')
  const [duration, setDuration] = useState<Duration>(60)
  const [lessonId, setLessonId] = useState(LEARN_LESSONS[0].id)
  const [punctuation, setPunctuation] = useState(true)
  const [history, setHistory] = useState<TestResult[]>(() => loadHistory())
  const [view, setView] = useState<'practice' | 'learn' | 'about'>('practice')

  const config = useMemo(
    () => ({
      textMode: view === 'learn' ? ('learn' as const) : textMode,
      duration,
      lessonId,
      punctuation,
    }),
    [view, textMode, duration, lessonId, punctuation],
  )

  const test = useTypingTest(config)

  const refreshHistory = () => setHistory(loadHistory())

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      <header className="rise-in flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            Meridian
          </p>
          <p className="mt-2 max-w-md text-base text-ink-soft/90 sm:text-lg">
            Honest typing practice — real prose, net WPM, and coaching for the keys you miss.
          </p>
        </div>
        <nav className="flex gap-1 rounded-xl border border-ink/10 bg-white/60 p-1 backdrop-blur-sm">
          {(
            [
              ['practice', 'Practice'],
              ['learn', 'Learn'],
              ['about', 'Why'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                view === id
                  ? 'bg-ink text-mist'
                  : 'text-ink-soft hover:bg-mist/80'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      {view === 'about' ? (
        <AboutSection />
      ) : (
        <>
          <div className="rise-in-delay-1 mt-8 flex flex-wrap items-center gap-2">
            {view === 'practice' && (
              <>
                <ModeChip
                  active={textMode === 'real'}
                  onClick={() => setTextMode('real')}
                  label="Real English"
                />
                <ModeChip
                  active={textMode === 'common'}
                  onClick={() => setTextMode('common')}
                  label="Common words"
                />
                <ModeChip
                  active={textMode === 'quotes'}
                  onClick={() => setTextMode('quotes')}
                  label="Quotes"
                />
                {textMode !== 'quotes' && (
                  <>
                    <span className="mx-1 hidden h-5 w-px bg-ink/15 sm:inline-block" />
                    {([30, 60, 120] as Duration[]).map((d) => (
                      <ModeChip
                        key={d}
                        active={duration === d}
                        onClick={() => setDuration(d)}
                        label={`${d}s`}
                      />
                    ))}
                    <ModeChip
                      active={punctuation}
                      onClick={() => setPunctuation((p) => !p)}
                      label={punctuation ? 'Punctuation on' : 'Punctuation off'}
                    />
                  </>
                )}
              </>
            )}
            {view === 'learn' &&
              LEARN_LESSONS.map((lesson) => (
                <ModeChip
                  key={lesson.id}
                  active={lessonId === lesson.id}
                  onClick={() => setLessonId(lesson.id)}
                  label={lesson.title}
                />
              ))}
          </div>

          {view === 'learn' && (
            <p className="mt-3 text-sm text-ink-soft rise-in">
              {LEARN_LESSONS.find((l) => l.id === lessonId)?.tip}
            </p>
          )}

          {view === 'practice' && textMode === 'common' && (
            <p className="mt-3 text-sm text-amber rise-in">
              Common-word mode inflates WPM (same trap as most viral sites). Prefer Real English for transferable scores.
            </p>
          )}

          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_260px]">
            <main className="rise-in-delay-1 min-w-0 rounded-2xl border border-ink/10 bg-white/65 p-5 shadow-[0_24px_60px_-36px_rgba(11,46,42,0.4)] backdrop-blur-md sm:p-8">
              <div className="mb-6 flex flex-wrap items-center gap-4 text-sm">
                <LiveStat
                  label="Net WPM"
                  value={test.status === 'idle' ? '—' : String(test.liveNet)}
                  emphasize
                />
                <LiveStat
                  label="Accuracy"
                  value={test.status === 'idle' ? '—' : `${test.liveAcc}%`}
                />
                <LiveStat
                  label="Raw"
                  value={test.status === 'idle' ? '—' : String(test.liveRaw)}
                />
                {test.remainingSec != null && (
                  <LiveStat label="Time" value={`${test.remainingSec}s`} />
                )}
                {test.source && (
                  <span className="ml-auto text-xs text-pending">{test.source}</span>
                )}
              </div>

              {test.status !== 'finished' ? (
                <TypingArea
                  text={test.text}
                  caret={test.caret}
                  typed={test.typed}
                  status={test.status}
                />
              ) : (
                test.result && (
                  <Results
                    result={test.result}
                    onAgain={() => {
                      test.reset()
                      refreshHistory()
                    }}
                  />
                )
              )}

              {test.status === 'finished' && Object.keys(test.errors).length > 0 && (
                <div className="mt-8">
                  <KeyboardHeatmap errors={test.errors} />
                </div>
              )}

              {test.status === 'running' && (
                <button
                  type="button"
                  onClick={() => {
                    test.reset()
                    refreshHistory()
                  }}
                  className="mt-6 text-xs font-medium text-pending hover:text-ink"
                >
                  Restart (Tab)
                </button>
              )}
            </main>

            <aside className="rise-in-delay-2 space-y-4">
              <HistoryPanel
                history={
                  test.result && !history.some((h) => h.id === test.result?.id)
                    ? [test.result, ...history]
                    : history
                }
                onCleared={() => setHistory([])}
              />
              <div className="rounded-2xl border border-ink/10 bg-ink px-4 py-4 text-mist">
                <p className="font-display text-sm font-bold">Why Meridian?</p>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-fog">
                  <li>Net WPM by default — errors count.</li>
                  <li>Real English beats memorisable top-200 lists.</li>
                  <li>Weak-key heatmap + coaching tip after every run.</li>
                  <li>Learn path for home row → punctuation.</li>
                </ul>
              </div>
            </aside>
          </div>
        </>
      )}

      <footer className="mt-auto pt-12 text-center text-xs text-pending">
        Meridian · type what you&apos;ll actually write · Tab to restart
      </footer>
    </div>
  )
}

function ModeChip({
  active,
  onClick,
  label,
}: {
  active: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
        active
          ? 'bg-teal text-white shadow-sm'
          : 'bg-white/70 text-ink-soft ring-1 ring-ink/10 hover:bg-mist'
      }`}
    >
      {label}
    </button>
  )
}

function LiveStat({
  label,
  value,
  emphasize,
}: {
  label: string
  value: string
  emphasize?: boolean
}) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-pending">{label}</p>
      <p
        className={`font-display font-bold tabular-nums ${
          emphasize ? 'text-2xl text-teal' : 'text-lg text-ink'
        }`}
      >
        {value}
      </p>
    </div>
  )
}

function AboutSection() {
  return (
    <section className="rise-in mt-10 max-w-2xl space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Loopholes in today&apos;s typing sites</h2>
        <p className="mt-2 text-ink-soft">
          Most popular tools optimize for dopamine scores, not transferable skill. Meridian is built against those gaps.
        </p>
      </div>

      <div className="space-y-4">
        <Gap
          site="Monkeytype"
          gap="Incredible feel and customization, but no lessons, no live races, and the default 200-word list inflates WPM. Beginners get lost in toggles."
        />
        <Gap
          site="TypeRacer"
          gap="Best live competition and real quotes, but dated UI, ads, captchas, input lag, and weak mobile keep the experience stuck in 2008."
        />
        <Gap
          site="10FastFingers"
          gap="Quick races on the same common words forever — memorisable, one-minute-only, ad-heavy, and a poor professional benchmark."
        />
        <Gap
          site="Keybr"
          gap="Brilliant adaptive weak-key drills for beginners, but generated nonsense text and a dead-end once every letter unlocks."
        />
      </div>

      <div className="rounded-2xl border border-teal/30 bg-teal/10 px-5 py-4">
        <p className="font-display font-bold text-ink">What Meridian fixes first</p>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Honest net WPM, real-English default (with punctuation), a guided Learn path, post-run weak-key heatmap + coaching, and local progress without an account. No ads, no inflated vanity scores.
        </p>
      </div>
    </section>
  )
}

function Gap({ site, gap }: { site: string; gap: string }) {
  return (
    <article className="rounded-xl border border-ink/10 bg-white/60 px-5 py-4">
      <h3 className="font-display font-bold text-ink">{site}</h3>
      <p className="mt-1 text-sm leading-relaxed text-ink-soft">{gap}</p>
    </article>
  )
}
