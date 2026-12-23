#!/usr/bin/env bash
# 학교 서버 자동 배포 (프론트만): main 의 새 커밋이 CI 를 통과했으면 web 컨테이너를 바꾼다.
# 공개 저장소라 self-hosted runner 대신 서버가 직접 확인한다 (PR 코드가 서버에서 돌 길이 없다).
#
# 설치 · 갱신 (서버에서, 머지해도 이 파일은 저절로 바뀌지 않는다):
#   cd ~/obot/Obot-client/deploy
#   install -m 755 auto-deploy-web.sh ~/obot/
#   sudo cp obot-web-deploy.service obot-web-deploy.timer /etc/systemd/system/
#   sudo systemctl daemon-reload && sudo systemctl enable --now obot-web-deploy.timer
# 기록: sudo journalctl -u obot-web-deploy   끄기: sudo systemctl disable --now obot-web-deploy.timer
# 실패한 커밋은 다시 시도하지 않는다. 직접 다시 하려면: ~/obot/auto-deploy-web.sh --force
set -euo pipefail

ROOT="${OBOT_ROOT:-$HOME/obot}"
WEB="$ROOT/Obot-client"
REPO=team-Aing/Obot-client
MIN_FREE_MB="${MIN_FREE_MB:-700}" # 같은 서버의 gemma 가 메모리 부족으로 죽지 않게

ci_passed() {
  curl -fsS -m 20 "https://api.github.com/repos/$REPO/commits/$1/check-runs?check_name=check" | python3 -c '
import json, sys
runs = [r for r in json.load(sys.stdin)["check_runs"] if r["app"]["slug"] == "github-actions"]
sys.exit(not (runs and all(r["conclusion"] == "success" for r in runs)))'
}

build() {
  docker compose build web &
  local pid=$! free
  while kill -0 "$pid" 2>/dev/null; do
    free=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)
    if [ "$free" -lt "$MIN_FREE_MB" ]; then
      echo "메모리 부족(${free}MB): 빌드 취소"
      kill "$pid" 2>/dev/null || true
      wait "$pid" || true
      return 1
    fi
    sleep 1
  done
  wait "$pid"
}

healthy() {
  local port
  port=$(docker compose config --format json |
    python3 -c 'import json,sys; print(json.load(sys.stdin)["services"]["proxy"]["environment"]["OBOT_HTTP_PORT"])') || return 1
  for _ in $(seq 1 20); do
    sleep 2
    curl -fsS -m 10 -o /dev/null "http://127.0.0.1:$port/login" && return 0
  done
  return 1
}

main() {
  exec 9>"$ROOT/.auto-deploy-web.lock"
  flock -n 9 || { echo "이미 배포 중"; exit 0; }

  [ "$(git -C "$WEB" rev-parse --abbrev-ref HEAD)" = main ] || { echo "Obot-client 가 main 이 아니다"; exit 1; }
  git -C "$WEB" fetch -q origin main
  local sha
  sha=$(git -C "$WEB" rev-parse origin/main)
  [ "$(git -C "$WEB" rev-parse HEAD)" != "$sha" ] || [ "${1:-}" = --force ] || exit 0
  ci_passed "$sha" || { echo "${sha:0:7}: CI 가 아직 통과하지 않았다 (진행 중이거나 실패)"; exit 0; }
  if pgrep -f "docker compose build" >/dev/null; then echo "다른 빌드가 끝나기를 기다린다"; exit 0; fi

  echo "${sha:0:7}: 배포 시작"
  cd "$ROOT/Obot-Server"
  local old
  old=$(docker image inspect -f '{{.Id}}' obot-client:rollback-auto 2>/dev/null || true)
  docker tag obot-client:latest obot-client:rollback-auto
  git -C "$WEB" merge -q --ff-only "$sha"
  build || { echo "${sha:0:7}: 빌드 실패, 지금 버전을 그대로 둔다"; exit 1; }

  if ! { docker compose up -d --no-deps web && healthy; }; then
    echo "${sha:0:7}: 응답이 없어 직전 버전으로 되돌린다"
    docker compose logs --tail 50 web || true
    docker tag obot-client:rollback-auto obot-client:latest
    docker compose up -d --no-deps web
    exit 1
  fi

  # 직전 이미지 하나만 남긴다. 다른 이름이 붙은 이미지는 사람이 남긴 것이라 지우지 않는다
  if [ -n "$old" ] && [ "$(docker image inspect -f '{{len .RepoTags}}' "$old" 2>/dev/null)" = 0 ]; then
    docker image rm "$old" >/dev/null || true
  fi
  echo "${sha:0:7}: 배포 완료"
}

main "$@"
