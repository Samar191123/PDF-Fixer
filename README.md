# ♿ PDF Accessibility Remediator

AI-powered PDF accessibility tool. Upload any PDF and get a fully remediated, WCAG 2.1 AA / PDF/UA compliant output with proper tags, reading order, heading hierarchy, list markup, and AI-generated alt text.

Powered by **Claude AI** (Anthropic) · Built with **React + Vite** · Deployed on **Vercel**

---

## 🚀 Deploy to Vercel in 5 minutes

### Step 1 — Get an Anthropic API key

1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Sign up / log in
3. Click **API Keys** → **Create Key**
4. Copy it — you'll need it in Step 4

---

### Step 2 — Put the code on GitHub

1. Create a new repo at [github.com/new](https://github.com/new)
   - Name it `pdf-accessibility-remediator` (or anything you like)
   - Set it to **Private** (recommended — keeps your code safe)
   - Click **Create repository**

2. Upload all these files to the repo. The easiest way:
   - Click **Add file → Upload files** in the GitHub UI
   - Drag in everything from this folder
   - Click **Commit changes**

   Or if you have Git installed locally:
   ```bash
   cd pdf-remediator
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/pdf-accessibility-remediator.git
   git push -u origin main
   ```

---

### Step 3 — Connect to Vercel

1. Go to [vercel.com](https://vercel.com) and sign in (free account works)
2. Click **Add New → Project**
3. Click **Import** next to your GitHub repo
4. Vercel will auto-detect it as a Vite project — leave all settings as-is
5. Click **Deploy**

Vercel builds and deploys automatically. You'll get a live URL like `https://pdf-accessibility-remediator.vercel.app`

---

### Step 4 — Add your API key (keeps it secret on the server)

1. In Vercel, go to your project → **Settings → Environment Variables**
2. Add a new variable:
   - **Name:** `ANTHROPIC_API_KEY`
   - **Value:** `sk-ant-api03-...` (your key from Step 1)
   - **Environments:** Production, Preview, Development ✓
3. Click **Save**
4. Go to **Deployments** and click **Redeploy** (so the new env var takes effect)

✅ Done! Your site is live, and the API key is secure on Vercel's servers — never exposed to visitors.

---

## 🔑 API key options

| Scenario | How it works |
|----------|-------------|
| **You set `ANTHROPIC_API_KEY` in Vercel** | All visitors share your key. Best for personal use or internal tools. |
| **No server key set** | Visitors see a prompt to enter their own API key. It's stored in their browser only. |
| **Both** | Server key is used by default; the user key setting is still available. |

---

## 💻 Run locally

```bash
# Install dependencies
npm install

# Copy env file and add your key
cp .env.example .env.local
# Edit .env.local and set ANTHROPIC_API_KEY=sk-ant-...

# Start the Vite dev server
npm run dev
# → http://localhost:5173

# In a separate terminal, start the local API proxy
node local-server.js
# → http://localhost:3001
```

> **Note:** For local development the `/api/remediate` endpoint is served by `local-server.js`.
> In production on Vercel, `api/remediate.js` is automatically a serverless function.

---

## 📁 Project structure

```
pdf-remediator/
├── api/
│   └── remediate.js        ← Vercel serverless function (secure API proxy)
├── public/
│   └── favicon.svg
├── src/
│   ├── main.jsx
│   └── App.jsx             ← Main React application
├── .env.example            ← Copy to .env.local with your key
├── .gitignore
├── index.html
├── package.json
├── vercel.json             ← Vercel routing config
└── vite.config.js
```

---

## ♿ What gets remediated

| Feature | Details |
|---------|---------|
| **PDF Tags** | Adds full tag tree: P, H1–H6, LI, Table, Figure, Artifact |
| **Reading Order** | Corrects logical reading sequence for screen readers |
| **Heading Hierarchy** | Ensures H1→H2→H3 nesting, no skipped levels |
| **List Markup** | Wraps items in proper List/LI/LBody tags |
| **Image Alt Text** | Claude AI generates meaningful alt text; decorative images get `role="presentation"` |
| **Document Metadata** | Sets title, language, author for PDF/UA compliance |
| **WCAG Checks** | 1.1.1, 1.3.1, 1.3.2, 1.3.3, 2.4.2, 2.4.6, 3.1.1, 4.1.2 |

---

## 🔒 Security notes

- The `ANTHROPIC_API_KEY` environment variable is **only** readable server-side in the Vercel function
- User-supplied keys are stored in `localStorage` in the user's own browser — never sent to your server
- No PDF data is stored anywhere — everything is processed in-memory
- Add Vercel's **Password Protection** (Pro plan) if you want to restrict access to the site

---

## 📝 License

MIT — free to use, modify, and deploy.
