export type FounderDimensionKey = 'vision' | 'tempo' | 'decision' | 'collaboration'

export type DimensionDefinition = {
  key: FounderDimensionKey
  positiveCode: string
  positiveLabel: string
  negativeCode: string
  negativeLabel: string
  description: string
}

export type FounderQuestion = {
  id: string
  prompt: string
  context?: string
  dimension: FounderDimensionKey
  weight?: number
  polarity?: 1 | -1
}

export type SwipeDirection = 'left' | 'right'

export type SwipeAnswer = {
  questionId: string
  answer: 'yes' | 'no'
  dimension: FounderDimensionKey
  polarity: 1 | -1
  responseMs: number
  swipeDirection: SwipeDirection
  recordedAt: number
}

export type DimensionScore = {
  score: number
  lean: 'positive' | 'negative'
  percent: number
  code: string
  label: string
  description: string
}

export type FounderProfileSummary = {
  code: string
  title: string
  punchline: string
  dimensions: Record<FounderDimensionKey, DimensionScore>
  archetype: FounderArchetype
}

export type FounderArchetype = {
  id: string
  title: string
  headline: string
  description: string
  bestAt: string[]
  watchouts: string[]
}

export type SessionMetadata = {
  sessionId: string
  participantName?: string
  kakaoId?: string
  profileId?: string
}
