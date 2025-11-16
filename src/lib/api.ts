const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'

export interface AnswerRecord {
  questionId: string
  answer: 'yes' | 'no' | 'unknown' | 'manual'
  responseMs: number
  createdAt: number
  note?: string
}

export interface AnalyticsEvent {
  type: 'swipe' | 'button' | 'keyboard' | 'manual_input' | 'completion'
  questionId?: string
  answer?: string
  responseMs?: number
  swipeDirection?: 'left' | 'right' | 'down'
  dropPosition?: { x: number; y: number }
  sessionId: string
  timestamp: number
  metadata?: Record<string, unknown>
}

export interface GameSession {
  sessionId: string
  userId?: string
  responses: AnswerRecord[]
  startedAt: number
  completedAt?: number
  topCandidate?: {
    id: string
    title: string
    score: number
  }
}

/**
 * 사용자 세션 확인
 */
export async function getSession(): Promise<{ user: { id: string; nickname?: string } | null }> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      credentials: 'include',
    })
    if (!response.ok) return { user: null }
    const data = await response.json()
    return { user: data.user || null }
  } catch (error) {
    console.error('세션 확인 실패:', error)
    return { user: null }
  }
}

/**
 * 카카오 로그인 시작
 */
export function startKakaoLogin() {
  window.location.href = `${API_BASE_URL}/auth/kakao`
}

/**
 * 로그아웃
 */
export async function logout() {
  try {
    await fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    })
    window.location.reload()
  } catch (error) {
    console.error('로그아웃 실패:', error)
  }
}

/**
 * 게임 세션 저장
 */
export async function saveGameSession(session: GameSession) {
  try {
    const response = await fetch(`${API_BASE_URL}/anime-sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(session),
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.message || '세션 저장 실패')
    }
    return await response.json()
  } catch (error) {
    console.error('게임 세션 저장 실패:', error)
    throw error
  }
}

/**
 * 애널리틱스 이벤트 전송
 */
export async function logAnalyticsEvent(event: AnalyticsEvent) {
  try {
    // 비동기로 전송하되, 실패해도 게임 플레이에 영향 없도록
    fetch(`${API_BASE_URL}/anime-analytics`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(event),
    }).catch((error) => {
      console.warn('애널리틱스 이벤트 전송 실패:', error)
    })
  } catch (error) {
    // 에러를 무시하고 계속 진행
    console.warn('애널리틱스 이벤트 전송 실패:', error)
  }
}

/**
 * 질문 목록 가져오기
 */
export async function fetchQuestions() {
  try {
    const response = await fetch(`${API_BASE_URL}/anime-questions`, {
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error('API 호출 실패')
    }
    const data = await response.json()
    // API가 빈 배열을 반환하면 로컬 데이터 사용
    if (Array.isArray(data) && data.length === 0) {
      const localData = await import('../data/questions.json')
      return localData.default
    }
    return data
  } catch (error) {
    console.warn('질문 API 호출 실패, 로컬 데이터 사용:', error)
    const localData = await import('../data/questions.json')
    return localData.default
  }
}

/**
 * 애니메이션 후보군 가져오기
 */
export async function fetchAnimeCandidates() {
  try {
    const response = await fetch(`${API_BASE_URL}/anime-candidates`, {
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error('API 호출 실패')
    }
    const data = await response.json()
    // API가 빈 배열을 반환하면 로컬 데이터 사용
    if (Array.isArray(data) && data.length === 0) {
      const localData = await import('../data/anime.json')
      return localData.default
    }
    return data
  } catch (error) {
    console.warn('후보군 API 호출 실패, 로컬 데이터 사용:', error)
    const localData = await import('../data/anime.json')
    return localData.default
  }
}

