/* ============================================================
   CSS Mastery — interactive demos
   Self-contained. Exposes window.CSSDemos = { has, mount, makeEditor }.
   Each demo builder: fn(mountEl, topic)
   ============================================================ */
(function () {
  "use strict";

  /* ---------- tiny DOM helper ---------- */
  function h(tag, attrs) {
    var e = document.createElement(tag); attrs = attrs || {};
    for (var k in attrs) {
      var v = attrs[k];
      if (v == null) continue;
      if (k === "class") e.className = v;
      else if (k === "style" && typeof v === "object") { for (var s in v) e.style[s] = v[s]; }
      else if (k === "html") e.innerHTML = v;
      else if (k === "text") e.textContent = v;
      else if (k.slice(0, 2) === "on" && typeof v === "function") e.addEventListener(k.slice(2).toLowerCase(), v);
      else e.setAttribute(k, v);
    }
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; }
    e.appendChild(typeof c === "object" ? c : document.createTextNode(String(c)));
  }

  /* ---------- frame + controls ---------- */
  function frame(mount, title, tag) {
    var body = h("div", { class: "demo-body" });
    mount.appendChild(h("div", { class: "demo" },
      h("div", { class: "demo-head" }, h("span", { class: "demo-tag" }, tag || "DEMO"), title),
      body));
    return body;
  }
  function readout(body) {
    var pre = h("pre", { class: "demo-readout" });
    body.appendChild(h("div", { class: "demo-stage-wrap", style: { paddingTop: "0" } }, pre));
    return pre;
  }
  function slider(o) {
    var val = h("span", { class: "val" });
    var input = h("input", { type: "range", min: o.min, max: o.max, step: o.step == null ? 1 : o.step, value: o.value });
    function show() { val.textContent = (o.format ? o.format(parseFloat(input.value)) : input.value) + (o.unit || ""); }
    input.addEventListener("input", function () { show(); o.oninput && o.oninput(parseFloat(input.value)); });
    show();
    return { el: h("div", { class: "ctrl" }, h("label", {}, h("span", {}, o.label), val), input), input: input,
      get value() { return parseFloat(input.value); }, set: function (v) { input.value = v; show(); o.oninput && o.oninput(parseFloat(input.value)); } };
  }
  function select(o) {
    var sel = h("select", {});
    o.options.forEach(function (op) {
      var v = op.v != null ? op.v : op, t = op.t != null ? op.t : op;
      var oe = h("option", { value: v }, t); if (String(v) === String(o.value)) oe.selected = true; sel.appendChild(oe);
    });
    sel.addEventListener("change", function () { o.onchange && o.onchange(sel.value); });
    return { el: h("div", { class: "ctrl" }, o.label ? h("label", {}, o.label) : null, sel), sel: sel, get value() { return sel.value; } };
  }
  function seg(o) {
    var box = h("div", { class: "seg" }), btns = [];
    o.options.forEach(function (op) {
      var v = op.v != null ? op.v : op, t = op.t != null ? op.t : op;
      var b = h("button", { type: "button" }, t);
      if (String(v) === String(o.value)) b.classList.add("active");
      b.addEventListener("click", function () { btns.forEach(function (x) { x.classList.remove("active"); }); b.classList.add("active"); o.onchange && o.onchange(v); });
      btns.push(b); box.appendChild(b);
    });
    return { el: h("div", { class: "ctrl" }, o.label ? h("label", {}, o.label) : null, box) };
  }
  function checkbox(o) {
    var input = h("input", { type: "checkbox" }); input.checked = !!o.value;
    input.addEventListener("change", function () { o.onchange && o.onchange(input.checked); });
    return { el: h("label", { class: "ctrl", style: { flexDirection: "row", alignItems: "center", gap: "8px" } }, input, h("span", {}, o.label)), input: input };
  }
  function color(o) {
    var input = h("input", { type: "color", value: o.value, style: { width: "100%", height: "34px", border: "1px solid var(--border)", borderRadius: "8px", background: "var(--surface-2)" } });
    input.addEventListener("input", function () { o.oninput && o.oninput(input.value); });
    return { el: h("div", { class: "ctrl" }, o.label ? h("label", {}, o.label) : null, input), input: input, get value() { return input.value; } };
  }
  function makeBoxes(n, cls) {
    var arr = []; for (var i = 1; i <= n; i++) arr.push(h("div", { class: cls || "flex-box" }, String(i))); return arr;
  }

  /* ============================================================
     LIVE EDITOR (used by examples + challenges, and 'live-editor' key)
     ============================================================ */
  function makeEditor(mount, opts) {
    mount.innerHTML = "";
    opts = opts || {};
    var startHtml = opts.html || "", startCss = opts.css || "";
    var iframe = h("iframe", { title: (opts.title || "Live preview"), sandbox: "allow-scripts" });
    var htmlTa = h("textarea", { spellcheck: "false", "aria-label": "HTML editor" }); htmlTa.value = startHtml;
    var cssTa = h("textarea", { spellcheck: "false", "aria-label": "CSS editor" }); cssTa.value = startCss;

    function render() {
      iframe.srcdoc =
        '<!doctype html><html><head><meta charset="utf-8"><meta name="color-scheme" content="light dark">' +
        "<style>*{box-sizing:border-box}html{font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}body{margin:12px;color:#16181d}" +
        cssTa.value + "</style></head><body>" + htmlTa.value + "</body></html>";
    }
    var deb; function schedule() { clearTimeout(deb); deb = setTimeout(render, 180); }
    htmlTa.addEventListener("input", schedule); cssTa.addEventListener("input", schedule);

    var actions = h("span", { style: { display: "flex", gap: "6px" } });
    var resetBtn = h("button", { class: "demo-btn", type: "button" }, "Reset");
    resetBtn.addEventListener("click", function () { htmlTa.value = startHtml; cssTa.value = startCss; render(); });
    actions.appendChild(resetBtn);
    if (opts.solution) {
      var solBtn = h("button", { class: "demo-btn primary", type: "button" }, "Show solution");
      solBtn.addEventListener("click", function () { cssTa.value = opts.solution; render(); });
      actions.appendChild(solBtn);
    }

    var editor = h("div", { class: "editor split" },
      h("div", { class: "editor-panes" },
        h("div", { class: "editor-pane" }, h("div", { class: "ep-head" }, "HTML"), htmlTa),
        h("div", { class: "editor-pane", style: { borderBottom: "none" } }, h("div", { class: "ep-head" }, "CSS"), cssTa)),
      h("div", { class: "editor-preview" },
        h("div", { class: "ep-head" }, h("span", {}, "Preview"), actions),
        iframe));

    mount.appendChild(h("div", { class: "demo" },
      h("div", { class: "demo-head" }, h("span", { class: "demo-tag" }, "LIVE"), opts.title || "Live editor"),
      editor));
    render();
  }

  /* live-editor demo key: seed from topic's first example, else a generic starter */
  function liveEditorDemo(mount, topic) {
    var ex = topic && topic.sections && topic.sections.examples && topic.sections.examples[0];
    var html = (ex && ex.html) || '<div class="box">Edit me</div>\n<p>Change the CSS →</p>';
    var css = (ex && ex.css) || '.box{\n  padding: 20px;\n  background: #4f7cff;\n  color: #fff;\n  border-radius: 12px;\n  font-weight: 700;\n}';
    makeEditor(mount, { title: "Live CSS playground", html: html, css: css });
  }

  /* ============================================================
     BOX MODEL
     ============================================================ */
  function boxModel(mount) {
    var body = frame(mount, "Box model visualizer", "BOX");
    var state = { w: 120, h: 70, padding: 20, border: 6, margin: 24, sizing: "content-box" };
    var stage = h("div", { class: "demo-stage", style: { display: "grid", placeItems: "center", minHeight: "260px", padding: "10px" } });
    var marginEl = h("div", { style: { background: "rgba(247,176,91,.35)", padding: state.margin + "px", borderRadius: "6px", transition: "all .15s" } });
    var borderEl = h("div", { style: { background: "rgba(247,107,158,.35)", padding: state.border + "px", transition: "all .15s" } });
    var padEl = h("div", { style: { background: "rgba(70,200,130,.35)", padding: state.padding + "px", transition: "all .15s" } });
    var contentEl = h("div", { style: { background: "linear-gradient(135deg,var(--accent),var(--accent-2))", color: "#fff", display: "grid", placeItems: "center", fontWeight: "700", borderRadius: "4px" } }, "content");
    padEl.appendChild(contentEl); borderEl.appendChild(padEl); marginEl.appendChild(borderEl); stage.appendChild(marginEl);
    var out = readout(body);

    function apply() {
      contentEl.style.width = state.w + "px"; contentEl.style.height = state.h + "px";
      padEl.style.padding = state.padding + "px"; borderEl.style.padding = state.border + "px"; marginEl.style.padding = state.margin + "px";
      var totalW, totalH;
      if (state.sizing === "content-box") { totalW = state.w + 2 * (state.padding + state.border); totalH = state.h + 2 * (state.padding + state.border); }
      else { totalW = state.w; totalH = state.h; contentEl.style.width = Math.max(0, state.w - 2 * (state.padding + state.border)) + "px"; contentEl.style.height = Math.max(0, state.h - 2 * (state.padding + state.border)) + "px"; }
      out.textContent =
        ".box {\n  box-sizing: " + state.sizing + ";\n  width: " + state.w + "px;\n  height: " + state.h + "px;\n  padding: " + state.padding + "px;\n  border: " + state.border + "px solid;\n  margin: " + state.margin + "px;\n}\n\n/* border-box footprint: " + totalW + "×" + totalH + "px\n   + margin pushes layout " + state.margin + "px on each side */";
    }
    var controls = h("div", { class: "demo-controls" },
      seg({ label: "box-sizing", value: state.sizing, options: ["content-box", "border-box"], onchange: function (v) { state.sizing = v; apply(); } }).el,
      slider({ label: "width", min: 40, max: 220, value: state.w, unit: "px", oninput: function (v) { state.w = v; apply(); } }).el,
      slider({ label: "height", min: 30, max: 140, value: state.h, unit: "px", oninput: function (v) { state.h = v; apply(); } }).el,
      slider({ label: "padding", min: 0, max: 50, value: state.padding, unit: "px", oninput: function (v) { state.padding = v; apply(); } }).el,
      slider({ label: "border", min: 0, max: 24, value: state.border, unit: "px", oninput: function (v) { state.border = v; apply(); } }).el,
      slider({ label: "margin", min: 0, max: 60, value: state.margin, unit: "px", oninput: function (v) { state.margin = v; apply(); } }).el);
    body.classList.add("split"); body.appendChild(controls); body.appendChild(h("div", { class: "demo-stage-wrap" }, stage));
    apply();
  }

  /* ============================================================
     FLEXBOX PLAYGROUND
     ============================================================ */
  function flexbox(mount) {
    var body = frame(mount, "Flexbox playground", "FLEX");
    var state = { dir: "row", justify: "flex-start", align: "stretch", wrap: "nowrap", gap: 10, count: 4 };
    var container = h("div", {});
    var stage = h("div", { class: "demo-stage", style: { padding: "10px" } }, container);
    var out = readout(body);
    function rebuild() {
      container.innerHTML = "";
      makeBoxes(state.count).forEach(function (b) { b.style.padding = "14px 16px"; container.appendChild(b); });
      apply();
    }
    function apply() {
      Object.assign(container.style, { display: "flex", flexDirection: state.dir, justifyContent: state.justify, alignItems: state.align, flexWrap: state.wrap, gap: state.gap + "px", minHeight: "150px" });
      out.textContent = ".container {\n  display: flex;\n  flex-direction: " + state.dir + ";\n  justify-content: " + state.justify + ";\n  align-items: " + state.align + ";\n  flex-wrap: " + state.wrap + ";\n  gap: " + state.gap + "px;\n}";
    }
    var controls = h("div", { class: "demo-controls" },
      seg({ label: "flex-direction", value: state.dir, options: [{ v: "row", t: "row" }, { v: "column", t: "column" }, { v: "row-reverse", t: "row-rev" }, { v: "column-reverse", t: "col-rev" }], onchange: function (v) { state.dir = v; apply(); } }).el,
      select({ label: "justify-content (main axis)", value: state.justify, options: ["flex-start", "flex-end", "center", "space-between", "space-around", "space-evenly"], onchange: function (v) { state.justify = v; apply(); } }).el,
      select({ label: "align-items (cross axis)", value: state.align, options: ["stretch", "flex-start", "flex-end", "center", "baseline"], onchange: function (v) { state.align = v; apply(); } }).el,
      seg({ label: "flex-wrap", value: state.wrap, options: ["nowrap", "wrap", "wrap-reverse"], onchange: function (v) { state.wrap = v; apply(); } }).el,
      slider({ label: "gap", min: 0, max: 40, value: state.gap, unit: "px", oninput: function (v) { state.gap = v; apply(); } }).el,
      slider({ label: "items", min: 1, max: 9, value: state.count, oninput: function (v) { state.count = v; rebuild(); } }).el);
    body.classList.add("split"); body.appendChild(controls); body.appendChild(h("div", { class: "demo-stage-wrap" }, stage));
    rebuild();
  }

  /* ============================================================
     GRID PLAYGROUND
     ============================================================ */
  function grid(mount) {
    var body = frame(mount, "CSS Grid playground", "GRID");
    var state = { cols: 3, gap: 10, count: 6, justify: "stretch", align: "stretch", flow: "row" };
    var container = h("div", {});
    var stage = h("div", { class: "demo-stage", style: { padding: "10px" } }, container);
    var out = readout(body);
    function rebuild() { container.innerHTML = ""; makeBoxes(state.count, "grid-box").forEach(function (b) { b.style.padding = "16px"; container.appendChild(b); }); apply(); }
    function apply() {
      Object.assign(container.style, { display: "grid", gridTemplateColumns: "repeat(" + state.cols + ", 1fr)", gap: state.gap + "px", justifyItems: state.justify, alignItems: state.align, gridAutoFlow: state.flow, minHeight: "150px" });
      out.textContent = ".grid {\n  display: grid;\n  grid-template-columns: repeat(" + state.cols + ", 1fr);\n  gap: " + state.gap + "px;\n  justify-items: " + state.justify + ";\n  align-items: " + state.align + ";\n  grid-auto-flow: " + state.flow + ";\n}";
    }
    var controls = h("div", { class: "demo-controls" },
      slider({ label: "columns (repeat n, 1fr)", min: 1, max: 6, value: state.cols, oninput: function (v) { state.cols = v; apply(); } }).el,
      slider({ label: "gap", min: 0, max: 36, value: state.gap, unit: "px", oninput: function (v) { state.gap = v; apply(); } }).el,
      slider({ label: "items", min: 1, max: 12, value: state.count, oninput: function (v) { state.count = v; rebuild(); } }).el,
      select({ label: "justify-items", value: state.justify, options: ["stretch", "start", "end", "center"], onchange: function (v) { state.justify = v; apply(); } }).el,
      select({ label: "align-items", value: state.align, options: ["stretch", "start", "end", "center"], onchange: function (v) { state.align = v; apply(); } }).el,
      seg({ label: "grid-auto-flow", value: state.flow, options: ["row", "column", "dense"], onchange: function (v) { state.flow = v; apply(); } }).el);
    body.classList.add("split"); body.appendChild(controls); body.appendChild(h("div", { class: "demo-stage-wrap" }, stage));
    rebuild();
  }

  /* ============================================================
     POSITIONING
     ============================================================ */
  function positioning(mount) {
    var body = frame(mount, "Positioning + offsets", "POS");
    var state = { pos: "static", top: 10, left: 10 };
    var target = h("div", { class: "flex-box", style: { padding: "10px 14px", background: "linear-gradient(135deg,#ff6a9e,#a978ff)" } }, "target");
    var siblingsBefore = makeBoxes(2).map(function (b) { b.style.cssText = "padding:10px 14px;background:var(--surface-3);color:var(--text-2)"; b.textContent = "box"; return b; });
    var siblingsAfter = makeBoxes(2).map(function (b) { b.style.cssText = "padding:10px 14px;background:var(--surface-3);color:var(--text-2)"; b.textContent = "box"; return b; });
    var scrollInner = h("div", { style: { display: "flex", flexDirection: "column", gap: "8px", padding: "10px", minHeight: "420px" } }, siblingsBefore, target, siblingsAfter);
    var stage = h("div", { class: "demo-stage", style: { position: "relative", height: "240px", overflow: "auto" } }, scrollInner);
    var note = h("div", { class: "demo-readout" });
    var out = readout(body);
    function apply() {
      target.style.position = state.pos;
      target.style.top = (state.pos === "static") ? "" : state.top + "px";
      target.style.left = (state.pos === "static") ? "" : state.left + "px";
      target.style.zIndex = "5";
      var msg = { static: "Ignores top/left. Sits in normal flow.", relative: "Offset from its normal spot; original space is preserved.", absolute: "Removed from flow; positioned vs nearest positioned ancestor (the dashed stage).", fixed: "Pinned to the viewport (scroll the page to see).", sticky: "Acts relative until it hits the offset, then sticks while scrolling this box." }[state.pos];
      note.textContent = "ℹ " + msg;
      out.textContent = ".target {\n  position: " + state.pos + ";\n" + (state.pos !== "static" ? "  top: " + state.top + "px;\n  left: " + state.left + "px;\n" : "") + "}";
    }
    var controls = h("div", { class: "demo-controls" },
      seg({ label: "position", value: state.pos, options: ["static", "relative", "absolute", "fixed", "sticky"], onchange: function (v) { state.pos = v; apply(); } }).el,
      slider({ label: "top", min: -20, max: 120, value: state.top, unit: "px", oninput: function (v) { state.top = v; apply(); } }).el,
      slider({ label: "left", min: -20, max: 160, value: state.left, unit: "px", oninput: function (v) { state.left = v; apply(); } }).el,
      note);
    body.classList.add("split"); body.appendChild(controls); body.appendChild(h("div", { class: "demo-stage-wrap" }, stage));
    apply();
  }

  /* ============================================================
     SPECIFICITY CALCULATOR
     ============================================================ */
  function specificity(mount) {
    var body = frame(mount, "Specificity calculator", "A-B-C");
    function calc(sel) {
      sel = String(sel || "").trim(); if (!sel) return { a: 0, b: 0, c: 0 };
      // strip :where() contents (contributes 0)
      sel = sel.replace(/:where\([^)]*\)/g, " ");
      var a = 0, b = 0, c = 0;
      // ids
      a += (sel.match(/#[\w-]+/g) || []).length; sel = sel.replace(/#[\w-]+/g, " ");
      // attributes
      b += (sel.match(/\[[^\]]*\]/g) || []).length; sel = sel.replace(/\[[^\]]*\]/g, " ");
      // pseudo-elements (::x and legacy :before/:after/:first-line/:first-letter)
      c += (sel.match(/::[\w-]+/g) || []).length; sel = sel.replace(/::[\w-]+/g, " ");
      c += (sel.match(/:(before|after|first-line|first-letter)\b/g) || []).length; sel = sel.replace(/:(before|after|first-line|first-letter)\b/g, " ");
      // functional pseudo-classes :is()/:not()/:has() -> max of args (approx as same level via b, counting inner)
      var fnRe = /:(is|not|has|matches)\(([^)]*)\)/g, mm;
      while ((mm = fnRe.exec(sel))) { var inner = mm[2].split(",").map(function (p) { return calc(p); }); var best = inner.sort(function (x, y) { return (y.a * 100 + y.b * 10 + y.c) - (x.a * 100 + x.b * 10 + x.c); })[0] || { a: 0, b: 0, c: 0 }; a += best.a; b += best.b; c += best.c; }
      sel = sel.replace(/:(is|not|has|matches)\([^)]*\)/g, " ");
      // remaining pseudo-classes
      b += (sel.match(/:[\w-]+/g) || []).length; sel = sel.replace(/:[\w-]+/g, " ");
      // classes
      b += (sel.match(/\.[\w-]+/g) || []).length; sel = sel.replace(/\.[\w-]+/g, " ");
      // element / type selectors (words), ignore * and combinators
      c += (sel.match(/[a-zA-Z][\w-]*/g) || []).length;
      return { a: a, b: b, c: c };
    }
    var inp = h("input", { type: "text", value: "nav#main ul li a.link:hover", placeholder: "Type a CSS selector…" });
    var inp2 = h("input", { type: "text", value: ".btn.primary", placeholder: "Compare with…" });
    var result = h("div", { class: "demo-readout" });
    function fmt(s) { return s.a + ", " + s.b + ", " + s.c; }
    function score(s) { return s.a * 1e4 + s.b * 1e2 + s.c; }
    function update() {
      var s1 = calc(inp.value), s2 = calc(inp2.value);
      var winner = score(s1) === score(s2) ? "Tie → later rule in source order wins" : (score(s1) > score(s2) ? "Selector 1 wins" : "Selector 2 wins");
      result.innerHTML = "";
      result.textContent =
        "Selector 1: (" + fmt(s1) + ")   [ids, classes/attrs/pseudo-classes, elements]\n" +
        "Selector 2: (" + fmt(s2) + ")\n\n→ " + winner + "\n\n(Inline style = 1,0,0,0 and !important beats specificity entirely.)";
    }
    inp.addEventListener("input", update); inp2.addEventListener("input", update);
    body.appendChild(h("div", { class: "demo-controls", style: { borderRight: "none" } },
      h("div", { class: "ctrl" }, h("label", {}, "Selector 1"), inp),
      h("div", { class: "ctrl" }, h("label", {}, "Selector 2"), inp2),
      result));
    update();
  }

  /* ============================================================
     UNITS VISUALIZER
     ============================================================ */
  function units(mount) {
    var body = frame(mount, "Units → computed pixels", "UNIT");
    var state = { root: 16, container: 600, parentFont: 20 };
    var rows = h("div", {});
    function px(n) { return Math.round(n * 100) / 100; }
    function update() {
      var defs = [
        ["1rem", px(state.root)], ["1.5rem", px(1.5 * state.root)],
        ["1em", px(state.parentFont)], ["2em", px(2 * state.parentFont)],
        ["10%", px(0.10 * state.container) + " (of container width)"],
        ["10vw", px(0.10 * state.container) + " (sim. viewport=" + state.container + ")"],
        ["1ch", "≈ " + px(state.parentFont * 0.5) + " (≈0.5em for many fonts)"],
        ["100px", "100"]
      ];
      rows.innerHTML = "";
      defs.forEach(function (d) {
        var w = parseFloat(d[1]) || 0; var max = state.container;
        rows.appendChild(h("div", { style: { display: "grid", gridTemplateColumns: "80px 1fr 130px", gap: "8px", alignItems: "center", margin: "6px 0" } },
          h("code", { style: { color: "var(--accent)" } }, d[0]),
          h("div", { style: { height: "16px", background: "var(--surface-3)", borderRadius: "999px", overflow: "hidden" } },
            h("div", { style: { height: "100%", width: Math.min(100, w / max * 100) + "%", background: "linear-gradient(90deg,var(--accent),var(--accent-2))" } })),
          h("span", { style: { fontFamily: "var(--mono)", fontSize: ".78rem", color: "var(--text-2)" } }, "= " + d[1] + "px".replace("px (", " ("))));
      });
    }
    var controls = h("div", { class: "demo-controls" },
      slider({ label: "root font-size (rem base)", min: 10, max: 28, value: state.root, unit: "px", oninput: function (v) { state.root = v; update(); } }).el,
      slider({ label: "parent font-size (em base)", min: 10, max: 40, value: state.parentFont, unit: "px", oninput: function (v) { state.parentFont = v; update(); } }).el,
      slider({ label: "container / viewport width", min: 200, max: 1200, value: state.container, unit: "px", oninput: function (v) { state.container = v; update(); } }).el);
    body.classList.add("split"); body.appendChild(controls); body.appendChild(h("div", { class: "demo-stage-wrap" }, rows));
    update();
  }

  /* ============================================================
     COLOR EXPLORER
     ============================================================ */
  function colorExplorer(mount) {
    var body = frame(mount, "Color + contrast", "COLOR");
    var state = { hue: 222, sat: 80, light: 56 };
    function hsl2rgb(h, s, l) {
      s /= 100; l /= 100; var k = function (n) { return (n + h / 30) % 12; }; var a = s * Math.min(l, 1 - l);
      var f = function (n) { return l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); };
      return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
    }
    function hex(rgb) { return "#" + rgb.map(function (c) { return ("0" + c.toString(16)).slice(-2); }).join(""); }
    function lum(rgb) { var a = rgb.map(function (c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; }
    function ratio(l1, l2) { var hi = Math.max(l1, l2), lo = Math.min(l1, l2); return (hi + 0.05) / (lo + 0.05); }
    var swatch = h("div", { style: { height: "90px", borderRadius: "10px", display: "grid", placeItems: "center", fontWeight: "700", border: "1px solid var(--border)" } });
    var out = readout(body);
    function update() {
      var rgb = hsl2rgb(state.hue, state.sat, state.light), L = lum(rgb);
      swatch.style.background = hex(rgb);
      var onWhite = ratio(L, 1), onBlack = ratio(L, 0), useWhite = onWhite >= onBlack;
      swatch.style.color = useWhite ? "#fff" : "#000"; swatch.textContent = hex(rgb);
      function pass(r) { return r >= 4.5 ? "AA ✓ (4.5)" : (r >= 3 ? "AA large only" : "fail"); }
      out.textContent =
        "hex:  " + hex(rgb) + "\nrgb:  rgb(" + rgb.join(" ") + ")\nhsl:  hsl(" + state.hue + " " + state.sat + "% " + state.light + "%)\noklch: use oklch() for perceptually-uniform tweaks\n\nContrast vs #fff: " + onWhite.toFixed(2) + "  → " + pass(onWhite) + "\nContrast vs #000: " + onBlack.toFixed(2) + "  → " + pass(onBlack);
    }
    var controls = h("div", { class: "demo-controls" },
      slider({ label: "hue", min: 0, max: 360, value: state.hue, unit: "°", oninput: function (v) { state.hue = v; update(); } }).el,
      slider({ label: "saturation", min: 0, max: 100, value: state.sat, unit: "%", oninput: function (v) { state.sat = v; update(); } }).el,
      slider({ label: "lightness", min: 0, max: 100, value: state.light, unit: "%", oninput: function (v) { state.light = v; update(); } }).el);
    body.classList.add("split"); body.appendChild(controls); body.appendChild(h("div", { class: "demo-stage-wrap" }, swatch));
    update();
  }

  /* ============================================================
     GRADIENT BUILDER
     ============================================================ */
  function gradient(mount) {
    var body = frame(mount, "Gradient builder", "GRAD");
    var state = { type: "linear", angle: 120, c1: "#5b8cff", p1: 0, c2: "#a978ff", p2: 100 };
    var stage = h("div", { class: "demo-stage", style: { minHeight: "180px", border: "1px solid var(--border)" } });
    var out = readout(body);
    function css() {
      var stops = state.c1 + " " + state.p1 + "%, " + state.c2 + " " + state.p2 + "%";
      if (state.type === "linear") return "linear-gradient(" + state.angle + "deg, " + stops + ")";
      if (state.type === "radial") return "radial-gradient(circle, " + stops + ")";
      return "conic-gradient(from " + state.angle + "deg, " + stops + ")";
    }
    function update() { var g = css(); stage.style.background = g; out.textContent = "background: " + g + ";"; }
    var controls = h("div", { class: "demo-controls" },
      seg({ label: "type", value: state.type, options: ["linear", "radial", "conic"], onchange: function (v) { state.type = v; update(); } }).el,
      slider({ label: "angle (linear/conic)", min: 0, max: 360, value: state.angle, unit: "°", oninput: function (v) { state.angle = v; update(); } }).el,
      h("div", { class: "ctrl-row" }, color({ label: "color 1", value: state.c1, oninput: function (v) { state.c1 = v; update(); } }).el, color({ label: "color 2", value: state.c2, oninput: function (v) { state.c2 = v; update(); } }).el),
      slider({ label: "stop 1", min: 0, max: 100, value: state.p1, unit: "%", oninput: function (v) { state.p1 = v; update(); } }).el,
      slider({ label: "stop 2", min: 0, max: 100, value: state.p2, unit: "%", oninput: function (v) { state.p2 = v; update(); } }).el);
    body.classList.add("split"); body.appendChild(controls); body.appendChild(h("div", { class: "demo-stage-wrap" }, stage));
    update();
  }

  /* ============================================================
     SHADOW BUILDER
     ============================================================ */
  function shadow(mount) {
    var body = frame(mount, "Box-shadow builder", "SHADOW");
    var state = { x: 0, y: 10, blur: 25, spread: -5, c: "#1b2030", alpha: 35, inset: false };
    var box = h("div", { style: { width: "120px", height: "80px", background: "var(--accent)", borderRadius: "12px", margin: "30px auto" } });
    var stage = h("div", { class: "demo-stage", style: { minHeight: "180px", background: "var(--surface)" } }, box);
    var out = readout(body);
    function hexA(hex, a) { var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16); return "rgba(" + r + "," + g + "," + b + "," + (a / 100).toFixed(2) + ")"; }
    function update() {
      var val = (state.inset ? "inset " : "") + state.x + "px " + state.y + "px " + state.blur + "px " + state.spread + "px " + hexA(state.c, state.alpha);
      box.style.boxShadow = val; out.textContent = "box-shadow: " + val + ";";
    }
    var controls = h("div", { class: "demo-controls" },
      slider({ label: "offset-x", min: -40, max: 40, value: state.x, unit: "px", oninput: function (v) { state.x = v; update(); } }).el,
      slider({ label: "offset-y", min: -40, max: 40, value: state.y, unit: "px", oninput: function (v) { state.y = v; update(); } }).el,
      slider({ label: "blur", min: 0, max: 80, value: state.blur, unit: "px", oninput: function (v) { state.blur = v; update(); } }).el,
      slider({ label: "spread", min: -30, max: 40, value: state.spread, unit: "px", oninput: function (v) { state.spread = v; update(); } }).el,
      slider({ label: "color alpha", min: 0, max: 100, value: state.alpha, unit: "%", oninput: function (v) { state.alpha = v; update(); } }).el,
      h("div", { class: "ctrl-row" }, color({ label: "color", value: state.c, oninput: function (v) { state.c = v; update(); } }).el, checkbox({ label: "inset", value: state.inset, onchange: function (v) { state.inset = v; update(); } }).el));
    body.classList.add("split"); body.appendChild(controls); body.appendChild(h("div", { class: "demo-stage-wrap" }, stage));
    update();
  }

  /* ============================================================
     FILTER DEMO
     ============================================================ */
  function filterDemo(mount) {
    var body = frame(mount, "CSS filters", "FILTER");
    var state = { blur: 0, brightness: 100, contrast: 100, grayscale: 0, hue: 0, saturate: 100 };
    var target = h("div", { style: { width: "160px", height: "110px", borderRadius: "12px", background: "conic-gradient(from 0deg, #ff6a9e, #f7b05b, #46c882, #5b8cff, #a978ff, #ff6a9e)", display: "grid", placeItems: "center", fontSize: "40px", margin: "20px auto" } }, "🎨");
    var stage = h("div", { class: "demo-stage", style: { minHeight: "180px", background: "var(--surface)" } }, target);
    var out = readout(body);
    function update() {
      var f = "blur(" + state.blur + "px) brightness(" + state.brightness + "%) contrast(" + state.contrast + "%) grayscale(" + state.grayscale + "%) hue-rotate(" + state.hue + "deg) saturate(" + state.saturate + "%)";
      target.style.filter = f; out.textContent = "filter: " + f.replace(/ /g, "\n        ") + ";";
    }
    var controls = h("div", { class: "demo-controls" },
      slider({ label: "blur", min: 0, max: 12, step: 0.5, value: state.blur, unit: "px", oninput: function (v) { state.blur = v; update(); } }).el,
      slider({ label: "brightness", min: 0, max: 200, value: state.brightness, unit: "%", oninput: function (v) { state.brightness = v; update(); } }).el,
      slider({ label: "contrast", min: 0, max: 200, value: state.contrast, unit: "%", oninput: function (v) { state.contrast = v; update(); } }).el,
      slider({ label: "grayscale", min: 0, max: 100, value: state.grayscale, unit: "%", oninput: function (v) { state.grayscale = v; update(); } }).el,
      slider({ label: "hue-rotate", min: 0, max: 360, value: state.hue, unit: "°", oninput: function (v) { state.hue = v; update(); } }).el,
      slider({ label: "saturate", min: 0, max: 300, value: state.saturate, unit: "%", oninput: function (v) { state.saturate = v; update(); } }).el);
    body.classList.add("split"); body.appendChild(controls); body.appendChild(h("div", { class: "demo-stage-wrap" }, stage));
    update();
  }

  /* ============================================================
     TRANSITION DEMO
     ============================================================ */
  function transition(mount) {
    var body = frame(mount, "Transitions", "TRANS");
    var state = { prop: "transform", dur: 400, ease: "ease", delay: 0, on: false };
    var box = h("div", { class: "flex-box", style: { width: "70px", height: "70px", margin: "30px 0" } }, "▣");
    var stage = h("div", { class: "demo-stage", style: { minHeight: "150px", display: "flex", alignItems: "center", padding: "0 16px" } }, box);
    var out = readout(body);
    function update() {
      box.style.transition = state.prop + " " + state.dur + "ms " + state.ease + " " + state.delay + "ms";
      box.style.transform = state.on && state.prop === "transform" ? "translateX(160px) rotate(180deg) scale(1.2)" : "none";
      box.style.background = state.on && state.prop === "background" ? "linear-gradient(135deg,#ff6a9e,#f7b05b)" : "linear-gradient(135deg,var(--accent),var(--accent-2))";
      box.style.opacity = state.on && state.prop === "opacity" ? "0.25" : "1";
      box.style.width = state.on && state.prop === "width" ? "200px" : "70px";
      out.textContent = "transition: " + state.prop + " " + state.dur + "ms " + state.ease + (state.delay ? " " + state.delay + "ms" : "") + ";";
    }
    var playBtn = h("button", { class: "demo-btn primary", type: "button" }, "Toggle state");
    playBtn.addEventListener("click", function () { state.on = !state.on; update(); });
    var controls = h("div", { class: "demo-controls" },
      select({ label: "property", value: state.prop, options: ["transform", "background", "opacity", "width"], onchange: function (v) { state.prop = v; state.on = false; update(); } }).el,
      slider({ label: "duration", min: 0, max: 2000, step: 50, value: state.dur, unit: "ms", oninput: function (v) { state.dur = v; update(); } }).el,
      select({ label: "timing-function", value: state.ease, options: ["ease", "linear", "ease-in", "ease-out", "ease-in-out", "cubic-bezier(.68,-0.55,.27,1.55)"], onchange: function (v) { state.ease = v; update(); } }).el,
      slider({ label: "delay", min: 0, max: 1000, step: 50, value: state.delay, unit: "ms", oninput: function (v) { state.delay = v; update(); } }).el,
      playBtn);
    body.classList.add("split"); body.appendChild(controls); body.appendChild(h("div", { class: "demo-stage-wrap" }, stage));
    update();
  }

  /* ============================================================
     TRANSFORM PLAYGROUND (2D + 3D)
     ============================================================ */
  function transform(mount) {
    var body = frame(mount, "Transform playground", "XFORM");
    var state = { mode: "2D", tx: 0, ty: 0, rotate: 0, scale: 1, skew: 0, rx: 0, ry: 0 };
    var box = h("div", { class: "flex-box", style: { width: "90px", height: "90px", transition: "transform .12s" } }, "▣");
    var stage = h("div", { class: "demo-stage", style: { minHeight: "220px", display: "grid", placeItems: "center", perspective: "600px" } }, box);
    var out = readout(body);
    var ctrlHost = h("div", { class: "demo-controls" });
    function build() {
      ctrlHost.innerHTML = "";
      ctrlHost.appendChild(seg({ label: "mode", value: state.mode, options: ["2D", "3D"], onchange: function (v) { state.mode = v; build(); update(); } }).el);
      ctrlHost.appendChild(slider({ label: "translateX", min: -100, max: 100, value: state.tx, unit: "px", oninput: function (v) { state.tx = v; update(); } }).el);
      ctrlHost.appendChild(slider({ label: "translateY", min: -80, max: 80, value: state.ty, unit: "px", oninput: function (v) { state.ty = v; update(); } }).el);
      ctrlHost.appendChild(slider({ label: "scale", min: 0.3, max: 2, step: 0.05, value: state.scale, oninput: function (v) { state.scale = v; update(); } }).el);
      if (state.mode === "2D") {
        ctrlHost.appendChild(slider({ label: "rotate", min: -180, max: 180, value: state.rotate, unit: "°", oninput: function (v) { state.rotate = v; update(); } }).el);
        ctrlHost.appendChild(slider({ label: "skewX", min: -60, max: 60, value: state.skew, unit: "°", oninput: function (v) { state.skew = v; update(); } }).el);
      } else {
        ctrlHost.appendChild(slider({ label: "rotateX", min: -180, max: 180, value: state.rx, unit: "°", oninput: function (v) { state.rx = v; update(); } }).el);
        ctrlHost.appendChild(slider({ label: "rotateY", min: -180, max: 180, value: state.ry, unit: "°", oninput: function (v) { state.ry = v; update(); } }).el);
      }
    }
    function update() {
      var t = state.mode === "2D"
        ? "translate(" + state.tx + "px, " + state.ty + "px) rotate(" + state.rotate + "deg) scale(" + state.scale + ") skewX(" + state.skew + "deg)"
        : "translate3d(" + state.tx + "px, " + state.ty + "px, 0) rotateX(" + state.rx + "deg) rotateY(" + state.ry + "deg) scale(" + state.scale + ")";
      box.style.transform = t;
      out.textContent = (state.mode === "3D" ? "/* parent */ perspective: 600px;\n" : "") + "transform: " + t + ";";
    }
    body.classList.add("split"); body.appendChild(ctrlHost); body.appendChild(h("div", { class: "demo-stage-wrap" }, stage));
    build(); update();
  }

  /* ============================================================
     KEYFRAMES / ANIMATION
     ============================================================ */
  function keyframes(mount) {
    var body = frame(mount, "Keyframe animations", "ANIM");
    var uid = "kf" + Math.floor(performance.now ? performance.now() % 100000 : 1) + "_" + (mount.childElementCount);
    var presets = {
      pulse: "@keyframes NAME{0%,100%{transform:scale(1)}50%{transform:scale(1.3)}}",
      bounce: "@keyframes NAME{0%,100%{transform:translateY(0)}50%{transform:translateY(-50px)}}",
      spin: "@keyframes NAME{to{transform:rotate(360deg)}}",
      shake: "@keyframes NAME{0%,100%{transform:translateX(0)}25%{transform:translateX(-12px)}75%{transform:translateX(12px)}}",
      "fade-slide": "@keyframes NAME{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}"
    };
    var state = { preset: "pulse", dur: 1000, iter: "infinite", ease: "ease-in-out" };
    var style = h("style", {}); document.head.appendChild(style);
    var box = h("div", { class: "flex-box", style: { width: "80px", height: "80px" } }, "★");
    var stage = h("div", { class: "demo-stage", style: { minHeight: "180px", display: "grid", placeItems: "center" } }, box);
    var out = readout(body);
    function apply() {
      var name = uid + "_" + state.preset;
      style.textContent = presets[state.preset].replace("NAME", name);
      box.style.animation = "none"; void box.offsetWidth;
      box.style.animation = name + " " + state.dur + "ms " + state.ease + " " + state.iter;
      out.textContent = presets[state.preset].replace("NAME", state.preset).replace(/}/g, "}\n") + "\n.box { animation: " + state.preset + " " + state.dur + "ms " + state.ease + " " + state.iter + "; }";
    }
    var replay = h("button", { class: "demo-btn primary", type: "button" }, "▶ Replay");
    replay.addEventListener("click", apply);
    var controls = h("div", { class: "demo-controls" },
      select({ label: "preset", value: state.preset, options: Object.keys(presets), onchange: function (v) { state.preset = v; apply(); } }).el,
      slider({ label: "duration", min: 200, max: 3000, step: 100, value: state.dur, unit: "ms", oninput: function (v) { state.dur = v; apply(); } }).el,
      seg({ label: "iteration-count", value: state.iter, options: [{ v: "1", t: "1" }, { v: "3", t: "3" }, { v: "infinite", t: "∞" }], onchange: function (v) { state.iter = v; apply(); } }).el,
      select({ label: "timing-function", value: state.ease, options: ["ease-in-out", "ease", "linear", "ease-in", "ease-out", "steps(4, end)"], onchange: function (v) { state.ease = v; apply(); } }).el,
      replay);
    body.classList.add("split"); body.appendChild(controls); body.appendChild(h("div", { class: "demo-stage-wrap" }, stage));
    apply();
  }

  /* ============================================================
     EASING VISUALIZER
     ============================================================ */
  function easing(mount) {
    var body = frame(mount, "Easing curves", "EASE");
    var curves = { linear: "linear", ease: "ease", "ease-in": "ease-in", "ease-out": "ease-out", "ease-in-out": "ease-in-out", overshoot: "cubic-bezier(.68,-0.55,.27,1.55)" };
    var bez = { linear: [0, 0, 1, 1], ease: [.25, .1, .25, 1], "ease-in": [.42, 0, 1, 1], "ease-out": [0, 0, .58, 1], "ease-in-out": [.42, 0, .58, 1], overshoot: [.68, -.55, .27, 1.55] };
    var state = { name: "ease-in-out" };
    var W = 220, H = 160, pad = 18;
    var svgNS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(svgNS, "svg"); svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.style.width = "100%"; svg.style.maxWidth = "260px";
    var ball = h("div", { class: "flex-box", style: { width: "40px", height: "40px", fontSize: "12px" } }, "●");
    var track = h("div", { style: { position: "relative", height: "40px", background: "var(--surface-2)", borderRadius: "999px", margin: "8px 0", overflow: "hidden" } }, ball);
    var out = readout(body);
    function draw() {
      var b = bez[state.name];
      svg.innerHTML =
        '<rect x="' + pad + '" y="' + pad + '" width="' + (W - 2 * pad) + '" height="' + (H - 2 * pad) + '" fill="none" stroke="var(--border)"/>' +
        '<line x1="' + pad + '" y1="' + (H - pad) + '" x2="' + (W - pad) + '" y2="' + pad + '" stroke="var(--border)" stroke-dasharray="3 3"/>' +
        '<path d="M ' + pad + ' ' + (H - pad) + ' C ' + (pad + b[0] * (W - 2 * pad)) + ' ' + ((H - pad) - b[1] * (H - 2 * pad)) + ', ' + (pad + b[2] * (W - 2 * pad)) + ' ' + ((H - pad) - b[3] * (H - 2 * pad)) + ', ' + (W - pad) + ' ' + pad + '" fill="none" stroke="var(--accent)" stroke-width="2.5"/>';
      out.textContent = "transition-timing-function: " + curves[state.name] + ";";
    }
    function play() {
      ball.style.transition = "none"; ball.style.transform = "translateX(0)"; void ball.offsetWidth;
      ball.style.transition = "transform 1400ms " + curves[state.name];
      ball.style.transform = "translateX(calc(100% - 40px))";
    }
    var playBtn = h("button", { class: "demo-btn primary", type: "button" }, "▶ Play");
    playBtn.addEventListener("click", play);
    var controls = h("div", { class: "demo-controls" },
      select({ label: "timing-function", value: state.name, options: Object.keys(curves), onchange: function (v) { state.name = v; draw(); play(); } }).el,
      playBtn);
    body.classList.add("split"); body.appendChild(controls);
    body.appendChild(h("div", { class: "demo-stage-wrap" }, svg, track));
    draw();
  }

  /* ============================================================
     STACKING / Z-INDEX
     ============================================================ */
  function stacking(mount) {
    var body = frame(mount, "Stacking context + z-index", "Z");
    var state = { za: 1, zb: 2, zc: 3, isolate: false };
    function mk(label, col, z, left, top) {
      return h("div", { style: { position: "absolute", left: left + "px", top: top + "px", width: "90px", height: "90px", background: col, color: "#fff", display: "grid", placeItems: "center", borderRadius: "10px", fontWeight: "700", boxShadow: "0 6px 18px rgba(0,0,0,.3)", zIndex: z } }, label);
    }
    var a = mk("A z:" + state.za, "#ff6a9e", state.za, 20, 30);
    var inner = mk("C z:" + state.zc, "#46c882", state.zc, 30, 25);
    var groupB = h("div", { style: { position: "absolute", left: "70px", top: "55px", width: "150px", height: "120px", border: "2px dashed var(--accent)", borderRadius: "12px", background: "rgba(91,140,255,.08)", zIndex: state.zb } },
      h("div", { style: { fontSize: "11px", padding: "2px 6px", color: "var(--accent)" } }, "B (parent) z:" + state.zb), inner);
    var stage = h("div", { class: "demo-stage", style: { position: "relative", minHeight: "220px" } }, a, groupB);
    var note = h("div", { class: "demo-readout" });
    function update() {
      a.style.zIndex = state.za; a.textContent = "A z:" + state.za;
      groupB.style.zIndex = state.zb; groupB.firstChild.textContent = "B (parent) z:" + state.zb;
      groupB.style.isolation = state.isolate ? "isolate" : "auto";
      inner.style.zIndex = state.zc; inner.textContent = "C z:" + state.zc;
      note.textContent = state.isolate
        ? "B is `isolation: isolate` → a NEW stacking context. C's z:" + state.zc + " is now LOCAL to B, so no matter how high, C can never paint above A unless B itself does."
        : "No isolation on B. If B has no z-index/context, C's z-index competes globally. Toggle isolation to trap C inside B.";
    }
    var controls = h("div", { class: "demo-controls" },
      slider({ label: "A z-index", min: 0, max: 10, value: state.za, oninput: function (v) { state.za = v; update(); } }).el,
      slider({ label: "B (parent) z-index", min: 0, max: 10, value: state.zb, oninput: function (v) { state.zb = v; update(); } }).el,
      slider({ label: "C (child) z-index", min: 0, max: 999, value: state.zc, oninput: function (v) { state.zc = v; update(); } }).el,
      checkbox({ label: "B: isolation: isolate (new stacking context)", value: state.isolate, onchange: function (v) { state.isolate = v; update(); } }).el,
      note);
    body.classList.add("split"); body.appendChild(controls); body.appendChild(h("div", { class: "demo-stage-wrap" }, stage));
    update();
  }

  /* ============================================================
     ASPECT-RATIO + OBJECT-FIT
     ============================================================ */
  function aspectObject(mount) {
    var imgURI = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b8cff"/><stop offset="1" stop-color="#a978ff"/></linearGradient></defs><rect width="320" height="180" fill="url(#g)"/><circle cx="80" cy="60" r="34" fill="#ffce5b"/><rect x="180" y="90" width="110" height="60" rx="10" fill="#ff6a9e"/><text x="160" y="170" font-family="monospace" font-size="16" fill="#fff" text-anchor="middle">320×180 image</text></svg>');

    var body = frame(mount, "aspect-ratio + object-fit", "FIT");
    var state = { ratio: "16 / 9", w: 70, fit: "cover", posX: 50, posY: 50 };
    var arBox = h("div", { style: { background: "linear-gradient(135deg,var(--accent),var(--accent-2))", color: "#fff", display: "grid", placeItems: "center", borderRadius: "10px", fontWeight: "700" } }, "aspect-ratio");
    var img = h("img", { src: imgURI, alt: "demo", style: { width: "100%", height: "150px", borderRadius: "10px", border: "1px solid var(--border)" } });
    var stage = h("div", { class: "demo-stage", style: { minHeight: "200px", padding: "14px", display: "grid", gap: "12px" } }, arBox, img);
    var out = readout(body);
    function update() {
      arBox.style.aspectRatio = state.ratio; arBox.style.width = state.w + "%";
      img.style.objectFit = state.fit; img.style.objectPosition = state.posX + "% " + state.posY + "%";
      out.textContent = ".ratio {\n  aspect-ratio: " + state.ratio + ";\n  width: " + state.w + "%;\n}\nimg {\n  object-fit: " + state.fit + ";\n  object-position: " + state.posX + "% " + state.posY + "%;\n}";
    }
    var controls = h("div", { class: "demo-controls" },
      select({ label: "aspect-ratio", value: state.ratio, options: ["16 / 9", "4 / 3", "1 / 1", "3 / 1", "2 / 3"], onchange: function (v) { state.ratio = v; update(); } }).el,
      slider({ label: "box width", min: 30, max: 100, value: state.w, unit: "%", oninput: function (v) { state.w = v; update(); } }).el,
      select({ label: "object-fit (on image)", value: state.fit, options: ["cover", "contain", "fill", "none", "scale-down"], onchange: function (v) { state.fit = v; update(); } }).el,
      slider({ label: "object-position X", min: 0, max: 100, value: state.posX, unit: "%", oninput: function (v) { state.posX = v; update(); } }).el,
      slider({ label: "object-position Y", min: 0, max: 100, value: state.posY, unit: "%", oninput: function (v) { state.posY = v; update(); } }).el);
    body.classList.add("split"); body.appendChild(controls); body.appendChild(h("div", { class: "demo-stage-wrap" }, stage));
    update();
  }

  /* ============================================================
     CLAMP / MIN / MAX / CALC VISUALIZER
     ============================================================ */
  function clampCalc(mount) {
    var body = frame(mount, "clamp() / min() / max() visualizer", "CLAMP");
    var state = { min: 16, vw: 4, max: 48, viewport: 800 };
    var bar = h("div", { style: { height: "26px", borderRadius: "999px", background: "linear-gradient(90deg,var(--accent),var(--accent-2))", transition: "width .12s", display: "grid", placeItems: "center", color: "#fff", fontWeight: "700", fontSize: "12px" } });
    var stage = h("div", { class: "demo-stage", style: { minHeight: "150px", display: "grid", alignContent: "center", gap: "10px", padding: "16px" } }, bar);
    var out = readout(body);
    function update() {
      var pref = state.vw / 100 * state.viewport;
      var resolved = Math.max(state.min, Math.min(pref, state.max));
      var active = resolved === state.min ? "MIN (floor) is active" : (resolved === state.max ? "MAX (ceiling) is active" : "PREFERRED (fluid) is active");
      bar.style.width = Math.min(100, resolved / state.max * 100) + "%";
      bar.textContent = Math.round(resolved) + "px";
      out.textContent = "font-size: clamp(" + state.min + "px, " + state.vw + "vw, " + state.max + "px);\n\n@ viewport " + state.viewport + "px:\n  preferred " + state.vw + "vw = " + Math.round(pref) + "px\n  → resolves to " + Math.round(resolved) + "px\n  → " + active;
    }
    var controls = h("div", { class: "demo-controls" },
      slider({ label: "min (floor)", min: 8, max: 40, value: state.min, unit: "px", oninput: function (v) { state.min = v; update(); } }).el,
      slider({ label: "preferred (vw)", min: 1, max: 12, step: 0.5, value: state.vw, unit: "vw", oninput: function (v) { state.vw = v; update(); } }).el,
      slider({ label: "max (ceiling)", min: 20, max: 80, value: state.max, unit: "px", oninput: function (v) { state.max = v; update(); } }).el,
      slider({ label: "viewport width", min: 320, max: 1400, value: state.viewport, unit: "px", oninput: function (v) { state.viewport = v; update(); } }).el);
    body.classList.add("split"); body.appendChild(controls); body.appendChild(h("div", { class: "demo-stage-wrap" }, stage));
    update();
  }

  /* ============================================================
     RESPONSIVE PREVIEW
     ============================================================ */
  function responsivePreview(mount) {
    var body = frame(mount, "Responsive breakpoint preview", "RWD");
    var state = { w: 420 };
    var breakpoints = [[0, "xs — mobile"], [480, "sm — large phone"], [768, "md — tablet"], [1024, "lg — laptop"], [1280, "xl — desktop"]];
    var demoHtml = '<div class="cards"><div class="c">1</div><div class="c">2</div><div class="c">3</div><div class="c">4</div></div>';
    var demoCss = '.cards{display:grid;gap:10px;grid-template-columns:1fr}.c{background:linear-gradient(135deg,#5b8cff,#a978ff);color:#fff;padding:22px;border-radius:10px;font:700 18px system-ui;text-align:center}@media(min-width:480px){.cards{grid-template-columns:1fr 1fr}}@media(min-width:768px){.cards{grid-template-columns:repeat(4,1fr)}}';
    var iframe = h("iframe", { title: "responsive", style: { width: state.w + "px", maxWidth: "100%", height: "230px", border: "1px solid var(--border)", borderRadius: "10px", background: "#fff", transition: "width .12s" } });
    iframe.srcdoc = "<!doctype html><meta charset=utf-8><style>body{margin:12px;font-family:system-ui}" + demoCss + "</style>" + demoHtml;
    var label = h("div", { class: "demo-readout" });
    var stage = h("div", { class: "demo-stage", style: { minHeight: "260px", display: "grid", placeItems: "center", padding: "12px", overflow: "hidden" } }, iframe);
    function active() { var a = breakpoints[0][1]; for (var i = 0; i < breakpoints.length; i++) if (state.w >= breakpoints[i][0]) a = breakpoints[i][1]; return a; }
    function update() { iframe.style.width = state.w + "px"; label.textContent = "viewport: " + state.w + "px\nactive breakpoint: " + active() + "\n(grid: 1 col < 480 · 2 cols ≥ 480 · 4 cols ≥ 768)"; }
    var controls = h("div", { class: "demo-controls" },
      slider({ label: "viewport width", min: 320, max: 1000, value: state.w, unit: "px", oninput: function (v) { state.w = v; update(); } }).el,
      seg({ label: "jump to", value: "", options: [{ v: "375", t: "📱375" }, { v: "768", t: "📲768" }, { v: "1024", t: "💻1024" }], onchange: function (v) { state.w = +v; update(); var inp = controls.querySelector('input[type=range]'); if (inp) inp.value = v; } }).el,
      label);
    body.classList.add("split"); body.appendChild(controls); body.appendChild(h("div", { class: "demo-stage-wrap" }, stage));
    update();
  }

  /* ============================================================
     SELECTOR TESTER
     ============================================================ */
  function selectorTester(mount) {
    var body = frame(mount, "Selector tester", "SEL");
    var defHtml = '<ul id="list">\n  <li class="item">Apple</li>\n  <li class="item active">Banana</li>\n  <li class="item">Cherry</li>\n  <li>Date <a href="#">link</a></li>\n</ul>\n<button class="item">Go</button>';
    var htmlTa = h("textarea", { spellcheck: "false", style: { minHeight: "120px" } }); htmlTa.value = defHtml;
    var selInp = h("input", { type: "text", value: "li.item:not(.active)", placeholder: "CSS selector…" });
    var preview = h("div", { style: { padding: "12px", background: "#fff", color: "#16181d", borderRadius: "10px", minHeight: "120px" } });
    var count = h("div", { class: "demo-readout" });
    function render() {
      preview.innerHTML = htmlTa.value;
      var matched = [];
      try { matched = Array.prototype.slice.call(preview.querySelectorAll(selInp.value)); count.style.color = ""; }
      catch (e) { count.textContent = "⚠ Invalid selector: " + e.message; count.style.color = "var(--bad)"; return; }
      matched.forEach(function (el) { el.style.outline = "3px solid #ff6a9e"; el.style.outlineOffset = "2px"; el.style.background = "rgba(255,106,158,.15)"; });
      count.textContent = "Matched " + matched.length + " element" + (matched.length === 1 ? "" : "s") + " for:  " + selInp.value;
    }
    htmlTa.addEventListener("input", render); selInp.addEventListener("input", render);
    body.classList.add("split");
    body.appendChild(h("div", { class: "demo-controls" },
      h("div", { class: "ctrl" }, h("label", {}, "Selector"), selInp),
      h("div", { class: "ctrl" }, h("label", {}, "HTML"), htmlTa),
      count));
    body.appendChild(h("div", { class: "demo-stage-wrap" }, h("div", { class: "demo-stage", style: { padding: "10px", minHeight: "150px" } }, preview)));
    render();
  }

  /* ============================================================
     REGISTRY
     ============================================================ */
  var registry = {
    "live-editor": liveEditorDemo,
    "box-model": boxModel,
    "flexbox-playground": flexbox,
    "grid-playground": grid,
    "positioning": positioning,
    "specificity-calculator": specificity,
    "units-visualizer": units,
    "color-explorer": colorExplorer,
    "gradient-builder": gradient,
    "shadow-builder": shadow,
    "filter-demo": filterDemo,
    "transition-demo": transition,
    "transform-playground": transform,
    "animation-keyframes": keyframes,
    "easing-visualizer": easing,
    "stacking-demo": stacking,
    "aspect-object": aspectObject,
    "clamp-calc": clampCalc,
    "responsive-preview": responsivePreview,
    "selector-tester": selectorTester
  };

  window.CSSDemos = {
    registry: registry,
    has: function (key) { return Object.prototype.hasOwnProperty.call(registry, key); },
    mount: function (key, el, topic) { el.innerHTML = ""; if (registry[key]) registry[key](el, topic); },
    makeEditor: makeEditor
  };
})();
