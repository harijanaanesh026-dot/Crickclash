import React, { useState } from 'react';
import './App.css';

export default function App() {
  const [tab, setTab] = useState('wall'); // wall, discover, activity, profile
  const [posts, setPosts] = useState([]);
  const [text, setText] = useState('');
  const [type, setType] = useState('text');
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([{ id: 1, name: 'Aarav' }]);
  const [notifications, setNotifications] = useState(['Welcome to Padosi Wall 🧱']);

  const addPost = () => {
    if (!text.trim()) return;
    setPosts([{ id: Date.now(), type, content: text, time: 'now', likes: 0, pinned: false }, ...posts]);
    setText('');
  };

  return (
    <div className="app">
      {/* HEADER */}
      <div className="header">
        <h2>🧱 Padosi Wall</h2>
        <button onClick={() => { navigator.clipboard.writeText('padosi.app/wall/you'); alert('Link copied!'); }}>🔗</button>
      </div>

      {/* CONTENT */}
      <div className="content">
        {tab === 'wall' && (
          <>
            <div className="create-card">
              <select value={type} onChange={e => setType(e.target.value)}>
                <option value="text">Text</option>
                <option value="photo">Photo</option>
                <option value="video">Video</option>
                <option value="music">Song</option>
                <option value="question">Question</option>
                <option value="poll">Poll</option>
              </select>
              <textarea placeholder={`What's on your Wall? (${type})`} value={text} onChange={e => setText(e.target.value)} />
              <button className="primary" onClick={addPost}>Add to Wall</button>
              <small>✨ Daily Drop - one quick post per day</small>
            </div>

            <div className="create-card" style={{ border: '1.5px dashed #ff7a7a' }}>
              <b>🎁 Leave Something</b>
              <p style={{ fontSize: 12, color: '#666' }}>Friends can leave message, photo, song, memory, question on your Wall</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => setNotifications([`Aarav left a message on your Wall`, ...notifications])}>Test Drop</button>
                <button>Test Anonymous Drop</button>
              </div>
            </div>

            {posts.length === 0 ? (
              <div className="empty"><h3>Your Wall is empty</h3><p>Start with your first post 🧱</p></div>
            ) : posts.map(p => (
              <div key={p.id} className="post-card">
                <div className="post-head"><span>{p.type.toUpperCase()}</span><span>{p.time}</span></div>
                <p>{p.content}</p>
                <div className="post-actions"><button onClick={() => setPosts(posts.map(x => x.id === p.id ? { ...x, likes: x.likes + 1 } : x))}>❤️ {p.likes}</button><button>💬 Comment</button><button>📌 Pin</button></div>
              </div>
            ))}
          </>
        )}

        {tab === 'discover' && (
          <>
            <input className="search" placeholder="🔎 Find people, Walls, interests..." />
            <div className="list-card"><b>Sneha</b><small>@sneha.wall • Music</small><button>Connect</button></div>
            <div className="list-card"><b>Vikram</b><small>@vikram • Trips</small><button>Connect</button></div>
            <div className="list-card"><b>Goa Trip 2025</b><small>👥 Shared Wall - Multiple people → one Wall</small><button>Join</button></div>
          </>
        )}

        {tab === 'activity' && (
          <>
            <h4>🔔 Live Activity</h4>
            {notifications.map((n, i) => <div key={i} className="list-card">{n}</div>)}
            <h4 style={{ marginTop: 16 }}>📸 Memories</h4>
            <div className="list-card">On this day - No memories yet</div>
            <h4>🏆 Weekly Highlights</h4>
            <div className="list-card">No appearance ranking. Only interesting Walls.</div>
          </>
        )}

        {tab === 'profile' && (
          <>
            <div className="profile-card">
              <img src="https://i.pravatar.cc/150?img=68" alt="you" />
              <h3>You</h3><p>@your_wall</p><p>My life on my Wall 🧱</p>
              <p><b>Interests:</b> Music, Trips, Memories</p>
            </div>
            <div className="list-card"><b>🎨 Customization</b><p>Themes, Backgrounds, Layouts, Music, Pinned memories</p></div>
            <div className="list-card"><b>🔗 Share My Wall</b><p>padosi.app/wall/your_wall - Visitors can connect</p></div>
            <div className="list-card"><b>🔒 Privacy</b><p>Public / Friends only / Selected people / Block / Report</p></div>
            <div className="list-card"><b>🛡️ Safety</b><p>Report content, Block users, Spam protection, Abuse prevention</p></div>
            <div className="list-card"><b>👥 Friends ({friends.length})</b>{requests.map(r => <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between' }}>{r.name}<button onClick={() => { setFriends([...friends, r]); setRequests(requests.filter(x => x.id !== r.id)); }}>Accept</button></div>)}</div>
          </>
        )}
      </div>

      {/* BOTTOM NAV - Real app like */}
      <div className="bottom-nav">
        <button className={tab === 'wall' ? 'active' : ''} onClick={() => setTab('wall')}>🧱<br/>Wall</button>
        <button className={tab === 'discover' ? 'active' : ''} onClick={() => setTab('discover')}>🔎<br/>Discover</button>
        <button className={tab === 'activity' ? 'active' : ''} onClick={() => setTab('activity')}>🔔<br/>Activity</button>
        <button className={tab === 'profile' ? 'active' : ''} onClick={() => setTab('profile')}>👤<br/>Profile</button>
      </div>
    </div>
  );
                                                   }
