/* ============================================================
   CSS Mastery — app engine
   router · markdown · syntax highlighter · search · progress · render
   Depends on: window.CSS_MASTERY (content-data.js), window.CSSDemos (demos.js)
   ============================================================ */
(function () {
  "use strict";

  var DATA = window.CSS_MASTERY || { categories: [], topics: [] };
  var TOPICS = DATA.topics || [];
  var CATS = DATA.categories || [];
  var BYID = {};
  TOPICS.forEach(function (t) { BYID[t.id] = t; });

  /* resolve possibly-invented related-concept ids to real topics */
  function slugify(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  var BYSLUG = {};
  TOPICS.forEach(function (t) { BYSLUG[slugify(t.title)] = t; });
  var REL_ALIASES = {
    "pseudo-elements": "pe-before", "pseudo-classes": "pc-hover", "pseudo-class": "pc-hover",
    "custom-properties": "css-variables", "css-custom-properties": "css-variables", "variables": "css-variables",
    "opacity-blending": "opacity", "background": "backgrounds", "box-sizing": "box-model",
    "margin-collapsing": "box-model", "block-formatting-context": "display", "text-shadow": "box-shadow",
    "filter-effects": "filters", "filter": "filters", "clip-path": "filters", "outline": "borders",
    "flex-direction": "flex-container", "flex-wrap": "flex-wrapping", "flex-grow-shrink-basis": "flex-sizing",
    "flex-basis": "flex-sizing", "flex-grow": "flex-sizing", "flex-shrink": "flex-sizing", "gap": "flex-container",
    "grid-alignment": "grid-items", "grid-axis": "grid-container", "justify-content": "flex-alignment",
    "align-items": "flex-alignment", "align-content": "flex-alignment", "align-self": "flex-items",
    "centering-techniques": "flex-alignment", "centering": "flex-alignment", "writing-modes": "logical-properties",
    "min-max-content": "grid-minmax", "intrinsic-sizing": "grid-minmax", "grid-sizing": "grid-minmax",
    "min-max-clamp": "clamp", "grid-template": "grid-container", "grid-template-areas": "grid-areas",
    "grid-template-columns": "grid-container", "grid-template-rows": "grid-container", "css-functions": "calc",
    "transition": "transitions", "transform-functions": "transform", "media-query": "media-queries",
    "cascade-origin": "cascade", "z-index-stacking": "z-index", "stacking": "stacking-context",
    "overflow-scroll": "overflow", "object-fit-position": "object-fit", "viewport": "viewport-units"
  };
  function resolveRelated(rid) {
    if (!rid) return null;
    if (BYID[rid]) return BYID[rid];
    var n = slugify(rid);
    if (BYID[n]) return BYID[n];
    if (REL_ALIASES[n] && BYID[REL_ALIASES[n]]) return BYID[REL_ALIASES[n]];
    if (BYSLUG[n]) return BYSLUG[n];
    return null;
  }

  var LS = {
    done: "cssm:done",
    theme: "cssm:theme",
    nav: "cssm:navCollapsed"
  };

  /* ---------------- small helpers ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function escAttr(s) { return esc(s); }
  function lsGet(k, fallback) {
    try { var v = localStorage.getItem(k); return v == null ? fallback : v; } catch (e) { return fallback; }
  }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ---------------- progress ---------------- */
  function getDone() {
    try { return new Set(JSON.parse(lsGet(LS.done, "[]"))); } catch (e) { return new Set(); }
  }
  function saveDone(set) { lsSet(LS.done, JSON.stringify(Array.prototype.slice.call(set))); }
  var DONE = getDone();
  function isDone(id) { return DONE.has(id); }
  function setDone(id, val) {
    if (val) DONE.add(id); else DONE.delete(id);
    saveDone(DONE);
    updateProgressUI();
    var link = $('.nav-link[data-id="' + cssEsc(id) + '"]');
    if (link) link.classList.toggle("done", val);
  }
  function cssEsc(s) { return String(s).replace(/[^a-zA-Z0-9_-]/g, "\\$&"); }

  /* ---------------- theme ---------------- */
  function initTheme() {
    var stored = lsGet(LS.theme, null);
    var theme = stored || (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    applyTheme(theme);
  }
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    var icon = $(".theme-icon");
    if (icon) icon.textContent = theme === "dark" ? "🌙" : "☀️";
  }
  function toggleTheme() {
    var cur = document.documentElement.getAttribute("data-theme");
    var next = cur === "dark" ? "light" : "dark";
    applyTheme(next); lsSet(LS.theme, next);
  }

  /* ============================================================
     SYNTAX HIGHLIGHTER  (context-aware CSS, plus HTML & JS)
     ============================================================ */
  function span(cls, text) { return '<span class="tok-' + cls + '">' + esc(text) + "</span>"; }

  function hlCSS(src) {
    var out = "", i = 0, n = src.length, inBlock = false, afterColon = false;
    while (i < n) {
      var c = src[i], slice = src.slice(i), m;
      if (c === "/" && src[i + 1] === "*") {
        var j = src.indexOf("*/", i + 2); if (j < 0) j = n - 2;
        out += span("comment", src.slice(i, j + 2)); i = j + 2; continue;
      }
      if (c === '"' || c === "'") {
        var k = i + 1; while (k < n && src[k] !== c) { if (src[k] === "\\") k++; k++; }
        out += span("str", src.slice(i, k + 1)); i = k + 1; continue;
      }
      if (c === "@") { m = /^@[\w-]+/.exec(slice); if (m) { out += span("at", m[0]); i += m[0].length; continue; } }
      if (c === "{") { inBlock = true; afterColon = false; out += span("punc", "{"); i++; continue; }
      if (c === "}") { inBlock = false; afterColon = false; out += span("punc", "}"); i++; continue; }
      if (c === ";") { afterColon = false; out += span("punc", ";"); i++; continue; }
      if (c === ":" && inBlock) { afterColon = true; out += span("punc", ":"); i++; continue; }
      if (c === "!") { m = /^!\s*important/i.exec(slice); if (m) { out += span("imp", m[0]); i += m[0].length; continue; } }
      if (c === "#" && inBlock) { m = /^#[0-9a-fA-F]{3,8}\b/.exec(slice); if (m) { out += span("num", m[0]); i += m[0].length; continue; } }
      m = /^-?(?:\d*\.\d+|\d+)(?:%|[a-zA-Z]+)?/.exec(slice);
      if (m && /\d/.test(m[0])) { out += span("num", m[0]); i += m[0].length; continue; }
      m = /^[A-Za-z_][\w-]*/.exec(slice);
      if (m) {
        var word = m[0], isFn = /^\s*\(/.test(src.slice(i + word.length)), cls;
        if (isFn) cls = "fn"; else if (!inBlock) cls = "sel"; else cls = afterColon ? "val" : "prop";
        out += span(cls, word); i += word.length; continue;
      }
      if (!inBlock && /[.#>+~*&\[\]=^$|()]/.test(c)) { out += span("sel", c); i++; continue; }
      out += span("punc", c); i++;
    }
    return out;
  }

  function hlTag(tag) {
    var out = span("bracket", "<"), rest = tag.slice(1);
    if (rest[0] === "/") { out += span("bracket", "/"); rest = rest.slice(1); }
    var nm = /^[\w-]+/.exec(rest);
    if (!nm) return esc(tag);
    out += span("tag", nm[0]); rest = rest.slice(nm[0].length);
    var i = 0;
    while (i < rest.length) {
      var c = rest[i];
      if (c === '"' || c === "'") { var j = i + 1; while (j < rest.length && rest[j] !== c) j++; out += span("str", rest.slice(i, j + 1)); i = j + 1; continue; }
      if (c === ">") { out += span("bracket", ">"); i++; continue; }
      if (c === "/") { out += span("bracket", "/"); i++; continue; }
      if (c === "=") { out += span("punc", "="); i++; continue; }
      var am = /^[\w:.-]+/.exec(rest.slice(i)); if (am) { out += span("attr", am[0]); i += am[0].length; continue; }
      out += esc(c); i++;
    }
    return out;
  }
  function hlHTML(src) {
    var out = "", i = 0;
    while (i < src.length) {
      if (src.startsWith("<!--", i)) { var e = src.indexOf("-->", i); if (e < 0) e = src.length - 3; out += span("comment", src.slice(i, e + 3)); i = e + 3; continue; }
      if (src[i] === "<") { var g = src.indexOf(">", i); if (g < 0) g = src.length - 1; out += hlTag(src.slice(i, g + 1)); i = g + 1; continue; }
      var k = src.indexOf("<", i); if (k < 0) k = src.length; out += esc(src.slice(i, k)); i = k;
    }
    return out;
  }
  var JS_KW = /^(const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|super|import|export|from|default|typeof|instanceof|in|of|await|async|yield|try|catch|finally|throw|delete|void)\b/;
  var JS_LIT = /^(true|false|null|undefined|this|NaN|Infinity)\b/;
  function hlJS(src) {
    var out = "", i = 0, n = src.length;
    while (i < n) {
      var c = src[i], slice = src.slice(i), m;
      if (c === "/" && src[i + 1] === "/") { var e = src.indexOf("\n", i); if (e < 0) e = n; out += span("comment", src.slice(i, e)); i = e; continue; }
      if (c === "/" && src[i + 1] === "*") { var e2 = src.indexOf("*/", i + 2); if (e2 < 0) e2 = n - 2; out += span("comment", src.slice(i, e2 + 2)); i = e2 + 2; continue; }
      if (c === '"' || c === "'" || c === "`") { var k = i + 1; while (k < n && src[k] !== c) { if (src[k] === "\\") k++; k++; } out += span("str", src.slice(i, k + 1)); i = k + 1; continue; }
      m = /^-?(?:0x[0-9a-fA-F]+|\d*\.?\d+(?:e[+-]?\d+)?)/.exec(slice); if (m && /\d/.test(m[0])) { out += span("num", m[0]); i += m[0].length; continue; }
      m = JS_KW.exec(slice); if (m) { out += span("key", m[0]); i += m[0].length; continue; }
      m = JS_LIT.exec(slice); if (m) { out += span("bool", m[0]); i += m[0].length; continue; }
      m = /^[A-Za-z_$][\w$]*/.exec(slice);
      if (m) { var w = m[0]; out += /^\s*\(/.test(src.slice(i + w.length)) ? span("fn", w) : esc(w); i += w.length; continue; }
      out += esc(c); i++;
    }
    return out;
  }
  function hl(code, lang) {
    lang = (lang || "").toLowerCase();
    try {
      if (lang === "css" || lang === "scss") return hlCSS(code);
      if (lang === "html" || lang === "markup" || lang === "xml") return hlHTML(code);
      if (lang === "js" || lang === "javascript" || lang === "ts") return hlJS(code);
    } catch (e) { /* fall through */ }
    return esc(code);
  }

  /* ============================================================
     MARKDOWN  (subset: headings, lists, blockquote, code, inline)
     ============================================================ */
  function md(src) {
    if (!src) return "";
    src = String(src).replace(/\r\n?/g, "\n");
    var store = [], TKN = " ";
    function keep(html) { store.push(html); return TKN + (store.length - 1) + TKN; }

    // fenced code
    src = src.replace(/```(\w+)?\n([\s\S]*?)```/g, function (_, lang, code) {
      code = code.replace(/\n$/, "");
      return keep('<pre><code class="lang-' + esc(lang || "") + '">' + hl(code, lang) + "</code></pre>");
    });
    // inline code
    src = src.replace(/`([^`\n]+)`/g, function (_, c) { return keep("<code>" + esc(c) + "</code>"); });

    // escape remaining
    src = esc(src);

    // block parse
    var lines = src.split("\n"), html = [], i = 0;
    function inline(t) {
      return t
        .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, txt, url) { return '<a href="' + url + '"' + (/^https?:/.test(url) ? ' target="_blank" rel="noopener"' : "") + ">" + txt + "</a>"; })
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>")
        .replace(/(^|\W)_([^_\n]+)_(?=\W|$)/g, "$1<em>$2</em>");
    }
    while (i < lines.length) {
      var line = lines[i];
      if (/^\s*$/.test(line)) { i++; continue; }
      // code/inline placeholder line
      if (new RegExp("^" + TKN + "\\d+" + TKN + "\\s*$").test(line.trim())) { html.push(line.trim()); i++; continue; }
      var hm = /^(#{1,6})\s+(.*)$/.exec(line);
      if (hm) { var lvl = Math.min(hm[1].length + 2, 5); html.push("<h" + lvl + ">" + inline(hm[2]) + "</h" + lvl + ">"); i++; continue; }
      if (/^\s*>\s?/.test(line)) {
        var bq = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) { bq.push(inline(lines[i].replace(/^\s*>\s?/, ""))); i++; }
        html.push("<blockquote>" + bq.join("<br>") + "</blockquote>"); continue;
      }
      if (/^\s*[-*+]\s+/.test(line)) {
        var ul = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) { ul.push("<li>" + inline(lines[i].replace(/^\s*[-*+]\s+/, "")) + "</li>"); i++; }
        html.push("<ul>" + ul.join("") + "</ul>"); continue;
      }
      if (/^\s*\d+[.)]\s+/.test(line)) {
        var ol = [];
        while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) { ol.push("<li>" + inline(lines[i].replace(/^\s*\d+[.)]\s+/, "")) + "</li>"); i++; }
        html.push("<ol>" + ol.join("") + "</ol>"); continue;
      }
      // paragraph (join consecutive plain lines)
      var para = [];
      while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^(#{1,6}\s|\s*[-*+]\s|\s*\d+[.)]\s|\s*>\s)/.test(lines[i]) &&
             !new RegExp("^" + TKN + "\\d+" + TKN + "\\s*$").test(lines[i].trim())) {
        para.push(inline(lines[i])); i++;
      }
      if (para.length) html.push("<p>" + para.join(" ") + "</p>");
    }
    var result = html.join("\n");
    // restore stored code
    result = result.replace(new RegExp(TKN + "(\\d+)" + TKN, "g"), function (_, n) { return store[+n]; });
    return result;
  }

  /* ============================================================
     RENDER HELPERS
     ============================================================ */
  function catTitle(key) { var c = CATS.find(function (x) { return x.key === key; }); return c ? c.title : key; }
  function catIcon(key) { var c = CATS.find(function (x) { return x.key === key; }); return c ? c.icon : "📄"; }
  function lvlLabel(l) { return l ? l[0].toUpperCase() + l.slice(1) : "Beginner"; }

  function codeBlock(item) {
    var lang = (item.lang || "css").toLowerCase();
    return '<div class="code-block">' +
      '<div class="code-caption"><span class="lang-tag">' + esc(lang) + "</span>" + (item.caption ? esc(item.caption) : "") + "</div>" +
      '<button class="copy-btn" type="button">Copy</button>' +
      "<pre><code>" + hl(item.code || "", lang) + "</code></pre></div>";
  }

  function sectionWrap(num, id, title, inner) {
    if (!inner) return "";
    return '<section class="section" id="sec-' + id + '"><h2><span class="s-num">' + num + "</span>" + esc(title) + "</h2>" + inner + "</section>";
  }

  /* Build the 17 sections */
  var SECTION_DEFS = [
    { id: "definition", title: "Definition" },
    { id: "whyItExists", title: "Why It Exists" },
    { id: "howItWorks", title: "How It Works Internally" },
    { id: "syntax", title: "Syntax" },
    { id: "properties", title: "Every Important Property" },
    { id: "visual", title: "Visual Explanation" },
    { id: "interviewQuestions", title: "Common Interview Questions" },
    { id: "examples", title: "Real-World Examples" },
    { id: "mistakes", title: "Common Mistakes" },
    { id: "performance", title: "Performance Considerations" },
    { id: "browserCompat", title: "Browser Compatibility" },
    { id: "bestPractices", title: "Best Practices" },
    { id: "relatedConcepts", title: "Related Concepts" },
    { id: "exercises", title: "Exercises to Practice" },
    { id: "miniChallenge", title: "Mini Challenge" },
    { id: "cheatSheet", title: "Cheat Sheet" },
    { id: "summary", title: "Summary" }
  ];

  function renderSection(def, s, topic) {
    var v = s[def.id];
    switch (def.id) {
      case "definition": case "whyItExists": case "howItWorks": case "performance": case "summary":
        return v ? '<div class="prose">' + md(v) + "</div>" : "";
      case "syntax":
        return (v && v.length) ? v.map(codeBlock).join("") : "";
      case "properties":
        if (!v || !v.length) return "";
        return '<div class="prop-table-wrap"><table class="prop-table"><thead><tr><th>Name</th><th>Values</th><th>Description</th></tr></thead><tbody>' +
          v.map(function (p) { return "<tr><td>" + esc(p.name) + "</td><td>" + esc(p.values || "") + "</td><td>" + md(p.description || "").replace(/^<p>|<\/p>$/g, "") + "</td></tr>"; }).join("") +
          "</tbody></table></div>";
      case "visual":
        if (!v || !v.length) return "";
        return v.map(function (f) { return '<figure class="ascii-fig">' + (f.caption ? "<figcaption>" + esc(f.caption) + "</figcaption>" : "") + "<pre><code>" + esc(f.ascii || "") + "</code></pre></figure>"; }).join("");
      case "interviewQuestions":
        if (!v || !v.length) return "";
        return v.map(function (q) {
          var lvl = (q.level || "mid").toLowerCase();
          return '<details class="qa"><summary><span class="qa-lvl ' + lvl + '">' + esc(lvl) + '</span><span class="qa-q">' + esc(q.q) + '</span><span class="qa-caret">▸</span></summary><div class="qa-a prose">' + md(q.a || "") + "</div></details>";
        }).join("");
      case "examples":
        if (!v || !v.length) return "";
        return v.map(function (ex, idx) {
          return '<div class="example-block">' +
            '<div class="example-mount" data-ex="' + idx + '"></div>' +
            (ex.explanation ? '<div class="prose" style="margin-top:8px">' + md(ex.explanation) + "</div>" : "") + "</div>";
        }).join("");
      case "mistakes":
        if (!v || !v.length) return "";
        return '<div class="cards">' + v.map(function (m) {
          return '<div class="card mistake"><div class="cardhead">' + esc(m.mistake) + '</div><div class="cardbody"><div class="fix">' + md(m.fix || "").replace(/^<p>|<\/p>$/g, "") + "</div></div></div>";
        }).join("") + "</div>";
      case "browserCompat":
        return v ? '<div class="callout compat"><div class="c-title">🌐 Browser support</div><div class="prose">' + md(v) + "</div></div>" : "";
      case "bestPractices":
        if (!v || !v.length) return "";
        return '<ul class="checklist good">' + v.map(function (b) { return "<li>" + md(b).replace(/^<p>|<\/p>$/g, "") + "</li>"; }).join("") + "</ul>";
      case "relatedConcepts":
        if (!v || !v.length) return "";
        var seenRel = {};
        var chips = v.map(function (rid) {
          var t = resolveRelated(rid);
          if (t) {
            if (seenRel["t:" + t.id]) return ""; seenRel["t:" + t.id] = 1;
            return '<a href="#/t/' + t.id + '">' + esc(t.icon) + " " + esc(t.title) + "</a>";
          }
          var label = String(rid).replace(/-/g, " ");
          if (seenRel["s:" + label]) return ""; seenRel["s:" + label] = 1;
          return '<span class="rel-text" title="No dedicated page yet">' + esc(label) + "</span>";
        }).filter(Boolean);
        return '<div class="related">' + chips.join("") + "</div>";
      case "exercises":
        if (!v || !v.length) return "";
        return '<ul class="checklist exercise">' + v.map(function (x) { return "<li>" + md(x).replace(/^<p>|<\/p>$/g, "") + "</li>"; }).join("") + "</ul>";
      case "miniChallenge":
        if (!v) return "";
        return '<div class="challenge"><div class="ch-title">🏆 Challenge</div><div class="prose">' + md(v.prompt || "") + "</div>" +
          '<div class="challenge-mount"></div>' +
          (v.hint ? '<details class="ch-hint"><summary>💡 Hint</summary><div class="prose">' + md(v.hint) + "</div></details>" : "") +
          (v.solution ? '<details class="ch-sol"><summary>✅ Reveal solution</summary>' + codeBlock({ lang: "css", code: v.solution, caption: "One correct solution" }) + "</details>" : "") +
          "</div>";
      case "cheatSheet":
        if (!v || !v.length) return "";
        return '<div class="cheat"><table><tbody>' + v.map(function (c) { return "<tr><td>" + esc(c.item) + "</td><td>" + md(c.note || "").replace(/^<p>|<\/p>$/g, "") + "</td></tr>"; }).join("") + "</tbody></table></div>";
      default:
        return "";
    }
  }

  /* ============================================================
     ROUTING / VIEWS
     ============================================================ */
  var main = $("#main");

  function setActiveNav(id) {
    $all(".nav-link").forEach(function (a) { a.classList.toggle("active", a.getAttribute("data-id") === id); });
  }

  function renderHome() {
    setActiveNav(null);
    var total = TOPICS.length, done = TOPICS.filter(function (t) { return isDone(t.id); }).length;
    var pct = total ? Math.round(done / total * 100) : 0;

    var cards = CATS.map(function (c) {
      var ts = TOPICS.filter(function (t) { return t.category === c.key; });
      var d = ts.filter(function (t) { return isDone(t.id); }).length;
      var cpct = ts.length ? Math.round(d / ts.length * 100) : 0;
      var names = ts.slice(0, 6).map(function (t) { return esc(t.title); }).join(" · ") + (ts.length > 6 ? " · …" : "");
      return '<a class="cat-card" href="#/cat/' + c.key + '">' +
        '<div class="cc-top"><span class="cc-ico">' + esc(c.icon) + '</span><div><div class="cc-title">' + esc(c.title) + '</div><div class="cc-meta">' + ts.length + " topics · " + d + " done</div></div></div>" +
        '<div class="cc-topics">' + names + "</div>" +
        '<div class="cc-bar"><span style="width:' + cpct + '%"></span></div></a>';
    }).join("");

    main.innerHTML =
      '<div class="content-inner">' +
        '<section class="hero">' +
          "<h1>Master <span class=\"grad\">CSS</span> from beginner to senior</h1>" +
          "<p>An illustrated, interactive companion to the CSS Mastery roadmap — every topic with live demos, ASCII diagrams, interview questions, common mistakes, and cheat sheets.</p>" +
          '<div class="hero-stats">' +
            '<div class="stat"><div class="num">' + total + '</div><div class="lbl">Topics</div></div>' +
            '<div class="stat"><div class="num">' + CATS.length + '</div><div class="lbl">Categories</div></div>' +
            '<div class="stat"><div class="num">17</div><div class="lbl">Angles each</div></div>' +
            '<div class="stat"><div class="num">∞</div><div class="lbl">Live demos</div></div>' +
          "</div>" +
          '<div class="hero-cta">' +
            '<a class="btn btn-primary" href="#/t/' + (TOPICS[0] ? TOPICS[0].id : "") + '">Start learning →</a>' +
            '<a class="btn btn-ghost" href="#/t/specificity">Jump to Specificity</a>' +
          "</div>" +
        "</section>" +
        '<div class="home-progress">' +
          "<h3><span>Your progress</span><button class=\"reset-progress\" type=\"button\">Reset</button></h3>" +
          '<div class="bar"><span style="width:' + pct + '%"></span></div>' +
          '<div style="font-size:.85rem;color:var(--muted-solid)">' + done + " of " + total + " topics complete (" + pct + "%)</div>" +
        "</div>" +
        '<h2 class="home-section-title">Explore by category</h2>' +
        '<div class="home-section-sub">Pick a track, or use ⌘/Ctrl-aware search (press <kbd>/</kbd>) to jump anywhere.</div>' +
        '<div class="cat-grid">' + cards + "</div>" +
      "</div>";

    var rp = $(".reset-progress", main);
    if (rp) rp.addEventListener("click", function () {
      if (confirm("Reset all progress?")) { DONE = new Set(); saveDone(DONE); updateProgressUI(); $all(".nav-link").forEach(function (a) { a.classList.remove("done"); }); renderHome(); }
    });
    document.title = "CSS Mastery — illustrated, interactive CSS";
  }

  function renderCategory(key) {
    setActiveNav(null);
    var c = CATS.find(function (x) { return x.key === key; });
    if (!c) return renderHome();
    var ts = TOPICS.filter(function (t) { return t.category === key; });
    var cards = ts.map(function (t) {
      return '<a class="cat-card" href="#/t/' + t.id + '">' +
        '<div class="cc-top"><span class="cc-ico">' + esc(t.icon) + '</span><div><div class="cc-title">' + esc(t.title) + (isDone(t.id) ? " ✔" : "") + '</div><div class="cc-meta">' + lvlLabel(t.level) + "</div></div></div>" +
        '<div class="cc-topics">' + esc(t.summary || "") + "</div></a>";
    }).join("");
    main.innerHTML = '<div class="content-inner">' +
      '<div class="crumbs"><a href="#/">Home</a> › <span>' + esc(c.title) + "</span></div>" +
      '<div class="topic-head"><span class="t-ico">' + esc(c.icon) + '</span><div><h1>' + esc(c.title) + "</h1><div class=\"t-summary\">" + ts.length + " topics in this track</div></div></div>" +
      '<div class="cat-grid" style="margin-top:22px">' + cards + "</div></div>";
    document.title = c.title + " — CSS Mastery";
    main.focus();
  }

  function renderTopic(id) {
    var t = BYID[id];
    if (!t) { main.innerHTML = '<div class="content-inner"><div class="loading">Topic “' + esc(id) + '” not found. <a href="#/">Go home</a>.</div></div>'; return; }
    setActiveNav(id);
    var s = t.sections || {};
    var idx = TOPICS.indexOf(t);
    var prev = TOPICS[idx - 1], next = TOPICS[idx + 1];

    var demosHtml = (t.demos && t.demos.length && window.CSSDemos)
      ? t.demos.filter(function (k) { return window.CSSDemos.has(k); }).map(function (k) { return '<div class="demo-mount" data-demo="' + escAttr(k) + '"></div>'; }).join("")
      : "";

    var sectionsHtml = SECTION_DEFS.map(function (def, n) {
      return sectionWrap(n + 1, def.id, def.title, renderSection(def, s, t));
    }).join("");

    var toc = '<div class="toc">' + SECTION_DEFS.map(function (def) {
      return renderSection(def, s, t) ? '<a href="#sec-' + def.id + '">' + esc(def.title) + "</a>" : "";
    }).filter(Boolean).join("") + "</div>";

    main.innerHTML = '<div class="content-inner">' +
      '<div class="crumbs"><a href="#/">Home</a> › <a href="#/cat/' + t.category + '">' + esc(catTitle(t.category)) + "</a> › <span>" + esc(t.title) + "</span></div>" +
      '<div class="topic-head"><span class="t-ico">' + esc(t.icon) + '</span><div style="flex:1">' +
        "<h1>" + esc(t.title) + "</h1>" +
        (t.summary ? '<div class="t-summary">' + esc(t.summary) + "</div>" : "") +
        '<div class="badges">' +
          '<span class="badge lvl-' + t.level + '">● ' + lvlLabel(t.level) + "</span>" +
          '<span class="badge">' + esc(catIcon(t.category)) + " " + esc(catTitle(t.category)) + "</span>" +
          (t.tags || []).slice(0, 4).map(function (tg) { return '<span class="badge">#' + esc(tg) + "</span>"; }).join("") +
          '<button class="btn btn-ghost mark-done' + (isDone(t.id) ? " is-done" : "") + '" type="button" data-mark="' + t.id + '">' + (isDone(t.id) ? "✔ Completed" : "Mark complete") + "</button>" +
        "</div>" +
      "</div></div>" +
      toc +
      (demosHtml ? '<section class="section" id="sec-playground"><h2><span class="s-num">▶</span>Interactive Playground</h2>' + demosHtml + "</section>" : "") +
      sectionsHtml +
      '<nav class="topic-nav">' +
        (prev ? '<a class="prev" href="#/t/' + prev.id + '"><div class="tn-label">← Previous</div><div class="tn-title">' + esc(prev.title) + "</div></a>" : "<span></span>") +
        (next ? '<a class="next" href="#/t/' + next.id + '"><div class="tn-label">Next →</div><div class="tn-title">' + esc(next.title) + "</div></a>" : "<span></span>") +
      "</nav>" +
    "</div>";

    hydrate(t);
    document.title = t.title + " — CSS Mastery";
    main.scrollTop = 0; window.scrollTo(0, 0);
    main.focus();
    closeNav();
  }

  /* hydrate demos, example editors, challenge editor */
  function hydrate(topic) {
    if (window.CSSDemos) {
      $all(".demo-mount", main).forEach(function (el) {
        try { window.CSSDemos.mount(el.getAttribute("data-demo"), el, topic); } catch (e) { el.remove(); }
      });
      var exs = (topic.sections && topic.sections.examples) || [];
      $all(".example-mount", main).forEach(function (el) {
        var ex = exs[+el.getAttribute("data-ex")];
        if (ex) try { window.CSSDemos.makeEditor(el, { title: ex.title || "Example", html: ex.html || "", css: ex.css || "" }); } catch (e) {}
      });
      var ch = topic.sections && topic.sections.miniChallenge;
      var chEl = $(".challenge-mount", main);
      if (ch && chEl) try { window.CSSDemos.makeEditor(chEl, { title: "Your attempt", html: ch.starterHtml || "", css: ch.starterCss || "", solution: ch.solution || "" }); } catch (e) {}
    }
  }

  function route() {
    var hash = location.hash.replace(/^#/, "") || "/";
    var m;
    if ((m = /^\/t\/(.+)$/.exec(hash))) renderTopic(decodeURIComponent(m[1]));
    else if ((m = /^\/cat\/(.+)$/.exec(hash))) renderCategory(decodeURIComponent(m[1]));
    else renderHome();
    hideSearch();
  }

  /* ============================================================
     NAV (sidebar)
     ============================================================ */
  function buildNav() {
    var collapsed = new Set();
    try { collapsed = new Set(JSON.parse(lsGet(LS.nav, "[]"))); } catch (e) {}
    var html = CATS.map(function (c) {
      var ts = TOPICS.filter(function (t) { return t.category === c.key; });
      var isCol = collapsed.has(c.key);
      var links = ts.map(function (t) {
        return '<li><a class="nav-link' + (isDone(t.id) ? " done" : "") + '" data-id="' + escAttr(t.id) + '" href="#/t/' + t.id + '">' +
          '<span class="lvl-dot lvl-' + t.level + '"></span><span class="nav-title">' + esc(t.title) + '</span><span class="nav-check">✔</span></a></li>';
      }).join("");
      return '<div class="nav-cat' + (isCol ? " collapsed" : "") + '" data-cat="' + escAttr(c.key) + '">' +
        '<button class="nav-cat-btn" type="button"><span class="nav-cat-ico">' + esc(c.icon) + '</span><span class="nav-cat-title">' + esc(c.title) + '</span><span class="nav-cat-count">' + ts.length + '</span><span class="nav-cat-caret">▾</span></button>' +
        '<ul class="nav-list">' + links + "</ul></div>";
    }).join("");
    $("#nav").innerHTML = html;

    $all(".nav-cat-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cat = btn.closest(".nav-cat"); cat.classList.toggle("collapsed");
        var set = new Set(); try { set = new Set(JSON.parse(lsGet(LS.nav, "[]"))); } catch (e) {}
        var key = cat.getAttribute("data-cat");
        if (cat.classList.contains("collapsed")) set.add(key); else set.delete(key);
        lsSet(LS.nav, JSON.stringify(Array.prototype.slice.call(set)));
      });
    });
  }

  /* ============================================================
     SEARCH
     ============================================================ */
  var SI = TOPICS.map(function (t) {
    return { t: t, hay: (t.title + " " + (t.summary || "") + " " + (t.tags || []).join(" ") + " " + catTitle(t.category)).toLowerCase() };
  });
  var searchInput = $("#search"), searchResults = $("#searchResults"), srActive = -1, srItems = [];

  function runSearch(q) {
    q = q.trim().toLowerCase();
    if (!q) { hideSearch(); return; }
    var terms = q.split(/\s+/);
    var hits = SI.filter(function (e) { return terms.every(function (term) { return e.hay.indexOf(term) >= 0; }); })
      .sort(function (a, b) { return a.hay.indexOf(q) - b.hay.indexOf(q); }).slice(0, 12);
    srItems = hits;
    if (!hits.length) { searchResults.innerHTML = '<div class="sr-empty">No topics match “' + esc(q) + "”.</div>"; }
    else {
      searchResults.innerHTML = hits.map(function (h, i) {
        var t = h.t, ttl = t.title.replace(new RegExp("(" + q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>");
        return '<a class="sr-item' + (i === srActive ? " active" : "") + '" href="#/t/' + t.id + '" data-i="' + i + '">' +
          '<span class="sr-ico">' + esc(t.icon) + '</span><span class="sr-main"><div class="sr-title">' + ttl + '</div><div class="sr-cat">' + esc(catTitle(t.category)) + " · " + lvlLabel(t.level) + "</div></span></a>";
      }).join("");
    }
    searchResults.hidden = false;
  }
  function hideSearch() { searchResults.hidden = true; srActive = -1; }
  function moveSel(d) {
    if (searchResults.hidden || !srItems.length) return;
    srActive = (srActive + d + srItems.length) % srItems.length;
    $all(".sr-item", searchResults).forEach(function (el, i) { el.classList.toggle("active", i === srActive); if (i === srActive) el.scrollIntoView({ block: "nearest" }); });
  }

  /* ============================================================
     PROGRESS UI
     ============================================================ */
  function updateProgressUI() {
    var total = TOPICS.length, done = TOPICS.filter(function (t) { return isDone(t.id); }).length;
    $("#progressText").textContent = done + "/" + total;
    var ring = $(".ring-fg"), C = 2 * Math.PI * 9;
    if (ring) { ring.style.strokeDasharray = C; ring.style.strokeDashoffset = C * (1 - (total ? done / total : 0)); }
  }

  /* ============================================================
     GLOBAL EVENTS
     ============================================================ */
  function closeNav() { document.body.classList.remove("nav-open"); var b = $("#menuToggle"); if (b) b.setAttribute("aria-expanded", "false"); }
  function bindEvents() {
    $("#themeToggle").addEventListener("click", toggleTheme);

    var mt = $("#menuToggle");
    mt.addEventListener("click", function () { var open = document.body.classList.toggle("nav-open"); mt.setAttribute("aria-expanded", String(open)); });
    $("#scrim").addEventListener("click", closeNav);

    // search
    searchInput.addEventListener("input", function () { srActive = -1; runSearch(searchInput.value); });
    searchInput.addEventListener("focus", function () { if (searchInput.value.trim()) runSearch(searchInput.value); });
    searchInput.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); moveSel(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); moveSel(-1); }
      else if (e.key === "Enter") { if (srActive >= 0 && srItems[srActive]) { location.hash = "#/t/" + srItems[srActive].t.id; searchInput.blur(); hideSearch(); } else if (srItems[0]) { location.hash = "#/t/" + srItems[0].t.id; searchInput.blur(); hideSearch(); } }
      else if (e.key === "Escape") { searchInput.value = ""; hideSearch(); searchInput.blur(); }
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".search-wrap")) hideSearch();
      // copy buttons
      var cb = e.target.closest(".copy-btn");
      if (cb) {
        var code = cb.parentElement.querySelector("code");
        var text = code ? code.textContent : "";
        navigator.clipboard && navigator.clipboard.writeText(text).then(function () {
          cb.textContent = "Copied!"; cb.classList.add("copied");
          setTimeout(function () { cb.textContent = "Copy"; cb.classList.remove("copied"); }, 1400);
        });
      }
      // mark done
      var md2 = e.target.closest("[data-mark]");
      if (md2) {
        var id = md2.getAttribute("data-mark"), now = !isDone(id);
        setDone(id, now);
        md2.classList.toggle("is-done", now);
        md2.textContent = now ? "✔ Completed" : "Mark complete";
      }
    });

    // keyboard: "/" focus search
    document.addEventListener("keydown", function (e) {
      if (e.key === "/" && document.activeElement !== searchInput && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
        e.preventDefault(); searchInput.focus(); searchInput.select();
      }
    });

    // back to top
    var toTop = $("#toTop");
    window.addEventListener("scroll", function () { toTop.hidden = window.scrollY < 400; }, { passive: true });
    toTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });

    window.addEventListener("hashchange", route);
  }

  /* ============================================================
     INIT
     ============================================================ */
  function init() {
    initTheme();
    if (!TOPICS.length) {
      main.innerHTML = '<div class="content-inner"><div class="loading">No content loaded yet.<br>Run the content build to generate <code>assets/js/content-data.js</code>.</div></div>';
      return;
    }
    buildNav();
    bindEvents();
    updateProgressUI();
    route();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
