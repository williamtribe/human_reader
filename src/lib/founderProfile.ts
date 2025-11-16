import { FOUNDER_DIMENSIONS, FOUNDER_QUESTIONS } from '../data/founderQuestions'
import type {
  DimensionScore,
  FounderArchetype,
  FounderDimensionKey,
  FounderProfileSummary,
  SwipeAnswer,
} from '../types'

const questionLookup = Object.fromEntries(FOUNDER_QUESTIONS.map((q) => [q.id, q]))

const dimensionCapacity = FOUNDER_QUESTIONS.reduce<Record<FounderDimensionKey, number>>(
  (acc, question) => {
    acc[question.dimension] += question.weight ?? 1
    return acc
  },
  {
    vision: 0,
    tempo: 0,
    decision: 0,
    collaboration: 0,
  },
)

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

export const FOUNDER_ARCHETYPES: Record<string, FounderArchetype> = {
  moonshot_sprinter: {
    id: 'moonshot_sprinter',
    title: 'Moonshot Sprinter',
    headline: '큰 비전을 꽂아두고, 망설임 없이 첫 실험을 터뜨리는 타입',
    description:
      '장기 비전을 그리면서도 속도를 늦추지 않는 타입입니다. 누구보다 빨리 미래를 현실로 끌어오지만, 때때로 팀이 뒤처질 수 있어요.',
    bestAt: ['시장 카테고리 새로 정의하기', '제로투원 실험', '스토리텔링'],
    watchouts: ['실행팀의 버퍼 확인', '탐색/검증 로그 남기기'],
  },
  systems_conductor: {
    id: 'systems_conductor',
    title: 'Systems Conductor',
    headline: '팩트 기반으로 팀을 조율하며 안정적으로 판을 키우는 타입',
    description:
      '데이터와 프로세스로 팀을 이끌고, 꾸준함으로 성장을 만들어냅니다. 무게 중심을 잡는 대신 모험심이 부족하다는 이야기를 들을 수 있어요.',
    bestAt: ['리듬 있는 운영', '데이터 기반 최적화', '조직 학습 설계'],
    watchouts: ['과감한 베팅 타이밍 잡기', '실험적 시도 허용하기'],
  },
  intuitive_architect: {
    id: 'intuitive_architect',
    title: 'Intuitive Architect',
    headline: '감각과 몰입으로 새로운 경험을 설계하는 장인형 창업가',
    description:
      '고객의 정서를 예민하게 읽으며, 혼자 깊게 파고들어 독창적인 솔루션을 빚어냅니다. 다만 의사결정 근거를 팀과 공유하지 않으면 혼자 앞서갈 수 있어요.',
    bestAt: ['사용자 공감 발굴', '크래프팅', '브랜드 경험'],
    watchouts: ['히스토리 공유', '속도 조절'],
  },
  community_catalyst: {
    id: 'community_catalyst',
    title: 'Community Catalyst',
    headline: '사람과 데이터를 모두 활용해 집단 지성을 끌어내는 타입',
    description:
      '팀과 고객의 에너지를 증폭시키고, 숫자와 내러티브를 동시에 다루며 안정적으로 판을 키웁니다. 과감한 방향 전환이 필요할 땐 결심이 느릴 수 있어요.',
    bestAt: ['팀 빌딩', '고객 커뮤니티 운영', '지속 가능한 성장'],
    watchouts: ['결단 시간 단축', '실패 실험도 빠르게 마무리'],
  },
  balanced_operator: {
    id: 'balanced_operator',
    title: 'Balanced Operator',
    headline: '상황에 맞춰 밸런스를 조정하는 안정형 플레이어',
    description:
      '각 축이 크게 치우치지 않아 팀이 필요로 하는 쪽으로 기민하게 태도를 바꿀 수 있습니다. 다만 시그니처 색깔을 약하다고 느낄 수 있어요.',
    bestAt: ['조율', '리스크 관리', '상황별 모드 전환'],
    watchouts: ['강한 서사 만들기', '핵심 역량에 과감히 투자'],
  },
}

const archetypeRules = [
  {
    predicate: (scores: Record<FounderDimensionKey, DimensionScore>) =>
      scores.vision.score > 0.35 && scores.tempo.score > 0.35,
    archetype: FOUNDER_ARCHETYPES.moonshot_sprinter,
  },
  {
    predicate: (scores: Record<FounderDimensionKey, DimensionScore>) =>
      scores.decision.score > 0.3 && scores.collaboration.score > 0.2,
    archetype: FOUNDER_ARCHETYPES.systems_conductor,
  },
  {
    predicate: (scores: Record<FounderDimensionKey, DimensionScore>) =>
      scores.vision.score > 0.25 && scores.decision.score < -0.1 && scores.collaboration.score < 0,
    archetype: FOUNDER_ARCHETYPES.intuitive_architect,
  },
  {
    predicate: (scores: Record<FounderDimensionKey, DimensionScore>) =>
      scores.collaboration.score > 0.25 && Math.abs(scores.decision.score) < 0.3,
    archetype: FOUNDER_ARCHETYPES.community_catalyst,
  },
]

export function deriveFounderProfile(responses: SwipeAnswer[]): FounderProfileSummary {
  const rawScores: Record<FounderDimensionKey, number> = {
    vision: 0,
    tempo: 0,
    decision: 0,
    collaboration: 0,
  }

  responses.forEach((answer) => {
    const question = questionLookup[answer.questionId]
    if (!question) return

    const baseWeight = question.weight ?? 1
    const polarity = question.polarity ?? 1
    const delta = (answer.answer === 'yes' ? 1 : -1) * polarity * baseWeight
    rawScores[question.dimension] += delta
  })

  const dimensionScores = Object.entries(rawScores).reduce<Record<FounderDimensionKey, DimensionScore>>(
    (acc, [dimensionKey, total]) => {
      const key = dimensionKey as FounderDimensionKey
      const capacity = dimensionCapacity[key] || 1
      const normalized = clamp(total / capacity, -1, 1)
      const meta = FOUNDER_DIMENSIONS[key]
      const lean = normalized >= 0 ? 'positive' : 'negative'
      const code = normalized >= 0 ? meta.positiveCode : meta.negativeCode
      const label = normalized >= 0 ? meta.positiveLabel : meta.negativeLabel
      acc[key] = {
        score: Number(normalized.toFixed(2)),
        lean,
        percent: Math.round(((normalized + 1) / 2) * 100),
        code,
        label,
        description: meta.description,
      }
      return acc
    },
    {} as Record<FounderDimensionKey, DimensionScore>,
  )

  const code = (['vision', 'tempo', 'decision', 'collaboration'] as FounderDimensionKey[])
    .map((key) => dimensionScores[key].code)
    .join('')

  const matched =
    archetypeRules.find((rule) => rule.predicate(dimensionScores))?.archetype ||
    FOUNDER_ARCHETYPES.balanced_operator

  return {
    code,
    title: matched.title,
    punchline: matched.headline,
    dimensions: dimensionScores,
    archetype: matched,
  }
}
