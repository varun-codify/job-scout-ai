# ⚡ Job Scout AI

An autonomous AI job-hunting agent that continuously scans multiple platforms for **Frontend Developer**, **Full Stack Developer**, and **Prompt Engineer** opportunities — prioritizing **Tamil Nadu, India**.

---

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start the server (auto-runs first scan)
npm start
```

Then open **http://localhost:3000** in your browser.

---

## 🔬 How It Works

| Component | Description |
|-----------|-------------|
| `server.js` | Express REST API + cron scheduler (every 4 hours) |
| `scraper/index.js` | Multi-source scraper (Internshala, LinkedIn, Indeed, Wellfound, Google) |
| `scraper/database.js` | Persistent JSON store at `data/jobs.json` |
| `public/` | Premium dark-mode dashboard with filters, search, and auto-refresh |

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/jobs` | All jobs with optional filters |
| GET | `/api/stats` | Stats + last scan info |
| GET | `/api/status` | Scanning status |
| POST | `/api/scrape` | Manually trigger a scan |

### Filter Parameters (`/api/jobs`)
- `q` — search keyword
- `location_tag` — `Tamil Nadu`, `Remote`, `Nearby`, `Other`
- `compensation` — `High`, `Medium`, `Low`, `Not Disclosed`
- `source` — `Internshala`, `LinkedIn`, `Indeed`, `Wellfound`
- `category` — `internship`, `job`

---

## 🏙 Location Priority

1. **Tamil Nadu** (Chennai, Coimbatore, Madurai, etc.) — highest rank
2. **Remote** (India-based remote)
3. **Nearby** (Bangalore, Hyderabad, Kerala)
4. **Other**

---

## 💰 Compensation Tiers

- **High**: Internship ≥ ₹20k/month | Job ≥ 6 LPA
- **Medium**: Internship ≥ ₹8k/month | Job ≥ 3 LPA
- **Low**: Below medium thresholds
- **Not Disclosed**: No salary info

---

## ⏰ Scheduler

Scans automatically every **4 hours**. Use the **Scan Now** button on the dashboard to run immediately.
