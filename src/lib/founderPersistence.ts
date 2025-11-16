import type { FounderProfileSummary, SessionMetadata, SwipeAnswer } from '../types'
import { isSupabaseConfigured, supabaseClient } from './supabaseClient'

type SessionBootstrapInput = SessionMetadata & {
  totalQuestions: number
}

export async function ensureSwipeSession(payload: SessionBootstrapInput) {
  if (!isSupabaseConfigured || !supabaseClient) {
    return { error: new Error('Supabase env가 설정되지 않았습니다.') }
  }

  const { sessionId, participantName, kakaoId, profileId, totalQuestions } = payload
  const { error } = await supabaseClient.from('founder_swipe_sessions').upsert(
    {
      session_id: sessionId,
      participant_name: participantName || null,
      kakao_id: kakaoId || null,
      profile_id: profileId || null,
      total_questions: totalQuestions,
      responded_questions: 0,
    },
    {
      onConflict: 'session_id',
    },
  )
  return { error }
}

type PersistAnswerInput = {
  answer: SwipeAnswer
  metadata: SessionMetadata
  questionOrder: number
}

export async function persistSwipeAnswer(payload: PersistAnswerInput) {
  if (!isSupabaseConfigured || !supabaseClient) {
    return { error: new Error('Supabase env가 설정되지 않았습니다.') }
  }

  const { answer, metadata, questionOrder } = payload
  const { error } = await supabaseClient.from('founder_swipe_answers').insert({
    session_id: metadata.sessionId,
    question_id: answer.questionId,
    question_order: questionOrder,
    dimension: answer.dimension,
    answer: answer.answer,
    polarity: answer.polarity,
    response_ms: Math.round(answer.responseMs),
    swipe_direction: answer.swipeDirection,
    participant_name: metadata.participantName || null,
    kakao_id: metadata.kakaoId || null,
    profile_id: metadata.profileId || null,
  })
  return { error }
}

type SessionCompletionInput = SessionMetadata & {
  responses: SwipeAnswer[]
  profile: FounderProfileSummary
}

export async function persistSessionSummary(payload: SessionCompletionInput) {
  if (!isSupabaseConfigured || !supabaseClient) {
    return { error: new Error('Supabase env가 설정되지 않았습니다.') }
  }

  const { sessionId, participantName, kakaoId, profileId, responses, profile } = payload
  const plainScores = Object.fromEntries(
    Object.entries(profile.dimensions).map(([key, value]) => [
      key,
      {
        score: value.score,
        lean: value.lean,
        percent: value.percent,
        code: value.code,
        label: value.label,
      },
    ]),
  )

  const { error } = await supabaseClient
    .from('founder_swipe_sessions')
    .update({
      participant_name: participantName || null,
      kakao_id: kakaoId || null,
      profile_id: profileId || null,
      responded_questions: responses.length,
      archetype_code: profile.code,
      archetype_label: profile.archetype.title,
      dimension_scores: plainScores,
      summary_headline: profile.archetype.headline,
      completed_at: new Date().toISOString(),
    })
    .eq('session_id', sessionId)

  return { error }
}
