#!/bin/bash
# usage: ./build.sh <vo_dir> <work_dir>   (src/fonts -> Pretendard woff2 디렉터리)
set -e
cd "$(dirname "$0")"; VO="$1"; W="$2"; mkdir -p "$W"
node render.js "$W/video.mp4"
python3 audio.py "$VO" "$W/mix.wav"
M=$(ffmpeg -hide_banner -i "$W/mix.wav" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
get(){ echo "$M" | python3 -c "import sys,json;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -y -v error -i "$W/mix.wav" -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true" -ar 48000 "$W/norm.wav"
ffmpeg -y -v error -i "$W/video.mp4" -i "$W/norm.wav" -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart ../reel_pilgi_14days.mp4
node stills.js
