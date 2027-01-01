import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, push, set, onValue, update, remove, get } from 'firebase/database';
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
const timeAgo = (t) => {
  const d = (Date.now() - new Date(t)) / 60000;
  if (d < 1) return 'now';
  if (d < 60) return Math.floor(d) + 'm';
  if (d < 1440) return Math.floor(d / 60) + 'h';
  return Math.floor(d / 1440) + 'd';
};
const isDataUrl = (s) => typeof s === 'string' && s.indexOf('data:') === 0;
const isImgUrl = (s) => isDataUrl(s) && s.indexOf('image') > -1;
const isVidUrl = (s) => isDataUrl(s) && s.indexOf('video') > -1;
const safeName = (p) => p?.username || p?.name || 'user';
const safeUid = (u) => u?.uid || 'anon';
const fmtNum = (n) => {
  if (n >= 1000) return (n / 1000).toFixed(1).replace('.0', '') + 'K';
  return String(n || 0);
};
function todayKey() {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}
function seededRandom(seed) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) { h = (h * 31 + seed.charCodeAt(i)) >>> 0; }
  return () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
}
function randomTimeInWindow(uid, dateKey, type, from, to) {
  const rand = seededRandom(`${uid}|${dateKey}|${type}`);
  const [fh, fm] = from.split(':').map(Number);
  const [th, tm] = to.split(':').map(Number);
  const a = fh * 60 + fm, b = th * 60 + tm;
  const mins = Math.floor(a + rand() * (b - a));
  return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
}

const MUSIC_CATEGORIES = ['All', 'Mass', 'Love', 'Chill', 'Sad', 'Party', 'Devotional', 'LoFi', 'Trending'];
const MUSIC_TRACKS = [
  { id: 'mass1', name: 'Mass Beat - Entry', artist: 'RAWLY Beats', cat: 'Mass', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 'love1', name: 'Love Feel - Soft', artist: 'RAWLY Beats', cat: 'Love', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
  { id: 'chill1', name: 'Chill Evening', artist: 'RAWLY Beats', cat: 'Chill', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3' },
  { id: 'sad1', name: 'Emotional Piano', artist: 'RAWLY Beats', cat: 'Sad', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3' },
  { id: 'party1', name: 'Party Night', artist: 'RAWLY Beats', cat: 'Party', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3' },
  { id: 'trend1', name: 'Trending Reel Beat', artist: 'RAWLY Beats', cat: 'Trending', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3' },
  { id: 'none', name: 'No Music', artist: 'Original Sound', cat: 'All', url: '' },
];

const addWatermark = (canvas) => {
  const ctx = canvas.getContext('2d');
  const now = new Date();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, canvas.height - 52, canvas.width, 52);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 22px -apple-system, "SF Pro Display", Arial';
  ctx.fillText('RAWLY • LIVE', 18, canvas.height - 20);
  ctx.font = '16px -apple-system, "SF Pro Text", Arial'; ctx.fillStyle = '#fff';
  ctx.fillText(now.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), 150, canvas.height - 20);
};
const applyZoomToStream = async (stream, z) => {
  const t = stream?.getVideoTracks()[0];
  const caps = t?.getCapabilities?.();
  if (caps?.zoom) { try { await t.applyConstraints({ advanced: [{ zoom: z }] }); } catch {} }
};
const applyFlashToStream = async (stream, on) => {
  const t = stream?.getVideoTracks()[0];
  const caps = t?.getCapabilities?.();
  if (caps?.torch) { try { await t.applyConstraints({ advanced: [{ torch: on }] }); return true; } catch {} }
  return false;
};
const stopStream = (s) => { try { s?.getTracks().forEach(t => t.stop()); } catch {} };

// ===== SINGLE CAMERA ONLY — No Dual — Flip tho Front / Back =====
const getSingleCameraStream = async (facing = 'user', withAudio = false) => {
  return await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 720 }, height: { ideal: 960 } }, audio: withAudio ? { echoCancellation: true, noiseSuppression: true } : false });
};
const getFrontCameraStream = async (withAudio = false) => getSingleCameraStream('user', withAudio);
const getBackCameraStream = async () => getSingleCameraStream('environment', false);

// ===== SingleMedia — Instagram laaga — Okate Photo Full — No PIP =====
function SingleMedia({ p, style }) {
  if (!p) return null;
  return (
    <div className="dual-media" style={style}>
      {isVidUrl(p.media) ? <video src={p.media} autoPlay loop playsInline muted preload="metadata" loading="lazy" className="dual-back" />
        : isImgUrl(p.media) ? <img src={p.media} alt="" loading="lazy" className="dual-back" />
        : <div className="dual-back" style={{ background: hue(p.hue || 20), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>📸</div>}
      <span className="dual-watermark">RAWLY • LIVE</span>
      {p.isLate && <span className="late-badge">Late Capture</span>}
    </div>
  );
}
function DualMedia(props) { return <SingleMedia {...props} />; }

// ===== Real Reactions — LEFT PHOTO LEDU — Right lone untundi =====
function RealReactionsLeft({ postId, db, user, isStory, storyId }) { return null; }
function RealReactionSheet(props) { return <RealReactionsLeft {...props} />; }
function SingleRealCount({ postId, db }) { return null; }
function RealCountBadge({ postId, db }) { return <SingleRealCount postId={postId} db={db} />; }

function RawlyLogo({ size }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <svg viewBox="0 0 100 80" width={size || 90} height={size ? size * 0.8 : 72} fill="#fff">
        <path d="M20 10 C30 10 45 15 50 25 C55 35 45 40 35 42 L60 70 L45 70 L22 44 C18 50 20 60 30 62 L22 70 C10 62 5 45 12 30 C18 18 25 10 20 10 Z" />
        <circle cx="68" cy="22" r="10" />
      </svg>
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
    if (loading) return;
    setLoading(true); setError('');
    try {
      const r = await signInWithPopup(auth, googleProvider);
      const g = r.user;
      const au = (g.displayName || g.email?.split('@')[0] || 'user').toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 20) || 'user';
      localStorage.setItem('rawly_user', JSON.stringify({ uid: g.uid, email: g.email }));
      localStorage.setItem('rawly_onboard', 'done');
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
    localStorage.setItem('rawly_user', JSON.stringify({ uid, email: email || phone + '@rawly.app' }));
    localStorage.setItem('rawly_onboard', 'done');
    onLogin({ uid, email: email || phone, name: 'Anesh', username: 'anesh', photo: '' });
  };
  if (mode !== 'main') {
    return (
      <div className="login">
        <RawlyLogo size={80} />
        <p className="tagline" style={{ marginTop: 18 }}>Welcome back</p>
        <p className="small">Log in to continue</p>
        {mode === 'phone'
          ? <input placeholder="+91 Phone number" value={phone} onChange={e => setPhone(e.target.value)} style={{ marginTop: 20 }} />
          : <input placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} style={{ marginTop: 20 }} />}
        <button className="pill large" style={{ width: '100%', background: '#fff', color: '#111', padding: 15, marginTop: 14 }} onClick={loginDemo}>Continue</button>
        <button className="pill" style={{ width: '100%', marginTop: 8, background: '#1A1A1A', color: '#fff' }} onClick={() => setMode('main')}>Back</button>
      </div>
    );
  }
  return (
    <div className="login">
      <RawlyLogo size={90} />
      <p className="tagline" style={{ marginTop: 20 }}>Welcome back</p>
      <p className="small">Real Time Only - No Filters</p>
      {error && <div className="card" style={{ background: '#3A1111', color: '#FF8A8A', marginTop: 12 }}>{error}</div>}
      <button className="pill large" style={{ width: '100%', background: '#fff', color: '#111', padding: 15, marginTop: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }} onClick={loginWithGoogle} disabled={loading}>
        <span style={{ color: '#111', fontWeight: 800, fontSize: 18 }}>G</span>{loading ? 'Opening Google...' : 'Continue with Google'}
      </button>
      <button className="login-outline" onClick={() => setMode('phone')}>Continue with Phone</button>
      <button className="login-outline" onClick={() => setMode('email')}>Continue with Email</button>
      <p className="small" style={{ marginTop: 16 }}>Don&apos;t have an account? <b style={{ color: '#fff' }}>Sign Up</b></p>
    </div>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [tab, setTab] = useState('home');
  const [posts, setPosts] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [friends, setFriends] = useState([]);
  const [homeFilter, setHomeFilter] = useState('Explore');
  const [settings, setSettings] = useState({
    photo: { on: true, from: '09:00', to: '12:00', alert: '' },
    reel: { on: true, from: '13:00', to: '17:00', alert: '' },
    story: { on: true, from: '18:00', to: '22:00', alert: '' },
    privateAccount: false,
    notif: { comments: true, follows: true, mentions: true, real: true, photo: true, clip: true, story: true }
  });
  const [pendingCaptureMode, setPendingCaptureMode] = useState(null);
  const [stories, setStories] = useState([]);
  const [storyView, setStoryView] = useState(null);
  const [storyIdx, setStoryIdx] = useState(0);
  const [toast, setToast] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [recapView, setRecapView] = useState(null);
  const [exportState, setExportState] = useState({ exporting: false, progress: 0, url: null, blob: null });
  const [splash, setSplash] = useState(true);
  const [onboard, setOnboard] = useState(false);
  const [postMenu, setPostMenu] = useState(null);
  const [showNotif, setShowNotif] = useState(false);
  const [hiddenPosts, setHiddenPosts] = useState([]);
  const [savedIds, setSavedIds] = useState(() => { try { return JSON.parse(localStorage.getItem('rawly_saved') || '[]'); } catch { return []; } });

  useEffect(() => {
    const t = setTimeout(() => { setSplash(false); if (!localStorage.getItem('rawly_onboard')) setOnboard(true); }, 600);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (gUser) => {
      if (gUser) {
        const snap = await get(ref(db, `users/${gUser.uid}`));
        const sv = snap.val();
        const uname = sv?.username || gUser.displayName || (gUser.email ? gUser.email.split('@')[0] : 'user');
        setUser({ uid: gUser.uid, email: gUser.email });
        const p = { username: uname, name: sv?.name || gUser.displayName || 'Anesh', bio: sv?.bio || 'Catching the unfiltered bits.', hue: 20, photo: sv?.photo || gUser.photoURL || '', email: gUser.email };
        setProfile(p);
        localStorage.setItem('rawly_user', JSON.stringify({ uid: gUser.uid, email: gUser.email }));
        try { await set(ref(db, `users/${gUser.uid}`), p); } catch (e) {}
      } else {
        const saved = localStorage.getItem('rawly_user');
        if (!saved) { setUser(null); setProfile(null); }
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    return onValue(ref(db, 'posts'), s => {
      const v = s.val() || {};
      setPosts(Object.entries(v).map(([id, p]) => ({ id, ...p })).reverse());
    });
  }, []);

  useEffect(() => {
    return onValue(ref(db, 'users'), s => {
      const v = s.val() || {};
      const list = Object.entries(v).map(([id, u]) => ({ id, ...u, hue: 100, online: true, isPublic: true }));
      if (user && !list.find(u => u.id === user.uid)) {
        list.unshift({ id: user.uid, username: profile?.username || 'you', name: profile?.name || 'You', bio: profile?.bio || '', hue: 20, online: true, isPublic: true });
      }
      setAllUsers(list);
    });
  }, [user, profile]);

  useEffect(() => {
    if (!user) return;
    const u1 = onValue(ref(db, `users/${user.uid}`), s => { if (s.val()) setProfile(prev => ({ ...prev, ...s.val() })); });
    const u2 = onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      const all = Object.entries(v).map(([id, r]) => ({ id, ...r }));
      const acc = all.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid));
      setFriends(acc.map(r => (r.fromId === user.uid ? r.toId : r.fromId)));
    });
    return () => { u1(); u2(); };
  }, [user]);

  useEffect(() => {
    return onValue(ref(db, 'stories'), s => {
      const v = s.val() || {};
      setStories(Object.entries(v).map(([id, st]) => ({ id, ...st })).filter(st => Date.now() - new Date(st.createdAt) < 24 * 60 * 60 * 1000));
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    const check = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      const key = todayKey() + '-' + hh;
      if (localStorage.getItem('rawly_notified_' + key)) return;
      ['photo', 'reel', 'story'].forEach(k => {
        const w = settings[k];
        if (w.on && hh === w.from) {
          localStorage.setItem('rawly_notified_' + key, '1');
          showToast('⚡ Time to be RAWLY!', k === 'photo' ? 'Photo capture time — Live Camera tho' : k === 'reel' ? 'Clip time — 15s Live video' : 'Story time — 24h kosam');
        }
      });
    };
    const t = setInterval(check, 30000);
    return () => clearInterval(t);
  }, [user, settings]);

  const showToast = (title, sub, mode) => { setToast({ title, sub, mode }); setTimeout(() => setToast(null), 3500); };

  const U = (id) => {
    if (id === 'me' || id === user?.uid) return { name: profile?.name || profile?.username || 'You', username: profile?.username || 'you', hue: 20, online: true, photo: profile?.photo || '' };
    const f = allUsers.find(u => u.id === id);
    return f || { name: 'User', username: 'user', hue: 100, online: false };
  };

  const onLogout = async () => {
    try { await signOut(auth); } catch (e) {}
    localStorage.removeItem('rawly_user');
    localStorage.removeItem('rawly_onboard');
    setUser(null); setProfile(null); setTab('home');
    showToast('Logged out', 'Malli Login chey');
  };

  const dateKeyOf = (iso) => {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const getRecapFor = (uid, dateKey) => {
    const dayPosts = posts.filter(p => p.userId === uid && dateKeyOf(p.createdAt) === dateKey);
    const dayStories = stories.filter(s => s.userId === uid && dateKeyOf(s.createdAt) === dateKey);
    const moments = [
      ...dayPosts.map(p => ({ id: p.id, type: p.type === 'REEL' || p.type === 'reel' ? 'reel' : 'photo', media: p.media, frontMedia: '', caption: p.caption, createdAt: p.createdAt, hue: p.hue || 20 })),
      ...dayStories.map(s => ({ id: s.id, type: 'story', media: s.media, frontMedia: '', caption: s.caption, createdAt: s.createdAt, hue: s.hue || 20 }))
    ].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    return { dateKey, moments };
  };

  const getAllRecapDates = (uid) => {
    const keys = new Set([...posts.filter(p => p.userId === uid).map(p => dateKeyOf(p.createdAt)), ...stories.filter(s => s.userId === uid).map(s => dateKeyOf(s.createdAt))]);
    return [...keys].sort().reverse();
  };

  const formatRecapDate = (key) => {
    const d = new Date(key + 'T12:00:00');
    const today = new Date(); const y = new Date(); y.setDate(today.getDate() - 1);
    return {
      label: d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
      tag: key === dateKeyOf(today.toISOString()) ? 'Today' : key === dateKeyOf(y.toISOString()) ? 'Yesterday' : ''
    };
  };

  const handleExport = async (moments) => {
    if (!moments.length) { showToast('No moments', 'Moments levu'); return; }
    setExportState({ exporting: true, progress: 0, url: null, blob: null });
    try {
      const blob = await exportRecapVideo(moments, { durationPer: 3, title: 'My RAWLY Day' }, (p) => setExportState(s => ({ ...s, progress: p })));
      const url = URL.createObjectURL(blob);
      setExportState({ exporting: false, progress: 100, url, blob });
      showToast('Video Ready!', 'Download / Share');
    } catch (e) {
      setExportState({ exporting: false, progress: 0, url: null, blob: null });
      window.alert('Export failed: ' + e.message);
    }
  };

  const toggleSave = (id) => {
    setSavedIds(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      localStorage.setItem('rawly_saved', JSON.stringify(next));
      showToast(next.includes(id) ? 'Saved!' : 'Removed from Saved', '');
      return next;
    });
  };

  const allPosts = posts.filter(p => {
    if (hiddenPosts.includes(p.id)) return false;
    if (homeFilter === 'Friends' && !friends.includes(p.userId) && p.userId !== user.uid) return false;
    return true;
  });

  if (authLoading) return (<div className="app splash"><RawlyLogo size={100} /><p className="small" style={{ marginTop: 14 }}>Loading...</p></div>);
  if (splash) return (<div className="app splash"><RawlyLogo size={110} /><p className="splash-sub">Capture. Share. Be Rawly.</p></div>);

  if (onboard && !user) {
    return (
      <div className="app" style={{ padding: 20, textAlign: 'center' }}>
        <RawlyLogo size={90} />
        <div style={{ marginTop: 30, background: '#1A1A1A', borderRadius: 16, padding: 20 }}>
          <h2 style={{ fontSize: 28 }}>No Filters.<br />No Fake.<br />Only Rawly.</h2>
        </div>
        <button className="pill large" style={{ width: '100%', background: '#fff', color: '#111', padding: 16, fontSize: 15, marginTop: 20 }} onClick={() => { localStorage.setItem('rawly_onboard', 'done'); setOnboard(false); }}>Get Started - It&apos;s Free</button>
      </div>
    );
  }

  if (!user) return (
    <div className="app">
      <LoginScreen onLogin={async (u) => {
        setUser({ uid: u.uid, email: u.email });
        const p = { username: u.username || 'user', name: u.name || 'User', bio: 'Catching the unfiltered bits.', hue: 20, photo: u.photo || '', email: u.email || '' };
        setProfile(p);
        try { await set(ref(db, `users/${u.uid}`), p); } catch (e) {}
      }} />
    </div>
  );

  const onToastClick = () => {
    if (toast?.mode) { setTab('capture'); setPendingCaptureMode(toast.mode); }
    setToast(null);
  };

  return (
    <div className="app">
      {toast && (<div className="toast" onClick={onToastClick}><div className="av sm" style={{ background: '#fff', color: '#111' }}>R</div><div style={{ flex: 1 }}><b>{toast.title}</b><div className="small">{toast.sub}</div></div><span>›</span></div>)}

      <main>
        {tab === 'home' && (
          <>
            <div className="topbar">
              <div className="logo-premium">RAWLY<span>.</span></div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="iconbtn" onClick={() => setTab('discover')} aria-label="Search">🔍</button>
                <button className="iconbtn" onClick={() => setShowNotif(true)} aria-label="Notifications" style={{ position: 'relative' }}>
                  🔔<span style={{ position: 'absolute', top: 8, right: 9, width: 8, height: 8, background: '#FF3B30', borderRadius: '50%', border: '2px solid #000' }} />
                </button>
              </div>
            </div>

            <div className="stories">
              <div className="story-item" onClick={() => {
                if (stories.some(s => s.userId === user.uid)) { setStoryView(user.uid); setStoryIdx(0); }
                else { setPendingCaptureMode('story'); setTab('capture'); }
              }}>
                <div className="ring" style={{ background: stories.some(s => s.userId === user.uid) ? undefined : '#333' }}>
                  <div className="av" style={{ background: 'hsl(20 55% 42%)' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.username?.[0] || 'A').toUpperCase()}<span className="story-plus">+</span></div>
                </div><span>Your Story</span>
              </div>
              {stories.filter(s => s.userId !== user.uid).map(s => {
                const u = U(s.userId);
                return (
                  <div key={s.id} className="story-item" onClick={() => { setStoryView(s.userId); setStoryIdx(0); }}>
                    <div className="ring"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div></div>
                    <span>{(u.name || 'User').split(' ')[0]}</span>
                  </div>
                );
              })}
            </div>

            <div className="chiprow">
              <button className={`chip ${homeFilter === 'Friends' ? 'on' : ''}`} onClick={() => setHomeFilter('Friends')}>Friends</button>
              <button className={`chip ${homeFilter === 'Explore' ? 'on' : ''}`} onClick={() => setHomeFilter('Explore')}>All</button>
            </div>

            {allPosts.length === 0 ? (
              <div className="center">
                <div style={{ background: '#1A1A1A', borderRadius: 16, padding: 22 }}>
                  <div style={{ fontSize: 52 }}>📸</div>
                  <h2 style={{ marginTop: 10 }}>Be The First Rawly!</h2>
                  <p className="small">Nee rawly moment tho start chey — Live Camera tho matrame.</p>
                  <button className="pill large" style={{ width: '100%', background: '#fff', color: '#111', padding: 14, marginTop: 14 }} onClick={() => { setPendingCaptureMode('photo'); setTab('capture'); }}>Post Your First RAWLY</button>
                </div>
              </div>
            ) : (allPosts.map(p => (
              <PostCard key={p.id} p={p} user={user} profile={profile} U={U} db={db} showToast={showToast} posts={posts} onOpenMenu={() => setPostMenu(p)} savedIds={savedIds} onToggleSave={toggleSave} />
            )))}
          </>
        )}

        {tab === 'discover' && <DiscoverTab posts={posts} U={U} user={user} profile={profile} db={db} showToast={showToast} setTab={setTab} savedIds={savedIds} onToggleSave={toggleSave} />}
        {tab === 'clips' && <ClipsTab user={user} profile={profile} posts={posts} U={U} db={db} showToast={showToast} setTab={setTab} />}
        {tab === 'chat' && <ChatTab user={user} profile={profile} allUsers={allUsers} friends={friends} db={db} />}
        {tab === 'capture' && <CaptureTab setTab={setTab} showToast={showToast} db={db} user={user} profile={profile} startMode={pendingCaptureMode} onModeUsed={() => setPendingCaptureMode(null)} allUsers={allUsers} />}
        {tab === 'friends' && <FriendsTab user={user} profile={profile} allUsers={allUsers} showToast={showToast} db={db} setTab={setTab} />}
        {tab === 'profile' && <ProfileTab user={user} profile={profile} friends={friends} posts={posts} stories={stories} showToast={showToast} db={db} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={handleExport} exportState={exportState} onOpenSettings={() => setSheet('settings')} savedIds={savedIds} onToggleSave={toggleSave} />}
      </main>

      <nav className="bnav">
        <button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}><span className="bnav-ico">⌂</span><span>Home</span></button>
        <button className={tab === 'clips' ? 'on' : ''} onClick={() => setTab('clips')}><span className="bnav-ico">▶</span><span>Clips</span></button>
        <button className={tab === 'capture' ? 'on' : ''} onClick={() => setTab('capture')}><span className="bnav-ico">◎</span><span>Capture</span></button>
        <button className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}><span className="bnav-ico">💬</span><span>Chat</span></button>
        <button className={tab === 'profile' ? 'on' : ''} onClick={() => setTab('profile')}><span className="bnav-ico">○</span><span>Profile</span></button>
      </nav>

      {storyView && <StoryViewer stories={stories.filter(s => s.userId === storyView)} idx={storyIdx} setIdx={setStoryIdx} onClose={() => setStoryView(null)} U={U} hue={hue} timeAgo={timeAgo} user={user} profile={profile} db={db} />}
      {sheet && <SettingsSheet settings={settings} setSettings={setSettings} onClose={() => setSheet(null)} onLogout={onLogout} user={user} db={db} profile={profile} initial={sheet} />}
      {recapView && <RecapViewer recapView={recapView} onClose={() => setRecapView(null)} getRecapFor={getRecapFor} posts={posts} stories={stories} user={user} profile={profile} db={db} onExport={handleExport} exportState={exportState} />}
      {showNotif && <NotificationsSheet onClose={() => setShowNotif(false)} user={user} db={db} U={U} setTab={setTab} />}
      {postMenu && <PostMenuSheet post={postMenu} meUid={user.uid} savedIds={savedIds} onToggleSave={toggleSave} onClose={() => setPostMenu(null)} showToast={showToast} onHide={(id) => { setHiddenPosts(prev => [...prev, id]); setPostMenu(null); }} onDelete={async (id) => { await remove(ref(db, `posts/${id}`)); setPostMenu(null); }} />}
    </div>
  );
}

function PostMenuSheet({ post, meUid, savedIds, onToggleSave, onClose, showToast, onHide, onDelete }) {
  const [saved, setSaved] = useState(savedIds?.includes(post.id));
  const [showShare, setShowShare] = useState(false);
  const isMine = post.userId === meUid;
  return (
    <>
      <div className="backdrop" onClick={onClose}>
        <div className="sheet" onClick={e => e.stopPropagation()}>
          <div className="handle" />
          <div className="set-list">
            <div className="set-row" onClick={() => { setSaved(!saved); onToggleSave(post.id); }}><span>🔖</span><b style={{ flex: 1 }}>{saved ? 'Unsave' : 'Save'}</b></div>
            <div className="set-row" onClick={() => setShowShare(true)}><span>↗</span><b style={{ flex: 1 }}>Share</b></div>
            <div className="set-row" onClick={async () => {
              try { await navigator.clipboard.writeText(window.location.origin + '/post/' + post.id); showToast('Link Copied', ''); } catch (e) {}
              onClose();
            }}><span>🔗</span><b style={{ flex: 1 }}>Copy Link</b></div>
            {!isMine ? (
              <>
                <div className="set-row" onClick={() => { showToast('Opening Profile', ''); onClose(); }}><span>👤</span><b style={{ flex: 1 }}>View Profile</b></div>
                <div className="set-row" onClick={() => onHide(post.id)}><span>👁️</span><b style={{ flex: 1 }}>Hide Post</b></div>
                <div className="set-row" onClick={() => { showToast('Reported', 'Team review chesthundi'); onClose(); }}><span>🚩</span><b style={{ flex: 1 }}>Report</b></div>
              </>
            ) : (
              <>
                <div className="set-row" onClick={() => { showToast('Edit — Caption change cheyachu', ''); onClose(); }}><span>✏️</span><b style={{ flex: 1 }}>Edit</b></div>
                <div className="set-row" onClick={() => { if (window.confirm('Delete this post?')) onDelete(post.id); }}><span style={{ color: '#FF3B30' }}>🗑️</span><b style={{ flex: 1, color: '#FF3B30' }}>Delete</b></div>
              </>
            )}
          </div>
          <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={onClose}>Cancel</button>
        </div>
      </div>
      {showShare && <ShareSheet item={post} type="photo" user={{ uid: meUid }} profile={{}} db={db} onClose={() => { setShowShare(false); onClose(); }} showToast={showToast} />}
    </>
  );
}

function NotificationsSheet({ onClose, user, db, U, setTab }) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    return onValue(ref(db, 'posts'), s => {
      const v = s.val() || {};
      const list = [];
      Object.entries(v).forEach(([id, p]) => {
        const comments = p.comments ? Object.keys(p.comments).length : 0;
        if (p.userId === user.uid && comments > 0) list.push({ id, text: `Nee post ki ${comments} comments vachayi`, time: p.createdAt });
      });
      list.sort((a, b) => new Date(b.time) - new Date(a.time));
      setItems(list);
    });
  }, [db, user.uid]);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><b style={{ fontSize: 20 }}>Notifications</b><button className="iconbtn" onClick={onClose}>X</button></div>
        {items.length === 0 ? (
          <div className="center" style={{ padding: 30 }}><div style={{ fontSize: 48 }}>🔔</div><h3 style={{ marginTop: 10 }}>No Notifications Yet</h3><p className="small">Nee post ki comment vasthe - Ikkada vasthundi.</p></div>
        ) : (items.map(n => (
          <div key={n.id} className="card row-between" style={{ marginTop: 10 }} onClick={() => { onClose(); setTab('home'); }}>
            <div className="row"><div className="av sm" style={{ background: '#fff', color: '#111' }}>R</div><div><b>{n.text}</b><div className="small">{timeAgo(n.time)} ago</div></div></div><span>›</span>
          </div>
        )))}
        <button className="pill" style={{ width: '100%', marginTop: 14 }} onClick={onClose}>Close</button>
      </div>
    </div>
);
}

function NestedComments({ postId, user, profile, db }) {
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  useEffect(() => {
    return onValue(ref(db, `posts/${postId}/comments`), s => {
      const v = s.val() || {};
      setComments(Object.entries(v).map(([id, c]) => ({ id, ...c })).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)));
    });
  }, [postId, db]);
  const send = async (parentId) => {
    const t = parentId ? replyText : text;
    if (!t.trim()) return;
    await push(ref(db, `posts/${postId}/comments`), {
      userId: safeUid(user), username: safeName(profile), text: t.trim(),
      parentId: parentId || null, createdAt: new Date().toISOString()
    });
    if (parentId) { setReplyText(''); setReplyTo(null); } else setText('');
  };
  const deleteComment = async (c) => {
    if (c.userId !== user?.uid) return;
    if (!window.confirm('Delete this comment?')) return;
    await remove(ref(db, `posts/${postId}/comments/${c.id}`));
    const reps = comments.filter(x => x.parentId === c.id);
    for (const r of reps) await remove(ref(db, `posts/${postId}/comments/${r.id}`));
  };
  const top = comments.filter(c => !c.parentId);
  const repliesOf = (pid) => comments.filter(c => c.parentId === pid);
  return (
    <div className="nested-wrap">
      {top.length === 0 ? <p className="small">No comments yet. First comment chey!</p> : top.map(c => (
        <div key={c.id} className="nested-item">
          <div className="row" style={{ gap: 8 }}>
            <div className="av" style={{ width: 30, height: 30, fontSize: 11, background: 'hsl(200 55% 42%)' }}>{(c.username || 'U')[0].toUpperCase()}</div>
            <div style={{ flex: 1 }}><b style={{ fontSize: 14 }}>@{c.username}</b><span className="small" style={{ marginLeft: 8 }}>{timeAgo(c.createdAt)} ago</span></div>
            {c.userId === user?.uid && <button onClick={() => deleteComment(c)} style={{ background: 'transparent', border: 'none', color: '#FF3B30', fontSize: 16, cursor: 'pointer' }}>🗑️</button>}
          </div>
          <p style={{ margin: '6px 0 4px 38px', fontSize: 15 }}>{c.text}</p>
          <button className="reply-btn" onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>Reply</button>
          {repliesOf(c.id).map(r => (
            <div key={r.id} className="nested-reply">
              <div className="row" style={{ gap: 8 }}>
                <div className="av" style={{ width: 26, height: 26, fontSize: 10, background: 'hsl(320 55% 42%)' }}>{(r.username || 'U')[0].toUpperCase()}</div>
                <b style={{ fontSize: 14 }}>@{r.username}</b><span className="small">{timeAgo(r.createdAt)} ago</span>
                {r.userId === user?.uid && <button onClick={() => deleteComment(r)} style={{ background: 'transparent', border: 'none', color: '#FF3B30', fontSize: 14, cursor: 'pointer', marginLeft: 'auto' }}>🗑️</button>}
              </div>
              <p style={{ margin: '4px 0 0 34px', fontSize: 15 }}>{r.text}</p>
            </div>
          ))}
          {replyTo === c.id && <div style={{ display: 'flex', gap: 6, margin: '8px 0 0 38px' }}><input placeholder={`Reply to @${c.username}...`} value={replyText} onChange={e => setReplyText(e.target.value)} /><button className="pill" onClick={() => send(c.id)}>Send</button></div>}
        </div>
      ))}
      <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
        <input placeholder="Add comment..." value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && send(null)} />
        <button className="pill" onClick={() => send(null)}>Send</button>
      </div>
    </div>
  );
}

function CommentsCount({ postId, db }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    return onValue(ref(db, `posts/${postId}/comments`), s => { const v = s.val() || {}; setCount(Object.keys(v).length); });
  }, [postId, db]);
  return count;
}

function UserProfileSheet({ userId, U, posts, onClose, user, profile, showToast }) {
  const u = U(userId);
  const isMe = userId === user?.uid;
  const myPosts = posts.filter(p => p.userId === userId);
  const photos = myPosts.filter(p => p.type === 'REAL' || p.type === 'photo');
  const clips = myPosts.filter(p => p.type === 'REEL' || p.type === 'reel');
  const [following, setFollowing] = useState(false);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><b style={{ fontSize: 18 }}>@{u.username} - Profile</b><button className="iconbtn" onClick={onClose}>X</button></div>
        <div className="center" style={{ padding: '16px 0 8px' }}>
          <div className="av lg" style={{ background: `hsl(${u.hue} 55% 42%)`, margin: '0 auto' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
          <h2 style={{ marginTop: 12 }}>{u.name}</h2><p className="small">@{u.username}</p><p style={{ marginTop: 8 }}>{u.bio || 'Catching the unfiltered bits.'}</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 28, margin: '14px 0' }}>
            <div><div className="stat-num">{photos.length}</div><div className="stat-label">Photos</div></div>
            <div><div className="stat-num">{clips.length}</div><div className="stat-label">Clips</div></div>
            <div><div className="stat-num">{myPosts.length}</div><div className="stat-label">Posts</div></div>
          </div>
          {!isMe && <div style={{ display: 'flex', gap: 8 }}>
            <button className="pill" style={{ flex: 1, background: following ? '#1A1A1A' : '#fff', color: following ? '#fff' : '#111', padding: 13 }} onClick={() => setFollowing(!following)}>{following ? 'Following' : 'Follow'}</button>
            <button className="pill" style={{ flex: 1, padding: 13, background: '#1A1A1A', color: '#fff' }} onClick={() => { onClose(); showToast('Share - Chat lo - Pampinchachu', ''); }}>Share Profile</button>
          </div>}
        </div>
        <h3 style={{ margin: '14px 0 10px' }}>Photos</h3>
        {photos.length === 0 ? <p className="small">No photos yet.</p> : <div className="grid3">{photos.map(p => (<div key={p.id} className="cell"><SingleMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /></div>))}</div>}
        <h3 style={{ margin: '14px 0 10px' }}>Clips</h3>
        {clips.length === 0 ? <p className="small">No clips yet.</p> : <div className="grid3">{clips.map(p => (<div key={p.id} className="cell tall"><SingleMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /><span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>▶</span></div>))}</div>}
        <button className="pill" style={{ width: '100%', marginTop: 16 }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

function StoryViewer({ stories, idx, setIdx, onClose, U, hue, timeAgo, user, profile, db }) {
  const s = stories[idx];
  const [showShareStory, setShowShareStory] = useState(false);
  const [text, setText] = useState('Good Vibes');
  const [showEditor, setShowEditor] = useState(false);
  useEffect(() => {
    if (!s) { onClose(); return; }
    const t = setTimeout(() => { if (idx + 1 >= stories.length) onClose(); else setIdx(idx + 1); }, 4500);
    return () => clearTimeout(t);
  }, [idx, s, stories, onClose, setIdx]);
  if (!s) return null;
  const u = U(s.userId);
  return (
    <div className="story-viewer">
      <div className="progress">{stories.map((_, i) => (<i key={i}><b style={{ width: i < idx ? '100%' : i === idx ? '30%' : '0%' }} /></i>))}</div>
      <div className="row-between" style={{ padding: '6px 10px' }}>
        <div className="row">
          <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}</div>
          <b style={{ color: '#fff' }}>{u.name}</b><span className="small">{timeAgo(s.createdAt)} ago</span>
          {s.isLate && <span className="late-badge" style={{ position: 'static' }}>Late</span>}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="iconbtn" onClick={() => setShowEditor(!showEditor)}>Aa</button>
          <button className="iconbtn" onClick={onClose}>X</button>
        </div>
      </div>
      {s.caption && <p style={{ padding: '0 12px 8px', fontSize: 19, fontWeight: 700, color: '#fff' }}>{s.caption}</p>}
      <div style={{ flex: 1, background: hue(s.hue || 20), display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }} onClick={() => { if (idx + 1 >= stories.length) onClose(); else setIdx(idx + 1); }}>
        {isImgUrl(s.media) ? <img src={s.media} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : isVidUrl(s.media) ? <video src={s.media} autoPlay loop playsInline muted preload="metadata" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : 'Photo'}
        {/* SINGLE — Front PIP LEDU */}
        {/* RIGHT — Instagram laaga — Paina Share, Madhyalo Comments, Kindha Real — Anni WHITE */}
        <div className="br-actions" onClick={e => e.stopPropagation()}>
          <button className="br-act" style={{ background: '#fff', color: '#111' }} onClick={() => setShowShareStory(true)}>↗</button>
          <button className="br-act" style={{ background: '#fff', color: '#111' }} onClick={() => setShowEditor(!showEditor)}>💬</button>
          <button className="br-act" style={{ background: '#fff', color: '#111' }}>
            <ReactionBar postId={s.id} user={user} db={db} side="right" isStory={true} storyId={s.id} />
          </button>
        </div>
        {showEditor && (
          <div style={{ position: 'absolute', bottom: 20, left: 12, right: 70, background: '#111', border: '1px solid #222', padding: 12, borderRadius: 14, zIndex: 20 }} onClick={e => e.stopPropagation()}>
            <input value={text} onChange={e => setText(e.target.value)} placeholder="Text sticker..." />
            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              <button className="pill" style={{ flex: 1 }}>Aa</button>
              <button className="pill" style={{ flex: 1 }}>😊</button>
              <button className="pill" style={{ flex: 1 }}>🎵 {s.musicName || 'Music'}</button>
            </div>
          </div>
        )}
      </div>
      <div style={{ padding: 12, display: 'flex', gap: 8 }}>
        <div className="row" style={{ flex: 1 }}><div className="av sm" style={{ background: 'hsl(20 55% 42%)' }}>Y</div><span className="small">Your Story</span></div>
        <button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => setShowShareStory(true)}>Share →</button>
      </div>
      {showShareStory && <ShareSheet item={s} type="story" user={user} profile={profile} db={db} onClose={() => setShowShareStory(false)} showToast={() => {}} />}
    </div>
  );
}

function SettingsSheet({ settings, setSettings, onClose, onLogout, user, db, profile, initial }) {
  const [view, setView] = useState(initial && initial !== 'settings' ? initial : 'main');
  const [showDanger, setShowDanger] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const updateWindow = (k, nf, nt) => {
    const na = randomTimeInWindow(user.uid, todayKey(), k, nf, nt);
    setSettings(prev => ({ ...prev, [k]: { ...prev[k], from: nf, to: nt, alert: na } }));
    set(ref(db, `users/${user.uid}/notif/${todayKey()}/${k}`), { from: nf, to: nt, alert: na });
  };
  const deactivateAccount = async () => {
    if (!window.confirm('Deactivate cheyala?')) return;
    try { await update(ref(db, `users/${user.uid}`), { deactivated: true, deactivatedAt: new Date().toISOString() }); onLogout(); }
    catch (e) { window.alert('Deactivate Fail: ' + e.message); }
  };
  const deleteAccount = async () => {
    if (deleteText !== 'DELETE') { window.alert('Delete cheyali ante - DELETE ani type chey'); return; }
    if (!window.confirm('FINAL WARNING: Anni pothayi. Confirm cheyala?')) return;
    try {
      const psSnap = await get(ref(db, 'posts')); const ap = psSnap.val() || {};
      for (const pid of Object.keys(ap)) { if (ap[pid].userId === user.uid) await remove(ref(db, `posts/${pid}`)); }
      const ssSnap = await get(ref(db, 'stories')); const as = ssSnap.val() || {};
      for (const sid of Object.keys(as)) { if (as[sid].userId === user.uid) await remove(ref(db, `stories/${sid}`)); }
      await remove(ref(db, `users/${user.uid}`));
      if (auth.currentUser) await deleteUser(auth.currentUser);
      localStorage.clear(); onLogout(); window.alert('Account Deleted');
    } catch (e) {
      if (e.code === 'auth/requires-recent-login') { window.alert('Security kosam - Malli Login chesi - Malli Delete try chey'); onLogout(); }
      else window.alert('Delete Fail: ' + e.message);
    }
  };
  const ToggleRow = ({ label, val, onChange }) => (
    <div className="set-row" style={{ cursor: 'default' }}>
      <div style={{ flex: 1 }}><b style={{ fontSize: 17 }}>{label}</b></div>
      <button className={`toggle ${val ? 'on' : ''}`} onClick={onChange} />
    </div>
  );
  if (view === 'privacy') return (
    <div className="backdrop" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}>
      <div className="handle" />
      <div className="row-between"><button className="iconbtn" onClick={() => setView('main')}>‹</button><b>Privacy</b><span style={{ width: 38 }} /></div>
      <div className="set-list" style={{ marginTop: 14 }}>
        <div style={{ padding: '14px 14px 0' }}><b>Account Privacy</b></div>
        <ToggleRow label="Private Account" val={settings.privateAccount} onChange={() => setSettings(prev => ({ ...prev, privateAccount: !prev.privateAccount }))} />
        <div style={{ padding: '14px 14px 0' }}><b>Interactions</b></div>
        <div className="set-row"><div style={{ flex: 1 }}><b>Comments</b></div><span>›</span></div>
        <div className="set-row"><div style={{ flex: 1 }}><b>Mentions</b></div><span>›</span></div>
        <div className="set-row"><div style={{ flex: 1 }}><b>Story</b></div><span>›</span></div>
        <div style={{ padding: '14px 14px 0' }}><b>Messages</b></div>
        <div className="set-row"><div style={{ flex: 1 }}><b>Message Controls</b></div><span>›</span></div>
      </div>
      <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={() => setView('main')}>Back</button>
    </div></div>
  );
  if (view === 'notifications') {
    const n = settings.notif;
    const setN = (k) => setSettings(prev => ({ ...prev, notif: { ...prev.notif, [k]: !prev.notif[k] } }));
    return (
      <div className="backdrop" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><button className="iconbtn" onClick={() => setView('main')}>‹</button><b>Notifications</b><span style={{ width: 38 }} /></div>
        <div className="set-list" style={{ marginTop: 14 }}>
          <ToggleRow label="Comments" val={n.comments} onChange={() => setN('comments')} />
          <ToggleRow label="Follows" val={n.follows} onChange={() => setN('follows')} />
          <ToggleRow label="Mentions" val={n.mentions} onChange={() => setN('mentions')} />
          <ToggleRow label="RAWLY Notifications" val={n.real} onChange={() => setN('real')} />
          <div style={{ padding: '10px 14px 0' }}><b>Content Types</b></div>
          <ToggleRow label="Photo Notifications" val={n.photo} onChange={() => setN('photo')} />
          <ToggleRow label="Clip Notifications" val={n.clip} onChange={() => setN('clip')} />
          <ToggleRow label="Story Notifications" val={n.story} onChange={() => setN('story')} />
        </div>
        <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={() => setView('main')}>Back</button>
      </div></div>
    );
  }
  if (view === 'capture') return (
    <div className="backdrop" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}>
      <div className="handle" />
      <div className="row-between"><button className="iconbtn" onClick={() => setView('main')}>‹</button><b>Capture settings</b><span style={{ width: 38 }} /></div>
      <div style={{ marginTop: 14 }}>
        {['photo', 'reel', 'story'].map(k => {
          const c = settings[k];
          return (
            <div key={k} className="card">
              <div className="row-between"><b>RAWLY {k.toUpperCase()} Time — Live Only</b><button className={`toggle ${c.on ? 'on' : ''}`} onClick={() => setSettings(prev => ({ ...prev, [k]: { ...prev[k], on: !prev[k].on } }))} /></div>
              <div className="small" style={{ margin: '8px 0' }}>Today alert: <b style={{ color: '#fff' }}>{c.alert || '...'}</b> • Deadline: <b>{c.to}</b> • Gallery: OFF</div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span className="small">From</span><input type="time" value={c.from} onChange={e => updateWindow(k, e.target.value, c.to)} />
                <span className="small">To</span><input type="time" value={c.to} onChange={e => updateWindow(k, c.from, e.target.value)} />
              </div>
            </div>
          );
        })}
      </div>
      <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={() => setView('main')}>Back</button>
    </div></div>
  );
  if (view !== 'main') {
    const titles = { account: 'Account', content: 'Content Preferences', chat: 'Chat settings', appearance: 'Appearance', language: 'Language', accessibility: 'Accessibility', help: 'Help & support', report: 'Report a problem', terms: 'Terms & policies', about: 'About RAWLY', storage: 'Storage & Data' };
    return (
      <div className="backdrop" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><button className="iconbtn" onClick={() => setView('main')}>‹</button><b>{titles[view] || 'Settings'}</b><span style={{ width: 38 }} /></div>
        <div className="card" style={{ marginTop: 14 }}>
          {view === 'account' ? (<><p>Name: {profile?.name}</p><p>Username: @{profile?.username}</p><p>Email: {profile?.email || user?.email}</p><p className="small">Bio: {profile?.bio}</p></>)
            : view === 'about' ? (<p>RAWLY • Version 1.0.0 - Three moments a day. No filters. Real Time Only.</p>)
        : (<p className="small">Ee option - Soon - V1 lo Basic ga undhi.</p>)}
        </div>
        <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={() => setView('main')}>Back to Settings</button>
      </div></div>
    );
  }
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()} style={{ maxHeight: '92vh' }}>
        <div className="handle" />
        <div className="row-between">
          <div><div className="small" style={{ letterSpacing: 1, fontWeight: 600 }}>YOUR EXPERIENCE</div><h1 style={{ fontSize: 42, fontWeight: 800, letterSpacing: -1, marginTop: 2 }}>Settings</h1></div>
          <button className="iconbtn" style={{ width: 52, height: 52 }}>🔍</button>
        </div>
        <div className="set-list" style={{ marginTop: 16 }}>
          {[['account', '👤', 'Account'], ['privacy', '🔒', 'Privacy'], ['notifications', '🔔', 'Notifications'], ['content', '⚙️', 'Content Preferences'], ['storage', '💾', 'Storage & Data'], ['capture', '📷', 'Capture settings'], ['chat', '💬', 'Chat settings'], ['help', '❔', 'Help'], ['about', 'ℹ️', 'About RAWLY']].map(([key, icon, title]) => (
            <div key={key} className="set-row" onClick={() => setView(key)}><span style={{ fontSize: 20 }}>{icon}</span><b style={{ flex: 1, fontSize: 18 }}>{title}</b><span>›</span></div>
          ))}
        </div>
        <div className="set-list" style={{ marginTop: 16 }}>
          <div className="set-row" onClick={onLogout} style={{ padding: '18px 14px' }}><span style={{ fontSize: 20, color: '#FF3B30' }}>↪</span><b style={{ flex: 1, fontSize: 18, color: '#FF3B30' }}>Log Out</b></div>
        </div>
        <div className="card" style={{ marginTop: 12, borderColor: 'rgba(255,59,48,0.3)' }}>
          <b style={{ color: '#FF3B30', fontSize: 18 }}>Deactivate or Delete Account</b>
          {!showDanger ? <button className="pill" style={{ width: '100%', marginTop: 12, background: '#1A1A1A', color: '#FF3B30', padding: 14 }} onClick={() => setShowDanger(true)}>Deactivate or Delete Account ›</button>
            : (<>
              <button className="pill" style={{ width: '100%', marginTop: 12, background: '#fff', color: '#111', padding: 14 }} onClick={deactivateAccount}>Deactivate Account</button>
              <p className="small" style={{ marginTop: 14 }}>Delete cheyali ante - <b style={{ color: '#fff' }}>DELETE</b> ani type chey:</p>
              <input placeholder="Type DELETE" value={deleteText} onChange={e => setDeleteText(e.target.value)} style={{ marginTop: 8 }} />
              <button className="pill" style={{ width: '100%', marginTop: 8, background: '#FF3B30', color: '#fff', padding: 14 }} onClick={deleteAccount}>Delete My Account Forever</button>
              <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => setShowDanger(false)}>Cancel</button>
            </>)}
        </div>
        <p className="small center" style={{ marginTop: 8 }}>RAWLY • Version 1.0.0</p>
      </div>
    </div>
);
}

function DiscoverTab({ posts, U, user, profile, db, showToast, setTab, savedIds, onToggleSave }) {
  const [q, setQ] = useState('');
  const [showShare, setShowShare] = useState(null);
  const [viewPost, setViewPost] = useState(null);
  const filtered = posts.filter((p) => {
    const low = q.toLowerCase();
    return (p.caption || '').toLowerCase().includes(low) || (p.username || '').toLowerCase().includes(low);
  });
  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <b style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.6px' }}>Discover</b>
        <span className="small">{posts.length} posts</span>
      </div>
      <input placeholder="Search posts, captions, users..." value={q} onChange={(e) => setQ(e.target.value)} />
      <div style={{ display: 'flex', gap: 8, marginTop: 12, overflowX: 'auto' }}>
        {['#rawly', '#nofilter', '#real', '#friends'].map((t) => (
          <button key={t} className="chip" onClick={() => setQ(t.replace('#', ''))}>{t}</button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <p className="small center" style={{ padding: 24 }}>Emi dorakaledu - vere word try chey.</p>
      ) : (
        <div className="grid3" style={{ marginTop: 12 }}>
          {filtered.map((p) => (
            <div key={p.id} className="cell" onClick={() => setViewPost(p)}>
              <SingleMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} />
            </div>
          ))}
        </div>
      )}
      {viewPost && (
        <div className="backdrop" onClick={() => setViewPost(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '92vh' }}>
            <div className="handle" />
            <div className="row-between">
              <b>@{U(viewPost.userId).username}</b>
              <button className="iconbtn" onClick={() => setViewPost(null)}>X</button>
            </div>
            <div style={{ marginTop: 12 }}>
              <PostCard p={viewPost} user={user} profile={profile} U={U} db={db} showToast={showToast} posts={posts} onOpenMenu={() => {}} savedIds={savedIds} onToggleSave={onToggleSave} />
            </div>
            <button className="pill" style={{ width: '100%', marginTop: 10, background: '#FF3B30', color: '#fff' }} onClick={() => setShowShare(viewPost)}>Share This</button>
          </div>
        </div>
      )}
      {showShare && <ShareSheet item={showShare} type="photo" user={user} profile={profile} db={db} onClose={() => setShowShare(null)} showToast={showToast} />}
    </div>
  );
}

function ShareSheet({ item, type, user, profile, db, onClose, showToast }) {
  const [copied, setCopied] = useState(false);
  const [sentTo, setSentTo] = useState([]);
  const [chats, setChats] = useState([]);
  const [search, setSearch] = useState('');
  const [showChatPicker, setShowChatPicker] = useState(false);
  const link = window.location.origin + '/' + (type === 'story' ? 'story/' : 'post/') + (item.id || '');
  useEffect(() => {
    return onValue(ref(db, 'chats'), (s) => {
      const v = s.val() || {};
      const list = [];
      Object.entries(v).forEach(([id, c]) => {
        if (c.participants?.includes(user.uid)) {
          const otherId = c.participants.find((x) => x !== user.uid);
          list.push({ id: id, otherId: otherId, lastMessage: c.lastMessage || '', lastAt: c.lastAt || c.createdAt });
        }
      });
      list.sort((a, b) => new Date(b.lastAt || 0) - new Date(a.lastAt || 0));
      setChats(list);
    });
  }, [db, user.uid]);
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      showToast('Link Copied', '');
    } catch (e) { window.alert(link); }
  };
  const shareToChat = async (chat) => {
    const msgText = type === 'story' ? `Story chudu: ${item.caption || ''} ${link}` : `Post chudu: ${item.caption || ''} ${link}`;
    await push(ref(db, `chats/${chat.id}/messages`), {
      senderId: user.uid, senderName: profile?.name || 'User', text: msgText, createdAt: new Date().toISOString(),
      isShare: true, sharedItem: { id: item.id, type: type, media: item.media, caption: item.caption || '' }
    });
    await update(ref(db, `chats/${chat.id}`), { lastMessage: 'Shared a ' + type, lastAt: new Date().toISOString() });
    setSentTo((prev) => [...prev, chat.id]);
    showToast('Sent to Chat!', 'Message lo link vellindi');
  };
  const shareToStory = async () => {
    try {
      await push(ref(db, 'stories'), {
        userId: user.uid, username: profile?.username || 'you', media: item.media, frontMedia: '',
        caption: 'Shared: ' + (item.caption || ''), type: 'STORY', hue: 20, createdAt: new Date().toISOString(), sharedFrom: item.id
      });
      showToast('Shared to Your Story!', '24h untundi');
      onClose();
    } catch (e) { window.alert(e.message); }
  };
  const nativeShare = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: 'RAWLY', text: item.caption || 'Check this RAWLY!', url: link }); } catch (e) {}
    } else { copyLink(); }
  };
  const filteredChats = chats.filter((c) => (c.otherId || '').toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '92vh' }}>
        <div className="handle" />
        <div className="row-between"><b style={{ fontSize: 20 }}>Share</b><button className="iconbtn" onClick={onClose}>X</button></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginTop: 16, textAlign: 'center' }}>
          <div onClick={() => setShowChatPicker(true)}>
            <div style={{ width: 58, height: 58, borderRadius: '50%', background: '#FF3B30', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>💬</div>
            <div className="small" style={{ marginTop: 6 }}>Chat</div>
          </div>
          <div onClick={shareToStory}>
            <div style={{ width: 58, height: 58, borderRadius: '50%', background: '#1C1C1E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>✨</div>
            <div className="small" style={{ marginTop: 6 }}>Story</div>
          </div>
          <div onClick={copyLink}>
            <div style={{ width: 58, height: 58, borderRadius: '50%', background: '#1C1C1E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>{copied ? '✅' : '🔗'}</div>
            <div className="small" style={{ marginTop: 6 }}>{copied ? 'Copied!' : 'Copy Link'}</div>
          </div>
          <div onClick={nativeShare}>
            <div style={{ width: 58, height: 58, borderRadius: '50%', background: '#1C1C1E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>⋯</div>
            <div className="small" style={{ marginTop: 6 }}>More</div>
          </div>
        </div>
        {!showChatPicker ? (
          <div style={{ marginTop: 16 }}>
            <input placeholder="Search chats..." value={search} onChange={(e) => setSearch(e.target.value)} onClick={() => setShowChatPicker(true)} readOnly />
            <p className="small center" style={{ marginTop: 10 }}>Chat lo pampali ante - Chat icon click chey</p>
          </div>
        ) : (
          <div style={{ marginTop: 16 }}>
            <input placeholder="Search chats..." value={search} onChange={(e) => setSearch(e.target.value)} autoFocus />
            <div style={{ maxHeight: 260, overflowY: 'auto', marginTop: 10 }}>
              {filteredChats.length === 0 ? (
                <p className="small center" style={{ padding: 16 }}>Chats levu - Mundhu Chat lo friend tho matladu.</p>
              ) : (
                filteredChats.map((c) => (
                  <div key={c.id} className="card row-between" style={{ marginBottom: 8 }}>
                    <div className="row">
                      <div className="av sm" style={{ background: 'hsl(200 55% 42%)' }}>{(c.otherId || 'U')[0].toUpperCase()}</div>
                      <div><b>{(c.otherId || '').slice(0, 12)}...</b><div className="small">{c.lastMessage || 'No messages'}</div></div>
                    </div>
                    <button className="pill" style={{ background: sentTo.includes(c.id) ? '#1C1C1E' : '#FF3B30', color: sentTo.includes(c.id) ? '#999' : '#fff' }} onClick={() => shareToChat(c)}>{sentTo.includes(c.id) ? 'Sent' : 'Send'}</button>
                  </div>
                ))
              )}
            </div>
            <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => setShowChatPicker(false)}>Back</button>
          </div>
        )}
        <button className="pill" style={{ width: '100%', marginTop: 14 }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

function ChatTab({ user, profile, allUsers, friends, db }) {
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [showNew, setShowNew] = useState(false);
  useEffect(() => {
    return onValue(ref(db, 'chats'), (s) => {
      const v = s.val() || {};
      const list = [];
      Object.entries(v).forEach(([id, c]) => {
        if (c.participants?.includes(user.uid)) {
          const otherId = c.participants.find((x) => x !== user.uid);
          list.push({ id: id, otherId: otherId, lastMessage: c.lastMessage || '', lastAt: c.lastAt || c.createdAt });
        }
      });
      list.sort((a, b) => new Date(b.lastAt || 0) - new Date(a.lastAt || 0));
      setChats(list);
    });
  }, [db, user.uid]);
  useEffect(() => {
    if (!activeChat) return;
    return onValue(ref(db, `chats/${activeChat.id}/messages`), (s) => {
      const v = s.val() || {};
      const list = Object.entries(v).map(([id, m]) => ({ id: id, ...m }));
      list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      setMessages(list);
    });
  }, [activeChat, db]);
  const startChat = async (other) => {
    const existing = chats.find((c) => c.otherId === other.id);
    if (existing) { setActiveChat(existing); setShowNew(false); return; }
    const newRef = await push(ref(db, 'chats'), { participants: [user.uid, other.id], createdAt: new Date().toISOString(), lastMessage: '', lastAt: new Date().toISOString() });
    setActiveChat({ id: newRef.key, otherId: other.id, lastMessage: '' });
    setShowNew(false);
  };
  const sendMsg = async () => {
    if (!text.trim() || !activeChat) return;
    await push(ref(db, `chats/${activeChat.id}/messages`), { senderId: user.uid, senderName: profile?.name || 'User', text: text.trim(), createdAt: new Date().toISOString() });
    await update(ref(db, `chats/${activeChat.id}`), { lastMessage: text.trim(), lastAt: new Date().toISOString() });
    setText('');
  };
  const otherUser = (id) => { return allUsers.find((u) => u.id === id) || { name: id?.slice(0, 8) || 'User', username: 'user', hue: 200 }; };
  if (activeChat) {
    const ou = otherUser(activeChat.otherId);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 150px)' }}>
        <div className="row-between" style={{ padding: '10px 0', borderBottom: '0.5px solid rgba(255,255,255,.12)' }}>
          <div className="row">
            <button className="iconbtn" onClick={() => setActiveChat(null)}>‹</button>
            <div className="av sm" style={{ background: `hsl(${ou.hue} 55% 42%)` }}>{ou.photo ? <img src={ou.photo} alt="" /> : (ou.name || 'U')[0]}</div>
            <div><b>{ou.name}</b><div className="small">@{ou.username} - Online</div></div>
          </div>
          <button className="iconbtn">📞</button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {messages.length === 0 ? (
            <p className="small center" style={{ marginTop: 40 }}>Say Hi!<br />First message pampu.</p>
          ) : (
            messages.map((m) => {
              const mine = m.senderId === user.uid;
              return (
                <div key={m.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '78%', background: mine ? '#fff' : '#1C1C1E', color: mine ? '#111' : '#fff', padding: '10px 14px', borderRadius: mine ? '18px 18px 4px 18px' : '18px 18px 18px 4px' }}>
                  {m.sharedItem ? (
                    <div>
                      <div style={{ fontSize: 13, opacity: 0.9 }}>Shared {m.sharedItem.type}</div>
                      {m.sharedItem.media && <img src={m.sharedItem.media} alt="" loading="lazy" style={{ width: 160, height: 200, objectFit: 'cover', borderRadius: 12, marginTop: 6 }} />}
                      <div style={{ fontSize: 14, marginTop: 4 }}>{m.sharedItem.caption}</div>
                    </div>
                  ) : (m.text)}
                  <div className="small" style={{ textAlign: 'right', marginTop: 4, opacity: 0.7, color: mine ? '#777' : '#999' }}>{timeAgo(m.createdAt)}</div>
                </div>
              );
            })
          )}
        </div>
        <div style={{ display: 'flex', gap: 8, padding: '10px 0' }}>
          <input placeholder="Message..." value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendMsg()} />
          <button className="pill" style={{ background: '#FF3B30', color: '#fff' }} onClick={sendMsg}>Send</button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <b style={{ fontSize: 28, fontWeight: 800 }}>Chat</b>
        <button className="pill" onClick={() => setShowNew(true)}>+ New</button>
      </div>
      <input placeholder="Search chats..." value={search} onChange={(e) => setSearch(e.target.value)} />
      {showNew && (
        <div className="card" style={{ marginTop: 12 }}>
          <div className="row-between"><b>Start New Chat</b><button className="iconbtn" onClick={() => setShowNew(false)}>X</button></div>
          {allUsers.filter((u) => u.id !== user.uid).map((u) => (
            <div key={u.id} className="row-between" style={{ padding: '10px 0', borderBottom: '0.5px solid rgba(255,255,255,.12)' }}>
              <div className="row">
                <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
                <div><b>{u.name}</b><div className="small">@{u.username}</div></div>
              </div>
              <button className="pill" style={{ background: '#FF3B30', color: '#fff' }} onClick={() => startChat(u)}>Chat</button>
            </div>
          ))}
        </div>
      )}
      <div style={{ marginTop: 12 }}>
        {chats.length === 0 ? (
          <p className="small center" style={{ padding: 30 }}>No chats yet.<br />+ New click chesi friend tho matladu.</p>
        ) : (
          chats.filter((c) => (otherUser(c.otherId).name || '').toLowerCase().includes(search.toLowerCase())).map((c) => {
            const ou = otherUser(c.otherId);
            return (
              <div key={c.id} className="card row-between" style={{ marginBottom: 8 }} onClick={() => setActiveChat(c)}>
                <div className="row">
                  <div className="av" style={{ background: `hsl(${ou.hue} 55% 42%)` }}>{ou.photo ? <img src={ou.photo} alt="" /> : (ou.name || 'U')[0]}</div>
                  <div><b>{ou.name}</b><div className="small">{c.lastMessage || 'Start chatting...'}</div></div>
                </div>
                <span className="small">{c.lastAt ? timeAgo(c.lastAt) : ''}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// ===== RealMoji Camera — Face Selfie =====
function RealMojiCamera({ emoji, onClose, onDone }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  useEffect(() => {
    let s = null;
    (async () => {
      try {
        s = await getFrontCameraStream(false);
        setStream(s);
        if (videoRef.current) videoRef.current.srcObject = s;
      } catch (e) { window.alert('Camera permission ivvu'); onClose(); }
    })();
    return () => { s?.getTracks().forEach(t => t.stop()); };
  }, []);
  const capture = () => {
    const v = videoRef.current, c = canvasRef.current;
    if (!v) return;
    const size = 400;
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    ctx.save();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.clip();
    const vw = v.videoWidth, vh = v.videoHeight;
    const scale = Math.max(size / vw, size / vh);
    const w = vw * scale, h = vh * scale;
    ctx.drawImage(v, (size - w) / 2, (size - h) / 2, w, h);
    ctx.restore();
    const dataUrl = c.toDataURL('image/jpeg', 0.85);
    stream?.getTracks().forEach(t => t.stop());
    onDone(dataUrl);
  };
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', backdropFilter: 'blur(20px)', zIndex: 300, display: 'flex', flexDirection: 'column', padding: '14px 20px 30px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={() => { stream?.getTracks().forEach(t => t.stop()); onClose(); }} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 28 }}>⌄</button>
        <b style={{ fontSize: 26, flex: 1, textAlign: 'center', marginRight: 28, color: '#fff' }}>RealMoji</b>
      </div>
      <p style={{ textAlign: 'center', color: '#ccc', fontSize: 15, lineHeight: 1.4, marginTop: 14, padding: '0 20px' }}>
        It&apos;s simple, just capture your own representation of the following emoji with a picture
      </p>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 'min(78vw, 340px)', aspectRatio: '1/1', borderRadius: '50%', overflow: 'hidden', border: '4px solid #FF3B30', boxShadow: '0 0 0 2px rgba(255,59,48,.3)', background: '#111' }}>
          <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <button onClick={capture} style={{ width: 78, height: 78, borderRadius: '50%', border: '4px solid #FF3B30', background: '#FF3B30', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: 38 }}>{emoji}</span>
        </button>
      </div>
      <canvas ref={canvasRef} hidden />
    </div>
  );
}

// ===== ReactionBar — RIGHT SIDE BOTTOM — WHITE Button =====
function ReactionBar({ postId, user, db, side, isStory, storyId }) {
  const [reactions, setReactions] = useState({});
  const [realmojis, setRealmojis] = useState({});
  const [showPicker, setShowPicker] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [realmojiEmoji, setRealmojiEmoji] = useState(null);
  const [selectedEmoji, setSelectedEmoji] = useState('😍');
  const basePath = isStory ? `stories/${storyId}` : `posts/${postId}`;
  const EMOJIS = ['❤️', '🔥', '😂', '😮', '😢', '👏', '😍', '🤯'];
  useEffect(() => {
    const u1 = onValue(ref(db, `${basePath}/reactions`), s => setReactions(s.val() || {}));
    const u2 = onValue(ref(db, `${basePath}/realmojis`), s => setRealmojis(s.val() || {}));
    return () => { u1(); u2(); };
  }, [postId, db, basePath]);
  const myReaction = reactions[user?.uid];
  const myRealmoji = realmojis[user?.uid];
  const doEmoji = async (e) => {
    await set(ref(db, `${basePath}/reactions/${user.uid}`), e);
    setShowPicker(false);
  };
  const doRealmoji = (emoji) => {
    setSelectedEmoji(emoji);
    setRealmojiEmoji(emoji);
    setShowPicker(false);
  };
  const saveRealmoji = async (image) => {
    await set(ref(db, `${basePath}/realmojis/${user.uid}`), { emoji: realmojiEmoji || selectedEmoji, image, createdAt: new Date().toISOString() });
    setRealmojiEmoji(null);
  };
  return (
    <div style={{ position: 'relative' }}>
      <button className="act" onClick={() => { setShowPicker(!showPicker); setShowAll(false); }} style={{ fontSize: myRealmoji ? 0 : 24, color: '#111' }}>
        {myRealmoji ? <img src={myRealmoji.image} alt="" style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', border: '2px solid #fff' }} /> : (myReaction || '😊')}
      </button>
      {showPicker && (
        <div style={{ position: 'absolute', bottom: 44, right: 0, background: '#1C1C1E', borderRadius: 16, padding: 10, zIndex: 30, width: 260 }}>
          <div className="row-between"><b style={{ fontSize: 14 }}>Real Reaction</b><button onClick={() => setShowPicker(false)} style={{ background: 'none', border: 'none', color: '#fff' }}>X</button></div>
          <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
            {EMOJIS.map(e => (
              <button key={e} onClick={() => { setSelectedEmoji(e); doEmoji(e); }} style={{ fontSize: 24, background: myReaction === e || selectedEmoji === e ? '#2C2C2E' : 'transparent', border: selectedEmoji === e ? '2px solid #FF3B30' : 'none', borderRadius: 10, width: 40, height: 40 }}>{e}</button>
            ))}
          </div>
          <p className="small" style={{ marginTop: 8 }}>Selected: <b style={{ color: '#fff', fontSize: 16 }}>{selectedEmoji}</b> — Ee emoji tho nee face selfie vastundi</p>
          <button className="pill" style={{ width: '100%', marginTop: 8, background: '#FF3B30', color: '#fff' }} onClick={() => doRealmoji(selectedEmoji)}>{selectedEmoji} RealMoji — Face Selfie Teesko</button>
          <button className="pill" style={{ width: '100%', marginTop: 6, background: '#1A1A1A', color: '#fff' }} onClick={() => { setShowPicker(false); setShowAll(true); }}>See All Reactions →</button>
        </div>
      )}
      {showAll && (
        <div className="backdrop" onClick={() => setShowAll(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="handle" />
            <div className="row-between"><b style={{ fontSize: 18 }}>All Reactions</b><button className="iconbtn" onClick={() => setShowAll(false)}>X</button></div>
            {Object.entries(realmojis).length === 0 && Object.entries(reactions).length === 0 && <p className="small" style={{ marginTop: 12 }}>Inka reactions levu.</p>}
            {Object.entries(realmojis).map(([uid, r]) => (
              <div key={uid} className="card row" style={{ marginTop: 8 }}>
                <div style={{ position: 'relative' }}>
                  <img src={r.image} alt="" style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }} />
                  <span style={{ position: 'absolute', bottom: -2, right: -2, fontSize: 14, background: '#fff', borderRadius: '50%', width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{r.emoji}</span>
                </div>
                <div><b>{uid === user.uid ? 'You' : 'Friend'}</b><div className="small">{r.emoji} • RealMoji — Face Selfie</div></div>
              </div>
            ))}
            {Object.entries(reactions).map(([uid, e]) => (
              <div key={uid} className="card row" style={{ marginTop: 8 }}>
                <span style={{ fontSize: 26 }}>{e}</span><b>{uid === user.uid ? 'You' : 'Friend'}</b>
              </div>
            ))}
          </div>
        </div>
      )}
      {realmojiEmoji && <RealMojiCamera emoji={realmojiEmoji} onClose={() => setRealmojiEmoji(null)} onDone={saveRealmoji} />}
    </div>
  );
}

// ===== PostCard — Instagram laaga — Single Photo Full =====
function PostCard({ p, user, profile, U, db, showToast, posts, onOpenMenu, savedIds, onToggleSave }) {
  const [showComments, setShowComments] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showUser, setShowUser] = useState(false);
  const u = U(p.userId);
  const saved = savedIds?.includes(p.id);
  return (
    <div className="br-post">
      <div className="br-head">
        <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }} onClick={() => setShowUser(true)}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
        <div style={{ flex: 1 }} onClick={() => setShowUser(true)}>
          <div><b>@{u.username}</b>{p.isLate && <span style={{ background: '#FF3B30', color: '#fff', fontSize: 10, padding: '2px 6px', borderRadius: 99, marginLeft: 6 }}>Late</span>}</div>
          <div className="small">{timeAgo(p.createdAt)} ago • LIVE</div>
        </div>
        <button className="iconbtn" style={{ background: 'transparent' }} onClick={() => onOpenMenu()}>⋯</button>
      </div>
      {p.caption && <div className="br-caption">{p.caption}</div>}
      <div className="br-media">
        <SingleMedia p={p} style={{ borderRadius: 24 }} />
        {/* RIGHT — Paina Share, Madhyalo Comments + Count, Kindha Real — Anni WHITE */}
        <div className="br-actions">
          <button className="br-act" style={{ background: '#fff', color: '#111' }} onClick={() => setShowShare(true)}>↗</button>
          <button className="br-act" style={{ background: '#fff', color: '#111' }} onClick={() => setShowComments(!showComments)}>💬<span className="br-count-badge"><CommentsCount postId={p.id} db={db} /></span></button>
          <button className="br-act" style={{ background: '#fff', color: '#111' }}><ReactionBar postId={p.id} user={user} db={db} side="right" /></button>
        </div>
      </div>
      <div className="br-comments-bar" onClick={() => setShowComments(true)}>💬 View all <CommentsCount postId={p.id} db={db} /> comments</div>
      <div className="post-stats" style={{ padding: '6px 2px 0' }}>
        <div className="row-between">
          <span className="small">💬 <CommentsCount postId={p.id} db={db} /> comments</span>
          <button onClick={() => onToggleSave(p.id)} style={{ background: 'none', border: 'none', fontSize: 22, opacity: saved ? 1 : 0.45 }} title={saved ? 'Saved - Click to Unsave' : 'Save'}>🔖</button>
        </div>
        {showComments && <NestedComments postId={p.id} user={user} profile={profile} db={db} />}
      </div>
      {showShare && <ShareSheet item={p} type="photo" user={user} profile={profile} db={db} onClose={() => setShowShare(false)} showToast={showToast} />}
      {showUser && <UserProfileSheet userId={p.userId} U={U} posts={posts} onClose={() => setShowUser(false)} user={user} profile={profile} showToast={showToast} />}
    </div>
  );
}

// ===== ClipsTab — Instagram Reels laaga — Single Video =====
function ClipsTab({ user, profile, posts, U, db, showToast, setTab }) {
  const [showShare, setShowShare] = useState(null);
  const [showComments, setShowComments] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const listRef = useRef(null);
  const clips = posts.filter(p => p.type === 'REEL' || p.type === 'reel' || p.type === 'CLIP');
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const onScroll = () => {
      const children = [...el.children];
      let best = null, bestDist = 99999;
      children.forEach(c => {
        const r = c.getBoundingClientRect();
        const dist = Math.abs(r.top);
        if (dist < bestDist) { bestDist = dist; best = c.dataset.id; }
      });
      if (best) setActiveId(best);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    if (clips[0]) setActiveId(clips[0].id);
    return () => el.removeEventListener('scroll', onScroll);
  }, [clips.length]);
  if (clips.length === 0) return (
    <div className="center" style={{ paddingTop: 60 }}>
      <div style={{ fontSize: 60 }}>🎬</div>
      <h2 style={{ marginTop: 12 }}>No Clips Yet</h2>
      <p className="small">First Clip — Nuvve Teesko! Live Camera tho</p>
      <button className="pill large" style={{ width: '100%', background: '#fff', color: '#111', padding: 14, marginTop: 16 }} onClick={() => setTab('capture')}>Create Clip</button>
    </div>
  );
  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <b style={{ fontSize: 28, fontWeight: 800 }}>Clips</b>
        <button className="pill" style={{ background: '#FF3B30', color: '#fff' }} onClick={() => { setTab('capture'); }}>+ New Clip</button>
      </div>
      <div ref={listRef} className="clips-scroll">
        {clips.map((clip, i) => {
          const u = U(clip.userId);
          const isActive = activeId === clip.id;
          return (
            <div key={clip.id} data-id={clip.id} className="clip-item" style={{ borderRadius: 24 }}>
              <div style={{ position: 'absolute', inset: 0 }}>
                {isVidUrl(clip.media)
                  ? <video src={clip.media} autoPlay={isActive} loop playsInline muted={!isActive} preload={isActive ? 'auto' : 'metadata'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : <SingleMedia p={clip} style={{ width: '100%', height: '100%', borderRadius: 0 }} />}
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,.65) 0%, transparent 30%, transparent 70%, rgba(0,0,0,.35) 100%)' }} />
              </div>
              <div style={{ position: 'absolute', top: 14, left: 12, right: 12, display: 'flex', alignItems: 'center', gap: 10, zIndex: 10 }}>
                <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
                <div style={{ flex: 1 }}><b style={{ textShadow: '0 1px 6px #000', color: '#fff' }}>@{u.username}</b><div className="small" style={{ color: '#ddd', textShadow: '0 1px 4px #000' }}>{timeAgo(clip.createdAt)} ago</div></div>
                <span style={{ background: 'rgba(0,0,0,.5)', padding: '4px 10px', borderRadius: 99, fontSize: 12, color: '#fff' }}>{i + 1}/{clips.length}</span>
              </div>
              <div style={{ position: 'absolute', left: 12, right: 70, bottom: 18, zIndex: 10 }}>
                <b style={{ textShadow: '0 1px 6px #000', color: '#fff' }}>@{u.username}</b>
                {clip.caption && <p style={{ marginTop: 4, fontSize: 14, lineHeight: 1.4, textShadow: '0 1px 6px #000', color: '#fff' }}>{clip.caption}</p>}
                {clip.musicName && <p className="small" style={{ color: '#fff', marginTop: 6 }}>🎵 {clip.musicName}</p>}
              </div>
              {/* RIGHT — Paina Share, Madhyalo Comments + Count, Kindha Real — Anni WHITE */}
              <div className="br-actions" style={{ bottom: 18 }}>
                <button className="br-act" style={{ background: '#fff', color: '#111' }} onClick={() => setShowShare(clip)}>↗</button>
                <button className="br-act" style={{ background: '#fff', color: '#111' }} onClick={() => setShowComments(showComments === clip.id ? null : clip.id)}>💬<span className="br-count-badge"><CommentsCount postId={clip.id} db={db} /></span></button>
                <button className="br-act" style={{ background: '#fff', color: '#111' }}><ReactionBar postId={clip.id} user={user} db={db} side="right" /></button>
              </div>
              {showComments === clip.id && (
                <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, background: '#1C1C1E', borderRadius: '20px 20px 0 0', padding: 14, maxHeight: '45%', overflowY: 'auto', zIndex: 20 }} onClick={e => e.stopPropagation()}>
                  <div className="row-between"><b>Comments</b><button className="iconbtn" onClick={() => setShowComments(null)}>X</button></div>
                  <NestedComments postId={clip.id} user={user} profile={profile} db={db} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      {showShare && <ShareSheet item={showShare} type="reel" user={user} profile={profile} db={db} onClose={() => setShowShare(null)} showToast={showToast} />}
    </div>
  );
}

function CaptureTab({ setTab, showToast, db, user, profile, startMode, onModeUsed, allUsers }) {
  const [mode, setMode] = useState(startMode || 'photo');
  const [step, setStep] = useState('choose');
  const [image, setImage] = useState('');
  const [facing, setFacing] = useState('user');
  const [caption, setCaption] = useState('');
  const [isLive, setIsLive] = useState(false);
  const [stream, setStream] = useState(null);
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
  const [publishing, setPublishing] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const audioRef = useRef(null);
  const timerRef = useRef(null);
  const recTimerRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const MAX_REC = mode === 'reel' ? 60 : 15;

  useEffect(() => { if (startMode) { setMode(startMode); setStep('camera'); onModeUsed && onModeUsed(); } }, [startMode]);
  useEffect(() => () => { stopStreams(); if (audioRef.current) audioRef.current.pause(); }, []);

  const startLive = async (face) => {
    try {
      stopStream(stream);
      const f = face || facing;
      const s = await getSingleCameraStream(f, true);
      setStream(s); setFacing(f); setIsLive(true);
      showToast('Live Camera On', 'Single Camera • Real Time Only • Mic ON');
    } catch (e) { window.alert('Camera permission ivvu: ' + e.message); }
  };
  const stopStreams = () => { stopStream(stream); setStream(null); setIsLive(false); };
  const flipCamera = async () => {
    const next = facing === 'user' ? 'environment' : 'user';
    await startLive(next);
  };
  useEffect(() => { if (videoRef.current && stream) videoRef.current.srcObject = stream; }, [stream]);
  useEffect(() => {
    if (recording) {
      recTimerRef.current = setInterval(() => setElapsed(e => {
        if (e + 1 >= MAX_REC) { stopRecording(); return e; }
        return e + 1;
      }), 1000);
    } else clearInterval(recTimerRef.current);
    return () => clearInterval(recTimerRef.current);
  }, [recording, MAX_REC]);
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
    const c = canvasRef.current;
    let url = '';
    if (c && videoRef.current && videoRef.current.videoWidth) {
      const v = videoRef.current;
      c.width = v.videoWidth; c.height = v.videoHeight;
      const ctx = c.getContext('2d');
      // Front camera mirror fix
      if (facing === 'user') { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
      ctx.drawImage(v, 0, 0, c.width, c.height);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      addWatermark(c);
      url = c.toDataURL('image/jpeg', 0.85);
    }
    setImage(url);
    stopStreams();
    setStep('send');
  };

  const startRecording = async () => {
    try {
      const s = stream || await getSingleCameraStream(facing, true);
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : '';
      const rec = new MediaRecorder(s, mime ? { mimeType: mime, videoBitsPerSecond: 2500000 } : { videoBitsPerSecond: 2500000 });
      chunksRef.current = [];
      rec.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const reader = new FileReader();
        reader.onload = () => { setImage(reader.result); setStep('send'); };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = rec; rec.start(250); setRecording(true); setElapsed(0);
      showToast('● Recording...', `Original Audio ON • Max ${MAX_REC}s`);
    } catch (e) { window.alert('Recording Fail: ' + e.message); }
  };
  const stopRecording = () => { if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop(); setRecording(false); };
  const cancelRecording = () => { if (mediaRecorderRef.current?.state === 'recording') { mediaRecorderRef.current.onstop = null; mediaRecorderRef.current.stop(); } setRecording(false); setElapsed(0); };
  const handleShutter = () => {
    if (mode === 'reel' || mode === 'story') { if (recording) stopRecording(); else startRecording(); }
    else { if (timer > 0) return; if (isLive) capturePhoto(); else setTimer(3); }
  };
  const handleZoom = async (z) => {
    setZoom(z);
    if (stream) await applyZoomToStream(stream, z);
  };
  const handleFlash = async () => {
    const next = !flash; setFlash(next);
    const ok = await applyFlashToStream(stream, next);
    if (!ok) showToast(next ? 'Flash On (Sim)' : 'Flash Off', 'Ee device lo torch support ledu');
  };
  const doSend = async () => {
    if (!image) { showToast('Photo ledu', 'Mundhu Live Camera tho capture chey'); return; }
    if (publishing) return;
    setPublishing(true);
    try {
      const payload = {
        userId: safeUid(user), username: safeName(profile), caption: caption || '',
        media: image, frontMedia: '',
        type: mode === 'reel' ? 'REEL' : mode === 'story' ? 'STORY' : 'REAL',
        hue: 20, createdAt: new Date().toISOString(),
        musicName: selectedMusic?.name || '', isOriginalAudio: !selectedMusic || selectedMusic.id === 'none',
        isLate: new Date().getHours() >= 22, isRealTime: true, audience, duration: elapsed || 0, facing
      };
      if (mode === 'story') await push(ref(db, 'stories'), payload);
      else await push(ref(db, 'posts'), payload);
      showToast(mode === 'story' ? 'Story Posted! 🎉' : mode === 'reel' ? 'Clip Published! 🎉' : 'RAWLY Posted! 🎉', caption ? caption.slice(0, 30) : '');
      setStep('choose'); setImage(''); setCaption(''); setElapsed(0);
      setTab(mode === 'reel' ? 'clips' : 'home');
    } catch (e) { window.alert('Post Fail: ' + e.message); }
    finally { setPublishing(false); }
  };

  if (step === 'choose') return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}><b style={{ fontSize: 28, fontWeight: 800 }}>Capture</b><span className="small">Real Time Only • No Gallery</span></div>
      <div className="seg">
        <button className={mode === 'photo' ? 'on photo' : ''} onClick={() => setMode('photo')}>📸 Photo</button>
        <button className={mode === 'reel' ? 'on reel' : ''} onClick={() => setMode('reel')}>🎬 Clip</button>
        <button className={mode === 'story' ? 'on story' : ''} onClick={() => setMode('story')}>✨ Story</button>
      </div>
      <div className="capture-choose" onClick={() => { setStep('camera'); startLive(); }}>
        <span className="capture-choose-icon">🎥</span>
        <div style={{ flex: 1 }}><b>Open Live Camera — {mode === 'photo' ? 'Photo' : mode === 'reel' ? `Clip (up to ${MAX_REC}s)` : 'Story'}</b><div className="small">Single Camera • Flip to Front / Back • Real Time • No Filters • Mic ON</div></div>
        <span>›</span>
      </div>
      <div className="card">
        <b>⚡ Real Time Rule</b>
        <p className="small" style={{ marginTop: 6 }}>Photos, Clips, Stories — anni Live Camera tho matrame vastayi. Gallery nunchi upload cheyalemu — Fake undadu, Only Real untundi. Original Audio preserved.</p>
      </div>
      <div className="card" style={{ marginTop: 10 }}>
        <b>🎵 Music — {selectedMusic?.name}</b>
        <div style={{ display: 'flex', gap: 6, marginTop: 8, overflowX: 'auto' }}>
          {MUSIC_CATEGORIES.map(c => <button key={c} className={`chip ${musicCat === c ? 'on' : ''}`} onClick={() => setMusicCat(c)}>{c}</button>)}
        </div>
        <div style={{ marginTop: 8 }}>
          {MUSIC_TRACKS.filter(t => musicCat === 'All' || t.cat === musicCat).slice(0, 5).map(t => (
            <div key={t.id} className="row-between" style={{ padding: '8px 0', borderBottom: '0.5px solid rgba(255,255,255,.12)' }}>
              <div><b style={{ fontSize: 14 }}>{t.name}</b><div className="small">{t.artist} • {t.cat}</div></div>
              <button className="pill" style={{ background: '#FF3B30', color: '#fff' }} onClick={() => { setSelectedMusic(t); if (t.url && audioRef.current) { audioRef.current.src = t.url; audioRef.current.play(); setIsMusicPlaying(true); } else if (audioRef.current) { audioRef.current.pause(); setIsMusicPlaying(false); } }}>{selectedMusic?.id === t.id && isMusicPlaying ? '⏸' : '▶'}</button>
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
        <button className="iconbtn" onClick={() => { stopStreams(); if (recording) cancelRecording(); setStep('choose'); }}>‹</button>
        <b style={{ fontSize: 18 }}>{mode === 'photo' ? '📸 Photo — Live' : mode === 'reel' ? '🎬 Clip — Live' : '✨ Story — Live'}</b>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="iconbtn" onClick={handleFlash}>{flash ? '💡' : '🔦'}</button>
          <button className="iconbtn" onClick={flipCamera}>🔄</button>
        </div>
      </div>
      <div className="viewfinder" style={{ position: 'relative' }}>
        {isLive ? (
          <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: facing === 'user' ? 'scaleX(-1)' : 'none' }} />
        ) : (
          <div className="sim" onClick={() => startLive()}>📷<br />Tap to Start Camera<br /><span className="viewfinder-caption">Real Time Only — No Gallery • Mic ON</span></div>
        )}
        <span style={{ position: 'absolute', top: 12, left: 12, background: '#FF3B30', color: '#fff', fontSize: 11, fontWeight: 800, padding: '5px 10px', borderRadius: 99, zIndex: 5 }}>● LIVE • {facing === 'user' ? 'FRONT' : 'BACK'}</span>
        {timer > 0 && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 90, fontWeight: 900, background: 'rgba(0,0,0,.4)', zIndex: 10, color: '#fff' }}>{timer}</div>}
        {recording && <div style={{ position: 'absolute', top: 12, right: 12, zIndex: 10 }}><span className="rec-timer" style={{ background: '#FF3B30', color: '#fff' }}>● REC {elapsed}s / {MAX_REC}s</span></div>}
        <canvas ref={canvasRef} hidden />
      </div>
      <div className="zoom-row">
        {[0.5, 1, 2].map(z => <button key={z} className={zoom === z ? 'on' : ''} onClick={() => handleZoom(z)}>{z}x</button>)}
      </div>
      <div className="camera-bottom">
        <button className="camera-thumb" onClick={flipCamera}>🔄</button>
        <button className={`shutter ${mode} ${recording ? 'stop' : ''}`} style={{ borderColor: '#FF3B30' }} onClick={handleShutter}><div style={{ background: recording ? '#FF3B30' : '#fff' }} /></button>
        <button className="camera-thumb" onClick={() => { if (!isLive) startLive(); else stopStreams(); }}>{isLive ? '⏹' : '▶'}</button>
      </div>
      {recording && <button className="pill" style={{ width: '100%', marginTop: 8, background: '#1C1C1E', color: '#FF3B30' }} onClick={cancelRecording}>Cancel Recording</button>}
      <div className="seg camera-seg">
        <button className={mode === 'photo' ? 'on photo' : ''} onClick={() => setMode('photo')}>Photo</button>
        <button className={mode === 'reel' ? 'on reel' : ''} onClick={() => setMode('reel')}>Clip</button>
        <button className={mode === 'story' ? 'on story' : ''} onClick={() => setMode('story')}>Story</button>
      </div>
      <p className="small center">Camera: <b style={{ color: '#fff' }}>{facing === 'user' ? 'Front' : 'Back'} — Tap 🔄 to Flip</b> • Timer: <b style={{ color: '#fff' }} onClick={() => setTimer(3)}>3s</b> • Zoom: {zoom}x • Mic: ON • No Gallery</p>
    </div>
  );

  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <button className="iconbtn" onClick={() => setStep('camera')}>‹</button>
        <b style={{ fontSize: 18 }}>Preview — {mode === 'reel' ? 'Clip' : mode === 'story' ? 'Story' : 'Photo'}</b>
        <span style={{ width: 38 }} />
      </div>
      <div style={{ position: 'relative', width: '100%', aspectRatio: '3/4', borderRadius: 24, overflow: 'hidden', background: '#111' }}>
        {image ? (isVidUrl(image) ? <video src={image} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />) : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>📸</div>}
        {caption && <div style={{ position: 'absolute', left: 12, right: 12, bottom: 12, color: '#fff', textShadow: '0 1px 6px #000', fontWeight: 600 }}>{caption}</div>}
      </div>
      <input placeholder="Add a caption... #rawly" value={caption} onChange={e => setCaption(e.target.value)} style={{ marginTop: 12 }} />
      <div className="seg" style={{ marginTop: 12 }}>
        <button className={mode === 'photo' ? 'on photo' : ''} onClick={() => setMode('photo')}>📸 Photo</button>
        <button className={mode === 'reel' ? 'on reel' : ''} onClick={() => setMode('reel')}>🎬 Clip</button>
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
      <button className="pill large" style={{ width: '100%', background: '#FF3B30', color: '#fff', padding: 15, marginTop: 14 }} onClick={doSend} disabled={publishing}>{publishing ? 'Publishing...' : 'Send RAWLY →'}</button>
      <button className="pill" style={{ width: '100%', marginTop: 8, background: '#1A1A1A', color: '#fff' }} onClick={() => { setImage(''); setStep('camera'); startLive(); }}>🔄 Retake — Live Camera</button>
      <button className="pill" style={{ width: '100%', marginTop: 8, background: '#1A1A1A', color: '#FF3B30' }} onClick={() => { setImage(''); setStep('choose'); }}>Cancel</button>
      <p className="small center" style={{ marginTop: 8 }}>Video auto-publish avvadu — Nuvvu confirm cheste matrame publish avthundi.</p>
    </div>
  );
}

function FriendsTab({ user, profile, allUsers, showToast, db, setTab }) {
  const [requests, setRequests] = useState([]);
  const [search, setSearch] = useState('');
  const [tab2, setTab2] = useState('discover');
  useEffect(() => {
    return onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      setRequests(Object.entries(v).map(([id, r]) => ({ id, ...r })));
    });
  }, [db]);
  const sendRequest = async (to) => {
    const existing = requests.find(r => (r.fromId === user.uid && r.toId === to.id) || (r.fromId === to.id && r.toId === user.uid));
    if (existing) { showToast(existing.status === 'accepted' ? 'Already Friends' : 'Request already sent', ''); return; }
    await push(ref(db, 'friend_requests'), { fromId: user.uid, fromName: profile?.name || 'User', fromUsername: profile?.username || 'user', toId: to.id, toName: to.name, status: 'pending', createdAt: new Date().toISOString() });
    showToast('Request Sent', `@${to.username} ki pampincham`);
  };
  const accept = async (id) => { await update(ref(db, `friend_requests/${id}`), { status: 'accepted' }); showToast('Friend Added!', ''); };
  const decline = async (id) => { await remove(ref(db, `friend_requests/${id}`)); showToast('Declined', ''); };
  const removeFriend = async (id) => { if (window.confirm('Remove friend?')) await remove(ref(db, `friend_requests/${id}`)); };
  const incoming = requests.filter(r => r.toId === user.uid && r.status === 'pending');
  const outgoing = requests.filter(r => r.fromId === user.uid && r.status === 'pending');
  const myFriends = requests.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid));
  const suggested = allUsers.filter(u => u.id !== user.uid && !requests.some(r => (r.fromId === user.uid && r.toId === u.id) || (r.fromId === u.id && r.toId === user.uid)));
  const filteredSuggested = suggested.filter(u => (u.name || '').toLowerCase().includes(search.toLowerCase()) || (u.username || '').toLowerCase().includes(search.toLowerCase()));
  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}><b style={{ fontSize: 28, fontWeight: 800 }}>Friends</b><span className="small">{myFriends.length} friends</span></div>
      <input placeholder="Search friends..." value={search} onChange={e => setSearch(e.target.value)} />
      <div className="chiprow">
        <button className={`chip ${tab2 === 'discover' ? 'on' : ''}`} onClick={() => setTab2('discover')}>Discover</button>
        <button className={`chip ${tab2 === 'requests' ? 'on' : ''}`} onClick={() => setTab2('requests')}>Requests ({incoming.length})</button>
        <button className={`chip ${tab2 === 'mine' ? 'on' : ''}`} onClick={() => setTab2('mine')}>My Friends</button>
        <button className={`chip ${tab2 === 'sent' ? 'on' : ''}`} onClick={() => setTab2('sent')}>Sent ({outgoing.length})</button>
      </div>
      {tab2 === 'discover' && <div style={{ marginTop: 12 }}>
        {filteredSuggested.length === 0 ? <p className="small center" style={{ padding: 20 }}>Antha Friends aipoyaru! 🎉</p> : filteredSuggested.map(u => (
          <div key={u.id} className="card row-between" style={{ marginBottom: 8 }}>
            <div className="row"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">@{u.username} • {u.online ? '● Online' : '○ Offline'}</div></div></div>
            <button className="pill" style={{ background: '#FF3B30', color: '#fff' }} onClick={() => sendRequest(u)}>+ Add</button>
          </div>
        ))}
      </div>}
      {tab2 === 'requests' && <div style={{ marginTop: 12 }}>
        {incoming.length === 0 ? <p className="small center" style={{ padding: 20 }}>No pending requests.</p> : incoming.map(r => (
          <div key={r.id} className="card" style={{ marginBottom: 8 }}>
            <div className="row"><div className="av" style={{ background: 'hsl(200 55% 42%)' }}>{(r.fromName || 'U')[0]}</div><div style={{ flex: 1 }}><b>{r.fromName}</b><div className="small">@{r.fromUsername} wants to be friends</div></div></div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button className="pill" style={{ flex: 1, background: '#FF3B30', color: '#fff' }} onClick={() => accept(r.id)}>Accept</button><button className="pill" style={{ flex: 1 }} onClick={() => decline(r.id)}>Decline</button></div>
          </div>
        ))}
      </div>}
      {tab2 === 'mine' && <div style={{ marginTop: 12 }}>
        {myFriends.length === 0 ? <p className="small center" style={{ padding: 20 }}>Inka friends leru - Discover lo add chey.</p> : myFriends.map(r => {
          const fid = r.fromId === user.uid ? r.toId : r.fromId;
          const fu = allUsers.find(u => u.id === fid) || { name: r.fromId === user.uid ? r.toName : r.fromName, username: r.fromId === user.uid ? '' : r.fromUsername, hue: 100 };
          return (
            <div key={r.id} className="card row-between" style={{ marginBottom: 8 }}>
              <div className="row"><div className="av" style={{ background: `hsl(${fu.hue} 55% 42%)` }}>{fu.photo ? <img src={fu.photo} alt="" /> : (fu.name || 'U')[0]}</div><div><b>{fu.name}</b><div className="small">@{fu.username || 'user'}</div></div></div>
              <button className="pill" style={{ background: '#1C1C1E', color: '#FF3B30' }} onClick={() => removeFriend(r.id)}>Remove</button>
            </div>
          );
        })}
      </div>}
      {tab2 === 'sent' && <div style={{ marginTop: 12 }}>
        {outgoing.length === 0 ? <p className="small center" style={{ padding: 20 }}>Sent requests levu.</p> : outgoing.map(r => (
          <div key={r.id} className="card row-between" style={{ marginBottom: 8 }}>
            <div className="row"><div className="av" style={{ background: 'hsl(300 55% 42%)' }}>{(r.toName || 'U')[0]}</div><div><b>{r.toName}</b><div className="small">Pending...</div></div></div>
            <button className="pill" style={{ background: '#1C1C1E', color: '#FF3B30' }} onClick={() => decline(r.id)}>Cancel</button>
          </div>
        ))}
      </div>}
    </div>
  );
}

function ProfileTab({ user, profile, friends, posts, stories, showToast, db, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, exportState, onOpenSettings, savedIds, onToggleSave }) {
  const [view, setView] = useState('grid');
  const [edit, setEdit] = useState(false);
  const [editName, setEditName] = useState(profile?.name || '');
  const [editUsername, setEditUsername] = useState(profile?.username || '');
  const [editBio, setEditBio] = useState(profile?.bio || '');
  const [showShareProfile, setShowShareProfile] = useState(false);
  const [saving, setSaving] = useState(false);
  const myPosts = posts.filter(p => p.userId === user.uid);
  const photos = myPosts.filter(p => p.type === 'REAL' || p.type === 'photo');
  const clips = myPosts.filter(p => p.type === 'REEL' || p.type === 'reel');
  const myStories = stories.filter(s => s.userId === user.uid);
  const savedPosts = posts.filter(p => savedIds?.includes(p.id));
  const recapDates = getAllRecapDates(user.uid);
  const saveProfile = async () => {
    if (!editName.trim() || !editUsername.trim()) { window.alert('Name & Username kavali'); return; }
    setSaving(true);
    try {
      await update(ref(db, `users/${user.uid}`), { name: editName.trim(), username: editUsername.trim().toLowerCase(), bio: editBio.trim() });
      setEdit(false);
      showToast('Profile Updated!', 'Saved');
    } catch (e) { window.alert(e.message); }
    finally { setSaving(false); }
  };
  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <b style={{ fontSize: 22 }}>@{profile?.username}</b>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="iconbtn" onClick={() => setShowShareProfile(true)}>↗</button>
          <button className="iconbtn" onClick={onOpenSettings}>≡</button>
        </div>
      </div>
      <div className="center">
        <div className="av lg" style={{ background: 'hsl(20 55% 42%)', margin: '0 auto' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'A')[0]}</div>
        <h2 style={{ marginTop: 12 }}>{profile?.name}</h2><p className="small">@{profile?.username}</p>
        <p style={{ marginTop: 8 }}>{profile?.bio}</p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 32, margin: '16px 0' }}>
          <div><div className="stat-num">{myPosts.length}</div><div className="stat-label">Posts</div></div>
          <div><div className="stat-num">{friends.length}</div><div className="stat-label">Friends</div></div>
          <div><div className="stat-num">{myStories.length}</div><div className="stat-label">Stories</div></div>
        </div>
        <div style={{ display: 'flex', gap: 8, width: '100%' }}>
          <button className="pill" style={{ flex: 1, padding: 13, background: '#fff', color: '#111' }} onClick={() => setEdit(true)}>Edit Profile</button>
          <button className="pill" style={{ flex: 1, padding: 13, background: '#1A1A1A', color: '#fff' }} onClick={() => setShowShareProfile(true)}>Share Profile</button>
        </div>
      </div>
      {edit && (
        <div className="card" style={{ marginTop: 16 }}>
          <b>Edit Profile</b>
          <label className="small" style={{ display: 'block', marginTop: 12 }}>Name</label>
          <input value={editName} onChange={e => setEditName(e.target.value)} style={{ marginTop: 4 }} />
          <label className="small" style={{ display: 'block', marginTop: 10 }}>Username</label>
          <input value={editUsername} onChange={e => setEditUsername(e.target.value)} style={{ marginTop: 4 }} />
          <label className="small" style={{ display: 'block', marginTop: 10 }}>Bio</label>
          <input value={editBio} onChange={e => setEditBio(e.target.value)} style={{ marginTop: 4 }} />
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button className="pill" style={{ flex: 1, background: '#FF3B30', color: '#fff' }} onClick={saveProfile} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            <button className="pill" style={{ flex: 1 }} onClick={() => setEdit(false)}>Cancel</button>
          </div>
        </div>
      )}
      <div className="seg" style={{ marginTop: 16 }}>
        <button className={view === 'grid' ? 'on' : ''} onClick={() => setView('grid')}>⊞ Photos</button>
        <button className={view === 'clips' ? 'on' : ''} onClick={() => setView('clips')}>▶ Clips</button>
        <button className={view === 'saved' ? 'on' : ''} onClick={() => setView('saved')}>🔖 Saved</button>
        <button className={view === 'recap' ? 'on' : ''} onClick={() => setView('recap')}>📅 Recap</button>
      </div>
      {view === 'grid' && (photos.length === 0 ? <p className="small center" style={{ padding: 20 }}>No photos yet - Capture lo teesko!</p> : <div className="grid3" style={{ marginTop: 12 }}>{photos.map(p => (<div key={p.id} className="cell"><SingleMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /></div>))}</div>)}
      {view === 'clips' && (clips.length === 0 ? <p className="small center" style={{ padding: 20 }}>No clips yet.</p> : <div className="grid3" style={{ marginTop: 12 }}>{clips.map(p => (<div key={p.id} className="cell tall"><SingleMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /><span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>▶</span></div>))}</div>)}
      {view === 'saved' && (savedPosts.length === 0 ? <p className="small center" style={{ padding: 20 }}>Saved posts levu - Post lo 🔖 click chey.</p> : <div className="grid3" style={{ marginTop: 12 }}>{savedPosts.map(p => (<div key={p.id} className="cell"><SingleMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /><button style={{ position: 'absolute', top: 6, right: 6, background: 'rgba(0,0,0,.6)', border: 'none', borderRadius: '50%', width: 28, height: 28, color: '#fff' }} onClick={() => onToggleSave(p.id)}>X</button></div>))}</div>)}
      {view === 'recap' && <div style={{ marginTop: 12 }}>
        {recapDates.length === 0 ? <p className="small center" style={{ padding: 20 }}>No recaps yet - Roju 3 moments capture chey, Recap auto ga vasthundi.</p> : recapDates.map(key => {
          const recap = getRecapFor(user.uid, key);
          const fd = formatRecapDate(key);
          return (
            <div key={key} className="card" style={{ marginBottom: 10, overflow: 'hidden' }}>
              <div className="row-between"><div><b>{fd.label}</b><div className="small">{recap.moments.length} moments • {fd.tag}</div></div><button className="pill" style={{ background: '#FF3B30', color: '#fff' }} onClick={() => setRecapView({ uid: user.uid, dateKey: key })}>View Recap ▶</button></div>
              <div style={{ display: 'flex', gap: 6, marginTop: 10, overflowX: 'auto' }}>
                {recap.moments.slice(0, 5).map(m => <div key={m.id} style={{ width: 60, height: 80, borderRadius: 10, overflow: 'hidden', flexShrink: 0 }}><SingleMedia p={m} style={{ width: '100%', height: '100%', borderRadius: 0 }} /></div>)}
              </div>
            </div>
          );
        })}
      </div>}
      {showShareProfile && <ShareSheet item={{ id: user.uid, caption: `Follow @${profile?.username} on RAWLY!`, media: profile?.photo || '' }} type="photo" user={user} profile={profile} db={db} onClose={() => setShowShareProfile(false)} showToast={showToast} />}
    </div>
  );
}

function RecapViewer({ recapView, onClose, getRecapFor, posts, stories, user, profile, db, onExport, exportState }) {
  const [idx, setIdx] = useState(0);
  const recap = getRecapFor(recapView.uid, recapView.dateKey);
  const m = recap.moments[idx];
  useEffect(() => {
    if (!recap.moments.length) return;
    const t = setTimeout(() => { if (idx + 1 < recap.moments.length) setIdx(idx + 1); }, 3500);
    return () => clearTimeout(t);
  }, [idx, recap.moments.length]);
  if (!recap.moments.length) return (
    <div className="backdrop" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}><div className="handle" /><p className="small center" style={{ padding: 20 }}>Ee roju moments levu.</p><button className="pill" style={{ width: '100%' }} onClick={onClose}>Close</button></div></div>
  );
  return (
    <div className="story-viewer">
      <div className="progress">{recap.moments.map((_, i) => (<i key={i}><b style={{ width: i < idx ? '100%' : i === idx ? '30%' : '0%' }} /></i>))}</div>
      <div className="row-between" style={{ padding: '6px 10px' }}>
        <div className="row"><div className="av sm" style={{ background: 'hsl(20 55% 42%)' }}>{(profile?.name || 'A')[0]}</div><b style={{ color: '#fff' }}>{recapView.dateKey} • {idx + 1}/{recap.moments.length}</b></div>
        <button className="iconbtn" onClick={onClose}>X</button>
      </div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', background: hue(m?.hue || 20) }}>
        {m && (isVidUrl(m.media) ? <video src={m.media} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : isImgUrl(m.media) ? <img src={m.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ fontSize: 40 }}>📸</div>)}
      </div>
      {m?.caption && <p style={{ padding: '10px 12px', color: '#fff', fontWeight: 600 }}>{m.caption}</p>}
      <div style={{ padding: 12, display: 'flex', gap: 8 }}>
        <button className="pill" style={{ flex: 1, background: '#FF3B30', color: '#fff' }} onClick={() => onExport(recap.moments)} disabled={exportState.exporting}>{exportState.exporting ? `Exporting ${Math.round(exportState.progress)}%...` : '📥 Export as Video'}</button>
        <button className="pill" onClick={() => { if (idx + 1 < recap.moments.length) setIdx(idx + 1); else onClose(); }}>Next ›</button>
      </div>
      {exportState.url && <div style={{ padding: '0 12px 12px' }}><a href={exportState.url} download="rawly-recap.webm" style={{ color: '#FF3B30', fontWeight: 700 }}>⬇ Download Video</a></div>}
    </div>
  );
}

async function exportRecapVideo(moments, opts = {}, onProgress) {
  const { durationPer = 3, title = 'My RAWLY Day' } = opts;
  const canvas = document.createElement('canvas');
  canvas.width = 720; canvas.height = 960;
  const ctx = canvas.getContext('2d');
  const stream = canvas.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm', videoBitsPerSecond: 4000000 });
  const chunks = [];
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise(res => { rec.onstop = () => res(new Blob(chunks, { type: 'video/webm' })); });
  rec.start();
  const loadImg = (src) => new Promise((res, rej) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = rej; im.src = src; });
  const drawCover = (im, w, h) => {
    const s = Math.max(w / im.width, h / im.height);
    const dw = im.width * s, dh = im.height * s;
    ctx.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
  };
  const total = moments.length * durationPer;
  let elapsed = 0;
  for (let i = 0; i < moments.length; i++) {
    const m = moments[i];
    let im = null;
    try { if (isImgUrl(m.media)) im = await loadImg(m.media); } catch {}
    const start = performance.now();
    const durMs = durationPer * 1000;
    while (performance.now() - start < durMs) {
      ctx.fillStyle = '#111'; ctx.fillRect(0, 0, 720, 960);
      if (im) drawCover(im, 720, 960);
      else { ctx.fillStyle = '#222'; ctx.fillRect(0, 0, 720, 960); ctx.fillStyle = '#fff'; ctx.font = 'bold 80px Arial'; ctx.textAlign = 'center'; ctx.fillText('📸', 360, 480); }
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 880, 720, 80);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 28px Arial'; ctx.textAlign = 'left'; ctx.fillText(title, 24, 930);
      ctx.fillStyle = '#FF3B30'; ctx.fillRect(0, 0, 720 * (elapsed / total), 6);
      elapsed = (performance.now() - start) / 1000 + i * durationPer;
      if (onProgress) onProgress(Math.min(100, (elapsed / total) * 100));
      await new Promise(r => setTimeout(r, 33));
    }
  }
  rec.stop();
  return done;
}

export default App;
