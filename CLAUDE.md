# CLAUDE.md — 조조 컨텐츠 공장 (jojo-content-factory) 작업 지침

> 이 저장소는 **조인규 님(소라게·집게)의 모든 블로그·계산기 위젯·자동화 봇·설치파일·운영 앱을 한 곳에 모은 통합 관제 포털**이다.
> GitHub Pages: https://choinkue.github.io/jojo-content-factory/

## 절대 규칙

1. **거짓·추측 URL 금지.** 모든 링크는 실제로 존재를 확인한 저장소·라이브 URL·드라이브 파일 ID만 넣는다. 확인 못 한 것은 넣지 않는다.
2. **데이터는 `factory_data.json` 한 곳.** 프로젝트를 추가·수정할 때 `index.html`·`app.js`·`styles.css`는 건드리지 않는다. `projects` 배열에 객체 1개를 추가하고 `meta.updatedAt`만 갱신한다.
3. **외부 CDN·외부 폰트·외부 라이브러리 0.** Pretendard는 시스템 폴백만 사용하고, 모든 아이콘·마스코트는 인라인 SVG·코드다.
4. **실측만 표기.** 상태(`live`/`auto`/`repo`)는 라이브 HTTP 200 또는 저장소 존재를 확인한 사실만 쓴다.
5. **프라이버시.** 비공개 GitHub 저장소 링크는 코드 URL만 노출한다(방문 시 choinkue 계정 로그인 필요). 드라이브 파일은 choinkue@gmail.com 소유로, 소유자 계정에서 열리는 링크다.

## 파일 구성

| 파일 | 역할 |
|---|---|
| `factory_data.json` | ★ 유일한 데이터 소스 — `meta` · `statuses` · `categories` · `projects[]` |
| `index.html` | 단일 진입 마크업 · 히어로(5D 포털 링) · 인라인 마스코트 SVG · PWA 메타 |
| `assets/styles.css` | 다크 글래스모피즘 · CSS 3D 포털 링 · 마스코트 애니메이션 · 반응형(390px) · `prefers-reduced-motion` |
| `assets/app.js` | 데이터 렌더러 · 검색/탭 필터 · 카드 펼침 · 3D 틸트/시머 · Canvas 3D 스타필드 · PWA |
| `manifest.webmanifest` | PWA 매니페스트(`name: 조조 컨텐츠 공장`, `short_name: 조조공장`, `display: standalone`) |
| `sw.js` | Service Worker — 셸 캐시 + `factory_data.json` 네트워크 우선 |
| `icons/icon.svg` · `icon-180.png` · `icon-192.png` · `icon-512.png` · `icon-maskable-512.png` | 공장 안전모 마스코트 아이콘 |
| `_shots/` | 로컬 검증 스크립트·스크린샷 (배포 제외) |

## 새 프로젝트 추가 방법 (항목 1개)

`factory_data.json`의 `projects` 배열 끝에 아래 형식으로 추가하고 `meta.updatedAt`을 갱신한다.

```json
{
  "id": "kebab-case-id",
  "category": "blog | widget | bot | app",
  "status": "live | auto | repo",
  "emoji": "🔧",
  "name": "표시 이름",
  "summary": "어떻게 운영·자동화되는지 1~2줄 (카드 앞면 노출)",
  "tags": ["태그1", "태그2"],
  "updated": "2026-12-20",
  "pipeline": [
    { "label": "트리거", "title": "무엇이 시작하는가", "desc": "구체 설명" },
    { "label": "처리", "title": "무엇을 하는가", "desc": "구체 설명" },
    { "label": "결과", "title": "무엇이 나오는가", "desc": "산출물·후속 단계" }
  ],
  "howTo": ["실행/관리 방법 1", "실행/관리 방법 2"],
  "links": [
    { "label": "라이브 열기", "kind": "live", "url": "https://..." }
  ]
}
```

- `status`: `live`(🟢 라이브 가동) · `auto`(⚙️ 자동화·PC 설치) · `repo`(📦 원고·도구 저장소)
- `links[].kind`: `live`(민트) · `dashboard`(골드) · `drive`(골드) · `github`(고스트)
  - **첫 번째 링크가 카드 대표 버튼**이 된다. 대표 링크가 `github`가 아니고 `github` 링크가 또 있으면 카드 앞면에 2개까지 노출된다. 모든 링크는 펼침 상세의 "연결 링크"에 전부 노출된다.
- `categories`에 새 분류가 필요하면 `{ "id", "label", "icon" }`을 추가한다. 탭 개수는 자동 계산된다.
- KPI(총 자산·라이브·자동화·업데이트 시각)는 `projects`와 `meta.updatedAt`에서 자동 계산된다.

## 배포

- 공개 저장소 `choinkue/jojo-content-factory`, GitHub Pages `main /` (Deploy from a branch).
- push 후 약 40~70초 내 반영. `https://choinkue.github.io/jojo-content-factory/factory_data.json`과 로컬 파일의 sha256이 같은지 확인한다.
- `gh repo create`·`gh api .../pages`는 403이면 브라우저(로그인된 choinkue 세션)에서 저장소 생성·Pages 활성화를 한다(이전 위젯·지휘소 배포와 동일).
- 수정 후에는 `_shots/verify.py`로 데스크톱(1440) · 모바일(390×844) 콘솔 에러 0 · 오버플로 0 · 카드 수·검색·펼침을 확인한다.

## 디자인·성능 원칙

- **5D 포털 감성**: Canvas 3D 스타필드 + 회전 홀로그램 링 + 포털 코어 맥동 + 카드 상단 에너지 흐름 + 3D 틸트/시머.
- **모바일 우선**: 390×844 첫 화면에 KPI 4개 + 검색 + 탭 + 카드 2장이 스크롤 없이 보여야 한다. 입력 폰트 16px(iOS 자동 확대 방지), 가로 오버플로 0.
- 모션은 `transform`/`opacity` 위주로만. `prefers-reduced-motion: reduce`에서는 모든 애니메이션 정지 + 정적 캔버스 1프레임.
- 마스코트는 **오리지널 캐릭터**(흰색 2등신 + 네이비 공장 안전모 + 골드 번개 + 민트 스카프 + 렌치). 타사 캐릭터를 복제하지 않는다.
- 텍스트 대비 유지: 카드 본문은 `--muted`(#93a4c9) 이상, 배경은 딥 네이비 계열.
