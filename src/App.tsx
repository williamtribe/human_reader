import { createRef, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import TinderCard from 'react-tinder-card'
import clsx from 'clsx'
import './App.css'
import { FOUNDER_DIMENSIONS, FOUNDER_QUESTIONS } from './data/founderQuestions'
import { deriveFounderProfile } from './lib/founderProfile'
import { ensureSwipeSession, persistSessionSummary, persistSwipeAnswer } from './lib/founderPersistence'
import { isSupabaseConfigured } from './lib/supabaseClient'
import type {
  FounderDimensionKey,
  SessionMetadata,
  SwipeAnswer,
  SwipeDirection,
} from './types'

type TinderCardApi = {
  swipe: (dir?: 'left' | 'right' | 'up' | 'down') => Promise<void>
  restoreCard: () => Promise<void>
}

type ParticipantState = {
  displayName: string
  kakaoId: string
  profileId: string
}

const DIMENSION_ORDER: FounderDimensionKey[] = ['vision', 'tempo', 'decision', 'collaboration']

const safeNow = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())

const createSessionId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `founder-${crypto.randomUUID()}`
  }
  return `founder-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

const DEFAULT_PARTICIPANT: ParticipantState = {
  displayName: '',
  kakaoId: '',
  profileId: '',
}

const loadParticipantFromStorage = (): ParticipantState => {
  if (typeof window === 'undefined') return DEFAULT_PARTICIPANT
  try {
    const raw = window.localStorage.getItem('founder-swipe-participant')
    if (!raw) return DEFAULT_PARTICIPANT
    const parsed = JSON.parse(raw) as ParticipantState
    return { ...DEFAULT_PARTICIPANT, ...parsed }
  } catch {
    return DEFAULT_PARTICIPANT
  }
}

function App() {
  const deck = useMemo(() => [...FOUNDER_QUESTIONS].reverse(), [])
  const [sessionId, setSessionId] = useState(() => createSessionId())
  const [participant, setParticipant] = useState<ParticipantState>(() => loadParticipantFromStorage())
  const [answers, setAnswers] = useState<SwipeAnswer[]>([])
  const [currentIndex, setCurrentIndex] = useState(deck.length - 1)
  const [hasBootstrappedSession, setHasBootstrappedSession] = useState(false)
  const [sessionFinalized, setSessionFinalized] = useState(false)
  const [lastError, setLastError] = useState<string | null>(null)
  const questionStartAtRef = useRef(safeNow())
  const answersRef = useRef<SwipeAnswer[]>([])
  const answeredIdRef = useRef(new Set<string>())
  const childRefs = useMemo(() => deck.map(() => createRef<TinderCardApi>()), [deck])

  const totalQuestions = FOUNDER_QUESTIONS.length
  const answeredCount = answers.length
  const progress = answeredCount / totalQuestions
  const isComplete = answeredCount === totalQuestions
  const activeQuestion = FOUNDER_QUESTIONS[answeredCount] ?? null
  const profile = useMemo(() => deriveFounderProfile(answers), [answers])

  useEffect(() => {
    if (typeof window === 'undefined') return
    window.localStorage.setItem('founder-swipe-participant', JSON.stringify(participant))
  }, [participant])

  const sessionMeta = useMemo<SessionMetadata>(
    () => ({
      sessionId,
      participantName: participant.displayName || undefined,
      kakaoId: participant.kakaoId || undefined,
      profileId: participant.profileId || undefined,
    }),
    [participant, sessionId],
  )

  useEffect(() => {
    questionStartAtRef.current = safeNow()
  }, [answeredCount])

  useEffect(() => {
    if (hasBootstrappedSession || !isSupabaseConfigured) return
    ensureSwipeSession({
      ...sessionMeta,
      totalQuestions,
    }).then(({ error }) => {
      if (error) {
        setLastError(error.message)
        return
      }
      setHasBootstrappedSession(true)
    })
  }, [hasBootstrappedSession, sessionMeta, totalQuestions])

  useEffect(() => {
    if (!isSupabaseConfigured || !isComplete || sessionFinalized) return
    persistSessionSummary({
      ...sessionMeta,
      responses: answersRef.current,
      profile,
    }).then(({ error }) => {
      if (error) {
        setLastError(error.message)
        return
      }
      setSessionFinalized(true)
    })
  }, [isComplete, sessionFinalized, sessionMeta, profile])

  const persistAnswer = useCallback(
    (answer: SwipeAnswer, questionOrder: number) => {
      if (!isSupabaseConfigured) return
      persistSwipeAnswer({
        answer,
        metadata: sessionMeta,
        questionOrder,
      }).then(({ error }) => {
        if (error) {
          setLastError(error.message)
        }
      })
    },
    [sessionMeta],
  )

  const handleSwipe = useCallback(
    (direction: 'left' | 'right' | 'up' | 'down', questionId: string, deckIndex: number) => {
      if (!['left', 'right'].includes(direction)) {
        setCurrentIndex(deckIndex - 1)
        return
      }

      if (answeredIdRef.current.has(questionId)) {
        setCurrentIndex(deckIndex - 1)
        return
      }

      const question = FOUNDER_QUESTIONS.find((q) => q.id === questionId)
      if (!question) return

      const polarity = question.polarity ?? 1
      const answer: SwipeAnswer = {
        questionId: question.id,
        answer: direction === 'right' ? 'yes' : 'no',
        dimension: question.dimension,
        polarity,
        responseMs: safeNow() - questionStartAtRef.current,
        swipeDirection: direction as SwipeDirection,
        recordedAt: Date.now(),
      }

      const questionOrder = answersRef.current.length + 1
      answeredIdRef.current.add(question.id)
      setAnswers((prev) => {
        const next = [...prev, answer]
        answersRef.current = next
        return next
      })
      setCurrentIndex(deckIndex - 1)
      questionStartAtRef.current = safeNow()
      persistAnswer(answer, questionOrder)
    },
    [persistAnswer],
  )

  const swipeManually = useCallback(
    async (direction: SwipeDirection) => {
      if (currentIndex < 0) return
      const ref = childRefs[currentIndex]?.current
      if (!ref) return
      await ref.swipe(direction)
    },
    [childRefs, currentIndex],
  )

  const handleReset = useCallback(() => {
    setAnswers([])
    answersRef.current = []
    answeredIdRef.current = new Set()
    setCurrentIndex(deck.length - 1)
    setLastError(null)
    setHasBootstrappedSession(false)
    setSessionFinalized(false)
    setSessionId(createSessionId())
    questionStartAtRef.current = safeNow()
  }, [deck.length])

  const updateParticipant = useCallback((field: keyof ParticipantState, value: string) => {
    setParticipant((prev) => ({ ...prev, [field]: value }))
    setHasBootstrappedSession(false)
  }, [])

  const dimensionRows = DIMENSION_ORDER.map((key) => ({
    key,
    definition: FOUNDER_DIMENSIONS[key],
    score: profile.dimensions[key],
  }))

  const supabaseLabel = isSupabaseConfigured ? 'Supabase logging 활성화' : 'Supabase env 미설정 (로컬 저장만)'

  return (
    <div className="app-shell">
      <header className="hero">
        <div className="eyebrow">Founder Swipe Lab</div>
        <div className="hero-header">
          <div>
            <h1>20장의 카드로 당신의 창업가 MBTI를 찾아보세요</h1>
            <p className="subtitle">
              오른쪽은 예, 왼쪽은 아니오. 스와이프가 끝나면 Supabase에 응답이 쌓이고, 즉시 창업가-타입 리포트를 보여줘요.
            </p>
          </div>
          <button className="ghost-btn" onClick={handleReset}>
            새로운 세션
          </button>
        </div>
        <div className="meta-row">
          <div className="progress">
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${Math.min(progress * 100, 100)}%` }} />
            </div>
            <span>
              {answeredCount}/{totalQuestions} 완료
            </span>
          </div>
          <span className={clsx('supabase-chip', { offline: !isSupabaseConfigured })}>{supabaseLabel}</span>
        </div>
        <div className="participant-form">
          <label>
            이름/별칭
            <input
              type="text"
              value={participant.displayName}
              placeholder="카카오 닉네임 등"
              onChange={(event) => updateParticipant('displayName', event.target.value)}
            />
          </label>
          <label>
            Kakao ID (선택)
            <input
              type="text"
              value={participant.kakaoId}
              placeholder="profiles.kakao_id"
              onChange={(event) => updateParticipant('kakaoId', event.target.value)}
            />
          </label>
          <label>
            Profile UUID (선택)
            <input
              type="text"
              value={participant.profileId}
              placeholder="Supabase profiles.id"
              onChange={(event) => updateParticipant('profileId', event.target.value)}
            />
          </label>
        </div>
      </header>

      {lastError ? <div className="error-banner">⚠️ {lastError}</div> : null}

      <main className="workspace">
        <section className="card-stage">
          <div className="card-stack">
            {deck.map((question, index) => {
              const dimensionMeta = FOUNDER_DIMENSIONS[question.dimension]
              const displayIndex =
                FOUNDER_QUESTIONS.findIndex((item) => item.id === question.id) + 1
              const isActive = index === currentIndex
              const isGone = answeredIdRef.current.has(question.id)
              return (
                <TinderCard
                  className={clsx('swipe-card', {
                    active: isActive,
                    answered: isGone,
                  })}
                  key={question.id}
                  ref={childRefs[index]}
                  preventSwipe={['up', 'down']}
                  onSwipe={(direction) => handleSwipe(direction, question.id, index)}
                >
                  <div className="question-card-inner">
                    <div className="card-eyebrow">
                      Q{displayIndex} · {dimensionMeta.positiveCode}/{dimensionMeta.negativeCode}
                    </div>
                    <h2>{question.prompt}</h2>
                    <p className="card-context">{question.context}</p>
                    <div className="card-foot">
                      <span>{dimensionMeta.description}</span>
                      <strong>{isActive ? '스와이프 준비 완료' : '기록됨'}</strong>
                    </div>
                  </div>
                </TinderCard>
              )
            })}
            {!activeQuestion && (
              <div className="complete-overlay">
                <p>모든 카드를 넘겼어요!</p>
                <p>오른쪽 패널에서 결과를 확인하세요.</p>
              </div>
            )}
          </div>
          <div className="swipe-controls">
            <button onClick={() => swipeManually('left')} disabled={currentIndex < 0}>
              왼쪽 · 아니오
            </button>
            <div className="hint">← 왼쪽 : 아니오 · 오른쪽 : 예 →</div>
            <button onClick={() => swipeManually('right')} disabled={currentIndex < 0}>
              예 · 오른쪽
            </button>
          </div>
        </section>

        <aside className="insight-panel">
          <div className="profile-summary">
            <div className="code-chip">{profile.code}</div>
            <h3>{profile.title}</h3>
            <p>{profile.punchline}</p>
            <div className="tag-row">
              <span>강점</span>
              {profile.archetype.bestAt.map((tag) => (
                <span key={tag} className="tag">
                  {tag}
                </span>
              ))}
            </div>
            <div className="tag-row warning">
              <span>체크포인트</span>
              {profile.archetype.watchouts.map((item) => (
                <span key={item} className="tag">
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="dimension-grid">
            {dimensionRows.map(({ key, definition, score }) => (
              <div key={key} className="dimension-card">
                <div className="dimension-head">
                  <strong>
                    {definition.positiveCode}/{definition.negativeCode}
                  </strong>
                  <span>{score.label}</span>
                </div>
                <div className="dimension-progress">
                  <div
                    className={clsx('dimension-fill', score.lean)}
                    style={{ width: `${score.percent}%` }}
                  />
                </div>
                <small>{definition.description}</small>
              </div>
            ))}
          </div>
        </aside>
      </main>
    </div>
  )
}

export default App
