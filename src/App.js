import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import { getDatabase, ref, push, set, get, onValue, update, remove } from 'firebase/database';
import './App.css';

// --- STEP 1 lo copy chesina values ikkada paste chey ---
const firebaseConfig = {
  apiKey: "AIzaSyD9BfrAh8djKof1Bu6FLG0Fz7X10NCdm6g",
  authDomain: "crickclash-d30fe.firebaseapp.com",
  databaseURL: "https://crickclash-d30fe-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "crickclash-d30fe",
  storageBucket: "crickclash-d30fe.firebasestorage.app",
  messagingSenderId: "595133866613",
  appId: "1:595133866613:web:dda3f0509462310cb74e3c"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
const COLORS = ['#e4572e','#17a398','#7b5ea7','#f2a541','#2e86ab','#c44569'];
const CHALLENGES = ['Show your breakfast 🍳','Show your sky ☁️','Show your desk 💻','Show your smile 😊','Show your street 🚶'];

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [tab, setTab] = useState('home');
  const [posts, setPosts] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [mode, setMode] = useState('REAL');
  const [photo, setPhoto] = useState(null);
  const [caption, setCaption] = useState('');
  const [comment, setComment] = useState({});
  const [reply, setReply] = useState({});
  const [memDate, setMemDate] = useState('');
  const [timeLeft, setTimeLeft] = useState(600);
  const [email, setEmail] = useState(''); const [pass, setPass] = useState(''); const [uname, setUname] = useState('');
  const videoRef = useRef(null); const video2Ref = useRef(null);

  const challenge = CHALLENGES[new Date().getDate() % CHALLENGES.length];
  useEffect(() => { const t = setInterval(() => setTimeLeft(p => p > 0 ? p - 1 : 0), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { onAuthStateChanged(auth, u => setUser(u)); }, []);

  // REAL DATA - Firebase Realtime
  useEffect(() => {
    onValue(ref(db, 'posts'), s => { const v = s.val() || {}; setPosts(Object.entries(v).map(([id, p]) => ({ id, ...p })).reverse()); });
    onValue(ref(db, 'users'), s => { const v = s.val() || {}; setAllUsers(Object.entries(v).map(([id, u]) => ({ id, ...u }))); });
    if (user) {
      onValue(ref(db, `users/${user.uid}`), s => setProfile(s.val()));
      onValue(ref(db, 'friend_requests'), s => {
        const v = s.val() || {}; const all = Object.entries(v).map(([id, r]) => ({ id, ...r }));
        setRequests(all.filter(r => r.toId === user.uid && r.status === 'pending'));
        setFriends(all.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid)));
      });
    }
  }, [user]);

  const signup = async () => {
    try {
      const res = await createUserWithEmailAndPassword(auth, email, pass);
      await set(ref(db, `users/${res.user.uid}`), { username: uname, name: uname, bio: 'Live Real. Share Real.', color: COLORS[Math.floor(Math.random() * COLORS.length)] });
      alert('Account created!');
    } catch (e) { alert(e.message); }
  };
  const login = async () => { try { await signInWithEmailAndPassword(auth, email, pass); } catch (e) { alert(e.message); } };

  const openCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } }); videoRef.current.srcObject = s;
      try { const s2 = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); video2Ref.current.srcObject = s2; } catch {}
    } catch { alert('Camera permission ivvu'); }
  };
  const takePhoto = () => {
    const v = videoRef.current; if (!v?.videoWidth) return alert('Open Camera click chey');
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    const ctx = c.getContext('2d'); ctx.drawImage(v, 0, 0, c.width, c.height);
    const v2 = video2Ref.current; if (v2?.videoWidth) { const w = c.width * 0.32; ctx.drawImage(v2, c.width - w - 16, 16, w, w * 4 / 3); }
    setPhoto(c.toDataURL('image/jpeg', 0.7));
  };
  const postNow = async () => {
    if (!photo) return alert('Mundhu photo teesko');
    if (timeLeft === 0) return alert('Window closed!');
    await push(ref(db, 'posts'), { userId: user.uid, username: profile.username, type: mode, media: photo, caption, challenge, createdAt: new Date().toISOString(), likes: {} });
    setPhoto(null); setCaption(''); setTab('home');
  };

  const react = async (p, emoji) => {
    const key = `${profile.username}_${emoji}`;
    await set(ref(db, `posts/${p.id}/likes/${key}`), emoji);
  };
  const addComment = async (postId) => {
    if (!comment[postId]) return;
    await push(ref(db, `posts/${postId}/comments`), { username: profile.username, text: comment[postId], replies: {} });
    setComment({ ...comment, [postId]: '' });
  };
  const addReply = async (postId, commentId) => {
    if (!reply[commentId]) return;
    await push(ref(db, `posts/${postId}/comments/${commentId}/replies`), { username: profile.username, text: reply[commentId] });
    setReply({ ...reply, [commentId]: '' });
  };
  const sendReq = async (toUser) => { await push(ref(db, 'friend_requests'), { fromId: user.uid, fromUsername: profile.username, toId: toUser.id, status: 'pending' }); alert('Request sent to @' + toUser.username); };
  const acceptReq = async (r) => { await update(ref(db, `friend_requests/${r.id}`), { status: 'accepted' }); };
  const rejectReq = async (r) => { await update(ref(db, `friend_requests/${r.id}`), { status: 'rejected' }); };

  if (!user) return (
    <div className="app"><div className="center" style={{ marginTop: 60 }}><h1 style={{ color: '#ff3b30', fontSize: 48 }}>Real</h1><p>Live Real. Share Real.</p>
      <input placeholder="Username" value={uname} onChange={e => setUname(e.target.value)} />
      <input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
      <input placeholder="Password" type="password" value={pass} onChange={e => setPass(e.target.value)} />
      <button className="btn" onClick={signup}>SIGN UP</button><button className="btn sec" onClick={login}>LOGIN</button></div></div>
  );

  const mins = `${String(Math.floor(timeLeft / 60)).padStart(2, '0')}:${String(timeLeft % 60).padStart(2, '0')}`;
  const feed = posts.filter(p => filter === 'All' || (filter === 'Photos' && p.type === 'REAL') || (filter === 'Reels' && p.type === 'REEL'));
  const myPosts = posts.filter(p => p.userId === user.uid);
  const mems = memDate ? myPosts.filter(p => p.createdAt.startsWith(memDate)) : myPosts;

  return (
    <div className="app"><header><b>Real</b><span>@{profile?.username}</span></header>

      {tab === 'home' && <><div className="banner">🔔 It's REAL time! Same for everyone<br />⏳ Window: <b>{mins}</b> left</div>
        <div className="banner dark">🎬 REAL REELS time! ⏳ <b>{mins}</b> • Max 10 sec</div>
        <div className="challenge">📌 Today: <b>{challenge}</b></div>
        <div className="filters">{['All', 'Photos', 'Reels'].map(f => <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f}</button>)}</div>
        {feed.length === 0 ? <p className="empty">No real posts yet. Be first!</p> : feed.map(p => {
          const comments = p.comments ? Object.entries(p.comments).map(([cid, c]) => ({ id: cid, ...c })) : [];
          const likes = p.likes ? Object.values(p.likes) : [];
          return (
            <div key={p.id} className="card"><b>@{p.username}</b><div className="muted">{new Date(p.createdAt).toLocaleString()} • {p.type}</div>
              <img className="media" src={p.media} alt="real" /><p><b>{p.challenge}</b></p><p>{p.caption}</p>
              <div className="reacts">{['😍', '😂', '😮', '👍', '🔥'].map(e => <button key={e} onClick={() => react(p, e)}>{e} {likes.filter(l => l === e).length}</button>)}</div>
              {comments.map(c => <div key={c.id} className="cmt"><b>@{c.username}:</b> {c.text}
                {c.replies && Object.values(c.replies).map((r, i) => <div key={i} className="rep">↳ <b>@{r.username}:</b> {r.text}</div>)}
                <div className="box"><input placeholder="Reply..." value={reply[c.id] || ''} onChange={e => setReply({ ...reply, [c.id]: e.target.value })} /><button onClick={() => addReply(p.id, c.id)}>Reply</button></div></div>)}
              <div className="box"><input placeholder="Comment..." value={comment[p.id] || ''} onChange={e => setComment({ ...comment, [p.id]: e.target.value })} /><button onClick={() => addComment(p.id)}>Post</button></div>
            </div>);
        })}</>}

      {tab === 'discover' && <><h2>🔍 Discover - Real People</h2><input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} />
        {allUsers.filter(u => u.id !== user.uid && u.username.includes(search)).map(u => <div key={u.id} className="card row"><b>@{u.username}</b><button onClick={() => sendReq(u)}>+ Add</button></div>)}</>}

      {tab === 'capture' && <><h2>📸 Capture</h2><div className="toggle"><button className={mode === 'REAL' ? 'on' : ''} onClick={() => setMode('REAL')}>REAL Photo</button><button className={mode === 'REEL' ? 'on' : ''} onClick={() => setMode('REEL')}>REAL Reel</button></div>
        <div className="challenge">Today: {challenge}</div>
        {photo ? <><img className="media" src={photo} alt="preview" /><button className="btn sec" onClick={() => setPhoto(null)}>Retake</button><input placeholder="Caption..." value={caption} onChange={e => setCaption(e.target.value)} /><button className="btn" onClick={postNow}>POST REAL 🚀</button></>
        : <><div className="cam-box"><video ref={videoRef} autoPlay playsInline muted className="cam" /><video ref={video2Ref} autoPlay playsInline muted className="cam-small" /></div>
          <button className="btn sec" onClick={openCamera}>📷 Open Camera</button><button className="btn" onClick={takePhoto}>📸 Take Dual Photo</button><p className="hint">Front + Back • No filter • No edit</p></>}</>}

      {tab === 'friends' && <><h2>👥 Friends</h2><h3>Requests</h3>{requests.map(r => <div key={r.id} className="card row"><b>@{r.fromUsername}</b><span><button onClick={() => acceptReq(r)}>Accept</button> <button className="sec" onClick={() => rejectReq(r)}>Reject</button></span></div>)}
        <h3>Accepted: {friends.length}</h3>{friends.map(f => <div key={f.id} className="card">@{f.fromId === user.uid ? 'Friend' : f.fromUsername} • ✅</div>)}</>}

      {tab === 'profile' && <><div className="card center"><span className="av big" style={{ background: profile?.color }}>{profile?.username?.[0]?.toUpperCase()}</span><h2>@{profile?.username}</h2><p>{profile?.name}</p><p className="muted">{profile?.bio}</p><p><b>Friends: {friends.length} • Posts: {myPosts.length}</b></p><button onClick={() => signOut(auth)}>Logout</button></div>
        <h2>📅 Memories</h2><input type="date" value={memDate} onChange={e => setMemDate(e.target.value)} /><button className="btn sec" onClick={() => setMemDate('')}>Show All</button>
        <div className="grid">{mems.map(m => <div key={m.id} className="mem"><img src={m.media} alt="mem" /><small>{new Date(m.createdAt).toLocaleDateString()} • {m.type}</small><p>{m.caption}</p></div>)}</div></>}

      <nav><button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}>🏠<br />Home</button><button className={tab === 'discover' ? 'on' : ''} onClick={() => setTab('discover')}>🔍<br />Discover</button><button className="plus" onClick={() => setTab('capture')}>+</button><button className={tab === 'friends' ? 'on' : ''} onClick={() => setTab('friends')}>👥<br />Friends</button><button className={tab === 'profile' ? 'on' : ''} onClick={() => setTab('profile')}>👤<br />Profile</button></nav>
    </div>
  );
                                     }
