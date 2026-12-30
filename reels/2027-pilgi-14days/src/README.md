# 다시 만들기
1. Pretendard 1.3.9(npm `pretendard`)의 `dist/web/static/woff2`를 `src/fonts`로 복사 또는 링크
2. `python3 src/vo.py <vo_dir>`
3. `./src/build.sh <vo_dir> <work_dir>` → 영상·커버·요약표
4. `python3 src/contactsheet.py` (릴 폴더에서 실행)

필요: Node + Playwright(Chromium), ffmpeg, Python(numpy, soundfile, pillow, supertonic).
