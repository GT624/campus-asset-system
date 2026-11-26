// 学生端 / 教师端：查询、筛选、搜索、报修、借用、归还【修复版，保证显示借用归还按钮】
(function () {
  var data = { asset: [], equipment: [], classroom: [], lab: [], me: "" };
  var currentTab = "asset";
  var currentFilter = "all";
  var keyword = "";
  var repairTarget = null;

  var tabs = document.getElementById("tabs");
  var filterSelect = document.getElementById("filterSelect");
  var searchInput = document.getElementById("searchInput");
  var tableHead = document.getElementById("tableHead");
  var tableBody = document.getElementById("tableBody");
  var emptyTip = document.getElementById("emptyTip");
  var toast = document.getElementById("toast");

  // 字段配置，保证每一张表都包含 action【操作】列
  var COLUMNS = {
    asset: [
      { key: "name", label: "资产名称" },
      { key: "category", label: "类别" },
      { key: "location", label: "位置" },
      { key: "condition_status", label: "损坏情况" },
      { key: "repair_status", label: "报修状态" },
      { key: "damage_level", label: "损坏等级" },
      { key: "action", label: "操作" },
    ],
    equipment: [
      { key: "name", label: "器材名称" },
      { key: "category", label: "类别" },
      { key: "location", label: "存放位置" },
      { key: "condition_status", label: "损坏情况" },
      { key: "damage_level", label: "损坏等级" },
      { key: "borrow_status", label: "借用状态" },
      { key: "borrower", label: "借用者" },
      { key: "borrow_time", label: "借用时间" },
      { key: "action", label: "操作" },
    ],
    classroom: [
      { key: "room_no", label: "教室号" },
      { key: "building", label: "教学楼" },
      { key: "borrow_status", label: "使用状态" },
      { key: "borrower", label: "借用者" },
      { key: "borrow_time", label: "借用时间" },
      { key: "action", label: "操作" },
    ],
    lab: [
      { key: "lab_no", label: "实验室号" },
      { key: "borrow_status", label: "使用状态" },
      { key: "borrower", label: "借用者" },
      { key: "borrow_time", label: "借用时间" },
      { key: "action", label: "操作" },
    ],
  };

  var FILTERS = {
    asset: [
      { v: "all", t: "全部状态" },
      { v: "ok", t: "仅看完好" },
      { v: "broken", t: "仅看损坏" },
      { v: "pending", t: "待报修" },
    ],
    equipment: [
      { v: "all", t: "全部状态" },
      { v: "ok", t: "仅看完好" },
      { v: "broken", t: "仅看损坏" },
      { v: "free", t: "空闲可借" },
      { v: "borrowed", t: "已借出" },
    ],
    classroom: [
      { v: "all", t: "全部状态" },
      { v: "free", t: "空闲教室" },
      { v: "borrowed", t: "已借出" },
    ],
    lab: [
      { v: "all", t: "全部状态" },
      { v: "free", t: "空闲实验室" },
      { v: "borrowed", t: "已借出" },
    ],
  };

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(function () { toast.classList.remove("show"); }, 2200);
  }

  function tagHtml(status) {
    if (status === "完好" || status === "空闲") return '<span class="tag ok">' + status + "</span>";
    if (status === "损坏") return '<span class="tag danger">' + status + "</span>";
    if (status === "已借出") return '<span class="tag info">' + status + "</span>";
    if (status === "已报修") return '<span class="tag info">' + status + "</span>";
    if (status === "未报修") return '<span class="tag warn">' + status + "</span>";
    if (status === "已修复") return '<span class="tag ok">' + status + "</span>";
    if (status === "维修") return '<span class="tag warn">' + status + "</span>";
    if (status === "更换") return '<span class="tag danger">' + status + "</span>";
    return '<span class="tag info">' + (status || "—") + "</span>";
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // ========== 核心：生成借用/归还/报修按钮【修复】 ==========
  function actionHtml(item, type) {
    var me = data.me || "";
    if (type === "asset") {
      //公共资产只报修，不可借用
      if (item.condition_status === "损坏" && item.repair_status !== "已修复") {
        if (item.repair_status === "已报修") {
          return '<button class="btn btn-repair" disabled>已报修</button>';
        }
        return `<button class="btn btn-repair" data-action="repair" data-type="asset" data-id="${item.id}" data-name="${esc(item.name)}">报修</button>`;
      }
      return "<span>—</span>";
    }

    if (type === "equipment") {
      if (item.condition_status === "损坏") {
        let repairBtn = item.repair_status === "已报修"
          ? '<button class="btn btn-repair" disabled>已报修</button>'
          : `<button class="btn btn-repair" data-action="repair" data-type="equipment" data-id="${item.id}" data-name="${esc(item.name)}">报修</button>`;
        return repairBtn + ' <span class="tag danger">不可借</span>';
      }
      if (item.borrow_status === "已借出") {
        if (item.borrower === me) {
          return `<button class="btn btn-return" data-action="return" data-type="equipment" data-id="${item.id}">归还</button>`;
        } else {
          return '<span class="tag warn">他人借用</span>';
        }
      } else {
        return `<button class="btn btn-borrow" data-action="borrow" data-type="equipment" data-id="${item.id}">借用</button>`;
      }
    }

    if (type === "classroom" || type === "lab") {
      if (item.borrow_status === "已借出") {
        if (item.borrower === me) {
          return `<button class="btn btn-return" data-action="return" data-type="${type}" data-id="${item.id}">归还</button>`;
        } else {
          return '<span class="tag warn">他人借用</span>';
        }
      } else {
        return `<button class="btn btn-borrow" data-action="borrow" data-type="${type}" data-id="${item.id}">借用</button>`;
      }
    }
    return "<span>—</span>";
  }

  function cellHtml(item, key, type) {
    if (key === "action") return actionHtml(item, type);
    var val = item[key];
    if (val === null || val === undefined || val === "") return "—";
    if (["condition_status", "repair_status", "damage_level", "borrow_status"].includes(key)) {
      return tagHtml(val);
    }
    return esc(val);
  }

  function matchFilter(item) {
    if (currentFilter === "all") return true;
    if (currentFilter === "ok") return item.condition_status === "完好";
    if (currentFilter === "broken") return item.condition_status === "损坏";
    if (currentFilter === "pending") return item.condition_status === "损坏" && item.repair_status === "未报修";
    if (currentFilter === "free") return item.borrow_status === "空闲" && item.condition_status !== "损坏";
    if (currentFilter === "borrowed") return item.borrow_status === "已借出";
    return true;
  }

  function matchKeyword(item) {
    if (!keyword) return true;
    const fields = ["name", "category", "location", "room_no", "lab_no", "remark", "borrower", "building"];
    return fields.some(f => item[f] && String(item[f]).indexOf(keyword) >= 0);
  }

  function renderHead() {
    const cols = COLUMNS[currentTab];
    tableHead.innerHTML = "<tr>" + cols.map(c => `<th>${c.label}</th>`).join("") + "</tr>";
  }

  function renderTable() {
    const list = data[currentTab].filter(item => matchFilter(item) && matchKeyword(item));
    const cols = COLUMNS[currentTab];
    if (list.length === 0) {
      tableBody.innerHTML = "";
      emptyTip.style.display = "block";
      return;
    }
    emptyTip.style.display = "none";
    tableBody.innerHTML = list.map(item => {
      return "<tr>" + cols.map(c => `<td>${cellHtml(item, c.key, currentTab)}</td>`).join("") + "</tr>";
    }).join("");
  }

  function renderFilters() {
    filterSelect.innerHTML = FILTERS[currentTab].map(o => `<option value="${o.v}">${o.t}</option>`).join("");
    currentFilter = "all";
  }

  function refresh() {
    renderFilters();
    renderHead();
    renderTable();
  }

  function loadData() {
    fetch("/api/assets")
      .then(res => res.json())
      .then(res => {
        if (res.ok) {
          data.asset = res.asset;
          data.equipment = res.equipment;
          data.classroom = res.classroom;
          data.lab = res.lab;
          data.me = res.me;
          refresh();
        }
      })
      .catch(err => console.error("数据加载错误：", err));
  }

  //标签切换
  tabs.addEventListener("click", e => {
    const btn = e.target.closest(".tab-btn");
    if (!btn) return;
    tabs.querySelectorAll(".tab-btn").forEach(el => el.classList.remove("active"));
    btn.classList.add("active");
    currentTab = btn.dataset.tab;
    refresh();
  });

  filterSelect.addEventListener("change", () => {
    currentFilter = filterSelect.value;
    renderTable();
  });

  searchInput.addEventListener("input", () => {
    keyword = searchInput.value.trim();
    renderTable();
  });

  //ajax请求封装：借用、归还、报修
  function postAction(url, payload, okMsg) {
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(res => res.json())
      .then(res => {
        if (res.ok) {
          showToast(okMsg || res.msg);
          loadData();
        } else {
          showToast(res.msg || "操作失败");
        }
      })
      .catch(() => showToast("网络异常，请稍后重试"));
  }

  //表格按钮点击事件：借用/归还/报修
  tableBody.addEventListener("click", e => {
    const btn = e.target.closest("button[data-action]");
    if (!btn || btn.disabled) return;
    const action = btn.dataset.action;
    const type = btn.dataset.type;
    const id = btn.dataset.id;

    if (action === "borrow") {
      postAction("/api/borrow", { target_type: type, id: id }, "借用成功！");
    } else if (action === "return") {
      postAction("/api/return", { target_type: type, id: id }, "归还成功！");
    } else if (action === "repair") {
      repairTarget = { type: type, id: id, name: btn.dataset.name };
      repairTargetInput.value = btn.dataset.name;
      repairLevel.value = "";
      repairRemark.value = "";
      repairModal.classList.add("show");
    }
  });

  //报修弹窗逻辑
  const repairModal = document.getElementById("repairModal");
  const repairTargetInput = document.getElementById("repairTarget");
  const repairLevel = document.getElementById("repairLevel");
  const repairRemark = document.getElementById("repairRemark");

  document.getElementById("repairCancel").addEventListener("click", () => {
    repairModal.classList.remove("show");
  });

  document.getElementById("repairSubmit").addEventListener("click", () => {
    const level = repairLevel.value;
    if (!level) {
      showToast("请选择损坏等级：维修 / 更换");
      return;
    }
    postAction("/api/repair", {
      target_type: repairTarget.type,
      id: repairTarget.id,
      damage_level: level,
      remark: repairRemark.value.trim()
    }, "报修提交成功");
    repairModal.classList.remove("show");
  });

  loadData();
})();