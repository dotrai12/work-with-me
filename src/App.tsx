import { useEffect, useState } from 'react'
import type { AppState, CardId, LevelId } from './config/types'
import { LEVEL_BY_ID } from './config/levels'
import { questionsForLevel } from './config/questions'
import { fitForPrint } from './lib/exporting'
import { decodeShare, emptyState, loadState, saveState } from './lib/state'
import { ProfileScreen, ReviewWindow, SharedScreen } from './screens/ProfileScreens'
import { ResearchWindow } from './screens/ResearchScreen'
import { BOT } from './components/chat'
import { MessagePing } from './screens/MessagePing'
import { ChatFlow } from './screens/ChatFlow'

type Screen =
  | { name: 'start' }
  /** The chat with Pip. `edit` opens it at one level, from the review pop-up. */
  | { name: 'chat'; edit?: CardId }
  | { name: 'profile' }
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
  const [screen, setScreen] = useState<Screen>(() => (readHash().shared ? { name: 'shared' } : { name: 'start' }))
  /** "About the research" opens as a pop-up over whatever is on screen. */
  const [research, setResearch] = useState(() => readHash().research)
  /** The welcome chat opens from a "new message" alert, once per visit. */
  const [chatOpened, setChatOpened] = useState(false)
  /** "Review your profile" opens as a pop-up over the chat. */
  const [review, setReview] = useState(false)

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
      } else if (h.research) setResearch(true)
    }
    const onBeforePrint = () => {
      // From the review pop-up, print the copy without hidden cards.
      const el = document.querySelector<HTMLElement>('.review-export .profile-doc') ?? document.querySelector<HTMLElement>('.profile-doc')
      if (el) fitForPrint(el)
    }
    window.addEventListener('hashchange', onHash)
    window.addEventListener('beforeprint', onBeforePrint)
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('beforeprint', onBeforePrint)
    }
  }, [])

  /** Opens the review pop-up over the main chat. */
  const openReview = () => {
    setChatOpened(true)
    setScreen((s) => (s.name === 'chat' && !s.edit ? s : { name: 'chat' }))
    setReview(true)
  }

  const closeResearch = () => {
    if (window.location.hash === '#research') clearHash()
    setResearch(false)
  }

  const page = () => {
    switch (screen.name) {
      case 'start':
        if (!chatOpened) {
          const name = state.about.name.trim().split(/\s+/)[0]
          const preview = hasProgress(state)
            ? `Welcome back${name ? `, ${name}` : ''}! Want to pick up where you left off?`
            : `Heyyy, I'm ${BOT}! Got 10 minutes? I want to hear how you like to work.`
          return (
            <MessagePing
              preview={preview}
              onOpen={() => setChatOpened(true)}
              onStartOver={
                hasProgress(state)
                  ? () => {
                      if (!window.confirm('Start over? This clears the answers saved on this device.')) return
                      setState(emptyState())
                      setChatOpened(true)
                    }
                  : undefined
              }
            />
          )
        }
        return chat()
      case 'chat':
        return chat(screen.edit)

      case 'profile':
        return (
          <ProfileScreen
            state={state}
            onTheme={(theme) => setState((s) => ({ ...s, theme }))}
            onReview={openReview}
            onChat={() => setScreen({ name: 'chat' })}
          />
        )

      case 'shared':
        if (!shared) {
          clearHash()
          return chat()
        }
        return (
          <SharedScreen
            state={shared}
            onEditCopy={() => {
              if (hasProgress(state) && !window.confirm('Replace the answers saved on this device with this copy?')) return
              setState(shared)
              setShared(null)
              clearHash()
              openReview()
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

  /** The one chat with Pip: welcome, "About you", then every level in order. */
  function chat(edit?: LevelId) {
    return (
      <ChatFlow
        key={edit ?? 'main'}
        state={state}
        hasProgress={hasProgress(state)}
        editLevel={edit}
        onAbout={(about) => setState((s) => ({ ...s, about }))}
        onAnswer={(id, a) => setState((s) => ({ ...s, answers: { ...s.answers, [id]: a } }))}
        onCompleteLevel={(level) =>
          setState((s) => (s.completedLevels.includes(level) ? s : { ...s, completedLevels: [...s.completedLevels, level] }))
        }
        onStartFresh={() => {
          if (hasProgress(state) && !window.confirm('Start over? This clears the answers saved on this device.')) return false
          setState(emptyState())
          return true
        }}
        onFinish={openReview}
        onOpenGuide={() => setScreen({ name: 'profile' })}
        onReview={openReview}
        onResearch={() => setResearch(true)}
        onEditDone={openReview}
      />
    )
  }

  return (
    <>
      {page()}
      {review && screen.name === 'chat' && (
        <ReviewWindow
          state={state}
          onToggleHidden={(id) => setState((s) => ({ ...s, hidden: { ...s.hidden, [id]: !s.hidden[id] } }))}
          onEdit={(id) => {
            setReview(false)
            setScreen({ name: 'chat', edit: id })
          }}
          onRetake={(id) => {
            if (!window.confirm(`Clear your answers for "${LEVEL_BY_ID[id].title}" and take it again?`)) return
            setState((s) => {
              const answers = { ...s.answers }
              for (const q of questionsForLevel(id)) delete answers[q.id]
              return { ...s, answers }
            })
            setReview(false)
            setScreen({ name: 'chat', edit: id })
          }}
          onDone={() => {
            setReview(false)
            setScreen({ name: 'profile' })
          }}
          onClose={() => setReview(false)}
        />
      )}
      {research && <ResearchWindow onClose={closeResearch} />}
    </>
  )
}
