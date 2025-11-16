# Animation Akinator

애니메이션 추천 게임 - 스와이프 기반 질문 답변 시스템

## 기능

- 🎯 Trait-based 질문 시스템
- 📊 실시간 후보 랭킹
- ⚡ 스피드 가중치 점수 계산
- 📱 스와이프 제스처 지원
- ⌨️ 키보드 단축키 지원
- 📝 직접 입력 모달
- 📈 애널리틱스 이벤트 로깅
- 🔐 카카오 OAuth 인증 연동
- 💾 Supabase 데이터 저장

## 시작하기

### 설치

```bash
npm install
```

### 개발 서버 실행

```bash
npm run dev
```

### 빌드

```bash
npm run build
```

## 환경 변수 설정

`.env` 파일을 생성하고 다음 변수를 설정하세요:

```env
VITE_API_BASE_URL=http://localhost:3000/api
```

## 데이터 구조

### 질문 데이터 (`src/data/questions.json`)

질문은 trait 기반으로 구성되며, 각 질문은 다음 속성을 가집니다:

- `id`: 고유 식별자
- `text`: 질문 텍스트
- `hint`: 힌트 텍스트
- `trait`: 특성 정보 (key, value, weight)

### 애니메이션 후보군 (`src/data/anime.json`)

각 애니메이션은 다음 속성을 가집니다:

- `id`: 고유 식별자
- `title`: 제목
- `emoji`: 이모지
- `description`: 설명
- `tags`: trait 기반 태그

## API 연동

### 백엔드 서버 설정

이 프로젝트는 `relation_RAG` 폴더의 Next.js API와 연동됩니다.

1. `relation_RAG` 폴더로 이동
2. Supabase 테이블 생성:
   ```bash
   # Supabase 대시보드에서 SQL 에디터 실행
   # supabase_anime_sessions.sql 실행
   # supabase_anime_analytics.sql 실행
   ```
3. Next.js 서버 실행:
   ```bash
   cd relation_RAG
   npm run dev
   ```

### API 엔드포인트

- `POST /api/anime-sessions`: 게임 세션 저장
- `POST /api/anime-analytics`: 애널리틱스 이벤트 저장
- `GET /api/anime-questions`: 질문 목록 조회 (현재는 빈 배열 반환)
- `GET /api/anime-candidates`: 후보군 조회 (현재는 빈 배열 반환)
- `GET /api/auth/me`: 사용자 세션 확인
- `GET /api/auth/kakao`: 카카오 로그인 시작
- `POST /api/auth/logout`: 로그아웃

## 정보이득 기반 질문 선택

`src/lib/questionSelector.ts`에서 정보이득(Information Gain) 기반 질문 선택 로직을 구현했습니다.

기본적으로는 순차적으로 질문을 진행하지만, `App.tsx`에서 `useSmartQuestionSelection`을 `true`로 설정하면 정보이득이 가장 높은 질문을 동적으로 선택합니다.

## 애널리틱스

다음 이벤트들이 자동으로 로깅됩니다:

- `swipe`: 스와이프 제스처 답변
- `button`: 버튼 클릭 답변
- `keyboard`: 키보드 단축키 답변
- `manual_input`: 직접 입력
- `completion`: 게임 완료

각 이벤트는 다음 정보를 포함합니다:

- 질문 ID
- 답변 값
- 반응 시간 (ms)
- 스와이프 방향 (해당하는 경우)
- 드롭 위치 (해당하는 경우)
- 세션 ID
- 타임스탬프
- 추가 메타데이터

## 기술 스택

- React 19
- TypeScript
- Vite
- React Spring (애니메이션)
- @use-gesture/react (제스처)
- clsx (조건부 클래스)

## 라이선스

MIT
