# ADR-0002: Expo Managed Workflow 및 Expo Router 전환

- **상태**: 승인됨 (2026-12-14)
- **작성일**: 2026-12-14
- **대체 대상**: `docs/adr/0001-react-native-cli-and-quality-harness.md` 2.1항
- **적용 범위**: `blog-system-front` 실행 프레임워크 및 라우팅 진입 계층

## 1. 배경

- Step 3 진행 중 사용자 요청으로 React Native CLI (Bare Workflow) 대신 Expo 기반 구성을 검토한다.
- 사잇글 애플리케이션은 `404` 페이지, 게시물 상세 경로, 보안 토큰 저장, 프로필 사진 선택(`JPEG`, `PNG`, `WEBP`, 최대 `5MB`, 최대 `4,096px × 4,096px`) 기능을 필요로 한다.
- 프로젝트는 기존 ADR-0001을 삭제하지 않고 본 후속 ADR로 실행 프레임워크 결정을 갱신해야 한다(**MUST**).

## 2. 결정 사항

### 2.1 실행 프레임워크 및 라우팅

- **채택한 대안**: **Expo (Managed Workflow)** + **Expo Router** + **TypeScript (`strict: true`)**
- **탈락한 대안**:
  - **React Native CLI (Bare Workflow) 유지**: 초기 네이티브 빌드 설정(`Xcode`, `CocoaPods`, `Gradle`) 유지 비용이 높고 네이티브 모듈 연동 시 수동 설정 부담이 크므로 탈락한다.
  - **Expo + React Navigation 수동 구성**: 파일 기반 라우팅과 `404` 경로 처리(`+not-found`) 구성 비용이 Expo Router보다 크므로 탈락한다.
- **결정 근거**:
  - 프로젝트는 Expo SDK 공식 모듈(`expo-secure-store`, `expo-image-picker`)을 사용하여 보안 저장소와 이미지 선택 기능을 일관되게 연동해야 한다(**MUST**).
  - 프로젝트는 필요 시 Expo Prebuild (`CNG`)로 `ios` 디렉터리와 `android` 디렉터리를 생성할 수 있다(**MAY**).
  - TypeScript 컴파일러는 `strict: true` 옵션으로 컴파일 타입 오류 `0건`을 강제해야 한다(**MUST**).

### 2.2 기존 결정 유지 범위

- 프로젝트는 `docs/adr/0001-react-native-cli-and-quality-harness.md` 2.2항의 풀 품질 하네스 `6개` 도구(Prettier, ESLint/`sonarjs`, TypeScript, `dependency-cruiser`, Jest/RNTL, StrykerJS)와 `npm` 패키지 매니저 결정을 그대로 유지해야 한다(**MUST**).
- 프로젝트는 `docs/adr/0001-react-native-cli-and-quality-harness.md` 2.3항의 `src/` 하위 `4개` 계층(`domain`, `application`, `infrastructure`, `presentation`)과 `1개` 공통 영역(`shared`)의 의존성 규칙을 그대로 유지해야 한다(**MUST**).

### 2.3 Expo Router 진입 디렉터리(`src/app/`) 경계 규칙

- 프로젝트는 `src/app/` 디렉터리를 라우팅 진입 전용 영역으로 사용해야 한다(**MUST**).
- `src/app/` 디렉터리는 `src/presentation` 계층과 `src/shared` 영역만 참조해야 한다(**MUST**).
- `src/app/` 디렉터리는 `src/infrastructure` 계층을 직접 참조해서는 안 된다(**MUST NOT**).
- `src/` 하위의 `5개` 영역(`domain`, `application`, `infrastructure`, `presentation`, `shared`)은 `src/app/` 디렉터리를 참조해서는 안 된다(**MUST NOT**).

## 3. 제약 및 변경 절차

- 에이전트는 사용자 승인 없이 본 문서에 기록된 의사결정을 번복해서는 안 된다(**MUST NOT**).
- 프로젝트는 본 결정 이후 의사결정을 변경할 때 기존 문서를 삭제하지 않고 후속 ADR 문서를 신규 작성해야 한다(**MUST**).
