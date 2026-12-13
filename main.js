/* ==========================================================================
   zako 老师 · 个人主页 · 交互脚本
   --------------------------------------------------------------------------
<<<<<<< HEAD
   五件事，全部零依赖、无构建步骤：
=======
   四件事，全部零依赖、无构建步骤：
>>>>>>> fbdfb2c8863aede95632d00b482931351559c665
     1. GlyphSwell —— 全屏字符场背景（静止空白，随指针发环形波）
     2. Reveal     —— 文字色块揭示 / 图片擦除揭示的 .play 触发
     3. I18n       —— 同一页面内原地切换四种语言（不跳转、不刷新）
     4. Copy       —— 群号这类文字的一键复制
<<<<<<< HEAD
     5. Donate     —— 左上角打赏按钮与赞赏码弹层
=======
>>>>>>> fbdfb2c8863aede95632d00b482931351559c665

   所有功能在脚本缺失或 prefers-reduced-motion 下都会优雅降级。
   设计语言与交互逻辑沿用 AL-1S 样式包。
   ========================================================================== */
(function () {
  "use strict";

  var reducedMQ = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ========================================================================
     1. GlyphSwell：指针波纹字符场
     ------------------------------------------------------------------------
     指针每进入一个新格子就在该处注册一个波源（最多 14 个，140ms 节流），
     波以 age*17 的速度向外扩张成一条高斯环带；环带经过的格子按强度从
     字符梯度 ·:-+=*# 里取更密的字符、更亮的墨色，强度最高时换成波峰深蓝。
     静止时没有任何内容 → 直接停止 rAF，空闲零开销。
     ====================================================================== */
  function initGlyphSwell(host) {
    if (!host) return;
    var COLORS = ["#eef1f6", "#2563eb", "#1e3a8a"]; // 底 / 墨 / 波峰
    var RAMP = "·:-+=*#";                            // 由静到响的字符梯度
    var BASE_CELL = 15;                              // 网格边长（CSS px）
    var MAX_SWELLS = 14;
    var LIFETIME = 6;                                // 秒，之后的波被丢弃

    var canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    host.prepend(canvas);
    var ctx = canvas.getContext("2d");
    if (!ctx) {
      canvas.remove();
      return;
    }

    var reduced = reducedMQ.matches;
    var coarse = !window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var size = coarse ? Math.round(BASE_CELL * 0.85) : BASE_CELL;
    var L = RAMP.length;

    /* 字形图集：每个字符预先在“墨色”“波峰色”下各画一次，绘制时只做 drawImage */
    var atlas = document.createElement("canvas");
    var S = Math.ceil(size * dpr);
    atlas.width = S * L;
    atlas.height = S * 2;
    var a = atlas.getContext("2d");
    function paintAtlas() {
      a.clearRect(0, 0, atlas.width, atlas.height);
      a.textAlign = "center";
      a.textBaseline = "middle";
      a.font =
        "700 " + Math.round(size * 0.9 * dpr) +
        'px -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif';
      [COLORS[1], COLORS[2]].forEach(function (c, row) {
        a.fillStyle = c;
        for (var i = 0; i < L; i++) {
          a.fillText(RAMP[i], i * S + S / 2, row * S + S / 2 + dpr * 0.5);
        }
      });
    }
    paintAtlas();

    var W = 0, H = 0, cols = 0, rows = 0;
    var raf = 0, visible = true, last = 0, lastCell = -1, lastSpawn = 0;
    var swells = [];
    var t0 = performance.now();
    function now() { return (performance.now() - t0) / 1000; }

    function resize() {
      var w = host.clientWidth, h = host.clientHeight;
      if (w === W && h === H) return;
      W = w;
      H = h;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      cols = Math.ceil(W / size) + 1;
      rows = Math.ceil(H / size) + 1;
    }

    function frame(t) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      while (swells.length && t - swells[0].t > LIFETIME) swells.shift();
      if (!swells.length) return;

      var ox = ((W - (cols - 1) * size) / 2) * dpr;
      var oy = ((H - (rows - 1) * size) / 2) * dpr;

      for (var j = 0; j < rows; j++) {
        for (var i = 0; i < cols; i++) {
          var v = 0;
          for (var k = 0; k < swells.length; k++) {
            var s = swells[k];
            var age = t - s.t;
            var d = Math.hypot(i - s.x, j - s.y);
            var front = age * 17;                       // 波前扩散像素
            var band = Math.exp(-Math.pow(d - front, 2) / 5); // 高斯环带
            if (band < 0.01) continue;
            v += (s.a * band * Math.exp(-age * 0.55)) / (1 + d * 0.015);
          }
          if (v < 0.035) continue;
          var lv = Math.min(L - 1, Math.floor(v * L * 1.05));
          var crest = v > 0.8 ? 1 : 0;                  // 波峰换深蓝
          ctx.globalAlpha = Math.min(1, 0.25 + v * 1.3);
          ctx.drawImage(atlas, lv * S, crest * S, S, S,
            ox + i * size * dpr - S / 2, oy + j * size * dpr - S / 2, S, S);
        }
      }
      ctx.globalAlpha = 1;
    }

    function loop(ms) {
      if (!visible || document.hidden) { raf = 0; return; }
      raf = requestAnimationFrame(loop);
      if (ms - last < (coarse ? 33 : 24)) return;       // 约 40/30fps 封顶
      last = ms;
      resize();
      frame(now());
      if (!swells.length) {                             // 场已空 → 停机
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }
    function wake() {
      if (!reduced && !raf && visible && !document.hidden) {
        raf = requestAnimationFrame(loop);
      }
    }

    function at(e) {
      var r = host.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      if (x < 0 || y < 0 || x > r.width || y > r.height) return null;
      return { x: x / size, y: y / size };
    }
    // 指针每进入一个新格子发一次波，最多每 140ms 一次
    function onMove(e) {
      var c = at(e);
      if (!c) return;
      var id = Math.floor(c.y) * 10000 + Math.floor(c.x), t = now();
      if (id === lastCell || t - lastSpawn < 0.14) return;
      lastCell = id;
      lastSpawn = t;
      swells.push({ x: c.x, y: c.y, t: t, a: 0.8 });
      if (swells.length > MAX_SWELLS) swells.shift();
      wake();
    }
    // 点击 = 更强的波
    function onDown(e) {
      var c = at(e);
      if (!c) return;
      swells.push({ x: c.x, y: c.y, t: now(), a: 1.6 });
      lastSpawn = now();
      wake();
    }

    // 等宽字体就绪后重画一次图集，避免用回退字形
    var alive = true;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        if (alive) paintAtlas();
      });
    }

    resize();
    var io = new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      wake();
    });
    io.observe(host);
    var ro = new ResizeObserver(function () { resize(); });
    ro.observe(host);
    document.addEventListener("visibilitychange", wake);

    function bind() {
      if (reduced) return;
      if (!coarse) window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
    }
    function unbind() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
    }
    bind();

    // 运行时切换“减少动态效果”时即时生效
    if (reducedMQ.addEventListener) {
      reducedMQ.addEventListener("change", function (ev) {
        reduced = ev.matches;
        if (reduced) { unbind(); swells.length = 0; }
        else { bind(); wake(); }
        var c = canvas.getContext("2d");
        if (c) c.clearRect(0, 0, canvas.width, canvas.height);
      });
    }

    window.addEventListener("pagehide", function () {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      unbind();
      canvas.remove();
    }, { once: true });
  }

  /* ========================================================================
     2. Reveal：给 tba / img-reveal 加 .play
     ------------------------------------------------------------------------
     文字：一进入视口就播（rootMargin 0，不提前也不延后），播完立刻断开观察，
           所以每次打开页面每块文字最多播一次。
     图片：需要“进入视口 + 图片已解码”两条件齐备才播，避免擦除卡在半途。
     data-tba-animate="false" 表示加载即播（Hero 用）。
     有 IO 时给 <html> 加 .reveal-ready，让 CSS 的“3.5s 兜底显形”只对没有脚本 /
     没有 IO 的情况生效，避免兜底先让文字显形、滚动到位又重播一次。
     ====================================================================== */
  function initReveal() {
    var reduced = reducedMQ.matches;
    var hasIO = typeof window.IntersectionObserver === "function";

    if (hasIO) document.documentElement.classList.add("reveal-ready");

    var tbas = document.querySelectorAll(".tba");
    for (var i = 0; i < tbas.length; i++) {
      (function (el) {
        if (reduced || !hasIO || el.getAttribute("data-tba-animate") === "false") {
          el.classList.add("play");
          return;
        }
        var io = new IntersectionObserver(function (entries, obs) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              el.classList.add("play");
              obs.disconnect();
            }
          });
        }, { rootMargin: "0px" });
        io.observe(el);
      })(tbas[i]);
    }

    var reveals = document.querySelectorAll(".img-reveal");
    for (var j = 0; j < reveals.length; j++) {
      (function (host) {
        var img = host.querySelector("img");
        if (!img) return;
        if (reduced || !hasIO) { host.classList.add("play"); return; }
        var armed = false;
        function maybePlay() {
          if (armed && img.complete && img.naturalWidth > 0) {
            host.classList.add("play");
          }
        }
        var io = new IntersectionObserver(function (entries, obs) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              armed = true;
              maybePlay();
              obs.disconnect();
            }
          });
        }, { rootMargin: "0px" });
        io.observe(host);
        img.addEventListener("load", maybePlay, { once: true });
        maybePlay();
      })(reveals[j]);
    }

    // 兜底：IO 万一被节流/饿死，2.5s 后把“已经在视口里但还没播”的文字补播一次
    if (hasIO) {
      setTimeout(function () {
        Array.prototype.forEach.call(
          document.querySelectorAll(".tba:not(.play)"),
          function (el) {
            var r = el.getBoundingClientRect();
            if (r.bottom > 0 && r.top < window.innerHeight) el.classList.add("play");
          }
        );
      }, 2500);
    }
  }

  /* ========================================================================
     3. I18n：四语言原地切换
     ------------------------------------------------------------------------
     页面里需要翻译的节点写 data-i18n="hero.title.0" 这样的点路径；
     data-i18n-alt 给 <img> 换 alt；data-i18n-aria 换 aria-label；
     大段富文本用 <script id="zako-i18n">。
     切换只换文字，不重播揭示动画（每块文字每次打开页面只播一次）。
     URL 上带 ?lang=ja 或 #ja 时优先使用。
     ====================================================================== */
  var LANGS = ["zh-CN", "zh-TW", "ja", "en"];

  function getPath(obj, path) {
    var parts = path.split(".");
    var cur = obj;
    for (var i = 0; i < parts.length; i++) {
      if (cur == null) return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  var I18N = (function () {
    var el = document.getElementById("zako-i18n");
    if (!el) return {};
    try {
      return JSON.parse(el.textContent || "{}");
    } catch (e) {
      return {};
    }
  })();

  /**
   * 路径形如 profile.basics.0 → ["全名", "zako 老师"]，渲染为
   * <strong>全名</strong>zako 老师；纯字符串则直接作为 textContent。
   */
  function renderText(el, value) {
    if (value == null) return;
    if (Array.isArray(value) && value.length === 2 &&
        typeof value[0] === "string" && typeof value[1] === "string") {
      el.innerHTML = "";
      var strong = document.createElement("strong");
      strong.textContent = value[0];
      el.appendChild(strong);
      el.appendChild(document.createTextNode(value[1]));
      return;
    }
    if (Array.isArray(value)) return;
    el.textContent = String(value);
  }

  // 兜底：确保每个按钮至少有一个可见文字（防字典缺失时出现空胶囊）
  var LABELS = { "zh-CN": "简体中文", "zh-TW": "繁體中文", ja: "日本語", en: "English" };

  function applyLang(lang) {
    var dict = I18N[lang] || I18N["zh-CN"] || {};
    if (!dict.meta) return;

    Array.prototype.forEach.call(
      document.querySelectorAll("[data-i18n]"),
      function (el) {
        renderText(el, getPath(dict, el.getAttribute("data-i18n")));
      }
    );

    Array.prototype.forEach.call(
      document.querySelectorAll("[data-i18n-alt]"),
      function (img) {
        var v = getPath(dict, img.getAttribute("data-i18n-alt"));
        if (typeof v === "string") img.setAttribute("alt", v);
      }
    );

    // <a title> / aria-label
    Array.prototype.forEach.call(
      document.querySelectorAll("[data-i18n-title]"),
      function (el) {
        var v = getPath(dict, el.getAttribute("data-i18n-title"));
        if (typeof v === "string") el.setAttribute("title", v);
      }
    );

    // aria-label（如打赏弹层的对话框与关闭按钮）
    Array.prototype.forEach.call(
      document.querySelectorAll("[data-i18n-aria]"),
      function (el) {
        var v = getPath(dict, el.getAttribute("data-i18n-aria"));
        if (typeof v === "string") el.setAttribute("aria-label", v);
      }
    );

    document.documentElement.lang = dict.meta.lang || lang;
    if (dict.meta.title) document.title = dict.meta.title;
    var desc = document.querySelector('meta[name="description"]');
    if (desc && dict.meta.description) desc.setAttribute("content", dict.meta.description);

<<<<<<< HEAD
    // 注意：切换语言只替换文字，不重播揭示动画 ——
    // 每块文字在「每次打开页面」里只播一次，这是硬规则。
=======
    // 让揭示动画以新语言重新播放 —— 只重播「此刻在视口内」的段落。
    // 屏幕外的文字保持原状：还没露出来的继续等滚动到位再播，
    // 已经播完的也不在看不见的地方空跑一遍动画。
    Array.prototype.forEach.call(
      document.querySelectorAll(".tba.play"),
      function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        el.classList.remove("play");
        void el.offsetWidth;   // 强制重排，保证动画重新开始
        el.classList.add("play");
      }
    );
>>>>>>> fbdfb2c8863aede95632d00b482931351559c665

    // 切换器高亮
    Array.prototype.forEach.call(
      document.querySelectorAll("[data-lang-btn]"),
      function (btn) {
        var on = btn.getAttribute("data-lang-btn") === lang;
        btn.classList.toggle("lang-switcher__current", on);
        btn.classList.toggle("lang-switcher__item", !on);
        if (on) btn.setAttribute("aria-current", "true");
        else btn.removeAttribute("aria-current");
      }
    );

    try { localStorage.setItem("zako-lang", lang); } catch (e) { /* 隐私模式 */ }
  }

  /**
   * 系统语言识别：按 navigator.languages → navigator.language → Intl 默认 locale
   * 的顺序找第一个能落到四种语言里的；带地区/书写系统的中文按下面规则归一：
   * zh-Hant / TW / HK / MO → 繁体，其余中文（Hans / CN / SG…）→ 简体。
   * 全都认不出来时：有语言信息就英文，否则简中。
   */
  function detectLang() {
    var list = [];
    if (navigator.languages && navigator.languages.length) {
      list = Array.prototype.slice.call(navigator.languages);
    }
    if (navigator.language) list.push(navigator.language);
    try {
      var intl = new Intl.DateTimeFormat().resolvedOptions().locale;
      if (intl) list.push(intl);
    } catch (e) { /* 老浏览器没有 Intl */ }

    for (var i = 0; i < list.length; i++) {
      var t = String(list[i] || "").toLowerCase().replace(/_/g, "-");
      if (!t) continue;
      if (t.indexOf("zh") === 0) {
        return (t.indexOf("tw") >= 0 || t.indexOf("hk") >= 0 || t.indexOf("mo") >= 0 ||
                t.indexOf("hant") >= 0) ? "zh-TW" : "zh-CN";
      }
      if (t.indexOf("ja") === 0) return "ja";
      if (t.indexOf("en") === 0) return "en";
    }
    return list.length ? "en" : "zh-CN";
  }

  function initI18n() {
    var btns = document.querySelectorAll("[data-lang-btn]");
    Array.prototype.forEach.call(btns, function (btn) {
      btn.textContent = LABELS[btn.getAttribute("data-lang-btn")] || btn.textContent;
      btn.addEventListener("click", function () {
        applyLang(btn.getAttribute("data-lang-btn"));
      });
    });

    // 初始语言优先级：URL(?lang= 或 #lang) → 上次选择 → 系统语言 → 简中
    var m = /[?&#](?:lang=)?(zh-CN|zh-TW|ja|en)\b/i.exec(
      decodeURIComponent(location.search) + location.hash
    );
    var saved = null;
    try { saved = localStorage.getItem("zako-lang"); } catch (e) { /* noop */ }
    var initial = (m && m[1]) || saved || detectLang();
    if (LANGS.indexOf(initial) < 0) initial = "zh-CN";
    if (I18N[initial]) applyLang(initial);
    document.documentElement.classList.add("i18n-ready");
  }

  /* ========================================================================
     4. Copy：一键复制（QQ 群号这类不方便做成链接的信息）
     ------------------------------------------------------------------------
     优先异步剪贴板 API，不可用时退回 execCommand；两者都失败就什么都不说，
     按钮保持原文，用户可以自己长按或拖选复制。
     ====================================================================== */
  function legacyCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return legacyCopy(text); }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  function initCopy() {
    Array.prototype.forEach.call(
      document.querySelectorAll("[data-copy]"),
      function (btn) {
        var timer = 0;
        btn.addEventListener("click", function () {
          var text = btn.getAttribute("data-copy") || "";
          if (!text) return;
          copyText(text).then(function (ok) {
            if (!ok) return;
            btn.classList.add("is-copied");
            clearTimeout(timer);
            timer = setTimeout(function () {
              btn.classList.remove("is-copied");
            }, 1600);
          });
        });
      }
    );
  }

  /* ========================================================================
<<<<<<< HEAD
     5. Donate：左上角「打赏」按钮与赞赏码弹层
     ------------------------------------------------------------------------
     点开 → 焦点落到关闭按钮；Esc / 点遮罩 / 点关闭都能收起；
     收起时把焦点还给触发按钮；打开期间锁住页面滚动（Tab 在弹层内循环）。
     ====================================================================== */
  function initDonate() {
    var openBtn = document.getElementById("donate-open");
    var modal = document.getElementById("donate-modal");
    if (!openBtn || !modal) return;

    var closeBtn = modal.querySelector(".donate-modal__close");
    var lastFocus = null;

    // 锁滚动：现代浏览器靠 CSS 的 scrollbar-gutter: stable 保住槽位，
    // 不支持它的旧浏览器才用 padding 手动补回滚动条宽度，避免背后内容横跳。
    var gutterOk = !!(window.CSS && CSS.supports && CSS.supports("scrollbar-gutter", "stable"));

    function lockScroll() {
      if (!gutterOk) {
        var gap = window.innerWidth - document.documentElement.clientWidth;
        document.body.style.paddingRight = gap > 0 ? gap + "px" : "";
      }
      document.body.classList.add("modal-open");
    }
    function unlockScroll() {
      document.body.classList.remove("modal-open");
      document.body.style.paddingRight = "";
    }

    function focusables() {
      return Array.prototype.filter.call(
        modal.querySelectorAll("button, [href], [tabindex]:not([tabindex='-1'])"),
        function (el) { return !el.hasAttribute("disabled") && el.offsetParent !== null; }
      );
    }

    function open() {
      // 程序化点击时 activeElement 可能还是 <body>，那就把焦点还给定按钮
      var active = document.activeElement;
      lastFocus = active && active !== document.body ? active : openBtn;
      modal.hidden = false;
      lockScroll();
      openBtn.setAttribute("aria-expanded", "true");
      if (closeBtn) closeBtn.focus();
    }

    function close() {
      modal.hidden = true;
      unlockScroll();
      openBtn.setAttribute("aria-expanded", "false");
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    openBtn.addEventListener("click", open);

    Array.prototype.forEach.call(
      modal.querySelectorAll("[data-donate-close]"),
      function (el) { el.addEventListener("click", close); }
    );

    document.addEventListener("keydown", function (e) {
      if (modal.hidden) return;
      if (e.key === "Escape" || e.key === "Esc") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab") return;
      var f = focusables();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  /* ========================================================================
=======
>>>>>>> fbdfb2c8863aede95632d00b482931351559c665
     初始化
     ====================================================================== */
  function boot() {
    var host = document.querySelector("[data-swell], .bg-canvas-host");
    if (host) initGlyphSwell(host);
    initReveal();
    if (document.querySelector("[data-i18n], [data-lang-btn]")) initI18n();
    initCopy();
<<<<<<< HEAD
    initDonate();
=======
>>>>>>> fbdfb2c8863aede95632d00b482931351559c665
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
