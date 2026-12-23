# CHANGELOG

## v2.2.0 — 2026-12-24

### 추가
- **생활 도구 허브**: 카드 목록 아래에 도구 7종을 큰 글씨 카드로 표시. 상단에 큰 바로가기 버튼.
- `data/tools_catalog.json`: 도구 id·이름·설명·URL·상태(`live`/`pending`).
- `scripts/check_tools.py`: 카탈로그 형식·HTTP 상태 검사(`--write`로 상태 자동 반영).
- `scripts/smoke_test.js`: 데스크톱·모바일 화면 회귀 점검.

### 변경
- Service Worker 캐시 `jojo-factory-v2` → `jojo-factory-v2.2`, 도구 카탈로그는 네트워크 우선.

### 2026-12-24 확인 결과
- 사용 가능(HTTP 200): `retire-sim-2027`
- 준비 중(HTTP 404): `silson-claim-widget`, `bp-glucose-guide-widget`, `pension-irp-tax-widget`, `unemployment-leave-widget`, `care-eval-docs`, `tbm-safety-log`
