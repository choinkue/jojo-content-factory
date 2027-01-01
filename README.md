# 🏭 조조 컨텐츠 공장 — Jojo Content Factory (v3 통합 대시보드)

운영자의 **블로그·릴스·생체마스터·품질분임조·공모전·가족 6대 탭을 한 화면에서 여는 통합 대시보드**입니다.

- **Live (GitHub Pages)**: https://choinkue.github.io/jojo-content-factory/ — 루트 `index.html` = **v3 6대 탭 대시보드** (2027-01-01~)
- **v2 포털 (36개 프로젝트 전체 목록)**: https://choinkue.github.io/jojo-content-factory/portal.html — `factory_data.json` 하나만 수정하면 자동 반영
- **기술**: HTML + Vanilla JS — v3 `index.html`은 CSS·JS·데이터를 모두 인라인으로 담은 단일 파일, **외부 CDN·라이브러리 0**
- **PWA**: iPhone 홈 화면에 「조조공장」 아이콘으로 설치(standalone · 오프라인 셸 · 캐시 `jojo-factory-v3-20270101`). `manifest.webmanifest`의 `start_url`은 `./` 그대로 — 설치해 둔 아이콘이 새 v3 화면을 연다

## v3 통합 대시보드 (루트 `index.html`)

| 영역 | 내용 |
|---|---|
| 상단 | 제목 · 업데이트 기준일 · `전체 36개 프로젝트 포털 (v2)` · `GitHub 저장소` 링크 |
| KPI | 항목 탭 6 · 수록 카드 29 · 라이브 링크 41 · GitHub 저장소 9 · 비공개·준비 중 카드 9 · 끊긴 링크 0 |
| 6대 탭 | `01 블로그` · `02 릴스·인스타` · `03 생체마스터` · `04 품질분임조` · `05 공모전·설문·도구` · `06 가족·현장` (클릭 또는 ←/→/Home/End, `#contest` 해시 딥링크) |
| 배지 | `[라이브 링크]` 지금 열리는 공개 URL(HTTP 200 실측) · `[비공개·준비 중]` 공개 링크 없음(설명만) |
| 검색·필터 | 현재 탭 안에서 제목·설명·링크 검색 + 확인 방법 필터 + 조건 초기화 |
| 디자인 | 0px 직각 · 고대비(≥4.5:1) · 최소 글자 12px · 터치 영역 44px 이상 · 390px 모바일 우선 |

> 카드 데이터의 원본은 작업 폴더의 `cards.json` + `template.html` → `build.py`로 `index.html`에 인라인된다. 공개 페이지에는 내부 경로·비공개 저장소 링크를 넣지 않는다.

## v2 포털 화면 구성 (`portal.html`)

| 영역 | 내용 |
|---|---|
| 히어로 | 5D 포털 링 + 오리지널 마스코트(안전모·번개·렌치) + 타이틀 |
| **실시간 신호등** | 히어로 바로 아래 — 내과·투탐·자동화 스케줄·애드센스·검색 색인의 🟢 정상 / 🟡 대기 / 🔴 점검 필요 + 최신 갱신 시각 · `↻ 새로고침` · `▦ 포털 QR` · 최근 반영 타임라인 |
| KPI | 총 가동 자산 · 🟢 라이브 웹앱 · ⚙️ 자동화 파이프라인 · 마지막 업데이트 |
| 검색·탭·팀 | 이름·요약·태그·파이프라인 전문 검색(데스크톱 `/` 단축키) + 카테고리 5종 + **팀 필터(소라게·집게·멍게성게) · 📌 고정만** |
| 카드 | 상태 배지 · **팀 배지** · 📌 고정 · 1~2줄 요약 · 대표 링크 · **⧉ 복사(토스트) · ▦ QR 모달(오프라인 SVG)** · 펼침 파이프라인(트리거→처리→결과)·실행법·연결 링크 |

## 등재 자산 (36개 · 2026-12-28 기준)

- **블로그·지휘소 (14)**: 티스토리 수익화 지휘소(3D) · 내과 건강노트 · 투자탐험가 · studio-kit · 조조라이프 (네이버 블로그) · 인스타그램 @a.jo_c · **ajo-hub — @a.jo_c 가민 AI·생체마스터 통합 허브 (v2 공개 중 · 12-28 등재)** · 인스타그램 @jojo.__.life · **인스타그램 @spo.master (생체 2급)** · 행정머니 (네이버 블로그) · 행정머니 (유튜브) · 행정머니 (스레드) · 행정머니 (인포크링크) · 인스타그램 @8bit.kr
- **계산기·위젯 (8)**: calculator-hub · gold-tax-widget · tax-saver-widget · us-stock-tax-widget · health-checkup-widget · medical-cost-widget · hira-price-widget · **nhis-refund-widget (건강보험 본인부담상한제 환급 간이 조회, 12-22)** — 계산기 허브는 **7종·2027 요율(기초연금·전세대출 2종 추가)**, 임베드 위젯 6종은 4060 초심플 개편 완료(12-21)
- **자동화·봇 (6)**: 특가 쇼츠 파이프라인 · 최저가 비교 스나이퍼 레이더 · 온비드 반값 급매 레이더 · 코인 차익 레이더 · **공모전 자동 스튜디오 v3 (8단계·90점 4대 다중 검수·Cloudflare 원격)** · **⚡ 투탐 오전 실시간 이슈 레이더 (매일 09:30)**
- **운영·학습 앱 (8)**: 투자탐험가 1월 신규 원고 5편 · 설아의 공부 일과 노트 · 러닝 기록 페이지 · 4060 쇼츠 대본 허브 · 심판 수첩 · 생활스포츠지도사 2급 합격 가이드·릴스 퍼널 · 생체마스터 — 2027 생활스포츠지도사 2급 합격 로드맵 · 생체마스터 3D 운영 오피스

상태 집계: 🟢 라이브 26 · ⚙️ 자동화·PC 설치 7 · 📦 원고·도구 저장소 3.
팀 집계: 🦀 소라게 25 · 🦞 집게 6 · 🫧 멍게성게 5.

## iPhone 홈 화면 추가

1. Safari에서 https://choinkue.github.io/jojo-content-factory/ 열기
2. 하단 **공유** → **홈 화면에 추가** → 이름 「조조공장」 확인 → **추가**
3. 홈 화면 아이콘으로 열면 주소창 없는 전체 화면 앱처럼 동작

## 구조

```
jojo-content-factory/
├── index.html               # v3 6대 탭 통합 대시보드 (단일 완결 · 인라인 데이터 · PWA 메타)
├── portal.html              # v2 5D 포털 (36개 프로젝트 · 인라인 마스코트 SVG · 신호등/QR/토스트)
├── assets/                  # v2 포털(portal.html) 전용
│   ├── styles.css           # 다크 글래스 · 5D 포털 링 · 신호등/카드 v2 · 반응형(390px)
│   ├── app.js               # 데이터 렌더러 · 검색/탭/팀/고정 · 신호등 · 복사·QR · 틸트 · 스타필드 · PWA
│   └── qr.js                # 오프라인 QR 생성기 (순수 JS · SVG · 외부 API 0 · 버전 1~10)
├── factory_data.json        # ★ 유일한 데이터 소스 (meta · statuses · categories · teams · signals · metrics · changelog · projects)
├── SCHEMA.md                # 세 피클(소라게·집게·멍게성게) 자동 합류 규격
├── scripts/validate_factory.py  # factory_data.json 검증기 (표준 라이브러리)
├── manifest.webmanifest     # PWA (조조공장 · standalone · start_url ./ · #F2EEE4)
├── sw.js                    # Service Worker (jojo-factory-v3-20270101 셸 캐시 + 네트워크 우선)
├── icons/                   # icon.svg · 180/192/512/maskable-512 PNG
├── CLAUDE.md                # 새 프로젝트 추가·배포·디자인 지침
└── _shots/                  # 로컬 검증 스크립트·스크린샷 (배포 제외)
```

## 새 프로젝트 추가 (세 피클 공용)

`factory_data.json`의 `projects` 배열에 항목 1개만 추가하고 `meta.updatedAt`을 갱신한 뒤
`python3 scripts/validate_factory.py`가 통과하면 됩니다. 자세한 스키마·규칙은 **[SCHEMA.md](SCHEMA.md)** 참고.

```bash
python3 scripts/validate_factory.py        # PASS ✔ 확인
python3 -m http.server 8793               # 로컬 서버
python3 _shots/verify.py                  # Playwright: 데스크톱 1440 · 모바일 390×844 검증 + 스크린샷
python3 _shots/gen_icons.py               # icons/icon.svg → PNG 아이콘 재생성
```
