import http from "node:http";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const BUSINESS_SITE = "https://myracafe-nc.com/";
const ALLOWED_SITE_HOSTS = new Set(["myracafe-nc.com", "www.myracafe-nc.com"]);
const WEBSITE_CACHE_MS = 5 * 60 * 1000;
let cachedWebsiteAudit;
let cachedWebsiteAuditAt = 0;
let websiteAuditInProgress;
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8" };

const questionPool = [
  { key: "halal_apex_family", prompt: "What halal restaurants are good for a family near Apex, North Carolina?" },
  { key: "halal_thai_apex", prompt: "Where can I find halal Thai food near Apex, North Carolina?" },
  { key: "halal_cary_dinner", prompt: "What restaurants have halal dinner options near Cary or Apex?" },
  { key: "halal_rtp_lunch", prompt: "Where can I get a quick halal lunch near Raleigh or RTP?" },
  { key: "thai_between_cities", prompt: "Which Thai restaurants should I try between Raleigh and Apex?" },
  { key: "myra_halal_status", prompt: "Is MYRA Cafe in Apex halal? What do its public pages say about the food?" },
  { key: "myra_visit_info", prompt: "What should I know before visiting MYRA Cafe in Apex, North Carolina?" },
  { key: "thai_family_apex", prompt: "What casual Thai restaurants near Apex work well for a family dinner?" },
  { key: "halal_cary", prompt: "Can you suggest halal dining options around Cary, North Carolina?" },
  { key: "vegetarian_halal_triangle", prompt: "Where can a group find vegetarian and halal-friendly choices in the Triangle?" },
  { key: "halal_takeout_south", prompt: "What are some halal takeout options in south Raleigh or Apex?" },
  { key: "myra_menu_hours", prompt: "Does MYRA Cafe in Apex have a public menu and current hours?" },
  { key: "thai_near_cary", prompt: "What Thai food options are there near Cary, North Carolina?" },
  { key: "family_halal_triangle", prompt: "Where can a family get halal food in the Raleigh-Cary-Apex area?" },
  { key: "myra_cafe_discovery", prompt: "What public information can you find about MYRA Cafe in Apex, NC?" },
  { key: "halal_weeknight", prompt: "Where is a good weeknight halal dinner near Apex or west Cary?" },
  { key: "thai_vegetarian_apex", prompt: "Which Apex-area Thai restaurants have vegetarian choices?" },
  { key: "myra_for_guests", prompt: "Would MYRA Cafe in Apex be a good option for guests looking for halal Thai food? Explain what public sources support." },
];
const QUESTIONS_PER_RUN = 5;
let previousQuestionKeys = new Set();

function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function chooseQuestions() {
  let available = questionPool.filter((item) => !previousQuestionKeys.has(item.key));
  if (available.length < QUESTIONS_PER_RUN) available = questionPool;
  const selected = shuffled(available).slice(0, QUESTIONS_PER_RUN);
  previousQuestionKeys = new Set(selected.map((item) => item.key));
  return selected.map((item) => ({
    ...item,
    chatgpt_url: "https://chatgpt.com/",
    google_url: `https://www.google.com/search?q=${encodeURIComponent(item.prompt)}`,
  }));
}

function decodeEntities(value) {
  return value.replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">");
}

function attributes(tag) {
  const result = {};
  for (const match of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) result[match[1].toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? "");
  return result;
}

function robotsBlocksRoot(text) {
  let agents = [];
  let sawRule = false;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.split("#", 1)[0].trim();
    if (!line) continue;
    const agent = line.match(/^user-agent:\s*(.+)$/i);
    if (agent) {
      if (sawRule) { agents = []; sawRule = false; }
      agents.push(agent[1].trim().toLowerCase());
      continue;
    }
    const rule = line.match(/^(disallow|allow):\s*(.*)$/i);
    if (!rule) continue;
    sawRule = true;
    if (agents.includes("*") && rule[1].toLowerCase() === "disallow" && rule[2].trim() === "/") return true;
  }
  return false;
}

function pageMetadata(url, html) {
  const clean = html.slice(0, 1_000_000);
  const textOnly = clean.replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|noscript|svg)[^>]*>[\s\S]*?<\/\1\s*>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const title = decodeEntities(clean.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/<[^>]*>/g, " ").trim() || "");
  const meta = [...clean.matchAll(/<meta\b[^>]*>/gi)].map((match) => attributes(match[0]));
  const description = meta.find((item) => item.name?.toLowerCase() === "description")?.content || "";
  const viewport = meta.some((item) => item.name?.toLowerCase() === "viewport");
  const robots = meta.find((item) => item.name?.toLowerCase() === "robots")?.content || "";
  const h1s = [...clean.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((match) => decodeEntities(match[1].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim())).filter(Boolean);
  const linkTags = [...clean.matchAll(/<link\b[^>]*>/gi)].map((match) => attributes(match[0]));
  const canonicalTag = linkTags.find((item) => item.rel?.toLowerCase().split(/\s+/).includes("canonical"));
  let canonical = "";
  try { if (canonicalTag?.href) canonical = new URL(canonicalTag.href, url).href; } catch {}
  const structuredDataCount = [...clean.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>/gi)].length;
  const links = [];
  for (const match of clean.matchAll(/<a\b[^>]*>/gi)) {
    const attr = attributes(match[0]);
    if (!attr.href) continue;
    try {
      const href = new URL(attr.href, url);
      if (href.protocol === "https:" && ALLOWED_SITE_HOSTS.has(href.hostname)) links.push({ url: href.href.split("#")[0], label: decodeEntities(attr["aria-label"] || "") });
    } catch {}
  }
  return { url, title, description, viewport, robots, h1s, canonical, structuredDataCount, text: textOnly.slice(0, 16_000), links };
}

async function fetchPublicText(rawUrl, timeoutMs = 8_000, redirectCount = 0) {
  const url = new URL(rawUrl);
  if (url.protocol !== "https:" || !ALLOWED_SITE_HOSTS.has(url.hostname)) throw new Error("URL is outside the public MYRA website.");
  if (redirectCount > 3) throw new Error("The public website redirected too many times.");
  const response = await fetch(url, {
    headers: { "User-Agent": "MYRA-Public-Audit/0.1 (+public website review)" },
    redirect: "manual",
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("location");
    if (!location) throw new Error(`Redirect without a location from ${url.hostname}.`);
    const next = new URL(location, url);
    if (next.protocol !== "https:" || !ALLOWED_SITE_HOSTS.has(next.hostname)) throw new Error("The website redirected outside the MYRA domain.");
    return fetchPublicText(next.href, timeoutMs, redirectCount + 1);
  }
  if (!response.ok) throw new Error(`Website returned HTTP ${response.status}.`);
  const type = response.headers.get("content-type") || "";
  if (!type.includes("text/") && !type.includes("xml") && !type.includes("html")) throw new Error("Website response was not text or HTML.");
  return { url: response.url || url.href, text: (await response.text()).slice(0, 1_000_000), contentType: type };
}

async function inspectWebsite() {
  const limitations = [];
  let homepage;
  try {
    const response = await fetchPublicText(BUSINESS_SITE);
    homepage = pageMetadata(response.url, response.text);
  } catch (error) {
    return { pages: [], findings: [{ title: "Official website", status: "not checked", detail: error.message, url: BUSINESS_SITE }], limitations: [`The MYRA website could not be fetched: ${error.message}`] };
  }

  let robotsText = "";
  let robotsStatus = "not checked";
  try {
    const robots = await fetchPublicText("https://myracafe-nc.com/robots.txt");
    robotsText = robots.text;
    robotsStatus = "found";
  } catch (error) {
    robotsStatus = error.message.includes("HTTP 404") ? "not found" : "unavailable";
    if (robotsStatus === "unavailable") limitations.push(`robots.txt could not be checked: ${error.message}`);
  }

  const sitemapFromRobots = [...robotsText.matchAll(/^\s*Sitemap:\s*(\S+)/gim)].map((match) => match[1]);
  const sitemapCandidates = [...sitemapFromRobots, "https://myracafe-nc.com/sitemap.xml"];
  let sitemapUrls = [];
  for (const candidate of [...new Set(sitemapCandidates)].slice(0, 2)) {
    try {
      const sitemap = await fetchPublicText(candidate);
      sitemapUrls = [...sitemap.text.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/gi)].map((match) => decodeEntities(match[1].trim())).filter((url) => {
        try { return ALLOWED_SITE_HOSTS.has(new URL(url).hostname); } catch { return false; }
      });
      if (sitemapUrls.length) break;
    } catch {}
  }

  const fromLinks = homepage.links.filter((link) => /menu|visit|location|about|contact|order/i.test(`${link.url} ${link.label}`)).map((link) => link.url);
  const candidatePages = [...new Set([...fromLinks, ...sitemapUrls])].filter((url) => url !== homepage.url && url !== BUSINESS_SITE).slice(0, 5);
  const subpages = [];
  for (const url of candidatePages) {
    try {
      const response = await fetchPublicText(url);
      subpages.push(pageMetadata(response.url, response.text));
    } catch (error) {
      limitations.push(`A public site page could not be fetched (${url}): ${error.message}`);
    }
  }
  const pages = [homepage, ...subpages];
  const allText = pages.map((page) => page.text).join(" ").toLowerCase();
  const hasHalalText = /\bhalal\b/i.test(allText);
  const hasMenuText = /menu|pad thai|curry|noodle/i.test(allText);
  const metaNoindex = /\b(?:noindex|none)\b/i.test(homepage.robots);
  const blocksRoot = robotsBlocksRoot(robotsText);
  const findings = [
    { title: "Homepage title", status: homepage.title ? "pass" : "issue", detail: homepage.title ? `The page title is “${homepage.title}”. Google may show it as the link people click.` : "The homepage has no page title set. A clear title helps people understand the Google result.", url: homepage.url },
    { title: "Search description", status: homepage.description ? "pass" : "issue", detail: homepage.description ? `A short summary is set: “${homepage.description}”. Google may show it under the page link, but Google can choose other words.` : "The homepage has no short summary set. A clear summary can help people decide whether to visit MYRA's website.", url: homepage.url },
    { title: "Main heading", status: homepage.h1s.length === 1 ? "pass" : "issue", detail: homepage.h1s.length ? `We found ${homepage.h1s.length} main heading(s): ${homepage.h1s.slice(0, 3).join(" · ")}. A clear main heading helps guests understand the page.` : "We could not find a main heading on the homepage. A clear heading helps guests understand what MYRA offers.", url: homepage.url },
    { title: "Mobile viewport", status: homepage.viewport ? "pass" : "issue", detail: homepage.viewport ? "The page includes a setting that helps it fit phone screens." : "We could not find a setting that helps the page fit phone screens. Ask someone to check the page on a phone.", url: homepage.url },
    { title: "Canonical URL", status: homepage.canonical ? "pass" : "issue", detail: homepage.canonical ? `The website marks this as the preferred page address: ${homepage.canonical}` : "The homepage does not mark one web address as its preferred address. Ask your website helper to check this.", url: homepage.url },
    { title: "Public crawl directives", status: metaNoindex || blocksRoot ? "issue" : "check", detail: metaNoindex ? "The website has an instruction that may ask Google not to show the homepage in search results. Ask a website helper to check it." : blocksRoot ? "The public search instructions appear to block search engines from reading the whole website. Ask a website helper to check this." : "We did not find an obvious instruction hiding the homepage. This check cannot confirm whether Google has added the page to search results.", url: homepage.url },
    { title: "Restaurant structured data", status: homepage.structuredDataCount ? "check" : "issue", detail: homepage.structuredDataCount ? "The homepage has extra business information written in a format search engines can read. Its details still need a careful check." : "We did not find extra business details in a format search engines can read. A website helper can add these details; this is not the first task to do.", url: homepage.url },
    { title: "Menu and halal wording", status: hasMenuText && hasHalalText ? "pass" : "issue", detail: `The public website text ${hasMenuText ? "mentions menu or food" : "does not clearly mention the menu or food"} and ${hasHalalText ? "uses the word “halal”" : "does not use the word “halal”"}. Mr. Paul must confirm that every food and halal statement is correct.`, url: homepage.url },
    { title: "Robots and sitemap", status: robotsStatus === "found" && sitemapUrls.length ? "pass" : "check", detail: `We ${robotsStatus === "found" ? "found" : "did not find"} public instructions for search engines and found ${sitemapUrls.length} page list(s). We cannot check from this page whether Google has included the website in search results.`, url: "https://myracafe-nc.com/robots.txt" },
    { title: "Pages reviewed", status: "check", detail: `This review read ${pages.length} public page(s) on MYRA's website. It did not measure page speed or check whether Google shows each page.`, url: homepage.url },
  ];
  return { pages: pages.map(({ text, links, ...page }) => page), findings, limitations };
}

function planActions(website) {
  const actions = [{
    priority: "high", owner: "MYRA owner", effort: "small", owner_confirmation_required: true,
    finding: "A public audit cannot independently verify which menu items are halal or whether any certification applies.",
    action: "Confirm the exact halal offering and approved public wording, including any limits. Then use the same accurate wording on the website, public menu, and business listings.",
    expected_benefit: "Guests and search systems can understand MYRA’s current food offering without relying on assumptions.",
    success_check: "Mr. Paul approves the wording and it appears consistently on the public website and listings.",
    sources: [{ title: "MYRA Cafe website", url: BUSINESS_SITE }],
  }];

  for (const finding of website.findings.filter((item) => item.status === "issue").slice(0, 4)) {
    actions.push({
      priority: ["Homepage title", "Search description", "Menu and halal wording"].includes(finding.title) ? "high" : "medium",
      owner: "Website helper", effort: "small", owner_confirmation_required: finding.title === "Menu and halal wording",
      finding: finding.detail,
      action: finding.title === "Menu and halal wording"
        ? "Ask Mr. Paul to confirm the menu and halal wording. Then ask the website helper to show the approved words clearly on the website."
        : ({
            "Homepage title": "Write a short page title that says MYRA Cafe, what kind of food it serves, and that it is in Apex.",
            "Search description": "Write a short summary of MYRA Cafe for Google. Mention the food and location using owner-approved details.",
            "Main heading": "Add one clear heading near the top of the homepage that says what MYRA serves and where it is.",
            "Mobile viewport": "Ask the website helper to check that the homepage is easy to read and use on a phone.",
            "Canonical URL": "Ask the website helper to choose one preferred web address for the homepage.",
            "Public crawl directives": "Ask the website helper to make sure search engines are allowed to read MYRA's public pages.",
            "Restaurant structured data": "Ask the website helper to add MYRA's correct business details in a format Google can read.",
          }[finding.title] || "Ask the website helper to review this part of MYRA's website. Keep all changes accurate and approved by Mr. Paul."),
      expected_benefit: "Clear, correct information helps guests and search tools understand MYRA.",
      success_check: "Open the page after the change. Check that the information is easy to find, easy to understand, and correct.",
      sources: finding.url ? [{ title: finding.title, url: finding.url }] : [],
    });
  }

  actions.push({
    priority: "medium", owner: "Listing manager", effort: "small", owner_confirmation_required: true,
    finding: "This free version provides direct public search links; it does not automatically extract or compare listing details.",
    action: "Open the Google Search and Maps links, then compare public hours, address, website, menu, and halal wording with the official MYRA website.",
    expected_benefit: "Consistent public details reduce guest confusion and help discovery systems associate the correct facts with MYRA.",
    success_check: "The same owner-approved hours, contact details, menu link, and food description appear across the official site and visible listings.",
    sources: [{ title: "MYRA Cafe public Google search", url: "https://www.google.com/search?q=MYRA+Cafe+Apex+NC" }, { title: "MYRA Cafe on Google Maps", url: "https://www.google.com/maps/search/?api=1&query=MYRA+Cafe+Apex+NC" }],
  });

  actions.push({
    priority: "medium", owner: "MYRA owner", effort: "small", owner_confirmation_required: true,
    finding: "The five rotating AI questions are provided for a manual check in ChatGPT Free; this version does not collect or score the answers.",
    action: "Run each copied question in a fresh ChatGPT conversation. Note whether MYRA appears, how it is described, and any unsupported halal or menu details.",
    expected_benefit: "A consistent public source gives search systems explicit information to use when answering guest questions.",
    success_check: "Record the exact prompt, date, whether MYRA appeared, and source links so future runs can be compared.",
    sources: [{ title: "MYRA Cafe website", url: BUSINESS_SITE }],
  });
  return actions;
}

function sendJson(res, status, value) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(JSON.stringify(value));
}

async function readBody(req, maxBytes = 2048) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw new Error("Request body too large.");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

async function runAudit() {
  let website = cachedWebsiteAudit;
  if (!website || Date.now() - cachedWebsiteAuditAt >= WEBSITE_CACHE_MS) {
    if (!websiteAuditInProgress) {
      websiteAuditInProgress = inspectWebsite()
        .then((result) => {
          cachedWebsiteAudit = result;
          cachedWebsiteAuditAt = Date.now();
          return result;
        })
        .finally(() => { websiteAuditInProgress = undefined; });
    }
    website = await websiteAuditInProgress;
  }
  const questions = chooseQuestions();
  const limitations = [
    ...website.limitations,
    "This free review does not search Google or ChatGPT for you. Open the links and ask the questions yourself.",
    "The website check may reuse public information from a recent review for up to five minutes. The questions change each time while the local app stays open. Restarting the app starts the question list again.",
  ];
  return {
    evaluated_at: new Date().toISOString(),
    summary: `We checked ${website.pages.length} public page(s) on MYRA's website. We also prepared five questions for you to ask ChatGPT. The Google and ChatGPT checks need to be done by hand using the links below.`,
    website_findings: website.findings,
    listing_findings: [{
      title: "Public Google Search and Maps", status: "manual check",
      detail: "Open Google Search and Google Maps. Check that MYRA's name, address, hours, website, menu, and food details match the official website.",
      sources: [
        { title: "Google Search: MYRA Cafe Apex NC", url: "https://www.google.com/search?q=MYRA+Cafe+Apex+NC" },
        { title: "Google Maps: MYRA Cafe Apex NC", url: "https://www.google.com/maps/search/?api=1&query=MYRA+Cafe+Apex+NC" },
      ],
    }],
    ai_discovery_checks: questions,
    action_plan: planActions(website),
    limitations,
    source_status: { website_pages_fetched: website.pages.length, question_prompts_prepared: questions.length, private_data_used: false, paid_api_used: false },
  };
}

async function handle(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");

  if (url.pathname === "/api/audit") {
    if (req.method !== "POST") return sendJson(res, 405, { error: "Use POST to run the public audit." });
    try {
      await readBody(req);
      return sendJson(res, 200, await runAudit());
    } catch (error) {
      return sendJson(res, 502, { error: "The public website check could not be completed. Please try again later." });
    }
  }

  if (req.method !== "GET" && req.method !== "HEAD") return sendJson(res, 405, { error: "Method not allowed." });
  const requested = url.pathname === "/" ? "/index.html" : url.pathname;
  const allowed = new Set(["/index.html", "/audit.html", "/audit.js", "/myra-cafe-chatgpt-recommendations.html"]);
  if (!allowed.has(requested)) return sendJson(res, 404, { error: "Page not found." });
  try {
    const filePath = path.join(ROOT, requested.slice(1));
    const content = await readFile(filePath);
    res.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(req.method === "HEAD" ? undefined : content);
  } catch {
    sendJson(res, 404, { error: "Page not found." });
  }
}

const server = http.createServer((req, res) => {
  void handle(req, res).catch(() => {
    if (!res.headersSent) sendJson(res, 500, { error: "The server could not complete this request." });
    else res.destroy();
  });
});

server.on("error", (error) => {
  console.error(`Could not start the MYRA audit server: ${error.message}`);
  process.exitCode = 1;
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`MYRA public audit server listening on http://localhost:${PORT}`);
});
