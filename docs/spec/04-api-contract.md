# 기능 스펙 04: 백엔드 API 연동 계약 (`blog-system`)

- **작성일**: 2026-12-15
- **대조 원본**: `/Users/eunji/blog-system` (`docs/spec/01~07`, `src/main/java/com/blog/**`)
- **공통 접두사**: `/api/v1`
- **기본 로컬 서버 포트**: `8080` (`http://localhost:8080/api/v1`, 환경 변수 `EXPO_PUBLIC_API_BASE_URL`로 주입)

## 1. 공통 통신 및 인증 규칙

- 클라이언트는 모든 보호 API 요청에 `Authorization: Bearer <accessToken>` 헤더를 포함해야 한다(**MUST**).
- 클라이언트는 `accessToken`과 `refreshToken`을 보안 저장소(`expo-secure-store`)에 보관해야 한다(**MUST**).
- 클라이언트는 보호 API 응답이 HTTP `401` (`EXPIRED_TOKEN`)일 때 `POST /api/v1/auth/refresh`를 단일 동시 요청으로 실행하여 토큰 쌍을 회전 갱신해야 한다(**MUST**).
- 클라이언트는 토큰 재발급 응답이 HTTP `401` (`INVALID_REFRESH_TOKEN`, `EXPIRED_REFRESH_TOKEN`, `REUSED_REFRESH_TOKEN`)일 때 저장된 모든 토큰을 삭제하고 로그인 화면으로 전환해야 한다(**MUST**).
- 클라이언트는 서버의 상대 이미지 경로(`/api/v1/profile-images/{fileName}`)에 API 서버 오리진을 결합하여 프로필 사진을 렌더링해야 한다(**MUST**).
- 클라이언트는 백엔드의 `0-based` 페이지 번호(`page >= 0`)를 UI의 `1-based` 페이지 번호(`uiPage = page + 1`)로 양방향 변환해야 한다(**MUST**).
- 클라이언트는 서버 표준 오류 JSON(`code`, `message`, `timestamp`)의 `code` 필드를 기준으로 사용자 오류 문구를 매핑해야 한다(**MUST**).
- 클라이언트는 사용자에게 표시하는 모든 오류 문구에 HTTP 상태 코드 번호와 서버 내부 에러 코드 문자열을 노출해서는 안 된다(**MUST NOT**).

## 2. 엔드포인트 전체 목록 (`21개`)

### 2.1 인증 및 회원 (`8개`)

| 기능 | 메서드 및 경로 | 인증 | 요청 형식 / 필드 | 성공 응답 |
|---|---|---|---|---|
| 회원가입 | `POST /api/v1/members` | 불필요 | JSON: `email`, `rawPassword`, `nickname` | `201 Created`: `MemberResponse` |
| 로그인 | `POST /api/v1/auth/login` | 불필요 | JSON: `email`, `rawPassword` | `200 OK`: `LoginResponse` |
| 액세스 토큰 재발급 | `POST /api/v1/auth/refresh` | 불필요 | JSON: `refreshToken` | `200 OK`: `LoginResponse` |
| 로그아웃 | `POST /api/v1/auth/logout` | 불필요 | JSON: `refreshToken` | `204 No Content` |
| 내 정보 조회 | `GET /api/v1/members/me` | Bearer | 없음 | `200 OK`: `MemberResponse` |
| 닉네임 변경 | `PATCH /api/v1/members/me/nickname` | Bearer | JSON: `nickname` | `200 OK`: `MemberResponse` |
| 비밀번호 변경 | `PATCH /api/v1/members/me/password` | Bearer | JSON: `currentRawPassword`, `newRawPassword` | `204 No Content` |
| 회원 탈퇴 | `DELETE /api/v1/members/me` | Bearer | JSON: `currentRawPassword` | `204 No Content` |

### 2.2 프로필 사진 (`3개`)

| 기능 | 메서드 및 경로 | 인증 | 요청 형식 / 필드 | 성공 응답 |
|---|---|---|---|---|
| 프로필 사진 업로드·교체 | `PUT /api/v1/members/me/profile-image` | Bearer | `multipart/form-data`: `file` 파트 | `200 OK`: `MemberResponse` |
| 프로필 사진 삭제 | `DELETE /api/v1/members/me/profile-image` | Bearer | 없음 | `204 No Content` |
| 프로필 사진 공개 조회 | `GET /api/v1/profile-images/{fileName}` | 불필요 | 경로 변수 `fileName` | `200 OK`: 이미지 바이너리 (`image/jpeg`, `image/png`, `image/webp`) |

### 2.3 게시물 (`6개`)

| 기능 | 메서드 및 경로 | 인증 | 요청 형식 / 필드 | 성공 응답 |
|---|---|---|---|---|
| 공개 게시판 목록 조회 | `GET /api/v1/posts` | 불필요 | 쿼리: `page`(기본 `0`), `size`(기본 `20`, `1~100`) | `200 OK`: `PageResponse<PostSummaryResponse>` |
| 내 게시물 목록 조회 | `GET /api/v1/posts/me` | Bearer | 쿼리: `page`(기본 `0`), `size`(기본 `20`, `1~100`), `visibility`(`PUBLIC`\|`PRIVATE`, 선택) | `200 OK`: `PageResponse<PostSummaryResponse>` |
| 게시물 단건 조회 | `GET /api/v1/posts/{postId}` | 선택 (`PRIVATE`은 본인 Bearer 필수) | 경로 변수 `postId` | `200 OK`: `PostResponse` |
| 게시물 작성 | `POST /api/v1/posts` | Bearer | JSON: `title`, `content`, `visibility`(`PUBLIC`\|`PRIVATE`, 생략 시 `PUBLIC`) | `201 Created`: `PostResponse` |
| 게시물 수정 | `PUT /api/v1/posts/{postId}` | Bearer (본인) | JSON: `title`, `content`, `visibility`(필수) | `200 OK`: `PostResponse` |
| 게시물 삭제 | `DELETE /api/v1/posts/{postId}` | Bearer (본인) | 없음 | `204 No Content` |

### 2.4 댓글 및 답글 (`4개`)

| 기능 | 메서드 및 경로 | 인증 | 요청 형식 / 필드 | 성공 응답 |
|---|---|---|---|---|
| 댓글 목록 조회 | `GET /api/v1/posts/{postId}/comments` | 선택 (`PRIVATE` 게시물은 본인 Bearer 필수) | 쿼리: `page`(기본 `0`), `size`(기본 `20`, `1~100`) | `200 OK`: `PageResponse<CommentThreadResponse>` |
| 댓글·답글 작성 | `POST /api/v1/posts/{postId}/comments` | Bearer | JSON: `content`, `parentId`(선택, 부모 댓글 시 `null` 또는 생략) | `201 Created`: `CommentResponse` |
| 댓글·답글 수정 | `PATCH /api/v1/comments/{commentId}` | Bearer (본인) | JSON: `content` | `200 OK`: `CommentResponse` |
| 댓글·답글 삭제 | `DELETE /api/v1/comments/{commentId}` | Bearer (본인) | 없음 | `204 No Content` |

*(전체 합계: 인증·회원 `8개` + 프로필 사진 `3개` + 게시물 `6개` + 댓글 `4개` = 총 `21개` 엔드포인트)*

## 3. 응답 DTO 스키마

| 스키마명 | 필드 목록 및 타입 |
|---|---|
| `LoginResponse` | `accessToken` (`string`), `tokenType` (`"Bearer"`), `expiresInSeconds` (`number`, 기본 `1,800초`), `refreshToken` (`string`), `refreshTokenExpiresInSeconds` (`number`, 기본 `1,209,600초`) |
| `MemberResponse` | `id` (`number`), `email` (`string`), `nickname` (`string`), `profileImageUrl` (`string \| null`) |
| `PostSummaryResponse` | `id` (`number`), `title` (`string`), `visibility` (`"PUBLIC" \| "PRIVATE"`), `authorId` (`number`), `authorNickname` (`string`, 탈퇴 시 `"탈퇴한 회원"`), `authorProfileImageUrl` (`string \| null`), `createdAt` (`string`, ISO-8601 UTC), `updatedAt` (`string`, ISO-8601 UTC) |
| `PostResponse` | `PostSummaryResponse` 전체 필드 + `content` (`string`) |
| `CommentResponse` | `id` (`number`), `postId` (`number`), `parentId` (`number \| null`), `authorId` (`number`), `authorNickname` (`string`), `authorProfileImageUrl` (`string \| null`), `content` (`string`), `createdAt` (`string`, ISO-8601 UTC), `updatedAt` (`string`, ISO-8601 UTC) |
| `CommentThreadResponse` | `id`, `postId`, `authorId`, `authorNickname`, `authorProfileImageUrl`, `content`, `createdAt`, `updatedAt`, `replies` (`CommentResponse[]`) |
| `PageResponse<T>` | `items` (`T[]`), `page` (`number`, `0-based`), `size` (`number`), `totalElements` (`number`), `totalPages` (`number`), `hasNext` (`boolean`) |
| `ErrorResponse` | `code` (`string`), `message` (`string`), `timestamp` (`string`, ISO-8601 UTC) |

## 4. 서버 오류 코드별 사용자 메시지 매핑 (HTTP 상태 코드 미노출)

| 서버 `code` | HTTP 상태 | 사용자 노출 문구 | 표시 위치 |
|---|---|---|---|
| `INVALID_EMAIL` | `400` | `올바른 이메일 형식을 입력해 주세요.` | 이메일 입력란 하단 |
| `DUPLICATE_EMAIL` | `409` | `이미 사용 중인 이메일이에요.` | 이메일 입력란 하단 |
| `INVALID_RAW_PASSWORD` | `400` | `비밀번호는 8~72자이며 영문 대·소문자, 숫자, 특수문자를 모두 포함해야 해요.` | 비밀번호 입력란 하단 |
| `INVALID_CURRENT_PASSWORD` | `400` | `현재 비밀번호가 올바르지 않아요.` | 현재 비밀번호 입력란 하단 |
| `SAME_AS_CURRENT_PASSWORD` | `400` | `새 비밀번호는 현재 비밀번호와 달라야 해요.` | 새 비밀번호 입력란 하단 |
| `INVALID_NICKNAME` | `400` | `닉네임은 완성형 한글과 숫자로 2~20자 입력해 주세요.` | 닉네임 입력란 하단 |
| `DUPLICATE_NICKNAME` | `409` | `이미 사용 중인 닉네임이에요.` | 닉네임 입력란 하단 |
| `INVALID_CREDENTIALS` | `401` | `이메일 또는 비밀번호가 올바르지 않아요.` | 로그인 폼 상단 |
| `INVALID_PROFILE_IMAGE` | `400` | `사진 형식 또는 해상도를 확인해 주세요.` | 프로필 사진 영역 |
| `PROFILE_IMAGE_TOO_LARGE` | `413` | `5MB 이하의 사진을 선택해 주세요.` | 프로필 사진 영역 |
| `INVALID_POST_TITLE` | `400` | `제목은 1~100자로 입력해 주세요.` | 제목 입력란 하단 |
| `INVALID_POST_CONTENT` | `400` | `본문은 1~10,000자로 입력해 주세요.` | 본문 입력란 하단 |
| `POST_NOT_FOUND` | `404` | `게시물을 찾을 수 없어요.` | 미존재 안내 화면 |
| `POST_ACCESS_DENIED` | `403` | `이 게시물을 수정하거나 삭제할 권한이 없어요.` | 오류 토스트 또는 안내 화면 |
| `INVALID_COMMENT_CONTENT` | `400` | `댓글은 1~1,000자로 입력해 주세요.` | 댓글 입력란 하단 |
| `COMMENT_DEPTH_EXCEEDED` | `400` | `답글에는 추가 답글을 작성할 수 없어요.` | 오류 토스트 |
| `COMMENT_NOT_FOUND` | `404` | `삭제되었거나 찾을 수 없는 댓글이에요.` | 오류 토스트 |
| `COMMENT_ACCESS_DENIED` | `403` | `이 댓글을 수정하거나 삭제할 권한이 없어요.` | 오류 토스트 |
| 기타 네트워크·`5xx` 오류 | `5xx` | `저장하지 못했어요. 잠시 후 다시 시도해 주세요.` | 오류 토스트 |

## 5. 기존 미확정 항목 `9건` 확정 결과 요약

| 도메인 | 기존 미확정 항목 | 백엔드 확정 결과 |
|---|---|---|
| 회원 #1 | 비밀번호 길이 및 특수문자 허용 범위 | 길이 `8~72자`, 영문 대문자(`A-Z`)·소문자(`a-z`)·숫자(`0-9`)·ASCII 특수문자(`\p{Punct}`) `4종` 필수 (시안 `64자` 대비 백엔드 `72자` 기준 채택) |
| 회원 #2 | 회원 탈퇴 시 현재 비밀번호 불일치 상태 코드 | HTTP `400 Bad Request` (`INVALID_CURRENT_PASSWORD`) |
| 게시물 #1 | 페이지당 기본 노출 건수 및 페이지 인덱스 | `0-based` (`page=0`), API 기본 `size=20` (허용 `1~100`; UI 시안 밀도에 맞춰 `size` 지정 가능) |
| 게시물 #2 | 타인 게시물 수정·삭제 상태 코드 | HTTP `403 Forbidden` (`POST_ACCESS_DENIED`) |
| 게시물 #3 | 게시물 수정 여부 판별 방식 | 서버 별도 플래그 없음; `updatedAt !== createdAt` 비교로 판별 |
| 댓글 #1 | `totalElements` 집계 기준 | 활성 최상위 댓글(`depth 0`) 총 개수 기준 (`replies` 별도 배열 중첩) |
| 댓글 #2 | 댓글 페이지네이션 기준 및 기본 크기 | 최상위 댓글 기준 `0-based`, 기본 `size=20` (허용 `1~100`), 부모·답글 모두 `createdAt ASC, id ASC` 등록순 |
| 댓글 #3 | 답글(`depth 1`)에 추가 답글 요청 시 상태 코드 | HTTP `400 Bad Request` (`COMMENT_DEPTH_EXCEEDED`) |
| 댓글 #4 | 댓글 응답 시각 필드 및 표시 기준 | `createdAt`, `updatedAt` 모두 반환; 시안(`2p`) 기준 목록에는 `createdAt` (`MM.DD HH:mm`) 표시 |
