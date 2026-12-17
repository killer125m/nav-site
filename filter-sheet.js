/* 篩選底部面板 2026-12-17：類型／地區全展開多選、評分分佈圖＋最低評分滑桿、即時符合數量 */
(function () {
  var BUCKETS = [
    { label: '3.5分以下', min: 0, max: 3.5 },
    { label: '3.5–4.0', min: 3.5, max: 4.0 },
    { label: '4.0–4.3', min: 4.0, max: 4.3 },
    { label: '4.3–4.6', min: 4.3, max: 4.6 },
    { label: '4.6分以上', min: 4.6, max: 5.01 }
  ];

  function uniqCounts(stores, key) {
    var m = {};
    stores.forEach(function (s) { var v = s[key]; if (v) m[v] = (m[v] || 0) + 1; });
    return Object.keys(m).sort(function (a, b) { return m[b] - m[a] || a.localeCompare(b, 'zh-Hant'); })
      .map(function (v) { return { value: v, count: m[v] }; });
  }

  function matches(s, st) {
    if (st.cats.size && !st.cats.has(s.category)) return false;
    if (st.areas.size && !st.areas.has(s.areaShort)) return false;
    if (st.prices && st.prices.size && !st.prices.has(s.priceLevel)) return false;
    if (st.minRating > 0 && (s.rating == null || s.rating < st.minRating)) return false;
    return true;
  }

  window.FilterSheet = {
    create: function (opts) {
      var stores = opts.stores, onApply = opts.onApply, unit = opts.unit || '家';
      var applied = { cats: new Set(), areas: new Set(), prices: new Set(), minRating: 0 };
      var temp = null;

      var backdrop = document.createElement('div');
      backdrop.className = 'fs-backdrop';
      var sheet = document.createElement('div');
      sheet.className = 'fs-sheet';
      sheet.setAttribute('role', 'dialog');
      sheet.setAttribute('aria-modal', 'true');
      sheet.setAttribute('aria-label', '篩選店家');
      sheet.innerHTML =
        '<div class="fs-grab"></div>' +
        '<div class="fs-head"><h2>篩選</h2><button type="button" class="fs-close" aria-label="關閉篩選">✕</button></div>' +
        '<div class="fs-body">' +
          '<section class="fs-sec"><h3>想吃什麼類型</h3><div class="fs-opts" data-group="cats"></div></section>' +
          '<section class="fs-sec"><h3>每人預算多少（估計）</h3><div class="fs-hist" data-hist="price"></div><div class="fs-hist-labels" data-labels="price"></div><div class="fs-opts" data-group="prices" style="margin-top:12px"></div><p class="fs-note">依店家類型估計的每人花費，實際以店家為準。</p></section>' +
          '<section class="fs-sec"><h3>在哪一區</h3><div class="fs-opts" data-group="areas"></div></section>' +
          '<section class="fs-sec"><h3>Google 評分至少幾分</h3><div class="fs-hist" data-hist="rating"></div><div class="fs-hist-labels" data-labels="rating"></div>' +
            '<div class="fs-slider-row"><label for="fsRating">最低評分</label>' +
            '<input class="fs-slider" id="fsRating" type="range" min="0" max="5" step="0.1" value="0">' +
            '<output id="fsRatingOut">不限</output></div>' +
            '<p class="fs-note" id="fsNoRating"></p></section>' +
        '</div>' +
        '<div class="fs-foot"><button type="button" class="fs-clear">清除</button>' +
        '<button type="button" class="fs-apply"></button></div>';
      document.body.appendChild(backdrop);
      document.body.appendChild(sheet);

      var groups = { cats: uniqCounts(stores, 'category'), areas: uniqCounts(stores, 'areaShort') };
      Object.keys(groups).forEach(function (g) {
        var box = sheet.querySelector('[data-group="' + g + '"]');
        groups[g].forEach(function (o) {
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'fs-opt'; b.setAttribute('aria-pressed', 'false');
          b.dataset.group = g; b.dataset.value = o.value;
          b.innerHTML = '';
          b.appendChild(document.createTextNode(o.value + ' '));
          var n = document.createElement('span'); n.className = 'n'; n.textContent = o.count;
          b.appendChild(n);
          b.addEventListener('click', function () {
            if (temp[g].has(o.value)) temp[g].delete(o.value); else temp[g].add(o.value);
            refresh();
          });
          box.appendChild(b);
        });
      });

      var PRICE_LABELS = {1:'200元內',2:'200–400元',3:'400–800元',4:'800元以上'};
      var PRICE_SHORT = {1:'200內',2:'200–400',3:'400–800',4:'800以上'};
      var pbox = sheet.querySelector('[data-group="prices"]');
      [1,2,3,4].forEach(function(lv){
        var cnt = stores.filter(function(s){return s.priceLevel===lv;}).length;
        var b=document.createElement('button'); b.type='button'; b.className='fs-opt';
        b.setAttribute('aria-pressed','false'); b.dataset.group='prices'; b.dataset.value=lv;
        b.appendChild(document.createTextNode(PRICE_LABELS[lv]+' '));
        var n=document.createElement('span'); n.className='n'; n.textContent=cnt; b.appendChild(n);
        b.addEventListener('click',function(){ if(temp.prices.has(lv))temp.prices.delete(lv); else temp.prices.add(lv); refresh(); });
        pbox.appendChild(b);
      });
      var phist = sheet.querySelector('[data-hist="price"]');
      var plabels = sheet.querySelector('[data-labels="price"]');
      var pcounts=[1,2,3,4].map(function(lv){return stores.filter(function(s){return s.priceLevel===lv;}).length;});
      var pmax=Math.max.apply(null,pcounts.concat([1]));
      [1,2,3,4].forEach(function(lv,i){
        var bar=document.createElement('div'); bar.className='fs-bar'; bar.dataset.level=lv;
        bar.style.height=Math.max(6,Math.round(pcounts[i]/pmax*100))+'%';
        bar.innerHTML='<span>'+pcounts[i]+'</span>'; phist.appendChild(bar);
        var lab=document.createElement('span'); lab.textContent=PRICE_SHORT[lv]; plabels.appendChild(lab);
      });
      var hist = sheet.querySelector('[data-hist="rating"]');
      var labels = sheet.querySelector('[data-labels="rating"]');
      var bucketCounts = BUCKETS.map(function (bk) {
        return stores.filter(function (s) { return s.rating != null && s.rating >= bk.min && s.rating < bk.max; }).length;
      });
      var maxCount = Math.max.apply(null, bucketCounts.concat([1]));
      BUCKETS.forEach(function (bk, i) {
        var bar = document.createElement('div');
        bar.className = 'fs-bar';
        bar.style.height = Math.max(6, Math.round(bucketCounts[i] / maxCount * 100)) + '%';
        bar.innerHTML = '<span>' + bucketCounts[i] + '</span>';
        hist.appendChild(bar);
        var lab = document.createElement('span'); lab.textContent = bk.label;
        labels.appendChild(lab);
      });
      var noRating = stores.filter(function (s) { return s.rating == null; }).length;
      sheet.querySelector('#fsNoRating').textContent = noRating
        ? '另有 ' + noRating + ' 間尚無 Google 評分，設定最低評分後不會列入。' : '';

      var slider = sheet.querySelector('#fsRating');
      var out = sheet.querySelector('#fsRatingOut');
      var applyBtn = sheet.querySelector('.fs-apply');
      slider.addEventListener('input', function () { temp.minRating = parseFloat(slider.value); refresh(); });

      function refresh() {
        sheet.querySelectorAll('.fs-opt').forEach(function (b) {
          b.setAttribute('aria-pressed', temp[b.dataset.group].has(b.dataset.group==='prices'?parseInt(b.dataset.value,10):b.dataset.value) ? 'true' : 'false');
        });
        out.textContent = temp.minRating > 0 ? temp.minRating.toFixed(1) + ' 分以上' : '不限';
        phist.querySelectorAll('.fs-bar').forEach(function(bar){
          bar.classList.toggle('on', !temp.prices.size || temp.prices.has(parseInt(bar.dataset.level,10)));
        });
        hist.querySelectorAll('.fs-bar').forEach(function (bar, i) {
          bar.classList.toggle('on', temp.minRating <= 0 || BUCKETS[i].max > temp.minRating);
        });
        var n = stores.filter(function (s) { return matches(s, temp); }).length;
        applyBtn.textContent = '查看 ' + n + ' ' + unit;
        applyBtn.disabled = n === 0;
      }

      function open() {
        temp = { cats: new Set(applied.cats), areas: new Set(applied.areas), prices: new Set(applied.prices), minRating: applied.minRating };
        slider.value = temp.minRating;
        refresh();
        backdrop.classList.add('open'); sheet.classList.add('open');
        document.body.classList.add('fs-open');
        document.body.style.overflow = 'hidden';
      }
      function close() {
        backdrop.classList.remove('open'); sheet.classList.remove('open');
        document.body.classList.remove('fs-open');
        document.body.style.overflow = '';
      }
      backdrop.addEventListener('click', close);
      sheet.querySelector('.fs-close').addEventListener('click', close);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
      sheet.querySelector('.fs-clear').addEventListener('click', function () {
        temp = { cats: new Set(), areas: new Set(), prices: new Set(), minRating: 0 };
        slider.value = 0; refresh();
      });
      applyBtn.addEventListener('click', function () {
        applied = temp; close();
        onApply(stores.filter(function (s) { return matches(s, applied); }),
          applied.cats.size + applied.areas.size + applied.prices.size + (applied.minRating > 0 ? 1 : 0));
      });

      return { open: open };
    }
  };
})();
