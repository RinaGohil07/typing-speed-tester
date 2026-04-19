# Typing Speed Tester — Web App

Converted from Java Swing desktop app to a full-stack web application.

## Tech Stack

| Layer    | Technology                |
|----------|---------------------------|
| Frontend | React 18                  |
| Backend  | Node.js + Express         |
| Storage  | JSON file (scores.json)   |
| Deploy   | Render (backend) + Vercel (frontend) |

## Project Structure

```
typing-web/
├── backend/
│   ├── server.js        ← Express REST API (ported from Java logic)
│   ├── package.json
│   └── data/
│       └── scores.json  ← auto-created on first score
├── frontend/
│   ├── src/
│   │   ├── App.js       ← All screens: Menu, Test, Result, Leaderboard
│   │   ├── index.js
│   │   └── index.css
│   ├── public/
│   │   └── index.html
│   └── package.json
├── render.yaml          ← Render.com deploy config
└── README.md
```

## Java → Web Conversion Map

| Java Class         | Web Equivalent                          |
|--------------------|-----------------------------------------|
| TypingEngine.java  | calcWPM() / calcAccuracy() in App.js    |
| SentenceBank.java  | SENTENCES object in server.js           |
| ScoreManager.java  | readScores() / writeScores() in server.js |
| TestResult.java    | result JSON object in server.js         |
| MainMenuPanel.java | MenuScreen component in App.js          |
| TypingPanel.java   | TypingScreen component in App.js        |
| LeaderboardPanel   | LeaderboardScreen component in App.js   |

## API Endpoints

| Method | Endpoint          | Description                    |
|--------|-------------------|--------------------------------|
| GET    | /api/sentence     | Get random sentence by difficulty |
| POST   | /api/result       | Save a completed test result   |
| GET    | /api/leaderboard  | Get top 20 scores (sorted WPM) |
| DELETE | /api/leaderboard  | Clear all scores               |
| GET    | /api/health       | Health check                   |

---

## Run Locally

### 1. Start Backend
```bash
cd backend
npm install
node server.js
# API running at http://localhost:5000
```

### 2. Start Frontend
```bash
cd frontend
npm install
npm start
# App running at http://localhost:3000
```

---

## Deploy to Internet (FREE)

### Step 1 — Deploy Backend to Render.com

1. Go to https://render.com and sign up (free)
2. Click **New → Web Service**
3. Connect your GitHub repo
4. Set **Root Directory** to `backend`
5. Set **Build Command**: `npm install`
6. Set **Start Command**: `node server.js`
7. Click **Deploy**
8. Copy your backend URL (e.g. `https://typing-api.onrender.com`)

### Step 2 — Deploy Frontend to Vercel

1. Go to https://vercel.com and sign up (free)
2. Click **New Project** → import your GitHub repo
3. Set **Root Directory** to `frontend`
4. Add Environment Variable:
   - Key:   `REACT_APP_API_URL`
   - Value: `https://your-backend-url.onrender.com`
5. Click **Deploy**
6. Your app is live! 🎉

### Alternative: Deploy Frontend to Netlify

1. Go to https://netlify.com
2. Drag & drop the `frontend/build` folder
   (after running `cd frontend && npm run build`)

---

## Features

- ✅ Live character highlighting (green = correct, red = wrong)
- ✅ Real-time WPM and accuracy
- ✅ Timer starts on first keypress
- ✅ 3 difficulty levels: Easy, Medium, Hard
- ✅ Results screen with performance rating
- ✅ Leaderboard (top 20 by WPM)
- ✅ Fully responsive — works on mobile too
