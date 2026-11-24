#!/bin/bash
# 공방 공용 라이브러리(asset-kit/sandbox/library/sound)의 배경음을 게임 assets/bgm/ 으로 가져온다.
# 소리는 다시 압축하지 않고 그대로 옮기되(-c:a copy), 곡 정보에 박힌 표지 그림은 뺀다 —
# 표지가 든 OGG는 사파리에서 한 페이지의 두 번째 곡부터 0초에서 멈춘다(공방 확인 2026-11-24).
# 목록 한 줄 = 게임 파일 이름 | 라이브러리 묶음 | 원본 파일 이름
LIB=${1:-$HOME/Projects/game/asset-kit/sandbox/library/sound}
cd "$(dirname "$0")/.." || exit 1
mkdir -p assets/bgm
while IFS='|' read -r out pack src; do
  [ -z "$out" ] && continue
  ffmpeg -v error -y -i "$LIB/$pack/files/$src" -map 0:a -c:a copy "assets/bgm/$out.ogg" </dev/null && echo "$out.ogg  ← $pack / $src  ($(($(stat -f %z "assets/bgm/$out.ogg")/1024))KB)"
done <<'LIST'
jesters-distraction|abstraction-loops-2026-q1|Dani Maccari Asset Pack - Jester's Distraction.ogg
three-red-hearts|abstraction-loops-chiptune|Three Red Hearts Three Red Hearts.ogg
penguin-town|abstraction-loops-chiptune|Three Red Hearts Penguin Town.ogg
rabbit-town|abstraction-loops-chiptune|Three Red Hearts Rabbit Town.ogg
candy|abstraction-loops-chiptune|Three Red Hearts Candy.ogg
puzzle-pieces|abstraction-loops-chiptune|Three Red Hearts Puzzle Pieces.ogg
sanctuary|abstraction-loops-chiptune|Three Red Hearts Sanctuary.ogg
go|abstraction-loops-chiptune|Three Red Hearts Go (No Vocal).ogg
out-of-time|abstraction-loops-chiptune|Three Red Hearts Out of Time.ogg
LIST
