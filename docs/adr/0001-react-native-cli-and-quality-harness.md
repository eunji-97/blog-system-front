# ADR-0001: React Native CLI 기반 프로젝트 및 풀 품질 하네스 채택

- **상태**: 부분 대체됨 (2026-12-14, 2.1항은 `docs/adr/0002-adopt-expo-managed-workflow.md`로 대체됨; 2.2항 및 2.3항 유효)
- **작성일**: 2026-12-14
- **적용 범위**: `blog-system-front` 전체

## 1. 배경

- 프로젝트는 사잇글(`SAITGEUL`) 모바일 클라이언트 애플리케이션을 React Native와 TypeScript로 신규 구축한다.
- 백엔드 API 서버는 별도 저장소(`blog-system`)에 존재한다.
- 프로젝트는 구현 시작 전에 정적 분석, 아키텍처 경계 검증, 자동화 테스트, 변이 테스트를 포함하는 품질 하네스를 먼저 구축해야 한다(**MUST**).

## 2. 결정 사항

### 2.1 실행 프레임워크 및 언어

- **채택한 대안**: React Native CLI (Bare Workflow)와 TypeScript (`strict: true`)
- **탈락한 대안**:
  - **Expo Managed Workflow**: 네이티브 프로젝트(`ios`, `android`) 빌드 설정을 직접 제어할 수 없으므로 탈락한다.
  - **JavaScript 단독 구성**: 컴파일 시점 정적 타입 오류를 탐지할 수 없으므로 탈락한다.
- **결정 근거**:
  - 프로젝트는 `ios` 디렉터리와 `android` 디렉터리의 네이티브 프로젝트 설정을 직접 제어할 수 있어야 한다(**MUST**).
  - TypeScript 컴파일러는 `strict: true` 옵션으로 컴파일 타입 오류 `0건`을 강제해야 한다(**MUST**).

### 2.2 품질 하네스 도구 구성

- **채택한 대안**: 아래 `6개` 도구로 구성한 풀 품질 하네스 및 `npm` 패키지 매니저
  1. 코드 포맷팅: **Prettier**
  2. 코딩 컨벤션·복잡도·버그 패턴 정적 분석: **ESLint** (Flat Config, `typescript-eslint`, `eslint-plugin-react`, `eslint-plugin-react-hooks`, `eslint-plugin-sonarjs`)
  3. 정적 타입 검사: **TypeScript** (`tsc --noEmit`)
  4. 아키텍처 계층 의존성 검증: **dependency-cruiser**
  5. 자동화 테스트: **Jest** 및 **React Native Testing Library**
  6. 변이 테스트: **StrykerJS** (`@stryker-mutator/core`, `@stryker-mutator/jest-runner`)
- **탈락한 대안**:
  - **Biome 단독 도입**: `eslint-plugin-sonarjs`의 인지 복잡도 검사와 React Native 전용 린트 규칙 지원 범위가 제한적이므로 탈락한다.
  - **`eslint-plugin-boundaries` 단독 도입**: 순환 의존성 탐지와 디렉터리 그래프 기반 의존성 규칙 표현력이 `dependency-cruiser`보다 제한적이므로 탈락한다.
  - **변이 테스트 제외 구성**: 도메인 로직 테스트의 결함 탐지력을 정량적으로 검증할 수 없으므로 탈락한다.
  - **`pnpm` 또는 `yarn` 도입**: 현재 개발 환경(Node `v24.12.0`, npm `11.19.0`)에 미설치되어 있어 전역 추가 설치 의존성이 발생하므로 탈락한다.
- **결정 근거**:
  - 포맷팅 검사 명령은 포맷팅 불일치 `0건`을 유지해야 한다(**MUST**).
  - 린트 검사 명령은 린트 오류 `0건`을 유지해야 한다(**MUST**).
  - 린트 검사 명령은 린트 경고 `0건`을 유지해야 한다(**MUST**).
  - 아키텍처 검사 명령은 계층 의존성 규칙 위반 `0건`을 유지해야 한다(**MUST**).
  - 통합 검증 명령(`npm run check`)은 포맷팅 검사, 린트 검사, 타입 검사, 아키텍처 검사, 자동화 테스트의 `5개` 검증을 순차 실행해야 한다(**MUST**).
  - 변이 테스트 명령(`npm run mutation`)은 도메인 계층과 애플리케이션 계층의 변이 점수를 측정해야 한다(**MUST**).

### 2.3 아키텍처 계층 경계 원칙

- 프로젝트는 `src/` 하위 소스 코드를 `4개` 계층(`domain`, `application`, `infrastructure`, `presentation`)과 `1개` 공통 영역(`shared`)으로 분리해야 한다(**MUST**).
- `domain` 계층은 `application` 계층을 참조해서는 안 된다(**MUST NOT**).
- `domain` 계층은 `infrastructure` 계층을 참조해서는 안 된다(**MUST NOT**).
- `domain` 계층은 `presentation` 계층을 참조해서는 안 된다(**MUST NOT**).
- `domain` 계층은 `react` 패키지와 `react-native` 패키지를 참조해서는 안 된다(**MUST NOT**).
- `application` 계층은 `presentation` 계층을 참조해서는 안 된다(**MUST NOT**).
- `application` 계층은 `infrastructure` 계층을 직접 참조해서는 안 된다(**MUST NOT**).
- `presentation` 계층은 `infrastructure` 계층을 직접 참조해서는 안 된다(**MUST NOT**).
- `shared` 영역은 `domain`, `application`, `infrastructure`, `presentation`의 `4개` 계층을 참조해서는 안 된다(**MUST NOT**).
- 프로젝트는 모든 소스 파일 간 순환 의존성을 허용해서는 안 된다(**MUST NOT**).

## 3. 제약 및 변경 절차

- 에이전트는 사용자 승인 없이 본 문서에 기록된 의사결정을 번복해서는 안 된다(**MUST NOT**).
- 프로젝트는 의사결정을 변경할 때 기존 문서를 삭제하지 않고 후속 ADR 문서를 신규 작성해야 한다(**MUST**).
