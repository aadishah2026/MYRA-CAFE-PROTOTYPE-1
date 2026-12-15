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

## Evidence collection

### 1. MYRA website

Review the official site at `https://myracafe-nc.com/` and its discoverable pages. Record source URLs and check:

- How clearly the homepage describes MYRA's current identity, location, and food.
- Whether halal food is easy to find and described accurately, including any limits or qualifications stated by MYRA.
- Whether menu items, prices, hours, address, phone, ordering links, and dining options are visible and consistent across pages.
- Page titles, meta descriptions, headings, internal links, mobile usability, indexability signals, sitemap, and restaurant/local business structured data when verifiable.
- Conflicting or stale details. Do not decide which conflicting hours, menu details, or halal claims are correct without confirmation from MYRA.

### 2. Google Business Profile and other listings

- Inspect the public Google business listing and relevant public directory or ordering profiles when accessible.
- Compare business name, category, address, phone, hours, website, menu, photos, and attributes with the official website.
- Mark each item as `match`, `conflict`, `missing`, or `not verified`, and cite the listing URL or identify the access limitation.
- Do not claim access to private Google Business Profile management data unless an authorized connection actually provides it.

### 3. AI discovery spot checks

- Use a repeatable set of fresh, standalone questions about halal dining and MYRA's local service area. Include queries about halal food near Apex, halal Thai food near Raleigh/Cary, family dining, and what a guest should know before visiting MYRA.
- For every question, save the exact wording, date, tool/model if shown, whether web search was enabled, and the answer or relevant excerpt.
- Record whether MYRA appeared, its position if a ranked list was returned, the description used, and any incorrect or unsupported detail.
- Treat these results as time-specific examples, not ranking guarantees or a statistically representative measure. If direct ChatGPT querying is unavailable, say so and do not substitute invented results.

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
