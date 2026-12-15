# 사잇글 품질 하네스 및 설치 모듈 안내서

- **작성일**: 2026-12-15
- **기준 문서**: `docs/adr/0001-react-native-cli-and-quality-harness.md`, `docs/adr/0002-adopt-expo-managed-workflow.md`
- **기준 버전**: Expo SDK `58`, React `19.3.0`, React Native `0.88.2`, TypeScript `~6.0.3`

## 1. 통합 검증 명령어

| 명령어 | 실행 대상 | 통과 기준 |
|---|---|---|
| `npm run check` | `format:check` → `lint` → `typecheck` → `arch:check` → `test` (`5개` 단계 순차 실행) | 전체 단계 종료 코드 `0` |
| `npm run format` | Prettier 코드 자동 정렬 | 적용 대상 파일 정렬 완료 |
| `npm run format:check` | Prettier 코드 스타일 검사 | 포맷 불일치 `0건` |
| `npm run lint` | ESLint 정적 분석 (`--max-warnings=0`) | 오류 `0건`, 경고 `0건` |
| `npm run typecheck` | TypeScript 컴파일러 타입 검사 (`tsc --noEmit`) | 타입 오류 `0건` |
| `npm run arch:check` | `dependency-cruiser` 계층 의존성 및 순환 참조 검사 | 규칙 위반 `0건` |
| `npm test` | Jest 단위·컴포넌트 자동화 테스트 | 테스트 실패 `0건` |
| `npm run test:coverage` | Jest 테스트 실행 및 커버리지 리포트 생성 | 테스트 실패 `0건` |
| `npm run mutation` | StrykerJS 변이 테스트 (`src/domain`, `src/application`) | 변이 점수 `80%` 이상 |

## 2. 품질 하네스 모듈 (`devDependencies`, `14개`)

| 분류 | 모듈명 | 버전 | 역할 | 연결 설정 파일 |
|---|---|---|---|---|
| **포맷팅** | `prettier` | `^3.10.3` | 세미콜론, 작은따옴표, 후행 쉼표, 줄 너비 `100자`, 들여쓰기 `2칸`, 개행 `LF` 규칙으로 코드 서식을 자동 통일한다. | `.prettierrc.json`, `.prettierignore` |
| **정적 분석** | `eslint` | `^9.39.5` | JavaScript 및 TypeScript 소스의 문법 오류와 안티패턴을 정적 분석한다. | `eslint.config.js` |
| **정적 분석** | `eslint-config-expo` | `~58.0.4` | Expo SDK `58` 공식 Flat Config 규칙 세트(`@typescript-eslint`, `react`, `react-hooks`, `import`, `expo`)를 제공한다. | `eslint.config.js` |
| **정적 분석** | `eslint-plugin-sonarjs` | `^4.2.3` | 인지 복잡도 상한 `15`, 중복 분기, 불변 반환과 같은 코드 구조 결함 및 버그 패턴을 탐지한다. | `eslint.config.js` |
| **정적 분석** | `eslint-config-prettier` | `^10.2.0` | ESLint의 서식 관련 규칙을 비활성화하여 Prettier와 규칙 충돌을 방지한다. | `eslint.config.js` |
| **타입 검사** | `typescript` | `~6.0.3` | `strict: true`와 `7개` 추가 안전 옵션으로 컴파일 시점 정적 타입 오류를 차단한다. | `tsconfig.json` |
| **타입 검사** | `@types/react` | `~19.3.0` | React `19` 컴포넌트, 훅, JSX 문법의 TypeScript 타입 정의를 제공한다. | `tsconfig.json` |
| **아키텍처 검증** | `dependency-cruiser` | `^18.9.1` | `src/` 하위 `6개` 영역 간 단방향 계층 경계 규칙과 순환 의존성 금지 규칙을 정적 검증한다. | `.dependency-cruiser.cjs` |
| **자동화 테스트** | `jest` | `~30.5.2` | 단위 테스트와 컴포넌트 테스트를 실행하고 코드 커버리지를 산출한다. | `jest.config.js` |
| **자동화 테스트** | `jest-expo` | `~58.0.16` | Expo SDK `58`과 React Native 네이티브 모듈, Babel 변환을 Jest 실행 환경에 맞춰 구성한다. | `jest.config.js` |
| **자동화 테스트** | `@testing-library/react-native` | `^14.1.1` | React Native 화면과 컴포넌트를 비동기 `render` API와 사용자 관점 쿼리로 검증한다. | `jest.config.js` |
| **자동화 테스트** | `@types/jest` | `30.0.0` | `describe`, `it`, `expect`, `jest` 테스트 전역 함수의 TypeScript 타입 정의를 제공한다. | `tsconfig.json` |
| **변이 테스트** | `@stryker-mutator/core` | `^10.1.1` | `src/domain`과 `src/application` 코드에 변이를 주입하여 테스트의 결함 탐지력을 `80%` 임계치로 검증하고 HTML 리포트(`reports/mutation/index.html`)를 생성한다. | `stryker.config.json` |
| **변이 테스트** | `@stryker-mutator/jest-runner` | `^10.1.1` | Stryker가 생성한 각 변이를 Jest 테스트 스위트로 실행하여 처치 여부를 판정한다. | `stryker.config.json` |

## 3. 앱 런타임 모듈 (`dependencies`, `23개`)

### 3.1 코어 런타임 (`5개`)

| 모듈명 | 버전 | 역할 |
|---|---|---|
| `expo` | `~58.1.3` | Expo SDK `58` 관리 워크플로 런타임과 공통 모듈 기반을 제공한다. |
| `react` | `19.3.0` | 선언형 컴포넌트와 상태 관리 코어 라이브러리를 제공한다. |
| `react-native` | `0.88.2` | iOS와 Android 네이티브 UI 렌더링 브리지 및 기본 컴포넌트를 제공한다. |
| `react-dom` | `19.3.0` | 웹 타깃 실행 시 DOM 렌더링 엔진을 제공한다. |
| `react-native-web` | `~0.21.4` | React Native 기본 컴포넌트를 웹 DOM 요소로 매핑한다. |

### 3.2 라우팅 및 내비게이션 (`4개`)

| 모듈명 | 버전 | 역할 |
|---|---|---|
| `expo-router` | `~58.1.0` | `src/app/` 디렉터리 기반 파일 시스템 라우팅과 타입 안전 경로를 제공한다. |
| `expo-linking` | `~58.0.17` | 커스텀 스킴(`saitgeul://`) 딥링크와 URL 파싱을 처리한다. |
| `react-native-screens` | `~4.31.0` | 네이티브 화면 스택 컨테이너를 사용하여 내비게이션 메모리와 전환 성능을 최적화한다. |
| `react-native-safe-area-context` | `~5.11.1` | 기기 노치, 상태바, 하단 제스처 바를 피하는 안전 영역 여백을 제공한다. |

### 3.3 제스처, 애니메이션 및 UI (`7개`)

| 모듈명 | 버전 | 역할 |
|---|---|---|
| `react-native-gesture-handler` | `~3.3.0` | 네이티브 스레드에서 터치·스와이프 제스처를 처리한다. |
| `react-native-reanimated` | `4.7.1` | UI 스레드 기반 애니메이션을 실행한다. |
| `react-native-worklets` | `0.13.0` | Reanimated 애니메이션 함수의 UI 스레드 워크릿 실행 런타임을 제공한다. |
| `@expo/ui` | `~58.1.2` | Expo SDK `58` 공식 네이티브 UI 프리미티브 컴포넌트를 제공한다. |
| `expo-image` | `~58.0.19` | 디스크·메모리 캐싱과 전환 효과를 지원하는 고성능 이미지 컴포넌트를 제공한다. |
| `expo-symbols` | `~58.0.5` | 네이티브 벡터 심볼 아이콘 렌더링을 제공한다. |
| `expo-glass-effect` | `~58.0.6` | 네이티브 반투명 유리 시각 효과 컴포넌트를 제공한다. |

### 3.4 시스템 및 기기 유틸리티 (`7개`)

| 모듈명 | 버전 | 역할 |
|---|---|---|
| `expo-constants` | `~58.0.16` | 앱 버전, 실행 환경, `app.json` 메타정보를 런타임에 조회한다. |
| `expo-device` | `~58.0.5` | 기기 모델, 운영체제 버전, 시뮬레이터 여부를 조회한다. |
| `expo-font` | `~58.0.12` | 커스텀 글꼴 자산을 비동기로 로드한다. |
| `expo-splash-screen` | `~58.0.15` | 앱 초기 로딩 완료 시점까지 스플래시 화면 표시를 제어한다. |
| `expo-status-bar` | `~58.0.6` | 상단 상태바 색상과 스타일을 제어한다. |
| `expo-system-ui` | `~58.0.7` | 루트 배경색과 시스템 UI 표시 속성을 제어한다. |
| `expo-web-browser` | `~58.1.0` | 인앱 시스템 브라우저 시트를 실행한다. |

## 4. 아키텍처 계층 경계 요약

| 영역 | 허용 참조 대상 | 금지 참조 대상 |
|---|---|---|
| `src/domain` | `src/domain`, `src/shared` | `src/application`, `src/infrastructure`, `src/presentation`, `src/app`, `react`, `react-native`, `expo`, `expo-*` |
| `src/application` | `src/domain`, `src/application`, `src/shared` | `src/infrastructure`, `src/presentation`, `src/app` |
| `src/infrastructure` | `src/domain`, `src/application`, `src/infrastructure`, `src/shared` | `src/presentation`, `src/app` |
| `src/presentation` | `src/domain`, `src/application`, `src/presentation`, `src/shared` | `src/infrastructure`, `src/app` |
| `src/app` | `src/presentation`, `src/shared`, `src/app` | `src/domain`, `src/application`, `src/infrastructure` |
| `src/shared` | `src/shared` | `src/domain`, `src/application`, `src/infrastructure`, `src/presentation`, `src/app` |

## 5. 하네스 운영 규칙

- 개발자는 코드 변경을 완료하기 전에 `npm run check`를 실행하여 `5개` 검증 단계를 모두 통과시켜야 한다(**MUST**).
- 개발자는 `src/domain` 또는 `src/application`의 비즈니스 로직을 추가하거나 수정한 뒤 `npm run mutation`을 실행하여 변이 점수 `80%` 이상을 통과시켜야 한다(**MUST**).
- 개발자는 Expo SDK 호환 네이티브 모듈을 신규 설치할 때 `npm install` 대신 `npx expo install`을 사용해야 한다(**MUST**).
- 개발자는 `eslint-disable` 주석이나 `@ts-ignore` 주석으로 정적 분석 경고를 우회해서는 안 된다(**MUST NOT**).
- 개발자는 아키텍처 경계 규칙 변경이 필요할 때 `.dependency-cruiser.cjs`를 임의 수정하기 전에 후속 ADR 문서를 작성하여 승인을 받아야 한다(**MUST**).
- 개발자는 프로덕션 코드를 `src/` 하위에 작성하고 모든 자동화 테스트 코드를 `src/` 구조를 미러링한 `tests/` 하위에 분리 작성해야 한다(**MUST**).
