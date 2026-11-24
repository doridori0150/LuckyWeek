#!/bin/bash
# 공방 공용 라이브러리(asset-kit/sandbox/library/sound)의 효과음을 게임 assets/sfx/ 로 가져온다.
# 어느 브라우저에서나 나게 16비트 44.1kHz WAV로 바꿔 넣는다(원본은 라이브러리에 그대로).
# 목록 한 줄 = 게임 파일 이름 | 라이브러리 묶음 | 묶음 files/ 아래 원본 경로
#   예: click|kenney-interface-sounds|Audio/click_001.ogg
# 소리는 사용자가 공방 사운드 탭에서 듣고 고른다. 고른 것을 아래 목록에 적고, js/data.js 의 SFX_FILES 에 자리 이름으로 잇는다.
LIB=${1:-$HOME/Projects/game/asset-kit/sandbox/library/sound}
cd "$(dirname "$0")/.." || exit 1
mkdir -p assets/sfx
while IFS='|' read -r out pack src; do
  [ -z "$out" ] && continue
  ffmpeg -v error -y -i "$LIB/$pack/files/$src" -vn -c:a pcm_s16le -ar 44100 "assets/sfx/$out.wav" </dev/null && echo "$out.wav  ← $pack / $src  ($(($(stat -f %z "assets/sfx/$out.wav")/1024))KB)"
done <<'LIST'
LIST
