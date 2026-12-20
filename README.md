# 🏭 조조 컨텐츠 공장 — Jojo Content Factory (5D Portal)

조인규 님의 **모든 블로그·계산기 위젯·자동화 봇·설치파일·운영 앱을 한 곳에서 원클릭으로 여는 통합 관제 포털**입니다.

- **Live (GitHub Pages)**: https://choinkue.github.io/jojo-content-factory/
- **데이터**: `factory_data.json` 하나만 수정하면 포털에 자동 반영
- **기술**: HTML + CSS(다크 글래스모피즘·CSS 3D 포털 링) + Vanilla JS(Canvas 3D 스타필드·틸트) — **외부 CDN·라이브러리 0**
- **PWA**: iPhone 홈 화면에 「조조공장」 아이콘으로 설치(standalone · 오프라인 셸)

## 화면 구성

| 영역 | 내용 |
|---|---|
| 히어로 | 5D 포털 링 + 오리지널 마스코트(안전모·번개·렌치) + 타이틀 |
| KPI | 총 가동 자산 · 🟢 라이브 웹앱 · ⚙️ 자동화 파이프라인 · 마지막 업데이트 |
| 검색·탭 | 이름·요약·태그·파이프라인 전문 검색(데스크톱 `/` 단축키) + 카테고리 5종 |
| 카드 | 상태 배지(🟢 라이브 가동 / ⚙️ 자동화·PC 설치 / 📦 원고·도구 저장소) · 1~2줄 요약 · 원클릭 진입 버튼 · 클릭 시 펼쳐지는 파이프라인(트리거→처리→결과)과 실행·관리 방법 |

## 등재 자산 (31개)

- **블로그·지휘소 (12)**: 티스토리 수익화 지휘소(3D) · 내과 건강노트 · 투자탐험가 · studio-kit · 조조라이프 (네이버 블로그) · 인스타그램 @a.jo_c · 인스타그램 @jojo.__.life · 행정머니 (네이버 블로그) · 행정머니 (유튜브) · 행정머니 (스레드) · 행정머니 (인포크링크) · 인스타그램 @8bit.kr
- **계산기·위젯 (7)**: calculator-hub · gold-tax-widget · tax-saver-widget · us-stock-tax-widget · health-checkup-widget · medical-cost-widget · hira-price-widget
- **자동화·봇 (5)**: 특가 쇼츠 파이프라인 · 최저가 비교 스나이퍼 레이더 · 온비드 반값 급매 레이더 · 코인 차익 레이더 · 공모전 자동 스튜디오 v2
- **운영·학습 앱 (7)**: 투자탐험가 1월 신규 원고 5편 · 설아의 공부 일과 노트 · 러닝 기록 페이지 · 4060 쇼츠 대본 허브 · 심판 수첩 · 생활스포츠지도사 2급 합격 가이드·릴스 퍼널 · 생체마스터 — 2027 생활스포츠지도사 2급 합격 로드맵

## iPhone 홈 화면 추가

1. Safari에서 https://choinkue.github.io/jojo-content-factory/ 열기
2. 하단 **공유** → **홈 화면에 추가** → 이름 「조조공장」 확인 → **추가**
3. 홈 화면 아이콘으로 열면 주소창 없는 전체 화면 앱처럼 동작

## 구조

```
jojo-content-factory/
├── index.html               # 진입 마크업 · 인라인 마스코트 SVG · PWA 메타
├── assets/
│   ├── styles.css           # 다크 글래스 · 5D 포털 링 · 반응형(390px)
│   └── app.js               # 데이터 렌더러 · 검색/탭 · 펼침 · 틸트 · 스타필드 · PWA
├── factory_data.json        # ★ 유일한 데이터 소스
├── manifest.webmanifest     # PWA (조조공장 · standalone · #0a1024)
├── sw.js                    # Service Worker (셸 캐시 + 데이터 네트워크 우선)
├── icons/                   # icon.svg · 180/192/512/maskable-512 PNG
├── CLAUDE.md                # 새 프로젝트 추가·배포·디자인 지침
└── _shots/                  # 로컬 검증 스크립트·스크린샷 (배포 제외)
```

## 새 프로젝트 추가

`factory_data.json`의 `projects` 배열에 항목 1개만 추가하고 `meta.updatedAt`을 갱신한 뒤 push하면 됩니다. 자세한 스키마는 `CLAUDE.md` 참고.

## 개발·검증

```bash
python3 -m http.server 8793         # 로컬 서버
python3 _shots/verify.py            # Playwright: 데스크톱 1440 · 모바일 390×844 검증 + 스크린샷
python3 _shots/gen_icons.py         # icons/icon.svg → PNG 아이콘 재생성
```
