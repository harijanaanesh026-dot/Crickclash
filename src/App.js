import React, { useState } from 'react';
import './App.css';

export default function App() {
  const [tab, setTab] = useState('home');
  const [posts, setPosts] = useState([
    { id: 1, type: 'help', text: 'Need blood donor B+ in Kurnool Govt Hospital urgent 🙏', user: 'Ravi', time: '10m', likes: 5, location: 'Kurnool' },
    { id: 2, type: 'sell', text: 'Selling my cycle - Rs 3000, good condition. Kurnool old city', user: 'You', time: '1h', likes: 2, location: 'Old City' },
    { id: 3, type: 'event', text: 'Free tuition for 10th students this Sunday at Library', user: 'Sneha', time: '2h', likes: 12, location: 'Library' },
  ]);
  const [text, setText] = useState('');
  const [type, setType] = useState('help');

  const addPost = () => {
    if (!text.trim()) return;
    setPosts([{ id: Date.now(), type, text, user: 'You', time: 'now', likes: 0, location: 'Kurnool' }, ...posts]);
    setText('');
    alert('Posted to your Local Wall! 📍');
  };

  const filtered = tab === 'home' ? posts : posts.filter(p => p.type === tab);

  return (
    <div className="app">
      <div className="header">
        <div><b>📍 Padosi</b><br/><small>Kurnool • Your Local Wall</small></div>
        <div className="header-actions"><span>🔔</span><span>🔗 Share</span></div>
      </div>

      {/* CREATE */}
      <div className="card create">
        <div className="type-row">
          <button className={type === 'help' ? 'on' : ''} onClick={() => setType('help')}>🆘 Help</button>
          <button className={type === 'sell' ? 'on' : ''} onClick={() => setType('sell')}>🛒 Sell/Buy</button>
          <button className={type === 'event' ? 'on' : ''} onClick={() => setType('event')}>📅 Event</button>
          <button className={type === 'question' ? 'on' : ''} onClick={() => setType('question')}>❓ Ask</button>
        </div>
        <textarea value={text} onChange={e => setText(e.target.value)} placeholder={
          type === 'help' ? 'Ex: Need plumber, blood donor, lift...' :
          type === 'sell' ? 'Ex: Selling phone, books, cycle...' :
          type === 'event' ? 'Ex: Free class, temple event, cricket match...' :
          'Ask anything locally, anonymous also allowed...'
        } />
        <button className="post-btn" onClick={addPost}>Post to Local Wall →</button>
        <div className="hint">🎁 Others can Leave Something on your post - offer help, message, location</div>
      </div>

      {/* TABS */}
      <div className="tabs">
        <button className={tab === 'home' ? 'active' : ''} onClick={() => setTab('home')}>All</button>
        <button className={tab === 'help' ? 'active' : ''} onClick={() => setTab('help')}>🆘 Help</button>
        <button className={tab === 'sell' ? 'active' : ''} onClick={() => setTab('sell')}>🛒 Sell</button>
        <button className={tab === 'event' ? 'active' : ''} onClick={() => setTab('event')}>📅 Events</button>
        <button className={tab === 'question' ? 'active' : ''} onClick={() => setTab('question')}>❓ Ask</button>
      </div>

      {/* FEED */}
      <div className="feed">
        {filtered.map(p => (
          <div key={p.id} className="card post">
            <div className="post-top">
              <span className={`badge ${p.type}`}>{p.type === 'help' ? '🆘 HELP' : p.type === 'sell' ? '🛒 SELL' : p.type === 'event' ? '📅 EVENT' : '❓ ASK'}</span>
              <span className="time">{p.time} • {p.location}</span>
            </div>
            <p className="post-text">{p.text}</p>
            <small>by {p.user}</small>
            <div className="actions">
              <button onClick={() => setPosts(posts.map(x => x.id === p.id ? { ...x, likes: x.likes + 1 } : x))}>❤️ Helpful ({p.likes})</button>
              <button onClick={() => alert('Message ' + p.user)}>💬 Offer Help</button>
              <button onClick={() => alert('Reported, safety team will check')}>🛡️</button>
            </div>
            <div className="comment-box">
              <input placeholder="Leave something... ex: I can help, contact me, location..." onKeyDown={e => { if (e.key === 'Enter') { alert('Your help offered!'); e.target.value = ''; } }} />
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <h4 style={{ margin: 0 }}>✨ Why this app is useful for you in Kurnool?</h4>
        <ul style={{ fontSize: 13, lineHeight: '22px' }}>
          <li>🆘 Emergency Help - blood, plumber, electrician in 5 mins</li>
          <li>🛒 Sell old books, cycle, phone - local people only, no delivery tension</li>
          <li>📅 Free tuition, temple events, cricket matches - miss avvavu</li>
          <li>❓ Ask local doubts anonymously - best college? best doctor?</li>
          <li>🔔 Live Activity - mee area lo em jaruguthundo instant ga</li>
          <li>🛡️ Safety - Report, Block, Spam protection, no fake news</li>
        </ul>
      </div>

      <div className="bottom">
        <button className={tab === 'home' ? 'active' : ''} onClick={() => setTab('home')}>🧱<br/>Wall</button>
        <button onClick={() => alert('Kurnool lo 24 people online')}>🔎<br/>Near</button>
        <button onClick={() => alert('3 new helps in your area')}>🔔<br/>Alerts</button>
        <button>👤<br/>You</button>
      </div>
    </div>
  );
  }
