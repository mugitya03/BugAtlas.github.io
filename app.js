const METHODS = {
  bugatlas: {name: "BugAtlas", c: "#2563eb"},
  knighter: {name: "KNighter", c: "#7c3aed"},
  bugscope: {name: "BugScope", c: "#059669"},
  llm: {name: "LLM-based", c: "#d97706"},
  noinit: {name: "BugAtlas w/o Contrastive Init", c: "#0891b2"},
  norefine: {name: "BugAtlas w/o Refine", c: "#db2777"},
};
const PAGE = document.body.dataset.page;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const D = `<span class="dash">–</span>`;
const usd = v => v == null ? D : "$" + Number(v).toFixed(v >= 100 ? 0 : 2);
const prec = (tp, fp) => tp + fp ? 100 * tp / (tp + fp) : null;
const pcs = (tp, fp) => { const v = prec(tp, fp); return v == null ? D : `<span class="pc" style="--w:${v.toFixed(0)}%">${v.toFixed(1)}%</span>`; };
const tpOf = d => d.TP;
const caseLink = n => `cases.html#${n}`;

$("header h1").innerHTML = `<a href="index.html">BugAtlas</a>`;
$("header nav").innerHTML = [["home", "index.html", "Home"], ["main", "comparison.html", "Comparison"], ["ablation", "ablation.html", "Ablation"], ["cases", "cases.html", "Bug Reports"]]
  .map(([k, href, l]) => `<a href="${href}" class="${PAGE === k ? "on" : ""}">${l}</a>`).join("");

function table(S, keys, withRounds){
  const cs = S.cases, CO = S.costs;
  const tot = {};
  for (const k of keys){
    const t = {TP: 0, FP: 0, withTP: 0};
    for (const c of cs){ const d = c[k]; t.TP += tpOf(d); t.FP += d.FP; if (tpOf(d)) t.withTP++; }
    tot[k] = t;
  }
  const cards = keys.map(k => { const t = tot[k], v = prec(t.TP, t.FP), m = METHODS[k];
    return `<div class="mcard" style="--c:${m.c}"><h4>${esc(m.name)}</h4>
      <div class="big">${v == null ? "–" : v.toFixed(1) + "%"}</div><div class="bar"><i style="width:${v || 0}%"></i></div>
      <div class="row"><span>TP / FP</span><b><span class="tp">${t.TP}</span> / <span class="fp">${t.FP}</span></b></div>
      <div class="row"><span>Cost</span><b>${usd(CO[k].total)}</b></div>
      <div class="row"><span>Cost per TP</span><b>${t.TP ? usd(CO[k].total / t.TP) : D}</b></div></div>`; }).join("");
  const sum = keys.map(k => { const t = tot[k], m = METHODS[k];
    return `<tr><td><span class="dot" style="color:${m.c}">●</span> ${esc(m.name)}</td><td class="num"><span class="tp">${t.TP}</span></td>
      <td class="num"><span class="fp">${t.FP}</span></td><td class="num">${pcs(t.TP, t.FP)}</td>
      <td class="num">${usd(CO[k].syn)}</td><td class="num">${usd(CO[k].det)}</td><td class="num"><b>${usd(CO[k].total)}</b></td><td class="num">${t.TP ? usd(CO[k].total / t.TP) : D}</td></tr>`; }).join("");
  const cell = (c, k, g = " g") => {
    const d = c[k], x = (c.cost || {})[k];
    const cost = `<td class="num">${x ? usd(x.syn) : D}</td><td class="num">${x ? usd(x.det) : D}</td>`;
    if (k === "knighter" && !d.checker) return `<td class="${g}" colspan="2"><span class="chip">no valid checker</span></td>${cost}`;
    if (k === "bugscope" && !d.ok) return `<td class="${g}" colspan="2"><span class="chip">no example</span></td>${cost}`;
    if (!tpOf(d) && !d.FP) return `<td class="num${g}">0 / 0</td><td class="num">${D}</td>${cost}`;
    return `<td class="num${g}"><span class="tp">${tpOf(d)}</span> / <span class="fp">${d.FP}</span></td><td class="num">${pcs(tpOf(d), d.FP)}</td>${cost}`;
  };
  const rows = cs.map(c => `<tr class="click" onclick="location.href='${caseLink(c.n)}'" title="${esc(c.subject)}">
    <td class="num">${c.n}</td><td>${esc(c.category)}</td><td><code>${esc(c.scan_dir)}/</code></td>
    ${keys.map(k => k === "bugatlas" && withRounds ? `<td class="num g">${c.rounds ?? D}</td>` + cell(c, k, "") : cell(c, k)).join("")}</tr>`).join("");
  const foot = keys.map(k => { const t = tot[k];
    return (k === "bugatlas" && withRounds ? `<th class="g"></th>` : "") +
      `<th class="num${k === "bugatlas" && withRounds ? "" : " g"}"><span class="tp">${t.TP}</span> / <span class="fp">${t.FP}</span></th><th class="num">${pcs(t.TP, t.FP)}</th><th class="num">${usd(CO[k].syn)}</th><th class="num">${usd(CO[k].det)}</th>`; }).join("");
  return `<div class="mcards">${cards}</div>
  <h3>Summary</h3>
  <div class="tblwrap"><table><thead><tr><th>Method</th><th>TP</th><th>FP</th><th>Precision</th><th>Synthesis cost</th><th>Detection cost</th><th>Total cost</th><th>Cost per TP</th></tr></thead><tbody>${sum}</tbody></table></div>
  <h3>Per case</h3>
  <div class="tblwrap"><table><thead>
  <tr class="grp"><th rowspan="2">#</th><th rowspan="2">Category</th><th rowspan="2">Scan scope</th>
    ${keys.map(k => `<th class="m g" style="--c:${METHODS[k].c}" colspan="${k === "bugatlas" && withRounds ? 5 : 4}">${esc(METHODS[k].name)}</th>`).join("")}</tr>
  <tr>${keys.map(k => (k === "bugatlas" && withRounds ? `<th class="g">Refine rounds</th><th>TP / FP</th>` : `<th class="g">TP / FP</th>`) + `<th>Precision</th><th>Synthesis cost</th><th>Detection cost</th>`).join("")}</tr></thead>
  <tbody>${rows}</tbody>
  <tfoot><tr><th colspan="3">Total</th>${foot}</tr></tfoot></table></div>`;
}

function overlapHtml(S, keys, totalKey){
  const O = S.overlap, A = Object.fromEntries(O.rows.map(r => [r.method, r])), nba = O.rows[0].bugatlas_tp;
  const pc = (a, b) => `${a} <span class="dash">(${(100 * a / b).toFixed(1)}%)</span>`;
  const name = k => k === totalKey ? (k === "baselines" ? "All baselines" : "Both variants") : METHODS[k].name;
  const rows = [...keys, totalKey].map(k => { const r = A[k], m = METHODS[k];
    return `<tr${k === totalKey ? ` class="tot"` : ""}><td>${m ? `<span class="dot" style="color:${m.c}">●</span> ` : ""}${esc(name(k))}</td><td class="num">${r.tp}</td>
      <td class="num">${pc(r.found_by_bugatlas, r.tp)}</td><td class="num">${pc(r.bugatlas_found_by_it, nba)}</td></tr>`; }).join("");
  const fn = (f, l) => `<code>${esc(f.replace(/^drivers\//, ""))}:${l}</code>`;
  const pairs = O.pairs.filter(p => keys.includes(p.method)).map(p => `<tr class="click" onclick="location.href='${caseLink(p.case)}'">
    <td class="num">${p.case}</td><td><span class="dot" style="color:${METHODS[p.method].c}">●</span> ${esc(METHODS[p.method].name)}</td>
    <td>${fn(p.file, p.line)}</td><td>${p.bugatlas.map(b => fn(b.file, b.line)).join("<br>")}</td></tr>`).join("");
  return `<h3>Overlap of true positives with BugAtlas</h3>
  <div class="tblwrap"><table><thead><tr><th>Method</th><th>TP</th><th>Also found by BugAtlas</th><th>BugAtlas TP (of ${nba}) also found</th></tr></thead><tbody>${rows}</tbody></table></div>
  <h3>Overlapping true positives</h3>
  <div class="tblwrap"><table><thead><tr><th>#</th><th>Method</th><th>Report</th><th>Same bug in BugAtlas</th></tr></thead><tbody>${pairs}</tbody></table></div>`;
}

/* ---------- case pages ---------- */
function diffHtml(t){
  const i = t.indexOf("\ndiff --git");
  const msg = i < 0 ? t : t.slice(0, i), diff = i < 0 ? "" : t.slice(i + 1);
  const lines = diff.split("\n").map(l => {
    const k = l.startsWith("@@") ? "h" : (l.startsWith("+") && !l.startsWith("+++")) ? "a" : (l.startsWith("-") && !l.startsWith("---")) ? "d" : "";
    return `<span class="${k}">${esc(l) || " "}</span>`;
  }).join("");
  return `<pre>${esc(msg.trim())}</pre><pre class="diff">${lines}</pre>`;
}
function list(v, re){
  if (!Array.isArray(v) || !v.length) return `<span class="meta">(none)</span>`;
  if (re) return v.map(x => `<code class="re">${esc(x)}</code>`).join("");
  return `<ol>${v.map(x => `<li>${esc(typeof x === "string" ? x : JSON.stringify(x))}</li>`).join("")}</ol>`;
}
function specHtml(s){
  if (!s) return `<div class="card empty">No specification.</div>`;
  const ev = (s.evidence || []).map(e => `<li><code>${esc(e.path)}</code><pre>${esc(e.quote)}</pre></li>`).join("");
  return `<div class="card">
    <div class="field"><b>Name</b><code>${esc(s.name)}</code></div>
    <div class="field"><b>Description</b>${esc(s.description)}</div>
    <div class="field"><b>Root cause</b>${esc(s.root_cause)}</div>
    <div class="field"><b>Scope</b>${esc(s.scope)}</div>
    <div class="field"><b>Syntactic specification</b>${list(s.syntactic_specification, true)}</div>
    <div class="field"><b>Wide syntactic specification</b>${list(s.wide_syntactic_specification, true)}</div>
    <div class="field"><b>Semantic specification</b>${list(s.semantic_specification)}</div>
    ${ev ? `<details><summary class="meta">Evidence (${(s.evidence || []).length} source quotes)</summary><ol>${ev}</ol></details>` : ""}</div>`;
}
function srcHtml(c){
  if (!c) return "";
  return `<div class="field"><b>Code</b><pre class="src">${c.text.map((l, k) => { const n = c.start + k;
    return `<span class="${n == c.line ? "hl" : ""}"><i>${n}</i>${esc(l) || " "}</span>`; }).join("")}</pre></div>`;
}
const CAT_C = {"Resource Management": "#2563eb", "Memory Safety": "#dc2626", "Error Handling": "#d97706",
  "Concurrency": "#7c3aed", "Configuration": "#0891b2", "Wrong Logic": "#059669"};
const splitSubj = s => { const i = s.lastIndexOf(": "); return i < 0 ? ["", s] : [s.slice(0, i), s.slice(i + 2)]; };
const catChip = c => `<span class="cat" style="--c:${CAT_C[c] || "#6b7280"}">${esc(c)}</span>`;
function repHtml(r, k, i){
  const checks = (r.checks || []).map(c => `<div class="chk"><span class="mk ${c.holds ? "ok" : "no"}">${c.holds ? "✓" : "✗"}</span><div><b>Condition ${esc(c.condition)}</b> ${esc(c.evidence)}</div></div>`).join("");
  const path = (r.path || []).length ? `<div class="field"><b>Path</b><ol>${r.path.map(p => `<li>${esc(typeof p === "string" ? p : JSON.stringify(p))}</li>`).join("")}</ol></div>` : "";
  const first = (r.comment || "").replace(/^Call tree: \n\S+\n/, "").split("\n").find(x => x.trim()) || "";
  return `<details class="rep" style="--c:${METHODS[k].c}"><summary>
      <span class="idx">${i + 1}</span>
      <div class="sum"><div><span class="loc">${esc(r.file)}:${esc(r.line ?? "?")}</span>${r.function ? `<span class="fn">${esc(r.function)}()</span>` : ""}${r.bug_type ? `<span class="chip">${esc(r.bug_type)}</span>` : ""}</div>
      <div class="why">${esc(first)}</div></div></summary>
    <div class="body">
      <div class="field"><b>Report</b><div class="txt">${esc(r.comment)}</div></div>
      ${path}${srcHtml(r.code)}
      ${checks ? `<div class="field"><b>Conditions checked by the detector</b>${checks}</div>` : ""}
    </div></details>`;
}

let CASES = null, CUR = null, state = {tab: "patch", spec: "bugatlas", rep: "bugatlas"};
const SPEC = ["bugatlas", "noinit", "norefine", "llm"], REP = ["bugatlas", "knighter", "bugscope", "llm", "noinit", "norefine"];
async function caseView(n){
  const i = Math.max(0, CASES.findIndex(x => x.n === n)), c = CASES[i];
  document.querySelectorAll(".side a").forEach(a => a.classList.toggle("on", +a.dataset.n === c.n));
  if (!CUR || CUR.n !== c.n) CUR = await (await fetch(`data/cases/${String(c.n).padStart(2, "0")}.json`)).json();
  const d = CUR;
  const seg = (list, cur, key, label) => `<div class="seg">${list.map(k => `<button class="${cur === k ? "on" : ""}" style="--c:${METHODS[k].c}" onclick="state.${key}='${k}';caseView(${c.n})"><i></i>${esc(METHODS[k].name)}${label ? label(k) : ""}</button>`).join("")}</div>`;
  let body = "";
  if (state.tab === "patch") body = diffHtml(d.patch);
  else if (state.tab === "spec") body = seg(SPEC, state.spec, "spec") + specHtml(d.specs[state.spec]);
  else {
    const rs = d.reports[state.rep] || [];
    body = seg(REP, state.rep, "rep", k => { const m = (d.reports[k] || []).length; return `<span class="cnt${m ? "" : " zero"}">${m}</span>`; }) +
      (rs.length ? rs.map((r, j) => repHtml(r, state.rep, j)).join("") : `<div class="card empty">No true-positive report from ${esc(METHODS[state.rep].name)} for this case.</div>`);
  }
  const ntp = REP.reduce((a, k) => a + (d.reports[k] || []).length, 0);
  const [pre, ttl] = splitSubj(d.subject), prev = CASES[i - 1], next = CASES[i + 1];
  $("#main").innerHTML = `<div class="hero">
      <div class="pn">${prev ? `<a href="#${prev.n}" title="${esc(prev.subject)}">← ${prev.n}</a>` : "<span></span>"}${next ? `<a href="#${next.n}" title="${esc(next.subject)}">${next.n} →</a>` : ""}</div>
      <div class="kicker">Case ${c.n}${pre ? ` · <code>${esc(pre)}</code>` : ""}</div>
      <h2>${esc(ttl)}</h2>
      <div class="chips">${catChip(d.category)}
        <span class="chip">patch <a href="https://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git/commit/?id=${d.fix}" target="_blank" rel="noopener">${d.fix.slice(0, 12)}</a></span>
        <span class="chip">scope <code>${esc(d.scan_dir)}/</code></span></div></div>
    <div class="tabs">${[["patch", "Existing patch", ""], ["spec", "Specifications", ""], ["rep", "True-positive reports", ntp]].map(([k, l, m]) =>
      `<button class="${state.tab === k ? "on" : ""}" onclick="state.tab='${k}';caseView(${c.n})">${l}${m !== "" ? ` <span class="cnt${m ? "" : " zero"}">${m}</span>` : ""}</button>`).join("")}</div>${body}`;
}
function side(){
  const groups = Object.keys(CAT_C).map(cat => [cat, CASES.filter(c => c.category === cat)]);
  $("#side").innerHTML = `<input placeholder="Search cases…" oninput="filt(this.value)">` + groups.map(([cat, cs]) =>
    `<div class="grp" style="--c:${CAT_C[cat]}"><div class="gh"><i></i>${esc(cat)}<span>${cs.length}</span></div>` + cs.map(c => {
      const [pre, ttl] = splitSubj(c.subject), tp = REP.reduce((a, k) => a + tpOf(c[k]), 0);
      return `<a href="#${c.n}" data-n="${c.n}" data-s="${esc((c.n + " " + c.subject + " " + c.category).toLowerCase())}">
        <span class="no">${c.n}</span><span class="tx"><span class="t">${esc(ttl)}</span><span class="p">${esc(pre)}</span></span>
        <span class="cnt${tp ? "" : " zero"}" title="true positives, all methods">${tp}</span></a>`; }).join("") + `</div>`).join("");
}
function filt(q){ q = q.toLowerCase();
  document.querySelectorAll(".side a").forEach(a => a.style.display = a.dataset.s.includes(q) ? "" : "none");
  document.querySelectorAll(".side .grp").forEach(g => g.style.display = [...g.querySelectorAll("a")].some(a => a.style.display !== "none") ? "" : "none"); }

async function home(S){
  const K = ["bugatlas", "knighter", "bugscope", "llm"], t = {};
  for (const k of K){ t[k] = {TP: 0, FP: 0}; for (const c of S.cases){ t[k].TP += tpOf(c[k]); t[k].FP += c[k].FP; } }
  const b = t.bugatlas, p = prec(b.TP, b.FP);
  const best = Math.max(...K.slice(1).map(k => t[k].TP));
  $("#stats").innerHTML = [[b.TP, "true bugs found"], [p.toFixed(1) + "%", "precision"], [(b.TP / best).toFixed(1) + "×", "more true bugs than the best baseline"],
    [usd(S.costs.bugatlas.total / b.TP), "cost per true bug"]].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join("");
  const maxTP = Math.max(...K.map(k => t[k].TP));
  $("#chart").innerHTML = `<div class="hc-head"><span></span><span>True positives</span><span>Precision</span></div>` + K.map(k => { const m = METHODS[k], v = prec(t[k].TP, t[k].FP);
    return `<div class="hc-row" style="--c:${m.c}"><span class="hc-name">${esc(m.name)}</span>
      <span class="hc-bar"><i style="width:${100 * t[k].TP / maxTP}%"></i><b>${t[k].TP}</b></span>
      <span class="hc-bar"><i style="width:${v}%"></i><b>${v.toFixed(1)}%</b></span></div>`; }).join("");
}

(async () => {
  const S = await (await fetch("data/summary.json")).json();
  CASES = S.cases;
  if (PAGE === "home") return home(S);
  if (PAGE === "main") $("#main").innerHTML = `<h2>BugAtlas vs. baselines on Linux drivers</h2>` + table(S, ["bugatlas", "knighter", "bugscope", "llm"], true) +
    overlapHtml(S, ["knighter", "bugscope", "llm"], "baselines");
  else if (PAGE === "ablation") $("#main").innerHTML = `<h2>Ablation</h2>` + table(S, ["bugatlas", "noinit", "norefine"], false) +
    overlapHtml(S, ["noinit", "norefine"], "ablations");
  else {
    side();
    const go = () => { const n = parseInt(location.hash.slice(1)) || 1; state.tab = state.tab || "patch"; caseView(n); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", go); go();
  }
})();
