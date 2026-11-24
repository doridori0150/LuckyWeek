#!/bin/bash
# 공방(asset-kit works/luckyweek/ui)에 납품된 그림을 게임 assets/ 로 복사한다.
#   icons-<묶음> → assets/icons/<묶음>/   sprites- → assets/sprites/   art- → assets/art/   run- → assets/run/   avatar-<인물> → assets/avatar/<인물>/   plate-<방> → assets/plate/<방>/   cut-<컷> → assets/cut/<컷>/   mascot-<이름> → assets/mascot/<이름>/
SRC=${1:-$HOME/Projects/game/asset-kit/works/luckyweek/ui}
cd "$(dirname "$0")/.." || exit 1
for kind in icons sprites art run avatar plate cut mascot; do
  for d in "$SRC"/$kind-*; do
    [ -d "$d" ] || continue
    b=$(basename "$d"); b=${b#$kind-}; mkdir -p "assets/$kind/$b"
    for f in "$d"/*.png; do [ -f "$f" ] || continue; n=$(basename "$f"); case "$n" in sheet*.png|preview*.png|review*.png|board*.png|confuse*.png|raw*.png|compare*.png) continue;; esac; cp "$f" "assets/$kind/$b/$n"; done
    echo "$kind/$b: $(ls assets/$kind/$b 2>/dev/null | wc -l | tr -d ' ')"
  done
done
# 새로 그린 아이콘(relic-fix)은 원래 묶음 자리에 덮어쓴다
if [ -d assets/icons/relic-fix ]; then for f in assets/icons/relic-fix/*.png; do [ -f "$f" ] || continue; n=$(basename "$f"); for b in relic-a relic-b relic-c relic-d relic-e relic-f cheat; do [ -f "assets/icons/$b/$n" ] && cp "$f" "assets/icons/$b/$n" && echo "fix: $b/$n"; done; done; fi
