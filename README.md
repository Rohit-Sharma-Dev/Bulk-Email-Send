# HR Follow-up Email Sender

A small Node.js app to send follow-up emails to multiple HR contacts using **your own Gmail account** (free — no SendGrid, Mailgun, or AWS SES).

## Features

- Send emails to **multiple HR contacts individually** (one email per recipient)
- Optional **resume attachment** (PDF, DOC, DOCX — max 5 MB)
- Per-recipient success/failure results in the UI
- Simple web form — no database or third-party email service required

## Tech stack

- **Node.js** + **Express** — backend API
- **Nodemailer** — Gmail SMTP
- **Multer** — file upload handling
- **dotenv** — environment variables
- **cors** — cross-origin support
- Plain HTML/CSS/JS frontend

## Project structure

```
email-send/
├── server.js          # Express server + email API
├── package.json
├── .env.example       # Copy to .env and fill in values
├── README.md
└── public/
    ├── index.html     # Email form UI
    ├── script.js      # Form handling + API calls
    └── styles.css     # Simple styling
```

## How to generate a Gmail App Password

Gmail does **not** allow your normal account password for SMTP when 2-Step Verification is on. You need an **App Password**.

### Prerequisites

1. Use a **Google Account** (personal Gmail works).
2. Turn on **2-Step Verification**:
   - Go to [Google Account → Security](https://myaccount.google.com/security)
   - Under "How you sign in to Google", enable **2-Step Verification**

### Create the App Password

1. Open [Google Account → Security](https://myaccount.google.com/security)
2. Under "How you sign in to Google", click **2-Step Verification**
3. Scroll to the bottom and click **App passwords**
   - If you do not see it, 2-Step Verification may not be fully enabled yet
4. Select app: **Mail**
5. Select device: **Other (Custom name)** → e.g. `HR Email App`
6. Click **Generate**
7. Google shows a **16-character password** (like `abcd efgh ijkl mnop`)
8. Copy it **without spaces** into your `.env` as `GMAIL_APP_PASSWORD`

> **Important:** Never commit `.env` to Git. Only commit `.env.example` with placeholder values.

### If App Passwords are missing

- Confirm 2-Step Verification is ON
- Workspace/school accounts may block App Passwords — use a personal Gmail or ask your admin

## Run locally

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy the example file and edit it:

**Windows:**

```bash
copy .env.example .env
```

**macOS/Linux:**

```bash
cp .env.example .env
```

Edit `.env`:

```env
PORT=3000
GMAIL_USER=your.email@gmail.com
GMAIL_APP_PASSWORD=your16charapppassword
```

### 3. Start the server

```bash
npm start
```

### 4. Open the app

Visit: **http://localhost:3000**

Fill in HR emails, subject, message, optionally attach a resume, and click **Send Email**.

## Deploy to production

This app is a **Node.js web service** (Express backend + static frontend). It is **not** suitable for static-only hosts like GitHub Pages or Netlify without changes.

### Before deploying

1. Push your code to a **GitHub** repository.
2. Confirm `.env` is **not** committed (it is listed in `.gitignore`).
3. Have your **Gmail App Password** ready — you will add it as environment variables on the hosting platform, not in the repo.

### Environment variables (all platforms)

| Variable | Required | Description |
|----------|----------|-------------|
| `GMAIL_USER` | Yes | Gmail address that sends emails |
| `GMAIL_APP_PASSWORD` | Yes | 16-character Gmail App Password |
| `PORT` | No | Set automatically by most hosts; defaults to `3000` locally |

---

### Option A: Render (recommended)

[Render](https://render.com) offers a free tier and works well for small Node.js apps.

1. Sign up at [render.com](https://render.com) and connect your GitHub account.
2. Click **New → Web Service**.
3. Select your `email-send` repository.
4. Configure the service:

   | Setting | Value |
   |---------|-------|
   | **Runtime** | Node |
   | **Build Command** | `npm install` |
   | **Start Command** | `npm start` |

5. Under **Environment**, add:
   - `GMAIL_USER` = your Gmail address
   - `GMAIL_APP_PASSWORD` = your App Password
6. Click **Create Web Service**.

After deployment, Render gives you a URL like `https://email-send-xxxx.onrender.com`.

> **Note:** Free Render services sleep after ~15 minutes of inactivity. The first request after sleep may take 30–60 seconds to respond.

---

### Option B: Railway

[Railway](https://railway.app) auto-detects Node.js projects from GitHub.

1. Sign up at [railway.app](https://railway.app) with GitHub.
2. Click **New Project → Deploy from GitHub repo** and select `email-send`.
3. Open **Variables** and add `GMAIL_USER` and `GMAIL_APP_PASSWORD`.
4. Under **Settings → Networking**, click **Generate Domain** for a public URL.

Start command (if prompted): `npm start`

---

### Option C: Fly.io

For more control over regions and scaling:

```bash
# Install flyctl: https://fly.io/docs/hands-on/install-flyctl/
fly launch
fly secrets set GMAIL_USER=your.email@gmail.com GMAIL_APP_PASSWORD=yourapppassword
fly deploy
```

---

### Verify deployment

1. Open your deployed URL in a browser — the email form should load.
2. Visit `https://your-app-url/api/health` — you should see:

   ```json
   { "status": "ok" }
   ```

3. Send a test email to your own address before emailing real HR contacts.

### Deployment troubleshooting

| Problem | What to try |
|--------|-------------|
| `Missing GMAIL_USER or GMAIL_APP_PASSWORD` | Add both env vars in your host's dashboard and redeploy |
| `Gmail authentication failed` / `EAUTH` | Use an App Password, not your regular Gmail password |
| App loads but emails fail | Check Gmail "Sent" folder; verify App Password is correct |
| Slow first load (Render free) | Normal — free tier wakes from sleep on first request |
| Build fails | Ensure `package.json` has `"start": "node server.js"` |

## API

### Health check

**GET** `/api/health`

```json
{ "status": "ok" }
```

### Send emails

**POST** `/api/send-email`

**Content-Type:** `multipart/form-data`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `hrEmails` | string | Yes | JSON array of email strings, e.g. `["hr@a.com","hr@b.com"]` |
| `subject` | string | Yes | Email subject line |
| `message` | string | Yes | Email body (plain text) |
| `resume` | file | No | PDF, DOC, or DOCX attachment (max 5 MB) |

**Success (200):**

```json
{
  "success": true,
  "results": [
    { "email": "hr@company.com", "success": true, "messageId": "..." }
  ],
  "summary": "1 of 1 email(s) sent successfully."
}
```

**Partial failure (200):** Some recipients may fail while others succeed — check the `results` array.

**Error (400/500):**

```json
{
  "success": false,
  "error": "Error description"
}
```

## Troubleshooting

| Problem | What to try |
|--------|-------------|
| `Invalid login` / `EAUTH` | Wrong App Password or `GMAIL_USER`; regenerate App Password |
| `Missing GMAIL_USER...` | Create `.env` locally or set env vars on your host |
| Email not received | Check spam; verify HR email; check Gmail "Sent" folder |
| Connection timeout | Firewall/antivirus blocking SMTP; check internet |
| Resume upload fails | File must be PDF/DOC/DOCX and under 5 MB |

## Security notes

- Keep `.env` private — never commit real credentials to Git
- Use **App Passwords**, not your main Gmail password
- Revoke unused App Passwords in [Google Account settings](https://myaccount.google.com/security)
- This app is for personal/small-scale use; for high volume, add rate limits and abuse protection
- Anyone with access to your deployed URL can send emails through your Gmail account — consider adding authentication before sharing publicly

## License

MIT
