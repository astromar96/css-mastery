# 🎨 CSS Mastery — illustrated & interactive

An illustrated, **interactive** companion to the CSS Mastery roadmap — built to take you from beginner to **senior-frontend-interview** ready.

**109 topics** across **13 categories**, each taught from **17 angles**: definition → why it exists → internals → syntax → every property → ASCII diagrams → interview Q&A → live examples → common mistakes → performance → browser support → best practices → related concepts → exercises → a mini challenge → cheat sheet → summary.

Every concept ships with **live, editable demos** — flexbox & grid playgrounds, a box-model visualizer, a specificity calculator, transform/gradient/shadow builders, an easing-curve viewer, a responsive-breakpoint previewer, and an HTML+CSS live editor on every example.

---

## ✨ Features

- **Zero build step.** Plain HTML/CSS/JS. Drop it on GitHub Pages (or just double-click `index.html`).
- **20 interactive playgrounds** + a live HTML/CSS editor seeded from every example and challenge.
- **Context-aware syntax highlighting** (a tiny custom highlighter for CSS/HTML/JS — no dependencies).
- **Full-text search** (press <kbd>/</kbd>), keyboard navigable.
- **Progress tracking** — mark topics complete; saved in `localStorage`; per-category + overall rings.
- **Light / dark theme** (respects your OS preference, remembers your choice).
- **Fully responsive** + print-friendly.
- **No tracking, no network calls, works offline.**

---

## 🚀 Deploy to GitHub Pages

1. Create a new GitHub repo (e.g. `css-mastery`).
2. From this folder:
   ```bash
   git init
   git add .
   git commit -m "CSS Mastery: illustrated interactive guide"
   git branch -M main
   git remote add origin https://github.com/<your-username>/css-mastery.git
   git push -u origin main
   ```
3. On GitHub: **Settings → Pages → Build and deployment**
   - **Source:** *Deploy from a branch*
   - **Branch:** `main` · **Folder:** `/ (root)` → **Save**
4. Wait ~1 minute. Your site is live at:
   `https://<your-username>.github.io/css-mastery/`

> The included empty **`.nojekyll`** file tells Pages to serve the files as-is (no Jekyll processing). All asset paths are **relative**, so it works under the `/css-mastery/` sub-path automatically — no config needed.

### User/Org site
To host at `https://<your-username>.github.io/` (root), name the repo `<your-username>.github.io` and push the same files.

---

## 🖥️ Preview locally

It works **straight from the file system** — just open `index.html` in a browser (content is loaded as a plain script, so there are no `fetch`/CORS issues).

Prefer a local server? Any of these work:
```bash
python3 -m http.server 8080      # → http://localhost:8080
# or
npx serve .
```

---

## 🔧 Regenerate / edit content

All lesson content lives as one JSON file per topic in **`content/data/<id>.json`**, then is bundled into **`assets/js/content-data.js`** by the build script.

```bash
node build.js   # re-assembles content/data/*.json → assets/js/content-data.js
```

- **Edit a lesson:** change `content/data/<id>.json`, then run `node build.js`.
- **Topic order, titles, levels, icons, and which demo a topic shows** are controlled by **`content/manifest.json`** (the single source of truth). `build.js` treats the manifest as authoritative and merges in each topic's authored `sections`.
- The build prints a report of missing / invalid / thin files.

### Content schema (per topic)
```jsonc
{
  "id": "flex-container",
  "summary": "one-liner for cards & search",
  "tags": ["flexbox", "layout"],
  "sections": {
    "definition": "markdown", "whyItExists": "markdown", "howItWorks": "markdown",
    "syntax":   [{ "caption": "", "lang": "css", "code": "" }],
    "properties":[{ "name": "", "values": "", "description": "" }],
    "visual":   [{ "caption": "", "ascii": "" }],
    "interviewQuestions":[{ "q": "", "a": "markdown", "level": "junior|mid|senior" }],
    "examples": [{ "title": "", "html": "fragment", "css": "", "explanation": "markdown" }],
    "mistakes": [{ "mistake": "", "fix": "" }],
    "performance": "markdown", "browserCompat": "markdown",
    "bestPractices": ["..."], "relatedConcepts": ["topic-id", "..."],
    "exercises": ["..."],
    "miniChallenge": { "prompt": "", "starterHtml": "", "starterCss": "", "solution": "", "hint": "" },
    "cheatSheet": [{ "item": "", "note": "" }],
    "summary": "markdown"
  }
}
```

---

## 🗂️ Project structure

```
css-mastery/
├── index.html                 # app shell
├── .nojekyll                  # serve as-is on GitHub Pages
├── build.js                   # content/data/*.json → assets/js/content-data.js
├── content/
│   ├── manifest.json          # categories + topic order/level/icon/demo (source of truth)
│   └── data/<id>.json         # 109 authored lessons
└── assets/
    ├── css/main.css           # site styles (tokens, light/dark, responsive, print)
    ├── css/highlight.css      # syntax-highlight theme
    └── js/
        ├── content-data.js    # generated bundle (do not edit by hand)
        ├── demos.js           # 20 interactive demos + live editor
        └── app.js             # router · markdown · highlighter · search · progress
```

---

## ➕ Add a new topic

1. Add an entry to `content/manifest.json` `topics` (`id`, `category`, `title`, `icon`, `level`, `demos`).
2. Create `content/data/<id>.json` following the schema above.
3. `node build.js` and refresh.

Available demo keys: `live-editor`, `box-model`, `flexbox-playground`, `grid-playground`,
`positioning`, `specificity-calculator`, `units-visualizer`, `color-explorer`, `gradient-builder`,
`shadow-builder`, `filter-demo`, `transition-demo`, `transform-playground`, `animation-keyframes`,
`easing-visualizer`, `stacking-demo`, `aspect-object`, `clamp-calc`, `responsive-preview`, `selector-tester`.

---

Built as a learning resource. Content is generated and fact-checked but **always verify edge cases against [MDN](https://developer.mozilla.org/) and [caniuse](https://caniuse.com/)** for production decisions.
