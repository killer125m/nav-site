/* 格漫成影收集（擴充功能版）：與工具頁書籤小工具同一套邏輯。
   自動捲動載入懶載入圖，收集已載入大圖（過濾小圖/icon/logo/svg/data/blob、去重、保持頁面順序），
   回傳要開啟的格漫成影網址；圖片太多網址太長時改複製到剪貼簿，回傳 #paste=1。
   只處理使用者瀏覽器已載入的圖，不經伺服器、不繞登入/付費牆/防護。 */
window.__gemanCollect = function () {
  function bestSrcset(ss) {
    var best = null, bestW = -1;
    String(ss || "").split(",").forEach(function (part) {
      var bits = part.trim().split(/\s+/); if (!bits[0]) return;
      var w = 0;
      if (bits[1] && /^\d+w$/.test(bits[1])) w = parseInt(bits[1], 10);
      else if (bits[1] && /^\d+(\.\d+)?x$/.test(bits[1])) w = parseFloat(bits[1]) * 1000;
      if (w >= bestW) { bestW = w; best = bits[0]; }
    });
    return best;
  }
  function collect() {
    var seen = {}, urls = [];
    function consider(raw, img) {
      if (!raw) return;
      raw = String(raw).trim();
      if (!raw || /^(data|blob|javascript):/i.test(raw)) return;
      var abs;
      try { abs = new URL(raw, location.href).href; } catch (e) { return; }
      if (!/^https?:/i.test(abs) || seen[abs]) return;
      var low = abs.toLowerCase();
      if (/\.svg(\?|#|$)/.test(low)) return;
      if (/(favicon|sprite|icon|logo|avatar|emoji|badge|button|blank|spacer|pixel|tracking|loading|placeholder)/.test(low)) return;
      if (img) {
        var nw = img.naturalWidth || 0, nh = img.naturalHeight || 0;
        var dw = img.clientWidth || 0, dh = img.clientHeight || 0;
        if (nw > 0 && nh > 0 && (nw < 250 || nh < 250)) return;
        if (nw === 0 && dw > 0 && dw < 120 && dh > 0 && dh < 120) return;
      }
      seen[abs] = 1; urls.push(abs);
    }
    Array.prototype.forEach.call(document.images || [], function (img) {
      consider(img.currentSrc || img.getAttribute("data-src") || img.getAttribute("data-original") ||
        img.getAttribute("data-lazy-src") || img.getAttribute("data-url") ||
        (img.getAttribute("srcset") ? bestSrcset(img.getAttribute("srcset")) : null) ||
        img.getAttribute("src"), img);
      consider(img.getAttribute("data-src") || img.getAttribute("data-original"), img);
    });
    Array.prototype.forEach.call(document.querySelectorAll("picture source[srcset]"), function (src) {
      consider(bestSrcset(src.getAttribute("srcset")), null);
    });
    return urls;
  }
  function deliver(urls) {
    if (!urls.length) {
      alert("這一頁還沒有載入好的大圖。請確認漫畫圖有顯示出來，再按一次「格漫成影收集」。");
      return { target: "https://iiuume.com/tools/comic/", count: 0 };
    }
    var payload = urls.join("\n");
    var target = "https://iiuume.com/tools/comic/#imgs=" + encodeURIComponent(payload);
    if (target.length <= 30000) return { target: target, count: urls.length };
    function fallbackCopy() {
      var ta = document.createElement("textarea");
      ta.value = payload; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.focus(); ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      ta.remove();
    }
    var done = function () {
      alert("圖片太多（" + urls.length + " 張），網址放不下，已把圖片網址複製起來。開啟格漫成影後，貼到「貼網址」框再按「讀取網址」。");
      return { target: "https://iiuume.com/tools/comic/#paste=1", count: urls.length };
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(payload).then(done, function () { fallbackCopy(); return done(); });
    }
    fallbackCopy();
    return done();
  }
  /* 自動捲動：一步步捲到底觸發懶載入，最多約 20 秒，捲完回原位置再收集 */
  return new Promise(function (resolve) {
    var startY = window.scrollY || 0;
    var tip = document.createElement("div");
    tip.textContent = "格漫成影收集：正在自動往下滑載入圖片…";
    tip.style.cssText = "position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:2147483647;background:rgba(8,12,20,.92);color:#e0f2fe;border:1px solid #22d3ee;border-radius:999px;padding:10px 18px;font-size:15px;font-family:system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.4)";
    if (document.body) document.body.appendChild(tip);
    var steps = 0, lastH = 0, sameCount = 0;
    function docH() { return Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0); }
    function step() {
      var h = docH(), vh = window.innerHeight || 800;
      var y = window.scrollY || 0;
      if (h === lastH) sameCount++; else { sameCount = 0; lastH = h; }
      if ((y + vh >= h - 4 && sameCount >= 2) || steps >= 70) {
        setTimeout(function () {
          window.scrollTo(0, startY);
          if (tip.parentNode) tip.parentNode.removeChild(tip);
          resolve(deliver(collect()));
        }, 700);
        return;
      }
      steps++;
      window.scrollTo(0, Math.min(y + Math.floor(vh * 0.9), h));
      setTimeout(step, 260);
    }
    step();
  });
};
