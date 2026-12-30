"use strict";
/* Flash X official example mini app.
   Uses only the original Telegram WebApp JS API surface:
   initData / initDataUnsafe, themeParams + colorScheme, HapticFeedback,
   MainButton, ready / expand / close / sendData, onEvent.
   Server verification + test payment go through the endpoint in config.js;
   nothing on this page is trusted until the server verifies initData. */

var cfg = window.FLASHX_DEMO_CONFIG || {};
var tg = (window.Telegram && window.Telegram.WebApp) || null;
var $ = function (id) { return document.getElementById(id); };

function haptic(kind, style) {
  if (!tg || !tg.HapticFeedback) return false;
  try {
    if (kind === "impact") tg.HapticFeedback.impactOccurred(style || "medium");
    else if (kind === "notification") tg.HapticFeedback.notificationOccurred(style || "success");
    else if (kind === "selection") tg.HapticFeedback.selectionChanged();
    return true;
  } catch (e) { return false; }
}

/* ---------- theme ---------- */
var THEME_KEYS = [
  "bg_color", "secondary_bg_color", "text_color", "hint_color", "link_color",
  "button_color", "button_text_color", "section_bg_color",
  "section_header_text_color", "subtitle_text_color",
  "destructive_text_color", "accent_text_color"
];
function applyTheme() {
  var params = (tg && tg.themeParams) || {};
  THEME_KEYS.forEach(function (key) {
    if (params[key]) {
      document.documentElement.style.setProperty(
        "--tg-theme-" + key.replace(/_/g, "-"), params[key]);
    }
  });
  var box = $("swatches");
  box.innerHTML = "";
  THEME_KEYS.forEach(function (key) {
    var value = params[key] || "—";
    var el = document.createElement("div");
    el.className = "swatch";
    el.style.background = params[key] || "transparent";
    var name = document.createElement("b");
    name.textContent = key;
    var val = document.createElement("span");
    val.textContent = value;
    val.dir = "ltr";
    el.appendChild(name);
    el.appendChild(val);
    box.appendChild(el);
  });
}

/* ---------- user (unverified display only) ---------- */
function renderUser() {
  var unsafe = (tg && tg.initDataUnsafe) || {};
  var user = unsafe.user || null;
  if (!user) {
    $("userName").textContent = tg ? "لا توجد بيانات مستخدم" : "وضع المعاينة في المتصفح";
    $("userMeta").textContent = tg
      ? "لم يصل initData من التطبيق."
      : "افتح هذه الصفحة من داخل Flash X عبر البوت لترى بياناتك الحقيقية.";
    return;
  }
  var fullName = [user.first_name, user.last_name].filter(Boolean).join(" ");
  $("userName").textContent = fullName || "مستخدم Flash X";
  var meta = [];
  if (user.username) meta.push("@" + user.username);
  if (user.id != null) meta.push("المعرّف: " + user.id);
  if (user.is_premium) meta.push("Premium");
  if (unsafe.start_param) meta.push("start_param: " + unsafe.start_param);
  $("userMeta").textContent = meta.join(" • ");
  var initial = (fullName || "?").trim().charAt(0) || "?";
  $("avatarInitial").textContent = initial;
  if (user.photo_url) {
    var img = document.createElement("img");
    img.alt = "";
    img.src = user.photo_url;
    img.onerror = function () { img.remove(); };
    $("avatar").appendChild(img);
  }
}

function renderBridge() {
  var rows = [
    ["داخل Flash X", tg ? "نعم" : "لا — معاينة متصفح"],
    ["المنصة", (tg && tg.platform) || "—"],
    ["إصدار الواجهة", (tg && tg.version) || "—"],
    ["نظام الألوان", (tg && tg.colorScheme) || "—"],
    ["النافذة موسّعة", tg ? (tg.isExpanded ? "نعم" : "لا") : "—"],
    ["ارتفاع النافذة", tg && tg.viewportHeight ? Math.round(tg.viewportHeight) + "px" : "—"],
    ["initData موجود", tg && tg.initData ? "نعم (" + tg.initData.length + " حرفًا)" : "لا"]
  ];
  $("bridgeRows").innerHTML = rows.map(function (r) {
    return "<div><dt>" + r[0] + "</dt><dd></dd></div>";
  }).join("");
  Array.prototype.forEach.call($("bridgeRows").querySelectorAll("dd"),
    function (dd, i) { dd.textContent = rows[i][1]; });
  $("bridgeNote").textContent = tg
    ? "هذه القيم قادمة من جسر WebApp داخل التطبيق."
    : "لا يوجد جسر WebApp هنا؛ الأزرار التي تحتاج التطبيق ستخبرك بذلك بدلًا من التظاهر بالعمل.";
}

/* ---------- server verify + test payment ---------- */
function setBadge(text, cls) {
  var b = $("verifyBadge");
  b.textContent = text;
  b.className = "badge" + (cls ? " " + cls : "");
}
function renderBalances(data) {
  if (!data || !data.balances) return;
  var stars = data.balances.stars;
  var gramNano = data.balances.gram_nano;
  $("balanceRows").innerHTML =
    "<div><dt>رصيد النجوم</dt><dd></dd></div>" +
    "<div><dt>رصيد GRAM</dt><dd></dd></div>";
  var dds = $("balanceRows").querySelectorAll("dd");
  dds[0].textContent = stars == null ? "غير متاح" : String(stars) + " ⭐";
  dds[1].textContent = gramNano == null ? "غير متاح"
    : (Number(gramNano) / 1e9).toFixed(4).replace(/0+$/, "").replace(/\.$/, "") + " GRAM";
}
function serverCall(action, extra) {
  if (!cfg.verifyUrl) {
    return Promise.reject(new Error(
      "نقطة التحقق من الخادم غير مُعدّة بعد في config.js؛ هذا متوقّع قبل النشر الرسمي."));
  }
  if (!tg || !tg.initData) {
    return Promise.reject(new Error("لا يوجد initData؛ افتح المثال من داخل Flash X."));
  }
  var body = { action: action, bot_username: cfg.botUsername, init_data: tg.initData };
  Object.keys(extra || {}).forEach(function (k) { body[k] = extra[k]; });
  return fetch(cfg.verifyUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  }).then(function (res) {
    return res.json().catch(function () { return {}; }).then(function (data) {
      if (!res.ok || !data.ok) {
        throw new Error(data.error_ar || data.error || ("رفض الخادم الطلب (" + res.status + ")."));
      }
      return data;
    });
  });
}
function doVerify() {
  var out = $("verifyResult");
  out.textContent = "جارٍ التحقق من الخادم…";
  serverCall("verify").then(function (data) {
    setBadge("تم التحقق من الهوية من الخادم ✓", "ok");
    var u = data.user || {};
    out.textContent = "الخادم أكّد هويتك" +
      (u.username ? " (@" + u.username + ")" : "") +
      ". الآن يمكن تجربة الدفع التجريبي.";
    renderBalances(data);
    haptic("notification", "success");
  }).catch(function (err) {
    setBadge("تعذّر التحقق من الخادم", "bad");
    out.textContent = err.message;
    haptic("notification", "error");
  });
}
function doTestPay(currency) {
  var out = $("payResult");
  var label = currency === "stars"
    ? cfg.testStars + " نجمة" : (cfg.testGramNano / 1e9) + " GRAM";
  var run = function () {
    out.textContent = "جارٍ إرسال الدفع التجريبي إلى الخادم…";
    // One idempotency key per tap; a retried tap after a network failure
    // reuses the pending key so the server cannot double-issue a receipt.
    var key = sessionStorage.getItem("flashx-demo-pay-" + currency);
    if (!key) {
      key = "demo-" + currency + "-" + Date.now() + "-" +
        Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem("flashx-demo-pay-" + currency, key);
    }
    serverCall("test_payment", {
      currency: currency,
      amount: currency === "stars" ? cfg.testStars : cfg.testGramNano,
      idempotency_key: key
    }).then(function (data) {
      sessionStorage.removeItem("flashx-demo-pay-" + currency);
      out.textContent = "نجح الدفع التجريبي ✓ رقم الإيصال: " + data.receipt_id +
        ". رصيدك الحقيقي لم يتغيّر (تجريبي فقط).";
      renderBalances(data);
      haptic("notification", "success");
    }).catch(function (err) {
      out.textContent = err.message;
      haptic("notification", "error");
    });
  };
  var message = "هذا دفع تجريبي بقيمة " + label +
    " للتوضيح فقط، ولن يُخصم أي رصيد حقيقي. هل تريد المتابعة؟";
  if (tg && tg.showConfirm) tg.showConfirm(message, function (ok) { if (ok) run(); });
  else if (window.confirm(message)) run();
}

/* ---------- minimize / restore proof (local state) ---------- */
function initRestoreProof() {
  var note = $("noteInput"), counter = $("counterOut");
  var savedNote = "", savedCount = 0, restored = false;
  try {
    savedNote = localStorage.getItem("flashx-demo-note") || "";
    savedCount = parseInt(localStorage.getItem("flashx-demo-counter") || "0", 10) || 0;
    restored = savedNote !== "" || savedCount > 0;
  } catch (e) { /* storage unavailable: page still works */ }
  note.value = savedNote;
  counter.textContent = String(savedCount);
  $("restoreNote").textContent = restored
    ? "استُعيدت حالتك السابقة هنا؛ هكذا تبدو الاستعادة بعد التصغير أيضًا."
    : "لم تُحفظ حالة بعد؛ اكتب ملاحظة أو زِد العدّاد ثم صغّر التطبيق واستعده.";
  note.addEventListener("input", function () {
    try { localStorage.setItem("flashx-demo-note", note.value); } catch (e) {}
  });
  $("counterBtn").addEventListener("click", function () {
    savedCount += 1;
    counter.textContent = String(savedCount);
    try { localStorage.setItem("flashx-demo-counter", String(savedCount)); } catch (e) {}
    haptic("selection");
  });
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) {
      $("restoreNote").textContent =
        "عدت إلى التطبيق المصغّر الآن؛ ملاحظتك وعدّادك كما تركتهما.";
    }
  });
}

/* ---------- wire up ---------- */
document.querySelectorAll("[data-haptic]").forEach(function (btn) {
  btn.addEventListener("click", function () {
    var parts = btn.getAttribute("data-haptic").split(":");
    var ok = haptic(parts[0], parts[1]);
    $("hapticResult").textContent = ok
      ? "أُرسل طلب الاهتزاز: " + btn.textContent
      : "الاهتزاز غير متاح خارج Flash X أو على هذا الجهاز.";
  });
});
$("verifyBtn").addEventListener("click", doVerify);
$("payStarsBtn").addEventListener("click", function () { doTestPay("stars"); });
$("payGramBtn").addEventListener("click", function () { doTestPay("gram"); });
$("mainShowBtn").addEventListener("click", function () {
  if (!tg || !tg.MainButton) {
    $("mainResult").textContent = "الزر الرئيسي غير متاح خارج Flash X.";
    return;
  }
  tg.MainButton.setText("زر رئيسي تجريبي — اضغطني");
  tg.MainButton.show();
  $("mainResult").textContent = "ظهر الزر الرئيسي أسفل الشاشة؛ اضغطه لتجربته.";
});
$("mainHideBtn").addEventListener("click", function () {
  if (tg && tg.MainButton) tg.MainButton.hide();
  $("mainResult").textContent = "أُخفي الزر الرئيسي.";
});
if (tg && tg.MainButton && tg.MainButton.onClick) {
  tg.MainButton.onClick(function () {
    haptic("impact", "medium");
    $("mainResult").textContent = "ضغطت الزر الرئيسي ✓ هكذا تستجيب التطبيقات المصغّرة له.";
  });
}
$("sendDataBtn").addEventListener("click", function () {
  if (!tg || !tg.sendData) {
    $("miscResult").textContent = "إرسال البيانات غير متاح خارج Flash X.";
    return;
  }
  tg.sendData(JSON.stringify({ demo: true, at: new Date().toISOString() }));
  $("miscResult").textContent = "أُرسلت البيانات إلى البوت (web_app_data).";
});
$("expandBtn").addEventListener("click", function () {
  if (tg && tg.expand) { tg.expand(); $("miscResult").textContent = "طُلب توسيع النافذة."; }
  else $("miscResult").textContent = "التوسيع غير متاح خارج Flash X.";
});
$("closeBtn").addEventListener("click", function () {
  if (tg && tg.close) tg.close();
  else $("miscResult").textContent = "الإغلاق غير متاح خارج Flash X؛ أغلق تبويب المتصفح.";
});

applyTheme();
renderUser();
renderBridge();
initRestoreProof();
if (tg) {
  if (tg.onEvent) {
    tg.onEvent("themeChanged", function () { applyTheme(); renderBridge(); });
    tg.onEvent("viewportChanged", renderBridge);
  }
  if (tg.ready) tg.ready();
  if (tg.expand) tg.expand();
}
