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
  section.append(el("div", "label", "WHAT WE CHECKED"), el("h2", "", title), el("p", "intro", intro));
  const cards = el("div", "cards");
  const statusLabels = { pass: "Looks good", issue: "Needs attention", check: "Please review", "manual check": "Please check", "not checked": "Not checked" };
  const friendlyTitles = {
    "Homepage title": "Page name shown in Google",
    "Search description": "Short summary shown in Google",
    "Main heading": "Main heading on the page",
    "Mobile viewport": "How the page fits a phone screen",
    "Canonical URL": "Preferred web address for this page",
    "Public crawl directives": "Can Google read this page?",
    "Restaurant structured data": "Extra business details for Google",
    "Menu and halal wording": "Menu and halal information on the website",
    "Robots and sitemap": "Can search engines find the website pages?",
    "Pages reviewed": "Pages checked",
    "Public Google Search and Maps": "What guests can see on Google",
    "Official website": "MYRA's website",
  };
  for (const finding of findings || []) {
    const card = el("article", "card");
    const status = statusLabels[finding.status] || "Check this";
    card.append(el("span", `pill ${finding.status === "pass" ? "good" : finding.status === "issue" ? "issue" : ""}`, status));
    card.append(el("h3", "", friendlyTitles[finding.title] || finding.title || "Finding"), el("p", "", finding.detail || ""));
    if (finding.sources?.length) card.append(sourcesBox(finding.sources));
    else if (finding.url) card.append(sourcesBox([{ title: finding.url, url: finding.url }]));
    cards.append(card);
  }
  section.append(cards);
  return section;
}

function renderAiChecks(checks, evaluatedAt) {
  const section = el("section", "section");
  section.append(el("div", "label", "ASK CHATGPT"), el("h2", "", "Ask these questions in ChatGPT"), el("p", "intro", "Use one question at a time. These questions are new since the last review. You may see them again later. This page will not ask ChatGPT for you."));
  const cards = el("div", "cards");
  for (const check of checks || []) {
    const card = el("article", "card");
    card.append(el("span", "pill", "QUESTION TO ASK"));
    card.append(el("h3", "", check.prompt));
    const controls = el("div", "prompt-controls");
    const copy = el("button", "secondary-button", "COPY QUESTION");
    copy.type = "button";
    const copyStatus = el("span", "copy-status", "");
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(check.prompt);
        copyStatus.textContent = "Copied. Open ChatGPT, start a new chat, and paste the question.";
      } catch {
        copyStatus.textContent = "Copy did not work. Select the question above and copy it.";
      }
    });
    controls.append(copy);
    const askLink = el("a", "secondary-link", "OPEN CHATGPT ↗");
    askLink.href = check.chatgpt_url || "https://chatgpt.com/";
    askLink.target = "_blank";
    askLink.rel = "noopener noreferrer";
    controls.append(askLink, copyStatus);
    card.append(controls);
    const noteLabel = el("label", "notes-label", "What did ChatGPT say? Did it mention MYRA?");
    const notes = el("textarea", "notes-input");
    notes.rows = 3;
    notes.placeholder = "Write a few words about the answer. Add any links you want to check.";
    notes.setAttribute("aria-label", `Result notes for ${check.prompt}`);
    const storageKey = `myra-audit:${evaluatedAt}:${check.key}`;
    notes.value = sessionStorage.getItem(storageKey) || "";
    notes.addEventListener("input", () => sessionStorage.setItem(storageKey, notes.value));
    noteLabel.htmlFor = notes.id = `notes-${check.key}`;
    card.append(noteLabel, notes);
    const searchLink = el("a", "source-search-link", "See what Google says about this question ↗");
    searchLink.href = check.google_url || `https://www.google.com/search?q=${encodeURIComponent(check.prompt)}`;
    searchLink.target = "_blank";
    searchLink.rel = "noopener noreferrer";
    card.append(searchLink);
    cards.append(card);
  }
  section.append(cards);
  return section;
}

function renderActions(actions) {
  const section = el("section", "section");
  section.append(el("div", "label", "YOUR NEXT STEPS"), el("h2", "", "Suggested next steps"), el("p", "intro", "Start with the first step. Ask Mr. Paul to check all menu and halal information before anyone changes it online."));
  const list = el("div", "actions");
  for (const action of actions || []) {
    const card = el("article", "action");
    const priority = action.priority === "high" ? "Do this first" : action.priority === "low" ? "Do this later" : "Do this next";
    const owners = { "MYRA owner": "Mr. Paul or MYRA's owner", "Website helper": "Website helper", "Listing manager": "Person who updates Google listings" };
    const effort = action.effort === "small" ? "A short task" : action.effort === "large" ? "Needs more time" : "Needs some time";
    card.append(el("div", "meta", `${priority} · Who can help: ${owners[action.owner] || action.owner} · ${effort}`));
    card.append(el("h3", "", action.action), el("p", "", `What we noticed: ${action.finding}`), el("p", "", `Why do this: ${action.expected_benefit}`), el("p", "", `How to check: ${action.success_check}`));
    if (action.owner_confirmation_required) card.append(el("span", "owner-tag", "Mr. Paul should approve this first"));
    card.append(sourcesBox(action.sources));
    list.append(card);
  }
  section.append(list);
  return section;
}

function renderReport(report) {
  resultsEl.replaceChildren();
  const summary = el("section", "section");
  summary.append(el("div", "label", `REVIEW DATE · ${new Date(report.evaluated_at).toLocaleString()}`), el("h2", "", "What we found"), el("p", "intro", report.summary));
  resultsEl.append(summary);
  resultsEl.append(renderFindings("MYRA's website", "We looked at pages anyone can visit. We explain what we found below.", report.website_findings));
  resultsEl.append(renderFindings("Google Search and Maps", "Open these Google links. Check that the hours, address, website, menu, and food details are correct.", report.listing_findings));
  resultsEl.append(renderAiChecks(report.ai_discovery_checks, report.evaluated_at));
  resultsEl.append(renderActions(report.action_plan));
  if (report.limitations?.length) {
    const section = el("section", "section");
    section.append(el("div", "label", "IMPORTANT"), el("h2", "", "What this page did not check"));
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
  statusEl.textContent = "Checking MYRA's website…";
  try {
    const response = await fetch("/api/audit", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "The review could not be completed. Please try again.");
    renderReport(payload);
    statusEl.textContent = "The review is ready. Next, check Google and ask ChatGPT the questions.";
  } catch (error) {
    noticeEl.textContent = error instanceof TypeError
      ? "We could not connect to the local MYRA app. Check that it is running, then refresh this page."
      : (error.message || "We could not finish the review. Please try again.");
    noticeEl.hidden = false;
    statusEl.textContent = "The review stopped.";
  } finally {
    spinnerEl.hidden = true;
    runButton.disabled = false;
  }
}

runButton.addEventListener("click", runEvaluation);
runEvaluation();
