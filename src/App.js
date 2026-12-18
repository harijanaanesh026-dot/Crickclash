import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, push, set, onValue, update, remove } from 'firebase/database';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, deleteUser } from 'firebase/auth';
import './App.css';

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
const db = getDatabase(app);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

const hue = (h) => `radial-gradient(circle at 28% 24%, hsl(${h} 85% 64%), transparent 52%), radial-gradient(circle at 78% 82%, hsl(${h + 70} 75% 46%), transparent 58%), hsl(${h} 45% 17%)`;
const timeAgo = (t) => { const d = (Date.now() - new Date(t)) / 60000; if (d < 1) return 'now'; if (d < 60) return Math.floor(d) + 'm'; if (d < 1440) return Math.floor(d / 60) + 'h'; return Math.floor(d / 1440) + 'd'; };
const isDataUrl = (s) => typeof s === 'string' && s.indexOf('data:') === 0;
const isImgUrl = (s) => isDataUrl(s) && s.indexOf('image') > -1;
const isVidUrl = (s) => isDataUrl(s) && s.indexOf('video') > -1;
const safeName = (p) => p?.username || p?.name || 'user';
const safeUid = (u) => u?.uid || 'anon';
const fmtNum = (n) => { if (n >= 1000) return (n / 1000).toFixed(1).replace('.0', '') + 'K'; return String(n || 0); };

function todayKey() { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; }
function seededRandom(seed) { let h = 0; for (let i = 0; i < seed.length; i++) { h = (h * 31 + seed.charCodeAt(i)) >>> 0; } return () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; }; }
function randomTimeInWindow(uid, dateKey, type, from, to) { const rand = seededRandom(`${uid}|${dateKey}|${type}`); const [fh, fm] = from.split(':').map(Number); const [th, tm] = to.split(':').map(Number); const a = fh * 60 + fm; const b = th * 60 + tm; const mins = Math.floor(a + rand() * (b - a)); return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0'); }

const MUSIC_CATEGORIES = ['All', 'Mass', 'Love', 'Chill', 'Sad', 'Party', 'Devotional', 'LoFi', 'Trending'];
const MUSIC_TRACKS = [
  { id: 'mass1', name: 'Mass Beat - Entry', artist: 'RAWLY Beats', cat: 'Mass', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 'mass2', name: 'Power Intro', artist: 'RAWLY Beats', cat: 'Mass', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 'mass3', name: 'Hero Entry BGM', artist: 'RAWLY Beats', cat: 'Mass', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
  { id: 'love1', name: 'Love Feel - Soft', artist: 'RAWLY Beats', cat: 'Love', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
  { id: 'love2', name: 'Nee Kosam', artist: 'RAWLY Beats', cat: 'Love', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3' },
  { id: 'love3', name: 'Heart Beat', artist: 'RAWLY Beats', cat: 'Love', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3' },
  { id: 'chill1', name: 'Chill Evening', artist: 'RAWLY Beats', cat: 'Chill', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3' },
  { id: 'chill2', name: 'Good Vibes', artist: 'RAWLY Beats', cat: 'Chill', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3' },
  { id: 'sad1', name: 'Emotional Piano', artist: 'RAWLY Beats', cat: 'Sad', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3' },
  { id: 'party1', name: 'Party Night', artist: 'RAWLY Beats', cat: 'Party', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3' },
  { id: 'dev1', name: 'Devotional Calm', artist: 'RAWLY Beats', cat: 'Devotional', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3' },
  { id: 'lofi1', name: 'LoFi Study', artist: 'RAWLY Beats', cat: 'LoFi', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3' },
  { id: 'trend1', name: 'Trending Reel Beat', artist: 'RAWLY Beats', cat: 'Trending', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3' },
  { id: 'none', name: 'No Music', artist: 'Original Sound', cat: 'All', url: '' },
];

function RawlyLogo({ size }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <img src="/rawly-logo.png" alt="RAWLY" style={{ width: size || 90, height: size || 90, borderRadius: 22, objectFit: 'cover' }} />
      <div className="logo-letters">R A W L Y</div>
    </div>
  );
}

function LoginScreen({ onLogin }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('main');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const loginWithGoogle = async () => {
    if (loading) return; setLoading(true); setError('');
    try {
      const r = await signInWithPopup(auth, googleProvider); const g = r.user;
      const au = (g.displayName || g.email?.split('@')[0] || 'user').toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 20) || 'user';
      localStorage.setItem('rawly_user', JSON.stringify({ uid: g.uid, email: g.email })); localStorage.setItem('rawly_onboard', 'done');
      onLogin({ uid: g.uid, email: g.email, name: g.displayName || 'User', username: au, photo: g.photoURL || '' });
    } catch (e) {
      if (e.code === 'auth/popup-closed-by-user') setError('Popup close chesav - Malli try chey');
      else if (e.code === 'auth/unauthorized-domain') setError('Vercel Domain - Firebase Authorized domains lo Add chey');
      else if (e.code === 'auth/operation-not-allowed') setError('Firebase Console lo - Google Enable chey');
      else setError(e.message);
    } finally { setLoading(false); }
  };
  const loginDemo = () => {
    const uid = 'demo_' + Date.now();
    localStorage.setItem('rawly_user', JSON.stringify({ uid, email: email || phone + '@rawly.app' })); localStorage.setItem('rawly_onboard', 'done');
    onLogin({ uid, email: email || phone, name: 'Anesh', username: 'anesh', photo: '' });
  };
  if (mode !== 'main') {
    return (
      <div className="login">
        <RawlyLogo size={80} />
        <p className="tagline" style={{ marginTop: 18 }}>Welcome back</p>
        <p className="small">Log in to continue</p>
        {mode === 'phone' ? (<input placeholder="+91 Phone number" value={phone} onChange={e => setPhone(e.target.value)} style={{ marginTop: 20 }} />) : (<input placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} style={{ marginTop: 20 }} />)}
        <button className="pill large" style={{ width: '100%', background: '#fff', color: '#111', padding: 15, marginTop: 14 }} onClick={loginDemo}>Continue</button>
        <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => setMode('main')}>Back</button>
      </div>
    );
  }
  return (
    <div className="login">
      <RawlyLogo size={90} />
      <p className="tagline" style={{ marginTop: 20 }}>Welcome back</p>
      <p className="small">Log in to continue</p>
      {error && (<div className="card" style={{ background: 'rgba(255,90,90,0.12)', color: '#ff5a5a', marginTop: 12 }}>{error}</div>)}
      <button className="pill large" style={{ width: '100%', background: '#fff', color: '#111', padding: 15, marginTop: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }} onClick={loginWithGoogle} disabled={loading}>
        <span style={{ color: '#4285F4', fontWeight: 800, fontSize: 18 }}>G</span>
        {loading ? 'Opening Google...' : 'Continue with Google'}
      </button>
      <button className="login-outline" onClick={() => setMode('phone')}>Continue with Phone</button>
      <button className="login-outline" onClick={() => setMode('email')}>Continue with Email</button>
      <p className="small" style={{ marginTop: 16 }}>Don&apos;t have an account?{' '}<b style={{ color: '#fff' }}>Sign Up</b></p>
    </div>
  );
  }

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('home');
  const [showSplash, setShowSplash] = useState(true);
  const [toast, setToast] = useState(null);
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [friends, setFriends] = useState([]);
  const [captureMode, setCaptureMode] = useState(null);
  const [recapView, setRecapView] = useState(null);
  const [exportState, setExportState] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const showToast = (title, sub) => { setToast({ title, sub }); setTimeout(() => setToast(null), 3000); };
  useEffect(() => { const t = setTimeout(() => setShowSplash(false), 1800); return () => clearTimeout(t); }, []);
  useEffect(() => { return onAuthStateChanged(auth, (u) => { setUser(u); setLoading(false); }); }, []);
  useEffect(() => { if (!user) return; return onValue(ref(db, `users/${user.uid}`), (s) => { setProfile(s.val()); }); }, [user]);
  useEffect(() => { return onValue(ref(db, 'posts'), (s) => { const v = s.val() || {}; const list = Object.entries(v).map(([id, p]) => ({ id, ...p })); list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); setPosts(list); }); }, []);
  useEffect(() => { return onValue(ref(db, 'stories'), (s) => { const v = s.val() || {}; const list = Object.entries(v).map(([id, st]) => ({ id, ...st })); setStories(list.filter((st) => !st.expiresAt || st.expiresAt > Date.now())); }); }, []);
  useEffect(() => { return onValue(ref(db, 'users'), (s) => { const v = s.val() || {}; setAllUsers(Object.entries(v).map(([id, u]) => ({ id, ...u }))); }); }, []);
  useEffect(() => { if (!user) return; return onValue(ref(db, 'friend_requests'), (s) => { const v = s.val() || {}; const all = Object.entries(v).map(([id, r]) => ({ id, ...r })); const acc = all.filter((r) => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid)); setFriends(acc.map((r) => ({ id: r.fromId === user.uid ? r.toId : r.fromId, reqId: r.id }))); }); }, [user]);
  const U = (id) => allUsers.find((u) => u.id === id) || { name: 'User', username: 'user', hue: 100, online: false };
  const getRecapFor = (uid, dateKey) => { const moments = [...posts, ...stories].filter((m) => { if (m.userId !== uid) return false; const d = new Date(m.createdAt); const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; return key === dateKey; }); moments.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); return { moments, dateKey }; };
  const getAllRecapDates = (uid) => { const setKeys = new Set(); [...posts, ...stories].forEach((m) => { if (m.userId !== uid) return; const d = new Date(m.createdAt); const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; setKeys.add(key); }); return [...setKeys].sort().reverse(); };
  const formatRecapDate = (dateKey) => { const today = new Date(); const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`; const y = new Date(); y.setDate(y.getDate() - 1); const yKey = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`; if (dateKey === todayKey) return { label: 'Today', tag: 'Today' }; if (dateKey === yKey) return { label: 'Yesterday', tag: 'Yesterday' }; return { label: dateKey, tag: dateKey.slice(5) }; };
  const onExport = async (moments, dateKey) => { if (!moments.length) { showToast('No moments', 'Post chesi try chey'); return; } showToast('Exporting...', 'Video ready avthundi'); try { const blob = await exportRecapVideo(moments, { title: 'My RAWLY Day' }, () => {}); const url = URL.createObjectURL(blob); setExportState({ url, dateKey }); showToast('Recap Ready!', 'Video chudu'); } catch (e) { showToast('Export Fail', e.message); } };
  const handleLogin = async (u) => { setUser(u); try { await update(ref(db, `users/${u.uid}`), { name: u.name || 'User', username: u.username || 'user', photo: u.photo || '', email: u.email || '', hue: 20 }); } catch (e) {} };
  if (showSplash) return (<div className="app splash"><img src="/rawly-logo.png" alt="RAWLY" className="rawly-splash-logo" /><div className="logo-letters">R A W L Y</div><div className="splash-sub">Raw. Real. No Filter.</div></div>);
  if (loading) return (<div className="app splash"><p>Loading...</p></div>);
  if (!user || !profile) return (<div className="app"><LoginScreen onLogin={handleLogin} /></div>);
  return (
    <div className="app">
      {toast && (<div className="toast" onClick={() => setToast(null)}><b>{toast.title}</b><span className="small">{toast.sub}</span></div>)}
      <main>
        {tab === 'home' && (<HomeTab user={user} profile={profile} posts={posts} stories={stories} U={U} db={db} showToast={showToast} setTab={setTab} onCapture={(m) => { setCaptureMode(m); setTab('capture'); }} onOpenSettings={() => setShowSettings(true)} onOpenRecap={(v) => setRecapView(v)} />)}
        {tab === 'clips' && (<ClipsTab user={user} profile={profile} posts={posts} U={U} db={db} showToast={showToast} setTab={setTab} />)}
        {tab === 'capture' && (<CaptureTab setTab={setTab} showToast={showToast} db={db} user={user} profile={profile} startMode={captureMode} onModeUsed={() => setCaptureMode(null)} />)}
        {tab === 'chat' && (<ChatTab user={user} profile={profile} allUsers={allUsers} friends={friends} showToast={showToast} db={db} setTab={setTab} />)}
        {tab === 'friends' && (<FriendsTab user={user} profile={profile} allUsers={allUsers} showToast={showToast} db={db} setTab={setTab} />)}
        {tab === 'profile' && (<ProfileTab user={user} profile={profile} friends={friends} posts={posts} stories={stories} showToast={showToast} db={db} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={onExport} exportState={exportState} onOpenSettings={() => setShowSettings(true)} />)}
      </main>
      <nav className="bnav">
        <button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}><span>⌂</span>Home</button>
        <button className={tab === 'clips' ? 'on' : ''} onClick={() => setTab('clips')}><span>▶</span>Clips</button>
        <button className={tab === 'capture' ? 'on' : ''} onClick={() => setTab('capture')}><span>+</span>Capture</button>
        <button className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}><span>💬</span>Chat</button>
        <button className={tab === 'profile' ? 'on' : ''} onClick={() => setTab('profile')}><span>○</span>Profile</button>
      </nav>
      {showSettings && (<SettingsSheet user={user} profile={profile} db={db} showToast={showToast} onClose={() => setShowSettings(false)} onLogout={async () => { await signOut(auth); setShowSettings(false); }} />)}
      {recapView && (<RecapViewer recapView={recapView} user={user} profile={profile} getRecapFor={getRecapFor} formatRecapDate={formatRecapDate} onClose={() => setRecapView(null)} onExport={onExport} />)}
    </div>
  );
}

function HomeTab({ user, profile, posts, stories, U, db, showToast, setTab, onCapture, onOpenSettings, onOpenRecap }) {
  const [filter, setFilter] = useState('All');
  const [q, setQ] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [viewerStory, setViewerStory] = useState(null);
  const [unread, setUnread] = useState(0);
  useEffect(() => { return onValue(ref(db, 'notifications'), (s) => { const v = s.val() || {}; const list = Object.values(v); setUnread(list.filter((n) => n.toId === user.uid && !n.read).length); }); }, [db, user.uid]);
  const filtered = posts.filter((p) => { if (filter === 'All') return true; if (filter === 'Photos') return p.type === 'REAL'; if (filter === 'Clips') return p.type === 'REEL'; return true; });
  const searched = filtered.filter((p) => { if (!q) return true; return (p.caption || '').toLowerCase().includes(q.toLowerCase()); });
  return (
    <>
      <div className="topbar">
        <div className="row"><img src="/rawly-logo.png" alt="RAWLY" className="rawly-logo-img" /><b className="rawly-logo-text">RAWLY</b></div>
        <div className="row">
          <button className="iconbtn" onClick={() => setShowSearch(!showSearch)}>⌕</button>
          <button className="iconbtn" onClick={() => setShowNotif(true)}>🔔{unread > 0 && (<span style={{ position: 'absolute', top: 6, right: 6, width: 8, height: 8, background: '#ff3b30', borderRadius: '50%' }} />)}</button>
        </div>
      </div>
      {showSearch && (<input placeholder="Search posts..." value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 12 }} />)}
      <div className="stories">
        <div className="story-item" onClick={() => onCapture('story')}><div className="ring"><div className="av" style={{ background: hue(20) }}>{profile?.photo ? (<img src={profile.photo} alt="" />) : (profile?.name || 'U')[0]}<span className="story-plus">+</span></div></div><span>Your Story</span></div>
        {stories.map((s) => { const u = U(s.userId); return (<div key={s.id} className="story-item" onClick={() => setViewerStory(s)}><div className="ring"><div className="av" style={{ background: hue(u.hue) }}>{u.photo ? (<img src={u.photo} alt="" />) : (u.name || 'U')[0]}</div></div><span>{u.username}</span></div>); })}
      </div>
      <div className="chiprow">{['All', 'Photos', 'Clips'].map((c) => (<button key={c} className={filter === c ? 'chip on' : 'chip'} onClick={() => setFilter(c)}>{c}</button>))}</div>
      {searched.length === 0 ? (
        <div className="center"><h3>No Posts Yet</h3><p className="small">Capture lo Photo theesi Post chey</p><button className="pill large" style={{ marginTop: 14, background: '#ffc247', color: '#111' }} onClick={() => setTab('capture')}>Capture Now</button></div>
      ) : searched.map((p) => (<PostCard key={p.id} p={p} user={user} profile={profile} U={U} db={db} showToast={showToast} posts={posts} />))}
      {viewerStory && (<StoryViewer story={viewerStory} stories={stories} U={U} user={user} profile={profile} db={db} onClose={() => setViewerStory(null)} />)}
      {showNotif && (<NotifSheet user={user} db={db} onClose={() => setShowNotif(false)} />)}
    </>
  );
}

function StoryViewer({ story, stories, U, user, profile, db, onClose }) {
  const [idx, setIdx] = useState(stories.findIndex((s) => s.id === story.id));
  const cur = stories[idx] || story;
  const u = U(cur.userId);
  useEffect(() => { const t = setTimeout(() => { if (idx < stories.length - 1) setIdx(idx + 1); else onClose(); }, 5000); return () => clearTimeout(t); }, [idx]);
  if (!cur) return null;
  return (
    <div className="story-viewer">
      <div className="progress">{stories.map((s, i) => (<i key={s.id}><b style={{ width: i < idx ? '100%' : i === idx ? '60%' : '0%' }} /></i>))}</div>
      <div className="row-between" style={{ padding: '6px 12px' }}>
        <div className="row"><div className="av sm" style={{ background: hue(u.hue) }}>{u.photo ? (<img src={u.photo} alt="" />) : (u.name || 'U')[0]}</div><b>{u.name}</b><span className="small">{timeAgo(cur.createdAt)} ago</span></div>
        <button className="iconbtn" onClick={onClose}>X</button>
      </div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: hue(cur.hue || 20), overflow: 'hidden' }}>{isImgUrl(cur.media) ? (<img src={cur.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />) : (<video src={cur.media} autoPlay loop style={{ width: '100%', height: '100%', objectFit: 'cover' }} />)}</div>
      <div style={{ padding: 12, display: 'flex', gap: 8 }}><button className="pill" style={{ flex: 1 }} onClick={() => idx > 0 && setIdx(idx - 1)}>Prev</button><button className="pill" style={{ flex: 1, background: '#ffc247', color: '#111' }} onClick={() => idx < stories.length - 1 ? setIdx(idx + 1) : onClose()}>Next</button></div>
    </div>
  );
}

function NotifSheet({ user, db, onClose }) {
  const [list, setList] = useState([]);
  useEffect(() => { return onValue(ref(db, 'notifications'), (s) => { const v = s.val() || {}; const arr = Object.entries(v).map(([id, n]) => ({ id, ...n })).filter((n) => n.toId === user.uid); arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); setList(arr); }); }, [db, user.uid]);
  return (
    <div className="backdrop" onClick={onClose}><div className="sheet" onClick={(e) => e.stopPropagation()}><div className="handle" /><h3>Notifications</h3>{list.length === 0 ? (<p className="small" style={{ marginTop: 10 }}>No notifications yet</p>) : list.map((n) => (<div key={n.id} className="card row-between"><div><b>{n.fromName || 'Someone'}</b><p className="small">{n.text || 'New activity'} • {timeAgo(n.createdAt)} ago</p></div><button className="pill" onClick={async () => { await update(ref(db, `notifications/${n.id}`), { read: true }); }}>Read</button></div>))}<button className="pill" style={{ width: '100%', marginTop: 10 }} onClick={onClose}>Close</button></div></div>
  );
}

function NestedComments({ postId, user, profile, db }) {
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  useEffect(() => { return onValue(ref(db, `posts/${postId}/comments`), (s) => { const v = s.val() || {}; setComments(Object.entries(v).map(([id, c]) => ({ id, ...c })).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))); }); }, [postId, db]);
  const send = async () => { if (!text.trim()) return; await push(ref(db, `posts/${postId}/comments`), { userId: safeUid(user), username: safeName(profile), text: text.trim(), createdAt: new Date().toISOString() }); setText(''); };
  const sendReply = async (cid) => { if (!replyText.trim()) return; await push(ref(db, `posts/${postId}/comments/${cid}/replies`), { userId: safeUid(user), username: safeName(profile), text: replyText.trim(), createdAt: new Date().toISOString() }); setReplyText(''); setReplyTo(null); };
  return (
    <div className="nested-wrap">
      {comments.map((c) => (
        <div key={c.id} className="nested-item">
          <div className="row"><b style={{ fontSize: 14 }}>{c.username}</b><span className="small">{timeAgo(c.createdAt)} ago</span></div>
          <p style={{ margin: '4px 0 4px 38px' }}>{c.text}</p>
          <button className="reply-btn" onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>Reply</button>
          {c.replies && Object.entries(c.replies).map(([rid, r]) => (<div key={rid} className="nested-reply"><b style={{ fontSize: 13 }}>{r.username}</b><span className="small"> • {timeAgo(r.createdAt)} ago</span><p style={{ fontSize: 14 }}>{r.text}</p></div>))}
          {replyTo === c.id && (<div style={{ display: 'flex', gap: 6, margin: '8px 0 0 38px' }}><input placeholder="Reply..." value={replyText} onChange={(e) => setReplyText(e.target.value)} /><button className="pill" onClick={() => sendReply(c.id)}>Send</button></div>)}
        </div>
      ))}
      <div style={{ display: 'flex', gap: 6, marginTop: 10 }}><input placeholder="Add comment..." value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} /><button className="pill" onClick={send}>Send</button></div>
    </div>
  );
}

function ShareSheet({ item, type, user, profile, db, onClose, showToast }) {
  const [friends, setFriends] = useState([]);
  useEffect(() => { return onValue(ref(db, 'friend_requests'), (s) => { const v = s.val() || {}; const all = Object.entries(v).map(([id, r]) => ({ id, ...r })); const acc = all.filter((r) => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid)); setFriends(acc.map((r) => r.fromId === user.uid ? r.toId : r.fromId)); }); }, [user.uid, db]);
  const shareTo = async (toId) => { await push(ref(db, 'notifications'), { toId, fromId: safeUid(user), fromName: safeName(profile), text: `Shared a ${type} with you`, createdAt: new Date().toISOString(), read: false }); await push(ref(db, 'chats'), { fromId: safeUid(user), fromName: safeName(profile), toId, text: `Shared a ${type}: ${item.caption || ''}`, createdAt: new Date().toISOString(), type: 'share', media: item.media || '' }); showToast('Shared!', 'Friend ki vellindi'); onClose(); };
  const copyLink = () => { const link = `${window.location.origin}/?post=${item.id}`; navigator.clipboard?.writeText(link); showToast('Link Copied!', link); };
  return (
    <div className="backdrop" onClick={onClose}><div className="sheet" onClick={(e) => e.stopPropagation()}><div className="handle" /><h3>Share {type}</h3><p className="small" style={{ marginTop: 6 }}>Friends ki share chey</p>
      <button className="pill large" style={{ width: '100%', background: '#ffc247', color: '#111', marginTop: 12 }} onClick={copyLink}>Copy Link</button>
      <div style={{ marginTop: 14 }}>{friends.length === 0 ? (<p className="small">No friends yet - Find lo Add chey</p>) : friends.map((fid) => (<div key={fid} className="card row-between"><b>{fid}</b><button className="pill" style={{ background: '#ffc247', color: '#111' }} onClick={() => shareTo(fid)}>Send</button></div>))}</div>
      <button className="pill" style={{ width: '100%', marginTop: 10 }} onClick={onClose}>Close</button></div></div>
  );
}

function UserProfileSheet({ userId, U, posts, onClose, user, profile, showToast }) {
  const u = U(userId); const myPosts = posts.filter((p) => p.userId === userId);
  return (
    <div className="backdrop" onClick={onClose}><div className="sheet" onClick={(e) => e.stopPropagation()}><div className="handle" /><div className="center"><div className="av lg" style={{ background: hue(u.hue), margin: '0 auto' }}>{u.photo ? (<img src={u.photo} alt="" />) : (u.name || 'U')[0]}</div><h2 style={{ marginTop: 12 }}>{u.name}</h2><p className="small">@{u.username} • {myPosts.length} posts</p></div>
      <div className="grid3">{myPosts.slice(0, 9).map((p) => (<div key={p.id} className="cell"><div style={{ width: '100%', height: '100%', background: hue(p.hue || 20) }}>{isImgUrl(p.media) ? (<img src={p.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />) : null}</div></div>))}</div>
      <button className="pill" style={{ width: '100%', marginTop: 14 }} onClick={onClose}>Close</button></div></div>
  );
}

function ChatTab({ user, profile, allUsers, friends, showToast, db, setTab }) {
  const [selected, setSelected] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const friendIds = friends.map((f) => (typeof f === 'string' ? f : f.id));
  const chatUsers = allUsers.filter((u) => u.id !== user.uid && (friendIds.includes(u.id) || true));
  useEffect(() => { if (!selected) return; return onValue(ref(db, 'chats'), (s) => { const v = s.val() || {}; const all = Object.entries(v).map(([id, m]) => ({ id, ...m })); const mine = all.filter((m) => (m.fromId === user.uid && m.toId === selected) || (m.fromId === selected && m.toId === user.uid)); mine.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); setMsgs(mine); }); }, [selected, db, user.uid]);
  const sendMsg = async () => { if (!text.trim() || !selected) return; await push(ref(db, 'chats'), { fromId: safeUid(user), fromName: safeName(profile), toId: selected, text: text.trim(), createdAt: new Date().toISOString() }); setText(''); };
  if (selected) {
    const u = allUsers.find((x) => x.id === selected) || { name: 'User', username: 'user', hue: 100 };
    return (<><div className="topbar"><button className="iconbtn" onClick={() => setSelected(null)}>‹</button><b>{u.name}</b><span style={{ width: 38 }} /></div><div style={{ height: 'calc(100vh - 220px)', overflowY: 'auto', padding: '6px 2px' }}>{msgs.length === 0 ? (<p className="small center">Say Hi - First message pampu</p>) : msgs.map((m) => (<div key={m.id} className={`bubble ${m.fromId === user.uid ? 'me' : 'them'}`}>{m.text}</div>))}</div><div className="chat-input"><input placeholder="Message..." value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendMsg()} /><button className="send" onClick={sendMsg}>Send</button></div></>);
  }
  return (
    <>
      <div className="topbar"><button className="iconbtn" onClick={() => setTab('home')}>‹</button><b className="screen-title">Chat</b><span style={{ width: 38 }} /></div>
      <input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ marginBottom: 10 }} />
      {chatUsers.filter((u) => (u.name || '').toLowerCase().includes(search.toLowerCase()) || (u.username || '').toLowerCase().includes(search.toLowerCase())).map((u) => (<div key={u.id} className="card row-between" onClick={() => setSelected(u.id)}><div className="row"><div className="av" style={{ background: hue(u.hue) }}>{u.photo ? (<img src={u.photo} alt="" />) : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">@{u.username}</div></div></div><span>›</span></div>))}
    </>
  );
}

function SettingsSheet({ user, profile, db, showToast, onClose, onLogout }) {
  const [name, setName] = useState(profile?.name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [isPublic, setIsPublic] = useState(profile?.isPublic !== false);
  const save = async () => { await update(ref(db, `users/${user.uid}`), { name: name.trim(), bio: bio.trim(), isPublic }); showToast('Saved', 'Settings updated'); onClose(); };
  const deleteAccount = async () => { if (!window.confirm('Account Delete Cheyala? Mottam pothundi!')) return; try { await remove(ref(db, `users/${user.uid}`)); const u = auth.currentUser; if (u) await deleteUser(u); } catch (e) { showToast('Delete Fail', e.message); } };
  return (
    <div className="backdrop" onClick={onClose}><div className="sheet" onClick={(e) => e.stopPropagation()}><div className="handle" /><h3>Settings</h3>
      <div style={{ marginTop: 14 }}><label className="small">Name</label><input value={name} onChange={(e) => setName(e.target.value)} style={{ marginTop: 6 }} /><label className="small">Bio</label><input value={bio} onChange={(e) => setBio(e.target.value)} style={{ marginTop: 6 }} /></div>
      <div className="set-list" style={{ marginTop: 14 }}><div className="set-row row-between"><span>Public Account</span><div className={`toggle ${isPublic ? 'on' : ''}`} onClick={() => setIsPublic(!isPublic)} /></div><div className="set-row" onClick={save}><span>Save Profile</span></div><div className="set-row" onClick={onLogout}><span>Logout</span></div><div className="set-row" onClick={deleteAccount}><span style={{ color: '#ff5a5a' }}>Delete Account</span></div></div>
      <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={onClose}>Close</button></div></div>
  );
}

function RecapViewer({ recapView, user, profile, getRecapFor, formatRecapDate, onClose, onExport }) {
  const recap = getRecapFor(recapView.userId, recapView.dateKey); const { label } = formatRecapDate(recapView.dateKey);
  return (
    <div className="story-viewer"><div className="row-between" style={{ padding: 12 }}><b>{label} Recap</b><button className="iconbtn" onClick={onClose}>X</button></div>
      <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>{recap.moments.length === 0 ? (<p className="small center">No moments</p>) : recap.moments.map((m) => (<div key={m.id} className="card">{isImgUrl(m.media) ? (<img src={m.media} alt="" style={{ width: '100%', borderRadius: 12 }} />) : (<video src={m.media} controls style={{ width: '100%', borderRadius: 12 }} />)}<p style={{ marginTop: 8 }}>{m.caption || ''}</p><p className="small">{timeAgo(m.createdAt)} ago</p></div>))}</div>
      <div style={{ padding: 12 }}><button className="pill large" style={{ width: '100%', background: '#ff5a8a', color: '#fff' }} onClick={() => onExport(recap.moments, recapView.dateKey)}>Export Video</button></div></div>
  );
  }

function CaptureTab({ setTab, showToast, db, user, profile, startMode, onModeUsed }) {
  const [mode, setMode] = useState(startMode || null);
  const [captured, setCaptured] = useState(null);
  const [capturedType, setCapturedType] = useState('photo');
  const [caption, setCaption] = useState('');
  const [recSec, setRecSec] = useState(0);
  const [isRec, setIsRec] = useState(false);
  const [dual, setDual] = useState(false);
  const [facingMode, setFacingMode] = useState('environment');
  const [zoom, setZoom] = useState('1x');
  const [selectedMusic, setSelectedMusic] = useState(MUSIC_TRACKS[MUSIC_TRACKS.length - 1]);
  const [musicCat, setMusicCat] = useState('All');
  const [musicPlaying, setMusicPlaying] = useState(false);
  const musicRef = useRef(null); const backRef = useRef(null); const frontRef = useRef(null); const canvasRef = useRef(null); const backStream = useRef(null); const frontStream = useRef(null); const timerRef = useRef(null); const recorderRef = useRef(null); const chunksRef = useRef([]); const drawRef = useRef(null);
  const color = mode === 'photo' ? '#ffc247' : mode === 'reel' ? '#ff5a8a' : '#3ad1ff';
  useEffect(() => { if (startMode) { setMode(startMode); setCaptured(null); if (onModeUsed) onModeUsed(); } }, [startMode, onModeUsed]);
  useEffect(() => { return () => { stopAll(); if (timerRef.current) clearInterval(timerRef.current); if (drawRef.current) cancelAnimationFrame(drawRef.current); }; }, []);
  const stopAll = () => { [backStream, frontStream].forEach((r) => { if (r.current) { r.current.getTracks().forEach((t) => t.stop()); r.current = null; } }); };
  const drawDual = () => { const c = canvasRef.current; const bv = backRef.current; const fv = frontRef.current; if (!c || !bv) return; const ctx = c.getContext('2d'); if (bv.videoWidth) ctx.drawImage(bv, 0, 0, c.width, c.height); const frontOk = dual && fv && fv.videoWidth > 0 && fv.readyState >= 2 && frontStream.current && frontStream.current.getVideoTracks().length > 0 && frontStream.current.getVideoTracks()[0].enabled && !frontStream.current.getVideoTracks()[0].muted; if (frontOk) { const w = c.width * 0.28; const h = (w * 4) / 3; ctx.save(); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(14, 14, w, h, 16); ctx.clip(); ctx.drawImage(fv, 14, 14, w, h); ctx.restore(); } drawRef.current = requestAnimationFrame(drawDual); };
  const openCam = async () => { try { stopAll(); setCaptured(null); const back = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facingMode, width: { ideal: 720 }, height: { ideal: 1280 } }, audio: mode === 'reel' }); backStream.current = back; if (backRef.current) backRef.current.srcObject = back; if (dual) { try { const front = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 360 }, height: { ideal: 480 } }, audio: false }); frontStream.current = front; if (frontRef.current) frontRef.current.srcObject = front; } catch (e) { setDual(false); } } setTimeout(() => drawDual(), 300); } catch (e) { showToast('Camera permission ivvu', 'Browser lo Allow kotti malli try chey'); } };
  const switchCamera = async (nextMode) => { const next = nextMode || (facingMode === 'environment' ? 'user' : 'environment'); setFacingMode(next); stopAll(); setTimeout(async () => { try { const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: next, width: { ideal: 720 }, height: { ideal: 1280 } }, audio: mode === 'reel' }); backStream.current = stream; if (backRef.current) backRef.current.srcObject = stream; setTimeout(() => drawDual(), 300); showToast(next === 'user' ? 'Front Camera ON' : 'Back Camera ON', 'User choice'); } catch (e) { showToast('Camera permission ivvu', 'Allow kotti malli try chey'); } }, 300); };
  const capturePhoto = () => { if (!backRef.current || !backStream.current) { showToast('Mundhu Open Camera kotti', 'Camera open ayyaka capture chey'); return; } const c = canvasRef.current; if (!c) return; const out = document.createElement('canvas'); out.width = c.width; out.height = c.height; out.getContext('2d').drawImage(c, 0, 0); setCaptured(out.toDataURL('image/jpeg', 0.8)); setCapturedType('photo'); };
  const toggleReel = () => { if (!backStream.current) { showToast('Mundhu Open Camera kotti', 'Camera open ayyaka record chey'); return; } if (!isRec) { chunksRef.current = []; const canvasStream = canvasRef.current.captureStream(30); const audioTrack = backStream.current.getAudioTracks()[0]; if (audioTrack) canvasStream.addTrack(audioTrack); const mime = MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : ''; const rec = new MediaRecorder(canvasStream, mime ? { mimeType: mime } : undefined); recorderRef.current = rec; rec.ondataavailable = (e) => { if (e.data.size) chunksRef.current.push(e.data); }; rec.onstop = () => { const blob = new Blob(chunksRef.current, { type: 'video/webm' }); const reader = new FileReader(); reader.onload = () => { setCaptured(reader.result); setCapturedType('video'); }; reader.readAsDataURL(blob); }; rec.start(); setIsRec(true); setRecSec(0); timerRef.current = setInterval(() => { setRecSec((s) => { if (s + 1 >= 15) { clearInterval(timerRef.current); rec.stop(); setIsRec(false); return 15; } return s + 1; }); }, 1000); } else { clearInterval(timerRef.current); recorderRef.current?.stop(); setIsRec(false); } };
  const shutter = () => { if (mode === 'reel') toggleReel(); else capturePhoto(); };
  const postNow = async () => { if (!captured) return; const safeCaption = caption || 'My RAW moment'; showToast('Posting...', 'Firebase ki velthundi'); try { if (mode === 'story') { await push(ref(db, 'stories'), { userId: safeUid(user), username: safeName(profile), type: 'story', media: captured, caption: safeCaption, hue: 20, createdAt: new Date().toISOString(), expiresAt: Date.now() + 24 * 60 * 60 * 1000, capturedLive: true, music: selectedMusic.id, musicName: selectedMusic.name, musicUrl: selectedMusic.url }); showToast('Story Posted!', 'Story lo chudu'); } else { const isVideo = capturedType === 'video' || mode === 'reel'; await push(ref(db, 'posts'), { userId: safeUid(user), username: safeName(profile), type: isVideo ? 'REEL' : 'REAL', media: captured, caption: safeCaption, createdAt: new Date().toISOString(), likes: {}, hue: 20, capturedLive: true, music: selectedMusic.id, musicName: selectedMusic.name, musicUrl: selectedMusic.url }); showToast('Posted!', 'Post lo chudu'); } } catch (e) { window.alert('Post Fail: ' + e.message); return; } stopAll(); setCaptured(null); setCaption(''); setTab('home'); };
  if (!mode) return (<><div className="topbar"><button className="iconbtn" onClick={() => setTab('home')}>X</button><span>⚡</span></div><h2 style={{ margin: '10px 0 14px' }}>Choose what to capture</h2><div className="capture-choose" onClick={() => setMode('photo')}><span className="capture-choose-icon">📷</span><div><b>RAWLY Photo</b><div className="small">Share a moment</div></div><span>›</span></div><div className="capture-choose" onClick={() => setMode('reel')}><span className="capture-choose-icon">🎬</span><div><b>RAWLY Clip</b><div className="small">Record a video</div></div><span>›</span></div><div className="capture-choose" onClick={() => setMode('story')}><span className="capture-choose-icon">○</span><div><b>RAWLY Story</b><div className="small">Share for 24h</div></div><span>›</span></div></>);
  return (
    <>
      <div className="topbar"><button className="iconbtn" onClick={() => setMode(null)}>X</button>{isRec ? (<span className="rec-timer">00:{String(recSec).padStart(2, '0')}</span>) : (<span>⚡</span>)}<span>🎵</span></div>
      {captured ? (
        <>
          <video controls src={captured} style={{ width: '100%', borderRadius: 16, background: '#000', display: capturedType === 'video' ? 'block' : 'none' }} />
          {capturedType !== 'video' && (<img src={captured} alt="rawly" style={{ width: '100%', borderRadius: 16, display: 'block' }} />)}
          <div className="card" style={{ marginTop: 10 }}><div className="row-between"><b>🎵 Music - All Types</b><span className="small">{selectedMusic.name}</span></div>
            <div style={{ display: 'flex', gap: 6, overflowX: 'auto', marginTop: 10, paddingBottom: 4 }}>{MUSIC_CATEGORIES.map((cat) => (<button key={cat} className="pill" style={{ whiteSpace: 'nowrap', background: musicCat === cat ? '#fff' : '#1a1a1a', color: musicCat === cat ? '#111' : '#fff' }} onClick={() => setMusicCat(cat)}>{cat}</button>))}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10, maxHeight: 180, overflowY: 'auto' }}>{MUSIC_TRACKS.filter((t) => musicCat === 'All' || t.cat === musicCat).map((t) => (<div key={t.id} className="row-between" style={{ background: selectedMusic.id === t.id ? 'rgba(255,194,71,0.15)' : '#1a1a1a', padding: '10px 12px', borderRadius: 12 }} onClick={() => { setSelectedMusic(t); if (musicRef.current) { musicRef.current.pause(); setMusicPlaying(false); } if (t.url && musicRef.current) { musicRef.current.src = t.url; musicRef.current.play().catch(() => {}); setMusicPlaying(true); } }}><div><b style={{ fontSize: 14 }}>{t.name}</b><div className="small">{t.artist} • {t.cat}</div></div><span>{selectedMusic.id === t.id ? '✓' : '▶'}</span></div>))}</div>
            {selectedMusic.url && (<div className="row" style={{ marginTop: 10 }}><audio ref={musicRef} src={selectedMusic.url} loop /><button className="pill" style={{ flex: 1 }} onClick={() => { if (musicPlaying) { musicRef.current.pause(); setMusicPlaying(false); } else { musicRef.current.play().catch(() => {}); setMusicPlaying(true); } }}>{musicPlaying ? '⏸ Pause Preview' : '▶ Play Preview'}</button></div>)}
          </div>
          <input placeholder="Caption - Ex: My Fan Moment" value={caption} onChange={(e) => setCaption(e.target.value)} />
          <div style={{ display: 'flex', gap: 8 }}><button className="pill" style={{ flex: 1 }} onClick={() => setCaptured(null)}>Retake</button><button className="pill" style={{ flex: 1, background: color, color: '#111' }} onClick={postNow}>Post {mode === 'reel' ? 'Clip' : mode === 'story' ? 'Story' : 'Photo'}</button></div>
        </>
      ) : (
        <>
          <div className="viewfinder" style={{ position: 'relative' }}><canvas ref={canvasRef} width={720} height={1280} style={{ width: '100%', height: '100%', objectFit: 'cover', display: backStream.current ? 'block' : 'none' }} /><video ref={backRef} autoPlay playsInline muted style={{ display: 'none' }} /><video ref={frontRef} autoPlay playsInline muted style={{ display: 'none' }} />{!backStream.current && (<div className="sim">Tap Open Camera<br /><span className="viewfinder-caption">Normal ga open avthundi - Allow kotti chalu</span></div>)}{backStream.current && (<span style={{ position: 'absolute', top: 10, right: 10, background: dual ? '#3ddc84' : '#ffc247', color: '#111', padding: '4px 10px', borderRadius: 99, fontSize: 12, fontWeight: 800 }}>{facingMode === 'user' ? 'FRONT' : 'BACK'} {dual ? '+ DUAL' : ''}</span>)}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button className="pill" style={{ flex: 1, background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff' }} onClick={openCam}>Open Camera</button><button className="pill" style={{ flex: 1 }} onClick={() => setDual(!dual)}>{dual ? 'Dual: ON' : 'Dual: OFF'}</button></div>
          <div className="zoom-row">{['0.5', '1x', '2'].map((z) => (<button key={z} className={zoom === z ? 'on' : ''} onClick={() => setZoom(z)}>{z}</button>))}</div>
          <div className="camera-bottom"><div className="camera-thumb" onClick={() => switchCamera('user')}>↻</div><div className={`shutter ${mode} ${isRec ? 'stop' : ''}`} onClick={shutter}><div /></div><div className="camera-thumb" onClick={() => switchCamera()}>⇄</div></div>
          <div className="seg camera-seg">{['photo', 'reel', 'story'].map((m) => (<button key={m} className={mode === m ? 'on ' + m : ''} onClick={() => { setMode(m); setCaptured(null); }}>{m === 'photo' ? 'Photo' : m === 'reel' ? 'Clip' : 'Story'}</button>))}</div>
          <div style={{ textAlign: 'center', marginTop: 6 }}><span className="viewfinder-caption">{isRec ? `Recording ${recSec}s / 15s - Tap to Stop` : mode === 'reel' ? 'Tap shutter - 15s Video' : 'Tap shutter - Photo'}</span></div>
        </>
      )}
    </>
  );
}

function FriendsTab({ user, profile, allUsers, showToast, db, setTab }) {
  const [seg, setSeg] = useState('Friends'); const [q, setQ] = useState(''); const [friends, setFriends] = useState([]); const [reqIn, setReqIn] = useState([]); const [reqOut, setReqOut] = useState([]); const [sending, setSending] = useState(null);
  useEffect(() => { return onValue(ref(db, 'friend_requests'), (s) => { const v = s.val() || {}; const all = Object.entries(v).map(([id, r]) => ({ id, ...r })); setReqIn(all.filter((r) => r.toId === user.uid && r.status === 'pending')); setReqOut(all.filter((r) => r.fromId === user.uid && r.status === 'pending')); const acc = all.filter((r) => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid)); setFriends(acc.map((r) => ({ id: r.fromId === user.uid ? r.toId : r.fromId, reqId: r.id }))); }); }, [user.uid, db]);
  const friendIds = friends.map((f) => f.id);
  const U2 = (id) => allUsers.find((u) => u.id === id) || { name: 'User', username: 'user', hue: 100, online: false };
  const sendReq = async (toUser) => { if (sending) return; setSending(toUser.id); try { await push(ref(db, 'friend_requests'), { fromId: safeUid(user), fromUsername: safeName(profile), toId: toUser.id, toUsername: toUser.username || 'user', status: 'pending', createdAt: new Date().toISOString() }); showToast('Request sent', `To @${toUser.username}`); } finally { setSending(null); } };
  const suggested = (allUsers || []).filter((u) => u.id !== user.uid && !friendIds.includes(u.id) && !reqIn.some((r) => r.fromId === u.id) && !reqOut.some((r) => r.toId === u.id));
  const matchQ = (u) => (u.name || '').toLowerCase().includes(q.toLowerCase()) || (u.username || '').toLowerCase().includes(q.toLowerCase());
  return (
    <>
      <div className="topbar"><button className="iconbtn" onClick={() => setTab('home')}>‹</button><b className="screen-title">Friends</b><span style={{ width: 38 }} /></div>
      <div className="seg2">{[['Friends', `Friends ${friends.length}`], ['Requests', `Requests ${reqIn.length}`], ['Find', 'Find']].map(([k, l]) => (<button key={k} className={seg === k ? 'on' : ''} onClick={() => setSeg(k)}>{l}</button>))}</div>
      <input placeholder="Search friends..." value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 10 }} />
      {seg === 'Friends' && (<>{friends.length === 0 ? (<div className="center"><h3>No Friends Yet</h3><p className="small">Real friends ni Find lo Add chey - Fake list chupincham.</p><button className="pill large" style={{ width: '100%', background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff', padding: 14, marginTop: 14 }} onClick={() => setSeg('Find')}>Find Real Friends</button></div>) : friends.filter((f) => matchQ(U2(f.id))).map((f) => { const u = U2(f.id); return (<div key={f.id} className="card row-between"><div className="row"><div className="av" style={{ background: hue(u.hue) }}>{u.photo ? (<img src={u.photo} alt="" />) : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">@{u.username}</div></div></div><button className="pill" style={{ background: 'rgba(255,90,90,0.12)', color: '#ff5a5a' }} onClick={async () => { if (window.confirm(`Remove ${u.name}?`)) { if (f.reqId) await remove(ref(db, `friend_requests/${f.reqId}`)); } }}>Remove</button></div>); })}</>)}
      {seg === 'Requests' && (<><div className="section-caption">Received</div>{reqIn.length === 0 ? (<p className="small">No received requests</p>) : reqIn.map((r) => { const u = U2(r.fromId); return (<div key={r.id} className="card row-between"><div className="row"><div className="av" style={{ background: hue(u.hue) }}>{(u.name || r.fromUsername || 'U')[0]}</div><div><b>{u.name !== 'User' ? u.name : r.fromUsername}</b></div></div><div style={{ display: 'flex', gap: 6 }}><button className="pill" style={{ background: '#ffc247', color: '#111' }} onClick={async () => { await update(ref(db, `friend_requests/${r.id}`), { status: 'accepted' }); }}>Accept</button><button className="pill" onClick={async () => { await update(ref(db, `friend_requests/${r.id}`), { status: 'rejected' }); }}>Reject</button></div></div>); })}<div className="section-caption" style={{ marginTop: 12 }}>Sent</div>{reqOut.length === 0 ? (<p className="small">No sent requests</p>) : reqOut.map((r) => (<div key={r.id} className="card row-between"><b>{r.toUsername}</b><button className="pill" onClick={async () => { await remove(ref(db, `friend_requests/${r.id}`)); }}>Cancel</button></div>))}</>)}
      {seg === 'Find' && (<><div className="section-caption">Real users - Firebase nunchi</div>{suggested.length === 0 ? (<p className="small center">No users yet. Friend account tho login chesi chudu.</p>) : suggested.filter(matchQ).map((u) => (<div key={u.id} className="card row-between"><div className="row"><div className="av" style={{ background: hue(u.hue) }}>{u.photo ? (<img src={u.photo} alt="" />) : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">@{u.username}</div></div></div><button className="pill" style={{ background: '#ffc247', color: '#111' }} onClick={() => sendReq(u)} disabled={sending === u.id}>{sending === u.id ? 'Sending...' : 'Add'}</button></div>))}</>)}
    </>
  );
}

function ProfileTab({ user, profile, friends, posts, stories, showToast, db, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, exportState, onOpenSettings }) {
  const [seg, setSeg] = useState('Photos'); const [edit, setEdit] = useState(false); const [name, setName] = useState(profile?.name || ''); const [bio, setBio] = useState(profile?.bio || ''); const [isPublic, setIsPublic] = useState(true);
  const friendIds = (friends || []).map((f) => (typeof f === 'string' ? f : f.id));
  useEffect(() => { if (profile) { setName(profile.name || ''); setBio(profile.bio || ''); if (typeof profile.isPublic === 'boolean') setIsPublic(profile.isPublic); } }, [profile]);
  const myPosts = posts.filter((p) => p.userId === user.uid); const myPhotos = myPosts.filter((p) => p.type === 'REAL' || p.type === 'photo'); const myReels = myPosts.filter((p) => p.type === 'REEL' || p.type === 'reel'); const myStories = stories.filter((s) => s.userId === user.uid);
  const saveProfile = async () => { if (!name.trim()) return; await update(ref(db, `users/${user.uid}`), { name: name.trim(), bio: bio.trim() }); setEdit(false); showToast('Saved', 'Profile updated'); };
  const deletePost = async (p) => { if (!window.confirm('Delete this Post?')) return; await remove(ref(db, `posts/${p.id}`)); };
  const deleteStory = async (s) => { if (!window.confirm('Delete this Story?')) return; await remove(ref(db, `stories/${s.id}`)); };
  return (
    <>
      <div className="topbar"><b className="screen-title">Profile</b><button className="iconbtn" style={{ fontSize: 20, fontWeight: 800 }} onClick={onOpenSettings}>☰</button></div>
      <div className="center" style={{ padding: '10px 10px 16px' }}><div className="av lg" style={{ background: 'hsl(20 55% 42%)', margin: '0 auto' }}>{profile?.photo ? (<img src={profile.photo} alt="" />) : (profile?.username?.slice(0, 2).toUpperCase() || 'AR')}</div>
        {edit ? (<><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" style={{ margin: '12px 0 8px' }} /><input value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Bio" /><div style={{ display: 'flex', gap: 8 }}><button className="pill" style={{ flex: 1, background: '#ffc247', color: '#111', marginTop: 8 }} onClick={saveProfile}>Save</button><button className="pill" style={{ flex: 1, marginTop: 8 }} onClick={() => setEdit(false)}>Cancel</button></div></>) : (<><h2 style={{ marginTop: 14 }}>{profile?.name || 'Your Name'}</h2><p className="small">@{safeName(profile)} • {isPublic ? 'Public' : 'Private'}</p><p style={{ margin: '12px 0' }}>{profile?.bio || 'Catching the unfiltered bits.'}</p><div style={{ display: 'flex', justifyContent: 'center', gap: 36, margin: '14px 0' }}><div><div className="stat-num">{friendIds.length}</div><div className="stat-label">Friends</div></div><div><div className="stat-num">{myPhotos.length}</div><div className="stat-label">Photos</div></div><div><div className="stat-num">{myReels.length}</div><div className="stat-label">Clips</div></div></div><div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}><button className="pill" onClick={() => setEdit(true)}>Edit profile</button><button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => setSeg('Recaps')}>Daily Recap</button></div></>)}
      </div>
      <div className="seg2">{['Photos', 'Clips', 'Story archive', 'Recaps'].map((s) => (<button key={s} className={seg === s ? 'on' : ''} onClick={() => setSeg(s)}>{s}</button>))}</div>
      {seg === 'Photos' && (<>{myPhotos.length === 0 ? (<p className="small center">No photos yet. Capture lo Photo theesi Post chey - Real photo vasthundi.</p>) : (<div className="grid3">{myPhotos.map((p) => (<div key={p.id} className="cell"><div style={{ width: '100%', height: '100%', background: hue(p.hue || 20) }}>{isImgUrl(p.media) ? (<img src={p.media} alt="rawly" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />) : null}</div><button style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,.6)', color: '#fff', borderRadius: '50%', width: 26, height: 26 }} onClick={() => deletePost(p)}>×</button></div>))}</div>)}</>)}
      {seg === 'Clips' && (<>{myReels.length === 0 ? (<p className="small center">No clips yet. Capture lo Clip record chesi Post chey.</p>) : (<div className="grid3">{myReels.map((p) => (<div key={p.id} className="cell tall"><div style={{ width: '100%', height: '100%', background: hue(p.hue || 210) }} /><span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>▶</span><button style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,.6)', color: '#fff', borderRadius: '50%', width: 26, height: 26 }} onClick={() => deletePost(p)}>×</button></div>))}</div>)}</>)}
      {seg === 'Story archive' && (<>{myStories.length === 0 ? (<p className="small center">No stories yet.</p>) : myStories.map((s) => (<div key={s.id} className="card row-between"><div className="row"><div style={{ width: 48, height: 64, borderRadius: 12, background: hue(s.hue || 20), overflow: 'hidden' }}>{isDataUrl(s.media) ? (<img src={s.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />) : null}</div><div><b>Story</b><div className="timeline-caption">{timeAgo(s.createdAt)} ago</div></div></div><button className="pill" style={{ background: 'rgba(255,90,90,0.12)', color: '#ff5a5a' }} onClick={() => deleteStory(s)}>Del</button></div>))}</>)}
      {seg === 'Recaps' && (<><div className="card" style={{ borderTop: '3px solid #ff5a8a' }}><b>Recap Video - Real Moments Only</b><p className="small" style={{ marginTop: 6 }}>Nee real posts + stories nunchi matrame video vasthundi. Fake moments levu.</p><button className="pill large" style={{ width: '100%', marginTop: 10, background: '#ff5a8a', color: '#fff' }} onClick={() => { const today = new Date(); const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`; const r = getRecapFor(user.uid, key); if (!r.moments.length) { showToast('No moments today', 'Post chesi try chey'); return; } onExport(r.moments, key); }}>Export Today&apos;s Recap</button>{exportState?.url && (<video controls src={exportState.url} style={{ width: '100%', borderRadius: 12, marginTop: 10 }} />)}</div><ProfileRecapSingle user={user} profile={profile} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={onExport} showToast={showToast} db={db} /></>)}
    </>
  );
}

function ProfileRecapSingle({ user, profile, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, showToast, db }) {
  const [selectedDate, setSelectedDate] = useState(() => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; });
  const [liked, setLiked] = useState(false); const [likeCount, setLikeCount] = useState(0); const [comments, setComments] = useState([]); const [comment, setComment] = useState(''); const [visibility, setVisibility] = useState('friends'); const [editMode, setEditMode] = useState(false); const [editTitle, setEditTitle] = useState('My RAWLY Day'); const [isDeleted, setIsDeleted] = useState(false);
  const dates = getAllRecapDates(user.uid); const recap = getRecapFor(user.uid, selectedDate); const { label, tag } = formatRecapDate(selectedDate); const key = `${user.uid}_${selectedDate}`;
  useEffect(() => { setEditMode(false); setIsDeleted(false); return onValue(ref(db, `recaps/${key}`), (s) => { const v = s.val() || {}; if (v.deleted) setIsDeleted(true); if (v.title) setEditTitle(v.title); if (v.visibility) setVisibility(v.visibility); }); }, [selectedDate, db, key]);
  useEffect(() => { const off1 = onValue(ref(db, `recaps/${key}/likes`), (s) => { const v = s.val() || {}; setLikeCount(Object.keys(v).length); setLiked(!!v[user.uid]); }); const off3 = onValue(ref(db, `recaps/${key}/comments`), (s) => { const v = s.val() || {}; setComments(Object.entries(v).map(([id, c]) => ({ id, ...c }))); }); return () => { off1(); off3(); }; }, [selectedDate, user.uid, db, key]);
  const toggleLike = async () => { if (liked) await remove(ref(db, `recaps/${key}/likes/${user.uid}`)); else await set(ref(db, `recaps/${key}/likes/${user.uid}`), true); };
  const sendComment = async () => { if (!comment.trim()) return; await push(ref(db, `recaps/${key}/comments`), { userId: safeUid(user), username: safeName(profile), text: comment.trim(), createdAt: new Date().toISOString() }); setComment(''); };
  const deleteRecap = async () => { if (!window.confirm('Delete this Recap? Original posts will NOT be deleted.')) return; await update(ref(db, `recaps/${key}`), { deleted: true }); setIsDeleted(true); };
  const restoreRecap = async () => { await update(ref(db, `recaps/${key}`), { deleted: false }); setIsDeleted(false); };
  const saveTitle = async () => { if (!editTitle.trim()) return; await update(ref(db, `recaps/${key}`), { title: editTitle.trim() }); setEditMode(false); };
  if (isDeleted) return (<div className="card center"><h3>Recap Deleted</h3><button className="pill" style={{ marginTop: 10, background: '#ffc247', color: '#111' }} onClick={restoreRecap}>Restore Recap</button></div>);
  return (
    <>
      <div className="card" style={{ borderTop: '3px solid #ffc247' }}><div className="row-between"><b>My Recap</b><span className="tag" style={{ position: 'static' }}>{tag || 'Past'}</span></div><p className="small" style={{ margin: '6px 0' }}>Date marchithe aa roju Recap vasthundi - Real moments matrame.</p><input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} /><div className="chiprow">{dates.slice(0, 5).map((d) => { const f = formatRecapDate(d); return (<button key={d} className={`chip ${selectedDate === d ? 'on' : ''}`} onClick={() => setSelectedDate(d)}>{f.tag || d.slice(5)}</button>); })}</div>
        {recap.moments.length === 0 ? (<p className="small center" style={{ padding: 10 }}>No moments on {label}.</p>) : (<><p><span className="recap-weekday">{label}</span>{' '}• {recap.moments.length} real moments</p><div style={{ display: 'flex', gap: 6, marginTop: 10 }}>{recap.moments.slice(0, 4).map((m) => { const isImg = isImgUrl(m.media); return (<div key={m.id} style={{ flex: 1, aspectRatio: '1/1', borderRadius: 12, background: hue(m.hue), overflow: 'hidden' }}>{isImg ? (<img src={m.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />) : (<video src={m.media} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />)}</div>); })}</div>
          {editMode ? (<><input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} style={{ marginTop: 10 }} /><div style={{ display: 'flex', gap: 6 }}><button className="pill" style={{ flex: 1, marginTop: 8, background: '#ffc247', color: '#111' }} onClick={saveTitle}>Save</button><button className="pill" style={{ flex: 1, marginTop: 8 }} onClick={() => setEditMode(false)}>Cancel</button></div></>) : (<p style={{ marginTop: 10 }}><b>{editTitle}</b>{' '}<button onClick={() => setEditMode(true)}>Edit</button></p>)}
          <select value={visibility} onChange={async (e) => { setVisibility(e.target.value); await update(ref(db, `recaps/${key}`), { visibility: e.target.value }); }} style={{ marginTop: 8 }}><option value="private">Private - Only Me</option><option value="friends">Friends Only</option><option value="public">Public</option></select>
          <div style={{ display: 'flex', gap: 6, marginTop: 10 }}><button className="act" style={{ flex: 1, background: liked ? '#ff5a8a' : '#1a1a1a', color: '#fff' }} onClick={toggleLike}>{liked ? 'Liked' : 'Like'} {likeCount}</button><button className="pill" style={{ flex: 1 }}>Comments {comments.length}</button></div>
          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}><button className="pill" style={{ flex: 1 }} onClick={() => setRecapView({ dateKey: selectedDate, userId: user.uid })}>View Full</button><button className="pill" style={{ flex: 1 }} onClick={() => onExport(recap.moments, selectedDate)}>Export Video</button></div>
          <button className="pill" style={{ width: '100%', marginTop: 6, background: 'rgba(255,90,90,0.12)', color: '#ff5a5a' }} onClick={deleteRecap}>Delete Recap</button></>)}
      </div>
      <div className="card"><b>Comments ({comments.length})</b>{comments.map((c) => (<div key={c.id} style={{ marginTop: 8 }}><b>{c.username}</b>{' '}- {c.text}</div>))}<div style={{ display: 'flex', gap: 6, marginTop: 12 }}><input placeholder="Add comment..." value={comment} onChange={(e) => setComment(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendComment()} /><button className="pill" onClick={sendComment}>Send</button></div></div>
    </>
  );
        }

function PostCard({ p, user, profile, U, db, showToast, posts, onOpenMenu }) {
  const [comments, setComments] = useState([]); const [showComments, setShowComments] = useState(false); const [showMenu, setShowMenu] = useState(false); const [editMode, setEditMode] = useState(false); const [editCaption, setEditCaption] = useState(p.caption || ''); const [showShare, setShowShare] = useState(false); const [showReactions, setShowReactions] = useState(false); const [myReaction, setMyReaction] = useState(''); const [reactionCounts, setReactionCounts] = useState({}); const [likeCount, setLikeCount] = useState(0); const [viewUser, setViewUser] = useState(null); const [saved, setSaved] = useState(false);
  const u = U(p.userId); const isMe = p.userId === user.uid;
  useEffect(() => { const off1 = onValue(ref(db, `posts/${p.id}/likes`), (s) => { const v = s.val() || {}; setLikeCount(Object.keys(v).length); }); const off2 = onValue(ref(db, `posts/${p.id}/comments`), (s) => { const v = s.val() || {}; setComments(Object.entries(v).map(([id, c]) => ({ id, ...c }))); }); const off3 = onValue(ref(db, `posts/${p.id}/saves/${user.uid}`), (s) => { setSaved(!!s.val()); }); return () => { off1(); off2(); off3(); }; }, [p.id, db, user.uid]);
  useEffect(() => { return onValue(ref(db, `posts/${p.id}/reactions`), (s) => { const v = s.val() || {}; const counts = {}; Object.values(v).forEach((r) => { counts[r] = (counts[r] || 0) + 1; }); setReactionCounts(counts); setMyReaction(v[user.uid] || ''); }); }, [p.id, user.uid, db]);
  const react = async (emoji) => { if (myReaction === emoji) await remove(ref(db, `posts/${p.id}/reactions/${user.uid}`)); else await set(ref(db, `posts/${p.id}/reactions/${user.uid}`), emoji); setShowReactions(false); };
  const toggleSave = async () => { if (saved) { await remove(ref(db, `posts/${p.id}/saves/${user.uid}`)); showToast('Removed from Saved', ''); } else { await set(ref(db, `posts/${p.id}/saves/${user.uid}`), true); showToast('Saved!', 'Saved lo chudu'); } };
  const saveEdit = async () => { if (!editCaption.trim()) return; await update(ref(db, `posts/${p.id}`), { caption: editCaption.trim() }); setEditMode(false); };
  const deletePost = async () => { if (!window.confirm('Delete this post?')) return; await remove(ref(db, `posts/${p.id}`)); };
  const isVideo = p.type === 'reel' || p.type === 'REEL'; const isImageMedia = isImgUrl(p.media); const realTotal = likeCount + Object.values(reactionCounts).reduce((a, b) => a + b, 0);
  return (
    <div className="card">
      <div className="row-between"><div className="row"><div className="av" style={{ background: hue(u.hue), cursor: 'pointer' }} onClick={() => setViewUser(p.userId)}>{u.photo ? (<img src={u.photo} alt="" />) : (u.name || 'U')[0]}</div><div><b style={{ cursor: 'pointer' }} onClick={() => setViewUser(p.userId)}>{u.name}</b><div className="small">{timeAgo(p.createdAt)} ago • @{u.username}</div></div></div><button className="iconbtn" onClick={() => { if (onOpenMenu) onOpenMenu(); else setShowMenu(!showMenu); }}>...</button></div>
      {showMenu && (<div className="card" style={{ marginTop: 10, padding: 8 }}>{isMe ? (<><button className="pill" style={{ width: '100%', marginBottom: 6 }} onClick={() => { setEditCaption(p.caption || ''); setEditMode(true); setShowMenu(false); }}>Edit Post</button><button className="pill" style={{ width: '100%', background: 'rgba(255,90,90,0.12)', color: '#ff5a5a' }} onClick={deletePost}>Delete Post</button></>) : (<button className="pill" style={{ width: '100%' }} onClick={() => setShowMenu(false)}>Report</button>)}</div>)}
      <div className="bereal-wrap">{isVideo ? (<video controls src={p.media} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />) : isImageMedia ? (<img src={p.media} alt="rawly" />) : (<div style={{ width: '100%', height: '100%', background: hue(p.hue || 100) }} />)}<div className="bereal-mini">{isImageMedia ? (<img src={p.media} alt="" />) : null}</div><span className={isVideo ? 'tag clip' : 'tag'}>{isVideo ? 'CLIP' : 'PHOTO'}</span></div>
      {editMode ? (<><input value={editCaption} onChange={(e) => setEditCaption(e.target.value)} style={{ marginTop: 8 }} /><div style={{ display: 'flex', gap: 6, marginTop: 6 }}><button className="pill" style={{ flex: 1, background: '#ffc247', color: '#111' }} onClick={saveEdit}>Save</button><button className="pill" style={{ flex: 1 }} onClick={() => setEditMode(false)}>Cancel</button></div></>) : (<p style={{ marginTop: 8 }}>{p.caption}</p>)}
      <div className="rawly-actions">
        <button className="rawly-action-btn" onClick={() => setShowReactions(!showReactions)}><span className="rawly-action-icon">{myReaction ? '❤️' : '♡'}</span><span>Like</span><span className="rawly-action-count">{realTotal > 0 ? realTotal : ''}</span></button>
        <button className="rawly-action-btn" onClick={() => setShowComments(!showComments)}><span className="rawly-action-icon">💬</span><span>Comment</span><span className="rawly-action-count">{comments.length > 0 ? comments.length : ''}</span></button>
        <button className="rawly-action-btn" onClick={() => setShowShare(true)}><span className="rawly-action-icon">✈</span><span>Share</span></button>
        <button className="rawly-action-btn" onClick={toggleSave}><span className="rawly-action-icon">{saved ? '🔖' : '🔖'}</span><span>{saved ? 'Saved' : 'Save'}</span></button>
      </div>
      {showReactions && (<div className="rawly-react-pop">{['❤️', '🔥', '😂', '😮', '😢', '👏'].map((e) => (<span key={e} style={{ cursor: 'pointer' }} onClick={() => react(e)}>{e}</span>))}</div>)}
      {showComments && (<div style={{ marginTop: 12, borderTop: '1px solid #222', paddingTop: 10 }}><NestedComments postId={p.id} user={user} profile={profile} db={db} /></div>)}
      {showShare && (<ShareSheet item={p} type={isVideo ? 'clip' : 'post'} user={user} profile={profile} db={db} onClose={() => setShowShare(false)} showToast={showToast} />)}
      {viewUser && (<UserProfileSheet userId={viewUser} U={U} posts={posts || []} onClose={() => setViewUser(null)} user={user} profile={profile} showToast={showToast} />)}
    </div>
  );
          }

async function exportRecapVideo(moments, opts, onProgress) {
  if (!moments || !moments.length) throw new Error('No moments to export');
  const { durationPer = 3, title = 'My RAWLY Day', watermark = true } = opts || {};
  const canvas = document.createElement('canvas'); canvas.width = 720; canvas.height = 1280; const ctx = canvas.getContext('2d');
  const loadImg = (src) => new Promise((res) => { if (!isImgUrl(src)) { res(null); return; } const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  const loadVideo = (src) => new Promise((res) => { if (!isVidUrl(src)) { res(null); return; } const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.onloadeddata = () => res(v); v.onerror = () => res(null); v.src = src; });
  const imgs = await Promise.all(moments.map((m) => loadImg(m.media))); const vids = await Promise.all(moments.map((m) => loadVideo(m.media)));
  const stream = canvas.captureStream(30); let rec = null; const tryTypes = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4']; let picked = ''; for (const t of tryTypes) { if (window.MediaRecorder && MediaRecorder.isTypeSupported(t)) { picked = t; break; } }
  try { rec = picked ? new MediaRecorder(stream, { mimeType: picked, videoBitsPerSecond: 5000000 }) : new MediaRecorder(stream); } catch (e) { rec = new MediaRecorder(stream); }
  const chunks = []; rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); }; const done = new Promise((res) => { rec.onstop = res; }); rec.start();
  const totalFrames = moments.length * durationPer * 30 + 90;
  const drawFrame = (frame) => { ctx.fillStyle = '#101114'; ctx.fillRect(0, 0, 720, 1280); if (frame < 45) { ctx.fillStyle = '#ffc247'; ctx.font = '800 64px "Bricolage Grotesque", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('RAWLY', 360, 560); ctx.fillStyle = '#fff'; ctx.font = '600 28px "Bricolage Grotesque", sans-serif'; ctx.fillText(title, 360, 620); } else if (frame >= totalFrames - 45) { ctx.fillStyle = '#ffc247'; ctx.font = '800 48px "Bricolage Grotesque", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(watermark ? 'Made on RAWLY' : 'RAWLY', 360, 640); } else { const idx = Math.min(Math.floor((frame - 45) / (durationPer * 30)), moments.length - 1); const m = moments[idx] || {}; const im = imgs[idx]; const vd = vids[idx]; if (vd) { try { if (vd.paused) vd.play().catch(() => {}); } catch (e) {} const scale = Math.max(720 / (vd.videoWidth || 720), 1280 / (vd.videoHeight || 1280)); const w = (vd.videoWidth || 720) * scale; const h = (vd.videoHeight || 1280) * scale; ctx.drawImage(vd, (720 - w) / 2, (1280 - h) / 2, w, h); } else if (im) { const scale = Math.max(720 / im.width, 1280 / im.height); const w = im.width * scale; const h = im.height * scale; ctx.drawImage(im, (720 - w) / 2, (1280 - h) / 2, w, h); } ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 1080, 720, 200); ctx.fillStyle = '#fff'; ctx.font = '600 26px "Bricolage Grotesque", sans-serif'; ctx.textAlign = 'left'; ctx.fillText((m.type || '').toUpperCase(), 30, 1130); } if (onProgress) onProgress(Math.round((frame / totalFrames) * 100)); };
  try { for (let f = 0; f < totalFrames; f++) { drawFrame(f); await new Promise((r) => setTimeout(r, 1000 / 30)); } } finally { try { if (rec.state !== 'inactive') rec.stop(); } catch (e) {} vids.forEach((v) => { if (v) { try { v.pause(); v.src = ''; } catch (e) {} } }); }
  await done; const outType = picked && picked.includes('mp4') ? 'video/mp4' : 'video/webm'; return new Blob(chunks, { type: outType });
}

function ClipsTab({ user, profile, posts, U, db, showToast, setTab }) {
  const [activeId, setActiveId] = useState(null); const [paused, setPaused] = useState({}); const [likedMap, setLikedMap] = useState({}); const [savedMap, setSavedMap] = useState({}); const [muted, setMuted] = useState(false); const [showCommentsFor, setShowCommentsFor] = useState(null); const [showShareClip, setShowShareClip] = useState(null); const [countsMap, setCountsMap] = useState({}); const [viewUser, setViewUser] = useState(null);
  const wrapRef = useRef(null); const videoRefs = useRef({});
  const clips = (posts || []).filter((p) => (p.type === 'REEL' || p.type === 'reel') && p.media).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  useEffect(() => { const wrap = wrapRef.current; if (!wrap) return; const obs = new IntersectionObserver((entries) => { entries.forEach((en) => { if (en.isIntersecting) { setActiveId(en.target.dataset.id); const pid = en.target.dataset.id; if (pid) push(ref(db, `posts/${pid}/views`), { viewer: safeUid(user), at: new Date().toISOString() }).catch(() => {}); } }); }, { root: wrap, threshold: 0.6 }); wrap.querySelectorAll('.clipSec').forEach((el) => obs.observe(el)); return () => obs.disconnect(); }, [clips.length]);
  useEffect(() => { Object.entries(videoRefs.current).forEach(([id, v]) => { if (!v) return; if (id === activeId && !paused[id]) v.play().catch(() => {}); else v.pause(); v.muted = muted; }); }, [activeId, paused, muted]);
  useEffect(() => { const offs = clips.slice(0, 12).map((p) => { const o1 = onValue(ref(db, `posts/${p.id}/comments`), (s) => { const v = s.val() || {}; setCountsMap((prev) => ({ ...prev, [p.id]: { ...(prev[p.id] || {}), comments: Object.keys(v).length } })); }); const o2 = onValue(ref(db, `posts/${p.id}/views`), (s) => { const v = s.val() || {}; setCountsMap((prev) => ({ ...prev, [p.id]: { ...(prev[p.id] || {}), views: Object.keys(v).length } })); }); const o3 = onValue(ref(db, `posts/${p.id}/likes`), (s) => { const v = s.val() || {}; setCountsMap((prev) => ({ ...prev, [p.id]: { ...(prev[p.id] || {}), likes: Object.keys(v).length } })); }); const o4 = onValue(ref(db, `posts/${p.id}/saves`), (s) => { const v = s.val() || {}; setCountsMap((prev) => ({ ...prev, [p.id]: { ...(prev[p.id] || {}), saves: Object.keys(v).length } })); }); const o5 = onValue(ref(db, `posts/${p.id}/reposts`), (s) => { const v = s.val() || {}; setCountsMap((prev) => ({ ...prev, [p.id]: { ...(prev[p.id] || {}), reposts: Object.keys(v).length } })); }); return () => { o1(); o2(); o3(); o4(); o5(); }; }); return () => offs.forEach((o) => o && o()); }, [clips.length]);
  const togglePause = (id) => { setPaused((prev) => ({ ...prev, [id]: !prev[id] })); };
  const toggleLike = async (p) => { const isLiked = !!likedMap[p.id]; setLikedMap((prev) => ({ ...prev, [p.id]: !isLiked })); try { if (isLiked) await remove(ref(db, `posts/${p.id}/likes/${user.uid}`)); else await set(ref(db, `posts/${p.id}/likes/${user.uid}`), true); } catch (e) {} };
  const toggleSave = async (p) => { const isSaved = !!savedMap[p.id]; setSavedMap((prev) => ({ ...prev, [p.id]: !isSaved })); try { if (isSaved) await remove(ref(db, `posts/${p.id}/saves/${user.uid}`)); else await set(ref(db, `posts/${p.id}/saves/${user.uid}`), true); } catch (e) {} showToast(isSaved ? 'Removed from Saved' : 'Saved!', ''); };
  const doRepost = async (p) => { try { await push(ref(db, `posts/${p.id}/reposts`), { userId: safeUid(user), createdAt: new Date().toISOString() }); showToast('Reposted!', ''); } catch (e) {} };
  if (!clips.length) return (<><div className="topbar"><div className="logo-premium">RAWLY<span>.</span></div><b>Clips</b></div><div className="center" style={{ padding: 40 }}><h2>No Live Clips Yet</h2><p className="small">Real clip record chesi post cheste - Ikkada vasthundi. Fake clip chupincham.</p><button className="pill large" style={{ background: '#ff5a8a', color: '#fff', marginTop: 14, padding: 12 }} onClick={() => setTab('capture')}>Record a Clip</button></div></>);
  return (
    <>
      <div className="clipsWrap" ref={wrapRef}>
        {clips.map((p) => { const u = U(p.userId); const isPaused = !!paused[p.id]; const isLiked = !!likedMap[p.id]; const isSaved = !!savedMap[p.id]; const isVid = isVidUrl(p.media); const c = countsMap[p.id] || {}; return (
          <section key={p.id} data-id={p.id} className="clipSec" onClick={() => togglePause(p.id)} style={{ background: '#000', position: 'relative' }}>
            {isVid ? (<video ref={(el) => { if (el) videoRefs.current[p.id] = el; }} src={p.media} loop playsInline muted={muted} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', background: '#000' }} />) : (<div style={{ position: 'absolute', inset: 0, background: hue(p.hue || 200) }} />)}
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(transparent 55%, rgba(0,0,0,.75) 100%)', pointerEvents: 'none' }} />
            {isPaused && (<div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 64, color: '#fff' }}>▶</div>)}
            <div className="clips-overlay-top"><div className="clips-overlay-title">RAWLY CLIPS</div><div className="captured-live-pill"><span className="live-dot" />Captured live</div></div>
            <div className="clip-rail" onClick={(e) => e.stopPropagation()}>
              <div className="clip-rail-avatar" style={{ background: hue(u.hue), cursor: 'pointer' }} onClick={() => setViewUser(p.userId)}>{u.photo ? (<img src={u.photo} alt="" />) : (u.name || 'M').slice(0, 2).toUpperCase()}</div>
              <button className="clip-rail-btn" onClick={() => toggleLike(p)}><svg viewBox="0 0 24 24" width="32" height="32" fill={isLiked ? '#ff5a5a' : 'none'} stroke={isLiked ? '#ff5a5a' : '#fff'} strokeWidth="1.8"><path d="M12 20.5 C6 16.5 3 13.2 3 9.5 C3 6.2 5.5 4 8 4 C9.8 4 11.2 5 12 6.5 C12.8 5 14.2 4 16 4 C18.5 4 21 6.2 21 9.5 C21 13.2 18 16.5 12 20.5 Z" /></svg><span>{fmtNum(c.likes || 0)}</span></button>
              <button className="clip-rail-btn" onClick={() => setShowCommentsFor(showCommentsFor === p.id ? null : p.id)}><svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#fff" strokeWidth="1.8"><path d="M3 4 H21 V16 H8 L3 20 Z" /></svg><span>{fmtNum(c.comments || 0)}</span></button>
              <button className="clip-rail-btn" onClick={() => setShowShareClip(p)}><svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#fff" strokeWidth="1.8"><path d="M3 11.5 L21 3 L14 21 L11 14 Z" /></svg><span>Share</span></button>
              <button className="clip-rail-btn" onClick={() => toggleSave(p)}><svg viewBox="0 0 24 24" width="32" height="32" fill={isSaved ? '#ffc247' : 'none'} stroke={isSaved ? '#ffc247' : '#fff'} strokeWidth="1.8"><path d="M6 3 H18 V21 L12 16.5 L6 21 Z" /></svg><span>{fmtNum(c.saves || 0)}</span></button>
              <button className="clip-rail-btn" onClick={() => doRepost(p)}><svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#fff" strokeWidth="1.8"><path d="M4 7 H14 L10 3.5" /><path d="M20 17 H10 L14 20.5" /></svg><span>{fmtNum(c.reposts || 0)}</span></button>
              <div className="clip-rail-btn" style={{ cursor: 'default' }}><svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#fff" strokeWidth="1.8"><path d="M2 12 C5 6 9 4 12 4 C15 4 19 6 22 12 C19 18 15 20 12 20 C9 20 5 18 2 12 Z" /><circle cx="12" cy="12" r="3.2" /></svg><span>{fmtNum(c.views || 0)}</span></div>
              <button className="clip-rail-btn" onClick={() => setMuted(!muted)}><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#fff" strokeWidth="1.8"><path d="M4 10 V14 H7 L13 19 V5 L7 10 Z" /><path d="M16 8 C17.5 10 17.5 14 16 16" /></svg></button>
            </div>
            <div className="clip-bottom" onClick={(e) => e.stopPropagation()}><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><b className="clip-username" style={{ cursor: 'pointer' }} onClick={() => setViewUser(p.userId)}>@{u.username}</b><span className="clip-friends-pill">Friends</span></div>{p.caption ? (<p className="clip-caption" style={{ margin: '10px 0 6px' }}>{p.caption}</p>) : null}{p.musicName && p.musicName !== 'No Music' && (<div className="row" style={{ marginTop: 8 }}><span style={{ fontSize: 14 }}>🎵</span><span className="small" style={{ color: '#fff' }}>{p.musicName}</span>{p.musicUrl && (<audio src={p.musicUrl} loop autoPlay muted={muted} style={{ display: 'none' }} />)}</div>)}<p className="clip-meta" style={{ margin: 0 }}>{timeAgo(p.createdAt)} ago · 11s</p>{showCommentsFor === p.id && (<div className="card" style={{ background: '#1c1e24', marginTop: 12 }}><b>Comments</b><NestedComments postId={p.id} user={user} profile={profile} db={db} /></div>)}</div>
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, background: 'rgba(255,255,255,0.2)' }}><div style={{ height: '100%', background: '#fff', width: '30%' }} /></div>
          </section>); })}
        <section className="clipSec" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 20, textAlign: 'center', background: '#101114' }}><h2>You are all caught up.</h2><button className="pill large" style={{ background: '#ff5a8a', color: '#fff', marginTop: 14, padding: 12 }} onClick={() => setTab('capture')}>Record a Clip</button></section>
      </div>
      {showShareClip && (<ShareSheet item={showShareClip} type="clip" user={user} profile={profile} db={db} onClose={() => setShowShareClip(null)} showToast={showToast} />)}
      {viewUser && (<UserProfileSheet userId={viewUser} U={U} posts={posts} onClose={() => setViewUser(null)} user={user} profile={profile} showToast={showToast} />)}
    </>
  );
        }

    // RAWLY - App.js - COMPLETE - PART 1 to 8 Done
// PART 1 - Imports + Firebase + Helpers + MUSIC + RawlyLogo + LoginScreen
// PART 2 - App + HomeTab + StoryViewer + NotifSheet
// PART 3 - NestedComments + ShareSheet + UserProfileSheet + ChatTab + SettingsSheet + RecapViewer
// PART 4 - CaptureTab + FriendsTab
// PART 5 - ProfileTab + ProfileRecapSingle
// PART 6 - PostCard - Like / Comment / Share / Save - Photo Laage
// PART 7 - exportRecapVideo + ClipsTab
// PART 8 - Ee Final Check - Kindha Code - Paste Chey - App - Run Avthundi

if (typeof window !== 'undefined') {
  window.addEventListener('error', (e) => { if (String(e.message || '').includes('ResizeObserver')) e.stopImmediatePropagation(); });
  if (!window.__rawly_ready) { window.__rawly_ready = true; console.log('RAWLY - App.js Loaded - All 8 Parts OK'); }
}
