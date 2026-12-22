# SCHEMA.md — 조조 컨텐츠 공장 데이터 규격 (v2 · 2026-12-21)

> **세 피클(소라게 · 집게 · 멍게성게) 공용 계약서.**
> 누가 기여하든 `factory_data.json`의 `projects` 배열에 카드 객체 1개만 추가하면
> 포털 UI가 카테고리 탭·팀 필터·카드·검색을 **자동 분류·렌더링**합니다. 코드 수정은 필요 없습니다.
> 추가 후 `python3 scripts/validate_factory.py`가 `PASS ✔`를 내면 끝입니다.

## 1. 최상위 구조

| 키 | 필수 | 역할 |
|---|---|---|
| `meta` | ✔ | 제목·버전·`updatedAt`·`dataAsOf`·저장소/Pages/드라이브 URL |
| `statuses` | ✔ | 카드 상태 3종 (`live` 🟢 라이브 가동 · `auto` ⚙️ 자동화·PC 설치 · `repo` 📦 원고·도구 저장소) |
| `categories` | ✔ | 탭 분류 (`all` 포함, `{ id, label, icon }`) |
| `teams` | ✔ | 기여 피클 (`{ id, label, emoji, desc }`) — **첫 번째 항목이 `team` 생략 시 기본값** |
| `signals` | ✔ | 히어로 아래 **실시간 신호등 배너** 데이터 |
| `metrics` | 권장 | 12-21 기준 내과·투탐 최신 실측 지표 & 자산 집계 |
| `changelog` | 권장 | 최근 반영 내역 타임라인 (`{ date, text, id? }`) |
| `projects` | ✔ | 자산 카드 배열 (2026-12-22 기준 34개) |

### teams (현재)

| id | label | emoji | 담당 |
|---|---|---|---|
| `sorage` | 소라게 | 🦀 | 티스토리 2블로그 · 계산기·위젯 · 자동화 봇 운영 (**기본값**) |
| `jipge` | 집게 | 🦞 | 조인규 본계정 — 승인 · 조조라이프 · 인스타그램 채널 |
| `meongge` | 멍게성게 | 🫧 | 행정머니 · @8bit.kr 공개 채널 |

### signals (실시간 신호등 배너)

```json
{
  "updatedAt": "2026-12-21T21:00:00+09:00",
  "note": "실측 출처 한 줄",
  "items": [
    {
      "id": "health-liver",
      "label": "내과 건강노트",
      "emoji": "🩺",
      "state": "green",
      "stateLabel": "정상",
      "value": "AdSenseReady 90.4",
      "detail": "오늘 38호 #63 발행 · GSC 7일 1클릭/35노출 · 색인 51/17",
      "href": "https://health-liver.tistory.com"
    }
  ]
}
```

- `state`: `green`(🟢 정상) · `yellow`(🟡 대기) · `red`(🔴 점검 필요)
- `href`: `https://…` 또는 `#grid`(같은 페이지로 이동). `#grid`와 함께 `jump: "<카테고리 id>"`를 주면 해당 탭으로 이동합니다.
- `value`는 한눈에 보이는 큰 숫자/요약, `detail`은 데스크톱에서만 노출되는 상세 근거입니다.
- 시각은 **실측이 바뀔 때만** 올립니다(추정으로 갱신 금지).

### metrics (최신 지표 · 12-21 기준)

`metrics.blogs`에 `health-liver` / `invest-join`의 `adsenseReady`, GSC 7일·28일, 색인, 오늘 발행, 애드센스 상태를 기록합니다.
`metrics.assets`의 `total`/`live`/`auto`/`repo`는 검증기가 `projects`와 대조합니다.

## 2. `projects[]` 카드 스키마

```json
{
  "id": "kebab-case-id",
  "category": "blog | widget | bot | app  (categories[].id 중 하나)",
  "status": "live | auto | repo  (statuses 의 키)",
  "team": "sorage | jipge | meongge  (생략 시 teams[0] = sorage)",
  "emoji": "🔧",
  "name": "표시 이름",
  "summary": "카드 앞면 1~2줄 요약 (140자 이내 권장, 최대 220자)",
  "tags": ["태그1", "태그2"],
  "updated": "2026-12-21",
  "pipeline": [
    { "label": "트리거", "title": "무엇이 시작하는가", "desc": "구체 설명" },
    { "label": "처리", "title": "무엇을 하는가", "desc": "구체 설명" },
    { "label": "결과", "title": "무엇이 나오는가", "desc": "산출물·후속 단계" }
  ],
  "howTo": ["실행·관리 방법 1", "실행·관리 방법 2"],
  "links": [
    { "label": "라이브 열기", "kind": "live", "url": "https://..." }
  ]
}
```

| 필드 | 필수 | 규칙 |
|---|---|---|
| `id` | ✔ | 소문자·숫자·하이픈(kebab-case), 전체에서 유일 |
| `category` | ✔ | `categories[].id` 중 하나 (`all` 제외) |
| `status` | ✔ | `statuses`의 키 (`live`·`auto`·`repo`) |
| `team` | 생략 가능 | `teams[].id` 중 하나. 생략하면 `sorage`. 카드에 팀 배지가 붙고 팀 필터에 자동 포함됩니다 |
| `emoji` / `name` / `summary` | ✔ | 비어 있지 않은 문자열 |
| `tags` | ✔ | 문자열 배열 (1개 이상) |
| `updated` | ✔ | `YYYY-MM-DD` (마지막 실측·갱신일) |
| `pipeline` | ✔ | 1~4단계. 각 단계에 `label`·`title`·`desc` |
| `howTo` | ✔ | 문자열 배열 (1개 이상) |
| `links` | ✔ | 1개 이상. `kind` ∈ `live`(민트) · `dashboard`(골드) · `drive`(골드) · `github`(고스트), `url`은 `http(s)://…` |

- **첫 번째 링크가 대표 버튼**입니다. 대표 링크가 `github`가 아니고 `github` 링크가 있으면 카드 앞면에 2개까지 노출됩니다.
- 모든 링크는 카드 펼침의 "연결 링크"와 **복사·QR** 버튼에도 그대로 쓰입니다.
- 비공개 GitHub 저장소는 코드 URL만 노출합니다(방문 시 `choinkue` 로그인 필요). 드라이브 파일은 `choinkue@gmail.com` 소유 링크입니다.
- **거짓·추측 URL 금지**: 실제 HTTP 200 또는 저장소 존재를 확인한 URL만 넣습니다.
- **실측만 표기**: `status`는 라이브 HTTP 200 또는 저장소 존재를 확인한 사실만 씁니다.

## 3. 세 피클 자동 합류 절차

1. `factory_data.json`의 `projects` 배열에 카드 객체 1개를 추가합니다.
   - 새 분류가 필요하면 `categories`, 새 팀이 필요하면 `teams`에 항목을 추가합니다(UI 탭·필터 자동 생성).
2. `meta.updatedAt`을 현재 시각(초 단위 ISO, `+09:00`)으로, `metrics.assets`의 `total`·`live`·`auto`·`repo`를 함께 맞춥니다.
   - 최근 반영 내역이면 `changelog` 맨 앞에 `{ "date", "text", "id" }`를 추가합니다.
3. 검증합니다.
   ```bash
   python3 scripts/validate_factory.py
   ```
4. `main`에 커밋·푸시하면 GitHub Pages가 자동 배포합니다(`factory_data.json`만 바꾸면 `index.html`·`app.js`·`styles.css`는 건드리지 않습니다).
   - (선택) `.github/workflows/validate.yml` 초안(`_shots/github-workflow-validate.yml`)을 저장소에 올리면 푸시·PR마다 같은 검증이 자동 실행됩니다. 현재 GitHub App 토큰에는 `workflows` 권한이 없어 수동으로 추가해야 합니다.
5. 라이브 `https://choinkue.github.io/jojo-content-factory/factory_data.json`이 로컬과 같은지(sha256) 확인합니다.

### 검증기가 잡는 것 (ERROR)

- 필수 키 누락, JSON 형식 오류
- `id` 중복·kebab-case 위반, 없는 `category`/`status`/`team`
- `pipeline`·`howTo`·`links` 구조 오류, `http(s)`가 아닌 URL, 허용되지 않은 `kind`
- `signals.items`의 `state` 값 오류, `href` 형식 오류, `jump`가 없는 카테고리
- `metrics.assets` 합계와 `projects` 실제 수 불일치, `changelog` 날짜 형식

### 경고(WARN, 실패 아님)

- `team` 생략(기본 `sorage`로 자동 분류)
- `summary` 220자 초과, `changelog.id`가 존재하지 않는 카드 id

## 4. UI 자동 동작 (코드 수정 불필요)

- 카테고리 탭·개수, 팀 필터·배지, KPI(총 자산·🟢 라이브·⚙️ 자동화·마지막 업데이트)가 데이터에서 자동 계산됩니다.
- 모르는 `category`/`team`/`status`가 들어와도 원문 라벨로 렌더링되며, 검증기가 오류를 알려 줍니다.
- 카드의 **⧉ 복사**·**▦ QR** 버튼은 첫 번째 링크(대표 링크)의 URL을 사용합니다. QR은 `assets/qr.js`가 브라우저 안에서 오프라인 SVG로 생성합니다(외부 API 0).
- **📌 고정**은 브라우저 `localStorage`(`jojo-factory-pins`)에 저장되며 서버로 보내지 않습니다.
