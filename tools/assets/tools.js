
"use strict";
/* ============ helpers ============ */
function $(s, r){ return (r || document).querySelector(s); }
function ce(tag, cls, html){ var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
function pad2(n){ return String(n).padStart(2, "0"); }
var toastEl = $("#toast"), toastTimer = null;
function showToast(msg){
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ toastEl.classList.remove("show"); }, 2000);
}
function copyText(text, msg){
  function done(){ showToast(msg || "已複製"); }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(function(){ fallback(); });
  } else fallback();
  function fallback(){
    var ta = ce("textarea"); ta.value = text;
    ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); done(); } catch(e){ showToast(text); }
    document.body.removeChild(ta);
  }
}
function fetchJSON(url, timeoutMs){
  var ctrl = new AbortController();
  var t = setTimeout(function(){ ctrl.abort(); }, timeoutMs || 15000);
  return fetch(url, { signal: ctrl.signal, headers: { "Accept": "application/json" } })
    .then(function(r){
      clearTimeout(t);
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .catch(function(e){ clearTimeout(t); throw e; });
}
function setStatus(el, text, kind){
  el.textContent = text || "";
  el.className = "status-line" + (kind ? " " + kind : "");
}

/* ============ tool registry ============ */
var ICONS = {
  fx: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2.5l3.5 3.5L17 9.5"/><path d="M3.5 12V10a3.5 3.5 0 0 1 3.5-3.5h13.5"/><path d="M7 21.5L3.5 18 7 14.5"/><path d="M20.5 12v2a3.5 3.5 0 0 1-3.5 3.5H3.5"/></svg>',
  ip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19"/><path d="M12 2.5c2.8 2.6 4.2 5.9 4.2 9.5s-1.4 6.9-4.2 9.5c-2.8-2.6-4.2-5.9-4.2-9.5S9.2 5.1 12 2.5z"/></svg>',
  speed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 14.5l4.2-5.7"/><path d="M4.6 19.5a9.5 9.5 0 1 1 14.8 0"/><circle cx="12" cy="14.5" r="1.4" fill="currentColor" stroke="none"/></svg>',
  dns: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="3" width="19" height="7" rx="2"/><rect x="2.5" y="14" width="19" height="7" rx="2"/><path d="M6.5 6.5h.01M6.5 17.5h.01"/></svg>',
  domain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10.5" width="16" height="10" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/><circle cx="12" cy="15.5" r="1.6"/></svg>',
  device: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="13" height="11" rx="2"/><path d="M2 20h12"/><rect x="17.5" y="9" width="4" height="11" rx="1.6"/><path d="M19.5 17.5h.01"/></svg>',
  qrgen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3.5v3.5H14z"/><path d="M21 14v.01M14 21v.01M18.5 18.5H21V21h-2.5z"/></svg>',
  qrscan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M3 12h18"/></svg>',
  key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15.5" r="4.5"/><path d="M11.2 12.3L20 3.5"/><path d="M16.5 7l3 3"/><path d="M13.8 9.7l2.4 2.4"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l3.2 2"/></svg>',
  weather: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 18.5a4.2 4.2 0 0 0 .8-8.3 6 6 0 0 0-11.5 1.2A3.8 3.8 0 0 0 7 18.5h10z"/><path d="M12 3.5v.9M18.6 5.4l-.6.6M21 10.5h-.9"/></svg>',
  idgen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="15" rx="2"/><circle cx="8.5" cy="11" r="2.2"/><path d="M5.5 16.5c.6-1.6 1.7-2.4 3-2.4s2.4.8 3 2.4"/><path d="M14.5 9.5H19M14.5 13H19"/></svg>'
};
var CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9.5l6 6 6-6"/></svg>';

var GROUPS = [
  { key: "all", label: "全部" },
  { key: "core", label: "常用工具" },
  { key: "network", label: "網路診斷" },
  { key: "privacy", label: "隱私與分享" },
  { key: "daily", label: "日常資訊" }
];
var GROUP_LABEL = { core: "常用工具", network: "網路診斷", privacy: "隱私與分享", daily: "日常資訊" };

var TOOLS = [
  { id: "fx",     num: "01", name: "匯率換算",       desc: "即時參考匯率，附走勢、提醒、旅遊試算與分帳",                 group: "core",    color: "#2DD4BF", icon: "fx",      tags: ["匯率", "換算", "外幣"] },
  { id: "ip",     num: "02", name: "IP 查詢",        desc: "查公開 IP、位置與 ASN，附測速、測洩漏與 Whois 的完整工具箱", group: "core",    color: "#22D3EE", icon: "ip",      tags: ["IP", "位置", "ASN", "測洩漏"], href: "https://ip.iiuume.com" },
  { id: "speed",  num: "03", name: "網速測試",       desc: "測量連線速度，測台灣節點並判斷夠不夠用",               group: "core",    color: "#FB923C", icon: "speed",   tags: ["網速", "下載", "上傳", "Ping"] },
  { id: "dns",    num: "04", name: "DNS 與網域 SSL", desc: "查解析、註冊狀態與憑證到期，一頁搞定",          group: "network", color: "#4ADE80", icon: "dns",     tags: ["DNS", "網域", "SSL", "憑證", "到期"] },
  { id: "device", num: "05", name: "瀏覽器與裝置",   desc: "查看裝置公開資訊，評估會不會被認成機器人",             group: "network", color: "#38BDF8", icon: "device",  tags: ["瀏覽器", "裝置", "螢幕"] },
  { id: "qrgen",  num: "06", name: "QR Code 產生器", desc: "建立 Wi-Fi、LINE、名片或文字 QR Code",           group: "privacy", color: "#FB7185", icon: "qrgen",   tags: ["QR Code", "Wi-Fi", "產生"] },
  { id: "qrscan", num: "07", name: "QR Code 掃描",   desc: "從相機或圖片讀取 QR Code，判斷連結安全",               group: "privacy", color: "#A78BFA", icon: "qrscan",  tags: ["QR Code", "掃描", "相機"] },
  { id: "pw",     num: "08", name: "強密碼產生器",   desc: "在本機產生強密碼，也能檢查密碼強度",               group: "privacy", color: "#FACC15", icon: "key",     tags: ["密碼", "產生器", "安全"] },
  { id: "clock",  num: "09", name: "世界時鐘",       desc: "比較城市時間，看對方上班沒、股市開盤沒",                   group: "daily",   color: "#2DD4BF", icon: "clock",   tags: ["時間", "時區", "世界"] },
  { id: "wx",     num: "10", name: "天氣與空氣品質", desc: "即時天氣、降雨、紫外線與 AQI，判斷適不適合出門",             group: "daily",   color: "#38BDF8", icon: "weather", tags: ["天氣", "AQI", "空氣品質", "降雨"] },
  { id: "idgen",  num: "11", name: "世界地址生成器", desc: "產生各國虛構測試資料，附臨時信箱收信", group: "privacy", color: "#E879F9", icon: "idgen",   tags: ["假資料", "測試", "臨時信箱", "身分證"] }
];

/* ============ card rendering / accordion / filter ============ */
var grid = $("#grid"), filtersEl = $("#filters"), searchInput = $("#searchInput"),
    emptyState = $("#emptyState"), resultHint = $("#resultHint");
var state = { q: "", cat: "all" };
var inited = {};
var cardEls = {};

if (grid) {
TOOLS.forEach(function(t){
  var card = ce("article", "card card-link");
  card.style.setProperty("--c", t.color);
  card.dataset.id = t.id;
  var tagsHtml = '<span class="tag">' + GROUP_LABEL[t.group] + "</span>" +
    t.tags.map(function(x){ return '<span class="tag">' + esc(x) + "</span>"; }).join("");
  card.innerHTML =
    '<a class="card-head" href="' + (t.href || ("/tools/" + t.id + "/")) + '"' + (t.href ? ' target="_blank" rel="noopener"' : "") + '>' +
      '<span class="icon" aria-hidden="true">' + ICONS[t.icon] + "</span>" +
      '<span class="card-info"><h2>' + t.num + " " + esc(t.name) + "</h2><p>" + esc(t.desc) + '</p><span class="tags">' + tagsHtml + "</span></span>" +
      '<span class="chev" aria-hidden="true">' + CHEV + "</span>" +
    "</a>";
  grid.appendChild(card);
  cardEls[t.id] = card;
});
}

function renderFilters(){
  filtersEl.innerHTML = "";
  GROUPS.forEach(function(g){
    var n = g.key === "all" ? TOOLS.length : TOOLS.filter(function(t){ return t.group === g.key; }).length;
    var b = ce("button", "chip" + (state.cat === g.key ? " active" : ""));
    b.type = "button";
    b.innerHTML = g.label + ' <span class="n">' + n + "</span>";
    b.setAttribute("aria-pressed", state.cat === g.key ? "true" : "false");
    b.addEventListener("click", function(){ state.cat = g.key; applyFilter(); });
    filtersEl.appendChild(b);
  });
}
function applyFilter(){
  renderFilters();
  var q = state.q.trim().toLowerCase(), shown = 0;
  TOOLS.forEach(function(t){
    var ok = state.cat === "all" || t.group === state.cat;
    if (ok && q) {
      var hay = (t.name + " " + t.desc + " " + GROUP_LABEL[t.group] + " " + t.tags.join(" ")).toLowerCase();
      ok = hay.indexOf(q) !== -1;
    }
    cardEls[t.id].style.display = ok ? "" : "none";
    if (ok) shown++;
  });
  emptyState.classList.toggle("show", shown === 0);
  grid.style.display = shown === 0 ? "none" : "";
  resultHint.textContent = shown === TOOLS.length ? "" : ("目前顯示 " + shown + " / " + TOOLS.length + " 個");
}
if (searchInput) {
searchInput.addEventListener("input", function(){ state.q = searchInput.value; applyFilter(); });
$("#clearBtn").addEventListener("click", function(){
  state.q = ""; state.cat = "all"; searchInput.value = ""; applyFilter(); searchInput.focus();
});
document.addEventListener("keydown", function(e){
  var tag = (document.activeElement && document.activeElement.tagName) || "";
  if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
    e.preventDefault(); searchInput.focus();
  }
});
}
var compactBtn = document.getElementById("compactBtn");
if (compactBtn) {
  var setCompact = function(on){
    document.body.classList.toggle("compact", on);
    compactBtn.classList.toggle("active", on);
    compactBtn.setAttribute("aria-pressed", on ? "true" : "false");
    compactBtn.textContent = on ? "詳細" : "緊湊";
    try { localStorage.setItem("tool-compact", on ? "1" : "0"); } catch(e){}
  };
  compactBtn.addEventListener("click", function(){ setCompact(!document.body.classList.contains("compact")); });
  try { if (localStorage.getItem("tool-compact") === "1") setCompact(true); } catch(e){}
}
var INIT = {}, ONOPEN = {};


"use strict";
/* ============ 差異化共用純函式（無副作用，可供測試） ============ */
function tbIpClassify(hay){
  var DC = ["amazon","aws","google","cloudflare","oracle","digitalocean","vultr","linode","microsoft","azure","alibaba","ovh","hetzner","contabo","leaseweb","choopa","psychz","quadranet","hostinger","godaddy","akamai","fastly","bunnycdn","ionos","kamatera","greencloud","nexeon","datapacket","servers.com","alibaba cloud","tencent","baidu"];
  var h = String(hay || "").toLowerCase();
  for (var i = 0; i < DC.length; i++) {
    if (h.indexOf(DC[i]) !== -1) return { type: "dc", hit: DC[i] };
  }
  return { type: "home", hit: null };
}
function tbSpeedVerdict(down, up){
  var ok4k = down != null && down >= 25;
  var okLive = up != null && up >= 10;
  var lines = [];
  if (down != null) lines.push("下載 " + (down >= 100 ? Math.round(down) : down.toFixed(1)) + " Mbps：" + (ok4k ? "看 4K 串流夠用" : "看 4K 可能會卡，1080p 沒問題"));
  if (up != null) lines.push("上傳 " + (up >= 100 ? Math.round(up) : up.toFixed(1)) + " Mbps：" + (okLive ? "推 1080p 直播夠用" : "推 1080p 直播可能不夠穩，建議 720p"));
  var good = (down == null || ok4k) && (up == null || okLive);
  return { ok4k: ok4k, okLive: okLive, lines: lines, good: good };
}
function tbUrlSafety(text){
  var t = String(text || "").trim();
  if (!/^https?:\/\/\S+$/i.test(t)) return null;
  var u = null;
  try { u = new URL(t); } catch(e){ return { ok: false, host: "", https: false, reasons: ["網址格式有問題"] }; }
  var reasons = [], danger = false;
  var host = u.hostname.toLowerCase();
  var SHORT = ["bit.ly","tinyurl.com","t.co","goo.gl","reurl.cc","lihi.cc","shorturl.at","cutt.ly","is.gd","rb.gy","x.gd","s.id","url.cn","tiny.cc","ow.ly","buff.ly","t.ly"];
  if (u.protocol === "http:") { danger = true; reasons.push("使用未加密的 http 連線，資料可能被竊聽"); }
  if (SHORT.indexOf(host) !== -1) { danger = true; reasons.push("這是短網址，看不到真正的目的地"); }
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) { danger = true; reasons.push("網址直接用 IP 位址當主機，常見於釣魚網站"); }
  if (host.indexOf("xn--") !== -1) { danger = true; reasons.push("網域含有特殊編碼（punycode），可能偽裝成知名網站"); }
  if (u.username || t.indexOf("@") !== -1) { danger = true; reasons.push("網址裡有 @ 符號，可能是偽裝的釣魚連結"); }
  return { ok: !danger, host: host, https: u.protocol === "https:", reasons: reasons };
}
function tbQrPayload(mode, d){
  if (mode === "text") return d.text || "";
  if (mode === "wifi") {
    if (!d.ssid) return "";
    var p = "WIFI:T:" + d.enc + ";S:" + String(d.ssid).replace(/([\\;,:"'])/g, "\\$1") + ";";
    if (d.enc !== "nopass") p += "P:" + String(d.pw || "").replace(/([\\;,:"'])/g, "\\$1") + ";";
    if (d.hidden) p += "H:true;";
    return p + ";";
  }
  if (mode === "line") {
    var id = String(d.lineId || "").trim().replace(/^@/, "");
    if (!id) return "";
    return "https://line.me/R/ti/p/@" + id;
  }
  if (mode === "vcard") {
    if (!String(d.name || "").trim()) return "";
    var v = "BEGIN:VCARD\nVERSION:3.0\nFN:" + String(d.name).trim() + "\n";
    if (d.org) v += "ORG:" + String(d.org).trim() + "\n";
    if (d.tel) v += "TEL:" + String(d.tel).trim() + "\n";
    if (d.email) v += "EMAIL:" + String(d.email).trim() + "\n";
    return v + "END:VCARD";
  }
  return "";
}
var TB_WEAK_LIST = ["123456","password","qwerty","abc123","a123456","111111","000000","123123","12345678","123456789","12345","1234567","654321","888888","666666","qwertyuiop","1qaz2wsx","password1","admin","letmein","welcome","monkey","dragon","football","iloveyou","1234567890","aaaaaa","11111111","121212","7777777","555555","112233","passw0rd","p@ssw0rd","123321","5201314","00000000","qwe123","abc123456","a12345","1234qwer","qazwsx","1q2w3e","aa123456","woaini","123654","987654321","qwerty123","admin123","test123","0000000000"];
function tbPwCheck(pw){
  pw = String(pw || "");
  var problems = [];
  if (!pw) return { label: "—", bits: 0, problems: ["尚未輸入密碼"] };
  if (TB_WEAK_LIST.indexOf(pw.toLowerCase()) !== -1) problems.push("這組密碼在常見弱密碼清單裡，很多人都在用");
  if (pw.length < 8) problems.push("長度不到 8 個字元，太短了");
  if (/^\d+$/.test(pw)) problems.push("全部都是數字");
  if (/^(.)\1+$/.test(pw)) problems.push("全部都是同一個字元");
  if (/^(?:012|123|234|345|456|567|678|789|890|987|876|765|654|543|432|321|210)+/.test(pw)) problems.push("是連續數字");
  if (!/[A-Za-z]/.test(pw)) problems.push("沒有英文字母");
  else if (!/[A-Z]/.test(pw) || !/[a-z]/.test(pw)) problems.push("沒有大小寫混用");
  if (!/\d/.test(pw)) problems.push("沒有數字");
  if (!/[^A-Za-z0-9]/.test(pw)) problems.push("沒有符號");
  var pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/\d/.test(pw)) pool += 10;
  if (/[^A-Za-z0-9]/.test(pw)) pool += 32;
  var bits = Math.round(pw.length * Math.log2(pool || 2));
  var label;
  if (problems.length >= 3 || bits < 40) label = "弱";
  else if (problems.length >= 1 || bits < 70) label = "普通";
  else label = "強";
  return { label: label, bits: bits, problems: problems };
}
function tbWorkStatus(zone, now){
  var h = parseInt(new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", hour12: false }).format(now), 10);
  var d = new Intl.DateTimeFormat("en-US", { timeZone: zone, weekday: "short" }).format(now);
  if (d === "Sat" || d === "Sun") return "假日休息中";
  if (h >= 9 && h < 18) return "上班中";
  return "下班了";
}
function tbMarketStatus(now){
  var parts = {};
  new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Taipei", weekday: "short", hour: "numeric", minute: "numeric", hour12: false }).formatToParts(now).forEach(function(p){ parts[p.type] = p.value; });
  var wd = parts.weekday, h = parseInt(parts.hour, 10) % 24, m = parseInt(parts.minute, 10);
  var mins = h * 60 + m;
  var weekday = wd !== "Sat" && wd !== "Sun";
  var nyse = (weekday && mins >= 1290) || ((wd === "Tue" || wd === "Wed" || wd === "Thu" || wd === "Fri" || wd === "Sat") && mins < 240);
  return [
    { name: "台股", open: weekday && mins >= 540 && mins < 810, hours: "09:00–13:30（台北時間）" },
    { name: "日股", open: weekday && mins >= 480 && mins < 870, hours: "08:00–14:30（台北時間）" },
    { name: "美股", open: nyse, hours: "21:30–04:00（台北時間）" }
  ];
}
function tbWxVerdict(rain, uv, aqi){
  var reasons = [], goOut = true;
  if (rain != null && rain >= 70) { goOut = false; reasons.push("今日降雨機率 " + rain + "%，很高"); }
  else if (rain != null && rain >= 40) { reasons.push("今日降雨機率 " + rain + "%，出門記得帶傘"); }
  if (aqi != null && aqi > 150) { goOut = false; reasons.push("AQI " + Math.round(aqi) + "，空氣很差"); }
  else if (aqi != null && aqi > 100) { reasons.push("AQI " + Math.round(aqi) + "，敏感族群建議戴口罩"); }
  if (uv != null && uv >= 8) { reasons.push("紫外線指數 " + uv.toFixed(1) + "，非常高，記得防曬"); }
  else if (uv != null && uv >= 6) { reasons.push("紫外線指數 " + uv.toFixed(1) + "，偏高"); }
  var verdict;
  if (goOut && reasons.length === 0) verdict = "good";
  else if (goOut) verdict = "caution";
  else verdict = "stay";
  return { verdict: verdict, reasons: reasons };
}
function tbLuhnCheck(num){
  var s = String(num || "").replace(/[\s-]/g, "");
  if (!/^\d+$/.test(s) || s.length < 13) return false;
  var sum = 0, alt = false;
  for (var i = s.length - 1; i >= 0; i--) {
    var d = parseInt(s.charAt(i), 10);
    if (alt) { d *= 2; if (d > 9) d -= 9; }
    sum += d; alt = !alt;
  }
  return sum % 10 === 0;
}
function tbTwIdCheck(id){
  var LETTERS = { A:10,B:11,C:12,D:13,E:14,F:15,G:16,H:17,I:34,J:18,K:19,L:20,M:21,N:22,O:35,P:23,Q:24,R:25,S:26,T:27,U:28,V:29,W:32,X:30,Y:31,Z:33 };
  var m = String(id || "").toUpperCase().match(/^([A-Z])([12])(\d{8})$/);
  if (!m) return false;
  var code = LETTERS[m[1]];
  var digits = [Math.floor(code / 10), code % 10].concat((m[2] + m[3]).split("").map(function(x){ return +x; }));
  var weights = [1,9,8,7,6,5,4,3,2,1,1];
  var sum = 0;
  for (var i = 0; i < 11; i++) sum += digits[i] * weights[i];
  return sum % 10 === 0;
}
window.__tb = {
  ipClassify: tbIpClassify,
  speedVerdict: tbSpeedVerdict,
  urlSafety: tbUrlSafety,
  qrPayload: tbQrPayload,
  pwCheck: tbPwCheck,
  workStatus: tbWorkStatus,
  marketStatus: tbMarketStatus,
  wxVerdict: tbWxVerdict,
  luhnCheck: tbLuhnCheck,
  twIdCheck: tbTwIdCheck
};


"use strict";
/* ============ 01 匯率換算 (Currency-api + 6 項差異化功能) ============ */
INIT.fx = function(body){
  var FALLBACK_DATE = "2026-11-18";
  var FALLBACK_RATES = {
    USD: 1, TWD: 32.97406063, JPY: 159.29003817, CNY: 6.6662016, HKD: 7.84563248,
    EUR: 0.91080569, GBP: 0.75809074, KRW: 1332.96137679, AUD: 1.48774966, CAD: 1.4319452,
    SGD: 1.28979456, THB: 33.88928617, VND: 25687.00391491, PHP: 63.7283752, IDR: 18263.97004598,
    MYR: 4.12855848, CHF: 0.84135847, NZD: 1.82154105, INR: 93.32614706, AED: 3.6725,
    SEK: 10.14685484, NOK: 9.64536754, DKK: 6.80800729, PLN: 4.01203915, CZK: 22.19232701,
    HUF: 334.3089589, TRY: 50.43278606, ZAR: 16.96902142, BRL: 5.77828238, MXN: 18.45420564,
    RUB: 82.21723098
  };
  var RATE_DATE = FALLBACK_DATE;
  var RATES = Object.assign({}, FALLBACK_RATES);
  var NAMES = {
    TWD: "新台幣", USD: "美元", JPY: "日圓", CNY: "人民幣", HKD: "港幣",
    EUR: "歐元", GBP: "英鎊", KRW: "韓元", AUD: "澳幣", CAD: "加幣",
    SGD: "新加坡幣", THB: "泰銖", VND: "越南盾", PHP: "菲律賓披索", IDR: "印尼盾",
    MYR: "馬來西亞令吉", CHF: "瑞士法郎", NZD: "紐西蘭幣", INR: "印度盧比", AED: "阿聯酋迪拉姆",
    SEK: "瑞典克朗", NOK: "挪威克朗", DKK: "丹麥克朗", PLN: "波蘭茲羅提", CZK: "捷克克朗",
    HUF: "匈牙利福林", TRY: "土耳其里拉", ZAR: "南非蘭特", BRL: "巴西雷亞爾", MXN: "墨西哥披索",
    RUB: "俄羅斯盧布"
  };
  var ORDER = ["TWD","USD","JPY","CNY","HKD","EUR","GBP","KRW","THB","SGD","AUD","CAD","CHF","NZD","VND","PHP","IDR","MYR","INR","AED","SEK","NOK","DKK","PLN","CZK","HUF","TRY","ZAR","BRL","MXN","RUB"];
  var CARD_ORDER = ["USD","JPY","CNY","HKD","EUR","GBP","KRW","THB","SGD","AUD","CAD","CHF","VND","PHP","MYR","NZD"];
  var PRICE_ITEMS = [
    { name: "日本拉麵", cur: "JPY", price: 900 },
    { name: "日本咖啡", cur: "JPY", price: 450 },
    { name: "日本便利商店飯糰", cur: "JPY", price: 150 },
    { name: "韓國炸雞", cur: "KRW", price: 20000 },
    { name: "韓國咖啡", cur: "KRW", price: 4500 },
    { name: "美國漢堡", cur: "USD", price: 8 },
    { name: "美國咖啡", cur: "USD", price: 5 },
    { name: "香港菠蘿包", cur: "HKD", price: 12 }
  ];
  function opts(sel){
    return ORDER.map(function(c){
      return '<option value="' + c + '"' + (c === sel ? " selected" : "") + ">" + c + " " + NAMES[c] + "</option>";
    }).join("");
  }
  body.innerHTML =
    '<div class="row">' +
      '<div class="field" style="flex:1 1 120px"><label for="fxAmt">金額</label><input class="input" id="fxAmt" type="number" inputmode="decimal" min="0" step="any" value="1000"></div>' +
    "</div>" +
    '<div class="chips" id="fxChips">' +
      ["100","500","1000","5000","10000","100000"].map(function(v){ return '<button type="button" class="chip" data-amt="' + v + '">' + (+v).toLocaleString("zh-Hant") + "</button>"; }).join("") +
    "</div>" +
    '<div class="row" style="margin-top:10px;align-items:flex-end">' +
      '<div class="field" style="flex:1 1 130px"><label for="fxFrom">從</label><select class="select" id="fxFrom">' + opts("TWD") + "</select></div>" +
      '<button type="button" class="btn-ghost" id="fxSwap" aria-label="交換幣別" style="flex:0 0 auto"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3L4 7l4 4"/><path d="M4 7h16"/><path d="M16 21l4-4-4-4"/><path d="M20 17H4"/></svg></button>' +
      '<div class="field" style="flex:1 1 130px"><label for="fxTo">換成</label><select class="select" id="fxTo">' + opts("USD") + "</select></div>" +
    "</div>" +
    '<dl class="kv"><dt>換算結果</dt><dd id="fxResult" style="font-size:19px;font-weight:900">—</dd>' +
    '<dt>參考匯率</dt><dd id="fxRate">—</dd><dt>匯率日期</dt><dd id="fxDate">—</dd></dl>' +
    '<div class="status-line" id="fxStatus">等待匯率資料…</div>' +
    '<div class="row" style="margin-top:8px"><button type="button" class="btn-ghost" id="fxRefresh">重新整理匯率</button></div>' +
    '<div class="field" style="margin-top:14px"><label>熱門組合</label><div class="seg" id="fxPairs">' +
      [["USD","TWD"],["JPY","TWD"],["TWD","JPY"],["CNY","TWD"],["EUR","TWD"],["KRW","TWD"],["USD","JPY"]].map(function(p){
        return '<button type="button" data-from="' + p[0] + '" data-to="' + p[1] + '">' + NAMES[p[0]] + " → " + NAMES[p[1]] + "</button>";
      }).join("") +
    "</div></div>" +
    '<hr class="divider">' +
    '<h3 class="subhead">常用金額對照</h3>' +
    '<p class="note" id="fxLadderNote">—</p>' +
    '<table class="fx-table"><thead><tr><th id="fxLadderFromHead">金額</th><th id="fxLadderToHead">換算</th></tr></thead><tbody id="fxLadderBody"></tbody></table>' +
    '<hr class="divider">' +
    '<h3 class="subhead">各幣別對台幣匯率</h3>' +
    '<p class="note">以下為 <span class="num">1</span> 單位外幣可換多少新台幣。點任一張卡片，就把該幣別帶入換算器（換成台幣）。</p>' +
    '<div class="fx-cards" id="fxCards"></div>' +
    '<hr class="divider">' +
    '<h3 class="subhead">30 天匯率走勢</h3>' +
    '<p class="note" id="fxTrendNote">跟著上方換算器的幣別組合走。</p>' +
    '<canvas class="fx-trend" id="fxTrend" height="200" aria-label="30 天匯率走勢圖"></canvas>' +
    '<div class="fx-stats">' +
      '<div class="fx-stat"><div class="k">目前</div><div class="v" id="fxTrendNow">—</div></div>' +
      '<div class="fx-stat"><div class="k">30 天最高</div><div class="v" id="fxTrendHigh">—</div></div>' +
      '<div class="fx-stat"><div class="k">30 天最低</div><div class="v" id="fxTrendLow">—</div></div>' +
      '<div class="fx-stat"><div class="k">30 天漲跌</div><div class="v" id="fxTrendChg">—</div></div>' +
    "</div>" +
    '<div class="status-line" id="fxTrendStatus">走勢載入中…</div>' +
    '<hr class="divider">' +
    '<h3 class="subhead">目標匯率提醒</h3>' +
    '<p class="note">設一個想換的價位，打開這個工具就告訴你到了沒。</p>' +
    '<p class="note foot">提醒存在你的裝置上，只在開頁時檢查，不會主動推播通知。</p>' +
    '<div class="row" style="align-items:flex-end">' +
      '<div class="field" style="flex:1 1 160px"><label for="fxTargetRate" id="fxTargetLabel">目標匯率</label><input class="input" id="fxTargetRate" type="text" inputmode="decimal" autocomplete="off" placeholder="例如 31.5"></div>' +
      '<button type="button" class="btn" id="fxSaveTarget">設定提醒</button>' +
      '<button type="button" class="btn-ghost" id="fxClearTarget">清除</button>' +
    "</div>" +
    '<div class="verdict" id="fxTargetStatus">尚未設定目標匯率。</div>' +
    '<hr class="divider">' +
    '<h3 class="subhead">旅遊購物試算</h3>' +
    '<p class="note">在國外看到售價，先算台幣價，再加計信用卡海外手續費，結帳前心裡有底。</p>' +
    '<div class="row">' +
      '<div class="field" style="flex:1 1 140px"><label for="fxShopAmt">當地售價</label><input class="input" id="fxShopAmt" type="text" inputmode="decimal" autocomplete="off" value="1000"></div>' +
      '<div class="field" style="flex:1 1 130px"><label for="fxShopCur">幣別</label><select class="select" id="fxShopCur">' + opts("JPY") + "</select></div>" +
    "</div>" +
    '<div class="verdict" id="fxShopResult">—</div>' +
    '<p class="note"><b>小提醒：</b>在國外刷卡結帳時選「當地貨幣」，不要選台幣結帳（DCC），選台幣的話匯率會再差一截。</p>' +
    '<p class="note foot">以上以 <span class="num">1.5%</span> 海外交易手續費試算，實際依發卡銀行為準。</p>' +
    '<hr class="divider">' +
    '<h3 class="subhead">換匯比一比</h3>' +
    '<p class="note">同一筆錢，三種換法差多少：拿現鈔、刷卡、線上換匯比給你看。</p>' +
    '<div class="row">' +
      '<div class="field" style="flex:1 1 140px"><label for="fxCmpAmt">想換到的外幣金額</label><input class="input" id="fxCmpAmt" type="text" inputmode="decimal" autocomplete="off" value="10000"></div>' +
      '<div class="field" style="flex:1 1 130px"><label for="fxCmpCur">幣別</label><select class="select" id="fxCmpCur">' + opts("JPY") + "</select></div>" +
    "</div>" +
    '<table class="fx-table"><thead><tr><th>方式</th><th>要花台幣</th><th>與最划算差</th></tr></thead><tbody id="fxCmpBody"></tbody></table>' +
    '<p class="note foot">試算假設：現鈔價以即期匯率加 <span class="num">0.5%</span>、線上換匯加 <span class="num">0.1%</span>、刷卡加 <span class="num">1.5%</span> 海外手續費；實際以各銀行牌告與發卡銀行為準。</p>' +
    '<hr class="divider">' +
    '<h3 class="subhead">常用物價對照</h3>' +
    '<p class="note">一碗拉麵、一杯咖啡在當地是多少台幣？</p>' +
    '<p class="note foot">當地價是常見參考價，實際依店家為準，台幣價用最新匯率換算。</p>' +
    '<table class="fx-table"><thead><tr><th>品項</th><th>當地價</th><th>約台幣</th></tr></thead><tbody id="fxPriceBody"></tbody></table>' +
    '<hr class="divider">' +
    '<h3 class="subhead">旅行分帳</h3>' +
    '<p class="note">一筆錢幾個人分，每人出多少，一次算好。</p>' +
    '<div class="row">' +
      '<div class="field" style="flex:1 1 120px"><label for="fxSplitTotal">總金額</label><input class="input" id="fxSplitTotal" type="text" inputmode="decimal" autocomplete="off" value="5000"></div>' +
      '<div class="field" style="flex:1 1 110px"><label for="fxSplitCur">幣別</label><select class="select" id="fxSplitCur">' + opts("JPY") + "</select></div>" +
      '<div class="field" style="flex:1 1 80px"><label for="fxSplitPeople">人數</label><input class="input" id="fxSplitPeople" type="text" inputmode="numeric" autocomplete="off" value="2"></div>' +
    "</div>" +
    '<div class="verdict" id="fxSplitResult">—</div>' +
    '<details class="note-details"><summary>資料來源與匯率說明</summary>' +
    '<p class="note foot">資料來源：Currency API（fawazahmed0，經 jsDelivr 提供），備援 Frankfurter（歐洲央行）。</p>' +
    '<p class="note foot">此為市場參考匯率，銀行買賣與信用卡結匯會另有價差與手續費，實際金額以交易當下為準。</p></details>';

  var amt = $("#fxAmt", body), from = $("#fxFrom", body), to = $("#fxTo", body),
      result = $("#fxResult", body), rateEl = $("#fxRate", body), dateEl = $("#fxDate", body),
      status = $("#fxStatus", body), refreshBtn = $("#fxRefresh", body);

  function decimalsFor(code, value){
    var zeroDec = { JPY: 1, KRW: 1, VND: 1, IDR: 1, HUF: 1, TWD: 1 };
    if (Math.abs(value) >= 1000) return zeroDec[code] ? 0 : 2;
    if (Math.abs(value) >= 1) return 2;
    if (Math.abs(value) >= 0.01) return 4;
    return 6;
  }
  function fmt(code, value){
    var d = decimalsFor(code, value);
    return value.toLocaleString("zh-Hant", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function fmtRate(value){
    if (value >= 100) return value.toLocaleString("zh-Hant", { maximumFractionDigits: 2 });
    if (value >= 1) return value.toLocaleString("zh-Hant", { maximumFractionDigits: 4 });
    return value.toLocaleString("zh-Hant", { maximumFractionDigits: 6 });
  }
  function fmtDateZh(d){
    var p = String(d).split("-");
    return p.length === 3 ? (parseInt(p[0], 10) + " 年 " + parseInt(p[1], 10) + " 月 " + parseInt(p[2], 10) + " 日") : String(d);
  }
  function convert(amount, f, t){ return amount / RATES[f] * RATES[t]; }

  function render(){
    var f = from.value, t = to.value;
    var a = parseFloat(amt.value);
    if (isNaN(a) || a < 0) { result.textContent = "—"; rateEl.textContent = "—"; dateEl.textContent = fmtDateZh(RATE_DATE); return; }
    if (f === t) {
      result.textContent = fmt(f, a) + " " + t;
      rateEl.textContent = "1 " + f + " = 1 " + t;
      dateEl.textContent = fmtDateZh(RATE_DATE);
    } else {
      var out = convert(a, f, t);
      result.textContent = fmt(t, out) + " " + t;
      rateEl.textContent = "1 " + f + " = " + fmtRate(convert(1, f, t)) + " " + t + "（1 " + t + " = " + fmtRate(convert(1, t, f)) + " " + f + "）";
      dateEl.textContent = fmtDateZh(RATE_DATE);
    }
    $("#fxLadderNote", body).textContent = NAMES[f] + "（" + f + "）換" + NAMES[t] + "（" + t + "）的常用金額。";
    $("#fxLadderFromHead", body).textContent = f + " " + NAMES[f];
    $("#fxLadderToHead", body).textContent = t + " " + NAMES[t];
    var steps = [1, 10, 50, 100, 500, 1000, 5000, 10000, 50000, 100000];
    $("#fxLadderBody", body).innerHTML = steps.map(function(s){
      return "<tr><td>" + fmt(f, s) + "</td><td>" + fmt(t, convert(s, f, t)) + "</td></tr>";
    }).join("");
    renderPrices();
    checkTarget();
  }

  var cardsEl = $("#fxCards", body);
  function buildCards(){
    cardsEl.innerHTML = "";
    CARD_ORDER.forEach(function(code){
      var perTwd = RATES.TWD / RATES[code];
      var btn = ce("button", "fx-card");
      btn.type = "button";
      btn.setAttribute("aria-label", "用 " + NAMES[code] + " 換台幣");
      btn.innerHTML = '<span class="code">' + code + '</span><span class="meta"><span class="name">' + NAMES[code] + '</span><span class="val">1 ' + code + " = " + fmtRate(perTwd) + " TWD</span></span>";
      btn.addEventListener("click", function(){
        from.value = code; to.value = "TWD"; render(); loadTrend();
      });
      cardsEl.appendChild(btn);
    });
  }

  function setRateStatus(kind, dateStr, sourceNote){
    dateEl.textContent = fmtDateZh(dateStr);
    if (kind === "ok") {
      setStatus(status, "匯率已更新至 " + fmtDateZh(dateStr) + "（" + (sourceNote || "") + "）。", "ok");
    } else if (kind === "loading") {
      setStatus(status, "正在抓取最新匯率…");
    } else {
      setStatus(status, "抓取失敗，目前顯示 " + fmtDateZh(dateStr) + " 的備份匯率，請按「重新整理匯率」再試。", "err");
    }
  }
  function applyRates(ratesObj, dateStr){
    var updated = 0;
    ORDER.forEach(function(code){
      var v = ratesObj[code.toLowerCase()];
      if (typeof v !== "number") v = ratesObj[code];
      if (typeof v === "number" && isFinite(v) && v > 0) { RATES[code] = v; updated++; }
    });
    if (updated > 0) { RATE_DATE = dateStr; render(); buildCards(); return true; }
    return false;
  }
  function loadRates(){
    setRateStatus("loading", RATE_DATE);
    refreshBtn.disabled = true;
    refreshBtn.textContent = "抓取中…";
    fetchJSON("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json", 15000)
      .then(function(data){
        if (data && data.usd && data.date && applyRates(data.usd, data.date)) {
          setRateStatus("ok", data.date, "來源：Currency API");
          return;
        }
        throw new Error("Currency API 回應不完整");
      })
      .catch(function(){
        return fetchJSON("https://api.frankfurter.dev/v1/latest?base=USD", 15000)
          .then(function(data2){
            if (data2 && data2.rates && data2.date && applyRates(data2.rates, data2.date)) {
              setRateStatus("ok", data2.date, "來源：Frankfurter／歐洲央行");
              return;
            }
            throw new Error("Frankfurter 回應不完整");
          })
          .catch(function(){
            RATES = Object.assign({}, FALLBACK_RATES);
            RATE_DATE = FALLBACK_DATE;
            render(); buildCards();
            setRateStatus("fallback", FALLBACK_DATE);
          });
      })
      .then(function(){
        refreshBtn.disabled = false;
        refreshBtn.textContent = "重新整理匯率";
      });
  }
  refreshBtn.addEventListener("click", loadRates);

  /* --- 30 天走勢圖 --- */
  var trendCache = {}, trendRun = 0;
  function drawTrend(pts, f, t){
    var cv = $("#fxTrend", body);
    var ctx = null;
    try { ctx = cv.getContext("2d"); } catch(e){ ctx = null; }
    var rates = pts.map(function(p){ return p.rate; });
    var min = Math.min.apply(null, rates), max = Math.max.apply(null, rates);
    if (max === min) max = min + 0.000001;
    var now = pts[pts.length - 1].rate, first = pts[0].rate;
    var chg = (now - first) / first * 100;
    $("#fxTrendNow", body).textContent = fmtRate(now) + " " + t;
    $("#fxTrendHigh", body).textContent = fmtRate(max) + " " + t;
    $("#fxTrendLow", body).textContent = fmtRate(min) + " " + t;
    var chgEl = $("#fxTrendChg", body);
    chgEl.textContent = (chg >= 0 ? "+" : "") + chg.toFixed(2) + "%";
    chgEl.className = "v " + (chg >= 0 ? "up" : "down");
    $("#fxTrendStatus", body).textContent = "資料區間 " + pts[0].date + " 至 " + pts[pts.length - 1].date + "（共 " + pts.length + " 天），來源 Currency API。";
    if (!ctx) return;
    try {
      var dpr = window.devicePixelRatio || 1;
      var W = cv.clientWidth || 600, H = 200;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      var padL = 8, padR = 8, padT = 14, padB = 22;
      var X = function(i){ return padL + (W - padL - padR) * (pts.length === 1 ? 0 : i / (pts.length - 1)); };
      var Y = function(v){ return padT + (H - padT - padB) * (1 - (v - min) / (max - min)); };
      ctx.strokeStyle = "rgba(127,127,127,.25)"; ctx.fillStyle = "#7d8a81";
      ctx.font = "11px sans-serif"; ctx.lineWidth = 1;
      [min, (min + max) / 2, max].forEach(function(v){
        ctx.beginPath(); ctx.moveTo(padL, Y(v)); ctx.lineTo(W - padR, Y(v)); ctx.stroke();
        ctx.fillText(fmtRate(v), padL + 2, Y(v) - 3);
      });
      ctx.beginPath();
      pts.forEach(function(p, i){ if (i === 0) ctx.moveTo(X(i), Y(p.rate)); else ctx.lineTo(X(i), Y(p.rate)); });
      ctx.strokeStyle = "#0F766E"; ctx.lineWidth = 2; ctx.stroke();
      ctx.lineTo(X(pts.length - 1), H - padB); ctx.lineTo(X(0), H - padB); ctx.closePath();
      ctx.fillStyle = "rgba(15,118,110,.12)"; ctx.fill();
      ctx.beginPath(); ctx.arc(X(pts.length - 1), Y(pts[pts.length - 1].rate), 4, 0, Math.PI * 2);
      ctx.fillStyle = "#0F766E"; ctx.fill();
      ctx.fillStyle = "#7d8a81";
      ctx.fillText(pts[0].date.slice(5), padL, H - 6);
      var endLabel = pts[pts.length - 1].date.slice(5);
      ctx.fillText(endLabel, W - padR - ctx.measureText(endLabel).width, H - 6);
    } catch(e){ /* 走勢圖繪製失敗不影響換算 */ }
  }
  function loadTrend(){
    var f = from.value, t = to.value;
    var key = f + "-" + t;
    $("#fxTrendNote", body).textContent = "跟著上方換算器的幣別組合走：現在看的是" + NAMES[f] + "換" + NAMES[t] + "的走勢。";
    if (trendCache[key]) { drawTrend(trendCache[key], f, t); return; }
    var myRun = ++trendRun;
    $("#fxTrendStatus", body).textContent = "走勢載入中…";
    var dates = [];
    var today = new Date();
    for (var i = 29; i >= 0; i--) {
      var d = new Date(today); d.setDate(d.getDate() - i);
      dates.push(d.toISOString().slice(0, 10));
    }
    Promise.allSettled(dates.map(function(dt){
      return fetch("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@" + dt + "/v1/currencies/usd.min.json", { cache: "no-store" })
        .then(function(r){ if (!r.ok) throw new Error(dt); return r.json(); });
    })).then(function(results){
      if (myRun !== trendRun) return;
      var pts = [];
      results.forEach(function(res){
        if (res.status !== "fulfilled") return;
        var data = res.value;
        if (!data || !data.usd || !data.date) return;
        var a = f === "USD" ? 1 : data.usd[f.toLowerCase()];
        var b = t === "USD" ? 1 : data.usd[t.toLowerCase()];
        if (typeof a !== "number" || typeof b !== "number" || a <= 0) return;
        pts.push({ date: data.date, rate: b / a });
      });
      pts.sort(function(x, y){ return x.date < y.date ? -1 : 1; });
      if (pts.length < 2) {
        $("#fxTrendStatus", body).textContent = "走勢資料抓取失敗，請按上方「重新整理匯率」再試一次。";
        return;
      }
      trendCache[key] = pts;
      drawTrend(pts, f, t);
    });
  }

  /* --- 目標匯率提醒 --- */
  function targetKey(f, t){ return "huilu-target-" + f + "-" + t; }
  function checkTarget(){
    var f = from.value, t = to.value;
    $("#fxTargetLabel", body).textContent = "當 1 " + NAMES[f] + "跌到多少" + NAMES[t] + "以下，提醒我";
    var el = $("#fxTargetStatus", body);
    var saved = null;
    try { saved = localStorage.getItem(targetKey(f, t)); } catch(e){ saved = null; }
    if (saved === null || saved === "") {
      el.className = "verdict";
      el.textContent = "尚未設定目標匯率。";
      return;
    }
    var target = parseFloat(saved);
    var now = convert(1, f, t);
    if (isNaN(target) || target <= 0) {
      el.className = "verdict";
      el.textContent = "尚未設定目標匯率。";
      return;
    }
    if (now <= target) {
      el.className = "verdict";
      el.innerHTML = "<b>到了！</b>目前 1 " + NAMES[f] + " = " + fmtRate(now) + " " + NAMES[t] + "，已經低於目標 " + fmtRate(target) + "，現在換最划算。";
    } else {
      var diff = now - target;
      el.className = "verdict";
      el.innerHTML = "還沒到：目前 1 " + NAMES[f] + " = " + fmtRate(now) + " " + NAMES[t] + "，距離目標 " + fmtRate(target) + " 還差 " + fmtRate(diff) + "（約 " + (diff / now * 100).toFixed(1) + "%）。";
    }
  }
  $("#fxSaveTarget", body).addEventListener("click", function(){
    var v = parseFloat(String($("#fxTargetRate", body).value).replace(/[^0-9.]/g, ""));
    if (isNaN(v) || v <= 0) {
      $("#fxTargetStatus", body).textContent = "請先輸一個大於 0 的目標匯率。";
      return;
    }
    try { localStorage.setItem(targetKey(from.value, to.value), String(v)); } catch(e){}
    checkTarget();
  });
  $("#fxClearTarget", body).addEventListener("click", function(){
    try { localStorage.removeItem(targetKey(from.value, to.value)); } catch(e){}
    $("#fxTargetRate", body).value = "";
    checkTarget();
  });

  /* --- 旅遊購物試算 --- */
  function renderShop(){
    var amtV = parseFloat(String($("#fxShopAmt", body).value).replace(/[^0-9.]/g, "")) || 0;
    var cur = $("#fxShopCur", body).value;
    var twd = convert(amtV, cur, "TWD");
    var card = twd * 1.015;
    $("#fxShopResult", body).innerHTML =
      "<b>" + fmt(cur, amtV) + " " + NAMES[cur] + "</b> 約 <b>NT$ " + fmt("TWD", twd) + "</b>；刷卡加 1.5% 手續費後約 <b>NT$ " + fmt("TWD", card) + "</b>。";
  }
  $("#fxShopAmt", body).addEventListener("input", renderShop);
  $("#fxShopCur", body).addEventListener("change", renderShop);

  /* --- 換匯比一比 --- */
  function renderCompare(){
    var amtV = parseFloat(String($("#fxCmpAmt", body).value).replace(/[^0-9.]/g, "")) || 0;
    var cur = $("#fxCmpCur", body).value;
    var base = convert(amtV, cur, "TWD");
    var rows = [
      { name: "線上換匯", v: base * 1.001 },
      { name: "拿現鈔", v: base * 1.005 },
      { name: "刷卡", v: base * 1.015 }
    ];
    rows.sort(function(a, b){ return a.v - b.v; });
    var best = rows[0].v;
    $("#fxCmpBody", body).innerHTML = rows.map(function(r){
      return "<tr><td>" + r.name + '</td><td class="' + (r.v === best ? "best" : "") + '">NT$ ' + fmt("TWD", r.v) + "</td><td>" + (r.v === best ? "最划算" : "+NT$ " + fmt("TWD", r.v - best)) + "</td></tr>";
    }).join("");
  }
  $("#fxCmpAmt", body).addEventListener("input", renderCompare);
  $("#fxCmpCur", body).addEventListener("change", renderCompare);

  /* --- 常用物價對照 --- */
  function renderPrices(){
    $("#fxPriceBody", body).innerHTML = PRICE_ITEMS.map(function(it){
      return "<tr><td>" + it.name + "</td><td>" + fmt(it.cur, it.price) + " " + it.cur + "</td><td>NT$ " + fmt("TWD", convert(it.price, it.cur, "TWD")) + "</td></tr>";
    }).join("");
  }

  /* --- 旅行分帳 --- */
  function renderSplit(){
    var total = parseFloat(String($("#fxSplitTotal", body).value).replace(/[^0-9.]/g, "")) || 0;
    var n = parseInt(String($("#fxSplitPeople", body).value).replace(/[^0-9]/g, ""), 10) || 0;
    var cur = $("#fxSplitCur", body).value;
    var el = $("#fxSplitResult", body);
    if (n <= 0) { el.textContent = "人數至少要 1 人。"; return; }
    var each = total / n;
    el.innerHTML = "<b>" + n + " 人分，每人 " + fmt(cur, each) + " " + NAMES[cur] + "</b>（約 NT$ " + fmt("TWD", convert(each, cur, "TWD")) + "）。";
  }
  ["fxSplitTotal","fxSplitCur","fxSplitPeople"].forEach(function(id){
    document.getElementById(id).addEventListener("input", renderSplit);
    document.getElementById(id).addEventListener("change", renderSplit);
  });

  /* --- 事件綁定 --- */
  [amt, from, to].forEach(function(el){
    el.addEventListener("input", render);
    el.addEventListener("change", render);
  });
  $("#fxSwap", body).addEventListener("click", function(){
    var v = from.value; from.value = to.value; to.value = v; render(); loadTrend();
  });
  $("#fxChips", body).querySelectorAll("button").forEach(function(b){
    b.addEventListener("click", function(){ amt.value = b.dataset.amt; render(); });
  });
  $("#fxPairs", body).querySelectorAll("button").forEach(function(b){
    b.addEventListener("click", function(){
      from.value = b.dataset.from; to.value = b.dataset.to; render(); loadTrend();
    });
  });
  from.addEventListener("change", loadTrend);
  to.addEventListener("change", loadTrend);

  render();
  buildCards();
  renderShop(); renderCompare(); renderSplit();
  loadRates();
  loadTrend();
};

/* ============ 02 IP 查詢 + MAC 廠商查詢 ============ */
INIT.ip = function(body){
  body.innerHTML =
    '<div class="row"><button type="button" class="btn" id="ipBtn">查詢我的 IP</button></div>' +
    '<dl class="kv" id="ipKv" style="display:none"></dl>' +
    '<div class="verdict" id="ipVerdict" style="display:none"></div>' +
    '<div class="status-line" id="ipStatus">正在定位網路節點…</div>' +
    '<p class="note foot">✓ 僅顯示公開網路資料，不會儲存查詢紀錄。</p>' +
    '<hr class="divider">' +
    '<h3 class="subhead">MAC 廠商查詢</h3>' +
    '<div class="row">' +
      '<div class="field" style="flex:1 1 180px"><label for="macInput">MAC 位址</label><input class="input mono" id="macInput" type="text" placeholder="例如 00:50:56:C0:00:01" autocomplete="off" spellcheck="false"></div>' +
      '<button type="button" class="btn" id="macBtn" style="align-self:flex-end">查詢廠商</button>' +
    "</div>" +
    '<dl class="kv" id="macKv" style="display:none"></dl>' +
    '<div class="status-line" id="macStatus"></div>' +
    '<p class="note">基於瀏覽器隱私限制，網站無法透過 IP 自動取得裝置 MAC，需手動貼上。</p>' +
    '<p class="note foot">廠商資料來自 Wireshark OUI 資料庫，首次查詢需下載約 <span class="num">3 MB</span> 資料。</p>';

  var kv = $("#ipKv", body), status = $("#ipStatus", body);
  function load(){
    kv.style.display = "none";
    $("#ipVerdict", body).style.display = "none";
    setStatus(status, "正在定位網路節點…");
    fetchJSON("https://ipwho.is/")
      .then(function(j){
        if (!j || j.success === false || !j.ip) throw new Error("bad");
        var c = j.connection || {}, tz = j.timezone || {};
        var rows = [
          ["IP 位址", j.ip + (j.type ? "（" + j.type + "）" : "")],
          ["國家 / 地區", [j.country, j.region, j.city].filter(Boolean).join(" · ")],
          ["經緯度", (j.latitude != null && j.longitude != null) ? j.latitude.toFixed(4) + ", " + j.longitude.toFixed(4) : "—"],
          ["網路供應商", c.isp || c.org || "—"],
          ["組織", c.org || "—"],
          ["ASN", c.asn ? "AS" + c.asn : "—"],
          ["時區", tz.id ? tz.id + (tz.utc ? "（" + tz.utc + "）" : "") : "—"]
        ];
        kv.innerHTML = rows.map(function(r){ return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("");
        kv.style.display = "";
        var vEl = $("#ipVerdict", body);
        var cls = tbIpClassify((c.isp || "") + " " + (c.org || ""));
        vEl.style.display = "";
        if (cls.type === "dc") {
          vEl.className = "verdict warn";
          vEl.innerHTML = "<b>結論：這是機房 IP</b>（供應商含有「" + esc(cls.hit) + "」）<div class=\"v-sub\">機房 IP 常被網站、串流平台或遊戲認成自動化流量而擋下；一般家用上網不會是這種 IP。這是關鍵字推測，僅供參考。</div>";
        } else {
          vEl.className = "verdict";
          vEl.innerHTML = "<b>結論：這看起來是住宅／行動 IP</b><div class=\"v-sub\">供應商不像常見機房業者，一般網站不會特別擋。這是關鍵字推測，僅供參考。</div>";
        }
        setStatus(status, "查詢完成。", "ok");
      })
      .catch(function(){ setStatus(status, "IP 資料暫時無法取得，請稍後再試。", "err"); });
  }
  $("#ipBtn", body).addEventListener("click", load);
  load();

  /* --- MAC: lazy-load Wireshark OUI database --- */
  var ouiMap = null, ouiLoading = null;
  function loadOui(){
    if (ouiMap) return Promise.resolve(ouiMap);
    if (ouiLoading) return ouiLoading;
    ouiLoading = fetch("https://www.wireshark.org/download/automated/data/manuf")
      .then(function(r){ if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
      .then(function(text){
        var map = {};
        text.split("\n").forEach(function(line){
          if (!line || line.charAt(0) === "#") return;
          var parts = line.split("\t");
          if (parts.length < 2) return;
          var prefix = parts[0].split("/")[0].replace(/[^0-9A-Fa-f]/g, "").toUpperCase();
          var vendor = (parts[2] || parts[1] || "").trim();
          if (prefix.length >= 6 && vendor) map[prefix] = vendor;
        });
        ouiMap = map;
        return map;
      });
    return ouiLoading;
  }
  var macKv = $("#macKv", body), macStatus = $("#macStatus", body);
  function lookupMac(){
    var raw = $("#macInput", body).value.trim();
    var hex = raw.replace(/[^0-9A-Fa-f]/g, "").toUpperCase();
    macKv.style.display = "none";
    if (hex.length < 6) { setStatus(macStatus, "請先輸入至少前 3 組（6 個十六進位字元）的 MAC 位址。", "err"); return; }
    if (!/^[0-9A-F]{6,12}$/.test(hex)) { setStatus(macStatus, "MAC 位址格式不正確。", "err"); return; }
    setStatus(macStatus, ouiMap ? "查詢中…" : "下載廠商資料庫中（約 3 MB，僅第一次）…");
    loadOui().then(function(map){
      var vendor = null, matched = "";
      [9, 7, 6].forEach(function(len){
        if (!vendor && hex.length >= len && map[hex.slice(0, len)]) {
          vendor = map[hex.slice(0, len)]; matched = hex.slice(0, len);
        }
      });
      var firstOctet = parseInt(hex.slice(0, 2), 16);
      var rows = [
        ["MAC 位址", hex.replace(/(.{2})(?=.)/g, "$1:")],
        ["OUI 前綴", matched ? matched.replace(/(.{2})(?=.)/g, "$1:") : hex.slice(0, 6).replace(/(.{2})(?=.)/g, "$1:")],
        ["製造廠商", vendor || "查無登記資料"]
      ];
      if (firstOctet & 2) rows.push(["位址類型", "本地管理位址（可能是手機/電腦的隨機 MAC）"]);
      else if (firstOctet & 1) rows.push(["位址類型", "群播位址"]);
      macKv.innerHTML = rows.map(function(r){ return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("");
      macKv.style.display = "";
      setStatus(macStatus, vendor ? "查詢完成。" : "這個前綴沒有登記廠商，或屬於隨機產生的 MAC。", vendor ? "ok" : "");
    }).catch(function(){
      ouiLoading = null;
      setStatus(macStatus, "廠商資料庫下載失敗，請檢查網路後再試。", "err");
    });
  }
  $("#macBtn", body).addEventListener("click", lookupMac);
  $("#macInput", body).addEventListener("keydown", function(e){ if (e.key === "Enter") lookupMac(); });
};

/* ============ 03 網速測試 (Cloudflare) ============ */
INIT.speed = function(body){
  body.innerHTML =
    '<div class="stats">' +
      '<div class="stat"><span>↓ 下載</span><strong id="spDown">—<small>Mbps</small></strong></div>' +
      '<div class="stat"><span>↑ 上傳</span><strong id="spUp">—<small>Mbps</small></strong></div>' +
      '<div class="stat"><span>◎ Ping</span><strong id="spPing">—<small>ms</small></strong></div>' +
      '<div class="stat"><span>⊘ 丟包率</span><strong id="spLoss">—<small>%</small></strong></div>' +
    "</div>" +
    '<p class="note" style="margin:0">抖動 <b id="spJitter">—</b> · 測試節點 <b>Cloudflare Edge</b></p>' +
    '<div class="progress"><i id="spBar"></i></div>' +
    '<div class="row" style="margin-top:12px;align-items:center">' +
      '<button type="button" class="btn" id="spBtn">開始測試</button>' +
      '<span class="status-line" id="spStatus" style="margin-top:0;flex:1">準備就緒</span>' +
    "</div>" +
    '<p class="note">測試約使用 <span class="num">12 MB</span> 流量。</p>' +
    '<p class="note foot">丟包率為 <span class="num">10 次</span> HTTP 探測的失敗比例估算，不等同專用 UDP 丟包診斷；結果會受 Wi-Fi、裝置與當下網路負載影響。</p>' +
    '<hr class="divider">' +
    '<h3 class="subhead">台灣節點延遲</h3>' +
    '<div class="recs" id="spTw"></div>' +
    '<div class="verdict" id="spVerdict" style="display:none"></div>';

  var downEl = $("#spDown", body), upEl = $("#spUp", body), pingEl = $("#spPing", body),
      lossEl = $("#spLoss", body), jitterEl = $("#spJitter", body),
      bar = $("#spBar", body), status = $("#spStatus", body), btn = $("#spBtn", body);
  var BASE = "https://speed.cloudflare.com";
  var running = false;
  var downMbps = null, upMbps = null;
  var TW_NODES = [
    ["Google 台灣", "https://www.google.com.tw/"],
    ["中華電信 HiNet", "https://www.hinet.net/"],
    ["Cloudflare DNS", "https://1.1.1.1/"],
    ["GitHub", "https://github.com/"]
  ];
  function pingOnce(url){
    var t0 = performance.now();
    return fetch(url, { mode: "no-cors", cache: "no-store" })
      .then(function(){ return Math.round(performance.now() - t0); })
      .catch(function(){ return null; });
  }
  function pingTaiwan(){
    var box = $("#spTw", body);
    box.innerHTML = '<div class="rec"><span>測量台灣節點延遲中…</span></div>';
    var jobs = TW_NODES.map(function(n){
      return pingOnce(n[1]).then(function(ms){ return { name: n[0], ms: ms }; });
    });
    return Promise.all(jobs).then(function(list){
      box.innerHTML = list.map(function(r){
        return '<div class="rec"><b>' + esc(r.name) + '</b><span class="data">' + (r.ms == null ? "測不到（可能被擋）" : r.ms + " ms") + "</span></div>";
      }).join("");
      renderVerdict();
    });
  }
  function renderVerdict(){
    var vEl = $("#spVerdict", body);
    if (downMbps == null && upMbps == null) return;
    var v = tbSpeedVerdict(downMbps, upMbps);
    vEl.style.display = "";
    vEl.className = "verdict" + (v.good ? "" : " warn");
    vEl.innerHTML = "<b>結論：" + (v.good ? "這個速度看片、直播都夠用" : "速度不太夠，建議看下方建議") + "</b><div class=\"v-sub\">" + v.lines.join("<br>") + "</div>";
  }
  function setStat(el, val, unit){ el.innerHTML = val + "<small>" + unit + "</small>"; }
  function fmtMbps(v){ return v >= 100 ? Math.round(v).toString() : v.toFixed(1); }

  function probe(){
    var t0 = performance.now();
    return fetch(BASE + "/__down?bytes=0&r=" + Math.random(), { cache: "no-store" })
      .then(function(r){ if (!r.ok) throw new Error(); return r.arrayBuffer(); })
      .then(function(){ return performance.now() - t0; });
  }
  function download(bytes, onProgress){
    var t0 = performance.now(), loaded = 0;
    return fetch(BASE + "/__down?bytes=" + bytes + "&r=" + Math.random(), { cache: "no-store" })
      .then(function(r){
        if (!r.ok || !r.body) throw new Error("down");
        var reader = r.body.getReader();
        function pump(){
          return reader.read().then(function(res){
            if (res.done) return;
            loaded += res.value.byteLength;
            if (onProgress) onProgress(loaded, performance.now() - t0);
            return pump();
          });
        }
        return pump();
      })
      .then(function(){ return { bytes: bytes, ms: performance.now() - t0 }; });
  }
  function upload(bytes){
    var data = new Uint8Array(bytes);
    var t0 = performance.now();
    return fetch(BASE + "/__up?r=" + Math.random(), { method: "POST", body: data, cache: "no-store" })
      .then(function(r){ if (!r.ok) throw new Error("up"); return { bytes: bytes, ms: performance.now() - t0 }; });
  }

  function run(){
    if (running) return;
    running = true;
    btn.disabled = true;
    downMbps = null; upMbps = null;
    $("#spVerdict", body).style.display = "none";
    $("#spTw", body).innerHTML = "";
    setStat(downEl, "—", "Mbps"); setStat(upEl, "—", "Mbps");
    setStat(pingEl, "—", "ms"); setStat(lossEl, "—", "%");
    jitterEl.textContent = "—";
    bar.style.width = "2%";

    /* Phase 1: latency probes x10 */
    setStatus(status, "測量延遲與丟包（10 次探測）…");
    var times = [], fails = 0, chain = Promise.resolve();
    for (var i = 0; i < 10; i++) {
      (function(){
        chain = chain.then(function(){
          return probe().then(function(ms){ times.push(ms); })
            .catch(function(){ fails++; })
            .then(function(){ bar.style.width = (4 + (times.length + fails) * 1.2) + "%"; });
        });
      })();
    }
    chain.then(function(){
      if (times.length) {
        times.sort(function(a, b){ return a - b; });
        var median = times[Math.floor(times.length / 2)];
        setStat(pingEl, Math.round(median).toString(), "ms");
        var diffs = [];
        for (var k = 1; k < times.length; k++) diffs.push(Math.abs(times[k] - times[k - 1]));
        var jit = diffs.length ? diffs.reduce(function(a, b){ return a + b; }, 0) / diffs.length : 0;
        jitterEl.textContent = jit.toFixed(1) + " ms";
      }
      setStat(lossEl, Math.round(fails / 10 * 100).toString(), "%");

      /* Phase 2: download */
      setStatus(status, "測量下載速度…");
      return download(1000000).then(function(){
        bar.style.width = "30%";
        return download(10000000, function(loaded, ms){
          if (ms > 200 && loaded > 0) setStat(downEl, fmtMbps(loaded * 8 / (ms / 1000) / 1e6), "Mbps");
          bar.style.width = (30 + Math.min(38, loaded / 10000000 * 38)) + "%";
        });
      }).then(function(res){
        downMbps = res.bytes * 8 / (res.ms / 1000) / 1e6;
        setStat(downEl, fmtMbps(downMbps), "Mbps");
        bar.style.width = "70%";

        /* Phase 3: upload */
        setStatus(status, "測量上傳速度…");
        return upload(100000).then(function(){
          return upload(1000000);
        }).then(function(res2){
          upMbps = res2.bytes * 8 / (res2.ms / 1000) / 1e6;
          setStat(upEl, fmtMbps(upMbps), "Mbps");
          bar.style.width = "100%";
          setStatus(status, "測試完成。", "ok");
          pingTaiwan();
        });
      });
    }).catch(function(){
      setStatus(status, "測試中斷：無法連線到 Cloudflare 測速節點，請稍後再試。", "err");
    }).then(function(){
      running = false;
      btn.disabled = false;
      btn.textContent = "重新測試";
    });
  }
  btn.addEventListener("click", run);
};


"use strict";
/* ============ 04 DNS 與網域 SSL：DNS 查詢 (Google Public DNS) ============ */
function initDnsTool(body){
  body.innerHTML =
    '<div class="row">' +
      '<div class="field" style="flex:1 1 180px"><label for="dnsName">網域名稱</label><input class="input" id="dnsName" type="text" placeholder="例如 example.com" autocomplete="off" spellcheck="false"></div>' +
      '<button type="button" class="btn" id="dnsBtn" style="align-self:flex-end">查詢</button>' +
    "</div>" +
    '<div class="field" style="margin-top:12px"><label>紀錄類型</label><div class="seg" id="dnsTypes"></div></div>' +
    '<div class="status-line" id="dnsStatus"></div>' +
    '<div class="recs" id="dnsRecs"></div>' +
    '<hr class="divider">' +
    '<h3 class="subhead">掛站相容性檢查</h3>' +
    '<div class="verdict" id="dnsCompat" style="display:none"></div>' +
    '<p class="note foot">資料：Google Public DNS · 隱私模式不傳送用戶子網（ECS）。</p>';

  var TYPES = ["A","AAAA","CNAME","MX","NS","TXT","SOA","CAA"];
  var TYPE_NUM = { A:1, NS:2, CNAME:5, SOA:6, MX:15, TXT:16, AAAA:28, CAA:257 };
  var cur = "A";
  var seg = $("#dnsTypes", body), recs = $("#dnsRecs", body), status = $("#dnsStatus", body);
  TYPES.forEach(function(t){
    var b = ce("button", t === cur ? "active" : "", t);
    b.type = "button";
    b.addEventListener("click", function(){
      cur = t;
      seg.querySelectorAll("button").forEach(function(x){ x.classList.toggle("active", x === b); });
      if ($("#dnsName", body).value.trim()) query();
    });
    seg.appendChild(b);
  });
  function query(){
    var name = $("#dnsName", body).value.trim().replace(/\.$/, "");
    recs.innerHTML = "";
    $("#dnsCompat", body).style.display = "none";
    if (!name) { setStatus(status, "請先輸入網域名稱。", "err"); return; }
    setStatus(status, "查詢中…");
    fetchJSON("https://dns.google/resolve?name=" + encodeURIComponent(name) + "&type=" + cur + "&do=1")
      .then(function(j){
        var dnssec = j.AD ? "DNSSEC 已驗證" : "DNSSEC 未驗證";
        if (j.Status === 3) { setStatus(status, "結果：" + dnssec + " · 此網域不存在（NXDOMAIN）", "err"); return; }
        if (j.Status !== 0) { setStatus(status, "結果：" + dnssec + " · 查詢失敗（Status " + j.Status + "）", "err"); return; }
        checkHosting(name);
        var answers = (j.Answer || []).filter(function(a){ return a.type === TYPE_NUM[cur]; });
        if (!answers.length) {
          setStatus(status, "結果：" + dnssec);
          recs.innerHTML = '<div class="rec"><span>沒有找到 ' + cur + " 紀錄</span></div>";
          return;
        }
        setStatus(status, "結果：" + dnssec + " · 共 " + answers.length + " 筆 " + cur + " 紀錄", "ok");
        recs.innerHTML = answers.map(function(a){
          return '<div class="rec"><b>' + esc(a.name) + '</b><span class="ttl">TTL ' + a.TTL + '</span><span class="data">' + esc(a.data) + "</span></div>";
        }).join("");
      })
      .catch(function(){ setStatus(status, "查詢失敗，請檢查網路後再試。", "err"); });
  }
  var GH_IPS = ["185.199.108.153","185.199.109.153","185.199.110.153","185.199.111.153"];
  function dnsLookup(name, type){
    return fetchJSON("https://dns.google/resolve?name=" + encodeURIComponent(name) + "&type=" + type)
      .then(function(j){ return (j.Answer || []).map(function(a){ return String(a.data || ""); }); })
      .catch(function(){ return []; });
  }
  function checkHosting(name){
    var box = $("#dnsCompat", body);
    box.style.display = "";
    box.className = "verdict";
    box.innerHTML = "正在檢查這個網域能不能掛到常見靜態託管…";
    Promise.all([dnsLookup(name, "A"), dnsLookup(name, "CNAME"), dnsLookup(name, "NS")]).then(function(res){
      var a = res[0], cname = res[1], ns = res[2];
      var c0 = (cname[0] || "").replace(/\.$/, "").toLowerCase();
      var gh = a.some(function(ip){ return GH_IPS.indexOf(ip.replace(/\.$/, "")) !== -1; }) || /\.github\.io$/.test(c0);
      var vercel = /\.vercel-dns\.com$/.test(c0) || a.indexOf("76.76.21.21") !== -1;
      var cf = ns.some(function(n){ return /\.ns\.cloudflare\.com\.?$/.test(n.toLowerCase()); });
      function row(label, ok, hint){
        return "<div>" + (ok ? "✅ " : "❌ ") + "<b>" + label + "</b>：" + hint + "</div>";
      }
      box.innerHTML = "<b>結論：這個網域</b><div style=\"margin-top:6px\">" +
        row("GitHub Pages", gh, gh ? "已經指向 GitHub，可以掛 Pages" : "A 紀錄不是 GitHub 的 4 個 IP，也沒有 CNAME 到 .github.io") +
        row("Vercel", vercel, vercel ? "已經指向 Vercel" : "沒有 CNAME 到 .vercel-dns.com，A 紀錄也不是 76.76.21.21") +
        row("Cloudflare", cf, cf ? "名稱伺服器是 Cloudflare 的" : "名稱伺服器不是 Cloudflare，Cloudflare 託管要先把 NS 換過去") +
        "</div>";
    }).catch(function(){
      box.innerHTML = "掛站檢查暫時無法完成，請稍後再試。";
    });
  }
  $("#dnsBtn", body).addEventListener("click", query);
  $("#dnsName", body).addEventListener("keydown", function(e){ if (e.key === "Enter") query(); });
};

/* ============ 04 DNS 與網域 SSL：網域與 SSL (RDAP + crt.sh) ============ */
function initDomainTool(body){
  body.innerHTML =
    '<div class="row">' +
      '<div class="field" style="flex:1 1 180px"><label for="domName">網域名稱（可一次輸入多個，用逗號或空白分開，最多 5 個）</label><input class="input" id="domName" type="text" placeholder="例如 example.com，可一次輸入多個網域" autocomplete="off" spellcheck="false"></div>' +
      '<button type="button" class="btn" id="domBtn" style="align-self:flex-end">查詢</button>' +
    "</div>" +
    '<div class="status-line" id="domStatus"></div>' +
    '<dl class="kv" id="domKv" style="display:none"></dl>' +
    '<h3 class="subhead" id="certHead" style="display:none;margin-top:18px">憑證紀錄（憑證透明度）</h3>' +
    '<div class="recs" id="certRecs"></div>' +
    '<div class="verdict" id="domCertVerdict" style="display:none"></div>' +
    '<div id="domBatch"></div>' +
    '<p class="note foot">資料：RDAP 與憑證透明度紀錄；不代表目前伺服器實際送出的憑證。</p>';

  var status = $("#domStatus", body), kv = $("#domKv", body),
      certHead = $("#certHead", body), certRecs = $("#certRecs", body);

  function rdapViaBootstrap(domain){
    var tld = domain.split(".").pop().toLowerCase();
    return fetchJSON("https://data.iana.org/rdap/dns.json").then(function(boot){
      var svc = (boot.services || []).filter(function(s){ return s[0].indexOf(tld) !== -1; })[0];
      if (!svc) throw new Error("no rdap for tld");
      return fetchJSON(svc[1][0].replace(/\/?$/, "/") + "domain/" + encodeURIComponent(domain));
    });
  }
  function registrarOf(j){
    var found = "—";
    (j.entities || []).forEach(function(e){
      if ((e.roles || []).indexOf("registrar") !== -1) {
        var vc = e.vcardArray && e.vcardArray[1] || [];
        vc.forEach(function(f){ if (f[0] === "fn") found = f[3]; });
      }
    });
    return found;
  }
  function fmtDate(s){ return s ? s.slice(0, 10) : "—"; }

  function query(){
    var raw = $("#domName", body).value.trim();
    var list = raw.split(/[\s,，、；;]+/).map(function(s){
      return s.toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/\.$/, "");
    }).filter(function(s, i, a){ return s && s.indexOf(".") !== -1 && a.indexOf(s) === i; }).slice(0, 5);
    if (!list.length) { setStatus(status, "請輸入完整網域名稱，例如 example.com。", "err"); return; }
    if (list.length === 1) {
      kv.style.display = "none"; certHead.style.display = "none"; certRecs.innerHTML = "";
      $("#domCertVerdict", body).style.display = "none";
      queryOne(list[0], kv, certHead, certRecs, $("#domCertVerdict", body));
      return;
    }
    kv.style.display = "none"; certHead.style.display = "none"; certRecs.innerHTML = "";
    $("#domCertVerdict", body).style.display = "none";
    var batchBox = $("#domBatch", body);
    batchBox.innerHTML = "";
    setStatus(status, "批次查詢 " + list.length + " 個網域中…");
    list.forEach(function(d){
      var wrap = ce("div");
      wrap.innerHTML = '<h3 class="subhead" style="margin-top:18px">' + esc(d) + '</h3><dl class="kv"></dl><div class="verdict" style="display:none"></div><div class="recs"></div>';
      batchBox.appendChild(wrap);
      queryOne(d, wrap.querySelector(".kv"), null, wrap.querySelector(".recs"), wrap.querySelector(".verdict"));
    });
  }
  function queryOne(domain, kvEl, certHeadEl, certRecsEl, verdictEl){
    kvEl.style.display = "none";
    if (certHeadEl) certHeadEl.style.display = "none";
    certRecsEl.innerHTML = "";
    verdictEl.style.display = "none";
    setStatus(status, "查詢註冊資料與憑證紀錄中…");

    var rdapP = fetchJSON("https://rdap.org/domain/" + encodeURIComponent(domain), 12000)
      .catch(function(){ return rdapViaBootstrap(domain); });
    rdapP.then(function(j){
      var events = {};
      (j.events || []).forEach(function(e){ events[e.eventAction] = e.eventDate; });
      var ns = (j.nameservers || []).map(function(n){ return n.ldhName; }).filter(Boolean);
      var rows = [
        ["網域", j.ldhName || domain],
        ["註冊商", registrarOf(j)],
        ["註冊日期", fmtDate(events.registration)],
        ["到期日期", fmtDate(events.expiration)],
        ["狀態", (j.status || []).join("、") || "—"],
        ["DNSSEC", j.secureDNS && j.secureDNS.delegationSigned ? "已簽署（delegationSigned）" : "未簽署 / 未提供"],
        ["名稱伺服器", ns.length ? ns.join("、") : "—"]
      ];
      kvEl.innerHTML = rows.map(function(r){ return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("");
      kvEl.style.display = "";
      setStatus(status, "註冊資料查詢完成。", "ok");
    }).catch(function(){
      setStatus(status, "查不到註冊資料：網域可能尚未註冊，或該註冊局不提供 RDAP。", "err");
    });

    fetchJSON("https://crt.sh/?q=" + encodeURIComponent(domain) + "&output=json", 25000)
      .then(function(list){
        if (!Array.isArray(list) || !list.length) return;
        var seen = {}, certs = [];
        list.forEach(function(c){
          var key = c.common_name + "|" + c.not_before + "|" + c.not_after;
          if (!seen[key]) { seen[key] = 1; certs.push(c); }
        });
        certs.sort(function(a, b){ return (b.not_after || "").localeCompare(a.not_after || ""); });
        if (certHeadEl) certHeadEl.style.display = "";
        var now = new Date();
        var aliveCerts = certs.filter(function(c){ return new Date(c.not_after) >= now; });
        if (aliveCerts.length) {
          var latest = aliveCerts[0];
          var days = Math.ceil((new Date(latest.not_after) - now) / 86400000);
          verdictEl.style.display = "";
          if (days < 30) {
            verdictEl.className = "verdict warn";
            verdictEl.innerHTML = "<b>結論：憑證再 <span class=\"num\">" + days + "</span> 天就到期了</b><div class=\"v-sub\">最新憑證效期到 " + fmtDate(latest.not_after) + "，少於 <span class=\"num\">30</span> 天，記得去更新。</div>";
          } else {
            verdictEl.className = "verdict";
            verdictEl.innerHTML = "<b>結論：憑證還剩 <span class=\"num\">" + days + "</span> 天</b><div class=\"v-sub\">最新憑證效期到 " + fmtDate(latest.not_after) + "，暫時不用擔心。</div>";
          }
        }
        certRecsEl.innerHTML = certs.slice(0, 6).map(function(c){
          var nb = new Date(c.not_before), na = new Date(c.not_after);
          var alive = na >= now;
          var issuer = String(c.issuer_name || "").split(",").filter(function(p){
            return /^(O|CN)=/.test(p.trim());
          }).map(function(p){ return p.trim().replace(/^(O|CN)=/, ""); }).join(" ") || c.issuer_name || "—";
          return '<div class="rec"><b>' + esc(c.common_name || domain) + '</b>' +
            '<span class="ttl">' + (alive ? "有效" : "已過期") + "</span>" +
            '<span class="data">簽發：' + esc(issuer) + "<br>效期：" + fmtDate(c.not_before) + " → " + fmtDate(c.not_after) + "</span></div>";
        }).join("");
        if (list.length > 6) {
          certRecsEl.innerHTML += '<p class="note foot" style="margin-top:8px">共 <span class=\"num\">' + certs.length + '</span> 張不重複憑證，僅顯示效期最新的 <span class="num">6</span> 張。</p>';
        }
      })
      .catch(function(){
        if (certHeadEl) certHeadEl.style.display = "";
        certRecsEl.innerHTML = '<div class="rec"><span>憑證透明度服務（crt.sh）暫時無回應，請稍後再試。</span></div>';
      });
  }
  $("#domBtn", body).addEventListener("click", query);
  $("#domName", body).addEventListener("keydown", function(e){ if (e.key === "Enter") query(); });
};

/* ============ 04 合併頁：一頁兩區 ============ */
INIT.dns = function(body){
  body.innerHTML =
    '<section class="tool-section" id="dns-section">' +
      '<h2 class="tool-section-title"><span>DNS</span>DNS 查詢</h2>' +
      '<p class="tool-section-desc">檢查網域解析，判斷能不能掛站</p>' +
      '<div id="dnsToolRoot"></div>' +
    '</section>' +
    '<section class="tool-section" id="domain-section">' +
      '<h2 class="tool-section-title"><span>SSL</span>網域與 SSL</h2>' +
      '<p class="tool-section-desc">查註冊狀態、憑證到期倒數，支援多網域</p>' +
      '<div id="domainToolRoot"></div>' +
    '</section>';
  initDnsTool(document.getElementById("dnsToolRoot"));
  initDomainTool(document.getElementById("domainToolRoot"));
};
INIT.domain = INIT.dns;

/* ============ 05 瀏覽器與裝置 ============ */
function renderDevice(body){
  var n = navigator, s = screen, rows = [];
  function ua(regex){ var m = n.userAgent.match(regex); return m ? m[1] : null; }
  var browser = ua(/(Edg)\/[\d.]+/) ? "Microsoft Edge"
    : ua(/(OPR)\//) ? "Opera"
    : ua(/(Chrome)\/[\d.]+/) ? "Chrome"
    : ua(/(Firefox)\/[\d.]+/) ? "Firefox"
    : (/Safari/.test(n.userAgent) && /Version\//.test(n.userAgent)) ? "Safari" : "其他";
  var os = /Windows NT/.test(n.userAgent) ? "Windows"
    : /Android/.test(n.userAgent) ? "Android"
    : /(iPhone|iPad|iPod)/.test(n.userAgent) ? "iOS"
    : /Mac OS X/.test(n.userAgent) ? "macOS"
    : /Linux/.test(n.userAgent) ? "Linux" : "其他";
  rows.push(["瀏覽器", browser]);
  rows.push(["作業系統", os]);
  rows.push(["語言", n.language + (n.languages && n.languages.length > 1 ? "（共 " + n.languages.length + " 種偏好）" : "")]);
  if (n.hardwareConcurrency) rows.push(["CPU 核心數", String(n.hardwareConcurrency)]);
  if (n.deviceMemory) rows.push(["裝置記憶體", "約 " + n.deviceMemory + " GB"]);
  rows.push(["螢幕解析度", s.width + " × " + s.height + " px"]);
  rows.push(["可用區域", s.availWidth + " × " + s.availHeight + " px"]);
  rows.push(["視窗大小", window.innerWidth + " × " + window.innerHeight + " px"]);
  rows.push(["裝置像素比", String(window.devicePixelRatio || 1)]);
  rows.push(["色彩深度", s.colorDepth + " bit"]);
  rows.push(["觸控支援", ("ontouchstart" in window || n.maxTouchPoints > 0) ? "是（" + n.maxTouchPoints + " 點）" : "否"]);
  if (n.connection) rows.push(["網路連線", (n.connection.effectiveType || "—") + (n.connection.downlink ? " · 約 " + n.connection.downlink + " Mbps" : "")]);
  try { rows.push(["時區", Intl.DateTimeFormat().resolvedOptions().timeZone || "—"]); } catch(e){}
  rows.push(["Cookie", n.cookieEnabled ? "已啟用" : "未啟用"]);
  rows.push(["連線狀態", n.onLine ? "線上" : "離線"]);
  body.querySelector(".kv").innerHTML = rows.map(function(r){
    return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>";
  }).join("");
  body.querySelector(".mono").textContent = n.userAgent;
  /* --- 會不會被認成機器人：瀏覽器特徵推測 --- */
  var signals = [];
  if (n.webdriver) signals.push("navigator.webdriver 為 true（自動化控制的明確跡象）");
  if (/HeadlessChrome/.test(n.userAgent)) signals.push("User-Agent 含有 HeadlessChrome");
  var gl = null;
  try {
    var cv = document.createElement("canvas");
    var g = cv.getContext("webgl") || cv.getContext("experimental-webgl");
    if (g) {
      var ext = g.getExtension("WEBGL_debug_renderer_info");
      if (ext) gl = g.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    }
  } catch(e){}
  if (gl && /SwiftShader|llvmpipe|Mesa|Software/i.test(gl)) signals.push("WebGL 算繪器是軟體算繪（" + gl + "），常見於無頭瀏覽器");
  if (!("ontouchstart" in window) && n.maxTouchPoints === 0 && /Android|iPhone|iPad/.test(n.userAgent)) signals.push("行動裝置卻完全沒有觸控支援");
  if (!n.languages || n.languages.length === 0) signals.push("沒有設定任何語言偏好");
  var vEl = body.querySelector("#devVerdict");
  if (vEl) {
    if (signals.length === 0) {
      vEl.className = "verdict";
      vEl.innerHTML = "<b>結論：看起來正常</b><div class=\"v-sub\">沒看到自動化瀏覽器的常見特徵，一般網站不會把你當機器人。這只是特徵推測，不是保證。</div>";
    } else {
      vEl.className = "verdict warn";
      vEl.innerHTML = "<b>結論：可能被認成自動化</b><div class=\"v-sub\">" + signals.map(esc).join("<br>") + "<br>有這些特徵的瀏覽器，比較容易被網站要求驗證或擋下。這只是特徵推測，不是保證。</div>";
    }
  }
}
INIT.device = function(body){
  body.innerHTML =
    '<dl class="kv" style="margin-top:0"></dl>' +
    '<div class="field" style="margin-top:14px"><label>User-Agent 原始字串</label><p class="mono" style="margin:0"></p></div>' +
    '<div class="row" style="margin-top:14px"><button type="button" class="btn-ghost" id="devRefresh">重新讀取</button></div>' +
    '<p class="note foot">✓ 僅在本機讀取，不會建立裝置指紋或儲存資料。</p>' +
    '<div class="verdict" id="devVerdict" style="margin-top:14px"></div>';
  renderDevice(body);
  $("#devRefresh", body).addEventListener("click", function(){ renderDevice(body); showToast("已重新讀取"); });
};

/* ============ 06 QR Code 產生器 ============ */
INIT.qrgen = function(body){
  body.innerHTML =
    '<div class="seg" id="qrTabs">' +
      '<button type="button" class="active" data-mode="text">網址 / 文字</button>' +
      '<button type="button" data-mode="wifi">Wi-Fi</button>' +
      '<button type="button" data-mode="line">LINE 加好友</button>' +
      '<button type="button" data-mode="vcard">名片</button>' +
    "</div>" +
    '<div id="qrTextPane" style="margin-top:12px">' +
      '<div class="field"><label for="qrText">內容</label><textarea class="input" id="qrText" placeholder="貼上網址或輸入任意文字"></textarea></div>' +
    "</div>" +
    '<div id="qrWifiPane" style="margin-top:12px;display:none">' +
      '<div class="row">' +
        '<div class="field" style="flex:1 1 150px"><label for="wifiSsid">Wi-Fi 名稱（SSID）</label><input class="input" id="wifiSsid" type="text" autocomplete="off"></div>' +
        '<div class="field" style="flex:1 1 150px"><label for="wifiPw">Wi-Fi 密碼</label><input class="input" id="wifiPw" type="text" autocomplete="off"></div>' +
      "</div>" +
      '<div class="row" style="margin-top:10px;align-items:flex-end">' +
        '<div class="field" style="flex:1 1 150px"><label for="wifiEnc">加密方式</label><select class="select" id="wifiEnc"><option value="WPA">WPA / WPA2 / WPA3</option><option value="WEP">WEP</option><option value="nopass">無密碼</option></select></div>' +
        '<label class="check"><input type="checkbox" id="wifiHidden"> 隱藏網路</label>' +
      "</div>" +
    "</div>" +
    '<div id="qrLinePane" style="margin-top:12px;display:none">' +
      '<div class="field"><label for="lineId">LINE ID（不用加 @）</label><input class="input" id="lineId" type="text" placeholder="例如 happy725125" autocomplete="off"></div>' +
      '<p class="note">掃描後會開啟 LINE 加好友頁面。</p>' +
      '<p class="note foot">對方需在 LINE 設定開啟「允許被加入好友」。</p>' +
    "</div>" +
    '<div id="qrVcardPane" style="margin-top:12px;display:none">' +
      '<div class="row">' +
        '<div class="field" style="flex:1 1 140px"><label for="vcName">姓名</label><input class="input" id="vcName" type="text" autocomplete="off"></div>' +
        '<div class="field" style="flex:1 1 140px"><label for="vcOrg">公司／組織</label><input class="input" id="vcOrg" type="text" autocomplete="off"></div>' +
      "</div>" +
      '<div class="row" style="margin-top:10px">' +
        '<div class="field" style="flex:1 1 140px"><label for="vcTel">電話</label><input class="input" id="vcTel" type="text" autocomplete="off"></div>' +
        '<div class="field" style="flex:1 1 140px"><label for="vcEmail">Email</label><input class="input" id="vcEmail" type="email" autocomplete="off"></div>' +
      "</div>" +
    "</div>" +
    '<div class="qr-stage">' +
      '<div class="qr-box" id="qrBox"><div class="qr-placeholder" id="qrPh">輸入內容後<br>QR Code 會即時產生</div><canvas id="qrCanvas" width="216" height="216" style="display:none"></canvas></div>' +
      '<button type="button" class="btn-ghost" id="qrDl" disabled>下載 PNG</button>' +
    "</div>" +
    '<p class="note foot">所有內容皆在瀏覽器本機產生，不會上傳 Wi-Fi 密碼。</p>';

  var mode = "text";
  var canvas = $("#qrCanvas", body), ph = $("#qrPh", body), dl = $("#qrDl", body);
  function wifiEscape(v){ return String(v).replace(/([\\;,:"'])/g, "\\$1"); }
  function payload(){
    if (mode === "text") return tbQrPayload("text", { text: $("#qrText", body).value });
    if (mode === "line") return tbQrPayload("line", { lineId: $("#lineId", body).value });
    if (mode === "vcard") return tbQrPayload("vcard", { name: $("#vcName", body).value, org: $("#vcOrg", body).value, tel: $("#vcTel", body).value, email: $("#vcEmail", body).value });
    return tbQrPayload("wifi", { ssid: $("#wifiSsid", body).value, enc: $("#wifiEnc", body).value, pw: $("#wifiPw", body).value, hidden: $("#wifiHidden", body).checked });
  }
  var timer = null;
  function render(){
    clearTimeout(timer);
    timer = setTimeout(function(){
      var text = payload();
      if (!text || typeof QRCode === "undefined") {
        canvas.style.display = "none"; ph.style.display = ""; dl.disabled = true;
        return;
      }
      QRCode.toCanvas(canvas, text, { width: 216, margin: 2, errorCorrectionLevel: "M" }, function(err){
        if (err) { canvas.style.display = "none"; ph.style.display = ""; ph.textContent = "內容太長，無法產生 QR Code"; dl.disabled = true; return; }
        ph.style.display = "none"; canvas.style.display = ""; dl.disabled = false;
      });
    }, 180);
  }
  ["qrText","wifiSsid","wifiPw","wifiEnc","wifiHidden","lineId","vcName","vcOrg","vcTel","vcEmail"].forEach(function(id){
    var el = document.getElementById(id);
    el.addEventListener("input", render);
    el.addEventListener("change", render);
  });
  $("#qrTabs", body).querySelectorAll("button").forEach(function(b){
    b.addEventListener("click", function(){
      mode = b.dataset.mode;
      $("#qrTabs", body).querySelectorAll("button").forEach(function(x){ x.classList.toggle("active", x === b); });
      $("#qrTextPane", body).style.display = mode === "text" ? "" : "none";
      $("#qrWifiPane", body).style.display = mode === "wifi" ? "" : "none";
      $("#qrLinePane", body).style.display = mode === "line" ? "" : "none";
      $("#qrVcardPane", body).style.display = mode === "vcard" ? "" : "none";
      render();
    });
  });
  dl.addEventListener("click", function(){
    var a = ce("a");
    a.download = "qrcode.png";
    a.href = canvas.toDataURL("image/png");
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    showToast("已下載 QR Code");
  });
};

/* ============ 07 QR Code 掃描 ============ */
INIT.qrscan = function(body){
  body.innerHTML =
    '<div class="row">' +
      '<button type="button" class="btn" id="scanCamBtn">開啟相機掃描</button>' +
      '<button type="button" class="btn-ghost" id="scanImgBtn">選擇圖片</button>' +
      '<input type="file" id="scanFile" accept="image/*" style="display:none">' +
    "</div>" +
    '<div id="scanVideoWrap" style="display:none;margin-top:12px"><video class="scan-video" id="scanVideo" playsinline muted></video></div>' +
    '<div class="scan-result" id="scanResult"></div>' +
    '<div class="status-line" id="scanStatus">拍照或選擇圖片，支援 JPG、PNG、WebP。</div>' +
    '<p class="note foot">✓ 圖片只在這台裝置處理，不會上傳伺服器。</p>';

  var video = $("#scanVideo", body), wrap = $("#scanVideoWrap", body),
      result = $("#scanResult", body), status = $("#scanStatus", body),
      camBtn = $("#scanCamBtn", body);
  var stream = null, rafId = null;
  var scanCanvas = ce("canvas"), sctx = scanCanvas.getContext("2d", { willReadFrequently: true });

  function showResult(text){
    result.classList.add("show");
    var isUrl = /^https?:\/\/\S+$/i.test(text.trim());
    var safe = isUrl ? tbUrlSafety(text) : null;
    var safeHtml = "";
    if (safe) {
      safeHtml = '<div class="verdict' + (safe.ok ? "" : " bad") + '" style="margin-top:10px"><b>連結安全判斷：' + (safe.ok ? "看起來安全" : "要小心") + "</b><div class=\"v-sub\">網域：" + esc(safe.host) + " · " + (safe.https ? "有加密（https）" : "未加密（http）") + (safe.reasons.length ? "<br>" + safe.reasons.map(esc).join("<br>") : "<br>沒看到常見的可疑特徵，但還是要自己確認對方是誰。") + "</div></div>";
    }
    result.innerHTML = "<b>掃描結果</b><br>" + esc(text) + safeHtml +
      '<div class="row" style="margin-top:10px">' +
        '<button type="button" class="btn-ghost" id="scanCopy">複製內容</button>' +
        (isUrl ? '<a class="btn" href="' + esc(text.trim()) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none">開啟連結</a>' : "") +
      "</div>";
    $("#scanCopy", body).addEventListener("click", function(){ copyText(text, "已複製掃描內容"); });
    setStatus(status, "掃描成功。", "ok");
  }
  function decodeFromCanvas(){
    if (typeof jsQR === "undefined") { setStatus(status, "掃描元件尚未載入完成，請稍後再試。", "err"); return null; }
    var img = sctx.getImageData(0, 0, scanCanvas.width, scanCanvas.height);
    var code = jsQR(img.data, img.width, img.height);
    return code && code.data ? code.data : null;
  }
  function stopScan(){
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (stream) { stream.getTracks().forEach(function(t){ t.stop(); }); stream = null; }
    wrap.style.display = "none";
    camBtn.textContent = "開啟相機掃描";
  }
  window.__stopScan = stopScan;
  function tick(){
    if (!stream) return;
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      scanCanvas.width = video.videoWidth;
      scanCanvas.height = video.videoHeight;
      sctx.drawImage(video, 0, 0);
      var data = decodeFromCanvas();
      if (data) { stopScan(); showResult(data); return; }
    }
    rafId = requestAnimationFrame(tick);
  }
  camBtn.addEventListener("click", function(){
    if (stream) { stopScan(); setStatus(status, "相機已關閉。"); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus(status, "這個瀏覽器不支援相機掃描，請改用「選擇圖片」。", "err"); return;
    }
    setStatus(status, "正在開啟相機…");
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
      .then(function(s){
        stream = s;
        video.srcObject = s;
        wrap.style.display = "";
        camBtn.textContent = "關閉相機";
        return video.play();
      })
      .then(function(){ setStatus(status, "將 QR Code 對準畫面即可自動掃描。"); tick(); })
      .catch(function(){
        stream = null;
        setStatus(status, "無法使用相機（可能被拒絕授權或頁面未允許），請改用「選擇圖片」。", "err");
      });
  });
  $("#scanImgBtn", body).addEventListener("click", function(){ $("#scanFile", body).click(); });
  $("#scanFile", body).addEventListener("change", function(){
    var file = this.files && this.files[0];
    this.value = "";
    if (!file) return;
    stopScan();
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function(){
      var max = 1600, scale = Math.min(1, max / Math.max(img.width, img.height));
      scanCanvas.width = Math.round(img.width * scale);
      scanCanvas.height = Math.round(img.height * scale);
      sctx.drawImage(img, 0, 0, scanCanvas.width, scanCanvas.height);
      URL.revokeObjectURL(url);
      var data = decodeFromCanvas();
      if (data) showResult(data);
      else setStatus(status, "這張圖片裡找不到 QR Code，換一張試試。", "err");
    };
    img.onerror = function(){ URL.revokeObjectURL(url); setStatus(status, "圖片讀取失敗。", "err"); };
    img.src = url;
  });
};


"use strict";
/* ============ 08 強密碼產生器 ============ */
INIT.pw = function(body){
  body.innerHTML =
    '<div class="pw-out"><code id="pwText">—</code>' +
      '<button type="button" id="pwCopy" aria-label="複製密碼"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button>' +
      '<button type="button" id="pwGen" aria-label="重新產生"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg></button>' +
    "</div>" +
    '<div class="field"><label for="pwLen">長度：<span id="pwLenVal">20</span></label><input type="range" id="pwLen" min="8" max="64" value="20"></div>' +
    '<div class="checks" style="margin-top:6px">' +
      '<label class="check"><input type="checkbox" id="pwUpper" checked> 大寫 A–Z</label>' +
      '<label class="check"><input type="checkbox" id="pwLower" checked> 小寫 a–z</label>' +
      '<label class="check"><input type="checkbox" id="pwDigit" checked> 數字 0–9</label>' +
      '<label class="check"><input type="checkbox" id="pwSymbol" checked> 符號</label>' +
    "</div>" +
    '<div class="field" style="margin-top:14px"><label>強度：<span id="pwStrength">—</span>（<span id="pwBits">0</span> bits）</label><div class="meter"><i id="pwMeter"></i></div></div>' +
    '<p class="note foot">使用瀏覽器安全亂數（crypto.getRandomValues）在本機產生，不會傳送或儲存。</p>' +
    '<hr class="divider">' +
    '<h3 class="subhead">檢查我的密碼</h3>' +
    '<p class="note">在本機檢查，不會上傳。</p>' +
    '<p class="note foot">對照常見弱密碼清單與強度計分。</p>' +
    '<div class="row">' +
      '<div class="field" style="flex:1 1 180px"><label for="pwCheckInput">輸入要檢查的密碼</label><input class="input mono" id="pwCheckInput" type="password" autocomplete="off" placeholder="在這裡輸入密碼"></div>' +
      '<button type="button" class="btn" id="pwCheckBtn" style="align-self:flex-end">檢查強度</button>' +
    "</div>" +
    '<div class="verdict" id="pwCheckResult" style="display:none"></div>';

  var SETS = {
    pwUpper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    pwLower: "abcdefghijklmnopqrstuvwxyz",
    pwDigit: "0123456789",
    pwSymbol: "!@#$%^&*()-_=+[]{};:,.<>?"
  };
  var text = $("#pwText", body), meter = $("#pwMeter", body),
      strengthEl = $("#pwStrength", body), bitsEl = $("#pwBits", body);
  function randomInt(max){
    var arr = new Uint32Array(1), limit = Math.floor(4294967296 / max) * max, v;
    do { crypto.getRandomValues(arr); v = arr[0]; } while (v >= limit);
    return v % max;
  }
  function generate(){
    var pool = "";
    Object.keys(SETS).forEach(function(id){ if (document.getElementById(id).checked) pool += SETS[id]; });
    var len = parseInt($("#pwLen", body).value, 10);
    $("#pwLenVal", body).textContent = len;
    if (!pool) {
      text.textContent = "請至少選擇一種字元";
      strengthEl.textContent = "—"; bitsEl.textContent = "0"; meter.style.width = "0";
      return;
    }
    var out = "";
    for (var i = 0; i < len; i++) out += pool.charAt(randomInt(pool.length));
    text.textContent = out;
    var bits = Math.round(len * Math.log2(pool.length));
    bitsEl.textContent = bits;
    var label, color, pct;
    if (bits < 45) { label = "弱"; color = "#DC2626"; pct = 25; }
    else if (bits < 70) { label = "普通"; color = "#B45309"; pct = 50; }
    else if (bits < 100) { label = "強"; color = "#0F766E"; pct = 75; }
    else { label = "非常強"; color = "#15803D"; pct = 100; }
    strengthEl.textContent = label;
    meter.style.width = pct + "%";
    meter.style.background = color;
  }
  ["pwLen","pwUpper","pwLower","pwDigit","pwSymbol"].forEach(function(id){
    document.getElementById(id).addEventListener("input", generate);
    document.getElementById(id).addEventListener("change", generate);
  });
  $("#pwGen", body).addEventListener("click", generate);
  $("#pwCopy", body).addEventListener("click", function(){
    if (text.textContent && text.textContent !== "—" && text.textContent !== "請至少選擇一種字元") {
      copyText(text.textContent, "密碼已複製");
    }
  });
  function checkPassword(pw){
    var box = $("#pwCheckResult", body);
    box.style.display = "";
    if (!pw) { box.className = "verdict"; box.textContent = "請先輸入要檢查的密碼。"; return; }
    var r = tbPwCheck(pw);
    box.className = "verdict" + (r.label === "弱" ? " bad" : r.label === "普通" ? " warn" : "");
    box.innerHTML = "<b>結論：這組密碼強度「" + r.label + "」（約 " + r.bits + " bits）</b>" +
      (r.problems.length ? '<div class="v-sub">' + r.problems.map(esc).join("<br>") + "</div>" : '<div class="v-sub">長度與字元種類都不錯，繼續用沒問題。記得不要在多個網站用同一組密碼。</div>');
  }
  $("#pwCheckBtn", body).addEventListener("click", function(){ checkPassword($("#pwCheckInput", body).value); });
  $("#pwCheckInput", body).addEventListener("keydown", function(e){ if (e.key === "Enter") checkPassword(this.value); });
  generate();
};

/* ============ 09 世界時鐘 ============ */
INIT.clock = function(body){
  var CITIES = [
    ["台北", "Asia/Taipei"], ["東京", "Asia/Tokyo"], ["首爾", "Asia/Seoul"],
    ["新加坡", "Asia/Singapore"], ["倫敦", "Europe/London"], ["巴黎", "Europe/Paris"],
    ["紐約", "America/New_York"], ["洛杉磯", "America/Los_Angeles"],
    ["雪梨", "Australia/Sydney"], ["UTC", "UTC"]
  ];
  body.innerHTML =
    '<div class="clocks" id="clockGrid"></div>' +
    '<div class="verdict" id="clockMarkets" style="margin-top:12px"></div>' +
    '<hr class="divider">' +
    '<h3 class="subhead">時區換算</h3>' +
    '<div class="row">' +
      '<div class="field" style="flex:1 1 170px"><label for="convTime">日期與時間</label><input class="input" id="convTime" type="datetime-local"></div>' +
      '<div class="field" style="flex:1 1 120px"><label for="convFrom">所在城市</label><select class="select" id="convFrom">' +
        CITIES.map(function(c, i){ return '<option value="' + c[1] + '"' + (i === 0 ? " selected" : "") + ">" + c[0] + "</option>"; }).join("") +
      "</select></div>" +
    "</div>" +
    '<div class="conv-list" id="convList"></div>';

  var gridEl = $("#clockGrid", body);
  gridEl.innerHTML = CITIES.map(function(c, i){
    return '<div class="clock-tile"><span>' + c[0] + '</span><strong id="clk' + i + '">--:--:--</strong><small id="clkd' + i + '">—</small></div>';
  }).join("");

  var timeFmt = {}, dateFmt = {};
  CITIES.forEach(function(c){
    timeFmt[c[1]] = new Intl.DateTimeFormat("zh-Hant", { timeZone: c[1], hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
    dateFmt[c[1]] = new Intl.DateTimeFormat("zh-Hant", { timeZone: c[1], month: "long", day: "numeric", weekday: "short" });
  });
  function tick(){
    var now = new Date();
    CITIES.forEach(function(c, i){
      var tEl = document.getElementById("clk" + i), dEl = document.getElementById("clkd" + i);
      if (!tEl) return;
      tEl.textContent = timeFmt[c[1]].format(now);
      dEl.textContent = dateFmt[c[1]].format(now) + " · " + tbWorkStatus(c[1], now);
    });
    renderMarkets(now);
  }
  function renderMarkets(now){
    var el = $("#clockMarkets", body);
    if (!el) return;
    var list = tbMarketStatus(now);
    el.innerHTML = "<b>股市開盤狀態</b><div class=\"v-sub\">" + list.map(function(x){
      return x.name + "：" + (x.open ? "開盤中" : "收盤中") + "（" + x.hours + "）";
    }).join("<br>") + "<br>以上為台北時間換算，未計入各國假日。</div>";
  }
  tick();
  var timer = setInterval(function(){
    if (!document.body.contains(gridEl)) { clearInterval(timer); return; }
    tick();
  }, 1000);

  /* converter */
  var convTime = $("#convTime", body), convFrom = $("#convFrom", body), convList = $("#convList", body);
  function wallParts(zone, date){
    var parts = new Intl.DateTimeFormat("en-US", {
      timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
    }).formatToParts(date);
    var o = {};
    parts.forEach(function(p){ o[p.type] = p.value; });
    return o;
  }
  function zonedToUTC(zone, y, mo, d, h, mi){
    var guess = Date.UTC(y, mo - 1, d, h, mi, 0);
    for (var i = 0; i < 2; i++) {
      var p = wallParts(zone, new Date(guess));
      var asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
      guess += Date.UTC(y, mo - 1, d, h, mi, 0) - asUTC;
    }
    return new Date(guess);
  }
  function convert(){
    if (!convTime.value) { convList.innerHTML = ""; return; }
    var m = convTime.value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if (!m) return;
    var instant = zonedToUTC(convFrom.value, +m[1], +m[2], +m[3], +m[4], +m[5]);
    var fmt = {};
    convList.innerHTML = CITIES.map(function(c){
      if (!fmt[c[1]]) fmt[c[1]] = new Intl.DateTimeFormat("zh-Hant", {
        timeZone: c[1], year: "numeric", month: "long", day: "numeric", weekday: "short",
        hour: "numeric", minute: "2-digit", hour12: true
      });
      return '<div class="conv-row"><b>' + c[0] + "</b><span>" + fmt[c[1]].format(instant) + "</span></div>";
    }).join("");
  }
  var nowLocal = new Date();
  convTime.value = nowLocal.getFullYear() + "-" + pad2(nowLocal.getMonth() + 1) + "-" + pad2(nowLocal.getDate()) +
    "T" + pad2(nowLocal.getHours()) + ":" + pad2(nowLocal.getMinutes());
  convTime.addEventListener("input", convert);
  convFrom.addEventListener("change", convert);
  convert();
};

/* ============ 10 天氣與空氣品質 (Open-Meteo) ============ */
INIT.wx = function(body){
  var WMO = {
    0:"晴天", 1:"大致晴朗", 2:"局部多雲", 3:"多雲", 45:"有霧", 48:"有霧淞",
    51:"毛毛雨", 53:"毛毛雨", 55:"毛毛雨", 56:"凍毛毛雨", 57:"凍毛毛雨",
    61:"小雨", 63:"中雨", 65:"大雨", 66:"凍雨", 67:"凍雨",
    71:"小雪", 73:"中雪", 75:"大雪", 77:"雪粒",
    80:"陣雨", 81:"陣雨", 82:"暴雨", 85:"陣雪", 86:"陣雪",
    95:"雷雨", 96:"雷雨伴冰雹", 99:"雷雨伴冰雹"
  };
  body.innerHTML =
    '<div class="row">' +
      '<div class="field" style="flex:1 1 180px"><label for="wxQuery">搜尋城市</label><input class="input" id="wxQuery" type="text" placeholder="例如 台中、Tokyo、New York" autocomplete="off"></div>' +
      '<button type="button" class="btn" id="wxBtn" style="align-self:flex-end">搜尋</button>' +
    "</div>" +
    '<div id="wxPick"></div>' +
    '<div class="status-line" id="wxStatus">載入天氣資料中…</div>' +
    '<div id="wxMain" style="display:none">' +
      '<div class="wx-main"><div><div class="wx-temp"><span id="wxTemp">—</span>°</div></div>' +
      '<div><div class="wx-desc" id="wxDesc">—</div><div class="wx-city" id="wxCity">—</div>' +
      '<div style="margin-top:8px"><span class="aqi-chip" id="wxAqi" style="background:#6B7280">AQI —</span></div></div></div>' +
      '<dl class="kv" id="wxKv"></dl>' +
      '<div class="wx-days" id="wxDays"></div>' +
    '<div class="verdict" id="wxVerdict" style="display:none;margin-top:14px"></div>' +
    "</div>" +
    '<p class="note foot">氣象與空氣品質資料：Open-Meteo。</p>' +
    '<p class="note foot">預設位置以 IP 推測（僅城市級），可用上方搜尋切換城市。</p>';

  var status = $("#wxStatus", body), main = $("#wxMain", body), pick = $("#wxPick", body);
  function aqiInfo(aqi){
    if (aqi == null) return ["—", "#6B7280"];
    if (aqi <= 50) return ["良好", "#16A34A"];
    if (aqi <= 100) return ["普通", "#A16207"];
    if (aqi <= 150) return ["對敏感族群不健康", "#EA580C"];
    if (aqi <= 200) return ["不健康", "#DC2626"];
    if (aqi <= 300) return ["非常不健康", "#9333EA"];
    return ["危害", "#7F1D1D"];
  }
  function uvInfo(uv){
    if (uv == null) return "—";
    var lv = uv < 3 ? "低" : uv < 6 ? "中" : uv < 8 ? "高" : uv < 11 ? "非常高" : "極高";
    return uv.toFixed(1) + "（" + lv + "）";
  }
  function load(lat, lon, label){
    main.style.display = "none";
    setStatus(status, "載入 " + label + " 的天氣中…");
    var fUrl = "https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon +
      "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m" +
      "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,weather_code&timezone=auto&forecast_days=3";
    var aUrl = "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=" + lat + "&longitude=" + lon +
      "&current=pm2_5,pm10,us_aqi&timezone=auto";
    Promise.all([
      fetchJSON(fUrl),
      fetchJSON(aUrl).catch(function(){ return null; })
    ]).then(function(res){
      var f = res[0], aq = res[1];
      var cur = f.current || {}, daily = f.daily || {}, acur = (aq && aq.current) || {};
      $("#wxTemp", body).textContent = cur.temperature_2m != null ? Math.round(cur.temperature_2m) : "—";
      $("#wxDesc", body).textContent = WMO[cur.weather_code] || "—";
      $("#wxCity", body).textContent = label + (f.timezone ? " · " + f.timezone.replace("_", " ") : "");
      var aqi = acur.us_aqi, info = aqiInfo(aqi);
      var chip = $("#wxAqi", body);
      chip.textContent = "AQI " + (aqi != null ? Math.round(aqi) : "—") + (aqi != null ? " · " + info[0] : "");
      chip.style.background = info[1];
      var rows = [
        ["體感溫度", cur.apparent_temperature != null ? cur.apparent_temperature.toFixed(1) + " °C" : "—"],
        ["相對濕度", cur.relative_humidity_2m != null ? cur.relative_humidity_2m + " %" : "—"],
        ["風速", cur.wind_speed_10m != null ? cur.wind_speed_10m.toFixed(1) + " km/h" : "—"],
        ["今日高 / 低溫", (daily.temperature_2m_max || [])[0] != null ? daily.temperature_2m_max[0].toFixed(0) + "° / " + daily.temperature_2m_min[0].toFixed(0) + "°" : "—"],
        ["今日降雨機率", (daily.precipitation_probability_max || [])[0] != null ? daily.precipitation_probability_max[0] + " %" : "—"],
        ["紫外線指數", uvInfo((daily.uv_index_max || [])[0])],
        ["PM2.5", acur.pm2_5 != null ? acur.pm2_5.toFixed(1) + " µg/m³" : "—"],
        ["PM10", acur.pm10 != null ? acur.pm10.toFixed(1) + " µg/m³" : "—"]
      ];
      $("#wxKv", body).innerHTML = rows.map(function(r){ return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("");
      var days = $("#wxDays", body), dayNames = ["今天", "明天", "後天"];
      days.innerHTML = (daily.time || []).map(function(dstr, i){
        var d = new Date(dstr + "T00:00:00");
        var label2 = (dayNames[i] || "") + " " + (d.getMonth() + 1) + "/" + d.getDate();
        var rain = (daily.precipitation_probability_max || [])[i];
        return '<div class="wx-day"><b>' + label2 + '</b><span class="d-desc">' + esc(WMO[(f.daily.weather_code || [])[i]] || "") + '</span>' +
          '<span class="d-rain">' + (rain != null ? "降雨 " + rain + "%" : "") + '</span>' +
          '<span class="d-temp">' + daily.temperature_2m_min[i].toFixed(0) + "° – " + daily.temperature_2m_max[i].toFixed(0) + "°</span></div>";
      }).join("");
      var rainToday = (daily.precipitation_probability_max || [])[0];
      var uvToday = (daily.uv_index_max || [])[0];
      var vEl = $("#wxVerdict", body);
      var v = tbWxVerdict(rainToday, uvToday, aqi);
      vEl.style.display = "";
      if (v.verdict === "good") {
        vEl.className = "verdict";
        vEl.innerHTML = "<b>結論：今天適合出門，戶外直播也沒問題</b><div class=\"v-sub\">降雨機率低、空氣不錯、紫外線也不高。</div>";
      } else if (v.verdict === "caution") {
        vEl.className = "verdict warn";
        vEl.innerHTML = "<b>結論：今天可以出門，但要注意</b><div class=\"v-sub\">" + v.reasons.join("<br>") + "</div>";
      } else {
        vEl.className = "verdict bad";
        vEl.innerHTML = "<b>結論：今天建議待在室內，戶外直播先緩緩</b><div class=\"v-sub\">" + v.reasons.join("<br>") + "</div>";
      }
      main.style.display = "";
      setStatus(status, "更新時間：" + (cur.time ? cur.time.replace("T", " ") : "—") + "（當地時間）", "ok");
    }).catch(function(){
      setStatus(status, "天氣資料暫時無法取得，請稍後再試。", "err");
    });
  }
  function search(){
    var q = $("#wxQuery", body).value.trim();
    pick.innerHTML = "";
    if (!q) { setStatus(status, "請先輸入城市名稱。", "err"); return; }
    setStatus(status, "搜尋城市中…");
    fetchJSON("https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(q) + "&count=6&language=zh&format=json")
      .then(function(j){
        var list = j.results || [];
        if (!list.length) { setStatus(status, "找不到這個城市，換個名稱試試。", "err"); return; }
        setStatus(status, "選擇要查看的城市：");
        var box = ce("div", "pick-list");
        list.forEach(function(r){
          var label = r.name + (r.admin1 ? " · " + r.admin1 : "") + (r.country ? " · " + r.country : "");
          var b = ce("button", "", esc(r.name) + "<small>" + esc([r.admin1, r.country].filter(Boolean).join(" · ")) + "</small>");
          b.type = "button";
          b.addEventListener("click", function(){
            pick.innerHTML = "";
            load(r.latitude, r.longitude, label);
          });
          box.appendChild(b);
        });
        pick.appendChild(box);
      })
      .catch(function(){ setStatus(status, "城市搜尋失敗，請稍後再試。", "err"); });
  }
  $("#wxBtn", body).addEventListener("click", search);
  $("#wxQuery", body).addEventListener("keydown", function(e){ if (e.key === "Enter") search(); });

  /* default: IP-based city, fallback Taipei */
  fetchJSON("https://ipwho.is/", 8000).then(function(j){
    if (j && j.latitude && j.longitude) load(j.latitude, j.longitude, j.city ? (j.city + (j.country ? " · " + j.country : "")) : "目前位置");
    else load(25.033, 121.5654, "台北市 · 台灣");
  }).catch(function(){ load(25.033, 121.5654, "台北市 · 台灣"); });
};

if (grid) applyFilter();


"use strict";
/* ============ 11 世界地址生成器 + 臨時信箱 (randomuser.me / Blink Mail) ============ */
INIT.idgen = function(body){
  var COUNTRIES = [
    { code: "tw", name: "台灣", nat: null },
    { code: "us", name: "美國", nat: null },
    { code: "jp", name: "日本", nat: null },
    { code: "kr", name: "韓國", nat: null },
    { code: "gb", name: "英國", nat: "gb" },
    { code: "de", name: "德國", nat: "de" },
    { code: "fr", name: "法國", nat: "fr" },
    { code: "ca", name: "加拿大", nat: "ca" },
    { code: "au", name: "澳洲", nat: "au" },
    { code: "br", name: "巴西", nat: "br" },
    { code: "es", name: "西班牙", nat: "es" },
    { code: "it", name: "義大利", nat: null },
    { code: "nl", name: "荷蘭", nat: "nl" },
    { code: "ch", name: "瑞士", nat: "ch" },
    { code: "nz", name: "紐西蘭", nat: "nz" },
    { code: "dk", name: "丹麥", nat: "dk" },
    { code: "fi", name: "芬蘭", nat: "fi" },
    { code: "ie", name: "愛爾蘭", nat: "ie" },
    { code: "in", name: "印度", nat: "in" },
    { code: "mx", name: "墨西哥", nat: "mx" },
    { code: "no", name: "挪威", nat: "no" },
    { code: "tr", name: "土耳其", nat: "tr" }
  ];
  var FIELD_ORDER = ["姓名","性別","生日","年齡","地址","城市","州／縣市","郵遞區號","國家","電話","手機","Email","使用者名稱","密碼","職業","公司","信用卡號","卡片到期日","CVV","身高","體重","血型","身分證字號"];

  var TW = {
    surnames: [["陳","chen"],["林","lin"],["黃","huang"],["張","zhang"],["李","li"],["王","wang"],["吳","wu"],["劉","liu"],["蔡","cai"],["楊","yang"],["許","xu"],["鄭","zheng"],["謝","xie"],["郭","guo"],["洪","hong"],["曾","zeng"],["邱","qiu"],["廖","liao"],["賴","lai"],["徐","xu"],["周","zhou"],["葉","ye"],["蘇","su"],["莊","zhuang"],["江","jiang"]],
    male: [["志豪","zhihao"],["家豪","jiahao"],["志明","zhiming"],["建宏","jianhong"],["俊傑","junjie"],["志偉","zhiwei"],["冠宇","guanyu"],["彥廷","yanting"],["柏翰","bohan"],["宇軒","yuxuan"],["承翰","chenghan"],["宗翰","zonghan"],["育誠","yucheng"],["文傑","wenjie"],["子豪","zihao"]],
    female: [["怡君","yijun"],["雅婷","yating"],["淑芬","shufen"],["佩君","peijun"],["佳蓉","jiarong"],["欣怡","xinyi"],["郁婷","yuting"],["慧君","huijun"],["雅惠","yahui"],["秀英","xiuying"],["美玲","meiling"],["靜宜","jingyi"],["宜蓁","yizhen"],["品妤","pinyu"],["詩涵","shihan"]],
    cities: [
      ["台北市","中正區","100"],["台北市","大安區","106"],["台北市","信義區","110"],["台北市","松山區","105"],["台北市","士林區","111"],["台北市","內湖區","114"],["台北市","文山區","116"],
      ["新北市","板橋區","220"],["新北市","中和區","235"],["新北市","永和區","234"],["新北市","新店區","231"],["新北市","三重區","241"],
      ["台中市","西屯區","407"],["台中市","南屯區","408"],["台中市","北區","404"],["台中市","西區","403"],["台中市","北屯區","406"],["台中市","大里區","412"],
      ["高雄市","苓雅區","802"],["高雄市","三民區","807"],["高雄市","左營區","813"],["高雄市","鳳山區","830"],["高雄市","前鎮區","806"],
      ["台南市","東區","701"],["台南市","中西區","700"],["台南市","永康區","710"],["台南市","安平區","708"],
      ["桃園市","桃園區","330"],["桃園市","中壢區","320"],["桃園市","平鎮區","324"],["桃園市","八德區","334"],
      ["新竹市","東區","300"],["新竹市","北區","300"],
      ["嘉義市","東區","600"],["嘉義市","西區","600"],
      ["基隆市","仁愛區","200"],["基隆市","信義區","201"],
      ["彰化縣","彰化市","500"],["彰化縣","員林市","510"],["彰化縣","鹿港鎮","505"],
      ["宜蘭縣","宜蘭市","260"],["宜蘭縣","羅東鎮","265"]
    ],
    roads: ["中山路","中正路","民生路","民族路","和平路","成功路","忠孝路","仁愛路","信義路","復興路","文心路","台灣大道","公益路","五權路","建國路","中華路","博愛路","自由路"],
    areaCodes: ["02","02","04","07","06","03","05","08"],
    jobs: ["軟體工程師","護理師","教師","會計","平面設計師","行銷經理","廚師","司機","銀行職員","公務員","業務員","醫師","律師","記者","藥師","翻譯","警察","消防員","店員","自由接案者"],
    companies: ["台灣大哥大","中華電信","台積電","聯發科","玉山銀行","統一超商","全聯福利中心","長榮航空","中華航空","宏碁","華碩","鴻海","國泰世華銀行","富邦金控","中鋼","台塑","遠東新世紀","和碩","仁寶","緯創"]
  };
  var JP = {
    surnames: [["佐藤","satou"],["鈴木","suzuki"],["高橋","takahashi"],["田中","tanaka"],["伊藤","itou"],["山本","yamamoto"],["渡辺","watanabe"],["中村","nakamura"],["小林","kobayashi"],["加藤","katou"],["吉田","yoshida"],["山田","yamada"],["佐々木","sasaki"],["山口","yamaguchi"],["松本","matsumoto"],["井上","inoue"],["木村","kimura"],["清水","shimizu"],["山崎","yamazaki"],["森","mori"]],
    male: [["太郎","tarou"],["健一","kenichi"],["翔太","shouta"],["大輔","daisuke"],["直樹","naoki"],["拓也","takuya"],["一郎","ichirou"],["隆","takashi"],["悠太","yuuta"],["誠","makoto"]],
    female: [["花子","hanako"],["美咲","misaki"],["陽子","youko"],["恵子","keiko"],["由美","yumi"],["沙織","saori"],["裕子","yuuko"],["美香","mika"],["奈々","nana"],["里奈","rina"]],
    cities: [["東京都新宿区","東京都","160-0023"],["東京都渋谷区","東京都","150-0002"],["東京都港区","東京都","105-0001"],["東京都千代田区","東京都","100-0001"],["東京都世田谷区","東京都","154-0001"],["大阪府大阪市北区","大阪府","530-0001"],["神奈川県横浜市西区","神奈川県","220-0004"],["愛知県名古屋市中区","愛知県","460-0008"],["福岡県福岡市博多区","福岡県","812-0012"],["北海道札幌市中央区","北海道","060-0001"]],
    jobs: ["会社員","エンジニア","看護師","教師","会計士","デザイナー","営業職","料理人","運転手","銀行員","公務員","医師","弁護士","記者","薬剤師","警察官","消防士","店員"],
    companies: ["トヨタ自動車","ソニー","任天堂","パナソニック","三菱商事","ソフトバンク","楽天","ファーストリテイリング","日立製作所","富士通"]
  };
  var KR = {
    surnames: [["金","kim"],["李","lee"],["朴","park"],["崔","choi"],["鄭","jung"],["姜","kang"],["趙","cho"],["尹","yoon"],["張","jang"],["林","lim"],["韓","han"],["吳","oh"],["徐","seo"],["申","shin"],["權","kwon"]],
    male: [["民俊","minjun"],["俊赫","junhyeok"],["泰亨","taehyeong"],["志勳","jihun"],["承宇","seungwoo"],["志豪","jiho"],["賢宇","hyeonu"],["東赫","donghyeok"],["相宇","sangwoo"],["在亨","jaehyeong"]],
    female: [["書妍","seoyeon"],["智賢","jihyeon"],["恩智","eunji"],["智友","jiwoo"],["秀雅","sua"],["美英","miyoung"],["慧珍","hyejin"],["智恩","jieun"],["彩英","chaeyoung"],["秀珍","soojin"]],
    cities: [["首爾特別市","江南區","06000"],["首爾特別市","麻浦區","04000"],["首爾特別市","鐘路區","03000"],["釜山廣域市","海雲台區","48000"],["仁川廣域市","延壽區","22000"],["大邱廣域市","中區","42000"],["大田廣域市","儒城區","34000"],["京畿道城南市","盆唐區","13500"],["濟州特別自治道","濟州市","63000"]],
    roads: ["德黑蘭路","江南大路","弘大路","世宗大路","海雲台路","中央大路","松島國際路","東大邱路","大德大路","板橋路","蓮洞路"],
    jobs: ["회사원","간호사","교사","회계사","디자이너","마케터","요리사","운전기사","은행원","공무원","의사","변호사","기자","약사","경찰관","소방관","점원"],
    companies: ["삼성전자","현대자동차","LG전자","SK하이닉스","네이버","카카오","기아","포스코","롯데","CJ"]
  };
  var IT = {
    surnames: ["Rossi","Russo","Ferrari","Esposito","Bianchi","Romano","Colombo","Ricci","Marino","Greco","Bruno","Gallo","Conti","De Luca","Mancini"],
    male: ["Marco","Luca","Alessandro","Matteo","Andrea","Davide","Simone","Francesco","Giovanni","Paolo"],
    female: ["Giulia","Francesca","Sofia","Chiara","Sara","Martina","Valentina","Elena","Federica","Laura"],
    cities: [["Roma","Lazio","00100"],["Milano","Lombardia","20121"],["Napoli","Campania","80100"],["Torino","Piemonte","10121"],["Palermo","Sicilia","90100"],["Genova","Liguria","16121"],["Bologna","Emilia-Romagna","40121"],["Firenze","Toscana","50122"],["Bari","Puglia","70121"],["Catania","Sicilia","95121"]],
    roads: ["Via Roma","Via Garibaldi","Via Dante","Corso Vittorio Emanuele","Via Mazzini","Via Verdi","Piazza Navona","Via Cavour","Via Nazionale","Viale Europa"],
    jobs: ["Ingegnere","Infermiere","Insegnante","Commercialista","Designer","Cuoco","Autista","Impiegato","Medico","Avvocato","Giornalista","Farmacista","Poliziotto","Commesso"],
    companies: ["Eni","Enel","Ferrari","Fiat","Barilla","Ferrero","Luxottica","Telecom Italia","Intesa Sanpaolo","Generali"]
  };
  var US_NAMES = {
    male: ["James","John","Robert","Michael","William","David","Richard","Joseph","Thomas","Charles","Daniel","Matthew","Anthony","Mark","Donald","Steven","Paul","Andrew","Joshua","Kenneth"],
    female: ["Mary","Patricia","Jennifer","Linda","Elizabeth","Barbara","Susan","Jessica","Sarah","Karen","Nancy","Lisa","Betty","Margaret","Sandra","Ashley","Kimberly","Emily","Michelle","Amanda"],
    surnames: ["Smith","Johnson","Williams","Brown","Jones","Garcia","Miller","Davis","Rodriguez","Martinez","Hernandez","Lopez","Gonzalez","Wilson","Anderson","Thomas","Taylor","Moore","Jackson","Martin","Lee","Perez","Thompson","White","Harris","Sanchez","Clark","Ramirez","Lewis","Robinson"]
  };
  /* 城市、州、ZIP、區碼與街道名皆為真實對應；門牌號碼在生成時使用虛構高號碼。 */
  var US_STATES = [
    { code: "OR", name: "Oregon", zh: "奧勒岡州", taxFree: true, cities: [
      ["Portland","97205","503",["SW Morrison Street","NW Flanders Street","SE Hawthorne Boulevard"]],
      ["Eugene","97401","541",["Willamette Street","East 13th Avenue","Coburg Road"]],
      ["Salem","97301","503",["State Street","Commercial Street SE","Liberty Street NE"]]
    ]},
    { code: "DE", name: "Delaware", zh: "德拉瓦州", taxFree: true, cities: [
      ["Wilmington","19801","302",["Market Street","Delaware Avenue","King Street"]],
      ["Dover","19901","302",["Loockerman Street","State Street","Governors Avenue"]],
      ["Newark","19711","302",["Main Street","Delaware Avenue","Elkton Road"]]
    ]},
    { code: "MT", name: "Montana", zh: "蒙大拿州", taxFree: true, cities: [
      ["Billings","59101","406",["Montana Avenue","North 27th Street","Grand Avenue"]],
      ["Missoula","59801","406",["Higgins Avenue","Broadway Street","Reserve Street"]],
      ["Bozeman","59715","406",["Main Street","North 7th Avenue","South 19th Avenue"]]
    ]},
    { code: "NH", name: "New Hampshire", zh: "新罕布夏州", taxFree: true, cities: [
      ["Manchester","03101","603",["Elm Street","Hanover Street","South Willow Street"]],
      ["Nashua","03060","603",["Main Street","Amherst Street","Daniel Webster Highway"]],
      ["Concord","03301","603",["Main Street","Pleasant Street","Loudon Road"]]
    ]},
    { code: "AK", name: "Alaska", zh: "阿拉斯加州", taxFree: true, cities: [
      ["Anchorage","99501","907",["West 5th Avenue","C Street","Northern Lights Boulevard"]],
      ["Juneau","99801","907",["Franklin Street","Egan Drive","Glacier Highway"]],
      ["Fairbanks","99701","907",["Cushman Street","Airport Way","College Road"]]
    ]},
    { code: "CA", name: "California", zh: "加利福尼亞州", cities: [
      ["Los Angeles","90012","213",["Main Street","Spring Street","Broadway"]],
      ["San Francisco","94103","415",["Mission Street","Valencia Street","Folsom Street"]],
      ["San Diego","92101","619",["Broadway","Market Street","Harbor Drive"]]
    ]},
    { code: "TX", name: "Texas", zh: "德克薩斯州", cities: [
      ["Houston","77002","713",["Main Street","Travis Street","Smith Street"]],
      ["Dallas","75201","214",["Main Street","Elm Street","Commerce Street"]],
      ["Austin","78701","512",["Congress Avenue","Sixth Street","Guadalupe Street"]]
    ]},
    { code: "NY", name: "New York", zh: "紐約州", cities: [
      ["New York","10007","212",["Broadway","Church Street","Chambers Street"]],
      ["Buffalo","14203","716",["Main Street","Delaware Avenue","Elmwood Avenue"]]
    ]},
    { code: "FL", name: "Florida", zh: "佛羅里達州", cities: [
      ["Miami","33132","305",["Biscayne Boulevard","Flagler Street","Miami Avenue"]],
      ["Orlando","32801","407",["Orange Avenue","Colonial Drive","Magnolia Avenue"]]
    ]},
    { code: "WA", name: "Washington", zh: "華盛頓州", cities: [
      ["Seattle","98101","206",["Pine Street","Pike Street","Westlake Avenue"]],
      ["Spokane","99201","509",["Division Street","Monroe Street","Riverside Avenue"]]
    ]},
    { code: "IL", name: "Illinois", zh: "伊利諾州", cities: [
      ["Chicago","60601","312",["State Street","Michigan Avenue","Dearborn Street"]],
      ["Springfield","62701","217",["Monroe Street","Jefferson Street","MacArthur Boulevard"]]
    ]},
    { code: "PA", name: "Pennsylvania", zh: "賓夕法尼亞州", cities: [
      ["Philadelphia","19103","215",["Market Street","Broad Street","Walnut Street"]],
      ["Pittsburgh","15222","412",["Liberty Avenue","Penn Avenue","Fifth Avenue"]]
    ]},
    { code: "OH", name: "Ohio", zh: "俄亥俄州", cities: [
      ["Columbus","43215","614",["High Street","Broad Street","Third Street"]],
      ["Cleveland","44114","216",["Euclid Avenue","Superior Avenue","Ontario Street"]]
    ]},
    { code: "GA", name: "Georgia", zh: "喬治亞州", cities: [
      ["Atlanta","30303","404",["Peachtree Street","Piedmont Avenue","Marietta Street"]],
      ["Savannah","31401","912",["Bay Street","Abercorn Street","Bull Street"]]
    ]},
    { code: "NC", name: "North Carolina", zh: "北卡羅來納州", cities: [
      ["Charlotte","28202","704",["Tryon Street","Trade Street","College Street"]],
      ["Raleigh","27601","919",["Fayetteville Street","Hillsborough Street","Dawson Street"]]
    ]},
    { code: "AZ", name: "Arizona", zh: "亞利桑那州", cities: [
      ["Phoenix","85003","602",["Central Avenue","Washington Street","Jefferson Street"]],
      ["Tucson","85701","520",["Congress Street","Broadway Boulevard","Stone Avenue"]]
    ]},
    { code: "CO", name: "Colorado", zh: "科羅拉多州", cities: [
      ["Denver","80202","303",["Colfax Avenue","Broadway","Speer Boulevard"]],
      ["Colorado Springs","80903","719",["Tejon Street","Nevada Avenue","Platte Avenue"]]
    ]}
  ];
  var JOBS_EN = ["Software Engineer","Nurse","Teacher","Accountant","Designer","Marketing Manager","Chef","Driver","Bank Clerk","Civil Servant","Sales Rep","Doctor","Lawyer","Journalist","Pharmacist","Translator","Police Officer","Firefighter","Shop Assistant","Freelancer"];
  var COMPANIES_EN = ["Bright Future Ltd","Global Tech Inc","North Star Group","Blue Ocean Co","Summit Partners","Evergreen Solutions","Pioneer Labs","Atlas Industries","Horizon Media","Prime Logistics"];
  var BLOOD = ["A+","A-","B+","B-","O+","O-","AB+","AB-"];

  function rnd(n){ return Math.floor(Math.random() * n); }
  function pick(arr){ return arr[rnd(arr.length)]; }
  function digits(n){ var s = ""; for (var i = 0; i < n; i++) s += rnd(10); return s; }
  function luhnCard(){
    var brands = [
      { name: "Visa", prefixes: ["4"], len: 16, cvv: 3 },
      { name: "Mastercard", prefixes: ["51","52","53","54","55"], len: 16, cvv: 3 },
      { name: "American Express", prefixes: ["34","37"], len: 15, cvv: 4 }
    ];
    var b = pick(brands);
    var num = pick(b.prefixes);
    while (num.length < b.len - 1) num += rnd(10);
    var sum = 0, alt = true;
    for (var i = num.length - 1; i >= 0; i--) {
      var d = parseInt(num.charAt(i), 10);
      if (alt) { d *= 2; if (d > 9) d -= 9; }
      sum += d; alt = !alt;
    }
    var check = (10 - (sum % 10)) % 10;
    return { brand: b.name, number: num + check, cvvLen: b.cvv };
  }
  function fmtCard(num){ return num.replace(/(.{4})(?=.)/g, "$1 "); }
  function randomDOB(){
    var start = new Date(1955, 0, 1).getTime(), end = new Date(2007, 11, 31).getTime();
    var d = new Date(start + Math.random() * (end - start));
    var now = new Date();
    var age = now.getFullYear() - d.getFullYear();
    var m = now.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
    return { date: d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()), age: age };
  }
  function randomPassword(){
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*";
    var s = "";
    for (var i = 0; i < 12; i++) s += chars.charAt(rnd(chars.length));
    return s;
  }
  function twId(gender){
    var LETTERS = { A:10,B:11,C:12,D:13,E:14,F:15,G:16,H:17,I:34,J:18,K:19,L:20,M:21,N:22,O:35,P:23,Q:24,R:25,S:26,T:27,U:28,V:29,W:32,X:30,Y:31,Z:33 };
    var keys = Object.keys(LETTERS);
    var letter = pick(keys);
    var code = LETTERS[letter];
    var g = gender === "女性" ? 2 : 1;
    var mid = "" + g;
    for (var i = 0; i < 7; i++) mid += rnd(10);
    var all = [Math.floor(code / 10), code % 10].concat(mid.split("").map(function(x){ return +x; }));
    var weights = [1, 9, 8, 7, 6, 5, 4, 3, 2, 1];
    var sum = 0;
    for (var k = 0; k < 10; k++) sum += all[k] * weights[k];
    var check = (10 - (sum % 10)) % 10;
    return letter + mid + check;
  }
  function commonExtras(){
    var card = luhnCard();
    var expM = pad2(1 + rnd(12)), expY = String(new Date().getFullYear() + 1 + rnd(5)).slice(2);
    return {
      信用卡號: fmtCard(card.number) + "（" + card.brand + "）",
      卡片到期日: expM + "/" + expY,
      CVV: digits(card.cvvLen),
      身高: (150 + rnd(46)) + " cm",
      體重: (45 + rnd(56)) + " kg",
      血型: pick(BLOOD)
    };
  }
  function genLocal(code, usSelection){
    var gender = Math.random() < 0.5 ? "男性" : "女性";
    var dob = randomDOB();
    var ex = commonExtras();
    var d = {
      性別: gender, 生日: dob.date, 年齡: String(dob.age) + " 歲",
      信用卡號: ex.信用卡號, 卡片到期日: ex.卡片到期日, CVV: ex.CVV,
      身高: ex.身高, 體重: ex.體重, 血型: ex.血型
    };
    if (code === "us") {
      var pool = US_STATES;
      if (usSelection === "taxfree") pool = US_STATES.filter(function(st){ return st.taxFree; });
      else if (usSelection && usSelection !== "all") pool = US_STATES.filter(function(st){ return st.code === usSelection; });
      if (!pool.length) pool = US_STATES;
      var ust = pick(pool), ucity = pick(ust.cities), ustreet = pick(ucity[3]);
      var first = pick(gender === "男性" ? US_NAMES.male : US_NAMES.female), last = pick(US_NAMES.surnames);
      var useru = (first + "." + last).toLowerCase() + (10 + rnd(90));
      var house = 7800 + rnd(2100); /* 7800–9899：虛構門牌號碼 */
      function usPhone(){ return "(" + ucity[2] + ") 555-01" + pad2(rnd(100)); }
      d.姓名 = first + " " + last;
      d.地址 = house + " " + ustreet + ", " + ucity[0] + ", " + ust.code + " " + ucity[1];
      d.城市 = ucity[0]; d["州／縣市"] = ust.name + " (" + ust.code + ")"; d.郵遞區號 = ucity[1]; d.國家 = "美國";
      d.電話 = usPhone(); d.手機 = usPhone();
      d.Email = useru + "@example.com"; d.使用者名稱 = useru; d.密碼 = randomPassword();
      d.職業 = pick(JOBS_EN); d.公司 = pick(COMPANIES_EN);
    } else if (code === "tw") {
      var sn = pick(TW.surnames), gn = pick(gender === "男性" ? TW.male : TW.female);
      var city = pick(TW.cities);
      var road = pick(TW.roads), num = 1 + rnd(300);
      var addr = city[0] + city[1] + road + num + "號";
      if (Math.random() < 0.3) addr = city[0] + city[1] + road + (1 + rnd(50)) + "巷" + num + "號";
      var user = sn[1] + "." + gn[1] + (10 + rnd(90));
      var area = pick(TW.areaCodes);
      d.姓名 = sn[0] + gn[0];
      d.地址 = addr; d.城市 = city[0]; d["州／縣市"] = city[1]; d.郵遞區號 = city[2]; d.國家 = "台灣";
      d.電話 = area + "-" + digits(4) + "-" + digits(4);
      d.手機 = "09" + digits(2) + "-" + digits(3) + "-" + digits(3);
      d.Email = user + "@example.com"; d.使用者名稱 = user; d.密碼 = randomPassword();
      d.職業 = pick(TW.jobs); d.公司 = pick(TW.companies);
      d.身分證字號 = twId(gender);
    } else if (code === "jp") {
      var snj = pick(JP.surnames), gnj = pick(gender === "男性" ? JP.male : JP.female);
      var cj = pick(JP.cities);
      var userj = snj[1] + "." + gnj[1] + (10 + rnd(90));
      d.姓名 = snj[0] + " " + gnj[0] + "（" + snj[1] + " " + gnj[1] + "）";
      d.地址 = cj[0] + (1 + rnd(3)) + "丁目" + (1 + rnd(20)) + "番" + (1 + rnd(30)) + "号";
      d.城市 = cj[0]; d["州／縣市"] = cj[1]; d.郵遞區號 = cj[2]; d.國家 = "日本";
      d.電話 = "03-" + digits(4) + "-" + digits(4);
      d.手機 = "090-" + digits(4) + "-" + digits(4);
      d.Email = userj + "@example.com"; d.使用者名稱 = userj; d.密碼 = randomPassword();
      d.職業 = pick(JP.jobs); d.公司 = pick(JP.companies);
    } else if (code === "kr") {
      var snk = pick(KR.surnames), gnk = pick(gender === "男性" ? KR.male : KR.female);
      var ck = pick(KR.cities);
      var userk = snk[1] + "." + gnk[1] + (10 + rnd(90));
      d.姓名 = snk[0] + gnk[0] + "（" + snk[1] + " " + gnk[1] + "）";
      d.地址 = ck[0] + ck[1] + " " + pick(KR.roads) + " " + (1 + rnd(200)) + "號";
      d.城市 = ck[0]; d["州／縣市"] = ck[1]; d.郵遞區號 = ck[2]; d.國家 = "韓國";
      d.電話 = "02-" + digits(4) + "-" + digits(4);
      d.手機 = "010-" + digits(4) + "-" + digits(4);
      d.Email = userk + "@example.com"; d.使用者名稱 = userk; d.密碼 = randomPassword();
      d.職業 = pick(KR.jobs); d.公司 = pick(KR.companies);
    } else if (code === "it") {
      var sni = pick(IT.surnames), gni = pick(gender === "男性" ? IT.male : IT.female);
      var ci = pick(IT.cities);
      var useri = gni.toLowerCase() + "." + sni.toLowerCase().replace(/ /g, "") + (10 + rnd(90));
      d.姓名 = gni + " " + sni;
      d.地址 = pick(IT.roads) + " " + (1 + rnd(200));
      d.城市 = ci[0]; d["州／縣市"] = ci[1]; d.郵遞區號 = ci[2]; d.國家 = "義大利";
      d.電話 = "+39 06 " + digits(4) + " " + digits(4);
      d.手機 = "+39 333 " + digits(3) + " " + digits(4);
      d.Email = useri + "@example.com"; d.使用者名稱 = useri; d.密碼 = randomPassword();
      d.職業 = pick(IT.jobs); d.公司 = pick(IT.companies);
    }
    return d;
  }
  function genRemote(country, done, fail){
    fetchJSON("https://randomuser.me/api/?nat=" + country.nat + "&results=1&inc=name,gender,dob,location,phone,cell,email,login,nat", 15000)
      .then(function(j){
        var u = (j.results || [])[0];
        if (!u) throw new Error("empty");
        var dob = (u.dob && u.dob.date ? u.dob.date : "").slice(0, 10);
        var ex = commonExtras();
        var loc = u.location || {}, st = loc.street || {};
        done({
          姓名: u.name.first + " " + u.name.last,
          性別: u.gender === "female" ? "女性" : "男性",
          生日: dob, 年齡: String(u.dob.age) + " 歲",
          地址: (st.number != null ? st.number + " " : "") + (st.name || ""),
          城市: loc.city || "—", "州／縣市": loc.state || "—",
          郵遞區號: String(loc.postcode == null ? "—" : loc.postcode),
          國家: country.name,
          電話: u.phone || "—", 手機: u.cell || "—",
          Email: u.email || "—", 使用者名稱: (u.login && u.login.username) || "—",
          密碼: (u.login && u.login.password) || randomPassword(),
          職業: pick(JOBS_EN), 公司: pick(COMPANIES_EN),
          信用卡號: ex.信用卡號, 卡片到期日: ex.卡片到期日, CVV: ex.CVV,
          身高: ex.身高, 體重: ex.體重, 血型: ex.血型
        });
      })
      .catch(function(){ fail(); });
  }

  body.innerHTML =
    '<div class="verdict"><b>以下皆為虛構測試資料，非真實個人資料</b><div class="v-sub">僅供開發測試、填表練習使用，請勿拿去冒充他人或從事詐騙。</div></div>' +
    '<div class="row" style="margin-top:14px">' +
      '<div class="field" style="flex:1 1 160px"><label for="idgCountry">國家</label><select class="select" id="idgCountry">' +
        COUNTRIES.map(function(c, i){ return '<option value="' + c.code + '"' + (i === 0 ? " selected" : "") + ">" + c.name + "</option>"; }).join("") +
      "</select></div>" +
      '<div class="field" id="idgUsStateField" style="flex:1 1 220px;display:none"><label for="idgUsState">美國州別</label><select class="select" id="idgUsState">' +
        '<option value="all" selected>全部州（隨機）</option>' +
        '<optgroup label="免消費稅州">' +
          '<option value="taxfree">免消費稅州（隨機）</option>' +
          US_STATES.filter(function(st){ return st.taxFree; }).map(function(st){
            return '<option value="' + st.code + '">' + st.name + " " + st.zh + " (" + st.code + ")" + (st.code === "AK" ? "（地方稅除外）" : "") + "</option>";
          }).join("") +
        "</optgroup>" +
      "</select></div>" +
      '<button type="button" class="btn" id="idgGen" style="align-self:flex-end">重新產生</button>' +
    "</div>" +
    '<div class="status-line" id="idgStatus"></div>' +
    '<div id="idgFields" style="margin-top:6px"></div>' +
    '<div class="row" style="margin-top:14px"><button type="button" class="btn" id="idgCopyAll">全部複製</button></div>' +
    '<hr class="divider">' +
    '<h3 class="subhead">臨時信箱（只能收信）</h3>' +
    '<p class="note">臨時信箱由瞬郵 Blink Mail 提供（@inbox.blink-mail.kdns.fr），點進來就自動建立一個。</p>' +
    '<ul class="note-list">' +
      '<li><span class="num">60 分鐘</span>內有效，每 <span class="num">10 秒</span>自動檢查一次</li>' +
      '<li>想換一個再按按鈕</li>' +
      '<li><b>臨時信箱只能收信，不能寄信</b></li>' +
    '</ul>' +
    '<div class="row">' +
      '<button type="button" class="btn" id="idgMailCreate">建立臨時信箱</button>' +
    "</div>" +
    '<div id="idgMailBox" style="display:none;margin-top:12px">' +
      '<dl class="kv"><dt>信箱地址</dt><dd><span id="idgMailAddr">—</span> <button type="button" class="btn-ghost" id="idgMailCopy" style="height:32px;padding:0 12px;font-size:13px">複製</button></dd></dl>' +
      '<div class="row" style="margin-top:10px"><button type="button" class="btn-ghost" id="idgMailRefresh">重新整理收件匣</button></div>' +
      '<div id="idgMsgList" style="margin-top:10px"></div>' +
      '<div class="verdict" id="idgMsgDetail" style="display:none;margin-top:10px"></div>' +
    "</div>" +
    '<div class="status-line" id="idgMailStatus"></div>';

  var current = {};
  var seq = 0;
  function renderFields(){
    var box = $("#idgFields", body);
    box.innerHTML = "";
    FIELD_ORDER.forEach(function(k){
      if (!(k in current)) return;
      var row = ce("div", "idg-row");
      var b = ce("b", "", esc(k));
      var v = ce("span", "v", esc(current[k]));
      var btn = ce("button", "btn-ghost", "複製");
      btn.type = "button";
      btn.addEventListener("click", function(){ copyText(current[k], k + "已複製"); });
      row.appendChild(b); row.appendChild(v); row.appendChild(btn);
      box.appendChild(row);
    });
  }
  function generate(){
    var code = $("#idgCountry", body).value;
    var country = COUNTRIES.filter(function(c){ return c.code === code; })[0] || COUNTRIES[0];
    var usField = $("#idgUsStateField", body);
    if (usField) usField.style.display = code === "us" ? "" : "none";
    var my = ++seq;
    setStatus($("#idgStatus", body), "產生資料中…");
    if (country.nat) {
      genRemote(country, function(data){
        if (my !== seq) return;
        current = data;
        if (mail.address) current["Email"] = mail.address;
        renderFields();
        setStatus($("#idgStatus", body), "已產生一組" + country.name + "的測試資料。", "ok");
      }, function(){
        if (my !== seq) return;
        setStatus($("#idgStatus", body), "資料服務暫時無法連線，請按「重新產生」再試一次。", "err");
      });
    } else {
      current = genLocal(code, $("#idgUsState", body) ? $("#idgUsState", body).value : "all");
      if (mail.address) current["Email"] = mail.address;
      renderFields();
      setStatus($("#idgStatus", body), "已產生一組" + country.name + "的測試資料。", "ok");
    }
  }
  $("#idgCountry", body).addEventListener("change", generate);
  $("#idgUsState", body).addEventListener("change", generate);
  $("#idgGen", body).addEventListener("click", generate);
  $("#idgCopyAll", body).addEventListener("click", function(){
    var lines = FIELD_ORDER.filter(function(k){ return k in current; }).map(function(k){ return k + "：" + current[k]; });
    if (lines.length) copyText(lines.join("\n"), "全部資料已複製");
  });

  /* --- 臨時信箱（瞬郵 Blink Mail，經 Cloudflare Worker 代理，只能收信） --- */
  var BLINK_API = "https://blink-api.dududu.kdns.fr";
  var BLINK_STORE_KEY = "tool-blink-mailbox";
  var mail = { id: null, token: null, address: null, expiresAt: 0, timer: null, msgs: [] };
  function mailStatus(text, kind){ setStatus($("#idgMailStatus", body), text, kind); }
  function fmtDate(ms){
    var d = new Date(ms);
    if (isNaN(d.getTime())) return String(ms || "");
    function p(n){ return String(n).padStart(2, "0"); }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }
  function loadSaved(){
    try {
      var raw = sessionStorage.getItem(BLINK_STORE_KEY);
      if (!raw) return null;
      var mb = JSON.parse(raw);
      if (!mb || !mb.id || !mb.token || !mb.address || !mb.expiresAt) return null;
      if (mb.expiresAt < Date.now() + 60000) return null;
      return mb;
    } catch (_e) { return null; }
  }
  function saveStored(mb){
    try { sessionStorage.setItem(BLINK_STORE_KEY, JSON.stringify(mb)); } catch (_e) {}
  }
  function clearStored(){
    try { sessionStorage.removeItem(BLINK_STORE_KEY); } catch (_e) {}
  }
  function pickLocalPart(){
    var name = (current["使用者名稱"] || "").replace(/[^a-zA-Z0-9._-]/g, "").toLowerCase();
    name = name.replace(/^[._-]+/, "").replace(/[._-]+$/, "").slice(0, 24);
    return name.length >= 3 ? name : null;
  }
  function applyMailbox(mb){
    mail.id = mb.id; mail.token = mb.token; mail.address = mb.address; mail.expiresAt = mb.expiresAt;
    $("#idgMailAddr", body).textContent = mb.address;
    $("#idgMailBox", body).style.display = "";
    $("#idgMailCreate", body).textContent = "換一個臨時信箱";
    mailStatus("臨時信箱已建立（60 分鐘內有效），開始收信。", "ok");
    if (Object.keys(current).length) { current["Email"] = mb.address; renderFields(); }
    refreshMessages();
    if (mail.timer) clearInterval(mail.timer);
    mail.timer = setInterval(function(){
      if (!document.body.contains(body)) { clearInterval(mail.timer); mail.timer = null; return; }
      if (Date.now() > mail.expiresAt) { clearInterval(mail.timer); mail.timer = null; createMailbox(true); return; }
      refreshMessages(true);
    }, 10000);
  }
  function createMailbox(force){
    var btn = $("#idgMailCreate", body);
    if (!force) {
      var saved = loadSaved();
      if (saved) { applyMailbox(saved); return; }
    } else {
      clearStored();
    }
    btn.disabled = true;
    btn.textContent = "正在建立信箱…";
    mailStatus("正在建立臨時信箱…");
    var localPart = pickLocalPart();
    var round = 0;
    function attempt(){
      round++;
      var payload = (localPart && round === 1) ? { localPart: localPart } : {};
      return fetch(BLINK_API + "/api/mailboxes", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload)
      }).then(function(r){
        return r.json().then(function(j){ return { ok: r.ok, status: r.status, j: j }; });
      }).then(function(res){
        if (!res.ok) throw new Error("create " + res.status + " " + ((res.j && res.j.error) || ""));
        return res.j;
      }).then(function(mb){
        if (!mb || !mb.id || !mb.token || !mb.address) throw new Error("bad mailbox");
        saveStored(mb);
        applyMailbox(mb);
      }).catch(function(e){
        if (round === 1 && localPart) { localPart = null; return attempt(); }
        if (round < 3) {
          mailStatus("建立失敗，正在重試（第 " + round + " 次）…");
          return new Promise(function(res){ setTimeout(res, 2000); }).then(attempt);
        }
        throw e;
      });
    }
    attempt().catch(function(){
      mailStatus("臨時信箱建立失敗，請按「重新建立臨時信箱」再試一次。", "err");
      btn.textContent = "重新建立臨時信箱";
    }).then(function(){ btn.disabled = false; });
  }
  function refreshMessages(quiet){
    if (!mail.token || !mail.id) return;
    fetch(BLINK_API + "/api/messages?mailboxId=" + encodeURIComponent(mail.id), { headers: { "x-mailbox-token": mail.token, "Accept": "application/json" } })
      .then(function(r){
        if (r.status === 401) { clearStored(); mail.id = null; mail.token = null; createMailbox(true); throw new Error("unauthorized"); }
        if (!r.ok) throw new Error("msgs " + r.status);
        return r.json();
      })
      .then(function(j){
        var list = (j.messages || []).filter(function(m){ return m.direction === "inbound"; });
        mail.msgs = list.map(function(m){
          return { id: m.id, subject: m.subject || "（無主旨）", from: { address: m.fromAddress || "未知寄件人" }, createdAt: fmtDate(m.createdAt), text: m.textBody || "", html: m.htmlBody || "", attachments: m.attachments || [] };
        });
        renderMsgList();
        if (!quiet) mailStatus(mail.msgs.length ? "收件匣有 " + mail.msgs.length + " 封信。" : "收件匣目前沒有信。", "ok");
      })
      .catch(function(e){ if (e && e.message === "unauthorized") return; if (!quiet) mailStatus("讀取信件失敗，請按重新整理再試。", "err"); });
  }
  function renderMsgList(){
    var box = $("#idgMsgList", body);
    if (!mail.msgs.length) {
      box.innerHTML = '<div class="rec"><span>還沒有收到信。把上面的信箱地址拿去註冊或訂閱，信就會出現在這裡。</span></div>';
      return;
    }
    box.innerHTML = "";
    mail.msgs.forEach(function(m){
      var b = ce("button", "msg-item");
      b.type = "button";
      var from = (m.from && (m.from.address || m.from.name)) || "未知寄件人";
      b.innerHTML = "<b>" + esc(m.subject || "（無主旨）") + "</b><small>" + esc(from) + " · " + esc(String(m.createdAt || "").replace("T", " ").slice(0, 16)) + "</small>";
      b.addEventListener("click", function(){ readMessage(m.id); });
      box.appendChild(b);
    });
  }
  function readMessage(id){
    var det = $("#idgMsgDetail", body);
    det.style.display = "";
    var m = null;
    mail.msgs.forEach(function(x){ if (x.id === id) m = x; });
    if (!m) { det.innerHTML = "信件讀取失敗，請再試一次。"; return; }
    var html = "<b>" + esc(m.subject || "（無主旨）") + "</b><div class=\"v-sub\">寄件人：" + esc((m.from && m.from.address) || "未知寄件人") + "<br>時間：" + esc(String(m.createdAt || "")) + "</div>";
    if (m.text) html += "<div style=\"white-space:pre-wrap;margin-top:10px\">" + esc(m.text) + "</div>";
    else if (m.html) html += "<div style=\"margin-top:10px\">" + m.html + "</div>";
    else html += "<div class=\"v-sub\" style=\"margin-top:10px\">這封信沒有內文。</div>";
    if (m.attachments && m.attachments.length) {
      html += "<div class=\"v-sub\" style=\"margin-top:10px\">附件：" + m.attachments.map(function(a){ return esc(a.filename || "附件"); }).join("、") + "</div>";
    }
    det.innerHTML = html;
  }
  $("#idgMailCreate", body).addEventListener("click", function(){ createMailbox(true); });
  $("#idgMailRefresh", body).addEventListener("click", function(){ refreshMessages(false); });
  $("#idgMailCopy", body).addEventListener("click", function(){ if (mail.address) copyText(mail.address, "信箱地址已複製"); });

  generate();
  createMailbox(); /* 點進來就自動建立一個臨時信箱，失敗自動重試；按鈕只留給想換一個的人 */
};
