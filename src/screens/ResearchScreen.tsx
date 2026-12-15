import { useEffect, useRef, useState } from 'react'
import { DIMENSIONS } from '../config/dimensions'
import { ETHICS_NOTE, LEVELS, STRESS_NOTE } from '../config/levels'
import { EXTRA_LINKS, REFERENCES } from '../config/references'
import { WindowButtons } from '../components/chat'
import { Y2KIcon } from '../components/Y2KIcon'

const FILE = 'about_the_research.txt'

/** A plain-text section heading, underlined with "=" like a .txt file. */
function TxtHeading({ children }: { children: string }) {
  return (
    <h2 className="txt-heading">
      {children}
      <span aria-hidden="true">{'\n' + '='.repeat(children.length)}</span>
    </h2>
  )
}

/**
 * "About the research" as a pop-up window that looks like a plain .txt file, over whatever screen is open.
 * Its title-bar buttons work: minimise drops it to a taskbar tab, maximise fills the screen, close shuts it.
 */
export function ResearchWindow({ onClose }: { onClose: () => void }) {
  const [mode, setMode] = useState<'normal' | 'maximized' | 'minimized'>('normal')
  const closeRef = useRef<HTMLDivElement>(null)
  const max = mode === 'maximized'

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (mode !== 'minimized') closeRef.current?.querySelector<HTMLButtonElement>('button:last-child')?.focus()
  }, [mode])

  if (mode === 'minimized') {
    return (
      <div className="txt-taskbar">
        <button type="button" className="chat-taskbar-tab" onClick={() => setMode('normal')} aria-label={`Restore ${FILE}`}>
          <Y2KIcon name="FileText" size={20} tone="silver" />
          <span className="truncate">{FILE}</span>
        </button>
      </div>
    )
  }

  return (
    <div className={`txt-backdrop ${max ? 'is-maximized' : ''}`} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="txt-title" className={`txt-window anim-pop ${max ? 'is-maximized' : ''}`}>
        <div className="chat-titlebar flex h-9 shrink-0 items-center gap-2 px-3 text-sm font-bold text-white" onDoubleClick={() => setMode(max ? 'normal' : 'maximized')}>
          <Y2KIcon name="FileText" size={20} tone="silver" />
          <span id="txt-title" className="truncate">
            {FILE}
          </span>
          <div ref={closeRef} className="ml-auto flex">
            <WindowButtons
              name={FILE}
              maximized={max}
              onMinimize={() => setMode('minimized')}
              onMaximize={() => setMode(max ? 'normal' : 'maximized')}
              onClose={onClose}
            />
          </div>
        </div>
        <div className="txt-body" tabIndex={0} aria-label="About the research">
          <h1 className="txt-heading">
            ABOUT THE RESEARCH
            <span aria-hidden="true">{'\n==================='}</span>
          </h1>
          <p>
            Work With Me helps you write a one-page "how to work with me" guide. The questions draw on public-domain and openly published research: the
            International Personality Item Pool (IPIP), chronotype research (MEQ, rMEQ, MCTQ), academic team-role research, Project Aristotle and psychological
            safety, and work design and decision-style research.
          </p>
          <p>
            It does not use or imitate trademarked instruments such as MBTI, DiSC, CliftonStrengths or the Belbin Team Roles names. Where questions are adapted
            from a published measure, they are reworded in plain language and are not the scored versions of those measures.
          </p>
          <p>NOTE: {ETHICS_NOTE}</p>
          <p>NOTE: {STRESS_NOTE}</p>

          <TxtHeading>HOW THE PROFILE IS WORKED OUT</TxtHeading>
          <p>
            The profile covers {DIMENSIONS.length} spectrums. Each answer that feeds a spectrum gets a score from −2 to +2. Those are averaged and placed on a
            0 to 100 line: 0 to 34 leans one way, 35 to 65 is the middle, and 66 to 100 leans the other way. Both ends of every spectrum are written as
            strengths. Answers written only in your own words are left out of the average, and your own words appear on the profile exactly as you wrote them.
          </p>
          <p>The badges in the game reward taking part only. They never depend on which answer you pick and never appear on the profile.</p>

          <TxtHeading>WHY EACH LEVEL MATTERS</TxtHeading>
          {LEVELS.map((l) => (
            <section key={l.id}>
              <h3 className="txt-subheading">
                [Level {l.number}] {l.title} ("{l.funName}")
              </h3>
              <p>{l.research}</p>
            </section>
          ))}

          <TxtHeading>REFERENCES</TxtHeading>
          <ol className="txt-refs">
            {[...REFERENCES, ...EXTRA_LINKS].map((r, i) => (
              <li key={r.citation}>
                {i + 1}. {r.citation}{' '}
                {r.url && (
                  <a href={r.url} target="_blank" rel="noopener noreferrer">
                    {r.url.replace(/^https?:\/\//, '')}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                )}
              </li>
            ))}
          </ol>
          <p aria-hidden="true">-- end of file --</p>
        </div>
      </div>
    </div>
  )
}
