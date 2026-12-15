# MYRA Cafe public presence audit prototype

This no-cost prototype runs a public-source website review and prepares rotating AI discovery prompts for MYRA Cafe in Apex, NC. It does not log in to Google, access a private Google Business Profile, call an AI API, or read private account data.

## Run locally

Requires Node.js 20 or later. No API key or paid API is needed.

```sh
node server.js
```

Open `http://localhost:3000`. Selecting **Run Evaluation** checks the official site and prepares five guest questions. It avoids the previous run's prompts while the local server stays running. Use **Copy Question** and open ChatGPT Free to run each question in a fresh conversation. Public Google Search and Maps links are provided for the listing review. ChatGPT Free web search is subject to its usage limits; see [OpenAI's current availability details](https://help.openai.com/en/articles/9237897-searching-the-web-with-chatgpt).

## Public data and limits

- The website crawler is fixed to `myracafe-nc.com` and its `www` host. It follows only HTTPS redirects and same-site pages.
- AI prompts are selected from a question pool and do not repeat the previous run's five questions. Restarting the server resets this rotation memory.
- The public listing review is manual and limited to details visible on public Google Search and Maps pages. It does not use owner account access.
- ChatGPT answers and search placement can vary. Record the exact question, date, answer, and cited sources when comparing future runs.
- Website findings are generated locally. Notes entered in the prompt cards stay in the browser tab and are not sent to the server.
- The server crawls a small number of same-site MYRA pages, so avoid repeatedly refreshing the audit in a short period.

## Hosting

GitHub Pages serves static files and cannot run `server.js`. To use the automatic website crawl from a public portal, host the app on a Node.js service. The AI and listing checks remain manual in this no-cost version.
