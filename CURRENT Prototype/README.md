# MYRA Cafe public presence audit prototype

This prototype runs a fresh public-source website review and a set of separate, web-grounded AI discovery questions for MYRA Cafe in Apex, NC. It does not log in to Google, access a private Google Business Profile, or read private account data.

## Run locally

Requires Node.js 20 or later and an OpenAI API key configured in the server environment. API usage is billed separately from a ChatGPT subscription.

```sh
export OPENAI_API_KEY="your-key"
npm start
```

Open `http://localhost:3000`. Selecting **Run Evaluation** starts a new run. The API key stays on the server and is never sent to the browser. The server checks the official site over HTTPS and uses the Responses API web search tool to run five separate guest questions plus one public listing lookup.

## Public data and limits

- The website crawler is fixed to `myracafe-nc.com` and its `www` host. It follows only HTTPS redirects and same-site pages.
- AI questions search public web sources with an approximate Apex, NC location. They are separate requests with no prior conversation history.
- The public listing check can only report details visible in web-search sources. It does not use Google Business Profile owner access or verify private management data.
- Search answers are dated samples and can differ from answers in ChatGPT's signed-in product. Search placement is not guaranteed.
- The report is kept in the browser for the current page only; the server does not save reports or user account data.
- A small in-memory request limit helps reduce accidental repeated API usage. Production hosting should add durable abuse controls and usage limits.

## Hosting

GitHub Pages serves static files and cannot run `server.js` or protect the API key. Deploy this project to a Node.js host that supports a long-running server, configure `OPENAI_API_KEY` as a server-only environment variable, and point the portal domain to that host before using the live button publicly.
