// 管理员端：借出情况与损坏状态总览（只读）
(function () {
  var data = { asset: [], equipment: [], classroom: [], lab: [] };
  var currentTab = "classroom";
  var currentFilter = "all";
  var keyword = "";

  var tabs = document.getElementById("tabs");
  var filterSelect = document.getElementById("filterSelect");
  var searchInput = document.getElementById("searchInput");
  var tableHead = document.getElementById("tableHead");
  var tableBody = document.getElementById("tableBody");
  var emptyTip = document.getElementById("emptyTip");
  var statGrid = document.getElementById("statGrid");

  var COLUMNS = {
    classroom: [
      { key: "room_no", label: "教室号" },
      { key: "building", label: "教学楼" },
      { key: "borrow_status", label: "使用状态" },
      { key: "borrower", label: "借用者" },
      { key: "borrow_time", label: "借用时间" },
    ],
    lab: [
      { key: "lab_no", label: "实验室号" },
      { key: "borrow_status", label: "使用状态" },
      { key: "borrower", label: "借用者" },
      { key: "borrow_time", label: "借用时间" },
    ],
    equipment: [
      { key: "name", label: "器材名称" },
      { key: "category", label: "类别" },
      { key: "location", label: "存放位置" },
      { key: "condition_status", label: "损坏情况" },
      { key: "damage_level", label: "损坏等级" },
      { key: "repair_status", label: "报修状态" },
    ],
    asset: [
      { key: "name", label: "资产名称" },
      { key: "category", label: "类别" },
      { key: "location", label: "位置" },
      { key: "condition_status", label: "损坏情况" },
      { key: "repair_status", label: "报修状态" },
      { key: "damage_level", label: "损坏等级" },
    ],
  };

  var FILTERS = {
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
    equipment: [
      { v: "all", t: "全部状态" },
      { v: "ok", t: "仅看完好" },
      { v: "broken", t: "仅看损坏" },
    ],
    asset: [
      { v: "all", t: "全部状态" },
      { v: "ok", t: "仅看完好" },
      { v: "broken", t: "仅看损坏" },
    ],
  };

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

  function matchFilter(item) {
    if (currentFilter === "all") return true;
    if (currentFilter === "ok") return item.condition_status === "完好";
    if (currentFilter === "broken") return item.condition_status === "损坏";
    if (currentFilter === "free") return item.borrow_status === "空闲";
    if (currentFilter === "borrowed") return item.borrow_status === "已借出";
    return true;
  }

  function matchKeyword(item) {
    if (!keyword) return true;
    var fields = ["name", "category", "location", "room_no", "lab_no", "remark", "borrower", "building"];
    return fields.some(function (f) {
      return item[f] && String(item[f]).indexOf(keyword) >= 0;
    });
  }

  function renderStats(stats) {
    var cards = [
      { num: stats.classroom_borrowed + "/" + stats.classroom_total, label: "教室已借出 / 总数" },
      { num: stats.lab_borrowed + "/" + stats.lab_total, label: "实验室已借出 / 总数" },
      { num: stats.equipment_broken + "/" + stats.equipment_total, label: "损坏器材 / 器材总数" },
      { num: stats.asset_broken + "/" + stats.asset_total, label: "损坏资产 / 资产总数" },
    ];
    statGrid.innerHTML = cards.map(function (c) {
      return '<div class="stat-card"><div class="num">' + c.num + '</div><div class="label">' + c.label + "</div></div>";
    }).join("");
  }

  function renderHead() {
    var cols = COLUMNS[currentTab];
    tableHead.innerHTML = "<tr>" + cols.map(function (c) {
      return "<th>" + c.label + "</th>";
    }).join("") + "</tr>";
  }

  function renderTable() {
    var list = data[currentTab].filter(function (item) {
      return matchFilter(item) && matchKeyword(item);
    });
    var cols = COLUMNS[currentTab];

    if (list.length === 0) {
      tableBody.innerHTML = "";
      emptyTip.style.display = "block";
      return;
    }
    emptyTip.style.display = "none";

    tableBody.innerHTML = list.map(function (item) {
      return "<tr>" + cols.map(function (c) {
        var val = item[c.key];
        if (val === null || val === undefined || val === "") val = "—";
        else if (["condition_status", "repair_status", "damage_level", "borrow_status"].indexOf(c.key) >= 0) val = tagHtml(val);
        return "<td>" + val + "</td>";
      }).join("") + "</tr>";
    }).join("");
  }

  function renderFilters() {
    filterSelect.innerHTML = FILTERS[currentTab].map(function (o) {
      return '<option value="' + o.v + '">' + o.t + "</option>";
    }).join("");
    currentFilter = "all";
  }

  function refresh() {
    renderFilters();
    renderHead();
    renderTable();
  }

  function loadData() {
    fetch("/api/assets").then(function (r) { return r.json(); }).then(function (res) {
      if (res.ok) {
        data.asset = res.asset;
        data.equipment = res.equipment;
        data.classroom = res.classroom;
        data.lab = res.lab;
        refresh();
      }
    });
    fetch("/api/overview").then(function (r) { return r.json(); }).then(function (res) {
      if (res.ok) renderStats(res.stats);
    });
  }

  tabs.addEventListener("click", function (e) {
    var btn = e.target.closest(".tab-btn");
    if (!btn) return;
    tabs.querySelectorAll(".tab-btn").forEach(function (el) { el.classList.remove("active"); });
    btn.classList.add("active");
    currentTab = btn.dataset.tab;
    refresh();
  });

  filterSelect.addEventListener("change", function () {
    currentFilter = filterSelect.value;
    renderTable();
  });

  searchInput.addEventListener("input", function () {
    keyword = searchInput.value.trim();
    renderTable();
  });

  loadData();
})();
