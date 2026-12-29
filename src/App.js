import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import { getDatabase, ref, onValue, push, set, update, remove, get } from 'firebase/database';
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
const auth = getAuth(app);
const db = getDatabase(app);
const provider = new GoogleAuthProvider();

const MUSIC_TRACKS = [
  { id: 1, name: 'Telugu Lo-Fi', artist: 'RAWLY Beats', cat: 'Telugu', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, name: 'Mass Beat', artist: 'RAWLY Beats', cat: 'Mass', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, name: 'Chill Vibes', artist: 'RAWLY Beats', cat: 'Chill', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
  { id: 4, name: 'Love Feel', artist: 'RAWLY Beats', cat: 'Love', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
  { id: 5, name: 'Trending Now', artist: 'RAWLY Beats', cat: 'Trending', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3' },
];
const MUSIC_CATEGORIES = ['All', 'Telugu', 'Mass', 'Chill', 'Love', 'Trending'];
const CHAT_STICKERS = ['❤️', '🔥', '😂', '😮', '😢', '👍', '🎉', '💯'];
const REACTIONS = ['❤️', '😂', '😮', '😢', '🔥', '👍'];
const REALMOJIS = ['❤️', '😂', '😮', '😲', '🔥', '👍', '😍', '🤯'];

// ---------- HELPERS ----------
const safeUid = (u) => u?.uid || 'anon';
const safeName = (p) => p?.name || p?.username || 'User';
const isVidUrl = (u) => typeof u === 'string' && (u.startsWith('data:video') || /\.(mp4|webm|mov)(\?|$)/i.test(u));
const isImgUrl = (u) => typeof u === 'string' && (u.startsWith('data:image') || /\.(jpg|jpeg|png|gif|webp)(\?|$)/i.test(u));
const timeAgo = (t) => {
  if (!t) return 'now';
  const d = (Date.now() - new Date(t).getTime()) / 1000;
  if (d < 60) return 'now';
  if (d < 3600) return Math.floor(d / 60) + 'm';
  if (d < 86400) return Math.floor(d / 3600) + 'h';
  return Math.floor(d / 86400) + 'd';
};
const getRecapDateKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const getFrontCameraStream = async () => navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 640 } }, audio: false });
const applyZoomToStream = async (stream, z) => {
  try {
    const t = stream?.getVideoTracks?.()[0];
    const c = t?.getCapabilities?.();
    if (c?.zoom) await t.applyConstraints({ advanced: [{ zoom: Math.min(Math.max(z, c.zoom.min), c.zoom.max) }] });
  } catch {}
};
const applyFlashToStream = async (stream, on) => {
  try {
    const t = stream?.getVideoTracks?.()[0];
    const c = t?.getCapabilities?.();
    if (c?.torch) { await t.applyConstraints({ advanced: [{ torch: on }] }); return true; }
  } catch {}
  return false;
};
const addWatermark = (canvas) => {
  try {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    const w = canvas.width, h = canvas.height;
    ctx.fillRect(w - 92, h - 32, 84, 24);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Arial'; ctx.fillText('RAWLY', w - 82, h - 15);
  } catch {}
};

// ---------- APP ----------
export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('home');
  const [toast, setToast] = useState(null);
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [savedIds, setSavedIds] = useState([]);
  const [openMenuPost, setOpenMenuPost] = useState(null);
  const [recapView, setRecapView] = useState(null);
  const [captureMode, setCaptureMode] = useState('photo');
  const [showSettings, setShowSettings] = useState(false);
  const [exportState, setExportState] = useState({ exporting: false, progress: 0, url: '' });
  const [settings, setSettings] = useState({ notifications: true, privateAcc: false, showActivity: true });

  const showToast = (title, sub = '') => { setToast({ title, sub }); setTimeout(() => setToast(null), 2200); };

  useEffect(() => onAuthStateChanged(auth, (u) => { setUser(u); setLoading(false); }), []);

  useEffect(() => {
    if (!user) return;
    const off1 = onValue(ref(db, 'users/' + user.uid), s => setProfile({ id: user.uid, ...s.val() }));
    const off2 = onValue(ref(db, 'posts'), s => { const v = s.val() || {}; setPosts(Object.entries(v).map(([id, p]) => ({ id, ...p })).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))); });
    const off3 = onValue(ref(db, 'stories'), s => { const v = s.val() || {}; setStories(Object.entries(v).map(([id, p]) => ({ id, ...p })).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))); });
    const off4 = onValue(ref(db, 'users'), s => { const v = s.val() || {}; setAllUsers(Object.entries(v).map(([id, u]) => ({ id, ...u }))); });
    return () => { off1(); off2(); off3(); off4(); };
  }, [user]);

  const getRecapFor = (uid, dateKey) => {
    const all = [...posts, ...stories].filter(p => p.userId === uid && getRecapDateKey(new Date(p.createdAt)) === dateKey);
    return { dateKey, moments: all.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)) };
  };
  const getAllRecapDates = (uid) => {
    const keys = new Set([...posts, ...stories].filter(p => p.userId === uid).map(p => getRecapDateKey(new Date(p.createdAt))));
    return [...keys].sort().reverse();
  };
  const formatRecapDate = (dk) => {
    const d = new Date(dk + 'T12:00:00');
    const today = getRecapDateKey(); const yest = getRecapDateKey(new Date(Date.now() - 86400000));
    return { label: dk === today ? 'Today' : dk === yest ? 'Yesterday' : d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }), tag: dk === today ? 'Today' : dk === yest ? 'Yesterday' : 'Past Day' };
  };
  const handleExportRecap = async (moments) => {
    if (!moments?.length) return;
    setExportState({ exporting: true, progress: 0, url: '' });
    const blob = await exportRecapVideo(moments, { title: 'My RAWLY Day', durationPer: 3 }, (p) => setExportState(s => ({ ...s, progress: p })));
    setExportState({ exporting: false, progress: 100, url: URL.createObjectURL(blob) });
    showToast('Recap Exported!', 'Video ready — Download chey');
  };
  const onToggleSave = (id) => setSavedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  if (loading) return <div className="app splash"><div className="logo-premium">RAWLY<span>.</span></div><p className="splash-sub">Loading...</p></div>;
  if (!user) return <LoginScreen showToast={showToast} />;
  if (!profile?.username) return <SetupScreen user={user} showToast={showToast} />;

  const friends = profile?.friends ? Object.keys(profile.friends) : [];

  return (
    <div className="app">
      <div className="topbar">
        <div className="logo-premium">RAWLY<span>.</span></div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="iconbtn" onClick={() => { setCaptureMode('story'); setTab('capture'); }}>✨</button>
          <button className="iconbtn" onClick={() => setShowSettings(true)}>⚙️</button>
        </div>
      </div>

      {tab === 'home' && <HomeTab posts={posts} stories={stories} user={user} profile={profile} allUsers={allUsers} db={db} showToast={showToast} setTab={setTab} setCaptureMode={setCaptureMode} onOpenMenu={setOpenMenuPost} savedIds={savedIds} onToggleSave={onToggleSave} setRecapView={setRecapView} />}
      {tab === 'clips' && <ClipsTab posts={posts} user={user} profile={profile} db={db} showToast={showToast} savedIds={savedIds} onToggleSave={onToggleSave} />}
      {tab === 'capture' && <CaptureTab setTab={setTab} showToast={showToast} db={db} user={user} profile={profile} startMode={captureMode} onModeUsed={() => setCaptureMode('photo')} allUsers={allUsers} />}
      {tab === 'chat' && <ChatTab user={user} profile={profile} allUsers={allUsers} db={db} showToast={showToast} />}
      {tab === 'profile' && <ProfileTab user={user} profile={profile} friends={friends} posts={posts} stories={stories} showToast={showToast} db={db} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={handleExportRecap} exportState={exportState} onOpenSettings={() => setShowSettings(true)} savedIds={savedIds} onToggleSave={onToggleSave} />}

      {/* FLOATING PILL BOTTOM NAV - Black Theme */}
      <nav className="bnav">
        <button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}><span className="bnav-ico">⌂</span><span>Home</span></button>
        <button className={tab === 'clips' ? 'on' : ''} onClick={() => setTab('clips')}><span className="bnav-ico">▶</span><span>Clips</span></button>
        <button className={tab === 'capture' ? 'on' : ''} onClick={() => setTab('capture')}><span className="bnav-ico">◎</span><span>Capture</span></button>
        <button className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}><span className="bnav-ico">💬</span><span>Chat</span></button>
        <button className={tab === 'profile' ? 'on' : ''} onClick={() => setTab('profile')}><span className="bnav-ico">○</span><span>Profile</span></button>
      </nav>

      {openMenuPost && <PostMenuModal p={openMenuPost} onClose={() => setOpenMenuPost(null)} db={db} user={user} showToast={showToast} />}
      {recapView && <RecapViewer recapView={recapView} onClose={() => setRecapView(null)} getRecapFor={getRecapFor} posts={posts} stories={stories} user={user} profile={profile} db={db} onExport={handleExportRecap} exportState={exportState} />}
      {showSettings && <SettingsSheet onClose={() => setShowSettings(false)} settings={settings} setSettings={setSettings} profile={profile} showToast={showToast} />}
      {toast && <div className="toast"><span style={{ fontSize: 22 }}>✅</span><div><b style={{ fontSize: 14 }}>{toast.title}</b><div className="small">{toast.sub}</div></div></div>}
    </div>
  );
}

function LoginScreen({ showToast }) {
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [isSignup, setIsSignup] = useState(false);
  const [busy, setBusy] = useState(false);

  const google = async () => {
    try { await signInWithPopup(auth, provider); showToast('Welcome!', 'Google tho login ayyav'); }
    catch (e) { window.alert(e.message); }
  };
  const submit = async () => {
    if (!email || !pass) { showToast('Email + Password ivvu', ''); return; }
    setBusy(true);
    try {
      if (isSignup) { await createUserWithEmailAndPassword(auth, email, pass); showToast('Account Created!', 'Ippudu username pettu'); }
      else { await signInWithEmailAndPassword(auth, email, pass); showToast('Welcome Back!', ''); }
    } catch (e) { window.alert(e.message); }
    setBusy(false);
  };

  return (
    <div className="app login-screen">
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        <div className="logo-premium" style={{ fontSize: 48 }}>RAWLY<span>.</span></div>
        <div className="logo-letters">R E A L &nbsp; O N L Y</div>
        <p className="tagline" style={{ marginTop: 18 }}>Real Moments.<br />No Filters. No Fake.</p>
        <p className="small" style={{ marginTop: 8 }}>Front + Back Dual Camera • Real Time Only</p>
      </div>
      <div className="login-card">
        <input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
        <input placeholder="Password" type="password" value={pass} onChange={e => setPass(e.target.value)} style={{ marginTop: 10 }} />
        <button className="pill large" style={{ width: '100%', marginTop: 14 }} onClick={submit} disabled={busy}>{busy ? 'Wait...' : isSignup ? 'Create Account →' : 'Login →'}</button>
        <button className="login-outline" onClick={() => setIsSignup(!isSignup)}>{isSignup ? 'Already have account? Login' : "No account? Sign Up"}</button>
        <div className="login-divider"><span>OR</span></div>
        <button className="google-btn" onClick={google}>G &nbsp; Continue with Google</button>
      </div>
      <p className="small center" style={{ marginTop: 16 }}>Gallery upload ledu • Screenshot ledu • Only Real Time</p>
    </div>
  );
}

function SetupScreen({ user, showToast }) {
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (username.trim().length < 3) { showToast('Username chinna ga undi', 'Min 3 letters'); return; }
    if (!name.trim()) { showToast('Name pettu', ''); return; }
    setBusy(true);
    try {
      const snap = await get(ref(db, 'users'));
      const all = snap.val() || {};
      const taken = Object.values(all).some(u => (u.username || '').toLowerCase() === username.trim().toLowerCase());
      if (taken) { showToast('Username taken', 'Inko username try chey'); setBusy(false); return; }
      await set(ref(db, 'users/' + user.uid), {
        username: username.trim().toLowerCase(), name: name.trim(), bio: bio.trim(),
        photo: user.photoURL || '', email: user.email || '',
        hue: Math.floor(Math.random() * 360), createdAt: new Date().toISOString()
      });
      showToast('Welcome to RAWLY!', '@' + username.trim().toLowerCase());
    } catch (e) { window.alert(e.message); }
    setBusy(false);
  };

  return (
    <div className="app login-screen">
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <div className="logo-premium" style={{ fontSize: 40 }}>RAWLY<span>.</span></div>
        <p className="tagline" style={{ marginTop: 12 }}>Almost Done!</p>
        <p className="small">Nee RAWLY identity create chey</p>
      </div>
      <div className="login-card">
        <input placeholder="@username — min 3 letters" value={username} onChange={e => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, ''))} />
        <input placeholder="Full Name" value={name} onChange={e => setName(e.target.value)} style={{ marginTop: 10 }} />
        <input placeholder="Bio — ex: Real only ✨" value={bio} onChange={e => setBio(e.target.value)} style={{ marginTop: 10 }} />
        <button className="pill large" style={{ width: '100%', marginTop: 14 }} onClick={save} disabled={busy}>{busy ? 'Saving...' : 'Start RAWLY →'}</button>
      </div>
    </div>
  );
}

function SettingsSheet({ onClose, settings, setSettings, profile, showToast }) {
  const toggle = (k) => setSettings(s => ({ ...s, [k]: !s[k] }));
  const logout = async () => { await signOut(auth); showToast('Logged Out', 'Malli raa!'); };

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><b style={{ fontSize: 20 }}>Settings</b><button className="iconbtn" onClick={onClose}>X</button></div>
        <div className="row" style={{ margin: '16px 0' }}>
          <div className="av">{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'A')[0]}</div>
          <div><b>{profile?.name}</b><div className="small">@{profile?.username}</div></div>
        </div>
        <p className="section-caption">Preferences</p>
        <div className="set-list">
          <div className="set-row" onClick={() => toggle('notifications')}><span style={{ fontSize: 20 }}>🔔</span><div style={{ flex: 1 }}><b style={{ fontSize: 14 }}>Notifications</b><div className="small">New RAWLY alerts</div></div><button className={`toggle ${settings.notifications ? 'on' : ''}`} /></div>
          <div className="set-row" onClick={() => toggle('privateAcc')}><span style={{ fontSize: 20 }}>🔒</span><div style={{ flex: 1 }}><b style={{ fontSize: 14 }}>Private Account</b><div className="small">Only friends chudagalaru</div></div><button className={`toggle ${settings.privateAcc ? 'on' : ''}`} /></div>
          <div className="set-row" onClick={() => toggle('showActivity')}><span style={{ fontSize: 20 }}>👁️</span><div style={{ flex: 1 }}><b style={{ fontSize: 14 }}>Show Activity</b><div className="small">Online status chupinchu</div></div><button className={`toggle ${settings.showActivity ? 'on' : ''}`} /></div>
        </div>
        <p className="section-caption">About</p>
        <div className="set-list">
          <div className="set-row"><span style={{ fontSize: 20 }}>🖤</span><div style={{ flex: 1 }}><b style={{ fontSize: 14 }}>Theme</b><div className="small">Black Theme — Always ON</div></div><span className="small">● Black</span></div>
          <div className="set-row"><span style={{ fontSize: 20 }}>ℹ️</span><div style={{ flex: 1 }}><b style={{ fontSize: 14 }}>RAWLY v1.0</b><div className="small">Real Only • No Filters</div></div></div>
        </div>
        <button className="pill large" style={{ width: '100%', marginTop: 20, background: '#ff3b30', color: '#fff' }} onClick={logout}>Log Out</button>
        <p className="small center" style={{ marginTop: 12 }}>Made with 🖤 in India</p>
      </div>
    </div>
  );
}

function DualMedia({ p, style }) {
  return (
    <div className="dual-media" style={style}>
      {isVidUrl(p.media) ? <video src={p.media} autoPlay loop playsInline muted className="dual-back" /> : isImgUrl(p.media) ? <img src={p.media} alt="" className="dual-back" /> : <div className="dual-back" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 60 }}>📸</div>}
      {p.frontMedia && (isVidUrl(p.frontMedia) ? <video src={p.frontMedia} autoPlay loop playsInline muted className="dual-front" /> : <img src={p.frontMedia} alt="" className="dual-front" />)}
      {p.isLate && <span className="late-badge">LATE</span>}
      <span className="dual-watermark">RAWLY</span>
    </div>
  );
}

function RealCountBadge({ postId, db }) {
  const [n, setN] = useState(0);
  useEffect(() => onValue(ref(db, `realreactions/${postId}`), s => setN(Object.keys(s.val() || {}).length)), [db, postId]);
  if (!n) return null;
  return <span style={{ position: 'absolute', bottom: 8, left: 8, background: 'rgba(0,0,0,.6)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '4px 8px', borderRadius: 99, zIndex: 5 }}>🔥 {n} Real</span>;
}

  function PostMenuModal({ p, onClose, db, user, showToast }) {
  const doAction = async (action) => {
    try {
      if (action === 'delete') { if (window.confirm('Delete this post?')) { await remove(ref(db, `posts/${p.id}`)); showToast('Deleted', ''); } }
      if (action === 'report') { await push(ref(db, 'reports'), { postId: p.id, by: user.uid, createdAt: new Date().toISOString() }); showToast('Reported', 'Team chusthundi'); }
      if (action === 'copy') { navigator.clipboard?.writeText(p.caption || ''); showToast('Copied!', 'Caption copy ayyindi'); }
    } catch (e) { window.alert(e.message); }
    onClose();
  };
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><b style={{ fontSize: 18 }}>Post Options</b><button className="iconbtn" onClick={onClose}>X</button></div>
        <div className="set-list" style={{ marginTop: 14 }}>
          <div className="set-row" onClick={() => doAction('copy')}><span>📋</span><b style={{ fontSize: 14 }}>Copy Caption</b></div>
          <div className="set-row" onClick={() => doAction('report')}><span>🚩</span><b style={{ fontSize: 14 }}>Report Post</b></div>
          {p.userId === user.uid && <div className="set-row" onClick={() => doAction('delete')}><span>🗑️</span><b style={{ fontSize: 14, color: '#ff3b30' }}>Delete Post</b></div>}
        </div>
      </div>
    </div>
  );
}

function PostCard({ p, user, profile, U, db, showToast, posts, onOpenMenu, savedIds, onToggleSave }) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [showComments, setShowComments] = useState(false);
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState([]);
  const [replyTo, setReplyTo] = useState(null);
  const [showReal, setShowReal] = useState(false);
  const [realList, setRealList] = useState([]);
  const [myReal, setMyReal] = useState(null);
  const u = U(p.userId);
  const isSaved = (savedIds || []).includes(p.id);

  useEffect(() => onValue(ref(db, `likes/${p.id}`), s => { const v = s.val() || {}; setLikeCount(Object.keys(v).length); setLiked(!!v[user.uid]); }), [db, p.id, user.uid]);
  useEffect(() => onValue(ref(db, `comments/${p.id}`), s => { const v = s.val() || {}; setComments(Object.entries(v).map(([id, c]) => ({ id, ...c })).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))); }), [db, p.id]);
  useEffect(() => onValue(ref(db, `realreactions/${p.id}`), s => { const v = s.val() || {}; setRealList(Object.entries(v).map(([id, r]) => ({ id, ...r }))); setMyReal((s.val() || {})[user.uid]?.emoji || null); }), [db, p.id, user.uid]);

  const toggleLike = async () => {
    if (liked) await remove(ref(db, `likes/${p.id}/${user.uid}`));
    else await set(ref(db, `likes/${p.id}/${user.uid}`), { uid: user.uid, createdAt: new Date().toISOString() });
  };
  const sendComment = async () => {
    if (!comment.trim()) return;
    await push(ref(db, `comments/${p.id}`), { uid: user.uid, name: safeName(profile), text: comment.trim(), replyTo: replyTo?.id || null, replyToName: replyTo?.name || '', createdAt: new Date().toISOString() });
    setComment(''); setReplyTo(null);
  };
  const sendReal = async (emoji) => {
    await set(ref(db, `realreactions/${p.id}/${user.uid}`), { uid: user.uid, name: safeName(profile), emoji, createdAt: new Date().toISOString() });
    showToast('Real Reaction Sent!', emoji); setShowReal(false);
  };

  return (
    <article className="post">
      <div className="post-head">
        <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
        <div style={{ flex: 1 }}><b style={{ fontSize: 14 }}>{u.name}</b><div className="small">@{u.username} • {timeAgo(p.createdAt)} {p.isLate ? '• LATE' : ''}</div></div>
        <button className="iconbtn" style={{ background: 'transparent' }} onClick={() => onOpenMenu(p)}>•••</button>
      </div>
      <div className="media">
        <DualMedia p={p} style={{ width: '100%', height: '100%' }} />
        {p.caption && <div className="media-cap">{p.caption}</div>}
      </div>
      <div className="actions">
        <button className="act" onClick={toggleLike}>{liked ? '❤️' : '🤍'}</button>
        <button className="act" onClick={() => setShowComments(!showComments)}>💬</button>
        <button className="act" onClick={() => setShowReal(!showReal)}>{myReal || '😀'}</button>
        <div style={{ flex: 1 }} />
        <button className="act" style={{ fontSize: 20 }} onClick={() => onToggleSave(p.id)}>{isSaved ? '🔖' : '🏷️'}</button>
      </div>
      <div className="post-stats">
        <b>{likeCount} likes • {realList.length} Real</b>
        <p style={{ marginTop: 4, color: '#ccc', fontSize: 13 }}>{p.caption}</p>
        {comments.length > 0 && <button style={{ background: 'none', border: 'none', color: '#999', fontSize: 13, marginTop: 6 }} onClick={() => setShowComments(!showComments)}>{showComments ? 'Hide comments' : `View all ${comments.length} comments`}</button>}
        {showReal && (
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            {REALMOJIS.map(e => <button key={e} style={{ width: 44, height: 44, borderRadius: '50%', background: '#1A1A1A', border: '1px solid #222', fontSize: 22 }} onClick={() => sendReal(e)}>{e}</button>)}
          </div>
        )}
        {realList.length > 0 && (
          <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
            {realList.slice(0, 8).map(r => <span key={r.id} style={{ background: '#1A1A1A', border: '1px solid #222', borderRadius: 99, padding: '4px 10px', fontSize: 13 }}>{r.emoji} {r.name?.split(' ')[0]}</span>)}
          </div>
        )}
        {showComments && (
          <div className="nested-wrap">
            {comments.filter(c => !c.replyTo).map(c => (
              <div key={c.id} className="nested-item">
                <div className="row"><b style={{ fontSize: 13 }}>{c.name}</b><span className="small">{timeAgo(c.createdAt)}</span></div>
                <p style={{ fontSize: 14, marginTop: 2 }}>{c.text}</p>
                <button className="reply-btn" onClick={() => setReplyTo(c)}>Reply</button>
                {comments.filter(r => r.replyTo === c.id).map(r => (
                  <div key={r.id} className="nested-reply"><b style={{ fontSize: 12 }}>{r.name}</b> <span className="small">→ {r.replyToName}</span><p style={{ fontSize: 13, marginTop: 2 }}>{r.text}</p></div>
                ))}
              </div>
            ))}
            {replyTo && <div className="quote"><span>Replying to <b>{replyTo.name}</b></span><button onClick={() => setReplyTo(null)}>X</button></div>}
            <div className="chat-input" style={{ marginTop: 8 }}>
              <input placeholder={replyTo ? `Reply to ${replyTo.name}...` : 'Add a comment...'} value={comment} onChange={e => setComment(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendComment()} />
              <button className="send" onClick={sendComment}>↑</button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

function HomeTab({ posts, stories, user, profile, allUsers, db, showToast, setTab, setCaptureMode, onOpenMenu, savedIds, onToggleSave, setRecapView }) {
  const [filter, setFilter] = useState('All');
  const U = (id) => allUsers.find(x => x.id === id) || { name: profile?.name, username: profile?.username, hue: 20, photo: profile?.photo };
  const filtered = posts.filter(p => filter === 'All' || (filter === 'Photos' && (p.type === 'REAL' || p.type === 'photo')) || (filter === 'Reels' && p.type === 'REEL'));
  const todayRecap = [...posts, ...stories].filter(p => p.userId === user.uid && getRecapDateKey(new Date(p.createdAt)) === getRecapDateKey());

  return (
    <div>
      <div className="stories">
        <div className="story-item" onClick={() => { setCaptureMode('story'); setTab('capture'); }}>
          <div className="ring"><div className="av">{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'A')[0]}<span className="story-plus">+</span></div></div>
          <span>Your Story</span>
        </div>
        {stories.slice(0, 12).map(s => {
          const u = U(s.userId);
          return (
            <div key={s.id} className="story-item" onClick={() => setRecapView({ uid: s.userId, dateKey: getRecapDateKey(new Date(s.createdAt)) })}>
              <div className="ring"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div></div>
              <span>{(u.username || 'user').slice(0, 8)}</span>
            </div>
          );
        })}
      </div>

      {todayRecap.length > 0 && (
        <div className="card" style={{ marginBottom: 14, background: '#1A1A1A' }}>
          <div className="row-between"><div><b>📅 Today&apos;s Recap — {todayRecap.length} moments</b><div className="small">Nee roju story — okesari chudu</div></div><button className="pill" onClick={() => setRecapView({ uid: user.uid, dateKey: getRecapDateKey() })}>▶ Play</button></div>
        </div>
      )}

      <div className="chiprow">
        {['All', 'Photos', 'Reels'].map(f => <button key={f} className={`chip ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>{f}</button>)}
      </div>

      {filtered.length === 0 ? (
        <div className="card center" style={{ padding: 28 }}>
          <div style={{ fontSize: 48 }}>📸</div>
          <b style={{ display: 'block', marginTop: 10 }}>Inka posts levu</b>
          <p className="small" style={{ marginTop: 6 }}>First RAWLY nuvve post chey — Live Camera tho!</p>
          <button className="pill" style={{ marginTop: 14 }} onClick={() => setTab('capture')}>Open Camera →</button>
        </div>
      ) : filtered.map(p => (
        <PostCard key={p.id} p={p} user={user} profile={profile} U={U} db={db} showToast={showToast} posts={posts} onOpenMenu={onOpenMenu} savedIds={savedIds} onToggleSave={onToggleSave} />
      ))}
    </div>
  );
}

function ClipsTab({ posts, user, profile, db, showToast, savedIds, onToggleSave }) {
  const clips = posts.filter(p => p.type === 'REEL' || p.type === 'reel' || p.type === 'CLIP');
  const [idx, setIdx] = useState(0);
  const [liked, setLiked] = useState(false);

  useEffect(() => { setIdx(0); }, [clips.length]);
  const cur = clips[idx];
  useEffect(() => {
    if (!cur) return;
    return onValue(ref(db, `likes/${cur.id}`), s => setLiked(!!(s.val() || {})[user.uid]));
  }, [cur, db, user.uid]);

  const toggleLike = async () => {
    if (!cur) return;
    if (liked) await remove(ref(db, `likes/${cur.id}/${user.uid}`));
    else await set(ref(db, `likes/${cur.id}/${user.uid}`), { uid: user.uid, createdAt: new Date().toISOString() });
  };

  if (!clips.length) return (
    <div>
      <div style={{ padding: '12px 0' }}><b style={{ fontSize: 24 }}>Clips</b><p className="small">15 sec Real Clips — No Filters</p></div>
      <div className="card center" style={{ padding: 30 }}>
        <div style={{ fontSize: 48 }}>🎬</div>
        <b style={{ display: 'block', marginTop: 10 }}>Inka clips levu</b>
        <p className="small" style={{ marginTop: 6 }}>Live Camera tho first clip teesko</p>
      </div>
    </div>
  );

  return (
    <div>
      <div style={{ padding: '12px 0' }}><b style={{ fontSize: 24 }}>Clips</b><p className="small">{clips.length} clips • Swipe chey</p></div>
      <div className="clips-scroll">
        {clips.map((c, i) => (
          <div key={c.id} className="clip-item" onClick={() => setIdx(i)}>
            <DualMedia p={c} style={{ width: '100%', height: '100%', borderRadius: 16 }} />
            <div style={{ position: 'absolute', left: 12, bottom: 12, right: 70, zIndex: 5 }}>
              <b style={{ color: '#fff', textShadow: '0 1px 6px #000' }}>@{c.username}</b>
              <p style={{ color: '#ddd', fontSize: 13, textShadow: '0 1px 6px #000' }}>{c.caption || ''}</p>
              <p className="small" style={{ color: '#bbb' }}>🎵 {c.musicName || 'No Music'} • {timeAgo(c.createdAt)}</p>
            </div>
            <div style={{ position: 'absolute', right: 12, bottom: 60, display: 'flex', flexDirection: 'column', gap: 14, zIndex: 6, alignItems: 'center' }}>
              <button className="iconbtn" style={{ width: 48, height: 48, background: 'rgba(0,0,0,.5)', color: '#fff', fontSize: 22 }} onClick={(e) => { e.stopPropagation(); setIdx(i); toggleLike(); }}>{i === idx && liked ? '❤️' : '🤍'}</button>
              <button className="iconbtn" style={{ width: 48, height: 48, background: 'rgba(0,0,0,.5)', color: '#fff', fontSize: 20 }} onClick={(e) => { e.stopPropagation(); onToggleSave(c.id); }}>{(savedIds || []).includes(c.id) ? '🔖' : '🏷️'}</button>
            </div>
            {i === idx && <span style={{ position: 'absolute', top: 12, left: 12, background: 'rgba(0,0,0,.6)', color: '#fff', fontSize: 12, fontWeight: 700, padding: '5px 10px', borderRadius: 99, zIndex: 6 }}>▶ Playing {i + 1}/{clips.length}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

function ChatTab({ user, profile, allUsers, db, showToast }) {
  const [selected, setSelected] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const [showSticker, setShowSticker] = useState(false);

  useEffect(() => {
    if (!selected) return;
    const chatId = [user.uid, selected.id].sort().join('_');
    return onValue(ref(db, `chats/${chatId}`), s => {
      const v = s.val() || {};
      setMsgs(Object.entries(v).map(([id, m]) => ({ id, ...m })).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)));
    });
  }, [selected, user.uid, db]);

  const send = async (msgText = text, type = 'text') => {
    if (!msgText.trim() || !selected) return;
    const chatId = [user.uid, selected.id].sort().join('_');
    await push(ref(db, `chats/${chatId}`), { from: user.uid, fromName: safeName(profile), text: msgText, type, createdAt: new Date().toISOString() });
    setText(''); setShowSticker(false);
  };

  if (selected) {
    const u = selected;
    return (
      <div>
        <div className="row" style={{ padding: '12px 0' }}>
          <button className="iconbtn" onClick={() => setSelected(null)}>‹</button>
          <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
          <div style={{ flex: 1 }}><b>{u.name}</b><div className="small">@{u.username} • Online</div></div>
          <button className="iconbtn" onClick={() => showToast('Voice Call', 'Coming Soon!')}>📞</button>
        </div>
        <div style={{ height: 'calc(100vh - 280px)', overflowY: 'auto', padding: '8px 0' }}>
          {msgs.length === 0 ? <p className="small center" style={{ padding: 30 }}>No messages yet — Say Hi! 👋</p> : msgs.map(m => {
            const mine = m.from === user.uid;
            return (
              <div key={m.id} style={{ display: 'flex', justifyContent: mine ? 'flex-end' : 'flex-start', marginBottom: 8 }}>
                <div style={{ maxWidth: '78%', background: mine ? '#fff' : '#1A1A1A', color: mine ? '#111' : '#fff', padding: '10px 14px', borderRadius: mine ? '18px 18px 4px 18px' : '18px 18px 18px 4px', fontSize: 15 }}>
                  {m.text}
                  <div className="small" style={{ color: mine ? '#777' : '#999', fontSize: 10, marginTop: 4, textAlign: 'right' }}>{timeAgo(m.createdAt)}</div>
                </div>
              </div>
            );
          })}
        </div>
        {showSticker && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: '10px 0' }}>{CHAT_STICKERS.map(s => <button key={s} style={{ width: 48, height: 48, borderRadius: '50%', background: '#1A1A1A', border: '1px solid #222', fontSize: 24 }} onClick={() => send(s, 'sticker')}>{s}</button>)}</div>}
        <div className="chat-input" style={{ background: '#111', border: '1px solid #222', borderRadius: 99, padding: '4px 4px 4px 14px', marginTop: 8 }}>
          <button style={{ background: 'none', border: 'none', fontSize: 20 }} onClick={() => setShowSticker(!showSticker)}>😀</button>
          <input placeholder="Message..." value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} style={{ background: 'transparent' }} />
          <button className="send" onClick={() => send()}>↑</button>
        </div>
      </div>
    );
  }

  const others = allUsers.filter(u => u.id !== user.uid && ((u.username || '').toLowerCase().includes(q.toLowerCase()) || (u.name || '').toLowerCase().includes(q.toLowerCase())));

  return (
    <div>
      <div style={{ padding: '12px 0' }}><b style={{ fontSize: 24 }}>Chat</b><p className="small">Friends tho Real ga matladu</p></div>
      <input placeholder="🔍 Search chat..." value={q} onChange={e => setQ(e.target.value)} />
      <div style={{ marginTop: 14 }}>
        {others.length === 0 ? <p className="small center" style={{ padding: 20 }}>Evaru leru — Friends add chey.</p> : others.map(u => (
          <div key={u.id} className="card row" style={{ marginBottom: 8, cursor: 'pointer' }} onClick={() => setSelected(u)}>
            <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
            <div style={{ flex: 1 }}><b>{u.name}</b><div className="small">@{u.username}</div></div>
            <span style={{ color: '#666' }}>›</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CaptureTab({ setTab, showToast, db, user, profile, startMode, onModeUsed, allUsers }) {
  const [mode, setMode] = useState(startMode || 'photo');
  const [step, setStep] = useState('choose');
  const [frontImage, setFrontImage] = useState('');
  const [backImage, setBackImage] = useState('');
  const [dualMode, setDualMode] = useState(true);
  const [caption, setCaption] = useState('');
  const [isLive, setIsLive] = useState(false);
  const [frontStream, setFrontStream] = useState(null);
  const [backStream, setBackStream] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [flash, setFlash] = useState(false);
  const [timer, setTimer] = useState(0);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [selectedMusic, setSelectedMusic] = useState(MUSIC_TRACKS[0]);
  const [musicCat, setMusicCat] = useState('All');
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [recapMode, setRecapMode] = useState(false);
  const [audience, setAudience] = useState('Everyone');
  const frontVideoRef = useRef(null);
  const backVideoRef = useRef(null);
  const frontCanvasRef = useRef(null);
  const backCanvasRef = useRef(null);
  const audioRef = useRef(null);
  const timerRef = useRef(null);
  const recTimerRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  useEffect(() => { if (startMode) { setMode(startMode); setStep('camera'); onModeUsed && onModeUsed(); } }, [startMode]);
  useEffect(() => () => { stopStreams(); if (audioRef.current) audioRef.current.pause(); }, []);

  const startLive = async () => {
    try {
      const front = await getFrontCameraStream();
      setFrontStream(front); setIsLive(true);
      const devices = await navigator.mediaDevices.enumerateDevices();
      const vids = devices.filter(d => d.kind === 'videoinput');
      const backCam = vids.find(d => /back|rear|environment/i.test(d.label)) || vids[0];
      if (backCam && backCam.deviceId !== front.getVideoTracks()[0]?.getSettings?.().deviceId) {
        try {
          const back = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: backCam.deviceId }, width: { ideal: 480 }, height: { ideal: 640 } }, audio: false });
          setBackStream(back); setDualMode(true);
        } catch {}
      }
      showToast('Live Camera On', 'Front + Back Dual Ready — Real Time Only');
    } catch (e) { window.alert('Camera permission ivvu: ' + e.message); }
  };

  const stopStreams = () => {
    [frontStream, backStream].forEach(s => s?.getTracks().forEach(t => t.stop()));
    setFrontStream(null); setBackStream(null); setIsLive(false);
  };

  useEffect(() => { if (frontVideoRef.current && frontStream) frontVideoRef.current.srcObject = frontStream; }, [frontStream]);
  useEffect(() => { if (backVideoRef.current && backStream) backVideoRef.current.srcObject = backStream; }, [backStream]);

  useEffect(() => {
    if (recording) {
      recTimerRef.current = setInterval(() => setElapsed(e => {
        if (e + 1 >= 15) { stopRecording(); return e; }
        return e + 1;
      }), 1000);
    } else clearInterval(recTimerRef.current);
    return () => clearInterval(recTimerRef.current);
  }, [recording]);

  useEffect(() => {
    if (timer > 0) {
      timerRef.current = setTimeout(() => {
        if (timer === 1) { capturePhoto(); setTimer(0); }
        else setTimer(timer - 1);
      }, 1000);
    }
    return () => clearTimeout(timerRef.current);
  }, [timer]);

  const capturePhoto = async () => {
    if (!isLive) { showToast('Camera On chey', 'Mundhu Live Camera start chey'); return; }
    const fC = frontCanvasRef.current, bC = backCanvasRef.current;
    if (fC && frontVideoRef.current) {
      const fv = frontVideoRef.current;
      fC.width = fv.videoWidth || 480; fC.height = fv.videoHeight || 640;
      const ctx = fC.getContext('2d'); ctx.drawImage(fv, 0, 0, fC.width, fC.height);
      addWatermark(fC);
      setFrontImage(fC.toDataURL('image/jpeg', 0.7));
    }
    if (bC && backVideoRef.current) {
      const bv = backVideoRef.current;
      bC.width = bv.videoWidth || 480; bC.height = bv.videoHeight || 640;
      const ctx = bC.getContext('2d'); ctx.drawImage(bv, 0, 0, bC.width, bC.height);
      addWatermark(bC);
      setBackImage(bC.toDataURL('image/jpeg', 0.7));
    }
    stopStreams();
    setStep('send');
  };

  const startRecording = async () => {
    try {
      const stream = frontStream || backStream || await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const reader = new FileReader();
        reader.onload = () => { setFrontImage(reader.result); setBackImage(reader.result); setStep('send'); };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = rec; rec.start(); setRecording(true); setElapsed(0);
    } catch (e) { window.alert('Recording Fail: ' + e.message); }
  };
  const stopRecording = () => { if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop(); setRecording(false); };

  const handleShutter = () => {
    if (mode === 'reel' || mode === 'story') { if (recording) stopRecording(); else startRecording(); }
    else { if (timer > 0) return; if (isLive) capturePhoto(); else setTimer(3); }
  };

  const handleZoom = async (z) => {
    setZoom(z);
    if (frontStream) await applyZoomToStream(frontStream, z);
    if (backStream) await applyZoomToStream(backStream, z);
  };
  const handleFlash = async () => {
    const next = !flash; setFlash(next);
    const ok = await applyFlashToStream(backStream || frontStream, next);
    if (!ok) showToast(next ? 'Flash On (Sim)' : 'Flash Off', '');
  };

  const doSend = async () => {
    if (!backImage && !frontImage) { showToast('Photo ledu', 'Mundhu Live Camera tho capture chey'); return; }
    try {
      const payload = {
        userId: safeUid(user), username: safeName(profile), caption: caption || '',
        media: backImage || frontImage, frontMedia: frontImage || '',
        type: mode === 'reel' ? 'REEL' : mode === 'story' ? 'STORY' : 'REAL',
        hue: Math.floor(Math.random() * 360), createdAt: new Date().toISOString(),
        musicName: selectedMusic?.name || '',
        isLate: new Date().getHours() >= 22, isRealTime: true
      };
      if (mode === 'story') await push(ref(db, 'stories'), payload);
      else await push(ref(db, 'posts'), payload);
      showToast(mode === 'story' ? 'Story Posted! 🎉' : 'RAWLY Posted! 🎉', caption ? caption.slice(0, 30) : '');
      setStep('choose'); setFrontImage(''); setBackImage(''); setCaption('');
      setTab('home');
    } catch (e) { window.alert('Post Fail: ' + e.message); }
  };

  if (step === 'choose') return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}><b style={{ fontSize: 24 }}>Capture</b><span className="small">Real Time Only • No Gallery</span></div>
      <div className="seg">
        <button className={mode === 'photo' ? 'on photo' : ''} onClick={() => setMode('photo')}>📸 Photo</button>
        <button className={mode === 'reel' ? 'on reel' : ''} onClick={() => setMode('reel')}>🎬 Reel</button>
        <button className={mode === 'story' ? 'on story' : ''} onClick={() => setMode('story')}>✨ Story</button>
      </div>
      <div className="capture-choose" onClick={() => { setStep('camera'); startLive(); }} style={{ border: '1px solid #222' }}>
        <span className="capture-choose-icon">🎥</span>
        <div style={{ flex: 1 }}><b>Open Live Camera — {mode === 'photo' ? 'Photo' : mode === 'reel' ? 'Reel (15s)' : 'Story'}</b><div className="small">Front + Back Dual • Real Time • No Filters</div></div>
        <span>›</span>
      </div>
      <div className="card" style={{ background: '#1A1A1A', border: '1px solid #222' }}>
        <b>⚡ Real Time Rule</b>
        <p className="small" style={{ marginTop: 6 }}>Photos, Clips, Stories — anni Live Camera tho matrame vastayi. Gallery nunchi upload cheyalemu — Fake undadu, Only Real untundi.</p>
      </div>
      <div className="card" style={{ marginTop: 10 }}>
        <b>🎵 Music — {selectedMusic?.name}</b>
        <div style={{ display: 'flex', gap: 6, marginTop: 8, overflowX: 'auto' }}>
          {MUSIC_CATEGORIES.map(c => <button key={c} className={`chip ${musicCat === c ? 'on' : ''}`} onClick={() => setMusicCat(c)}>{c}</button>)}
        </div>
        <div style={{ marginTop: 8 }}>
          {MUSIC_TRACKS.filter(t => musicCat === 'All' || t.cat === musicCat).slice(0, 5).map(t => (
            <div key={t.id} className="row-between" style={{ padding: '8px 0', borderBottom: '1px solid #222' }}>
              <div><b style={{ fontSize: 14 }}>{t.name}</b><div className="small">{t.artist} • {t.cat}</div></div>
              <button className="pill" onClick={() => { setSelectedMusic(t); if (audioRef.current) { audioRef.current.src = t.url; audioRef.current.play(); setIsMusicPlaying(true); } }}>{selectedMusic?.id === t.id && isMusicPlaying ? '⏸' : '▶'}</button>
            </div>
          ))}
        </div>
        <audio ref={audioRef} hidden />
      </div>
    </div>
  );

  if (step === 'camera') return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <button className="iconbtn" onClick={() => { stopStreams(); setStep('choose'); }}>‹</button>
        <b style={{ fontSize: 18 }}>{mode === 'photo' ? '📸 Photo — Live' : mode === 'reel' ? '🎬 Reel — Live' : '✨ Story — Live'}</b>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="iconbtn" onClick={handleFlash}>{flash ? '💡' : '🔦'}</button>
          <button className="iconbtn" onClick={() => setDualMode(!dualMode)}>🔄</button>
        </div>
      </div>
      <div className="viewfinder" style={{ position: 'relative' }}>
        {isLive ? (
          <>
            {backStream ? <video ref={backVideoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div className="sim">Back Camera<br /><span className="viewfinder-caption">Front + Back Dual Ready</span></div>}
            {frontStream && (
              <div style={{ position: 'absolute', top: 14, left: 14, width: '28%', aspectRatio: '3/4', borderRadius: 16, overflow: 'hidden', border: '3px solid #fff', boxShadow: '0 6px 20px rgba(0,0,0,.6)', zIndex: 5 }}>
                <video ref={frontVideoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            )}
          </>
        ) : (
          <div className="sim" onClick={startLive}>📷<br />Tap to Start Camera<br /><span className="viewfinder-caption">Real Time Only — No Gallery</span></div>
        )}
        {timer > 0 && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 90, fontWeight: 900, background: 'rgba(0,0,0,.4)', zIndex: 10, color: '#fff' }}>{timer}</div>}
        {recording && <div style={{ position: 'absolute', top: 12, right: 12, zIndex: 10 }}><span className="rec-timer">● REC {elapsed}s / 15s</span></div>}
        <canvas ref={frontCanvasRef} hidden /><canvas ref={backCanvasRef} hidden />
      </div>
      <div className="zoom-row">
        {[0.5, 1, 2].map(z => <button key={z} className={zoom === z ? 'on' : ''} onClick={() => handleZoom(z)}>{z}x</button>)}
      </div>
      <div className="camera-bottom">
        <button className="camera-thumb" onClick={() => setDualMode(!dualMode)}>🔄</button>
        <button className={`shutter ${mode} ${recording ? 'stop' : ''}`} onClick={handleShutter}><div /></button>
        <button className="camera-thumb" onClick={() => { if (!isLive) startLive(); else stopStreams(); }}>{isLive ? '⏹' : '▶'}</button>
      </div>
      <div className="seg camera-seg">
        <button className={mode === 'photo' ? 'on photo' : ''} onClick={() => setMode('photo')}>Photo</button>
        <button className={mode === 'reel' ? 'on reel' : ''} onClick={() => setMode('reel')}>Reel</button>
        <button className={mode === 'story' ? 'on story' : ''} onClick={() => setMode('story')}>Story</button>
      </div>
      <p className="small center">Timer: <b style={{ color: '#fff' }} onClick={() => setTimer(3)}>3s</b> • Dual: {dualMode ? 'ON' : 'OFF'} • Zoom: {zoom}x • Real Time Only</p>
    </div>
  );

  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <button className="iconbtn" onClick={() => setStep('camera')}>‹</button>
        <b style={{ fontSize: 18 }}>Send RAWLY — Live Capture</b>
        <span style={{ width: 38 }} />
      </div>
      <div style={{ position: 'relative', width: '100%', aspectRatio: '3/4', borderRadius: 16, overflow: 'hidden', background: '#111' }}>
        {backImage ? (isVidUrl(backImage) ? <video src={backImage} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={backImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />) : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>📸</div>}
        {frontImage && <div style={{ position: 'absolute', top: 14, left: 14, width: '28%', aspectRatio: '3/4', borderRadius: 16, overflow: 'hidden', border: '3px solid #fff' }}>{isVidUrl(frontImage) ? <video src={frontImage} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={frontImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>}
        {caption && <div style={{ position: 'absolute', left: 12, right: 12, bottom: 12, color: '#fff', textShadow: '0 1px 6px #000', fontWeight: 600 }}>{caption}</div>}
      </div>
      <input placeholder="Add a caption... #rawly" value={caption} onChange={e => setCaption(e.target.value)} style={{ marginTop: 12 }} />
      <div className="seg" style={{ marginTop: 12 }}>
        <button className={mode === 'photo' ? 'on photo' : ''} onClick={() => setMode('photo')}>📸 Photo</button>
        <button className={mode === 'reel' ? 'on reel' : ''} onClick={() => setMode('reel')}>🎬 Reel</button>
        <button className={mode === 'story' ? 'on story' : ''} onClick={() => setMode('story')}>✨ Story</button>
      </div>
      <div className="row-between" style={{ marginTop: 4 }}>
        <span className="small">Audience</span>
        <div style={{ display: 'flex', gap: 6 }}>
          {['Everyone', 'Friends'].map(a => <button key={a} className={`chip ${audience === a ? 'on' : ''}`} onClick={() => setAudience(a)}>{a}</button>)}
        </div>
      </div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
        <input type="checkbox" checked={recapMode} onChange={e => setRecapMode(e.target.checked)} style={{ width: 20 }} /> <span style={{ fontSize: 14 }}>Add to Today&apos;s Recap</span>
      </label>
      <button className="pill large" style={{ width: '100%', padding: 15, marginTop: 14 }} onClick={doSend}>Send RAWLY →</button>
      <button className="pill" style={{ width: '100%', marginTop: 8, background: '#1A1A1A', color: '#fff' }} onClick={() => { setFrontImage(''); setBackImage(''); setStep('camera'); startLive(); }}>🔄 Retake — Live Camera</button>
    </div>
  );
}

function FriendsTab({ user, profile, allUsers, showToast, db, setTab }) {
  const [q, setQ] = useState('');
  const [reqs, setReqs] = useState([]);
  const [sent, setSent] = useState([]);

  useEffect(() => {
    return onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      const all = Object.entries(v).map(([id, r]) => ({ id, ...r }));
      setReqs(all.filter(r => r.toId === user.uid && r.status === 'pending'));
      setSent(all.filter(r => r.fromId === user.uid && r.status === 'pending').map(r => r.toId));
    });
  }, [db, user.uid]);

  const sendReq = async (to) => {
    await push(ref(db, 'friend_requests'), { fromId: user.uid, fromName: profile?.name || 'User', toId: to.id, status: 'pending', createdAt: new Date().toISOString() });
    showToast('Request Sent', `To @${to.username}`);
  };
  const acceptReq = async (r) => {
    await update(ref(db, `friend_requests/${r.id}`), { status: 'accepted' });
    showToast('Accepted!', `@${r.fromName} — Friend ayyadu`);
  };
  const rejectReq = async (r) => { await remove(ref(db, `friend_requests/${r.id}`)); };

  const others = allUsers.filter(u => u.id !== user.uid && ((u.username || '').toLowerCase().includes(q.toLowerCase()) || (u.name || '').toLowerCase().includes(q.toLowerCase())));

  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}><b style={{ fontSize: 24 }}>Friends</b><span className="small">{allUsers.length - 1} people</span></div>
      <input placeholder="🔍 Search friends..." value={q} onChange={e => setQ(e.target.value)} />
      {reqs.length > 0 && (
        <>
          <p style={{ margin: '16px 0 8px' }}><b>Requests — {reqs.length}</b></p>
          {reqs.map(r => (
            <div key={r.id} className="card row-between" style={{ marginBottom: 8 }}>
              <div className="row"><div className="av sm" style={{ background: 'hsl(200 55% 42%)' }}>{(r.fromName || 'U')[0]}</div><div><b>{r.fromName}</b><div className="small">{timeAgo(r.createdAt)} ago</div></div></div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="pill" onClick={() => acceptReq(r)}>Accept</button>
                <button className="pill" style={{ background: '#1A1A1A', color: '#fff' }} onClick={() => rejectReq(r)}>X</button>
              </div>
            </div>
          ))}
        </>
      )}
      <p style={{ margin: '16px 0 8px' }}><b>Discover People</b></p>
      {others.length === 0 ? <p className="small">Evaru leru — Friends ni invite chey.</p> : others.map(u => (
        <div key={u.id} className="card row-between" style={{ marginBottom: 8 }}>
          <div className="row">
            <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
            <div><b>{u.name}</b><div className="small">@{u.username}</div></div>
          </div>
          <button className="pill" style={{ background: sent.includes(u.id) ? '#1A1A1A' : '#fff', color: sent.includes(u.id) ? '#999' : '#111' }} onClick={() => !sent.includes(u.id) && sendReq(u)}>{sent.includes(u.id) ? 'Requested' : 'Add Friend'}</button>
        </div>
      ))}
      <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={() => setTab('chat')}>Go to Chat →</button>
    </div>
  );
}

function ProfileTab({ user, profile, friends, posts, stories, showToast, db, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, exportState, onOpenSettings, savedIds, onToggleSave }) {
  const [tab2, setTab2] = useState('photos');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile?.name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [showFriends, setShowFriends] = useState(false);
  const [showRecaps, setShowRecaps] = useState(false);
  const [viewPost, setViewPost] = useState(null);

  useEffect(() => { setName(profile?.name || ''); setBio(profile?.bio || ''); }, [profile]);

  const myPosts = posts.filter(p => p.userId === user.uid);
  const photos = myPosts.filter(p => p.type === 'REAL' || p.type === 'photo');
  const clips = myPosts.filter(p => p.type === 'REEL' || p.type === 'reel' || p.type === 'CLIP');
  const myStories = stories.filter(s => s.userId === user.uid);
  const recapDates = getAllRecapDates(user.uid);
  const savedPosts = posts.filter(p => (savedIds || []).includes(p.id));

  const saveProfile = async () => {
    try {
      await update(ref(db, `users/${user.uid}`), { name, bio });
      showToast('Profile Updated', 'Saved!');
      setEditing(false);
    } catch (e) { window.alert(e.message); }
  };

  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <b style={{ fontSize: 24 }}>@{profile?.username}</b>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="iconbtn" onClick={() => setShowFriends(true)}>👥</button>
          <button className="iconbtn" onClick={onOpenSettings}>⚙️</button>
        </div>
      </div>

      <div className="center">
        <div className="av lg" style={{ background: 'hsl(20 55% 42%)', margin: '0 auto' }}>
          {profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'A')[0]}
        </div>
        {editing ? (
          <div style={{ marginTop: 12 }}>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Name" />
            <input value={bio} onChange={e => setBio(e.target.value)} placeholder="Bio" style={{ marginTop: 8 }} />
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button className="pill" style={{ flex: 1 }} onClick={saveProfile}>Save</button>
              <button className="pill" style={{ flex: 1, background: '#1A1A1A', color: '#fff' }} onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <>
            <h2 style={{ marginTop: 12 }}>{profile?.name}</h2>
            <p className="small">@{profile?.username} • {profile?.bio}</p>
            <button className="pill" style={{ marginTop: 10, background: '#1A1A1A', color: '#fff' }} onClick={() => setEditing(true)}>✏️ Edit Profile</button>
          </>
        )}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 28, margin: '16px 0' }}>
          <div onClick={() => setTab2('photos')}><div className="stat-num">{photos.length}</div><div className="stat-label">Photos</div></div>
          <div onClick={() => setTab2('clips')}><div className="stat-num">{clips.length}</div><div className="stat-label">Clips</div></div>
          <div onClick={() => setShowFriends(true)}><div className="stat-num">{friends.length}</div><div className="stat-label">Friends</div></div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 12 }}>
        <div className="row-between"><b>📅 My Recaps — {recapDates.length} days</b><button className="pill" onClick={() => setShowRecaps(!showRecaps)}>{showRecaps ? 'Hide' : 'View'}</button></div>
        {showRecaps && (
          <div style={{ marginTop: 10 }}>
            {recapDates.length === 0 ? <p className="small">Inka recaps levu — Roju 3 moments capture chey.</p> : recapDates.slice(0, 5).map(dk => {
              const r = getRecapFor(user.uid, dk);
              const f = formatRecapDate(dk);
              return (
                <div key={dk} className="row-between" style={{ padding: '10px 0', borderBottom: '1px solid #222' }}>
                  <div><b style={{ fontSize: 14 }}>{f.label}</b><div className="small">{f.tag} • {r.moments.length} moments</div></div>
                  <button className="pill" onClick={() => setRecapView({ uid: user.uid, dateKey: dk })}>▶ Play</button>
                </div>
              );
            })}
            {exportState.exporting && <p className="small" style={{ marginTop: 8 }}>Exporting... {exportState.progress}%</p>}
            {exportState.url && <a href={exportState.url} download="rawly-recap.webm" style={{ color: '#fff', fontSize: 14 }}>⬇ Download Recap Video</a>}
          </div>
        )}
      </div>

      <div className="seg2">
        <button className={tab2 === 'photos' ? 'on' : ''} onClick={() => setTab2('photos')}>📸 Photos</button>
        <button className={tab2 === 'clips' ? 'on' : ''} onClick={() => setTab2('clips')}>🎬 Clips</button>
        <button className={tab2 === 'saved' ? 'on' : ''} onClick={() => setTab2('saved')}>🔖 Saved ({savedPosts.length})</button>
      </div>

      {tab2 === 'photos' && (photos.length === 0 ? <p className="small center" style={{ padding: 20 }}>No photos yet — Live Camera nunchi teesko.</p> : <div className="grid3">{photos.map(p => (
        <div key={p.id} className="cell" onClick={() => setViewPost(p)}>
          <DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} />
          <RealCountBadge postId={p.id} db={db} />
        </div>
      ))}</div>)}
      {tab2 === 'clips' && (clips.length === 0 ? <p className="small center" style={{ padding: 20 }}>No clips yet.</p> : <div className="grid3">{clips.map(p => (
        <div key={p.id} className="cell tall" onClick={() => setViewPost(p)}>
          <DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} />
          <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>▶</span>
          <RealCountBadge postId={p.id} db={db} />
        </div>
      ))}</div>)}
      {tab2 === 'saved' && (savedPosts.length === 0 ? <p className="small center" style={{ padding: 20 }}>No saved posts — Post lo 🔖 Save click chey.</p> : <div className="grid3">{savedPosts.map(p => (
        <div key={p.id} className="cell" onClick={() => setViewPost(p)}>
          <DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} />
          <RealCountBadge postId={p.id} db={db} />
        </div>
      ))}</div>)}

      <p className="small center" style={{ marginTop: 16 }}>My Stories — {myStories.length} • Active 24h • Real Time Only</p>

      {showFriends && (
        <div className="backdrop" onClick={() => setShowFriends(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="handle" />
            <div className="row-between"><b style={{ fontSize: 18 }}>My Friends — {friends.length}</b><button className="iconbtn" onClick={() => setShowFriends(false)}>X</button></div>
            {friends.length === 0 ? <p className="small" style={{ marginTop: 12 }}>Inka friends leru.</p> : friends.map(fid => (
              <div key={fid} className="card row" style={{ marginTop: 8 }}><div className="av sm" style={{ background: 'hsl(200 55% 42%)' }}>{fid.slice(0, 1).toUpperCase()}</div><b>{fid.slice(0, 8)}...</b></div>
            ))}
          </div>
        </div>
      )}

      {viewPost && (
        <div className="backdrop" onClick={() => setViewPost(null)}>
          <div className="sheet" onClick={e => e.stopPropagation()} style={{ maxHeight: '92vh' }}>
            <div className="handle" />
            <div className="row-between"><b>@{profile?.username} — Post</b><button className="iconbtn" onClick={() => setViewPost(null)}>X</button></div>
            <div style={{ marginTop: 12 }}>
              <PostCard p={viewPost} user={user} profile={profile} U={(id) => ({ name: profile?.name, username: profile?.username, hue: 20, photo: profile?.photo })} db={db} showToast={showToast} posts={posts} onOpenMenu={() => {}} savedIds={savedIds} onToggleSave={onToggleSave} />
            </div>
            <p className="small center" style={{ marginTop: 8 }}>LEFT lo Real Reactions click chey — evaru react chesaro full list vasthundi</p>
          </div>
        </div>
      )}
    </div>
  );
}

async function exportRecapVideo(moments, opts, onProgress) {
  const canvas = document.createElement('canvas');
  canvas.width = 720; canvas.height = 1280;
  const ctx = canvas.getContext('2d');
  const stream = canvas.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
  const chunks = [];
  rec.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
  const done = new Promise(res => rec.onstop = () => res(new Blob(chunks, { type: 'video/webm' })));
  rec.start();
  const loadImg = (src) => new Promise(r => { if (!src || !isImgUrl(src)) return r(null); const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => r(im); im.onerror = () => r(null); im.src = src; });
  for (let i = 0; i < moments.length; i++) {
    const m = moments[i];
    const img = await loadImg(m.media);
    const front = await loadImg(m.frontMedia);
    const frames = (opts.durationPer || 3) * 30;
    for (let f = 0; f < frames; f++) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 720, 1280);
      if (img) ctx.drawImage(img, 0, 0, 720, 1280);
      else { ctx.fillStyle = '#111'; ctx.fillRect(0, 0, 720, 1280); ctx.fillStyle = '#fff'; ctx.font = '60px Arial'; ctx.fillText('📸', 320, 640); }
      if (front) { ctx.save(); ctx.beginPath(); ctx.roundRect(36, 36, 190, 250, 18); ctx.clip(); ctx.drawImage(front, 36, 36, 190, 250); ctx.restore(); }
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 1080, 720, 200);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 34px Arial'; ctx.fillText(opts.title || 'My RAWLY Day', 36, 1140);
      ctx.font = '26px Arial'; ctx.fillText((m.caption || '').slice(0, 40), 36, 1185);
      ctx.font = '22px Arial'; ctx.fillText(`${i + 1}/${moments.length}`, 36, 1230);
      await new Promise(r => setTimeout(r, 1000 / 30));
      if (onProgress) onProgress(Math.round(((i + f / frames) / moments.length) * 100));
    }
  }
  rec.stop();
  return done;
}

function RecapViewer({ recapView, onClose, getRecapFor, posts, stories, user, profile, db, onExport, exportState }) {
  const [idx, setIdx] = useState(0);
  const recap = getRecapFor(recapView.uid, recapView.dateKey);
  const moments = recap.moments;
  const m = moments[idx];
  useEffect(() => {
    if (!moments.length) return;
    const t = setTimeout(() => { if (idx + 1 >= moments.length) onClose(); else setIdx(idx + 1); }, 3500);
    return () => clearTimeout(t);
  }, [idx, moments.length, onClose]);
  if (!moments.length) return (
    <div className="backdrop" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}><div className="handle" /><p className="small center" style={{ padding: 20 }}>Ee roju moments levu.</p><button className="pill" style={{ width: '100%' }} onClick={onClose}>Close</button></div></div>
  );
  return (
    <div className="story-viewer">
      <div className="progress">{moments.map((_, i) => (<i key={i}><b style={{ width: i < idx ? '100%' : i === idx ? '30%' : '0%' }} /></i>))}</div>
      <div className="row-between" style={{ padding: '6px 10px' }}>
        <div className="row"><div className="av sm" style={{ background: 'hsl(20 55% 42%)' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'U')[0]}</div><b style={{ color: '#fff' }}>{profile?.name} — Recap</b><span className="small">{recapView.dateKey}</span></div>
        <button className="iconbtn" onClick={onClose}>X</button>
      </div>
      <div style={{ flex: 1, background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }} onClick={() => { if (idx + 1 >= moments.length) onClose(); else setIdx(idx + 1); }}>
        {m && (isImgUrl(m.media) ? <img src={m.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : isVidUrl(m.media) ? <video src={m.media} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ fontSize: 60 }}>📸</span>)}
        {m?.frontMedia && <div className="bereal-pip">{isVidUrl(m.frontMedia) ? <video src={m.frontMedia} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={m.frontMedia} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>}
        <div style={{ position: 'absolute', left: 12, bottom: 16, right: 12 }}><b style={{ textShadow: '0 1px 6px #000', color: '#fff' }}>{m?.caption || ''}</b><div className="small" style={{ color: '#ddd' }}>{idx + 1}/{moments.length} • {m?.type}</div></div>
      </div>
      <div style={{ padding: 12, display: 'flex', gap: 8, background: '#000' }}>
        <button className="pill" style={{ flex: 1 }} onClick={() => onExport(moments)} disabled={exportState.exporting}>{exportState.exporting ? `Exporting ${exportState.progress}%...` : '⬇ Export as Video'}</button>
        <button className="pill" style={{ flex: 1, background: '#1A1A1A', color: '#fff' }} onClick={onClose}>Close</button>
      </div>
      {exportState.url && <div style={{ padding: '0 12px 12px', textAlign: 'center', background: '#000' }}><a href={exportState.url} download="rawly-recap.webm" style={{ color: '#fff', fontWeight: 700 }}>⬇ Download Video</a></div>}
    </div>
  );
}
