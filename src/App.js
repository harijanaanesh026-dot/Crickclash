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
  ctx.fillStyle = '#fff'; ctx.font = 'bold 22px sans-serif';
  ctx.fillText('RAWLY', 18, canvas.height - 20);
  ctx.font = '16px sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText(now.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), 110, canvas.height - 20);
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
const getFrontCameraStream = async () => {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const vids = devices.filter(d => d.kind === 'videoinput');
  const frontCam = vids.find(d => /front|selfie|user|facing/i.test(d.label)) || vids[1] || vids[0];
  if (frontCam?.deviceId) return navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: frontCam.deviceId }, width: { ideal: 480 }, height: { ideal: 640 } }, audio: false });
  return navigator.mediaDevices.getUserMedia({ video: { facingMode: { exact: 'user' }, width: { ideal: 480 }, height: { ideal: 640 } }, audio: false });
};
const getDualCameraStreams = async () => {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const vids = devices.filter(d => d.kind === 'videoinput');
  const frontCam = vids.find(d => /front|selfie|user|facing/i.test(d.label)) || vids[1] || vids[0];
  const backCam = vids.find(d => /back|rear|environment/i.test(d.label)) || vids[0];
  const frontP = frontCam?.deviceId ? navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: frontCam.deviceId }, width: { ideal: 480 }, height: { ideal: 640 } }, audio: false }).catch(() => null) : navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 640 } }, audio: false }).catch(() => null);
  const backP = backCam?.deviceId && backCam.deviceId !== frontCam?.deviceId ? navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: backCam.deviceId }, width: { ideal: 480 }, height: { ideal: 640 } }, audio: false }).catch(() => null) : Promise.resolve(null);
  const [front, back] = await Promise.all([frontP, backP]);
  if (!front && !back) throw new Error('Camera permission ivvu');
  return { front, back: back || null };
};
const attachStream = (video, stream) => {
  if (!video || !stream) return;
  video.srcObject = stream;
  video.play().catch(() => {});
};
async function sendReactionNotification(db, ownerId, actorId, actorName, postId, kind, emoji) {
  if (!ownerId || ownerId === actorId) return;
  try {
    await push(ref(db, `notifications/${ownerId}`), {
      type: kind, fromId: actorId, fromName: actorName || 'User', postId: postId || '',
      emoji: emoji || '', text: kind === 'real' ? `${actorName || 'User'} sent a Real Reaction ${emoji || ''}` : `${actorName || 'User'} reacted ${emoji || ''}`,
      createdAt: new Date().toISOString(), read: false
    });
  } catch (e) {}
}
async function reportReaction(db, basePath, uid, reason, reporterId) {
  await push(ref(db, 'reports'), { basePath, targetUid: uid, reason: reason || 'Inappropriate', reporterId, createdAt: new Date().toISOString(), status: 'pending', type: 'reaction' });
}
function DualMedia({ p, style }) {
  if (!p) return null;
  const front = p.frontMedia || p.frontImage || '';
  return (
    <div className="dual-media" style={style}>
      {isVidUrl(p.media) ? <video src={p.media} autoPlay loop playsInline muted className="dual-back" />
        : isImgUrl(p.media) ? <img src={p.media} alt="" className="dual-back" />
        : <div className="dual-back" style={{ background: hue(p.hue || 20), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>📸</div>}
      {front && (isVidUrl(front) ? <video src={front} autoPlay loop playsInline muted className="dual-front" /> : <img src={front} alt="" className="dual-front" />)}
      <span className="dual-watermark">RAWLY •</span>
      {p.isLate && <span className="late-badge">Late Capture</span>}
    </div>
  );
}
function RealCountBadge({ postId, db }) {
  const [count, setCount] = useState(0);
  const [firstEmoji, setFirstEmoji] = useState('😍');
  useEffect(() => {
    return onValue(ref(db, `posts/${postId}/realmojis`), s => {
      const v = s.val() || {};
      const list = Object.values(v);
      setCount(list.length);
      if (list[0]) setFirstEmoji(list[0].emoji || '😍');
    });
  }, [postId, db]);
  if (count === 0) return null;
  return (
    <span style={{ position: 'absolute', left: 6, bottom: 6, background: 'rgba(0,0,0,.65)', padding: '3px 8px', borderRadius: 99, fontSize: 12, fontWeight: 800, zIndex: 5, display: 'flex', alignItems: 'center', gap: 4, color: '#fff' }}>
      {firstEmoji} {count >= 1000 ? (count / 1000).toFixed(1) + 'k' : count}
    </span>
  );
}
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


export default function App() {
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
  const [savedIds, setSavedIds] = useState(() => JSON.parse(localStorage.getItem('rawly_saved') || '[]'));
  useEffect(() => {
    setTimeout(() => { setSplash(false); if (!localStorage.getItem('rawly_onboard')) setOnboard(true); }, 1800);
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
    onValue(ref(db, `users/${user.uid}`), s => { if (s.val()) setProfile(prev => ({ ...prev, ...s.val() })); });
    onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      const all = Object.entries(v).map(([id, r]) => ({ id, ...r }));
      const acc = all.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid));
      setFriends(acc.map(r => (r.fromId === user.uid ? r.toId : r.fromId)));
    });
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
  const showToast = (title, sub, mode) => { setToast({ title, sub, mode }); setTimeout(() => setToast(null), 8000); };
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
      ...dayPosts.map(p => ({ id: p.id, type: p.type === 'REEL' || p.type === 'reel' ? 'reel' : 'photo', media: p.media, frontMedia: p.frontMedia || '', caption: p.caption, createdAt: p.createdAt, hue: p.hue || 20 })),
      ...dayStories.map(s => ({ id: s.id, type: 'story', media: s.media, frontMedia: s.frontMedia || '', caption: s.caption, createdAt: s.createdAt, hue: s.hue || 20 }))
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
                  🔔<span style={{ position: 'absolute', top: 8, right: 9, width: 8, height: 8, background: '#ff3b30', borderRadius: '50%', border: '2px solid #000' }} />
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
                <div className="set-row" onClick={() => { if (window.confirm('Delete this post?')) onDelete(post.id); }}><span style={{ color: '#ff3b30' }}>🗑️</span><b style={{ flex: 1, color: '#ff3b30' }}>Delete</b></div>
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
    const u1 = onValue(ref(db, 'posts'), s => {
      const v = s.val() || {};
      const list = [];
      Object.entries(v).forEach(([id, p]) => {
        const comments = p.comments ? Object.keys(p.comments).length : 0;
        if (p.userId === user.uid && comments > 0) list.push({ id: id + '_c', text: `Nee post ki ${comments} comments vachayi`, time: p.createdAt });
      });
      setItems(prev => {
        const old = prev.filter(x => !x.id.endsWith('_c'));
        const merged = [...old, ...list];
        merged.sort((a, b) => new Date(b.time) - new Date(a.time));
        return merged;
      });
    });
    const u2 = onValue(ref(db, `notifications/${user.uid}`), s => {
      const v = s.val() || {};
      const list = Object.entries(v).map(([id, n]) => ({ id, text: n.text || 'New reaction', time: n.createdAt }));
      setItems(prev => {
        const old = prev.filter(x => x.id.endsWith('_c'));
        const merged = [...old, ...list];
        merged.sort((a, b) => new Date(b.time) - new Date(a.time));
        return merged;
      });
    });
    return () => { u1(); u2(); };
  }, [db, user.uid]);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><b style={{ fontSize: 20 }}>Notifications</b><button className="iconbtn" onClick={onClose}>X</button></div>
        {items.length === 0 ? (
          <div className="center" style={{ padding: 30 }}><div style={{ fontSize: 48 }}>🔔</div><h3 style={{ marginTop: 10 }}>No Notifications Yet</h3><p className="small">Nee post ki comment / reaction vasthe - Ikkada vasthundi.</p></div>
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
            {c.userId === user?.uid && <button onClick={() => deleteComment(c)} style={{ background: 'transparent', border: 'none', color: '#ff5a5a', fontSize: 16, cursor: 'pointer' }}>🗑️</button>}
          </div>
          <p style={{ margin: '6px 0 4px 38px', fontSize: 15 }}>{c.text}</p>
          <button className="reply-btn" onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>Reply</button>
          {repliesOf(c.id).map(r => (
            <div key={r.id} className="nested-reply">
              <div className="row" style={{ gap: 8 }}>
                <div className="av" style={{ width: 26, height: 26, fontSize: 10, background: 'hsl(320 55% 42%)' }}>{(r.username || 'U')[0].toUpperCase()}</div>
                <b style={{ fontSize: 14 }}>@{r.username}</b><span className="small">{timeAgo(r.createdAt)} ago</span>
                {r.userId === user?.uid && <button onClick={() => deleteComment(r)} style={{ background: 'transparent', border: 'none', color: '#ff5a5a', fontSize: 14, cursor: 'pointer', marginLeft: 'auto' }}>🗑️</button>}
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
        <h3 style={{ margin: '14px 0 10px' }}>Photos — Real Reaction Count tho</h3>
        {photos.length === 0 ? <p className="small">No photos yet.</p> : <div className="grid3">{photos.map(p => (<div key={p.id} className="cell"><DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /><RealCountBadge postId={p.id} db={db} /></div>))}</div>}
        <h3 style={{ margin: '14px 0 10px' }}>Clips</h3>
        {clips.length === 0 ? <p className="small">No clips yet.</p> : <div className="grid3">{clips.map(p => (<div key={p.id} className="cell tall"><DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /><span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>▶</span><RealCountBadge postId={p.id} db={db} /></div>))}</div>}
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
        {isImgUrl(s.media) ? <img src={s.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : isVidUrl(s.media) ? <video src={s.media} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : 'Photo'}
        {s.frontMedia && <div className="bereal-pip">{isVidUrl(s.frontMedia) ? <video src={s.frontMedia} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={s.frontMedia} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>}
        <div style={{ position: 'absolute', left: 12, bottom: 20, zIndex: 10 }} onClick={e => e.stopPropagation()}>
          <RealReactionsLeft postId={s.id} db={db} user={user} isStory={true} storyId={s.id} ownerId={s.userId} post={s} />
        </div>
        <div style={{ position: 'absolute', right: 12, bottom: 20, display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'center', zIndex: 10 }} onClick={e => e.stopPropagation()}>
          <div style={{ background: '#fff', width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ReactionBar postId={s.id} user={user} profile={profile} db={db} side="right" isStory={true} storyId={s.id} ownerId={s.userId} post={s} />
          </div>
          <button onClick={() => setShowEditor(!showEditor)} style={{ background: '#fff', width: 44, height: 44, borderRadius: '50%', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: '#111' }}>💬</button>
          <button onClick={() => setShowShareStory(true)} style={{ background: '#fff', width: 44, height: 44, borderRadius: '50%', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: '#111' }}>↗</button>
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
          <div className="set-row" onClick={onLogout} style={{ padding: '18px 14px' }}><span style={{ fontSize: 20, color: '#ff5a5a' }}>↪</span><b style={{ flex: 1, fontSize: 18, color: '#ff5a5a' }}>Log Out</b></div>
        </div>
        <div className="card" style={{ marginTop: 12, borderColor: 'rgba(255,90,90,0.3)' }}>
          <b style={{ color: '#ff5a5a', fontSize: 18 }}>Deactivate or Delete Account</b>
          {!showDanger ? <button className="pill" style={{ width: '100%', marginTop: 12, background: '#1A1A1A', color: '#ff5a5a', padding: 14 }} onClick={() => setShowDanger(true)}>Deactivate or Delete Account ›</button>
            : (<>
              <button className="pill" style={{ width: '100%', marginTop: 12, background: '#fff', color: '#111', padding: 14 }} onClick={deactivateAccount}>Deactivate Account</button>
              <p className="small" style={{ marginTop: 14 }}>Delete cheyali ante - <b style={{ color: '#fff' }}>DELETE</b> ani type chey:</p>
              <input placeholder="Type DELETE" value={deleteText} onChange={e => setDeleteText(e.target.value)} style={{ marginTop: 8 }} />
              <button className="pill" style={{ width: '100%', marginTop: 8, background: '#ff3b30', color: '#fff', padding: 14 }} onClick={deleteAccount}>Delete My Account Forever</button>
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
        <b style={{ fontSize: 24 }}>Discover</b>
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
              <DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} />
              <RealCountBadge postId={p.id} db={db} />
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
            <button className="pill" style={{ width: '100%', marginTop: 10 }} onClick={() => setShowShare(viewPost)}>Share This</button>
          </div>
        </div>
      )}
      {showShare && (<ShareSheet item={showShare} type="photo" user={user} profile={profile} db={db} onClose={() => setShowShare(null)} showToast={showToast} />)}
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
      senderId: user.uid, senderName: profile?.name || 'User', text: msgText, createdAt: new Date().toISOString(), isShare: true,
      sharedItem: { id: item.id, type: type, media: item.media, caption: item.caption || '' }
    });
    await update(ref(db, `chats/${chat.id}`), { lastMessage: 'Shared a ' + type, lastAt: new Date().toISOString() });
    setSentTo((prev) => [...prev, chat.id]);
    showToast('Sent to Chat!', 'Message lo link vellindi');
  };
  const shareToStory = async () => {
    try {
      await push(ref(db, 'stories'), {
        userId: user.uid, username: profile?.username || 'you', media: item.media, frontMedia: item.frontMedia || '',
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
            <div style={{ width: 58, height: 58, borderRadius: '50%', background: '#1A1A1A', border: '1px solid #222', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>💬</div>
            <div className="small" style={{ marginTop: 6 }}>Chat</div>
          </div>
          <div onClick={shareToStory}>
            <div style={{ width: 58, height: 58, borderRadius: '50%', background: '#1A1A1A', border: '1px solid #222', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>✨</div>
            <div className="small" style={{ marginTop: 6 }}>Story</div>
          </div>
          <div onClick={copyLink}>
            <div style={{ width: 58, height: 58, borderRadius: '50%', background: '#1A1A1A', border: '1px solid #222', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>{copied ? '✅' : '🔗'}</div>
            <div className="small" style={{ marginTop: 6 }}>{copied ? 'Copied!' : 'Copy Link'}</div>
          </div>
          <div onClick={nativeShare}>
            <div style={{ width: 58, height: 58, borderRadius: '50%', background: '#1A1A1A', border: '1px solid #222', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>⋯</div>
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
                    <button className="pill" style={{ background: sentTo.includes(c.id) ? '#1A1A1A' : '#fff', color: sentTo.includes(c.id) ? '#999' : '#111' }} onClick={() => shareToChat(c)}>{sentTo.includes(c.id) ? 'Sent' : 'Send'}</button>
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
        <div className="row-between" style={{ padding: '10px 0', borderBottom: '1px solid #222' }}>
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
                <div key={m.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '78%', background: mine ? '#fff' : '#1A1A1A', color: mine ? '#111' : '#fff', padding: '10px 14px', borderRadius: mine ? '18px 18px 4px 18px' : '18px 18px 18px 4px' }}>
                  {m.sharedItem ? (
                    <div>
                      <div style={{ fontSize: 13, opacity: 0.9 }}>Shared {m.sharedItem.type}</div>
                      {m.sharedItem.media && (<img src={m.sharedItem.media} alt="" style={{ width: 160, height: 200, objectFit: 'cover', borderRadius: 12, marginTop: 6 }} />)}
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
          <button className="pill" style={{ background: '#fff', color: '#111' }} onClick={sendMsg}>Send</button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}><b style={{ fontSize: 24 }}>Chat</b><button className="pill" onClick={() => setShowNew(true)}>+ New</button></div>
      <input placeholder="Search chats..." value={search} onChange={(e) => setSearch(e.target.value)} />
      {showNew && (
        <div className="card" style={{ marginTop: 12 }}>
          <div className="row-between"><b>Start New Chat</b><button className="iconbtn" onClick={() => setShowNew(false)}>X</button></div>
          {allUsers.filter((u) => u.id !== user.uid).map((u) => (
            <div key={u.id} className="row-between" style={{ padding: '10px 0', borderBottom: '1px solid #222' }}>
              <div className="row">
                <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
                <div><b>{u.name}</b><div className="small">@{u.username}</div></div>
              </div>
              <button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => startChat(u)}>Chat</button>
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

function RealMojiCamera({ emoji, onClose, onDone }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [preview, setPreview] = useState('');
  useEffect(() => {
    let s = null;
    (async () => {
      try {
        s = await getFrontCameraStream();
        setStream(s);
        attachStream(videoRef.current, s);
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
    setPreview(c.toDataURL('image/jpeg', 0.85));
  };
  const retake = () => { setPreview(''); };
  const confirm = () => { stream?.getTracks().forEach(t => t.stop()); onDone(preview); };
  const close = () => { stream?.getTracks().forEach(t => t.stop()); onClose(); };
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', backdropFilter: 'blur(20px)', zIndex: 300, display: 'flex', flexDirection: 'column', padding: '14px 20px 30px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={close} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 28 }}>⌄</button>
        <b style={{ fontSize: 26, flex: 1, textAlign: 'center', marginRight: 28, color: '#fff' }}>RealMoji</b>
      </div>
      <p style={{ textAlign: 'center', color: '#ccc', fontSize: 15, lineHeight: 1.4, marginTop: 14, padding: '0 20px' }}>It&apos;s simple, just capture your own representation of the following emoji with a picture</p>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 'min(78vw, 340px)', aspectRatio: '1/1', borderRadius: '50%', overflow: 'hidden', border: '4px solid #fff', boxShadow: '0 0 0 2px rgba(255,255,255,.15)', background: '#111' }}>
          {preview ? <img src={preview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />}
        </div>
      </div>
      {!preview ? (
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <button onClick={capture} style={{ width: 78, height: 78, borderRadius: '50%', border: '4px solid #fff', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: 38 }}>{emoji}</span></button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={retake} style={{ flex: 1, background: '#1A1A1A', color: '#fff', border: 'none', padding: 15, borderRadius: 99, fontSize: 15, fontWeight: 700 }}>Retake</button>
          <button onClick={confirm} style={{ flex: 1, background: '#fff', color: '#111', border: 'none', padding: 15, borderRadius: 99, fontSize: 15, fontWeight: 700 }}>Confirm ✓</button>
        </div>
      )}
      <canvas ref={canvasRef} hidden />
    </div>
  );
}
function ReactionBar({ postId, user, profile, db, side, isStory, storyId, ownerId, post }) {
  const [reactions, setReactions] = useState({});
  const [realmojis, setRealmojis] = useState({});
  const [showPicker, setShowPicker] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [realmojiEmoji, setRealmojiEmoji] = useState(null);
  const [selectedEmoji, setSelectedEmoji] = useState('❤️');
  const basePath = isStory ? `stories/${storyId}` : `posts/${postId}`;
  const EMOJIS = ['❤️', '😂', '😮', '😢', '🔥', '👍'];
  const owner = ownerId || post?.userId || '';
  useEffect(() => {
    const u1 = onValue(ref(db, `${basePath}/reactions`), s => setReactions(s.val() || {}));
    const u2 = onValue(ref(db, `${basePath}/realmojis`), s => setRealmojis(s.val() || {}));
    return () => { u1(); u2(); };
  }, [postId, db, basePath]);
  const myReaction = reactions[user?.uid];
  const myRealmoji = realmojis[user?.uid];
  const myEmoji = typeof myReaction === 'string' ? myReaction : myReaction?.emoji;
  const totalEmoji = Object.keys(reactions).length;
  const totalReal = Object.keys(realmojis).length;
  const emojiCounts = {};
  Object.values(reactions).forEach(r => { const e = typeof r === 'string' ? r : r?.emoji; if (e) emojiCounts[e] = (emojiCounts[e] || 0) + 1; });
  const doEmoji = async (e) => {
    if (myEmoji === e) { await remove(ref(db, `${basePath}/reactions/${user.uid}`)); }
    else {
      await set(ref(db, `${basePath}/reactions/${user.uid}`), { emoji: e, username: profile?.username || profile?.name || 'User', userId: user.uid, createdAt: new Date().toISOString() });
      await sendReactionNotification(db, owner, user.uid, profile?.name || profile?.username, postId, 'emoji', e);
    }
    setShowPicker(false);
  };
  const doRealmoji = (emoji) => { setSelectedEmoji(emoji); setRealmojiEmoji(emoji); setShowPicker(false); };
  const saveRealmoji = async (image) => {
    await set(ref(db, `${basePath}/realmojis/${user.uid}`), { emoji: realmojiEmoji || selectedEmoji, image, username: profile?.username || profile?.name || 'User', userId: user.uid, createdAt: new Date().toISOString() });
    await sendReactionNotification(db, owner, user.uid, profile?.name || profile?.username, postId, 'real', realmojiEmoji || selectedEmoji);
    setRealmojiEmoji(null);
  };
  const removeRealmoji = async () => {
    if (!window.confirm('Real Reaction remove cheyala?')) return;
    await remove(ref(db, `${basePath}/realmojis/${user.uid}`));
  };
  const report = async (uid) => {
    if (!window.confirm('Ee reaction report cheyala?')) return;
    await reportReaction(db, basePath, uid, 'Inappropriate reaction', user.uid);
    window.alert('Reported - Team review chesthundi');
  };
  return (
    <div style={{ position: 'relative' }}>
      <button className="act" onClick={() => { setShowPicker(!showPicker); setShowAll(false); }} style={{ fontSize: myRealmoji ? 0 : 24 }}>
        {myRealmoji ? <img src={myRealmoji.image} alt="" style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', border: '2px solid #fff' }} /> : (myEmoji || '😊')}
      </button>
      {showPicker && (
        <div style={{ position: 'absolute', bottom: 44, right: 0, background: '#111', borderRadius: 16, padding: 10, zIndex: 30, width: 280, border: '1px solid #222' }}>
          <div className="row-between"><b style={{ fontSize: 14 }}>Reaction</b><button onClick={() => setShowPicker(false)} style={{ background: 'none', border: 'none', color: '#fff' }}>X</button></div>
          <p className="small" style={{ marginTop: 8 }}>Emoji Reaction — 1 per user • Tap again to remove</p>
          <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
            {EMOJIS.map(e => (<button key={e} onClick={() => { setSelectedEmoji(e); doEmoji(e); }} style={{ fontSize: 24, background: myEmoji === e ? '#fff' : '#1A1A1A', border: selectedEmoji === e ? '2px solid #fff' : 'none', borderRadius: 10, width: 40, height: 40 }}>{e}</button>))}
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
            {EMOJIS.map(e => (<span key={e} style={{ fontSize: 12, background: '#1A1A1A', padding: '4px 8px', borderRadius: 99 }}>{e} {emojiCounts[e] || 0}</span>))}
            <span style={{ fontSize: 12, background: '#1A1A1A', padding: '4px 8px', borderRadius: 99 }}>Total {totalEmoji}</span>
            <span style={{ fontSize: 12, background: '#1A1A1A', padding: '4px 8px', borderRadius: 99 }}>Real {totalReal}</span>
          </div>
          <p className="small" style={{ marginTop: 8 }}>Real Reaction — Live Selfie • Selected: <b style={{ color: '#fff', fontSize: 16 }}>{selectedEmoji}</b></p>
          <button className="pill" style={{ width: '100%', marginTop: 8, background: '#fff', color: '#111' }} onClick={() => doRealmoji(selectedEmoji)}>{selectedEmoji} Real Reaction — Live Selfie</button>
          {myRealmoji && <button className="pill" style={{ width: '100%', marginTop: 6, background: '#1A1A1A', color: '#ff5a5a' }} onClick={removeRealmoji}>Remove My Real Reaction</button>}
          {myEmoji && <button className="pill" style={{ width: '100%', marginTop: 6, background: '#1A1A1A', color: '#fff' }} onClick={() => doEmoji(myEmoji)}>Remove My Emoji Reaction</button>}
          <button className="pill" style={{ width: '100%', marginTop: 6, background: '#1A1A1A', color: '#fff' }} onClick={() => { setShowPicker(false); setShowAll(true); }}>See All Reactions →</button>
        </div>
      )}
      {showAll && (
        <div className="backdrop" onClick={() => setShowAll(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="handle" />
            <div className="row-between"><b style={{ fontSize: 18 }}>All Reactions</b><button className="iconbtn" onClick={() => setShowAll(false)}>X</button></div>
            <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, background: '#1A1A1A', padding: '6px 10px', borderRadius: 99 }}>Emoji Total: {totalEmoji}</span>
              <span style={{ fontSize: 12, background: '#1A1A1A', padding: '6px 10px', borderRadius: 99 }}>Real Total: {totalReal}</span>
              {EMOJIS.map(e => (<span key={e} style={{ fontSize: 12, background: '#1A1A1A', padding: '6px 10px', borderRadius: 99 }}>{e} {emojiCounts[e] || 0}</span>))}
            </div>
            <p style={{ marginTop: 14 }}><b>Real Reactions — {totalReal}</b></p>
            {Object.entries(realmojis).length === 0 && <p className="small">Inka Real Reactions levu.</p>}
            {Object.entries(realmojis).map(([uid, r]) => (
              <div key={uid} className="card row-between" style={{ marginTop: 8 }}>
                <div className="row">
                  <div style={{ position: 'relative' }}>
                    <img src={r.image} alt="" style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover' }} />
                    <span style={{ position: 'absolute', bottom: -2, right: -2, fontSize: 16, background: '#fff', borderRadius: '50%', width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{r.emoji}</span>
                  </div>
                  <div><b>{uid === user.uid ? 'You' : (r.username || 'Friend')}</b><div className="small">{r.emoji} • Real • {timeAgo(r.createdAt)} ago</div></div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {uid !== user.uid && <button className="iconbtn" onClick={() => report(uid)}>🚩</button>}
                  {uid === user.uid && <button className="pill" style={{ background: '#1A1A1A', color: '#fff' }} onClick={removeRealmoji}>Del</button>}
                </div>
              </div>
            ))}
            <p style={{ marginTop: 14 }}><b>Emoji Reactions — {totalEmoji}</b></p>
            {Object.entries(reactions).length === 0 && <p className="small">Inka Emoji Reactions levu.</p>}
            {Object.entries(reactions).map(([uid, r]) => {
              const e = typeof r === 'string' ? r : r?.emoji;
              const name = typeof r === 'string' ? 'Friend' : (r?.username || 'Friend');
              return (
                <div key={uid} className="card row-between" style={{ marginTop: 8 }}>
                  <div className="row"><span style={{ fontSize: 26 }}>{e}</span><div><b>{uid === user.uid ? 'You' : name}</b><div className="small">{e} • {timeAgo(r?.createdAt)} ago</div></div></div>
                  {uid !== user.uid && <button className="iconbtn" onClick={() => report(uid)}>🚩</button>}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {realmojiEmoji && <RealMojiCamera emoji={realmojiEmoji} onClose={() => setRealmojiEmoji(null)} onDone={saveRealmoji} />}
    </div>
  );
}
function RealReactionsLeft({ postId, db, user, isStory, storyId, ownerId, post }) {
  const [realmojis, setRealmojis] = useState({});
  const [reactions, setReactions] = useState({});
  const [showAll, setShowAll] = useState(false);
  const basePath = isStory ? `stories/${storyId}` : `posts/${postId}`;
  useEffect(() => {
    const u1 = onValue(ref(db, `${basePath}/realmojis`), s => setRealmojis(s.val() || {}));
    const u2 = onValue(ref(db, `${basePath}/reactions`), s => setReactions(s.val() || {}));
    return () => { u1(); u2(); };
  }, [postId, db, basePath]);
  const list = Object.entries(realmojis);
  const totalEmoji = Object.keys(reactions).length;
  const totalReal = list.length;
  const emojiCounts = {};
  Object.values(reactions).forEach(r => { const e = typeof r === 'string' ? r : r?.emoji; if (e) emojiCounts[e] = (emojiCounts[e] || 0) + 1; });
  if (list.length === 0 && totalEmoji === 0) return null;
  const first2 = list.slice(0, 2);
  const rest = list.length - 2;
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }} onClick={() => setShowAll(true)}>
        {first2.map(([uid, r], i) => (
          <img key={uid} src={r.image} alt="" style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', border: '2px solid #fff', marginLeft: i === 0 ? 0 : -12, zIndex: 2 - i }} />
        ))}
        {rest > 0 && <div style={{ width: 38, height: 38, borderRadius: '50%', background: '#111', border: '2px solid #fff', marginLeft: -12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 900, color: '#fff', zIndex: 1 }}>+{rest >= 1000 ? (rest / 1000).toFixed(1) + 'k' : rest}</div>}
        <span style={{ background: 'rgba(0,0,0,.65)', padding: '4px 10px', borderRadius: 99, fontSize: 12, fontWeight: 800, color: '#fff' }}>❤️ {totalEmoji} • 📸 {totalReal}</span>
      </div>
      {showAll && (
        <div className="backdrop" onClick={() => setShowAll(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()} style={{ maxHeight: '70vh' }}>
            <div className="handle" />
            <div className="row-between"><b style={{ fontSize: 18 }}>Reactions — Emoji {totalEmoji} • Real {totalReal}</b><button className="iconbtn" onClick={() => setShowAll(false)}>X</button></div>
            <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
              {['❤️', '😂', '😮', '😢', '🔥', '👍'].map(e => (<span key={e} style={{ fontSize: 12, background: '#1A1A1A', padding: '6px 10px', borderRadius: 99 }}>{e} {emojiCounts[e] || 0}</span>))}
            </div>
            <p style={{ marginTop: 14 }}><b>Real Reactions</b></p>
            {list.map(([uid, r]) => (
              <div key={uid} className="card row-between" style={{ marginTop: 8 }}>
                <div className="row">
                  <div style={{ position: 'relative' }}>
                    <img src={r.image} alt="" style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover' }} />
                    <span style={{ position: 'absolute', bottom: -2, right: -2, fontSize: 16, background: '#fff', borderRadius: '50%', width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{r.emoji}</span>
                  </div>
                  <div><b>{uid === user.uid ? 'You' : (r.username || 'Friend')}</b><div className="small">{r.emoji} • RealMoji • {timeAgo(r.createdAt)} ago</div></div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {uid !== user.uid && <button className="iconbtn" onClick={async () => { if (window.confirm('Report cheyala?')) { await reportReaction(db, basePath, uid, 'Inappropriate Real Reaction', user.uid); window.alert('Reported'); } }}>🚩</button>}
                  {uid === user.uid && <button className="pill" style={{ background: '#1A1A1A', color: '#fff' }} onClick={async () => { if (window.confirm('RealMoji delete cheyala?')) await remove(ref(db, `${basePath}/realmojis/${uid}`)); }}>Del</button>}
                </div>
              </div>
            ))}
            <p style={{ marginTop: 14 }}><b>Emoji Reactions</b></p>
            {Object.entries(reactions).map(([uid, r]) => {
              const e = typeof r === 'string' ? r : r?.emoji;
              return (
                <div key={uid} className="card row-between" style={{ marginTop: 8 }}>
                  <div className="row"><span style={{ fontSize: 26 }}>{e}</span><div><b>{uid === user.uid ? 'You' : (r?.username || 'Friend')}</b><div className="small">{e} • {timeAgo(r?.createdAt)} ago</div></div></div>
                  {uid !== user.uid && <button className="iconbtn" onClick={async () => { if (window.confirm('Report cheyala?')) { await reportReaction(db, basePath, uid, 'Inappropriate Emoji Reaction', user.uid); window.alert('Reported'); } }}>🚩</button>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
function PostCard({ p, user, profile, U, db, showToast, posts, onOpenMenu, savedIds, onToggleSave }) {
  const [showComments, setShowComments] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showUser, setShowUser] = useState(false);
  const u = U(p.userId);
  const saved = savedIds?.includes(p.id);
  return (
    <div className="post">
      <div className="post-head">
        <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }} onClick={() => setShowUser(true)}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
        <div style={{ flex: 1 }} onClick={() => setShowUser(true)}>
          <div><b>@{u.username}</b>{p.isLate && <span style={{ background: '#ff3b30', color: '#fff', fontSize: 10, padding: '2px 6px', borderRadius: 99, marginLeft: 6 }}>Late</span>}</div>
          <div className="small">{timeAgo(p.createdAt)} ago</div>
        </div>
        <button className="iconbtn" onClick={() => onOpenMenu()}>⋯</button>
      </div>
      <div className="media" style={{ position: 'relative' }}>
        <DualMedia p={p} />
        {p.caption && <div className="media-cap">{p.caption}</div>}
        <div style={{ position: 'absolute', left: 12, bottom: 12, zIndex: 10 }}><RealReactionsLeft postId={p.id} db={db} user={user} ownerId={p.userId} post={p} /></div>
        <div style={{ position: 'absolute', right: 12, bottom: 12, display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center', zIndex: 10 }}>
          <div style={{ background: '#fff', width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ReactionBar postId={p.id} user={user} profile={profile} db={db} side="right" ownerId={p.userId} post={p} /></div>
          <button className="act" onClick={() => setShowComments(!showComments)} style={{ background: '#fff', width: 44, height: 44, borderRadius: '50%', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: '#111' }}>💬</button>
          <button className="act" onClick={() => setShowShare(true)} style={{ background: '#fff', width: 44, height: 44, borderRadius: '50%', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: '#111' }}>↗</button>
        </div>
      </div>
      <div className="post-stats">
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
    el.addEventListener('scroll', onScroll);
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
        <b style={{ fontSize: 24 }}>Clips</b>
        <button className="pill" onClick={() => { setTab('capture'); }}>+ New Clip</button>
      </div>
      <div ref={listRef} className="clips-scroll">
        {clips.map((clip, i) => {
          const u = U(clip.userId);
          const isActive = activeId === clip.id;
          return (
            <div key={clip.id} data-id={clip.id} className="clip-item">
              <div style={{ position: 'absolute', inset: 0 }}>
                {isVidUrl(clip.media) ? <video src={clip.media} autoPlay={isActive} loop playsInline muted={!isActive} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <DualMedia p={clip} style={{ width: '100%', height: '100%', borderRadius: 0 }} />}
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
                <div style={{ marginTop: 10 }}><RealReactionsLeft postId={clip.id} db={db} user={user} ownerId={clip.userId} post={clip} /></div>
              </div>
              <div style={{ position: 'absolute', right: 12, bottom: 18, display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'center', zIndex: 10 }}>
                <div style={{ background: '#fff', width: 48, height: 48, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ReactionBar postId={clip.id} user={user} profile={profile} db={db} side="right" ownerId={clip.userId} post={clip} /></div>
                <button className="act" onClick={() => setShowComments(showComments === clip.id ? null : clip.id)} style={{ background: '#fff', width: 48, height: 48, borderRadius: '50%', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, color: '#111' }}>💬</button>
                <button className="act" onClick={() => setShowShare(clip)} style={{ background: '#fff', width: 48, height: 48, borderRadius: '50%', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, color: '#111' }}>↗</button>
              </div>
              {showComments === clip.id && (
                <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, background: '#111', border: '1px solid #222', borderRadius: '20px 20px 0 0', padding: 14, maxHeight: '45%', overflowY: 'auto', zIndex: 20 }} onClick={e => e.stopPropagation()}>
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

function FriendsTab({ user, profile, allUsers, showToast, db, setTab }) {
  const [view, setView] = useState('all');
  const [requests, setRequests] = useState([]);
  const [sentIds, setSentIds] = useState([]);
  const [acceptedIds, setAcceptedIds] = useState([]);
  const [search, setSearch] = useState('');
  const [chatTarget, setChatTarget] = useState(null);
  useEffect(() => {
    return onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      const list = Object.entries(v).map(([id, r]) => ({ id, ...r }));
      setRequests(list.filter(r => (r.toId === user.uid || r.fromId === user.uid)));
      setSentIds(list.filter(r => r.fromId === user.uid && r.status === 'pending').map(r => r.toId));
      setAcceptedIds(list.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid)).map(r => (r.fromId === user.uid ? r.toId : r.fromId)));
    });
  }, [db, user.uid]);
  const incoming = requests.filter(r => r.toId === user.uid && r.status === 'pending');
  const outgoing = requests.filter(r => r.fromId === user.uid && r.status === 'pending');
  const sendRequest = async (toId) => {
    if (sentIds.includes(toId) || acceptedIds.includes(toId)) return;
    await push(ref(db, 'friend_requests'), { fromId: user.uid, fromName: profile?.name || 'User', toId, status: 'pending', createdAt: new Date().toISOString() });
    showToast('Friend Request Sent!', 'Accept cheyali');
  };
  const accept = async (r) => {
    await update(ref(db, `friend_requests/${r.id}`), { status: 'accepted' });
    showToast('Friend Added!', 'Ippudu Chat cheyachu');
  };
  const reject = async (r) => {
    await update(ref(db, `friend_requests/${r.id}`), { status: 'rejected' });
    showToast('Request Rejected', '');
  };
  const removeFriend = async (otherId) => {
    if (!window.confirm('Friend remove cheyala?')) return;
    const req = requests.find(r => r.status === 'accepted' && ((r.fromId === user.uid && r.toId === otherId) || (r.fromId === otherId && r.toId === user.uid)));
    if (req) await remove(ref(db, `friend_requests/${req.id}`));
    showToast('Removed', '');
  };
  const users = allUsers.filter(u => u.id !== user.uid && (u.name || '').toLowerCase().includes(search.toLowerCase()) || (u.username || '').toLowerCase().includes(search.toLowerCase()));
  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <b style={{ fontSize: 24 }}>Friends</b>
        <span className="small">{acceptedIds.length} Friends • {incoming.length} Pending</span>
      </div>
      <input placeholder="Search friends..." value={search} onChange={e => setSearch(e.target.value)} />
      <div className="chiprow">
        <button className={`chip ${view === 'all' ? 'on' : ''}`} onClick={() => setView('all')}>All Users</button>
        <button className={`chip ${view === 'requests' ? 'on' : ''}`} onClick={() => setView('requests')}>Requests {incoming.length ? `(${incoming.length})` : ''}</button>
        <button className={`chip ${view === 'friends' ? 'on' : ''}`} onClick={() => setView('friends')}>Friends ({acceptedIds.length})</button>
        <button className={`chip ${view === 'sent' ? 'on' : ''}`} onClick={() => setView('sent')}>Sent ({outgoing.length})</button>
      </div>
      {view === 'requests' && (
        <div style={{ marginTop: 12 }}>
          {incoming.length === 0 && <p className="small center" style={{ padding: 20 }}>No pending requests.</p>}
          {incoming.map(r => {
            const u = allUsers.find(x => x.id === r.fromId) || { name: r.fromName || 'User', username: 'user', hue: 200 };
            return (
              <div key={r.id} className="card row-between" style={{ marginBottom: 8 }}>
                <div className="row">
                  <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
                  <div><b>{u.name}</b><div className="small">@{u.username} • {timeAgo(r.createdAt)} ago</div></div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => accept(r)}>Accept</button>
                  <button className="pill" onClick={() => reject(r)}>Reject</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {view === 'sent' && (
        <div style={{ marginTop: 12 }}>
          {outgoing.length === 0 && <p className="small center" style={{ padding: 20 }}>No sent requests.</p>}
          {outgoing.map(r => {
            const u = allUsers.find(x => x.id === r.toId) || { name: 'User', username: 'user', hue: 200 };
            return (
              <div key={r.id} className="card row-between" style={{ marginBottom: 8 }}>
                <div className="row"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">@{u.username} • Waiting...</div></div></div>
                <button className="pill" onClick={async () => { await remove(ref(db, `friend_requests/${r.id}`)); showToast('Request Cancelled', ''); }}>Cancel</button>
              </div>
            );
          })}
        </div>
      )}
      {view === 'friends' && (
        <div style={{ marginTop: 12 }}>
          {acceptedIds.length === 0 && <p className="small center" style={{ padding: 20 }}>No friends yet. All Users lo Add chey.</p>}
          {acceptedIds.map(fid => {
            const u = allUsers.find(x => x.id === fid) || { name: 'Friend', username: 'user', hue: 200 };
            return (
              <div key={fid} className="card row-between" style={{ marginBottom: 8 }}>
                <div className="row"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">@{u.username} • Online</div></div></div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => { setChatTarget(u); setTab('chat'); }}>Chat</button>
                  <button className="pill" onClick={() => removeFriend(fid)}>Remove</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {view === 'all' && (
        <div style={{ marginTop: 12 }}>
          {users.map(u => {
            const isFriend = acceptedIds.includes(u.id);
            const isSent = sentIds.includes(u.id);
            return (
              <div key={u.id} className="card row-between" style={{ marginBottom: 8 }}>
                <div className="row"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">@{u.username}</div><div className="small">{u.bio || ''}</div></div></div>
                {isFriend ? <button className="pill" style={{ background: '#1A1A1A', color: '#fff' }} onClick={() => removeFriend(u.id)}>Friends ✓</button>
                  : isSent ? <button className="pill" style={{ background: '#1A1A1A', color: '#999' }}>Requested</button>
                  : <button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => sendRequest(u.id)}>Add Friend</button>}
              </div>
            );
          })}
        </div>
      )}
      {chatTarget && <p className="small center" style={{ marginTop: 12 }}>Chat lo {chatTarget.name} tho matladu — Chat tab lo + New nunchi select chey.</p>}
    </div>
  );
}
function ProfileTab({ user, profile, friends, posts, stories, showToast, db, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, exportState, onOpenSettings, savedIds, onToggleSave }) {
  const [profileView, setProfileView] = useState('posts');
  const [edit, setEdit] = useState(false);
  const [editName, setEditName] = useState(profile?.name || '');
  const [editBio, setEditBio] = useState(profile?.bio || '');
  const [editUsername, setEditUsername] = useState(profile?.username || '');
  const [editPhoto, setEditPhoto] = useState(profile?.photo || '');
  const [showShareProfile, setShowShareProfile] = useState(false);
  const [showRecaps, setShowRecaps] = useState(false);
  const myPosts = posts.filter(p => p.userId === user.uid);
  const myPhotos = myPosts.filter(p => p.type === 'REAL' || p.type === 'photo');
  const myClips = myPosts.filter(p => p.type === 'REEL' || p.type === 'reel');
  const myStories = stories.filter(s => s.userId === user.uid);
  const savedPosts = posts.filter(p => savedIds?.includes(p.id));
  const myRealTotal = myPosts.reduce((sum, p) => sum + (p.realmojis ? Object.keys(p.realmojis).length : 0), 0);
  const myEmojiTotal = myPosts.reduce((sum, p) => sum + (p.reactions ? Object.keys(p.reactions).length : 0), 0);
  const recapDates = getAllRecapDates(user.uid);
  const saveProfile = async () => {
    try {
      await set(ref(db, `users/${user.uid}`), { ...profile, name: editName, bio: editBio, username: editUsername, photo: editPhoto });
      setEdit(false);
      showToast('Profile Updated!', '');
    } catch (e) { window.alert(e.message); }
  };
  const handlePhotoFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500000) { window.alert('Photo 500KB lopu undali'); return; }
    const reader = new FileReader();
    reader.onload = () => setEditPhoto(reader.result);
    reader.readAsDataURL(file);
  };
  const takePhoto = async () => {
    try {
      const s = await getFrontCameraStream();
      const v = document.createElement('video');
      v.srcObject = s; await v.play();
      const c = document.createElement('canvas');
      c.width = 300; c.height = 300;
      const ctx = c.getContext('2d');
      const vw = v.videoWidth, vh = v.videoHeight;
      const scale = Math.max(300 / vw, 300 / vh);
      ctx.drawImage(v, (300 - vw * scale) / 2, (300 - vh * scale) / 2, vw * scale, vh * scale);
      setEditPhoto(c.toDataURL('image/jpeg', 0.8));
      s.getTracks().forEach(t => t.stop());
    } catch (e) { window.alert('Camera permission ivvu'); }
  };
  const shareProfile = async () => {
    const link = window.location.origin + '/user/' + (profile?.username || user.uid);
    if (navigator.share) { try { await navigator.share({ title: 'RAWLY - ' + (profile?.name || ''), text: 'Check my RAWLY profile!', url: link }); } catch (e) {} }
    else { try { await navigator.clipboard.writeText(link); showToast('Profile Link Copied', ''); } catch (e) {} }
  };
  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <b style={{ fontSize: 24 }}>@{profile?.username || 'you'}</b>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="iconbtn" onClick={shareProfile}>↗</button>
          <button className="iconbtn" onClick={onOpenSettings}>⚙️</button>
        </div>
      </div>
      <div className="center">
        <div className="av lg" style={{ background: 'hsl(20 55% 42%)', margin: '0 auto' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.username?.[0] || 'A').toUpperCase()}</div>
        <h2 style={{ marginTop: 12 }}>{profile?.name}</h2>
        <p className="small">@{profile?.username}</p>
        <p style={{ marginTop: 8 }}>{profile?.bio}</p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 24, margin: '14px 0' }}>
          <div><div className="stat-num">{myPosts.length}</div><div className="stat-label">Posts</div></div>
          <div><div className="stat-num">{friends.length}</div><div className="stat-label">Friends</div></div>
          <div><div className="stat-num">{myRealTotal}</div><div className="stat-label">Real</div></div>
          <div><div className="stat-num">{myEmojiTotal}</div><div className="stat-label">Emoji</div></div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="pill" style={{ flex: 1, background: '#fff', color: '#111', padding: 13 }} onClick={() => { setEditName(profile?.name || ''); setEditBio(profile?.bio || ''); setEditUsername(profile?.username || ''); setEditPhoto(profile?.photo || ''); setEdit(true); }}>Edit Profile</button>
          <button className="pill" style={{ flex: 1, padding: 13, background: '#1A1A1A', color: '#fff' }} onClick={() => setShowShareProfile(true)}>Share Profile</button>
        </div>
      </div>
      {edit && (
        <div className="card" style={{ marginTop: 14 }}>
          <b>Edit Profile</b>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 10 }}>
            <div className="av" style={{ background: 'hsl(20 55% 42%)' }}>{editPhoto ? <img src={editPhoto} alt="" /> : (editName?.[0] || 'A')}</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button className="pill" onClick={takePhoto}>📸 Camera</button>
              <label className="pill" style={{ cursor: 'pointer' }}>🖼️ Gallery<input type="file" accept="image/*" hidden onChange={handlePhotoFile} /></label>
              {editPhoto && <button className="pill" onClick={() => setEditPhoto('')}>Remove</button>}
            </div>
          </div>
          <p className="small" style={{ marginTop: 8 }}>Name</p><input value={editName} onChange={e => setEditName(e.target.value)} style={{ marginTop: 4 }} />
          <p className="small" style={{ marginTop: 10 }}>Username</p><input value={editUsername} onChange={e => setEditUsername(e.target.value)} style={{ marginTop: 4 }} />
          <p className="small" style={{ marginTop: 10 }}>Bio</p><input value={editBio} onChange={e => setEditBio(e.target.value)} style={{ marginTop: 4 }} />
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button className="pill" style={{ flex: 1, background: '#fff', color: '#111' }} onClick={saveProfile}>Save</button>
            <button className="pill" style={{ flex: 1 }} onClick={() => setEdit(false)}>Cancel</button>
          </div>
        </div>
      )}
      <button className="pill" style={{ width: '100%', marginTop: 14, background: '#1A1A1A', color: '#fff', padding: 13 }} onClick={() => setShowRecaps(!showRecaps)}>{showRecaps ? 'Hide Recaps' : `📅 My Recaps (${recapDates.length})`}</button>
      {showRecaps && (
        <div className="card" style={{ marginTop: 10 }}>
          <b>My Recaps — Day by Day</b>
          {recapDates.length === 0 && <p className="small" style={{ marginTop: 8 }}>Inka recaps levu. Post / Story pettu.</p>}
          {recapDates.map(dateKey => {
            const { label, tag } = formatRecapDate(dateKey);
            const recap = getRecapFor(user.uid, dateKey);
            return (
              <div key={dateKey} className="card row-between" style={{ marginTop: 8 }}>
                <div><b>{label}</b><div className="small">{tag ? tag + ' • ' : ''}{recap.moments.length} moments</div></div>
                <button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => setRecapView({ uid: user.uid, dateKey })}>View Recap</button>
              </div>
            );
          })}
        </div>
      )}
      <div className="chiprow">
        <button className={`chip ${profileView === 'posts' ? 'on' : ''}`} onClick={() => setProfileView('posts')}>Photos</button>
        <button className={`chip ${profileView === 'clips' ? 'on' : ''}`} onClick={() => setProfileView('clips')}>Clips</button>
        <button className={`chip ${profileView === 'stories' ? 'on' : ''}`} onClick={() => setProfileView('stories')}>Stories</button>
        <button className={`chip ${profileView === 'saved' ? 'on' : ''}`} onClick={() => setProfileView('saved')}>Saved</button>
      </div>
      {profileView === 'posts' && (myPhotos.length === 0 ? <p className="small center" style={{ padding: 30 }}>No photos yet.</p> : <div className="grid3">{myPhotos.map(p => (<div key={p.id} className="cell"><DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /><RealCountBadge postId={p.id} db={db} /></div>))}</div>)}
      {profileView === 'clips' && (myClips.length === 0 ? <p className="small center" style={{ padding: 30 }}>No clips yet.</p> : <div className="grid3">{myClips.map(p => (<div key={p.id} className="cell tall"><DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /><span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>▶</span><RealCountBadge postId={p.id} db={db} /></div>))}</div>)}
      {profileView === 'stories' && (myStories.length === 0 ? <p className="small center" style={{ padding: 30 }}>No stories yet.</p> : <div className="grid3">{myStories.map(s => (<div key={s.id} className="cell"><DualMedia p={s} style={{ width: '100%', height: '100%', borderRadius: 0 }} /></div>))}</div>)}
      {profileView === 'saved' && (savedPosts.length === 0 ? <p className="small center" style={{ padding: 30 }}>No saved posts yet. Post lo 🔖 click chey.</p> : <div className="grid3">{savedPosts.map(p => (<div key={p.id} className="cell"><DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /><button onClick={() => onToggleSave(p.id)} style={{ position: 'absolute', top: 6, right: 6, background: 'rgba(0,0,0,.6)', border: 'none', borderRadius: '50%', width: 28, height: 28, color: '#fff' }}>X</button><RealCountBadge postId={p.id} db={db} /></div>))}</div>)}
      {showShareProfile && <ShareSheet item={{ id: user.uid, media: profile?.photo || '', caption: 'Check my RAWLY profile @' + (profile?.username || '') }} type="photo" user={user} profile={profile} db={db} onClose={() => setShowShareProfile(false)} showToast={showToast} />}
    </div>
  );
}
function RecapViewer({ recapView, onClose, getRecapFor, posts, stories, user, profile, db, onExport, exportState }) {
  const [idx, setIdx] = useState(0);
  const recap = getRecapFor(recapView.uid, recapView.dateKey);
  const moments = recap.moments;
  useEffect(() => { setIdx(0); }, [recapView.dateKey, recapView.uid]);
  if (moments.length === 0) return (
    <div className="backdrop" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}><div className="handle" /><p className="center" style={{ padding: 20 }}>Ee roju moments levu.</p><button className="pill" style={{ width: '100%' }} onClick={onClose}>Close</button></div></div>
  );
  const m = moments[idx];
  return (
    <div className="story-viewer">
      <div className="progress">{moments.map((_, i) => (<i key={i}><b style={{ width: i <= idx ? '100%' : '0%' }} /></i>))}</div>
      <div className="row-between" style={{ padding: '6px 10px' }}>
        <div className="row"><div className="av sm" style={{ background: 'hsl(20 55% 42%)' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : 'R'}</div><b style={{ color: '#fff' }}>My Recap • {recapView.dateKey}</b></div>
        <button className="iconbtn" onClick={onClose}>X</button>
      </div>
      <div style={{ flex: 1, background: hue(m.hue || 20), display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }} onClick={() => { if (idx + 1 >= moments.length) onClose(); else setIdx(idx + 1); }}>
        {isImgUrl(m.media) ? <img src={m.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : isVidUrl(m.media) ? <video src={m.media} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ fontSize: 40 }}>📸</span>}
             {m.frontMedia && <div className="bereal-pip">{isVidUrl(m.frontMedia) ? <video src={m.frontMedia} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={m.frontMedia} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>}
        {m.caption && <p style={{ position: 'absolute', left: 14, bottom: 14, color: '#fff', fontWeight: 700, fontSize: 18, textShadow: '0 1px 6px #000' }}>{m.caption}</p>}
        <span style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(0,0,0,.5)', padding: '4px 10px', borderRadius: 99, fontSize: 12, color: '#fff' }}>{m.type} • {idx + 1}/{moments.length}</span>
      </div>
      <div style={{ padding: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
        <button className="pill" style={{ flex: 1 }} onClick={() => setIdx(Math.max(0, idx - 1))} disabled={idx === 0}>‹ Prev</button>
        <button className="pill" style={{ flex: 1, background: '#fff', color: '#111' }} onClick={() => onExport(moments)} disabled={exportState.exporting}>{exportState.exporting ? `Exporting... ${Math.round(exportState.progress)}%` : 'Export as Video'}</button>
        <button className="pill" style={{ flex: 1 }} onClick={() => setIdx(Math.min(moments.length - 1, idx + 1))} disabled={idx === moments.length - 1}>Next ›</button>
      </div>
      {exportState.url && (
        <div className="card" style={{ margin: 12, marginTop: 0 }}>
          <b>Video Ready!</b>
          <video src={exportState.url} controls style={{ width: '100%', borderRadius: 12, marginTop: 8 }} />
          <a href={exportState.url} download="rawly-recap.webm" className="pill" style={{ display: 'block', textAlign: 'center', background: '#fff', color: '#111', marginTop: 8, padding: 12, textDecoration: 'none' }}>Download Video</a>
          <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={async () => {
            if (navigator.share && exportState.blob) { try { const f = new File([exportState.blob], 'rawly-recap.webm', { type: 'video/webm' }); await navigator.share({ files: [f], title: 'RAWLY Recap' }); } catch (e) {} }
            else { window.alert('Share not supported - Download chesko'); }
          }}>Share Video</button>
        </div>
      )}
    </div>
  );
}
async function exportRecapVideo(moments, opts, onProgress) {
  const { durationPer = 3, title = 'My RAWLY Day' } = opts || {};
  const W = 720, H = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const stream = canvas.captureStream(30);
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4000000 });
  const chunks = [];
  recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise(res => { recorder.onstop = res; });
  recorder.start();
  const loadImage = (src) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const total = moments.length;
  for (let i = 0; i < total; i++) {
    const m = moments[i];
    let img = null;
    try { if (isImgUrl(m.media)) img = await loadImage(m.media); } catch (e) {}
    const start = performance.now();
    const dur = durationPer * 1000;
    while (performance.now() - start < dur) {
      const t = (performance.now() - start) / dur;
      ctx.fillStyle = '#111'; ctx.fillRect(0, 0, W, H);
      if (img) {
        const scale = Math.max(W / img.width, H / img.height);
        const w = img.width * scale, h = img.height * scale;
        ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
      } else {
        ctx.fillStyle = `hsl(${(m.hue || 20)} 55% 42%)`; ctx.fillRect(0, 0, W, H);
        ctx.font = 'bold 120px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
        ctx.fillText('📸', W / 2, H / 2);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, H - 140, W, 140);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 42px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(title, 30, H - 80);
      ctx.font = '28px sans-serif'; ctx.fillStyle = '#ccc';
      ctx.fillText(`${i + 1}/${total} • ${m.type} • ${m.caption || ''}`.slice(0, 30), 30, H - 40);
      const prog = (i + t) / total * 100;
      if (onProgress) onProgress(prog);
      await sleep(33);
    }
  }
  recorder.stop();
  await done;
  return new Blob(chunks, { type: mime });
}

function MusicPicker({ selected, onSelect, onClose }) {
  const [cat, setCat] = useState('All');
  const [playing, setPlaying] = useState(null);
  const audioRef = useRef(null);
  const filtered = MUSIC_TRACKS.filter(t => cat === 'All' || t.cat === cat);
  const playPreview = (t) => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    if (playing === t.id || !t.url) { setPlaying(null); return; }
    const a = new Audio(t.url);
    a.volume = 0.5;
    a.play().catch(() => {});
    audioRef.current = a;
    setPlaying(t.id);
  };
  useEffect(() => { return () => { if (audioRef.current) audioRef.current.pause(); }; }, []);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><b style={{ fontSize: 20 }}>Add Music</b><button className="iconbtn" onClick={onClose}>X</button></div>
        <div className="chiprow">{MUSIC_CATEGORIES.map(c => (<button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c}</button>))}</div>
        <div style={{ marginTop: 12 }}>
          {filtered.map(t => (
            <div key={t.id} className="card row-between" style={{ marginBottom: 8 }}>
              <div className="row">
                <button className="iconbtn" onClick={() => playPreview(t)} style={{ width: 44, height: 44 }}>{playing === t.id ? '⏸️' : '▶️'}</button>
                <div><b>{t.name}</b><div className="small">{t.artist} • {t.cat}</div></div>
              </div>
              <button className="pill" style={{ background: selected?.id === t.id ? '#fff' : '#1A1A1A', color: selected?.id === t.id ? '#111' : '#fff' }} onClick={() => { onSelect(t); onClose(); }}>{selected?.id === t.id ? 'Selected ✓' : 'Use'}</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
function LiveCamera({ mode, onCapture, onClose, onBack }) {
  const frontRef = useRef(null);
  const backRef = useRef(null);
  const [streams, setStreams] = useState({ front: null, back: null });
  const [zoom, setZoom] = useState(1);
  const [flash, setFlash] = useState(false);
  const [flashSupported, setFlashSupported] = useState(false);
  const [error, setError] = useState('');
  const [recording, setRecording] = useState(false);
  const [recTime, setRecTime] = useState(0);
  const [recBlob, setRecBlob] = useState(null);
  const [recUrl, setRecUrl] = useState('');
  const [captured, setCaptured] = useState(null);
  const [frontCaptured, setFrontCaptured] = useState(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const isVideo = mode === 'reel' || mode === 'clip';
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { front, back } = await getDualCameraStreams();
        if (cancelled) { front?.getTracks().forEach(t => t.stop()); back?.getTracks().forEach(t => t.stop()); return; }
        setStreams({ front, back });
        attachStream(frontRef.current, front);
        attachStream(backRef.current, back);
        const caps = front?.getVideoTracks()[0]?.getCapabilities?.();
        if (caps?.torch) setFlashSupported(true);
      } catch (e) { setError(e.message || 'Camera permission ivvu'); }
    })();
    return () => { cancelled = true; streams.front?.getTracks().forEach(t => t.stop()); streams.back?.getTracks().forEach(t => t.stop()); };
  }, []);
  useEffect(() => {
    if (!streams.front) return;
    applyZoomToStream(streams.front, zoom);
    applyZoomToStream(streams.back, zoom);
  }, [zoom, streams.front]);
  useEffect(() => {
    if (!streams.front) return;
    applyFlashToStream(streams.front, flash);
  }, [flash, streams.front]);
  const capturePhoto = () => {
    const take = (video, w, h) => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.save();
      ctx.translate(w, 0); ctx.scale(-1, 1);
      const vw = video.videoWidth, vh = video.videoHeight;
      const scale = Math.max(w / vw, h / vh);
      ctx.drawImage(video, (w - vw * scale) / 2, (h - vh * scale) / 2, vw * scale, vh * scale);
      ctx.restore();
      return c;
    };
    const backCanvas = take(backRef.current, 1080, 1440);
    addWatermark(backCanvas);
    const frontCanvas = take(frontRef.current, 320, 420);
    setCaptured(backCanvas.toDataURL('image/jpeg', 0.85));
    setFrontCaptured(frontCanvas.toDataURL('image/jpeg', 0.85));
  };
  const startRecording = () => {
    if (!streams.front) return;
    const canvas = document.createElement('canvas');
    canvas.width = 720; canvas.height = 960;
    const ctx = canvas.getContext('2d');
    const stream = canvas.captureStream(30);
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
    const rec = new MediaRecorder(stream, { mimeType: mime });
    chunksRef.current = [];
    rec.ondataavailable = e => { if (e.data.size) chunksRef.current.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mime });
      setRecBlob(blob);
      setRecUrl(URL.createObjectURL(blob));
    };
    recorderRef.current = rec;
    rec.start();
    setRecording(true);
    setRecTime(0);
    timerRef.current = setInterval(() => {
      setRecTime(t => {
        if (t + 1 >= 15) { stopRecording(); return 15; }
        return t + 1;
      });
    }, 1000);
    const draw = () => {
      if (!recorderRef.current || recorderRef.current.state === 'inactive') return;
      const back = backRef.current, front = frontRef.current;
      if (back) {
        const vw = back.videoWidth, vh = back.videoHeight;
        const scale = Math.max(720 / vw, 960 / vh);
        ctx.save(); ctx.translate(720, 0); ctx.scale(-1, 1);
        ctx.drawImage(back, (720 - vw * scale) / 2, (960 - vh * scale) / 2, vw * scale, vh * scale);
        ctx.restore();
      }
      if (front) {
        const vw = front.videoWidth, vh = front.videoHeight;
        const scale = Math.max(220 / vw, 280 / vh);
        ctx.save(); ctx.translate(720, 0); ctx.scale(-1, 1);
        ctx.drawImage(front, (720 - 20 - 220 - (220 - vw * scale) / 2), 20 + (280 - vh * scale) / 2, vw * scale, vh * scale);
        ctx.restore();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeRect(720 - 20 - 220, 20, 220, 280);
      }
      requestAnimationFrame(draw);
    };
    draw();
  };
  const stopRecording = () => {
    clearInterval(timerRef.current);
    setRecording(false);
    if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop();
  };
  const retake = () => { setCaptured(null); setFrontCaptured(null); setRecBlob(null); setRecUrl(''); setRecTime(0); };
  const confirm = async () => {
    streams.front?.getTracks().forEach(t => t.stop());
    streams.back?.getTracks().forEach(t => t.stop());
    if (isVideo && recBlob) {
      const reader = new FileReader();
      reader.onload = () => onCapture({ media: reader.result, frontMedia: '', isVideo: true });
      reader.readAsDataURL(recBlob);
    } else {
      onCapture({ media: captured, frontMedia: frontCaptured, isVideo: false });
    }
  };
  const close = () => { clearInterval(timerRef.current); streams.front?.getTracks().forEach(t => t.stop()); streams.back?.getTracks().forEach(t => t.stop()); onClose(); };
  if (error) return (<div className="camera-error"><div style={{ fontSize: 48 }}>📷</div><h2 style={{ marginTop: 12 }}>Camera Error</h2><p className="small" style={{ marginTop: 8 }}>{error}</p><button className="pill large" style={{ width: '100%', background: '#fff', color: '#111', padding: 14, marginTop: 16 }} onClick={() => window.location.reload()}>Try Again</button><button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={close}>Back</button></div>);
  if (captured || recUrl) return (
    <div className="preview-screen">
      <div className="row-between" style={{ padding: '10px 0' }}><button className="iconbtn" onClick={retake}>‹</button><b>Preview</b><span style={{ width: 38 }} /></div>
      <div style={{ position: 'relative', flex: 1, background: '#000', borderRadius: 16, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {isVideo ? <video src={recUrl} controls autoPlay loop playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={captured} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
        {!isVideo && frontCaptured && <img src={frontCaptured} alt="" style={{ position: 'absolute', top: 12, right: 12, width: 90, height: 118, objectFit: 'cover', borderRadius: 12, border: '2px solid #fff' }} />}
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button className="pill" style={{ flex: 1, padding: 15 }} onClick={retake}>Retake</button>
        <button className="pill" style={{ flex: 1, background: '#fff', color: '#111', padding: 15 }} onClick={confirm}>Use This ✓</button>
      </div>
    </div>
  );
  return (
    <div className="camera-screen">
      <div className="row-between" style={{ padding: '10px 12px' }}>
        <button className="iconbtn" onClick={close}>X</button>
        <b style={{ color: '#fff' }}>{isVideo ? 'Clip — Live Only • 15s' : mode === 'story' ? 'Story — Live Only' : 'Photo — Live Only'}</b>
        <button className="iconbtn" onClick={() => setFlash(!flash)} style={{ opacity: flashSupported ? 1 : 0.4 }}>{flash ? '⚡' : '⚡︎'}</button>
      </div>
      <div style={{ position: 'relative', flex: 1, background: '#000', overflow: 'hidden' }}>
        <video ref={backRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
        <div style={{ position: 'absolute', top: 12, right: 12, width: 110, height: 145, borderRadius: 12, overflow: 'hidden', border: '2px solid #fff', background: '#111' }}>
          <video ref={frontRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
        </div>
        {recording && <div style={{ position: 'absolute', top: 12, left: 12, background: '#ff3b30', padding: '6px 12px', borderRadius: 99, fontSize: 13, fontWeight: 800, color: '#fff' }}>● REC {recTime}s / 15s</div>}
        <div style={{ position: 'absolute', bottom: 12, left: 12, right: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="small" style={{ color: '#fff' }}>1x</span>
          <input type="range" min="1" max="3" step="0.1" value={zoom} onChange={e => setZoom(Number(e.target.value))} style={{ flex: 1 }} />
          <span className="small" style={{ color: '#fff' }}>3x</span>
        </div>
      </div>
      <div style={{ padding: '16px 20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 24 }}>
        {isVideo ? (
          !recording ? <button onClick={startRecording} style={{ width: 78, height: 78, borderRadius: '50%', background: '#ff3b30', border: '4px solid #fff', fontSize: 26 }}>●</button> : <button onClick={stopRecording} style={{ width: 78, height: 78, borderRadius: '50%', background: '#fff', border: '4px solid #ff3b30', fontSize: 26 }}>■</button>
        ) : (
          <button onClick={capturePhoto} style={{ width: 78, height: 78, borderRadius: '50%', background: '#fff', border: '4px solid #888', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ width: 60, height: 60, borderRadius: '50%', background: '#fff', border: '2px solid #111' }} /></button>
        )}
      </div>
      <p className="small center" style={{ paddingBottom: 12 }}>Gallery OFF • Live Camera Only • Front + Back Dual</p>
    </div>
  );
}
function CaptureTab({ setTab, showToast, db, user, profile, startMode, onModeUsed, allUsers }) {
  const [mode, setMode] = useState(startMode || 'photo');
  const [showCamera, setShowCamera] = useState(false);
  const [capturedData, setCapturedData] = useState(null);
  const [caption, setCaption] = useState('');
  const [selectedMusic, setSelectedMusic] = useState(MUSIC_TRACKS[MUSIC_TRACKS.length - 1]);
  const [showMusic, setShowMusic] = useState(false);
  const [posting, setPosting] = useState(false);
  const [visibility, setVisibility] = useState('everyone');
  const [tagged, setTagged] = useState([]);
  const [showTag, setShowTag] = useState(false);
  useEffect(() => { if (startMode) { setMode(startMode); if (onModeUsed) onModeUsed(); } }, [startMode]);
  const isVideo = mode === 'reel' || mode === 'clip';
  const handleCapture = (data) => { setCapturedData(data); setShowCamera(false); };
  const doPost = async () => {
    if (!capturedData?.media) { showToast('First Capture chey', 'Camera tho Live photo/video teesko'); return; }
    setPosting(true);
    try {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      const isLate = mode === 'photo' ? hh > '12:00' : mode === 'reel' ? hh > '17:00' : hh > '22:00';
      const payload = {
        userId: user.uid, username: profile?.username || 'you', caption: caption.trim(), media: capturedData.media,
        frontMedia: capturedData.frontMedia || '', type: mode === 'story' ? 'STORY' : mode === 'reel' || mode === 'clip' ? 'REEL' : 'REAL',
        hue: 20, createdAt: now.toISOString(), isLate, visibility, tagged: tagged.map(t => t.id),
        musicName: selectedMusic?.name || '', musicUrl: selectedMusic?.url || '', musicId: selectedMusic?.id || 'none'
      };
      if (mode === 'story') {
        await push(ref(db, 'stories'), { ...payload, userId: user.uid, username: profile?.username || 'you' });
        showToast('Story Posted!', '24h untundi');
      } else {
        await push(ref(db, 'posts'), payload);
        showToast(isVideo ? 'Clip Posted!' : 'Photo Posted!', 'Home lo kanipisthundi');
      }
      setCapturedData(null); setCaption(''); setTagged([]); setTab('home');
    } catch (e) { window.alert('Post Fail: ' + e.message); }
    finally { setPosting(false); }
  };
  if (showCamera) return <LiveCamera mode={mode} onCapture={handleCapture} onClose={() => setShowCamera(false)} onBack={() => setShowCamera(false)} />;
  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}><b style={{ fontSize: 24 }}>Capture</b><span className="small">Live Only • No Gallery</span></div>
      <div className="chiprow">
        <button className={`chip ${mode === 'photo' ? 'on' : ''}`} onClick={() => setMode('photo')}>📸 Photo</button>
        <button className={`chip ${mode === 'reel' ? 'on' : ''}`} onClick={() => setMode('reel')}>🎬 Clip</button>
        <button className={`chip ${mode === 'story' ? 'on' : ''}`} onClick={() => setMode('story')}>✨ Story</button>
      </div>
      {!capturedData ? (
        <div className="center" style={{ paddingTop: 30 }}>
          <div style={{ width: 220, height: 280, background: '#1A1A1A', borderRadius: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '2px dashed #333' }}>
            <div style={{ fontSize: 56 }}>{isVideo ? '🎬' : mode === 'story' ? '✨' : '📸'}</div>
            <p style={{ marginTop: 12, fontWeight: 700 }}>{isVideo ? '15s Live Clip' : mode === 'story' ? 'Live Story' : 'Live Dual Photo'}</p>
            <p className="small" style={{ marginTop: 6, padding: '0 20px', textAlign: 'center' }}>Front + Back Camera — Same time. Gallery nunchi upload ledhu.</p>
          </div>
          <button className="pill large" style={{ width: '100%', background: '#fff', color: '#111', padding: 16, marginTop: 20 }} onClick={() => setShowCamera(true)}>Open Live Camera</button>
          <p className="small" style={{ marginTop: 10 }}>Camera permission ivvu — Front + Back rendu open avthayi</p>
        </div>
      ) : (
        <div>
          <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', background: '#000' }}>
            {isVidUrl(capturedData.media) ? <video src={capturedData.media} controls autoPlay loop playsInline style={{ width: '100%', maxHeight: 480, objectFit: 'cover' }} /> : <img src={capturedData.media} alt="" style={{ width: '100%', maxHeight: 480, objectFit: 'cover' }} />}
            {capturedData.frontMedia && <img src={capturedData.frontMedia} alt="" style={{ position: 'absolute', top: 12, right: 12, width: 90, height: 118, objectFit: 'cover', borderRadius: 12, border: '2px solid #fff' }} />}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button className="pill" style={{ flex: 1 }} onClick={() => setShowCamera(true)}>Retake</button>
            <button className="pill" style={{ flex: 1 }} onClick={() => setCapturedData(null)}>Discard</button>
          </div>
          <p className="small" style={{ marginTop: 14 }}>Caption</p>
          <input placeholder="Write caption..." value={caption} onChange={e => setCaption(e.target.value)} style={{ marginTop: 6 }} />
          <p className="small" style={{ marginTop: 12 }}>Music {isVideo || mode === 'story' ? '(Optional)' : ''}</p>
          <div className="card row-between" style={{ marginTop: 6 }} onClick={() => setShowMusic(true)}>
            <div className="row"><span style={{ fontSize: 22 }}>🎵</span><div><b>{selectedMusic?.name || 'No Music'}</b><div className="small">{selectedMusic?.artist || ''}</div></div></div><span>›</span>
          </div>
          <p className="small" style={{ marginTop: 12 }}>Who can see?</p>
          <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
            <button className={`chip ${visibility === 'everyone' ? 'on' : ''}`} onClick={() => setVisibility('everyone')}>Everyone</button>
            <button className={`chip ${visibility === 'friends' ? 'on' : ''}`} onClick={() => setVisibility('friends')}>Friends Only</button>
          </div>
          <p className="small" style={{ marginTop: 12 }}>Tag People {tagged.length ? `(${tagged.length})` : ''}</p>
          <button className="pill" style={{ width: '100%', marginTop: 6 }} onClick={() => setShowTag(!showTag)}>{tagged.length ? tagged.map(t => '@' + t.username).join(', ') : 'Tag People'}</button>
          {showTag && (
            <div className="card" style={{ marginTop: 8, maxHeight: 200, overflowY: 'auto' }}>
              {allUsers?.filter(u => u.id !== user.uid).map(u => {
                const sel = tagged.find(t => t.id === u.id);
                return (
                  <div key={u.id} className="row-between" style={{ padding: '8px 0' }}>
                    <div className="row"><div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}</div><b>@{u.username}</b></div>
                    <button className="pill" style={{ background: sel ? '#fff' : '#1A1A1A', color: sel ? '#111' : '#fff' }} onClick={() => setTagged(prev => sel ? prev.filter(t => t.id !== u.id) : [...prev, u])}>{sel ? 'Tagged ✓' : 'Tag'}</button>
                  </div>
                );
              })}
            </div>
          )}
          <button className="pill large" style={{ width: '100%', background: '#fff', color: '#111', padding: 16, marginTop: 16 }} onClick={doPost} disabled={posting}>{posting ? 'Posting...' : mode === 'story' ? 'Share Story →' : isVideo ? 'Post Clip →' : 'Post Photo →'}</button>
        </div>
      )}
      {showMusic && <MusicPicker selected={selectedMusic} onSelect={setSelectedMusic} onClose={() => setShowMusic(false)} />}
    </div>
  );
}
