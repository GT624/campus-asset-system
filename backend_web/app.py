# -*- coding: utf-8 -*-
"""
校园资产管理系统 —— Flask 后端
作为桥梁连接 SQLite 数据库与前端页面。
启动方式：
    python3 init_db.py   # 首次运行先初始化数据库（已初始化可跳过）
    python3 app.py      # 启动后端，浏览器访问 http://127.0.0.1:5000
"""
import os
import sqlite3
from functools import wraps
from datetime import datetime
from flask import Flask, g, render_template, request, redirect, session, jsonify
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "data", "database.db")
app = Flask(__name__)
app.secret_key = "campus-asset-secret-key-2026"  # 用于 session 加密
# 角色 -> 对应数据库表
ROLE_TABLE = {
    "student": "student",
    "teacher": "teacher",
    "admin": "admin",
}
# 可借用对象表白名单
BORROW_TABLES = ("classroom", "lab", "equipment")
# 可报修对象表白名单
REPAIR_TABLES = ("asset", "equipment")
# ------------------------- 数据库连接 -------------------------
def get_db():
    """每次请求获取一个 SQLite 连接，请求结束后关闭。"""
    if "db" not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
    return g.db
@app.teardown_appcontext
def close_db(exc):
    db = g.pop("db", None)
    if db is not None:
        db.close()
def rows_to_dicts(rows):
    return [dict(r) for r in rows]
# ------------------------- 登录鉴权 -------------------------
def login_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        if "role" not in session:
            return redirect("/")
        return f(*args, **kwargs)
    return wrapper
@app.route("/favicon.ico")
def favicon():
    return ("", 204)
@app.route("/")
def index():
    if "role" in session:
        return redirect("/" + session["role"])
    return render_template("login.html")
@app.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or request.form
    role = (data.get("role") or "").strip()
    account = (data.get("account") or "").strip()
    password = (data.get("password") or "").strip()
    if role not in ROLE_TABLE:
        return jsonify(ok=False, msg="身份选择无效")
    if not account or not password:
        return jsonify(ok=False, msg="请输入账号和密码")
    table = ROLE_TABLE[role]
    db = get_db()
    row = db.execute(
        f"SELECT * FROM {table} WHERE account = ? AND password = ?",
        (account, password),
    ).fetchone()
    if row is None:
        return jsonify(ok=False, msg="账号或密码错误")
    session["role"] = role
    session["account"] = row["account"]
    session["name"] = row["name"]
    return jsonify(ok=True, role=role, name=row["name"])
@app.route("/logout", methods=["POST", "GET"])
def logout():
    session.clear()
    return redirect("/")
# ------------------------- 面板页面 -------------------------
@app.route("/student")
@login_required
def student_panel():
    if session["role"] != "student":
        return redirect("/" + session["role"])
    return render_template("student.html", name=session["name"], role=session["role"])
@app.route("/teacher")
@login_required
def teacher_panel():
    if session["role"] != "teacher":
        return redirect("/" + session["role"])
    return render_template("teacher.html", name=session["name"], role=session["role"])
@app.route("/admin")
@login_required
def admin_panel():
    if session["role"] != "admin":
        return redirect("/" + session["role"])
    return render_template("admin.html", name=session["name"], role=session["role"])
# ------------------------- 数据接口 -------------------------
@app.route("/api/assets")
@login_required
def api_assets():
    db = get_db()
    asset = rows_to_dicts(db.execute("SELECT * FROM asset ORDER BY id").fetchall())
    equipment = rows_to_dicts(db.execute("SELECT * FROM equipment ORDER BY id").fetchall())
    classroom = rows_to_dicts(db.execute("SELECT * FROM classroom ORDER BY id").fetchall())
    lab = rows_to_dicts(db.execute("SELECT * FROM lab ORDER BY id").fetchall())
    return jsonify(ok=True, asset=asset, equipment=equipment,
                   classroom=classroom, lab=lab,
                   me=session.get("account"))
# ------------------------- 报修 -------------------------
@app.route("/api/repair", methods=["POST"])
@login_required
def api_repair():
    """
    提交报修：对损坏的公共资产 / 实验器材登记报修，选择损坏等级（维修/更换）。
    入参：target_type(asset/equipment), id, damage_level(维修/更换), remark
    """
    if session["role"] == "admin":
        return jsonify(ok=False, msg="管理员不可提交报修")
    data = request.get_json(silent=True) or request.form
    target_type = (data.get("target_type") or "").strip()
    item_id = data.get("id")
    damage_level = (data.get("damage_level") or "").strip()
    remark = (data.get("remark") or "").strip()
    if target_type not in REPAIR_TABLES:
        return jsonify(ok=False, msg="报修对象类型无效")
    if not item_id:
        return jsonify(ok=False, msg="缺少报修对象编号")
    if damage_level not in ("维修", "更换"):
        return jsonify(ok=False, msg="请选择损坏等级：维修 或 更换")
    db = get_db()
    row = db.execute(f"SELECT * FROM {target_type} WHERE id = ?", (item_id,)).fetchone()
    if row is None:
        return jsonify(ok=False, msg="报修对象不存在")
    if row["condition_status"] != "损坏":
        return jsonify(ok=False, msg="该对象状态完好，无需报修")
    db.execute(
        f"UPDATE {target_type} SET repair_status = ?, damage_level = ?, remark = ? WHERE id = ?",
        ("已报修", damage_level, remark or row["remark"], item_id),
    )
    db.commit()
    return jsonify(ok=True, msg="报修提交成功，已登记为：" + damage_level)
# ------------------------- 借用 / 归还 -------------------------
@app.route("/api/borrow", methods=["POST"])
@login_required
def api_borrow():
    """借用空闲且未损坏的教室 / 实验室 / 实验器材。"""
    if session["role"] == "admin":
        return jsonify(ok=False, msg="管理员不可借用")
    data = request.get_json(silent=True) or request.form
    target_type = (data.get("target_type") or "").strip()
    item_id = data.get("id")
    if target_type not in BORROW_TABLES:
        return jsonify(ok=False, msg="借用对象类型无效")
    if not item_id:
        return jsonify(ok=False, msg="缺少对象编号")
    db = get_db()
    row = db.execute(f"SELECT * FROM {target_type} WHERE id = ?", (item_id,)).fetchone()
    if row is None:
        return jsonify(ok=False, msg="对象不存在")
    # 教室 / 实验室：必须空闲
    if target_type in ("classroom", "lab"):
        if row["borrow_status"] != "空闲":
            return jsonify(ok=False, msg="该对象已被借出，无法借用")
    # 器材：必须完好且空闲
    else:
        if row["condition_status"] != "完好":
            return jsonify(ok=False, msg="损坏器材禁止借用，请先报修")
        if row["borrow_status"] != "空闲":
            return jsonify(ok=False, msg="该器材已被借出，无法借用")
    now = datetime.now().strftime("%Y-%m-%d %H:%M")
    db.execute(
        f"UPDATE {target_type} SET borrow_status = ?, borrower = ?, borrow_time = ? WHERE id = ?",
        ("已借出", session["account"], now, item_id),
    )
    db.commit()
    return jsonify(ok=True, msg="借用成功")
@app.route("/api/return", methods=["POST"])
@login_required
def api_return():
    """归还：仅当前借用者本人可归还。"""
    if session["role"] == "admin":
        return jsonify(ok=False, msg="管理员不可归还")
    data = request.get_json(silent=True) or request.form
    target_type = (data.get("target_type") or "").strip()
    item_id = data.get("id")
    if target_type not in BORROW_TABLES:
        return jsonify(ok=False, msg="归还对象类型无效")
    if not item_id:
        return jsonify(ok=False, msg="缺少对象编号")
    db = get_db()
    row = db.execute(f"SELECT * FROM {target_type} WHERE id = ?", (item_id,)).fetchone()
    if row is None:
        return jsonify(ok=False, msg="对象不存在")
    if row["borrow_status"] != "已借出":
        return jsonify(ok=False, msg="该对象当前未被借出")
    if row["borrower"] != session["account"]:
        return jsonify(ok=False, msg="不是你借用的，无法归还")
    db.execute(
        f"UPDATE {target_type} SET borrow_status = ?, borrower = NULL, borrow_time = NULL WHERE id = ?",
        ("空闲", item_id),
    )
    db.commit()
    return jsonify(ok=True, msg="归还成功")
# ------------------------- 管理员统计 -------------------------
@app.route("/api/overview")
@login_required
def api_overview():
    if session["role"] != "admin":
        return jsonify(ok=False, msg="无权限访问")
    db = get_db()
    def count(table, where=""):
        return db.execute(f"SELECT COUNT(*) AS n FROM {table} {where}").fetchone()["n"]
    stats = {
        "classroom_total": count("classroom"),
        "classroom_borrowed": count("classroom", "WHERE borrow_status='已借出'"),
        "lab_total": count("lab"),
        "lab_borrowed": count("lab", "WHERE borrow_status='已借出'"),
        "equipment_total": count("equipment"),
        "equipment_broken": count("equipment", "WHERE condition_status='损坏'"),
        "equipment_borrowed": count("equipment", "WHERE borrow_status='已借出'"),
        "asset_total": count("asset"),
        "asset_broken": count("asset", "WHERE condition_status='损坏'"),
    }
    return jsonify(ok=True, stats=stats)
if __name__ == "__main__":
    if not os.path.exists(DB_PATH):
        from init_db import init_db
        init_db()
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)