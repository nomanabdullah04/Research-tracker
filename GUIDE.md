# Literature Review Tracker — Beginner Setup & Deployment Guide

For **Abdullah Al Noman**, *Computer Science and Engineering, Comilla University*.

> **No credit card needed.** Google Drive API, Google Sheets API, and OAuth Client ID creation are completely free. You can skip/dismiss any "$300 free trial" banner.
>
> **Never use a Client Secret.** This frontend-only app only needs the public **Client ID** (`VITE_GOOGLE_CLIENT_ID`).

---

## Part 1: Google Cloud Setup

### 1. Turn on 2-Step Verification (if blocked)
Google Cloud requires 2-Step Verification (2SV) on your Google account:
1. Open https://myaccount.google.com/security
2. Click **2-Step Verification** → **Turn on 2-Step Verification** and finish verification.
3. Wait 2–5 minutes, then refresh Google Cloud Console.

### 2. Create a Project
1. Go to https://console.cloud.google.com/
2. Click the project selector at the top left → **New Project**.
3. Name it `Literature Review Tracker` → **Create**, then select it.

### 3. Enable Both APIs
1. Go to **APIs & Services → Library**.
2. Search **`Google Drive API`** → open it → click **Enable**.
3. Go back to **Library**, search **`Google Sheets API`** → open it → click **Enable**.

### 4. Configure OAuth Consent Screen & Add Yourself as a Test User
1. Go to **Google Auth Platform → Overview** (or **APIs & Services → OAuth consent screen**).
2. Set:
   - **App name**: `Literature Review Tracker`
   - **User support email**: your Gmail
   - **Audience / User Type**: **External**
   - **Developer contact email**: your Gmail
3. Under **Data Access** (Scopes): add **only** this scope:
   ```text
   https://www.googleapis.com/auth/drive.file
   ```
4. Under **Audience → Test users**: click **+ Add Users** and add your Gmail address.
5. Keep Publishing status as **Testing** (no need to publish/verify for personal use).

### 5. Create OAuth 2.0 Web Client ID
1. Go to **Google Auth Platform → Clients** (or **APIs & Services → Credentials**).
2. Click **+ Create Client** (or **+ Create Credentials → OAuth client ID**).
3. Choose **Application type**: **Web application**.
4. Name: `Literature Review Web`.
5. Under **Authorized JavaScript origins**, click **+ Add URI** and add:
   - For local testing: `http://localhost:5173`
   - For GitHub Pages (after you know your GitHub username): `https://<your-github-username>.github.io` *(no trailing slash `/`)*
6. Leave **Authorized redirect URIs** empty.
7. Click **Create** and copy the **Client ID** (ends in `.apps.googleusercontent.com`). Do **not** copy or store the Client Secret.

---

## Part 2: Run Locally

1. Copy `.env.example` to `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Open `.env` and paste your Client ID:
   ```env
   VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   VITE_ENABLE_DEMO=true
   ```
   *(Set `VITE_ENABLE_DEMO=false` if you want to hide Sample Preview Mode.)*
3. Install & run:
   ```powershell
   npm install
   npm run dev
   ```
4. Open **`http://localhost:5173`** in your browser and click **Sign in with Google**.
   - On the *"Google hasn't verified this app"* notice, click **Continue** (or **Advanced → Go to Literature Review Tracker (unsafe)**).
   - Tick the `drive.file` checkbox and approve.
5. On first login, the app automatically creates:
   - Drive folder: **`Literature Review`**
   - Inside it, Google Sheet: **`Papers`** (with all 19 headers)

---

## Part 3: Deploy to GitHub Pages

1. Create a new GitHub repository (e.g., `literature-review-tracker`).
2. Push your code (note: `.gitignore` automatically keeps `.env` out of GitHub):
   ```powershell
   git init
   git add .
   git commit -m "Initial Literature Review Tracker"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```
3. In your GitHub repository, go to **Settings → Secrets and variables → Actions → New repository secret**:
   - Name: `VITE_GOOGLE_CLIENT_ID`
   - Value: your `.apps.googleusercontent.com` Client ID
4. Go to **Settings → Pages**:
   - Under **Build and deployment → Source**, select **GitHub Actions**.
5. Make sure `https://<your-username>.github.io` is added under **Authorized JavaScript origins** in Google Cloud Console (no repo name, no trailing slash!).
6. Open the **Actions** tab — every push to `main` automatically runs tests, builds `dist/`, and publishes to:
   ```text
   https://<your-username>.github.io/<repo-name>/
   ```

---

## Part 4: Exporting Bangla PDF & Excel

- **Excel (`.xlsx`)**: Open the **Summary** tab and click **Download Excel (.xlsx)**. The workbook contains two sheets: **Summary** (current filtered view) and **All Data** (all papers, all 19 columns stored as raw text).
- **PDF (A4 Landscape with Bangla)**: Open the **Summary** tab and click **Download PDF (A4 Landscape)**. In the print dialog, set **Destination → Save as PDF**, **Layout → Landscape**, **Paper size → A4**, and enable **Background graphics** so the maroon headers and yellow Research Gap column appear cleanly.
