import React, { useState, useEffect, useRef } from 'react';
import './App.css';

// --- FAKE SEED USERS (Discover kosam) ---
const SEED_USERS = [
  { id: 'u1', username: 'anesh.hq', name: 'Anesh', bio: 'Live Real. Share Real.', avatar: '😎', followers: 120 },
  { id: 'u2', username: 'priya.real', name: 'Priya', bio: 'Daily moments ✨', avatar: '🌸', followers: 89 },
  { id: 'u3', username: 'kiran_07', name: 'Kiran', bio: 'Cricket + Real life', avatar: '🏏', followers: 210 },
  { id: 'u4', username: 'sana.love', name: 'Sana', bio: 'Reels lover 🎬', avatar: '💜', followers: 156 },
  { id: 'u5', username: 'rohit_kurnool', name: 'Rohit', bio: 'Kurnool boy', avatar: '🔥', followers: 98 },
];

function App() {
  const [tab, setTab] = useState('home');
  const [me] = useState(SEED_USERS[0]);
  const [posts, setPosts] = useState(() => JSON.parse(localStorage.getItem('real_posts') || '[]'));
  const [friends, setFriends] = useState(() => JSON.parse(localStorage.getItem('real_friends') || '["u2"]'));
  const [requests, setRequests] = useState([{ id: 'u3', from: 'u3' }, { id: 'u4', from: 'u4' }]);
  const [search, setSearch] = useState('');
  const [commentText, setCommentText] = useState({});
  const [replyText, setReplyText] = useState({});
  const [caption, setCaption] = useState('');
  const [captureType, setCaptureType] = useState('REAL'); // REAL or REELS
  const [photo, setPhoto] = useState(null);
  const [memDate, setMemDate] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => { localStorage.setItem('real_posts', JSON.stringify(posts)); }, [posts]);
  useEffect(() => { localStorage.setItem('real_friends', JSON.stringify(friends)); }, [friends]);

  // --- 6. REACTIONS & COMMENTS ---
  const react = (postId, emoji) => {
    setPosts(posts.map(p => p.id === postId ? { ...p, reactions: { ...p.reactions, [emoji]: (p.reactions?.[emoji] || 0) + 1 } } : p));
  };
  const addComment = (postId) => {
    const txt = commentText[postId]; if (!txt) return;
    setPosts(posts.map(p => p.id === postId ? { ...p, comments: [...(p.comments || []), { id: Date.now(), user: me.username, text: txt, replies: [] }] } : p));
    setCommentText({ ...commentText, [postId]: '' });
  };
  const addReply = (postId, commentId) => {
    const txt = replyText[commentId]; if (!txt) return;
    setPosts(posts.map(p => p.id === postId ? { ...p, comments: p.comments.map(c => c.id === commentId ? { ...c, replies: [...c.replies, { user: me.username, text: txt }] } : c) } : p));
    setReplyText({ ...replyText, [commentId]: '' });
  };

  // --- CAPTURE - REAL WEB CAMERA ---
  const startCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = s; if (videoRef.current) videoRef.current.srcObject = s;
    } catch { alert('Camera permission ivvu'); }
  };
  const takePhoto = () => {
    const v = videoRef.current; if (!v) return;
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0); setPhoto(c.toDataURL('image/jpeg'));
    streamRef.current?.getTracks().forEach(t => t.stop());
  };
  const postNow = () => {
    if (!photo) return alert('Mundhu photo teesko');
    const newPost = { id: Date.now(), user: me.username, avatar: me.avatar, type: captureType, media: photo, caption, createdAt: new Date().toISOString(), reactions: {}, comments: [] };
    setPosts([newPost, ...posts]); setPhoto(null); setCaption(''); setTab('home'); alert(`${captureType} Posted! 🎉`);
  };

  // --- 7. FRIENDS & DISCOVER ---
  const sendRequest = (id) => { alert(`Friend request sent to @${SEED_USERS.find(u => u.id === id)?.username}`); };
  const acceptReq = (id) => { setFriends([...friends, id]); setRequests(requests.filter(r => r.id !== id)); };
  const rejectReq = (id) => setRequests(requests.filter(r => r.id !== id));
  const filteredUsers = SEED_USERS.filter(u => u.id !== me.id && u.username.toLowerCase().includes(search.toLowerCase()));

  // --- 8. MEMORIES ---
  const myMemories = posts.filter(p => p.user === me.username);
  const filteredMem = memDate ? myMemories.filter(p => p.createdAt.startsWith(memDate)) : myMemories;

  return (
    <div className="app">
      <div className="topbar"><b>REAL</b><span>Live Real. Share Real.</span></div>

      {/* HOME */}
      {tab === 'home' && <div className="feed">
        <div className="notif">🔔 It's REAL time! Capture your moment <b>01:45 left</b></div>
        <div className="notif reels-notif">🎬 It's REAL REELS time! Create your real video <b>01:20 left</b></div>
        {posts.length === 0 && <div className="empty">No posts yet.<br />Capture tab lo nee first REAL post chey! 👇</div>}
        {posts.map(p => (
          <div key={p.id} className="card">
            <div className="post-head"><span>{p.avatar} <b>@{p.user}</b></span><span className="time">{new Date(p.createdAt).toLocaleString()} • {p.type}</span></div>
            <img src={p.media} alt="real" className="post-img" />
            <p>{p.caption}</p>
            <div className="reactions">
              {['❤️', '🔥', '😂', '😮', '👏'].map(e => <button key={e} onClick={() => react(p.id, e)}>{e} {p.reactions?.[e] || 0}</button>)}
            </div>
            <div className="comments">
              {(p.comments || []).map(c => (
                <div key={c.id} className="comment"><b>@{c.user}:</b> {c.text}
                  {c.replies.map((r, i) => <div key={i} className="reply">↳ <b>@{r.user}:</b> {r.text}</div>)}
                  <div className="reply-box"><input placeholder="Reply..." value={replyText[c.id] || ''} onChange={e => setReplyText({ ...replyText, [c.id]: e.target.value })} /><button onClick={() => addReply(p.id, c.id)}>Reply</button></div>
                </div>
              ))}
            </div>
            <div className="comment-box"><input placeholder="Add comment..." value={commentText[p.id] || ''} onChange={e => setCommentText({ ...commentText, [p.id]: e.target.value })} /><button onClick={() => addComment(p.id)}>Post</button></div>
          </div>
        ))}
      </div>}

      {/* DISCOVER */}
      {tab === 'discover' && <div className="feed">
        <h2>🔍 Discover People</h2>
        <input className="search" placeholder="Search username..." value={search} onChange={e => setSearch(e.target.value)} />
        {filteredUsers.map(u => (
          <div key={u.id} className="card user-card"><span>{u.avatar} <b>@{u.username}</b><br /><small>{u.name} • {u.bio} • {u.followers} followers</small></span>
            {friends.includes(u.id) ? <span>✅ Friend</span> : <button onClick={() => sendRequest(u.id)}>+ Add</button>}
          </div>
        ))}
      </div>}

      {/* CAPTURE */}
      {tab === 'capture' && <div className="feed">
        <h2>📸 Capture - {captureType}</h2>
        <div className="toggle"><button className={captureType === 'REAL' ? 'active' : ''} onClick={() => setCaptureType('REAL')}>REAL Photo</button><button className={captureType === 'REELS' ? 'active' : ''} onClick={() => setCaptureType('REELS')}>REAL REELS</button></div>
        {!photo ? <><video ref={videoRef} autoPlay playsInline className="cam" /><button className="btn" onClick={startCamera}>📷 Open Camera</button><button className="btn" onClick={takePhoto}>📸 Take Photo</button><p className="hint">Gallery upload ledu - Live camera only!</p></>
          : <><img src={photo} alt="preview" className="cam" /><button className="btn secondary" onClick={() => setPhoto(null)}>Retake</button><input className="search" placeholder="Caption..." value={caption} onChange={e => setCaption(e.target.value)} /><button className="btn" onClick={postNow}>POST {captureType} 🚀</button></>}
      </div>}

      {/* FRIENDS */}
      {tab === 'friends' && <div className="feed">
        <h2>👥 Friends ({friends.length})</h2>
        <h3>Requests</h3>
        {requests.length === 0 && <p>No pending requests</p>}
        {requests.map(r => { const u = SEED_USERS.find(x => x.id === r.from); return <div key={r.id} className="card user-card"><span>{u.avatar} <b>@{u.username}</b></span><span><button onClick={() => acceptReq(r.id)}>Accept</button> <button className="danger" onClick={() => rejectReq(r.id)}>Reject</button></span></div>; })}
        <h3>My Friends</h3>
        {friends.map(fid => { const u = SEED_USERS.find(x => x.id === fid); return u ? <div key={fid} className="card user-card"><span>{u.avatar} <b>@{u.username}</b> • {u.name}</span><span>✅</span></div> : null; })}
      </div>}

      {/* PROFILE + MEMORIES */}
      {tab === 'profile' && <div className="feed">
        <div className="card profile"><div className="big-avatar">{me.avatar}</div><h2>@{me.username}</h2><p>{me.name} • {me.bio}</p><p>Friends: {friends.length} • Posts: {myMemories.length}</p><button>Edit Profile</button></div>
        <h2>📅 Memories</h2>
        <input type="date" className="search" value={memDate} onChange={e => setMemDate(e.target.value)} />
        <button className="btn secondary" onClick={() => setMemDate('')}>Show All</button>
        {filteredMem.length === 0 && <p className="empty">No memories for this date</p>}
        <div className="grid">{filteredMem.map(m => <div key={m.id} className="mem"><img src={m.media} alt="mem" /><small>{new Date(m.createdAt).toLocaleDateString()} • {m.type}</small><p>{m.caption}</p></div>)}</div>
      </div>}

      {/* V1 BOTTOM NAV */}
      <div className="bottomnav">
        {[
          ['home', '🏠 Home'], ['discover', '🔍 Discover'], ['capture', '📸 Capture'], ['friends', '👥 Friends'], ['profile', '👤 Profile']
        ].map(([k, label]) => <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{label}</button>)}
      </div>
    </div>
  );
}
export default App;
