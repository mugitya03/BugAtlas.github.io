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
const tpOf = d => d.TP1 + d.TP2;
const caseLink = n => `cases.html#${n}`;

$("header nav").innerHTML = [["main", "index.html", "Comparison"], ["ablation", "ablation.html", "Ablation"], ["cases", "cases.html", "Bug Reports"]]
  .map(([k, href, l]) => `<a href="${href}" class="${PAGE === k ? "on" : ""}">${l}</a>`).join("");

function table(S, keys, withRounds){
  const cs = S.cases, CO = S.costs;
  const tot = {};
  for (const k of keys){
    const t = {reports: 0, TP: 0, FP: 0, withTP: 0};
    for (const c of cs){ const d = c[k]; t.reports += d.reports; t.TP += tpOf(d); t.FP += d.FP; if (tpOf(d)) t.withTP++; }
    tot[k] = t;
  }
  const cards = keys.map(k => { const t = tot[k], v = prec(t.TP, t.FP), m = METHODS[k];
    return `<div class="mcard" style="--c:${m.c}"><h4>${esc(m.name)}</h4>
      <div class="big">${v == null ? "–" : v.toFixed(1) + "%"}</div><div class="bar"><i style="width:${v || 0}%"></i></div>
      <div class="row"><span>TP / FP</span><b><span class="tp">${t.TP}</span> / <span class="fp">${t.FP}</span></b></div>
      <div class="row"><span>Cases with TP</span><b>${t.withTP} / ${cs.length}</b></div>
      <div class="row"><span>Cost</span><b>${usd(CO[k].total)}</b></div>
      <div class="row"><span>Cost per TP</span><b>${t.TP ? usd(CO[k].total / t.TP) : D}</b></div></div>`; }).join("");
  const sum = keys.map(k => { const t = tot[k], m = METHODS[k];
    return `<tr><td><span class="dot" style="color:${m.c}">●</span> ${esc(m.name)}</td><td class="num">${t.reports}</td><td class="num"><span class="tp">${t.TP}</span></td>
      <td class="num"><span class="fp">${t.FP}</span></td><td class="num">${pcs(t.TP, t.FP)}</td><td class="num">${t.withTP}</td>
      <td class="num">${usd(CO[k].syn)}</td><td class="num">${usd(CO[k].det)}</td><td class="num"><b>${usd(CO[k].total)}</b></td><td class="num">${t.TP ? usd(CO[k].total / t.TP) : D}</td></tr>`; }).join("");
  const cell = (c, k, g = " g") => {
    const d = c[k], x = (c.cost || {})[k];
    const cost = `<td class="num">${x ? usd(x.total) : D}</td>`;
    if (k === "knighter" && !d.checker) return `<td class="${g}" colspan="3"><span class="chip">no valid checker</span></td>${cost}`;
    if (k === "bugscope" && !d.ok) return `<td class="${g}" colspan="3"><span class="chip">no example</span></td>${cost}`;
    if (!d.reports) return `<td class="num${g}">0</td><td class="num">${D}</td><td class="num">${D}</td>${cost}`;
    return `<td class="num${g}">${d.reports}</td><td class="num"><span class="tp">${tpOf(d)}</span> / <span class="fp">${d.FP}</span></td><td class="num">${pcs(tpOf(d), d.FP)}</td>${cost}`;
  };
  const rows = cs.map(c => `<tr class="click${c.excluded ? " zero" : ""}" onclick="location.href='${caseLink(c.n)}'">
    <td class="num">${c.n}</td><td>${esc(c.category)}</td><td class="title">${esc(c.subject)}${c.excluded ? ` <span class="chip">excluded</span>` : ""}</td><td><code>${esc(c.scan_dir)}/</code></td>
    ${keys.map(k => k === "bugatlas" && withRounds ? `<td class="num g">${c.rounds ?? D}</td>` + cell(c, k, "") : cell(c, k)).join("")}</tr>`).join("");
  const foot = keys.map(k => { const t = tot[k];
    return (k === "bugatlas" && withRounds ? `<th class="g"></th>` : "") +
      `<th class="num${k === "bugatlas" && withRounds ? "" : " g"}">${t.reports}</th><th class="num"><span class="tp">${t.TP}</span> / <span class="fp">${t.FP}</span></th><th class="num">${pcs(t.TP, t.FP)}</th><th class="num">${usd(CO[k].total)}</th>`; }).join("");
  return `<div class="mcards">${cards}</div>
  <h3>Summary</h3>
  <div class="tblwrap"><table><thead><tr><th>Method</th><th>Reports</th><th>TP</th><th>FP</th><th>Precision</th><th>Cases with TP</th><th>Synthesis cost</th><th>Detection cost</th><th>Total cost</th><th>Cost per TP</th></tr></thead><tbody>${sum}</tbody></table></div>
  <h3>Per case</h3>
  <div class="tblwrap"><table><thead>
  <tr class="grp"><th rowspan="2">#</th><th rowspan="2">Category</th><th rowspan="2">Existing patch</th><th rowspan="2">Scan scope</th>
    ${keys.map(k => `<th class="m g" style="--c:${METHODS[k].c}" colspan="${k === "bugatlas" && withRounds ? 5 : 4}">${esc(METHODS[k].name)}</th>`).join("")}</tr>
  <tr>${keys.map(k => (k === "bugatlas" && withRounds ? `<th class="g">Refine rounds</th><th>Reports</th>` : `<th class="g">Reports</th>`) + `<th>TP / FP</th><th>Precision</th><th>Cost</th>`).join("")}</tr></thead>
  <tbody>${rows}</tbody>
  <tfoot><tr><th colspan="4">Total</th>${foot}</tr></tfoot></table></div>`;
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
function repHtml(r, k){
  const checks = (r.checks || []).map(c => `<div class="chk"><span class="mk ${c.holds ? "ok" : "no"}">${c.holds ? "✓" : "✗"}</span><div><b>Condition ${esc(c.condition)}</b> ${esc(c.evidence)}</div></div>`).join("");
  const head = r.bug_type ? `<span class="meta">${esc(r.bug_type)}${r.function ? " · " + esc(r.function) : ""}</span>` : "";
  const path = (r.path || []).length ? `<div class="field"><b>Path</b><ol>${r.path.map(p => `<li>${esc(typeof p === "string" ? p : JSON.stringify(p))}</li>`).join("")}</ol></div>` : "";
  return `<details class="rep"><summary><span class="loc">${esc(r.file)}:${esc(r.line ?? "?")}</span>${head}
      <span class="why">${esc((r.comment || "").split("\n")[0].slice(0, 220))}</span></summary>
    <div class="body">
      <div class="field"><b>Report</b><div class="txt">${esc(r.comment)}</div></div>
      ${path}${srcHtml(r.code)}
      ${checks ? `<div class="field"><b>Conditions checked by the detector</b>${checks}</div>` : ""}
    </div></details>`;
}

let CASES = null, CUR = null, state = {tab: "patch", spec: "bugatlas", rep: "bugatlas"};
async function caseView(n){
  const c = CASES.find(x => x.n === n) || CASES[0];
  document.querySelectorAll(".side a").forEach(a => a.classList.toggle("on", +a.dataset.n === c.n));
  if (!CUR || CUR.n !== c.n) CUR = await (await fetch(`data/cases/${String(c.n).padStart(2, "0")}.json`)).json();
  const d = CUR;
  const SPEC = ["bugatlas", "noinit", "norefine", "llm"], REP = ["bugatlas", "knighter", "bugscope", "llm", "noinit", "norefine"];
  let body = "";
  if (state.tab === "patch") body = diffHtml(d.patch);
  else if (state.tab === "spec") body = `<div class="tabs sub">${SPEC.map(k => `<button class="${state.spec === k ? "on" : ""}" onclick="state.spec='${k}';caseView(${c.n})">${esc(METHODS[k].name)}</button>`).join("")}</div>${specHtml(d.specs[state.spec])}`;
  else {
    const rs = d.reports[state.rep] || [];
    body = `<div class="tabs sub">${REP.map(k => `<button class="${state.rep === k ? "on" : ""}" onclick="state.rep='${k}';caseView(${c.n})">${esc(METHODS[k].name)} (${(d.reports[k] || []).length})</button>`).join("")}</div>
      ${rs.length ? rs.map(r => repHtml(r, state.rep)).join("") : `<div class="card empty">No true-positive report.</div>`}`;
  }
  const ntp = REP.reduce((a, k) => a + (d.reports[k] || []).length, 0);
  $("#main").innerHTML = `<h2>${c.n}. ${esc(d.subject)}</h2>
    <div class="meta">${esc(d.category)} · existing patch <a href="https://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git/commit/?id=${d.fix}" target="_blank" rel="noopener">${d.fix.slice(0, 12)}</a> · scan scope <code>${esc(d.scan_dir)}/</code>${d.excluded ? ` · <span class="chip">excluded</span>` : ""}</div>
    <div class="tabs">${[["patch", "Existing patch"], ["spec", "Specifications"], ["rep", `True-positive reports (${ntp})`]].map(([k, l]) =>
      `<button class="${state.tab === k ? "on" : ""}" onclick="state.tab='${k}';caseView(${c.n})">${l}</button>`).join("")}</div>${body}`;
}
function side(){
  $("#side").innerHTML = `<input placeholder="Filter cases" oninput="filt(this.value)">` + CASES.map(c => {
    const t = k => tpOf(c[k]);
    return `<a href="#${c.n}" data-n="${c.n}" data-s="${esc((c.n + " " + c.subject + " " + c.category).toLowerCase())}">${c.n}. ${esc(c.subject)}
      <small>${esc(c.category)} · BugAtlas TP ${t("bugatlas")}</small></a>`; }).join("");
}
function filt(q){ q = q.toLowerCase(); document.querySelectorAll(".side a").forEach(a => a.style.display = a.dataset.s.includes(q) ? "" : "none"); }

(async () => {
  const S = await (await fetch("data/summary.json")).json();
  CASES = S.cases;
  if (PAGE === "main") $("#main").innerHTML = `<h2>BugAtlas vs. baselines on Linux drivers</h2>` + table(S, ["bugatlas", "knighter", "bugscope", "llm"], true);
  else if (PAGE === "ablation") $("#main").innerHTML = `<h2>Ablation</h2>` + table(S, ["bugatlas", "noinit", "norefine"], false);
  else {
    side();
    const go = () => { const n = parseInt(location.hash.slice(1)) || 1; state.tab = state.tab || "patch"; caseView(n); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", go); go();
  }
})();
