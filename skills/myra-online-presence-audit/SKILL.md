---
name: myra-online-presence-audit
description: Evaluate MYRA Cafe's public search and AI discovery presence and produce an evidence-backed, prioritized action plan that accurately represents its current halal food offering.
---

# MYRA Cafe online presence audit

## Purpose

Help Mr. Paul understand how guests discover MYRA Cafe online and what practical steps can make MYRA's current offering clearer in search results and AI answers. Keep MYRA's current halal food offering central to the audit, while distinguishing verified facts from claims that still need owner confirmation.

## Run conditions

- Start when Mr. Paul selects **Run evaluation** in the MYRA portal.
- Show the evaluation date, sources checked, and any unavailable sources in the report.
- Read public information without changing the website, Google Business Profile, ordering listings, or other accounts.
- Do not request, store, or expose passwords, API keys, or session cookies.
- If a connected data source is unavailable, record that limitation and continue with accessible sources. Never imply a check was completed when it was not.
- Keep the prototype no-cost: do not call a paid AI or search API. The local website crawl runs automatically; listing research and AI answers are manual.

## Evidence collection

### 1. MYRA website

Review the official site at `https://myracafe-nc.com/` and its discoverable pages. Record source URLs and check:

- How clearly the homepage describes MYRA's current identity, location, and food.
- Whether halal food is easy to find and described accurately, including any limits or qualifications stated by MYRA.
- Whether menu items, prices, hours, address, phone, ordering links, and dining options are visible and consistent across pages.
- Page titles, meta descriptions, headings, internal links, mobile usability, indexability signals, sitemap, and restaurant/local business structured data when verifiable.
- Conflicting or stale details. Do not decide which conflicting hours, menu details, or halal claims are correct without confirmation from MYRA.

### 2. Google Business Profile and other listings

- Provide public Google Search and Maps links for MYRA Cafe in Apex. Mr. Paul opens them and records visible details. Use public pages only; do not sign in or request owner access.
- Compare business name, category, address, phone, hours, website, menu, photos, and attributes with the official website.
- Mark each item as `match`, `conflict`, `missing`, or `not verified`, and cite the listing URL or identify the access limitation.
- Do not claim access to private Google Business Profile management data unless an authorized connection actually provides it.

### 3. AI discovery spot checks

- Select five guest questions from the question pool, avoiding the five used on the previous run when the server is still running. Questions should cover halal dining near Apex/Cary/Raleigh, Thai options, family or lunch needs, and what guests should know about MYRA.
- Provide a copy control and a link to ChatGPT Free for each question. Mr. Paul runs each in a fresh conversation and records the exact wording, date, answer, and cited sources.
- Record whether MYRA appeared, its position if a ranked list was returned, the description used, and any incorrect or unsupported detail.
- Treat these results as time-specific examples, not ranking guarantees or statistically representative measures. Never invent answers or imply the manual AI check has been completed.

## Analysis rules

- Separate `observed`, `owner-confirmation-needed`, and `not-checked` findings.
- Cite every material finding with a source URL or the exact AI query and date.
- Never invent menu items, certification, hours, prices, ownership history, or customer sentiment.
- Do not equate “halal options” with “fully halal” or a certification claim. Preserve the exact scope of MYRA's own verified wording and flag ambiguous claims for Mr. Paul to confirm.
- Explain SEO as improving organic search discovery and GEO as making public business information clear and usable to generative AI systems. Do not promise ranking, traffic, or recommendation outcomes.
- Keep paid advertising separate from organic SEO and GEO work.

## Action plan

Turn evidence into a short prioritized plan. Each recommendation must include:

- `priority`: high, medium, or low
- `finding`: the evidence-backed problem or opportunity
- `action`: a specific change someone can carry out
- `owner`: suggested role, such as MYRA owner, web developer, or listing manager
- `effort`: small, medium, or large
- `expected_benefit`: a realistic explanation, without a guaranteed result
- `success_check`: a measurable way to verify completion or monitor progress
- `source_urls`: evidence links supporting the recommendation
- `owner_confirmation_required`: true or false

Prioritize foundational accuracy first: confirm the exact halal offering and scope; resolve inconsistent hours and contact details; make the menu and visit information accessible as text; align the website and public listings; then address technical SEO, structured data, and ongoing AI/search monitoring.

## Report contract

Return structured data for the portal to render, with these top-level fields:

```json
{
  "business": "MYRA Cafe",
  "location": "Apex, NC",
  "evaluated_at": "ISO-8601 timestamp",
  "summary": "Short evidence-based overview",
  "halal_representation": {
    "verified_wording": "Exact supported description or null",
    "owner_confirmation_needed": [],
    "risk_notes": []
  },
  "source_status": [],
  "website_findings": [],
  "listing_findings": [],
  "ai_discovery_checks": [],
  "action_plan": [],
  "limitations": []
}
```

If a field cannot be supported, use an empty list or `null` and explain the limitation. The portal should show the evaluation timestamp and link to sources next to the relevant claims.

## Approval boundary

This skill produces analysis and proposed actions only. Any edits to MYRA's website, Google Business Profile, listings, or advertising require a separate explicit approval before they are made.
