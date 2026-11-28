import React, { useState } from 'react';
import './App.css';

export default function App() {
  const [posts, setPosts] = useState([
    { id: 1, type: 'help', text: 'Need B+ blood donor Kurnool Govt Hospital 🙏', user: 'Ravi', time: '10m', likes: 2, comments: [], pinned: false },
    { id: 2, type: 'sell', text: 'Selling cycle Rs 3000 - Old City Kurnool', user: 'You', time: '1h', likes: 0, comments: [], pinned: true },
  ]);
  const [text, setText] = useState('');
  const [type, setType] = useState('help');
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [showComments, setShowComments] = useState({});
  const [commentText, setCommentText] = useState({});
  const [blocked, setBlocked] = useState([]);
  const [notifications, setNotifications] = useState(['Welcome to Padosi 🧱']);
  const [myLink] = useState('padosi.app/wall/your_wall');

  const addPost = () => {
    if (!text.trim()) { alert('Text type chey'); return; }
    const newPost = { id: Date.now(), type, text, user: 'You', time: 'now', likes: 0, comments: [], pinned: false };
    setPosts([newPost, ...posts]);
    setText('');
    setNotifications([`You posted: ${text.slice(0,20)}...`, ...notifications]);
  };

  const likePost = (id) => setPosts(posts.map(p => p.id === id ? { ...p, likes: p.likes + 1 } : p));
  const pinPost = (id) => setPosts(posts.map(p => p.id === id ? { ...p, pinned: !p.pinned } : p));
  const deletePost = (id) => { if (window.confirm('Delete this post?')) setPosts(posts.filter(p => p.id !== id)); };
  const reportPost = (id) => alert(`Post ${id} reported. Safety team will review within 24h. 🛡️`);
  const blockUser = (user) => { setBlocked([...blocked, user]); setPosts(posts.filter(p => p.user !== user)); alert(user + ' blocked'); };
  const toggleComments = (id) => setShowComments({ ...showComments, [id]: !showComments[id] });
  const addComment = (id) => {
    const txt = commentText[id];
    if (!txt?.trim()) return;
    setPosts(posts.map(p => p.id === id ? { ...p, comments: [...p.comments, { text: txt, user: 'You' }] } : p));
    setCommentText({ ...commentText, [id]: '' });
  };
  const shareWall = () => { navigator.clipboard.writeText(myLink); alert('Link copied: ' + myLink + '\nVisitors can connect via link 🔗'); };
  const copyLink = (textToCopy) => { navigator.clipboard.writeText(textToCopy); alert('Copied!'); };

  const filtered = posts.filter(p => !blocked.includes(p.user))
    .filter(p => tab === 'all' || p.type === tab)
    .filter(p => p.text.toLowerCase().includes(search.toLowerCase()))
    .sort((a,b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  return (
    <div className="app">
      <div className="header">
        <b>🧱 PADOSI WALL</b>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={() => alert(notifications.join('\n'))}>🔔 {notifications.length}</button>
          <button onClick={shareWall}>🔗 Share</button>
        </div>
      </div>

      <div className="card">
        <div className="type-row">
          <button className={type === 'help' ? 'on' : ''} onClick={() => setType('help')}>🆘 Help</button>
          <button className={type === 'sell' ? 'on' : ''} onClick={() => setType('sell')}>🛒 Sell</button>
          <button className={type === 'event' ? 'on' : ''} onClick={() => setType('event')}>📅 Event</button>
          <button className={type === 'question' ? 'on' : ''} onClick={() => setType('question')}>❓ Ask</button>
        </div>
        <textarea value={text} onChange={e => setText(e.target.value)} placeholder={`Write ${type}...`} />
        <button className="main-btn" onClick={addPost}>Add to My Wall →</button>
        <div className="hint">🎁 Leave Something: Friends can leave message, photo, song on your post</div>
      </div>

      <div className="card"><input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔎 Search walls, help, sell..." className="search-input" /></div>

      <div className="tabs">
        <button className={tab === 'all' ? 'active' : ''} onClick={() => setTab('all')}>All</button>
        <button className={tab === 'help' ? 'active' : ''} onClick={() => setTab('help')}>🆘 Help</button>
        <button className={tab === 'sell' ? 'active' : ''} onClick={() => setTab('sell')}>🛒 Sell</button>
        <button className={tab === 'event' ? 'active' : ''} onClick={() => setTab('event')}>📅 Events</button>
        <button className={tab === 'question' ? 'active' : ''} onClick={() => setTab('question')}>❓ Ask</button>
      </div>

      {filtered.length === 0 ? <div className="card center">No posts found. Start posting!</div> : filtered.map(p => (
        <div key={p.id} className="card">
          <div className="post-top">
            <span className={`badge ${p.type}`}>{p.pinned ? '📌 ' : ''}{p.type.toUpperCase()}</span>
            <span className="time">{p.time} • {p.user}</span>
          </div>
          <p>{p.text}</p>
          <div className="actions">
            <button onClick={() => likePost(p.id)}>❤️ {p.likes}</button>
            <button onClick={() => toggleComments(p.id)}>💬 {p.comments.length}</button>
            <button onClick={() => pinPost(p.id)}>{p.pinned ? 'Unpin' : '📌 Pin'}</button>
            <button onClick={() => deletePost(p.id)}>🗑️</button>
          </div>
          <div className="actions" style={{ marginTop: 6 }}>
            <button onClick={() => reportPost(p.id)}>🛡️ Report</button>
            <button onClick={() => blockUser(p.user)}>🚫 Block {p.user}</button>
            <button onClick={() => copyLink(p.text)}>📋 Copy</button>
          </div>
          {showComments[p.id] && (
            <div className="comment-area">
              {p.comments.map((c, i) => <div key={i} className="comment"><b>{c.user}:</b> {c.text}</div>)}
              <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                <input value={commentText[p.id] || ''} onChange={e => setCommentText({ ...commentText, [p.id]: e.target.value })} placeholder="Leave something... message, help, location" style={{ flex: 1 }} />
                <button onClick={() => addComment(p.id)}>Send</button>
              </div>
            </div>
          )}
        </div>
      ))}

      <div className="card"><b>👤 Profile:</b> You @your_wall<br/><button onClick={() => alert('Edit profile - Coming soon')}>Edit Profile</button> <button onClick={() => alert('Customization: Theme, BG, Layout, Music, Pinned memories')}>🎨 Customize</button></div>
      <div className="card"><b>🔗 Share My Wall:</b> {myLink}<br/><button onClick={shareWall}>Copy Link</button> <button onClick={() => alert('Visitors can connect via link - setting ON')}>Visitors can connect: ON</button></div>
      <div className="card"><b>🔔 Live Activity:</b><br/>{notifications.map((n,i) => <div key={i}>• {n}</div>)}<button onClick={() => setNotifications([])} style={{ marginTop: 6 }}>Clear All</button></div>
      <div className="card"><b>🛡️ Safety:</b> Blocked: {blocked.join(', ') || 'None'}<br/><button onClick={() => setBlocked([])}>Unblock All</button> <button onClick={() => alert('Spam protection: ON, Abuse prevention: ON, Anonymous drop privacy: ON')}>Privacy Settings</button></div>
      <div className="card"><b>🏆 Weekly Highlights:</b> Best walls, no appearance ranking. <button onClick={() => alert('Goa Trip wall is top this week!')}>View Highlights</button></div>

      <div style={{ height: 20 }}></div>
    </div>
  );
  }
