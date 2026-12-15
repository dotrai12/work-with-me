import { useEffect, useRef, useState } from 'react'
import { LEVELS, LEVEL_BY_ID } from './config/levels'
import { questionsForLevel } from './config/questions'
import type { Answer, AppState, CardId, LevelId } from './config/types'
import { fitForPrint } from './lib/exporting'
import { decodeShare, emptyState, loadState, saveState } from './lib/state'
import { computeXp } from './lib/xp'
import { AboutScreen, LevelComplete, LevelIntro, LevelMap, StartScreen } from './screens/GameScreens'
import { ProfileScreen, ReviewScreen, SharedScreen } from './screens/ProfileScreens'
import { QuestionScreen } from './screens/QuestionScreen'
import { ResearchScreen } from './screens/ResearchScreen'

type Screen =
  | { name: 'start' }
  | { name: 'about' }
  | { name: 'map' }
  | { name: 'intro'; level: LevelId }
  | { name: 'question'; level: LevelId; index: number }
  | { name: 'complete'; level: LevelId }
  | { name: 'review' }
  | { name: 'profile' }
  | { name: 'research' }
  | { name: 'shared' }

function readHash(): { shared: AppState | null; research: boolean } {
  const h = window.location.hash
  if (h.startsWith('#p=')) return { shared: decodeShare(h.slice(3)), research: false }
  return { shared: null, research: h === '#research' }
}

function clearHash() {
  history.replaceState(null, '', window.location.pathname + window.location.search)
}

const hasProgress = (s: AppState) => s.completedLevels.length > 0 || Object.keys(s.answers).length > 0 || !!s.about.name

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState() ?? emptyState())
  const [shared, setShared] = useState<AppState | null>(() => readHash().shared)
  const [screen, setScreen] = useState<Screen>(() => {
    const h = readHash()
    if (h.shared) return { name: 'shared' }
    if (h.research) return { name: 'research' }
    return { name: 'start' }
  })
  const screenRef = useRef(screen)
  screenRef.current = screen
  const [researchBack, setResearchBack] = useState<Screen>({ name: 'start' })
  /** True while editing a level from the review screen: finishing returns there. */
  const [editing, setEditing] = useState(false)

  useEffect(() => saveState(state), [state])

  useEffect(() => {
    document.documentElement.dataset.theme = screen.name === 'shared' && shared ? shared.theme : state.theme
  }, [screen.name, shared, state.theme])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen])

  useEffect(() => {
    const onHash = () => {
      const h = readHash()
      if (h.shared) {
        setShared(h.shared)
        setScreen({ name: 'shared' })
      } else if (h.research) setScreen({ name: 'research' })
    }
    const onBeforePrint = () => {
      const el = document.querySelector<HTMLElement>('.profile-doc')
      if (el) fitForPrint(el)
    }
    window.addEventListener('hashchange', onHash)
    window.addEventListener('beforeprint', onBeforePrint)
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('beforeprint', onBeforePrint)
    }
  }, [])

  const { xp, badges } = computeXp(state.answers, state.completedLevels)
  const firstOpenLevel = LEVELS.find((l) => !state.completedLevels.includes(l.id))

  const setAnswer = (id: string, a: Answer) => setState((s) => ({ ...s, answers: { ...s.answers, [id]: a } }))

  const finishLevel = (level: LevelId) => {
    setState((s) => (s.completedLevels.includes(level) ? s : { ...s, completedLevels: [...s.completedLevels, level] }))
    if (editing) {
      setEditing(false)
      setScreen({ name: 'review' })
    } else setScreen({ name: 'complete', level })
  }

  const advance = (level: LevelId, index: number) => {
    // Guard against a double advance (auto-advance timer plus a Next click).
    const cur = screenRef.current
    if (cur.name !== 'question' || cur.level !== level || cur.index !== index) return
    if (index + 1 < questionsForLevel(level).length) {
      const next: Screen = { name: 'question', level, index: index + 1 }
      screenRef.current = next
      setScreen(next)
    } else {
      screenRef.current = { name: 'complete', level }
      finishLevel(level)
    }
  }

  const openResearch = (from: Screen) => {
    setResearchBack(from)
    setScreen({ name: 'research' })
  }

  const playLevel = (level: CardId, fromReview: boolean) => {
    setEditing(fromReview)
    setScreen(fromReview ? { name: 'question', level, index: 0 } : { name: 'intro', level })
  }

  switch (screen.name) {
    case 'start':
      return (
        <StartScreen
          hasProgress={hasProgress(state)}
          onContinue={() => setScreen({ name: 'map' })}
          onStart={() => {
            if (hasProgress(state) && !window.confirm('Start over? This clears the answers saved on this device.')) return
            setState(emptyState())
            setScreen({ name: 'about' })
          }}
          onResearch={() => openResearch({ name: 'start' })}
        />
      )

    case 'about':
      return (
        <AboutScreen
          about={state.about}
          onChange={(about) => setState((s) => ({ ...s, about }))}
          onDone={() => setScreen({ name: 'map' })}
          onBack={() => setScreen({ name: 'start' })}
        />
      )

    case 'map':
      return (
        <LevelMap
          completed={state.completedLevels}
          xp={xp}
          badges={badges}
          onPlay={(level) => playLevel(level, false)}
          onAbout={() => setScreen({ name: 'about' })}
          onReview={() => setScreen({ name: 'review' })}
          onResearch={() => openResearch({ name: 'map' })}
        />
      )

    case 'intro':
      return (
        <LevelIntro
          level={LEVEL_BY_ID[screen.level]}
          onStart={() => setScreen({ name: 'question', level: screen.level, index: 0 })}
          onMap={() => setScreen({ name: 'map' })}
        />
      )

    case 'question': {
      const qs = questionsForLevel(screen.level)
      const q = qs[screen.index]
      const { level, index } = screen
      return (
        <QuestionScreen
          key={q.id}
          level={LEVEL_BY_ID[level]}
          question={q}
          index={index}
          total={qs.length}
          answer={state.answers[q.id]}
          xp={xp}
          onAnswer={(a) => setAnswer(q.id, a)}
          onNext={() => advance(level, index)}
          onSkip={() => {
            setAnswer(q.id, { skipped: true })
            advance(level, index)
          }}
          onBack={() => {
            if (index > 0) setScreen({ name: 'question', level, index: index - 1 })
            else if (editing) {
              setEditing(false)
              setScreen({ name: 'review' })
            } else setScreen({ name: 'intro', level })
          }}
          onMap={() => {
            setEditing(false)
            setScreen({ name: 'map' })
          }}
        />
      )
    }

    case 'complete':
      return (
        <LevelComplete
          key={screen.level}
          level={LEVEL_BY_ID[screen.level]}
          nextLevel={firstOpenLevel}
          answers={state.answers}
          xp={xp}
          onNext={() => setScreen(firstOpenLevel ? { name: 'intro', level: firstOpenLevel.id } : { name: 'review' })}
          onMap={() => setScreen({ name: 'map' })}
        />
      )

    case 'review':
      return (
        <ReviewScreen
          state={state}
          onToggleHidden={(id) => setState((s) => ({ ...s, hidden: { ...s.hidden, [id]: !s.hidden[id] } }))}
          onEdit={(id) => playLevel(id, true)}
          onRetake={(id) => {
            if (!window.confirm(`Clear your answers for "${LEVEL_BY_ID[id].title}" and take it again?`)) return
            setState((s) => {
              const answers = { ...s.answers }
              for (const q of questionsForLevel(id)) delete answers[q.id]
              return { ...s, answers }
            })
            playLevel(id, true)
          }}
          onDone={() => setScreen({ name: 'profile' })}
          onMap={() => setScreen({ name: 'map' })}
        />
      )

    case 'profile':
      return (
        <ProfileScreen
          state={state}
          onTheme={(theme) => setState((s) => ({ ...s, theme }))}
          onReview={() => setScreen({ name: 'review' })}
          onMap={() => setScreen({ name: 'map' })}
        />
      )

    case 'research':
      return (
        <ResearchScreen
          onBack={() => {
            if (window.location.hash === '#research') clearHash()
            setScreen(researchBack)
          }}
        />
      )

    case 'shared':
      if (!shared) {
        clearHash()
        return <StartScreen hasProgress={hasProgress(state)} onContinue={() => setScreen({ name: 'map' })} onStart={() => setScreen({ name: 'about' })} onResearch={() => openResearch({ name: 'start' })} />
      }
      return (
        <SharedScreen
          state={shared}
          onEditCopy={() => {
            if (hasProgress(state) && !window.confirm('Replace the answers saved on this device with this copy?')) return
            setState(shared)
            setShared(null)
            clearHash()
            setScreen({ name: 'review' })
          }}
          onMakeOwn={() => {
            setShared(null)
            clearHash()
            setScreen({ name: 'start' })
          }}
        />
      )
  }
}
