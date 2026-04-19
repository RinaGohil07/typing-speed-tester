const express = require('express');
const cors    = require('cors');
const fs      = require('fs');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 5000;
const SCORES_FILE = path.join(__dirname, 'data', 'scores.json');

app.use(cors());
app.use(express.json());

// ── Ensure data directory exists ─────────────────────────────────────────────
if (!fs.existsSync(path.join(__dirname, 'data'))) {
  fs.mkdirSync(path.join(__dirname, 'data'));
}
if (!fs.existsSync(SCORES_FILE)) {
  fs.writeFileSync(SCORES_FILE, JSON.stringify([]));
}

// ── SentenceBank (ported from SentenceBank.java) ─────────────────────────────
const SENTENCES = {
  EASY: [
    "The cat sat on the mat",
    "I love to eat pizza on Fridays",
    "The sun is bright and warm today",
    "She plays football every weekend",
    "Dogs are loyal and friendly animals",
    "He reads a book every night",
    "The sky is blue and clear",
    "We went to the park yesterday",
    "My phone is on the table",
    "Birds sing early in the morning"
  ],
  MEDIUM: [
    "The quick brown fox jumps over the lazy dog",
    "Learning to type fast requires daily practice and patience",
    "Java is an object oriented programming language used worldwide",
    "She decided to learn a new skill every single month",
    "The library was quiet except for the sound of turning pages",
    "He opened his laptop and started working on the project",
    "A healthy diet and regular exercise improve your energy levels",
    "The train arrived at the station exactly on schedule today",
    "Programming requires logical thinking and attention to detail",
    "She solved the math problem in less than two minutes"
  ],
  HARD: [
    "Polymorphism in Java allows objects of different classes to be treated as the same type through inheritance",
    "The algorithm uses a recursive approach to traverse the binary search tree and find the target value",
    "Encapsulation is the practice of hiding internal implementation details and exposing only necessary interfaces",
    "Multithreading enables concurrent execution of two or more parts of a program for maximum utilization of CPU",
    "The database query was optimized using indexed columns and a carefully designed entity relationship diagram",
    "Design patterns like Singleton and Observer provide reusable solutions to commonly occurring software problems",
    "Exception handling in Java uses try catch and finally blocks to manage runtime errors gracefully",
    "The frontend application communicates with the backend REST API using asynchronous HTTP requests and JSON",
    "Version control systems like Git allow multiple developers to collaborate on the same codebase efficiently",
    "The garbage collector in the JVM automatically manages memory by reclaiming objects no longer referenced"
  ]
};

// ── TypingEngine logic (ported from TypingEngine.java) ────────────────────────
function calculateWPM(charsTyped, elapsedSeconds) {
  const minutes = elapsedSeconds / 60.0;
  if (minutes <= 0) return 0;
  return Math.round((charsTyped / 5.0) / minutes);
}

function calculateAccuracy(typed, target) {
  if (!typed.length) return 100.0;
  let correct = 0;
  const len = Math.min(typed.length, target.length);
  for (let i = 0; i < len; i++) {
    if (typed[i] === target[i]) correct++;
  }
  return parseFloat(((correct / typed.length) * 100).toFixed(1));
}

function countErrors(typed, target) {
  let errors = 0;
  const len = Math.min(typed.length, target.length);
  for (let i = 0; i < len; i++) {
    if (typed[i] !== target[i]) errors++;
  }
  return errors;
}

// ── ScoreManager logic (ported from ScoreManager.java) ───────────────────────
function readScores() {
  try {
    return JSON.parse(fs.readFileSync(SCORES_FILE, 'utf8'));
  } catch { return []; }
}

function writeScores(scores) {
  fs.writeFileSync(SCORES_FILE, JSON.stringify(scores, null, 2));
}

// ── REST API Routes ───────────────────────────────────────────────────────────

// GET /api/sentence?difficulty=MEDIUM
app.get('/api/sentence', (req, res) => {
  const diff = (req.query.difficulty || 'MEDIUM').toUpperCase();
  const bank = SENTENCES[diff] || SENTENCES.MEDIUM;
  const sentence = bank[Math.floor(Math.random() * bank.length)];
  res.json({ sentence, difficulty: diff });
});

// POST /api/result  — save a completed test result
// Body: { playerName, typed, target, elapsedSeconds, difficulty }
app.post('/api/result', (req, res) => {
  const { playerName, typed, target, elapsedSeconds, difficulty } = req.body;
  if (!typed || !target || !elapsedSeconds) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  const wpm      = calculateWPM(typed.length, elapsedSeconds);
  const accuracy = calculateAccuracy(typed, target);
  const errors   = countErrors(typed, target);
  const now      = new Date();
  const date     = `${now.getDate().toString().padStart(2,'0')}/${(now.getMonth()+1).toString().padStart(2,'0')}/${now.getFullYear()} ${now.getHours().toString().padStart(2,'0')}:${now.getMinutes().toString().padStart(2,'0')}`;

  const result = {
    id: Date.now(),
    playerName: playerName || 'Player',
    wpm,
    accuracy,
    timeTaken: parseFloat(elapsedSeconds.toFixed(1)),
    errorCount: errors,
    difficulty: difficulty || 'MEDIUM',
    date
  };

  const scores = readScores();
  scores.push(result);
  writeScores(scores);

  res.json(result);
});

// GET /api/leaderboard?limit=20
app.get('/api/leaderboard', (req, res) => {
  const limit  = parseInt(req.query.limit) || 20;
  const scores = readScores();
  const sorted = scores.sort((a, b) => b.wpm - a.wpm).slice(0, limit);
  res.json(sorted);
});

// DELETE /api/leaderboard — clear all scores
app.delete('/api/leaderboard', (req, res) => {
  writeScores([]);
  res.json({ message: 'Leaderboard cleared' });
});

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => console.log(`Typing Speed Tester API running on port ${PORT}`));
