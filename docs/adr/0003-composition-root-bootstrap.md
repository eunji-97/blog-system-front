# ADR-0003: 컴포지션 루트(`src/bootstrap/`) 도입

- **상태**: 승인됨 (2026-12-15)
- **작성일**: 2026-12-15
- **연관 문서**: `docs/adr/0001-react-native-cli-and-quality-harness.md`, `docs/adr/0002-adopt-expo-managed-workflow.md`
- **적용 범위**: `src/bootstrap/` 의존성 조립 경계 및 `src/app/_layout.tsx`

## 1. 배경

- ADR-0001과 ADR-0002는 `src/application/`, `src/presentation/`, `src/app/`의 `src/infrastructure/` 직접 참조를 금지한다.
- 애플리케이션 실행 시점에는 `SecureTokenStorage`, `ApiClient`, 리포지토리 어댑터와 같은 구체 인프라 구현체를 `AuthProvider`에 주입하는 단일 의존성 조립 지점(Composition Root)이 필요하다.
- 프로젝트는 기존 계층 격리를 유지하면서 의존성 조립 책임을 단일 디렉터리로 격리해야 한다(**MUST**).

## 2. 결정 사항

- **채택한 대안**: 전용 컴포지션 루트 디렉터리 **`src/bootstrap/`** 신설 및 `src/app/_layout.tsx` 단일 진입 연결
- **탈락한 대안**:
  - **`src/presentation/`의 `src/infrastructure/` 직접 참조 허용**: 프레젠테이션 계층이 HTTP·보안 저장소 구현에 결합되어 테스트 격리와 계층 순수성이 훼손되므로 탈락한다.
  - **`src/app/` 전체의 `src/infrastructure/` 직접 참조 허용**: 개별 화면 라우트 파일에 인프라 조립 코드가 분산되므로 탈락한다.
- **경계 규칙**:
  - `src/bootstrap/`은 `src/infrastructure/`, `src/application/`, `src/presentation/`, `src/shared/`만 참조해야 한다(**MUST**).
  - `src/bootstrap/`은 `src/app/`을 참조해서는 안 된다(**MUST NOT**).
  - `src/app/` 하위에서는 루트 레이아웃(`src/app/_layout.tsx`)만 `src/bootstrap/`을 참조할 수 있다(**MUST**).
  - `src/domain/`, `src/application/`, `src/infrastructure/`, `src/presentation/`, `src/shared/`의 `5개` 영역은 `src/bootstrap/`을 참조해서는 안 된다(**MUST NOT**).

## 3. 제약 및 변경 절차

- 에이전트는 사용자 승인 없이 본 문서에 기록된 의사결정을 번복해서는 안 된다(**MUST NOT**).
- 프로젝트는 `.dependency-cruiser.cjs`에 본 ADR의 경계 규칙을 반영하여 `npm run arch:check`에서 위반 `0건`을 강제해야 한다(**MUST**).
