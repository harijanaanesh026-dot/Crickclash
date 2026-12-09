import React, { useState, useEffect, useRef } from 'react';
import './App.css';

const SEED = [
  { id: 'me', username: 'anesh.hq', name: 'Anesh', bio: 'Live Real. Share Real. 🏏', avatar: '😎', isPublic: true },
  { id: 'u2', username: 'priya.real', name: 'Priya', bio: 'Daily moments ✨', avatar: '🌸', isPublic: true },
  { id: 'u3', username: 'kiran_07', name: 'Kiran', bio: 'Cricket + Real life', avatar: '🏏', isPublic: true },
  { id: 'u4', username: 'sana.love', name: 'Sana', bio: 'Reels lover 🎬', avatar: '💜', isPublic: false },
  { id: 'u5', username: 'rohit_kurnool', name: 'Rohit', bio: 'Kurnool boy', avatar: '🔥', isPublic: true },
];

const CHALLENGES = ['Show your breakfast 🍳', 'Show your sky right now ☁️', 'Show your work desk 💻', 'Show your smile 😊', 'Show your street 🚶'];

export default function App() {
  const [tab, setTab] = useState('home');
  const [me, setMe] = useState(SEED[0]);
  const [posts, setPosts] = useState(() => JSON.parse(localStorage.getItem('real_v1_posts') || '[]'));
  const [friends, setFriends] = useState(() => JSON.parse(localStorage.getItem('real_v1_friends') || '["u2"]'));
  const [requests, setRequests] = useState([{ id: 'r1', from: 'u3' }, { id: 'r2', from: 'u4' }]);
  const [search, setSearch] = useState('');
  const [comment, setComment] = useState({});
  const [reply, setReply] = useState({});
  const [caption, setCaption] = useState('');
  const [mode, setMode] = useState('REAL'); // REAL or REEL
  const [facing, setFacing] = useState('user'); // front / back
  const [photo, setPhoto] = useState(null);
  const [memDate, setMemDate] = useState('');
  const [edit, setEdit] = useState(false);
  const [timeLeft, setTimeLeft] = useState(120);
  const [windowOpen, setWindowOpen] = useState(true);
  const videoRef = useRef(null); const streamRef = useRef(null);

  const todayChallenge = CHALLENGES[new Date().getDate() % CHALLENGES.length];

  useEffect(() => { localStorage.setItem('real_v1_posts', JSON.stringify(posts)); }, [posts]);
  useEffect(() => { localStorage.setItem('real_v1_friends', JSON.stringify(friends)); }, [friends]);
  useEffect(() => {
    const t = setInterval(() => {
      setTimeLeft(p => {
        if (p <= 1) { setWindowOpen(false); return 0; }
        return p - 1;
      });
    }, 1000); return () => clearInterval(t);
  }, []);
  useEffect(() => {
    // 2. Daily Notification - Same time for everyone (10 AM)
    const now = new Date();
    if (now.getHours() === 10 && now.getMinutes() === 0) alert("🔔 It's REAL time! Capture your moment");
  }, []);

  // 6. Reactions & Comments
  const react = (id, e) => setPosts(posts.map(p => p.id === id ? { ...p, reactions: { ...p.reactions, [e]: (p.reactions?.[e] || 0) + 1 } } : p));
  const addComment = (id) => { const t = comment[id]; if (!t) return; setPosts(posts.map(p => p.id === id ? { ...p, comments: [...(p.comments || []), { id: Date.now(), user: me.username, text: t, replies: [] }] } : p)); setComment({ ...comment, [id]: '' }); };
  const addReply = (pid, cid) => { const t = reply[cid]; if (!t) return; setPosts(posts.map(p => p.id === pid ? { ...p, comments: p.comments.map(c => c.id === cid ? { ...c, replies: [...c.replies, { user: me.username, text: t }] } : c) } : p)); setReply({ ...reply, [cid]: '' }); };

  // 3 & 4. Camera - Front / Back
  const startCam = async () => {
    try {
      streamRef.current?.getTracks().forEach(t => t.stop());
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: false });
      streamRef.current = s; if (videoRef.current) videoRef.current.srcObject = s;
    } catch { alert('Camera permission ivvu'); }
  };
  useEffect(() => { if (tab === 'capture' && !photo) startCam(); }, [facing, tab]);
  const takePhoto = () => {
    const v = videoRef.current; if (!v || !v.videoWidth) return alert('Camera open avvaledu - Open Camera click chey');
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0); setPhoto(c.toDataURL('image/jpeg'));
    streamRef.current?.getTracks().forEach(t => t.stop());
  };
  const postNow = () => {
    if (!windowOpen) return alert('⏰ Posting window closed! Tomorrow try chey');
    if (!photo) return alert('Mundhu photo teesko');
    const np = { id: Date.now(), user: me.username, avatar: me.avatar, type: mode, media: photo, caption, challenge: todayChallenge, createdAt: new Date().toISOString(), reactions: {}, comments: [] };
    setPosts([np, ...posts]); setPhoto(null); setCaption(''); setTab('home'); alert(`${mode} Posted! 🎉`);
  };

  // 7. Friends
  const sendReq = (u) => alert(`Request sent to @${u.username}`);
  const accept = (id, from) => { setFriends([...friends, from]); setRequests(requests.filter(r => r.id !== id)); };
  const reject = (id) => setRequests(requests.filter(r => r.id !== id));
  const filtered = SEED.filter(u => u.id !== 'me' && u.username.toLowerCase().includes(search.toLowerCase()));

  // 8. Memories
  const myPosts = posts.filter(p => p.user === me.username);
  const memFiltered = memDate ? myPosts.filter(p => p.createdAt.startsWith(memDate)) : myPosts;
  const myReels = myPosts.filter(p => p.type === 'REEL');
  const myPhotos = myPosts.filter(p => p.type === 'REAL');

  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="app">
      <div className="topbar"><b>REAL</b><span>Live Real. Share Real.</span></div>

      {/* HOME - 5. Friends Feed */}
      {tab === 'home' && <div className="feed">
        <div className="notif">🔔 It's REAL time! Same time for everyone - 10 AM <br />{windowOpen ? <b>⏳ Window: {fmtTime(timeLeft)} left</b> : <b>❌ Window Closed - Tomorrow</b>}</div>
        <div className="notif reels">🎬 It's REAL REELS time! Record real video <br /><b>⏳ {fmtTime(timeLeft)} left - No editing / No filters</b></div>
        <div className="challenge">📌 Today's Challenge: <b>{todayChallenge}</b></div>
        {posts.length === 0 && <div className="empty">No posts yet.<br />Capture lo nee first REAL post chey! 👇</div>}
        {posts.map(p => (
          <div key={p.id} className="card">
            <div className="ph"><span>{p.avatar} <b>@{p.user}</b></span><span className="time">{new Date(p.createdAt).toLocaleString()} • {p.type}</span></div>
            <img src={p.media} alt="real" className="pimg" />
            <p><b>Challenge:</b> {p.challenge}</p><p>{p.caption}</p>
            <div className="reacts">{['❤️', '🔥', '😂', '😮', '👏'].map(e => <button key={e} onClick={() => react(p.id, e)}>{e} {p.reactions?.[e] || 0}</button>)}</div>
            {(p.comments || []).map(c => <div key={c.id} className="cmt"><b>@{c.user}:</b> {c.text}
              {c.replies.map((r, i) => <div key={i} className="rep">↳ <b>@{r.user}:</b> {r.text}</div>)}
              <div className="box"><input placeholder="Reply..." value={reply[c.id] || ''} onChange={e => setReply({ ...reply, [c.id]: e.target.value })} /><button onClick={() => addReply(p.id, c.id)}>Reply</button></div></div>)}
            <div className="box"><input placeholder="Add comment..." value={comment[p.id] || ''} onChange={e => setComment({ ...comment, [p.id]: e.target.value })} /><button onClick={() => addComment(p.id)}>Post</button></div>
          </div>
        ))}
      </div>}

      {/* DISCOVER */}
      {tab === 'discover' && <div className="feed"><h2>🔍 Discover Public Profiles</h2>
        <input className="search" placeholder="Search username..." value={search} onChange={e => setSearch(e.target.value)} />
        {filtered.filter(u => u.isPublic).map(u => <div key={u.id} className="card uc"><span>{u.avatar} <b>@{u.username}</b><br /><small>{u.name} • {u.bio}</small></span>{friends.includes(u.id) ? <span>✅ Friend</span> : <button onClick={() => sendReq(u)}>+ Add</button>}</div>)}
        <p className="hint">Private accounts Discover lo kanipinchavu</p></div>}

      {/* CAPTURE */}
      {tab === 'capture' && <div className="feed"><h2>📸 Capture</h2>
        <div className="toggle"><button className={mode === 'REAL' ? 'on' : ''} onClick={() => setMode('REAL')}>REAL Photo</button><button className={mode === 'REEL' ? 'on' : ''} onClick={() => setMode('REEL')}>REAL REEL</button></div>
        <div className="challenge">Today: {todayChallenge}</div>
        {!windowOpen && <div className="closed">⏰ Window Closed! Tomorrow 10 AM ki malli try chey</div>}
        {!photo ? <><video ref={videoRef} autoPlay playsInline className="cam" />
          <div className="row2"><button className="btn sec" onClick={() => setFacing(facing === 'user' ? 'environment' : 'user')}>🔄 Flip: {facing === 'user' ? 'Front' : 'Back'} Camera</button><button className="btn sec" onClick={startCam}>📷 Open Camera</button></div>
          <button className="btn" onClick={takePhoto}>📸 Take {mode === 'REAL' ? 'Photo' : 'Reel Frame'}</button>
          <p className="hint">No Filters • No Editing • No Gallery - Live Camera Only!</p></>
          : <><img src={photo} alt="preview" className="cam" /><button className="btn sec" onClick={() => { setPhoto(null); startCam(); }}>Retake</button><input className="search" placeholder="Caption..." value={caption} onChange={e => setCaption(e.target.value)} /><button className="btn" onClick={postNow}>POST {mode} 🚀</button></>}
      </div>}

      {/* FRIENDS */}
      {tab === 'friends' && <div className="feed"><h2>👥 Friends ({friends.length})</h2><h3>Requests</h3>
        {requests.length === 0 && <p>No pending requests</p>}
        {requests.map(r => { const u = SEED.find(x => x.id === r.from); return <div key={r.id} className="card uc"><span>{u.avatar} <b>@{u.username}</b></span><span><button onClick={() => accept(r.id, r.from)}>Accept</button> <button className="danger" onClick={() => reject(r.id)}>Reject</button></span></div>; })}
        <h3>My Friends</h3>{friends.map(fid => { const u = SEED.find(x => x.id === fid); return u ? <div key={fid} className="card uc"><span>{u.avatar} <b>@{u.username}</b> • {u.name}</span><span>✅</span></div> : null; })}</div>}

      {/* PROFILE + MEMORIES */}
      {tab === 'profile' && <div className="feed">
        <div className="card center">
          <label className="avatar-upload">{me.avatar}<input type="file" accept="image/*" hidden onChange={e => { const f = e.target.files[0]; if (f) { const r = new FileReader(); r.onload = () => setMe({ ...me, avatar: '📸' }); r.readAsDataURL(f); } }} /><small>Tap to change photo</small></label>
          {!edit ? <><h2>@{me.username}</h2><p>{me.name}</p><p>{me.bio}</p><p><b>Friends: {friends.length} • Photos: {myPhotos.length} • Reels: {myReels.length}</b></p><button onClick={() => setEdit(true)}>Edit Profile</button></>
            : <><input className="search" value={me.name} onChange={e => setMe({ ...me, name: e.target.value })} /><input className="search" value={me.username} onChange={e => setMe({ ...me, username: e.target.value })} /><input className="search" value={me.bio} onChange={e => setMe({ ...me, bio: e.target.value })} /><button onClick={() => setEdit(false)}>Save</button></>}
        </div>
        <h2>📅 Memories Calendar</h2>
        <input type="date" className="search" value={memDate} onChange={e => setMemDate(e.target.value)} />
        <button className="btn sec" onClick={() => setMemDate('')}>Show All Memories</button>
        <div className="grid">{memFiltered.map(m => <div key={m.id} className="mem"><img src={m.media} alt="mem" /><small>{new Date(m.createdAt).toLocaleDateString()} • {m.type}</small><p>{m.caption}</p></div>)}</div>
        {memFiltered.length === 0 && <p className="empty">No memories for this date</p>}
      </div>}

      <div className="bnav">{[['home', '🏠 Home'], ['discover', '🔍 Discover'], ['capture', '📸 Capture'], ['friends', '👥 Friends'], ['profile', '👤 Profile']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
    </div>
  );
    }
