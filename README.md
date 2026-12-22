# MerryMoments — Interactive Christmas Gift Website 🎄

A dark-themed, interactive Christmas gifting web app built with **FastAPI + SQLite + HTML5 Canvas + Vanilla JavaScript**, ready to run in **VS Code** and deploy on **Render**.

## Features Included
- **Landing Page (`/`)**: Dark winter night theme, swinging golden bells leaning from the top, twinkling fairy lights, Santa & reindeer sleigh flying across the sky, glowing Christmas tree, falling snow (HTML5 Canvas), and a popped-out **"Gift your favourite one ✨"** button.
- **Gift Creator (`/create`)**:
  - Sender & recipient names
  - **6 relationship/friendship questions** with curated options + an **"Other"** option that reveals a custom text box
  - Final personal message box
  - **Unlimited photo uploads** (automatically resized & compressed to JPEG and stored inside a single `gifts.db` SQLite file)
  - **Share modal** with unique gift link, **Copy Link**, **Share on WhatsApp**, and **Preview Gift** buttons
- **Gift Receiver (`/gift/{gift_id}`)**:
  - Welcoming card: *"Happy Christmas! Open the gift from [Sender]"*
  - **6 creative unwrapping mechanics** (Tear the Letter, Tap the Gift Box, Pop the Balloons, Scratch the Frost Card, Pull the Ribbon Bow, Shake the Snow Globe)
  - Polaroid **photo gallery** with click-to-zoom lightbox + personal note
  - **Vertical red curtain closing animation**, sliding **"Happy Christmas 🎄"**, and a **"Send a gift to your loved ones ✨"** button

## Run Locally in VS Code
1. Extract the zip and open the `christmas-gift-site` folder in VS Code.
2. Open the VS Code terminal and create a virtual environment:
   ```bash
   python -m venv .venv
   # Windows PowerShell:
   .venv\Scripts\Activate.ps1
   # macOS/Linux:
   source .venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the server (or press **F5** using the included `.vscode/launch.json`):
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
5. Visit **http://localhost:8000** in your browser.

## Run Tests
```bash
pytest -v
```

## Deploy to Render
1. Push this folder to a **GitHub** repository.
2. In **Render Dashboard**, click **New → Blueprint** (it automatically reads `render.yaml`), **or** create a **Web Service**:
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
3. Open your live Render URL!
   - *Note on Render's free tier:* Free Web Services use an ephemeral disk, so `gifts.db` resets when the service restarts or redeploys. For permanent long-term storage, you can attach a Render Persistent Disk or swap SQLite for PostgreSQL.
