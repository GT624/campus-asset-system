# -*- coding: utf-8 -*-
"""
数据库初始化脚本（SQLite）
运行：python3 init_db.py
作用：重建所有数据表并写入演示数据。
说明：默认使用 Python 内置 SQLite，无需安装额外数据库服务；
      迁移 MySQL 可参照 schema.sql。
"""
import os
import sqlite3
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "data", "database.db")
SCHEMA = """
DROP TABLE IF EXISTS student;
DROP TABLE IF EXISTS teacher;
DROP TABLE IF EXISTS admin;
DROP TABLE IF EXISTS asset;
DROP TABLE IF EXISTS classroom;
DROP TABLE IF EXISTS lab;
DROP TABLE IF EXISTS equipment;
-- 学生：学号、账号、密码、姓名
CREATE TABLE student (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    student_no TEXT NOT NULL,
    account    TEXT NOT NULL UNIQUE,
    password   TEXT NOT NULL,
    name       TEXT NOT NULL
);
-- 教师：教职工号、账号、密码、姓名
CREATE TABLE teacher (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_no TEXT NOT NULL,
    account    TEXT NOT NULL UNIQUE,
    password   TEXT NOT NULL,
    name       TEXT NOT NULL
);
-- 管理员：编号、账号、密码、姓名
CREATE TABLE admin (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    admin_no   TEXT NOT NULL,
    account    TEXT NOT NULL UNIQUE,
    password   TEXT NOT NULL,
    name       TEXT NOT NULL
);
-- 公共资产（桌椅板凳）：损坏情况 + 报修状态（不参与借用）
CREATE TABLE asset (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            TEXT NOT NULL,
    category        TEXT,
    location        TEXT,
    condition_status TEXT NOT NULL DEFAULT '完好',  -- 完好 / 损坏
    repair_status   TEXT NOT NULL DEFAULT '未报修',  -- 未报修 / 已报修 / 已修复
    damage_level    TEXT,                           -- 维修 / 更换
    remark          TEXT
);
-- 教室：教室号 + 是否借出
CREATE TABLE classroom (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    room_no       TEXT NOT NULL,
    building      TEXT,
    room          TEXT,
    borrow_status TEXT NOT NULL DEFAULT '空闲',  -- 空闲 / 已借出
    borrower      TEXT,
    borrow_time   TEXT
);
-- 实验室：实验室号 + 是否借出
CREATE TABLE lab (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    lab_no        TEXT NOT NULL,
    borrow_status TEXT NOT NULL DEFAULT '空闲',
    borrower      TEXT,
    borrow_time   TEXT
);
-- 实验器材：损坏状态 + 损坏等级（维修/更换）+ 借用状态
CREATE TABLE equipment (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            TEXT NOT NULL,
    category        TEXT,
    location        TEXT,
    condition_status TEXT NOT NULL DEFAULT '完好',  -- 完好 / 损坏
    damage_level    TEXT,                           -- 维修 / 更换
    repair_status   TEXT NOT NULL DEFAULT '未报修',
    remark          TEXT,
    borrow_status   TEXT NOT NULL DEFAULT '空闲',  -- 空闲 / 已借出
    borrower        TEXT,
    borrow_time     TEXT
);
"""
SEED = {
    "student": [
        ("S2024001", "student01", "123456", "张三"),
        ("S2024002", "student02", "123456", "李四"),
    ],
    "teacher": [
        ("T2021001", "teacher01", "123456", "王老师"),
        ("T2021002", "teacher02", "123456", "李老师"),
    ],
    "admin": [
        ("A001", "admin", "123456", "系统管理员"),
    ],
    "asset": [
        ("课桌", "桌椅", "1号教学楼101", "完好", "未报修", None, None),
        ("椅子", "桌椅", "1号教学楼101", "损坏", "已报修", "维修", "椅腿松动"),
        ("板凳", "桌椅", "2号教学楼203", "损坏", "未报修", None, "板面开裂，待报修"),
        ("课桌", "桌椅", "2号教学楼203", "完好", "未报修", None, None),
    ],
    "classroom": [
        ("1号教学楼101", "1号教学楼", "101", "已借出", "teacher01", "2026-11-16 09:00"),
        ("1号教学楼102", "1号教学楼", "102", "空闲", None, None),
        ("2号教学楼203", "2号教学楼", "203", "空闲", None, None),
        ("2号教学楼204", "2号教学楼", "204", "已借出", "teacher02", "2026-11-16 10:30"),
    ],
    "lab": [
        ("实验室1", "已借出", "teacher01", "2026-11-16 08:30"),
        ("实验室2", "空闲", None, None),
        ("实验室3", "空闲", None, None),
    ],
    "equipment": [
        ("投影仪", "电教器材", "1号教学楼101", "完好", None, "未报修", None, "空闲", None, None),
        ("显微镜", "实验器材", "实验室1", "损坏", "更换", "已报修", "镜头损坏", "空闲", None, None),
        ("投影仪", "电教器材", "2号教学楼203", "损坏", "维修", "未报修", "画面偏色，待报修", "空闲", None, None),
        ("电子天平", "实验器材", "实验室2", "完好", None, "未报修", None, "空闲", None, None),
        ("显微镜", "实验器材", "实验室3", "完好", None, "未报修", None, "已借出", "student01", "2026-11-16 11:00"),
    ],
}
def init_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.executescript(SCHEMA)
    conn.executemany(
        "INSERT INTO student(student_no, account, password, name) VALUES(?,?,?,?)",
        SEED["student"],
    )
    conn.executemany(
        "INSERT INTO teacher(teacher_no, account, password, name) VALUES(?,?,?,?)",
        SEED["teacher"],
    )
    conn.executemany(
        "INSERT INTO admin(admin_no, account, password, name) VALUES(?,?,?,?)",
        SEED["admin"],
    )
    conn.executemany(
        "INSERT INTO asset(name, category, location, condition_status, repair_status, damage_level, remark) VALUES(?,?,?,?,?,?,?)",
        SEED["asset"],
    )
    conn.executemany(
        "INSERT INTO classroom(room_no, building, room, borrow_status, borrower, borrow_time) VALUES(?,?,?,?,?,?)",
        SEED["classroom"],
    )
    conn.executemany(
        "INSERT INTO lab(lab_no, borrow_status, borrower, borrow_time) VALUES(?,?,?,?)",
        SEED["lab"],
    )
    conn.executemany(
        "INSERT INTO equipment(name, category, location, condition_status, damage_level, repair_status, remark, borrow_status, borrower, borrow_time) VALUES(?,?,?,?,?,?,?,?,?,?)",
        SEED["equipment"],
    )
    conn.commit()
    conn.close()
    print("数据库初始化完成：", DB_PATH)
if __name__ == "__main__":
    init_db()