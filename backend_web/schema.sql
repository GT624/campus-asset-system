-- ============================================================
-- 校园资产管理系统 数据库建表脚本（MySQL 兼容）
-- SQLite 初始化由 init_db.py 完成；本脚本用于迁移到 MySQL 时参考/执行
-- ============================================================

-- 学生表：存放学号、账号、密码
CREATE TABLE IF NOT EXISTS student (
    id          INT PRIMARY KEY AUTO_INCREMENT,
    student_no  VARCHAR(30)  NOT NULL COMMENT '学号',
    account     VARCHAR(50)  NOT NULL COMMENT '登录账号',
    password    VARCHAR(50)  NOT NULL COMMENT '登录密码（演示用明文，生产环境需加密）',
    name        VARCHAR(50)  NOT NULL COMMENT '姓名'
);

-- 教师表：存放教职工号、账号、密码
CREATE TABLE IF NOT EXISTS teacher (
    id          INT PRIMARY KEY AUTO_INCREMENT,
    teacher_no  VARCHAR(30)  NOT NULL COMMENT '教职工号',
    account     VARCHAR(50)  NOT NULL COMMENT '登录账号',
    password    VARCHAR(50)  NOT NULL COMMENT '登录密码',
    name        VARCHAR(50)  NOT NULL COMMENT '姓名'
);

-- 管理员表：存放编号、账号、密码
CREATE TABLE IF NOT EXISTS admin (
    id          INT PRIMARY KEY AUTO_INCREMENT,
    admin_no    VARCHAR(30)  NOT NULL COMMENT '管理员编号',
    account     VARCHAR(50)  NOT NULL COMMENT '登录账号',
    password    VARCHAR(50)  NOT NULL COMMENT '登录密码',
    name        VARCHAR(50)  NOT NULL COMMENT '姓名'
);

-- 公共资产表：桌椅板凳等，记录损坏情况与报修状态
CREATE TABLE IF NOT EXISTS asset (
    id             INT PRIMARY KEY AUTO_INCREMENT,
    name           VARCHAR(80)  NOT NULL COMMENT '资产名称，如桌子、椅子、板凳',
    category       VARCHAR(50)  COMMENT '类别',
    location       VARCHAR(100) COMMENT '所在位置，如 1号教学楼101',
    condition_status VARCHAR(20) NOT NULL DEFAULT '完好' COMMENT '完好 / 损坏',
    repair_status  VARCHAR(20)  NOT NULL DEFAULT '未报修' COMMENT '未报修 / 已报修 / 已修复',
    damage_level   VARCHAR(20)  COMMENT '维修 / 更换（损坏时填写）',
    remark         VARCHAR(200) COMMENT '备注'
);

-- 教室表：记录教室号与是否借出
CREATE TABLE IF NOT EXISTS classroom (
    id            INT PRIMARY KEY AUTO_INCREMENT,
    room_no       VARCHAR(50)  NOT NULL COMMENT '教室号，如 1号教学楼101',
    building      VARCHAR(50)  COMMENT '教学楼',
    room          VARCHAR(20)  COMMENT '房间号',
    borrow_status VARCHAR(20)  NOT NULL DEFAULT '空闲' COMMENT '空闲 / 已借出',
    borrower      VARCHAR(50)  COMMENT '借用者',
    borrow_time   VARCHAR(30)  COMMENT '借用时间'
);

-- 实验室表：记录实验室号与是否借出
CREATE TABLE IF NOT EXISTS lab (
    id            INT PRIMARY KEY AUTO_INCREMENT,
    lab_no        VARCHAR(50)  NOT NULL COMMENT '实验室号，如 实验室1',
    borrow_status VARCHAR(20)  NOT NULL DEFAULT '空闲' COMMENT '空闲 / 已借出',
    borrower      VARCHAR(50)  COMMENT '借用者',
    borrow_time   VARCHAR(30)  COMMENT '借用时间'
);

-- 实验器材表：投影仪、显微镜等，记录损坏状态与损坏等级（维修/更换）
CREATE TABLE IF NOT EXISTS equipment (
    id             INT PRIMARY KEY AUTO_INCREMENT,
    name           VARCHAR(80)  NOT NULL COMMENT '器材名称，如投影仪、显微镜',
    category       VARCHAR(50)  COMMENT '类别',
    location       VARCHAR(100) COMMENT '存放位置',
    condition_status VARCHAR(20) NOT NULL DEFAULT '完好' COMMENT '完好 / 损坏',
    damage_level   VARCHAR(20)  COMMENT '维修 / 更换',
    repair_status  VARCHAR(20)  NOT NULL DEFAULT '未报修' COMMENT '未报修 / 已报修 / 已修复',
    remark         VARCHAR(200) COMMENT '备注'
);
