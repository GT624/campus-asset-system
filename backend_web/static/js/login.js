// 登录页逻辑：身份选择 + 账号密码校验
(function () {
  let role = "student";
  const roleGroup = document.getElementById("roleGroup");
  const msg = document.getElementById("loginMsg");
  const form = document.getElementById("loginForm");

  // 身份选项切换
  roleGroup.addEventListener("click", function (e) {
    const opt = e.target.closest(".role-option");
    if (!opt) return;
    roleGroup.querySelectorAll(".role-option").forEach(function (el) {
      el.classList.remove("active");
    });
    opt.classList.add("active");
    role = opt.dataset.role;
  });

  // 提交登录
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    const account = document.getElementById("account").value.trim();
    const password = document.getElementById("password").value.trim();
    msg.textContent = "";

    if (!account || !password) {
      msg.textContent = "请输入账号和密码";
      return;
    }

    fetch("/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: role, account: account, password: password }),
    })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (data.ok) {
          // 登录成功，进入对应身份界面
          window.location.href = "/" + data.role;
        } else {
          msg.textContent = data.msg || "登录失败";
        }
      })
      .catch(function () {
        msg.textContent = "网络异常，请稍后重试";
      });
  });
})();
