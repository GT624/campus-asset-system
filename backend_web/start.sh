#!/usr/bin/env bash
# Render 启动脚本：数据库不存在时先初始化，再用 gunicorn 拉起服务
set -e
if [ ! -f data/database.db ]; then
  echo "[start] 未发现数据库，执行初始化..."
  python init_db.py
fi
echo "[start] 启动 gunicorn，端口 $PORT"
exec gunicorn app:app --bind "0.0.0.0:${PORT}" --workers 1 --threads 4 --timeout 120 --access-logfile -
