import { useState, useEffect, useRef, useCallback } from 'react';

const API = process.env.REACT_APP_API_URL || '';

// ── API helpers ───────────────────────────────────────────────────────────────
const api = {
  getSentence: (diff) => fetch(`${API}/api/sentence?difficulty=${diff}`).then(r => r.json()),
  saveResult:  (data)  => fetch(`${API}/api/result`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data) }).then(r => r.json()),
  getLeaderboard: ()   => fetch(`${API}/api/leaderboard`).then(r => r.json()),
  clearLeaderboard: () => fetch(`${API}/api/leaderboard`, { method:'DELETE' }).then(r => r.json()),
};

// ── WPM / Accuracy logic (ported from TypingEngine.java) ─────────────────────
function calcWPM(charsTyped, elapsedSecs) {
  const mins = elapsedSecs / 60;
  if (mins <= 0) return 0;
  return Math.round((charsTyped / 5) / mins);
}
function calcAccuracy(typed, target) {
  if (!typed.length) return 100;
  let correct = 0;
  for (let i = 0; i < Math.min(typed.length, target.length); i++)
    if (typed[i] === target[i]) correct++;
  return parseFloat(((correct / typed.length) * 100).toFixed(1));
}
function getRating(wpm) {
  if (wpm >= 80) return { label: 'Outstanding! 🔥', color: '#f97316' };
  if (wpm >= 60) return { label: 'Excellent! ⚡',   color: '#facc15' };
  if (wpm >= 40) return { label: 'Good job! 👍',    color: '#22c55e' };
  if (wpm >= 20) return { label: 'Keep going! 💪',  color: '#6366f1' };
  return { label: 'Practice more! 🎯', color: '#888' };
}

// ── Shared UI components ──────────────────────────────────────────────────────
const Btn = ({ children, variant = 'primary', onClick, disabled, style }) => {
  const styles = {
    primary:   { background: '#6366f1', color: '#fff' },
    secondary: { background: '#222', color: '#ccc', border: '1px solid #333' },
    danger:    { background: '#7f1d1d', color: '#fca5a5', border: '1px solid #991b1b' },
  };
  return (
    <button onClick={onClick} disabled={disabled} style={{
      padding: '10px 24px', borderRadius: 8, fontWeight: 600, fontSize: 14,
      transition: 'opacity .15s, transform .1s', opacity: disabled ? .5 : 1,
      ...styles[variant], ...style
    }}>{children}</button>
  );
};

const StatCard = ({ label, value, color }) => (
  <div style={{ background: '#1a1a1a', border: '1px solid #2e2e2e', borderRadius: 12,
    padding: '20px 16px', textAlign: 'center', flex: 1 }}>
    <div style={{ fontSize: 11, color: '#888', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 }}>{label}</div>
    <div style={{ fontSize: 32, fontWeight: 700, color: color || '#f5f5f5', fontFamily: "'JetBrains Mono', monospace" }}>{value}</div>
  </div>
);

// ── SCREEN: Menu ─────────────────────────────────────────────────────────────
function MenuScreen({ onStart, onLeaderboard }) {
  const [name, setName] = useState('');
  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', padding:20 }}>
      <div style={{ background:'#1a1a1a', border:'1px solid #2e2e2e', borderRadius:20,
        padding:'48px 40px', width:'100%', maxWidth:400, display:'flex', flexDirection:'column', alignItems:'center', gap:24 }}>

        {/* Logo */}
        <div style={{ textAlign:'center' }}>
          <div style={{ fontSize:40, marginBottom:8 }}>⌨️</div>
          <h1 style={{ fontSize:26, fontWeight:700, color:'#f5f5f5' }}>Typing Speed Tester</h1>
          <p style={{ color:'#888', fontSize:14, marginTop:6 }}>Test and improve your typing speed</p>
        </div>

        {/* Name input */}
        <div style={{ width:'100%' }}>
          <label style={{ fontSize:13, color:'#aaa', display:'block', marginBottom:6 }}>Your Name</label>
          <input value={name} onChange={e => setName(e.target.value)}
            placeholder="Enter your name..."
            style={{ width:'100%', padding:'12px 16px', borderRadius:8, border:'1.5px solid #6366f1',
              background:'#111', color:'#f5f5f5', fontSize:15 }}
          />
        </div>

        <div style={{ width:'100%', display:'flex', flexDirection:'column', gap:10 }}>
          <Btn onClick={() => onStart(name.trim() || 'Player')} style={{ width:'100%', padding:'13px 0', fontSize:16 }}>
            Start Typing
          </Btn>
          <Btn variant="secondary" onClick={onLeaderboard} style={{ width:'100%' }}>
            🏆 Leaderboard
          </Btn>
        </div>
      </div>
    </div>
  );
}

// ── SCREEN: Typing Test ──────────────────────────────────────────────────────
function TypingScreen({ playerName, onResult, onMenu }) {
  const [difficulty, setDifficulty]   = useState('MEDIUM');
  const [sentence,   setSentence]     = useState('');
  const [typed,      setTyped]        = useState('');
  const [started,    setStarted]      = useState(false);
  const [elapsed,    setElapsed]      = useState(0);
  const [loading,    setLoading]      = useState(false);

  const startRef   = useRef(null);
  const timerRef   = useRef(null);
  const inputRef   = useRef(null);

  const loadSentence = useCallback(async (diff) => {
    setLoading(true);
    const data = await api.getSentence(diff);
    setSentence(data.sentence);
    setTyped('');
    setStarted(false);
    setElapsed(0);
    clearInterval(timerRef.current);
    setLoading(false);
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  useEffect(() => { loadSentence(difficulty); }, [difficulty]);
  useEffect(() => () => clearInterval(timerRef.current), []);

  const handleInput = async (e) => {
    const val = e.target.value;
    if (val.length > sentence.length) return;

    if (!started && val.length === 1) {
      setStarted(true);
      startRef.current = Date.now();
      timerRef.current = setInterval(() => {
        setElapsed((Date.now() - startRef.current) / 1000);
      }, 100);
    }
    setTyped(val);

    // Test complete
    if (val.length >= sentence.length) {
      clearInterval(timerRef.current);
      const finalElapsed = (Date.now() - startRef.current) / 1000;
      setElapsed(finalElapsed);

      const result = await api.saveResult({
        playerName, typed: val, target: sentence,
        elapsedSeconds: finalElapsed, difficulty
      });
      setTimeout(() => onResult(result), 300);
    }
  };

  const wpm = started ? calcWPM(typed.length, elapsed) : 0;
  const acc = started ? calcAccuracy(typed, sentence)  : 100;

  // Render sentence with character colouring
  const renderSentence = () => {
    if (!sentence) return null;
    return sentence.split('').map((char, i) => {
      let color = '#555';
      let bg    = 'transparent';
      if (i < typed.length) {
        color = typed[i] === char ? '#22c55e' : '#ef4444';
        if (typed[i] !== char) bg = 'rgba(239,68,68,0.15)';
      } else if (i === typed.length) {
        color = '#f5f5f5';
        bg    = '#6366f1';
      }
      return (
        <span key={i} style={{ color, background:bg, borderRadius:2,
          transition:'color .05s', fontFamily:"'JetBrains Mono',monospace" }}>
          {char}
        </span>
      );
    });
  };

  return (
    <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column', padding:'24px 20px', maxWidth:820, margin:'0 auto' }}>

      {/* Top bar */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:24 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <span style={{ fontSize:20 }}>⌨️</span>
          <span style={{ fontWeight:700, fontSize:18 }}>Typing Speed Tester</span>
        </div>
        <div style={{ display:'flex', gap:10, alignItems:'center' }}>
          <select value={difficulty} onChange={e => setDifficulty(e.target.value)}
            style={{ padding:'7px 12px', borderRadius:8, border:'1px solid #333',
              background:'#1a1a1a', color:'#ccc', fontSize:13, cursor:'pointer' }}>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>
          <Btn variant="secondary" onClick={onMenu} style={{ padding:'7px 16px' }}>Menu</Btn>
        </div>
      </div>

      {/* Stats row */}
      <div style={{ display:'flex', gap:12, marginBottom:20 }}>
        <StatCard label="WPM"      value={wpm}               color="#6366f1" />
        <StatCard label="Accuracy" value={`${acc}%`}         color="#22c55e" />
        <StatCard label="Time"     value={`${elapsed.toFixed(1)}s`} color="#facc15" />
      </div>

      {/* Sentence display */}
      <div style={{ background:'#1a1a1a', border:'1px solid #2e2e2e', borderRadius:12,
        padding:'28px 24px', marginBottom:16, fontSize:20, lineHeight:1.8,
        letterSpacing: '0.02em', minHeight:90 }}>
        {loading ? <span style={{ color:'#555' }}>Loading...</span> : renderSentence()}
      </div>

      {/* Input */}
      <input ref={inputRef} value={typed} onChange={handleInput}
        disabled={loading}
        placeholder={started ? '' : 'Start typing here...'}
        style={{ width:'100%', padding:'16px 20px', borderRadius:12,
          border: `2px solid ${started ? '#6366f1' : '#2e2e2e'}`,
          background:'#1a1a1a', color:'#f5f5f5', fontSize:16,
          fontFamily:"'JetBrains Mono',monospace", transition:'border .2s',
          marginBottom:16 }}
      />

      {/* Progress bar */}
      <div style={{ height:4, background:'#222', borderRadius:2, marginBottom:20, overflow:'hidden' }}>
        <div style={{ height:'100%', width: `${sentence ? (typed.length/sentence.length)*100 : 0}%`,
          background:'#6366f1', borderRadius:2, transition:'width .1s' }} />
      </div>

      {/* Controls */}
      <div style={{ display:'flex', gap:10 }}>
        <Btn onClick={() => loadSentence(difficulty)}>↺ New Test</Btn>
        {!started && <p style={{ color:'#555', fontSize:13, alignSelf:'center', marginLeft:8 }}>
          Start typing to begin the timer
        </p>}
      </div>
    </div>
  );
}

// ── SCREEN: Result ───────────────────────────────────────────────────────────
function ResultScreen({ result, onRetry, onLeaderboard, onMenu }) {
  const rating = getRating(result.wpm);
  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', padding:20 }}>
      <div style={{ background:'#1a1a1a', border:'1px solid #2e2e2e', borderRadius:20,
        padding:'40px 36px', width:'100%', maxWidth:480, textAlign:'center' }}>

        <div style={{ fontSize:48, marginBottom:12 }}>🎉</div>
        <h2 style={{ fontSize:24, fontWeight:700, marginBottom:4 }}>Test Complete!</h2>
        <p style={{ color: rating.color, fontWeight:600, fontSize:16, marginBottom:28 }}>{rating.label}</p>

        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:28 }}>
          <StatCard label="WPM"       value={result.wpm}                  color="#6366f1" />
          <StatCard label="Accuracy"  value={`${result.accuracy}%`}       color="#22c55e" />
          <StatCard label="Time"      value={`${result.timeTaken}s`}      color="#facc15" />
          <StatCard label="Errors"    value={result.errorCount}           color="#ef4444" />
        </div>

        <div style={{ background:'#111', borderRadius:10, padding:'10px 16px', marginBottom:24,
          display:'flex', justifyContent:'space-between', fontSize:13 }}>
          <span style={{ color:'#888' }}>Player: <span style={{ color:'#f5f5f5' }}>{result.playerName}</span></span>
          <span style={{ color:'#888' }}>Difficulty: <span style={{ color:'#f5f5f5' }}>{result.difficulty}</span></span>
        </div>

        <div style={{ display:'flex', gap:10, justifyContent:'center', flexWrap:'wrap' }}>
          <Btn onClick={onRetry}>↺ Try Again</Btn>
          <Btn variant="secondary" onClick={onLeaderboard}>🏆 Leaderboard</Btn>
          <Btn variant="secondary" onClick={onMenu}>🏠 Menu</Btn>
        </div>
      </div>
    </div>
  );
}

// ── SCREEN: Leaderboard ──────────────────────────────────────────────────────
function LeaderboardScreen({ onBack }) {
  const [scores,  setScores]  = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const data = await api.getLeaderboard();
    setScores(data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const clear = async () => {
    if (!window.confirm('Clear all scores?')) return;
    await api.clearLeaderboard();
    load();
  };

  const medal = (i) => ['🥇','🥈','🥉'][i] || `#${i+1}`;
  const diffColor = (d) => ({ EASY:'#22c55e', MEDIUM:'#facc15', HARD:'#ef4444' }[d] || '#888');

  return (
    <div style={{ minHeight:'100vh', padding:'28px 20px', maxWidth:820, margin:'0 auto' }}>

      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:28 }}>
        <div>
          <h2 style={{ fontSize:24, fontWeight:700 }}>🏆 Leaderboard</h2>
          <p style={{ color:'#888', fontSize:13, marginTop:4 }}>Top scores sorted by WPM</p>
        </div>
        <div style={{ display:'flex', gap:10 }}>
          <Btn variant="secondary" onClick={load}    style={{ padding:'8px 16px' }}>Refresh</Btn>
          <Btn variant="danger"    onClick={clear}   style={{ padding:'8px 16px' }}>Clear</Btn>
          <Btn variant="secondary" onClick={onBack}  style={{ padding:'8px 16px' }}>← Back</Btn>
        </div>
      </div>

      {loading ? (
        <p style={{ color:'#555', textAlign:'center', marginTop:60 }}>Loading scores...</p>
      ) : scores.length === 0 ? (
        <div style={{ textAlign:'center', marginTop:80 }}>
          <div style={{ fontSize:48, marginBottom:12 }}>📭</div>
          <p style={{ color:'#555' }}>No scores yet. Be the first!</p>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
          {scores.map((s, i) => (
            <div key={s.id} style={{ background:'#1a1a1a', border:`1px solid ${i < 3 ? '#3f3f5f' : '#222'}`,
              borderRadius:12, padding:'14px 20px', display:'flex', alignItems:'center', gap:16 }}>

              <span style={{ fontSize:20, minWidth:32, textAlign:'center' }}>{medal(i)}</span>

              <div style={{ flex:1 }}>
                <div style={{ fontWeight:600 }}>{s.playerName}</div>
                <div style={{ fontSize:12, color:'#666', marginTop:2 }}>{s.date}</div>
              </div>

              <div style={{ display:'flex', gap:20, alignItems:'center' }}>
                <div style={{ textAlign:'center' }}>
                  <div style={{ fontSize:22, fontWeight:700, color:'#6366f1',
                    fontFamily:"'JetBrains Mono',monospace" }}>{s.wpm}</div>
                  <div style={{ fontSize:11, color:'#666' }}>WPM</div>
                </div>
                <div style={{ textAlign:'center' }}>
                  <div style={{ fontSize:16, fontWeight:600, color:'#22c55e' }}>{s.accuracy}%</div>
                  <div style={{ fontSize:11, color:'#666' }}>Accuracy</div>
                </div>
                <div style={{ textAlign:'center' }}>
                  <div style={{ fontSize:14, fontWeight:500, color:diffColor(s.difficulty) }}>{s.difficulty}</div>
                  <div style={{ fontSize:11, color:'#666' }}>Difficulty</div>
                </div>
                <div style={{ textAlign:'center' }}>
                  <div style={{ fontSize:14, color:'#888' }}>{s.timeTaken}s</div>
                  <div style={{ fontSize:11, color:'#666' }}>Time</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Root App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [screen,      setScreen]      = useState('menu');     // menu | test | result | leaderboard
  const [playerName,  setPlayerName]  = useState('Player');
  const [lastResult,  setLastResult]  = useState(null);

  const goMenu        = () => setScreen('menu');
  const goLeaderboard = () => setScreen('leaderboard');

  const handleStart = (name) => {
    setPlayerName(name);
    setScreen('test');
  };

  const handleResult = (result) => {
    setLastResult(result);
    setScreen('result');
  };

  if (screen === 'menu')        return <MenuScreen      onStart={handleStart} onLeaderboard={goLeaderboard} />;
  if (screen === 'test')        return <TypingScreen    playerName={playerName} onResult={handleResult} onMenu={goMenu} />;
  if (screen === 'result')      return <ResultScreen    result={lastResult} onRetry={() => setScreen('test')} onLeaderboard={goLeaderboard} onMenu={goMenu} />;
  if (screen === 'leaderboard') return <LeaderboardScreen onBack={() => setScreen(lastResult ? 'result' : 'menu')} />;
  return null;
}
