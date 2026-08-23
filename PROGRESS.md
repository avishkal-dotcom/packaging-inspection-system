# AI-Based Intelligent Incoming Packaging Inspection System
## Step-by-Step Build Log

**Student:** Avishka Lakshan Jayasingha (st20286963)
**Project:** CIS6035 Final Year Project — Cardiff Metropolitan University

---

This file tracks our progress. Every time we complete a step, it gets checked off here.
Do not move to the next step until the current one is confirmed working.

---

### ✅ STEP 0 — Environment Ready
- [x] Python installed
- [x] VS Code installed
- [x] MySQL installed

---

### ▶ STEP 1 — Run Your First Server (do this now)

**Goal:** Open a browser, see a working response from your own server.

1. Open VS Code
2. Open the `packaging-inspection-system/backend` folder (File → Open Folder)
3. Open a terminal inside VS Code (Terminal → New Terminal)
4. Create a virtual environment:
   ```
   python -m venv venv
   ```
5. Activate it:
   - Windows: `venv\Scripts\activate`
   - Mac/Linux: `source venv/bin/activate`

   You'll know it worked because you'll see `(venv)` at the start of your terminal line.

6. Install the packages:
   ```
   pip install -r requirements.txt
   ```
7. Run the server:
   ```
   uvicorn app.main:app --reload
   ```
8. Open your browser and go to: **http://127.0.0.1:8000**

   You should see:
   ```json
   {"message": "Server is running! Step 1 complete."}
   ```

9. Also try: **http://127.0.0.1:8000/docs**

   This is an automatic testing page FastAPI builds for you — you'll use this a lot.

**Stop here. Come back and tell me once you see that message in your browser.**

---

### ⏳ STEP 2 — Connect the Database (next)
We will add MySQL connection once Step 1 is confirmed working.

### ⏳ STEP 3 — Create Your First Table
### ⏳ STEP 4 — Build the Image Upload Endpoint
### ⏳ STEP 5 — Add the First AI Model (YOLOv8, mock mode)
### ⏳ STEP 6 — Add the Remaining Models One at a Time
### ⏳ STEP 7 — Build the React Frontend
### ⏳ STEP 8 — Connect Frontend to Backend
### ⏳ STEP 9 — Dashboard and Reporting
### ⏳ STEP 10 — Final Testing and Polish

---

## If Something Goes Wrong at Step 1

**"python is not recognized"**
→ Python isn't added to your system PATH. Reinstall Python and check "Add to PATH" during setup.

**"pip install" fails with permission errors**
→ Make sure `(venv)` is showing in your terminal before running pip install.

**Page won't load in browser**
→ Check the terminal for red error text and copy it to me exactly.

**Port already in use**
→ Run `uvicorn app.main:app --reload --port 8001` instead, then use that port number in the browser.
