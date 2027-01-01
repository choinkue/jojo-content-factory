# CLAUDE.md — 조조 컨텐츠 공장 (jojo-content-factory) 작업 지침

> 이 저장소는 **운영자(소라게·집게)의 모든 블로그·계산기 위젯·자동화 봇·설치파일·운영 앱을 한 곳에 모은 통합 관제 포털**이다.
> GitHub Pages: https://choinkue.github.io/jojo-content-factory/

> **현재 구성 (2027-01-01~)**: 루트 `index.html` = **v3 6대 탭 통합 대시보드**(단일 완결 파일, CSS·JS·카드 데이터 인라인). 기존 5D 포털 v2는 `portal.html`로 보존하며 `factory_data.json`·`assets/*`는 `portal.html`이 사용한다. PWA `start_url: ./`·아이콘·매니페스트 이름은 그대로다. 공개 페이지에는 실명·gmail·시크릿·`work/...` 로컬 경로·비공개 저장소 링크를 넣지 않는다.

## 절대 규칙

1. **거짓·추측 URL 금지.** 모든 링크는 실제로 존재를 확인한 저장소·라이브 URL·드라이브 파일 ID만 넣는다. 확인 못 한 것은 넣지 않는다.
2. **데이터는 `factory_data.json` 한 곳.** 프로젝트를 추가·수정할 때 `index.html`·`app.js`·`styles.css`는 건드리지 않는다. `projects` 배열에 객체 1개를 추가하고 `meta.updatedAt`만 갱신한다.
3. **외부 CDN·외부 폰트·외부 라이브러리 0.** Pretendard는 시스템 폴백만 사용하고, 모든 아이콘·마스코트는 인라인 SVG·코드다.
4. **실측만 표기.** 상태(`live`/`auto`/`repo`)는 라이브 HTTP 200 또는 저장소 존재를 확인한 사실만 쓴다.
5. **프라이버시.** 비공개 GitHub 저장소 링크는 코드 URL만 노출한다(방문 시 choinkue 계정 로그인 필요). 드라이브 파일은 저장소 소유자 계정 소유로, 소유자 계정에서 열리는 링크다.

## 파일 구성

| 파일 | 역할 |
|---|---|
| `factory_data.json` | ★ 유일한 데이터 소스 — `meta` · `statuses` · `categories` · **`teams`** · **`signals`** · **`metrics`** · **`changelog`** · `projects[]` |
| `SCHEMA.md` | 세 피클(소라게·집게·멍게성게) 공용 데이터 규격 · 자동 합류 절차 |
| `scripts/validate_factory.py` | `factory_data.json` 검증기 (표준 라이브러리, ERROR/WARN) |
| `index.html` | **v3 진입 화면** — 6대 탭 통합 대시보드(블로그·릴스·인스타·생체마스터·품질분임조·공모전·설문·도구·가족·현장) · KPI · 검색/필터 · PWA 메타 · SW 등록 (단일 완결) |
| `portal.html` | v2 5D 포털 보존판 — 히어로(5D 포털 링) · 인라인 마스코트 SVG · **신호등/QR 모달/토스트** · 36개 프로젝트 |
| `assets/styles.css` | (portal.html) 다크 글래스모피즘 · CSS 3D 포털 링 · 마스코트 애니메이션 · 신호등/팀 배지/카드 v2 · 반응형(390px) · `prefers-reduced-motion` |
| `assets/app.js` | (portal.html) 데이터 렌더러 · 검색/탭/**팀**/**고정** 필터 · 카드 펼침 · **복사 토스트·QR 모달** · 3D 틸트/시머 · Canvas 3D 스타필드 · PWA |
| `assets/qr.js` | 오프라인 QR 생성기 (순수 JS · SVG · Byte 모드 · ECC M · 버전 1~10 · 외부 API 0) |
| `manifest.webmanifest` | PWA 매니페스트(`name: 조조 컨텐츠 공장`, `short_name: 조조공장`, `display: standalone`) |
| `sw.js` | Service Worker — `jojo-factory-v3-20270101` 셸 캐시(네비게이션·`factory_data.json` 네트워크 우선 → 첫 열기부터 새 화면) |
| `icons/icon.svg` · `icon-180.png` · `icon-192.png` · `icon-512.png` · `icon-maskable-512.png` | 공장 안전모 마스코트 아이콘 |
| `_shots/` | 로컬 검증 스크립트·스크린샷 (배포 제외) |

## 새 프로젝트 추가 방법 (항목 1개) — v2 포털(`portal.html`)

> v3 대시보드 카드([라이브 링크]/[비공개·준비 중])를 고칠 때는 작업 폴더의 `cards.json` → `build.py`로 `index.html`을 다시 만든다. `factory_data.json`과는 별개다.

`factory_data.json`의 `projects` 배열 끝에 아래 형식으로 추가하고 `meta.updatedAt`·`metrics.assets`를 갱신한 뒤 `python3 scripts/validate_factory.py`를 통과시킨다. 전체 규격은 `SCHEMA.md`.

```json
{
  "id": "kebab-case-id",
  "category": "blog | widget | bot | app",
  "status": "live | auto | repo",
  "team": "sorage | jipge | meongge",
  "emoji": "🔧",
  "name": "표시 이름",
  "summary": "어떻게 운영·자동화되는지 1~2줄 (카드 앞면 노출, 140자 이내 권장)",
  "tags": ["태그1", "태그2"],
  "updated": "2026-12-21",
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

- **`team`**: `sorage`(🦀 소라게, 생략 시 기본값) · `jipge`(🦞 집게) · `meongge`(🫧 멍게성게). 팀 배지·팀 필터에 자동 반영된다.
- `links[].kind`: `live`(민트) · `dashboard`(골드) · `drive`(골드) · `github`(고스트)
  - **첫 번째 링크가 카드 대표 버튼**이 된다. 대표 링크가 `github`가 아니고 `github` 링크가 또 있으면 카드 앞면에 2개까지 노출된다. 모든 링크는 펼침 상세의 "연결 링크"에 전부 노출된다.
- `categories`에 새 분류가 필요하면 `{ "id", "label", "icon" }`을 추가한다. 탭 개수는 자동 계산된다.
- `teams`에 새 팀을 추가하면 팀 필터·배지가 자동으로 생긴다.
- KPI(총 자산·라이브·자동화·업데이트 시각)는 `projects`와 `meta.updatedAt`에서 자동 계산된다.
- `signals.items`(🟢 `green` / 🟡 `yellow` / 🔴 `red`)가 히어로 아래 **실시간 신호등 배너**가 되고, `changelog`가 최근 반영 타임라인으로 노출된다.
- `metrics`에는 내과·투탐 최신 실측(AdSenseReady·GSC·색인·오늘 발행·애드센스)과 `assets` 합계를 기록한다(검증기가 `projects`와 대조).
- **검증**: `python3 scripts/validate_factory.py` → `PASS ✔` (exit 0). (선택) `.github/workflows/validate.yml` 초안은 `_shots/github-workflow-validate.yml`에 있음 — GitHub App 토큰에 `workflows` 권한이 없어 푸시로는 추가할 수 없고, 브라우저로 저장소에 올리면 푸시·PR마다 자동 검증된다.

## 배포

- 공개 저장소 `choinkue/jojo-content-factory`, GitHub Pages `main /` (Deploy from a branch). push 후 약 30~70초 내 반영.
- push 후 `https://choinkue.github.io/jojo-content-factory/factory_data.json`과 로컬 파일의 sha256이 같은지 확인한다. 정적 자산(`index.html`·`assets/*`·`sw.js`)도 함께 확인한다.
- Service Worker는 `CACHE = "jojo-factory-v2"`. 앱 셸 파일을 바꾸면 캐시 이름을 올리고 `sw.js`의 `SHELL` 목록도 맞춘다.
- `gh repo create`·`gh api .../pages`는 403이면 브라우저(로그인된 choinkue 세션)에서 저장소 생성·Pages 활성화를 한다(이전 위젯·지휘소 배포와 동일).
- 수정 후에는 `_shots/verify.py`(로컬)·`_shots/verify_live.py`(라이브)로 데스크톱(1440) · 모바일(390×844) 콘솔 에러 0 · 오버플로 0 · 카드 수·신호등·복사 토스트·QR 모달·필터/검색을 확인한다.

## 디자인·성능 원칙

- **5D 포털 감성**: Canvas 3D 스타필드 + 회전 홀로그램 링 + 포털 코어 맥동 + 카드 상단 에너지 흐름 + 3D 틸트/시머.
- **모바일 우선**: 390×844에서 히어로 아래 신호등 배너를 컴팩트(가로 스크롤 1줄, 상세문 숨김)로 두고 KPI 4개 + 검색 + 탭·팀 필터 + 카드가 첫 화면에 함께 보이게 한다. 터치 버튼은 40px 높이, 입력 폰트 16px(iOS 자동 확대 방지), 가로 오버플로 0.
- **공유**: 카드마다 `⧉ 복사`(토스트) · `▦ QR`(오프라인 SVG 모달) · `📌 고정`(localStorage, 서버 전송 없음). 상단·신호등 헤더에서 포털 QR을 연다.
- 모션은 `transform`/`opacity` 위주로만. `prefers-reduced-motion: reduce`에서는 모든 애니메이션 정지 + 정적 캔버스 1프레임.
- 마스코트는 **오리지널 캐릭터**(흰색 2등신 + 네이비 공장 안전모 + 골드 번개 + 민트 스카프 + 렌치). 타사 캐릭터를 복제하지 않는다.
- 텍스트 대비 유지: 카드 본문은 `--muted`(#93a4c9) 이상, 배경은 딥 네이비 계열.
