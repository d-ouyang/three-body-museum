#!/usr/bin/env bash
# 三体博物馆部署脚本：把静态站点同步到 3body.nianan.site 所在服务器
set -euo pipefail

TARGET="${DEPLOY_TARGET:-ubuntu@42.192.111.82}"
REMOTE_DIR="${DEPLOY_DIR:-/var/www/3body}"
SITE_URL="${DEPLOY_URL:-https://3body.nianan.site}"
ROOT="$(cd "$(dirname "$0")" && pwd)"
ASSETS=(index.html exhibits shared story warships favicon.ico favicon.svg apple-touch-icon.png og-cover.png robots.txt sitemap.xml)
DRY_RUN=0
DO_DELETE=0

usage() {
  cat <<'EOF'
用法: ./deploy.sh [选项]   或   npm run deploy -- [选项]

选项:
  --dry-run   只列出差异，不修改线上文件
  --delete    删除远端多出的文件（完整镜像，默认关闭）
  -h, --help  显示帮助

环境变量（可覆盖默认目标）:
  DEPLOY_TARGET  SSH 目标，默认 ubuntu@42.192.111.82
  DEPLOY_DIR     远端目录，默认 /var/www/3body
  DEPLOY_URL     校验地址，默认 https://3body.nianan.site
EOF
}

for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    --delete)  DO_DELETE=1 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "未知参数: $arg" >&2; usage >&2; exit 1 ;;
  esac
done

cd "$ROOT"
for asset in "${ASSETS[@]}"; do
  if [ ! -e "$asset" ]; then
    echo "错误：本地缺少 $asset" >&2
    exit 1
  fi
done

echo "==> 本地目录: $ROOT"
echo "==> 部署目标: $TARGET:$REMOTE_DIR"
[ "$DO_DELETE" -eq 1 ] && echo "==> 已启用 --delete：远端多余文件会被删除"

if [ "$DRY_RUN" -eq 0 ]; then
  ssh -o BatchMode=yes -o ConnectTimeout=8 "$TARGET" "test -d '$REMOTE_DIR'" || {
    echo "错误：SSH 连接失败或远端目录 $REMOTE_DIR 不存在" >&2
    exit 1
  }
fi

RSYNC_OPTS=(-az --exclude='.DS_Store' --exclude='*.swp')
[ "$DO_DELETE" -eq 1 ] && RSYNC_OPTS+=(--delete)
[ "$DRY_RUN" -eq 1 ] && RSYNC_OPTS+=(-n --stats)

echo "==> 同步文件..."
rsync "${RSYNC_OPTS[@]}" "${ASSETS[@]}" "$TARGET:$REMOTE_DIR/"

if [ "$DRY_RUN" -eq 1 ]; then
  echo "==> 干跑结束，未改动线上文件"
  exit 0
fi

LOCAL_SIZE="$(wc -c < index.html | tr -d ' ')"
REMOTE_SIZE="$(ssh -o BatchMode=yes "$TARGET" "wc -c < '$REMOTE_DIR/index.html' | tr -d ' '")"
if [ "$LOCAL_SIZE" != "$REMOTE_SIZE" ]; then
  echo "错误：首页字节数校验失败（本地 ${LOCAL_SIZE}，远端 ${REMOTE_SIZE}）" >&2
  exit 1
fi

HTTP_CODE="$(curl -s -o /dev/null -w '%{http_code}' -m 15 "$SITE_URL/")"
echo "==> 线上校验: ${SITE_URL}/ -> HTTP ${HTTP_CODE}（首页 ${REMOTE_SIZE} 字节）"
if [ "$HTTP_CODE" != "200" ]; then
  echo "错误：线上首页返回 HTTP ${HTTP_CODE}，请检查 Caddy 状态" >&2
  exit 1
fi

echo "==> 部署完成"
