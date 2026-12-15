const statusEl = document.querySelector("#status");
const spinnerEl = document.querySelector("#spinner");
const runButton = document.querySelector("#run-again");
const noticeEl = document.querySelector("#notice");
const resultsEl = document.querySelector("#results");

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

function safeUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function sourcesBox(sources = []) {
  const box = el("div", "sources");
  for (const source of sources) {
    const href = safeUrl(source.url);
    if (!href) continue;
    const link = el("a", "", `${source.title || source.url} ↗`);
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    box.append(link);
  }
  return box;
}

function renderFindings(title, intro, findings) {
  const section = el("section", "section");
  section.append(el("div", "label", "PUBLIC EVIDENCE"), el("h2", "", title), el("p", "intro", intro));
  const cards = el("div", "cards");
  for (const finding of findings || []) {
    const card = el("article", "card");
    card.append(el("span", `pill ${finding.status === "pass" ? "good" : finding.status === "issue" ? "issue" : ""}`, finding.status || "checked"));
    card.append(el("h3", "", finding.title || "Finding"), el("p", "", finding.detail || ""));
    if (finding.sources?.length) card.append(sourcesBox(finding.sources));
    else if (finding.url) card.append(sourcesBox([{ title: finding.url, url: finding.url }]));
    cards.append(card);
  }
  section.append(cards);
  return section;
}

function renderAiChecks(checks) {
  const section = el("section", "section");
  section.append(el("div", "label", "GEO · AI DISCOVERY QUESTIONS"), el("h2", "", "What did the AI search sample say?"), el("p", "intro", "Each question was sent as its own fresh request with web search required. Results are snapshots, not rankings or promises."));
  const cards = el("div", "cards");
  for (const check of checks || []) {
    const card = el("article", "card");
    const badge = check.myra_mentioned === null ? "CHECK FAILED" : check.myra_mentioned ? `MYRA · ${check.placement || "mentioned"}` : "MYRA NOT FOUND";
    card.append(el("span", `pill ${check.myra_mentioned ? "good" : check.myra_mentioned === false ? "issue" : ""}`, badge));
    card.append(el("h3", "", check.prompt));
    card.append(el("p", "", check.error || check.answer || "No answer returned."));
    if (check.discovered_details?.length) card.append(el("p", "", `Details returned: ${check.discovered_details.join(" · ")}`));
    if (check.possible_conflicts?.length) card.append(el("p", "", `Claims to verify: ${check.possible_conflicts.join(" · ")}`));
    card.append(sourcesBox(check.sources));
    cards.append(card);
  }
  section.append(cards);
  return section;
}

function renderActions(actions) {
  const section = el("section", "section");
  section.append(el("div", "label", "NEXT STEPS"), el("h2", "", "A practical action plan"), el("p", "intro", "Recommendations are based on public evidence. Confirm menu and halal details with MYRA before publishing claims."));
  const list = el("div", "actions");
  for (const action of actions || []) {
    const card = el("article", "action");
    card.append(el("div", "meta", `${action.priority} priority · ${action.owner} · ${action.effort} effort`));
    card.append(el("h3", "", action.action), el("p", "", action.finding), el("p", "", `Why it helps: ${action.expected_benefit}`), el("p", "", `Completion check: ${action.success_check}`));
    if (action.owner_confirmation_required) card.append(el("span", "pill issue", "OWNER CONFIRMATION NEEDED"));
    card.append(sourcesBox(action.sources));
    list.append(card);
  }
  section.append(list);
  return section;
}

function renderReport(report) {
  resultsEl.replaceChildren();
  const summary = el("section", "section");
  summary.append(el("div", "label", `EVALUATED ${new Date(report.evaluated_at).toLocaleString()}`), el("h2", "", "What the public evidence shows"), el("p", "intro", report.summary));
  resultsEl.append(summary);
  resultsEl.append(renderFindings("Website SEO and crawl review", "Checks are based on pages the audit could fetch from MYRA's public website.", report.website_findings));
  resultsEl.append(renderFindings("Public listings", "The audit searched public pages for business details guests can see. It did not access a private Google Business Profile account.", report.listing_findings));
  resultsEl.append(renderAiChecks(report.ai_discovery_checks));
  resultsEl.append(renderActions(report.action_plan));
  if (report.limitations?.length) {
    const section = el("section", "section");
    section.append(el("div", "label", "LIMITATIONS"), el("h2", "", "What this run could not verify"));
    for (const item of report.limitations) section.append(el("p", "intro", item));
    resultsEl.append(section);
  }
  resultsEl.hidden = false;
}

async function runEvaluation() {
  runButton.disabled = true;
  spinnerEl.hidden = false;
  noticeEl.hidden = true;
  resultsEl.hidden = true;
  statusEl.textContent = "Checking public website and listing sources, then testing guest questions…";
  try {
    const response = await fetch("/api/audit", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || `Audit request failed (${response.status}).`);
    renderReport(payload);
    statusEl.textContent = "Evaluation complete. Review the sources and confirm owner-specific claims.";
  } catch (error) {
    noticeEl.textContent = error.message || "The live evaluation could not be completed.";
    noticeEl.hidden = false;
    statusEl.textContent = "Evaluation stopped.";
  } finally {
    spinnerEl.hidden = true;
    runButton.disabled = false;
  }
}

runButton.addEventListener("click", runEvaluation);
runEvaluation();
