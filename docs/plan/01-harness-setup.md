# 구현 계획 01: React Native 품질 하네스 구축

- **작성일**: 2026-12-14
- **기준 문서**: `docs/adr/0001-react-native-cli-and-quality-harness.md`, `docs/adr/0002-adopt-expo-managed-workflow.md`
- **목표**: 사잇글 모바일 클라이언트 기능 구현에 앞서 정적 분석, 아키텍처 경계 검증, 자동화 테스트, 변이 테스트를 포함하는 품질 하네스를 단계별로 구축한다.

## 1. 진행 원칙

- 에이전트는 본 계획의 각 단계를 `1개` 단위로 분리하여 순차 실행해야 한다(**MUST**).
- 에이전트는 각 단계 완료 시 변경 내용과 검증 결과를 보고하고 사용자 확인을 받은 뒤 다음 단계를 시작해야 한다(**MUST**).
- 에이전트는 각 단계의 작업 내역과 검증 결과를 `docs/journal/` 날짜별 파일에 기록해야 한다(**MUST**).
- 개발자는 `docs/plan/` 하위 문서에 코드 스니펫이나 ERD를 작성해서는 안 된다(**MUST NOT**).

## 2. 단계별 체크리스트 및 검증 항목

### Phase 1: 문서 기반 확정

- [x] **Step 1**: 아키텍처 및 풀 품질 하네스 의사결정 문서(`docs/adr/0001-react-native-cli-and-quality-harness.md`) 작성
  - **검증 항목**: 채택한 대안, 탈락한 대안, 결정 근거, 계층 경계 원칙이 모두 기재되어 있는지 확인한다.
  - **검증 항목**: 사용자 승인을 받아 문서 상태를 `승인됨`으로 갱신한다.
- [x] **Step 2**: 품질 하네스 구축 계획서(`docs/plan/01-harness-setup.md`) 작성
  - **검증 항목**: 전체 구축 순서가 단계별 체크리스트와 단계별 검증 항목으로 정의되어 있는지 확인한다.
  - **검증 항목**: 문서 내에 코드 스니펫과 ERD가 `0건`인지 확인한다.

### Phase 2: Expo 프로젝트 뼈대 초기화

- [x] **Step 3**: 기존 React Native CLI 템플릿 파일 정리 및 Expo (Managed Workflow + Expo Router + TypeScript) 프로젝트 초기화
  - **작업 범위**: `docs/`와 `.git/`을 유지한 채 기존 React Native CLI 템플릿 파일을 제거하고 Expo Router 기반 TypeScript 프로젝트를 초기화한 뒤 의존성을 설치한다.
  - **검증 항목**: 프로젝트 루트에 `package.json`, `app.json`, `tsconfig.json`, `src/app/`이 모두 생성되었는지 확인한다.
  - **검증 항목**: `npm install` 완료 후 기본 타입 검사 또는 기본 테스트 실행 시 오류가 `0건`인지 확인한다.
- [x] **Step 4**: TypeScript 엄격 모드 구성 및 `typecheck` 스크립트 추가
  - **작업 범위**: `tsconfig.json`에 `strict` 모드와 미사용 변수·미사용 매개변수·암묵적 반환 차단 옵션을 설정하고 `npm run typecheck` 스크립트를 추가한다.
  - **검증 항목**: `npm run typecheck` 실행 시 타입 오류 `0건`으로 종료하는지 확인한다.

### Phase 3: 코드 품질 정적 분석 하네스 구성

- [x] **Step 5**: Prettier 포맷터 설정 및 포맷 검증 스크립트 추가
  - **작업 범위**: Prettier 설정 파일과 무시 목록을 추가하고 `npm run format`과 `npm run format:check` 스크립트를 구성한다.
  - **검증 항목**: `npm run format:check` 실행 시 포맷 불일치 `0건`으로 종료하는지 확인한다.
- [x] **Step 6**: ESLint Flat Config 및 정적 분석 플러그인 구성
  - **작업 범위**: `eslint.config.*`에 `typescript-eslint`, `eslint-plugin-react`, `eslint-plugin-react-hooks`, `eslint-plugin-sonarjs`, Prettier 충돌 방지 설정을 구성하고 `npm run lint` 스크립트를 추가한다.
  - **검증 항목**: `npm run lint` 실행 시 오류 `0건`과 경고 `0건`으로 종료하는지 확인한다.
  - **검증 항목**: 임시 위반 파일 `1건`으로 린트 차단을 확인한 뒤 임시 파일을 제거한다.

### Phase 4: 아키텍처 계층 및 경계 검증 하네스 구성

- [x] **Step 7**: `src/` 계층 디렉터리 골격 생성 및 `dependency-cruiser` 규칙 구성
  - **작업 범위**: `src/domain`, `src/application`, `src/infrastructure`, `src/presentation`, `src/shared`의 `5개` 디렉터리 골격을 생성하고 ADR-0001 및 ADR-0002의 계층 경계 규칙(`src/app/` 진입 경계 포함)과 순환 의존성 금지 규칙을 `dependency-cruiser` 설정에 반영하며 `npm run arch:check` 스크립트를 추가한다.
  - **검증 항목**: `npm run arch:check` 실행 시 아키텍처 규칙 위반 `0건`으로 종료하는지 확인한다.
  - **검증 항목**: `domain` 계층이 `presentation` 계층을 참조하는 임시 위반 `1건`을 탐지하는지 확인한 뒤 임시 파일을 제거한다.

### Phase 5: 테스트 및 변이 테스트 하네스 구성

- [x] **Step 8**: Jest 및 React Native Testing Library 테스트 환경 구성
  - **작업 범위**: React Native Testing Library 패키지와 Jest 설정을 구성하고 `src/domain` 샘플 순수 함수 `1개`에 대해 정상 경로 `1건`과 예외 경로 `1건`의 자동화 테스트를 작성한다.
  - **검증 항목**: `npm test` 실행 시 작성한 테스트 전부가 통과하고 실패 `0건`으로 종료하는지 확인한다.
- [x] **Step 9**: StrykerJS 변이 테스트 환경 구성
  - **작업 범위**: `@stryker-mutator/core`와 `@stryker-mutator/jest-runner`를 설치하고 `src/domain`과 `src/application`을 대상으로 하는 변이 테스트 설정 및 `npm run mutation` 스크립트를 구성한다.
  - **검증 항목**: `npm run mutation` 실행 시 변이 테스트 리포트가 생성되고 변이 점수 `80%` 이상을 충족하는지 확인한다.

### Phase 6: 통합 검증 명령 확정

- [x] **Step 10**: 통합 검증 명령(`npm run check`) 구성 및 전체 하네스 일괄 검증
  - **작업 범위**: `package.json`에 포맷팅 검사, 린트 검사, 타입 검사, 아키텍처 검사, 자동화 테스트의 `5개` 단계를 순차 실행하는 `npm run check` 스크립트를 추가한다.
  - **검증 항목**: `npm run check` 단일 실행이 종료 코드 `0`으로 통과하는지 확인한다.
  - **검증 항목**: `npm run mutation` 실행이 기준 변이 점수 `80%` 이상으로 통과하는지 확인한다.

### Phase 7: 기능 구현 진입 전 도메인·스펙 문서화 관문

- [x] **Step 11**: 도메인 문서(`docs/domain/`) 작성
  - **작업 범위**: `사잇글.pdf` 설계와 `blog-system` 백엔드 API 계약을 기준으로 보편 언어, 금지어, 비즈니스 불변식, 규칙 강제 위치를 작성한다.
  - **검증 항목**: 회원, 게시물, 댓글 도메인의 용어 정의와 불변식 강제 위치가 누락 없이 기록되어 있는지 확인한다.
- [x] **Step 12**: 기능 스펙(`docs/spec/`) 및 기능 구현 계획(`docs/plan/02-features.md`) 작성
  - **작업 범위**: 화면별·유스케이스별 검증 가능한 인수 조건(AC)을 작성하고 기능 구현 순서를 계획한다.
  - **검증 항목**: 모든 인수 조건이 정상 경로와 예외 경로(오류 코드 `400`, `401`, `404`, `409`, `413`)를 검증 가능하게 명시하는지 확인한다.
