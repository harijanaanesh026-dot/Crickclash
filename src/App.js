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

const addWatermark = (canvas) => {
  const ctx = canvas.getContext('2d');
  const now = new Date();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, canvas.height - 52, canvas.width, 52);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 22px sans-serif';
  ctx.fillText('RAWLY', 18, canvas.height - 20);
  ctx.font = '16px sans-serif'; ctx.fillStyle = '#ffc247';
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

// ===== DualMedia — Back Full + Front TOP-LEFT =====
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
      {p.location && <span className="loc-badge">📍 {p.location}</span>}
    </div>
  );
}

// ===== NEW WISH — RealReactionsLeft — LEFT BOTTOM stack =====
function RealReactionsLeft({ postId, db, user, isStory, storyId }) {
  const [realmojis, setRealmojis] = useState({});
  const [showAll, setShowAll] = useState(false);
  const basePath = isStory ? `stories/${storyId}` : `posts/${postId}`;
  useEffect(() => {
    return onValue(ref(db, `${basePath}/realmojis`), s => setRealmojis(s.val() || {}));
  }, [postId, db, basePath]);
  const list = Object.entries(realmojis);
  if (list.length === 0) return null;
  const first2 = list.slice(0, 2);
  const rest = list.length - 2;
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center' }} onClick={() => setShowAll(true)}>
        {first2.map(([uid, r], i) => (
          <img key={uid} src={r.image} alt="" style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', border: '2px solid #000', marginLeft: i === 0 ? 0 : -12, zIndex: 2 - i }} />
        ))}
        {rest > 0 && <div style={{ width: 38, height: 38, borderRadius: '50%', background: '#000', border: '2px solid #000', marginLeft: -12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 900, color: '#fff', zIndex: 1 }}>+{rest >= 1000 ? (rest / 1000).toFixed(1) + 'k' : rest}</div>}
      </div>
      {showAll && (
        <div className="backdrop" onClick={() => setShowAll(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()} style={{ maxHeight: '70vh' }}>
            <div className="handle" />
            <div className="row-between">
              <b style={{ fontSize: 18 }}>Real Reactions — {list.length}</b>
              <button className="iconbtn" onClick={() => setShowAll(false)}>X</button>
            </div>
            <div style={{ marginTop: 12 }}>
              {list.map(([uid, r]) => (
                <div key={uid} className="card row-between" style={{ marginTop: 8, background: '#1a1a1a' }}>
                  <div className="row">
                    <div style={{ position: 'relative' }}>
                      <img src={r.image} alt="" style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover' }} />
                      <span style={{ position: 'absolute', bottom: -2, right: -2, fontSize: 16, background: '#111', borderRadius: '50%', width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{r.emoji}</span>
                    </div>
                    <div><b>{uid === user.uid ? 'You' : 'Friend'}</b><div className="small">{r.emoji} • {timeAgo(r.createdAt)} ago</div></div>
                  </div>
                  {uid === user.uid && <button className="pill" style={{ background: 'rgba(255,90,90,.12)', color: '#ff5a5a' }} onClick={async () => { if (window.confirm('RealMoji delete cheyala?')) await remove(ref(db, `${basePath}/realmojis/${uid}`)); }}>Del</button>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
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
        <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => setMode('main')}>Back</button>
      </div>
    );
  }

  return (
    <div className="login">
      <RawlyLogo size={90} />
      <p className="tagline" style={{ marginTop: 20 }}>Welcome back</p>
      <p className="small">Log in to continue</p>
      {error && <div className="card" style={{ background: 'rgba(255,90,90,0.12)', color: '#ff5a5a', marginTop: 12 }}>{error}</div>}
      <button className="pill large" style={{ width: '100%', background: '#fff', color: '#111', padding: 15, marginTop: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }} onClick={loginWithGoogle} disabled={loading}>
        <span style={{ color: '#4285F4', fontWeight: 800, fontSize: 18 }}>G</span>{loading ? 'Opening Google...' : 'Continue with Google'}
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
          showToast('⚡ Time to be RAWLY!', k === 'photo' ? 'Photo capture time — 2 mins lo capture chey' : k === 'reel' ? 'Clip time — 15s video' : 'Story time — 24h kosam');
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

  const doRepost = async (p) => {
    try {
      await push(ref(db, 'posts'), { ...p, id: undefined, userId: safeUid(user), username: safeName(profile), repostedFrom: p.userId, repostedAt: new Date().toISOString(), createdAt: new Date().toISOString(), views: 0 });
      showToast('Reposted!', 'Nee profile lo kanipisthundi');
    } catch (e) { window.alert(e.message); }
  };

  const doView = async (id) => {
    try {
      const s = await get(ref(db, `posts/${id}/views`));
      await set(ref(db, `posts/${id}/views`), (s.val() || 0) + 1);
    } catch {}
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
        <div style={{ marginTop: 30, background: '#111', borderRadius: 20, padding: 20 }}>
          <h2 style={{ fontSize: 28 }}>No Filters.<br />No Fake.<br />Only Rawly.</h2>
        </div>
        <button className="pill large" style={{ width: '100%', background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff', padding: 16, fontSize: 15, marginTop: 20 }} onClick={() => { localStorage.setItem('rawly_onboard', 'done'); setOnboard(false); }}>Get Started - It&apos;s Free</button>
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
      {toast && (<div className="toast" onClick={onToastClick}><div className="av sm" style={{ background: 'hsl(40 55% 42%)' }}>R</div><div style={{ flex: 1 }}><b>{toast.title}</b><div className="small">{toast.sub}</div></div><span>›</span></div>)}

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
                <div className="ring" style={{ background: stories.some(s => s.userId === user.uid) ? undefined : '#222' }}>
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
                <div style={{ background: '#111', borderRadius: 20, padding: 22 }}>
                  <div style={{ fontSize: 52 }}>📸</div>
                  <h2 style={{ marginTop: 10 }}>Be The First Rawly!</h2>
                  <p className="small">Nee rawly moment tho start chey - Fake post chupincham.</p>
                  <button className="pill large" style={{ width: '100%', background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff', padding: 14, marginTop: 14 }} onClick={() => { setPendingCaptureMode('photo'); setTab('capture'); }}>Post Your First RAWLY</button>
                </div>
              </div>
            ) : (allPosts.map(p => (
              <PostCard key={p.id} p={p} user={user} profile={profile} U={U} db={db} showToast={showToast} posts={posts} onOpenMenu={() => setPostMenu(p)} savedIds={savedIds} onToggleSave={toggleSave} onRepost={doRepost} onView={doView} />
            )))}
          </>
        )}

        {tab === 'discover' && <DiscoverTab posts={posts} U={U} user={user} profile={profile} db={db} showToast={showToast} setTab={setTab} />}
        {tab === 'clips' && <ClipsTab user={user} profile={profile} posts={posts} U={U} db={db} showToast={showToast} setTab={setTab} />}
        {tab === 'chat' && <ChatTab user={user} profile={profile} allUsers={allUsers} friends={friends} db={db} />}
        {tab === 'capture' && <CaptureTab setTab={setTab} showToast={showToast} db={db} user={user} profile={profile} startMode={pendingCaptureMode} onModeUsed={() => setPendingCaptureMode(null)} allUsers={allUsers} />}
        {tab === 'friends' && <FriendsTab user={user} profile={profile} allUsers={allUsers} showToast={showToast} db={db} setTab={setTab} />}
        {tab === 'profile' && <ProfileTab user={user} profile={profile} friends={friends} posts={posts} stories={stories} showToast={showToast} db={db} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={handleExport} exportState={exportState} onOpenSettings={() => setSheet('settings')} />}
      </main>

      <nav className="bnav">
        <div className={`bnav-pill tab-${tab}`} />
        <button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}>🏠<span>Home</span></button>
        <button className={tab === 'clips' ? 'on' : ''} onClick={() => setTab('clips')}>🎬<span>Clips</span></button>
        <button className={tab === 'capture' ? 'on' : ''} onClick={() => setTab('capture')}>📷<span>Capture</span></button>
        <button className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}>💬<span>Chat</span></button>
        <button className={tab === 'profile' ? 'on' : ''} onClick={() => setTab('profile')}>👤<span>Profile</span></button>
      </nav>

      {storyView && <StoryViewer stories={stories.filter(s => s.userId === storyView)} idx={storyIdx} setIdx={setStoryIdx} onClose={() => setStoryView(null)} U={U} hue={hue} timeAgo={timeAgo} user={user} profile={profile} db={db} />}
      {sheet && <SettingsSheet settings={settings} setSettings={setSettings} onClose={() => setSheet(null)} onLogout={onLogout} user={user} db={db} profile={profile} initial={sheet} />}
      {recapView && <RecapViewer recapView={recapView} onClose={() => setRecapView(null)} getRecapFor={getRecapFor} posts={posts} stories={stories} user={user} profile={profile} db={db} onExport={handleExport} exportState={exportState} />}
      {showNotif && <NotificationsSheet onClose={() => setShowNotif(false)} user={user} db={db} U={U} setTab={setTab} />}
      {postMenu && <PostMenuSheet post={postMenu} meUid={user.uid} savedIds={savedIds} onToggleSave={toggleSave} onRepost={doRepost} onClose={() => setPostMenu(null)} showToast={showToast} onHide={(id) => { setHiddenPosts(prev => [...prev, id]); setPostMenu(null); }} onDelete={async (id) => { await remove(ref(db, `posts/${id}`)); setPostMenu(null); }} />}
    </div>
  );
}

function PostMenuSheet({ post, meUid, savedIds, onToggleSave, onRepost, onClose, showToast, onHide, onDelete }) {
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
            <div className="set-row" onClick={() => { onRepost(post); onClose(); }}><span>🔁</span><b style={{ flex: 1 }}>Repost</b></div>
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
            <div className="row"><div className="av sm" style={{ background: 'hsl(40 55% 42%)' }}>R</div><div><b>{n.text}</b><div className="small">{timeAgo(n.time)} ago</div></div></div><span>›</span>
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
            <button className="pill" style={{ flex: 1, background: following ? '#1a1a1a' : '#fff', color: following ? '#fff' : '#111', padding: 13 }} onClick={() => setFollowing(!following)}>{following ? 'Following' : 'Follow'}</button>
            <button className="pill" style={{ flex: 1, padding: 13 }} onClick={() => { onClose(); showToast('Share - Chat lo - Pampinchachu', ''); }}>Share Profile</button>
          </div>}
        </div>
        <h3 style={{ margin: '14px 0 10px' }}>Photos — Dual Preview</h3>
        {photos.length === 0 ? <p className="small">No photos yet.</p> : <div className="grid3">{photos.map(p => (<div key={p.id} className="cell"><DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /></div>))}</div>}
        <h3 style={{ margin: '14px 0 10px' }}>Clips</h3>
        {clips.length === 0 ? <p className="small">No clips yet.</p> : <div className="grid3">{clips.map(p => (<div key={p.id} className="cell tall"><DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /><span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>▶</span></div>))}</div>}
        <button className="pill" style={{ width: '100%', marginTop: 16 }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

// ===== StoryViewer — WISHES =====
function StoryViewer({ stories, idx, setIdx, onClose, U, hue, timeAgo, user, profile, db }) {
  const s = stories[idx];
  const [showShareStory, setShowShareStory] = useState(false);
  const [text, setText] = useState('Good Vibes');
  const [showEditor, setShowEditor] = useState(false);
  const [locSticker, setLocSticker] = useState('');
  const [views, setViews] = useState(0);

  useEffect(() => {
    if (!s) { onClose(); return; }
    const t = setTimeout(() => { if (idx + 1 >= stories.length) onClose(); else setIdx(idx + 1); }, 4500);
    return () => clearTimeout(t);
  }, [idx, s, stories, onClose, setIdx]);

  useEffect(() => { if (!s) return; setViews(Math.floor(Math.random() * 20) + 1); }, [idx, s]);
  if (!s) return null;
  const u = U(s.userId);

  return (
    <div className="story-viewer">
      <div className="progress">{stories.map((_, i) => (<i key={i}><b style={{ width: i < idx ? '100%' : i === idx ? '30%' : '0%' }} /></i>))}</div>
      <div className="row-between" style={{ padding: '6px 10px' }}>
        <div className="row">
          <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}</div>
          <b>{u.name}</b><span className="small">{timeAgo(s.createdAt)} ago • 👁 {views} views</span>
          {s.isLate && <span className="late-badge" style={{ position: 'static' }}>Late</span>}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="iconbtn" onClick={() => setShowEditor(!showEditor)}>Aa</button>
          <button className="iconbtn" onClick={onClose}>X</button>
        </div>
      </div>

      {s.caption && <p style={{ padding: '0 12px 8px', fontSize: 19, fontWeight: 700 }}>{s.caption}</p>}

      <div style={{ flex: 1, background: hue(s.hue || 20), display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }} onClick={() => { if (idx + 1 >= stories.length) onClose(); else setIdx(idx + 1); }}>
        {isImgUrl(s.media) ? <img src={s.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : isVidUrl(s.media) ? <video src={s.media} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : 'Photo'}
        {s.frontMedia && <div className="bereal-pip">{isVidUrl(s.frontMedia) ? <video src={s.frontMedia} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={s.frontMedia} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>}
        {locSticker && <div style={{ position: 'absolute', bottom: 90, left: 12, background: 'rgba(0,0,0,.6)', padding: '6px 12px', borderRadius: 99, fontSize: 13 }}>📍 {locSticker}</div>}

        {/* WISH — LEFT BOTTOM */}
        <div style={{ position: 'absolute', left: 12, bottom: 20, zIndex: 10 }} onClick={e => e.stopPropagation()}>
          <RealReactionsLeft postId={s.id} db={db} user={user} isStory={true} storyId={s.id} />
        </div>

        {/* WISH — RIGHT: 😊 → 💬 → ↗ */}
        <div style={{ position: 'absolute', right: 12, bottom: 20, display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'center', zIndex: 10 }} onClick={e => e.stopPropagation()}>
          <div style={{ background: '#fff', width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ReactionBar postId={s.id} user={user} db={db} side="right" isStory={true} storyId={s.id} />
          </div>
          <button onClick={() => setShowEditor(!showEditor)} style={{ background: '#fff', border: 'none', width: 44, height: 38, borderRadius: 12, fontSize: 15, fontWeight: 900, color: '#111' }}>💬</button>
          <button onClick={() => setShowShareStory(true)} style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: 30, filter: 'drop-shadow(0 2px 4px #000)' }}>↗</button>
        </div>

        {showEditor && (
          <div style={{ position: 'absolute', bottom: 20, left: 12, right: 70, background: '#111', padding: 12, borderRadius: 14, zIndex: 20 }} onClick={e => e.stopPropagation()}>
            <input value={text} onChange={e => setText(e.target.value)} placeholder="Text sticker..." />
            <input value={locSticker} onChange={e => setLocSticker(e.target.value)} placeholder="📍 Location sticker — ex: Hyderabad" style={{ marginTop: 6 }} />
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
              <div className="row-between"><b>RAWLY {k.toUpperCase()} Time</b><button className={`toggle ${c.on ? 'on' : ''}`} onClick={() => setSettings(prev => ({ ...prev, [k]: { ...prev[k], on: !prev[k].on } }))} /></div>
              <div className="small" style={{ margin: '8px 0' }}>Today alert: <b style={{ color: '#ffc247' }}>{c.alert || '...'}</b> • Deadline: <b>{c.to}</b></div>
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
            : view === 'about' ? (<p>RAWLY • Version 1.0.0 - Three moments a day. No filters.</p>)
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
          {!showDanger ? <button className="pill" style={{ width: '100%', marginTop: 12, background: 'rgba(255,90,90,0.12)', color: '#ff5a5a', padding: 14 }} onClick={() => setShowDanger(true)}>Deactivate or Delete Account ›</button>
            : (<>
              <button className="pill" style={{ width: '100%', marginTop: 12, background: '#ffc247', color: '#111', padding: 14 }} onClick={deactivateAccount}>Deactivate Account</button>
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

function DiscoverTab({ posts, U, user, profile, db, showToast, setTab }) {
  const [seg, setSeg] = useState('For You');
  const [q, setQ] = useState('');
  const list = [...posts]
    .filter(p => (p.caption || '').toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return (
    <>
      <div className="topbar"><b className="screen-title">Discover</b><button className="iconbtn">🔍</button></div>
      <div className="seg2">{['For You', 'Trending', 'Following'].map(s => (<button key={s} className={seg === s ? 'on' : ''} onClick={() => setSeg(s)}>{s}</button>))}</div>
      <input placeholder="Search..." value={q} onChange={e => setQ(e.target.value)} style={{ marginBottom: 12 }} />
      {list.length === 0 ? (
        <div className="center"><p>No posts yet.</p><p className="small">Rawly posts vasthe - Ikkada kanipisthayi.</p></div>
      ) : (
        <div className="grid3">{list.map(p => (<div key={p.id} className="cell"><DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /></div>))}</div>
      )}
      <div className="card" style={{ marginTop: 12, textAlign: 'center' }}>
        <b>Your RAWLY moments from this week ✨</b>
        <p className="small" style={{ marginTop: 6 }}>Rawly posts count: {posts.filter(p => p.userId === user.uid).length}</p>
        <button className="pill large" style={{ width: '100%', background: '#fff', color: '#111', marginTop: 12 }} onClick={() => setTab('profile')}>View Recap →</button>
      </div>
    </>
  );
}

function RecapViewer({ recapView, onClose, getRecapFor, posts, stories, user, profile, db, onExport, exportState }) {
  const recap = getRecapFor(recapView.userId || user.uid, recapView.dateKey);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" /><h3>Recap - {recapView.dateKey}</h3>
        <div className="card" style={{ textAlign: 'center' }}>
          <p className="small">Your RAWLY moments - Rawly data only ✨</p>
          <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
            {recap.moments.slice(0, 4).map(m => (
              <div key={m.id} style={{ flex: 1, aspectRatio: '1/1', borderRadius: 12, overflow: 'hidden', background: hue(m.hue) }}><DualMedia p={m} style={{ width: '100%', height: '100%', borderRadius: 0 }} /></div>
            ))}
          </div>
          <p style={{ marginTop: 10 }}>{recap.moments.length} Rawly Moments</p>
          <button className="pill large" style={{ width: '100%', background: '#fff', color: '#111', marginTop: 10 }} onClick={() => onExport(recap.moments, recapView.dateKey)}>View Recap →</button>
          {exportState?.url && <video controls src={exportState.url} style={{ width: '100%', borderRadius: 12, marginTop: 10 }} />}
        </div>
        <button className="pill" style={{ width: '100%', marginTop: 10 }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

// ===== ShareSheet — FULL WISH =====
function ShareSheet({ item, type, user, profile, db, onClose, showToast }) {
  const [friends, setFriends] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [sendingTo, setSendingTo] = useState(null);
  const [searchF, setSearchF] = useState('');

  useEffect(() => {
    const off1 = onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      const all = Object.entries(v).map(([id, r]) => ({ id, ...r }));
      const acc = all.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid));
      setFriends(acc.map(r => (r.fromId === user.uid ? r.toId : r.fromId)));
    });
    const off2 = onValue(ref(db, 'users'), s => {
      const v = s.val() || {};
      setAllUsers(Object.entries(v).map(([id, u]) => ({ id, ...u })));
    });
    return () => { off1(); off2(); };
  }, [user.uid, db]);

  const U2 = (id) => allUsers.find(u => u.id === id) || { name: 'Friend', username: 'user', hue: 100 };
  const link = window.location.origin + '/' + type + '/' + (item.id || '');
  const shareText = `${item.caption || 'Check this RAWLY moment'} — ${link}`;

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(link); showToast('Link Copied', ''); }
    catch (e) { showToast('Copy failed', ''); }
  };

  const openExternal = (url) => window.open(url, '_blank');

  const nativeShare = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: 'RAWLY', text: shareText, url: link }); }
      catch (e) {}
    } else { copyLink(); }
  };

  const shareToFriend = async (fid) => {
    if (sendingTo) return;
    setSendingTo(fid);
    const chatId = [user.uid, fid].sort().join('_');
    try {
      await push(ref(db, `chats/${chatId}/messages`), {
        from: safeUid(user), fromName: safeName(profile), type: 'shared',
        sharedType: type, sharedId: item.id, sharedMedia: item.media || '',
        sharedFrontMedia: item.frontMedia || '', sharedCaption: item.caption || '',
        sharedBy: safeName(profile), text: `Shared a ${type}`, createdAt: new Date().toISOString()
      });
      showToast('Shared!', 'Friend ki pampincha');
      onClose();
    } catch (e) { window.alert('Share Fail: ' + e.message); }
    finally { setSendingTo(null); }
  };

  const list = friends.map(id => U2(id)).filter(u =>
    (u.name || '').toLowerCase().includes(searchF.toLowerCase()) ||
    (u.username || '').toLowerCase().includes(searchF.toLowerCase())
  );

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <h3>Share — {type}</h3>

        {/* WISH — Outside Share Grid */}
        <div className="share-grid">
          <button className="share-item" onClick={copyLink}><span>🔗</span>Copy</button>
          <button className="share-item" onClick={() => openExternal('https://wa.me/?text=' + encodeURIComponent(shareText))}><span>💬</span>WhatsApp</button>
          <button className="share-item" onClick={() => { copyLink(); showToast('Link Copied', 'Instagram lo paste chey'); }}><span>📸</span>Instagram</button>
          <button className="share-item" onClick={() => openExternal('https://twitter.com/intent/tweet?text=' + encodeURIComponent(shareText))}><span>✖️</span>X</button>
          <button className="share-item" onClick={() => openExternal('https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent(item.caption || 'RAWLY'))}><span>✈️</span>Telegram</button>
          <button className="share-item" onClick={() => { const saved = JSON.parse(localStorage.getItem('rawly_saved') || '[]'); if (!saved.includes(item.id)) { localStorage.setItem('rawly_saved', JSON.stringify([...saved, item.id])); } showToast('Saved!', 'Saved lo kanipisthundi'); }}><span>🔖</span>Save</button>
          <button className="share-item" onClick={nativeShare}><span>↗</span>Share</button>
          <button className="share-item" onClick={onClose}><span>✕</span>Close</button>
        </div>

        <input placeholder="Search friend..." value={searchF} onChange={e => setSearchF(e.target.value)} style={{ marginTop: 14 }} />
        {friends.length === 0 ? <div className="center"><p>No friends yet.</p></div> : list.map(u => (
          <div key={u.id} className="card row-between" style={{ marginTop: 10 }}>
            <div className="row"><div className="av" style={{ background: `hsl(${u.hue || 100} 55% 42%)` }}>{(u.name || 'U')[0]}</div><div><b>{u.name}</b></div></div>
            <button className="pill" style={{ background: '#ffc247', color: '#111' }} onClick={() => shareToFriend(u.id)} disabled={sendingTo === u.id}>{sendingTo === u.id ? 'Sending...' : 'Send'}</button>
          </div>
        ))}
        <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

function ChatTab({ user, profile, allUsers, friends, db }) {
  const [view, setView] = useState('inbox');
  const [chatId, setChatId] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [search, setSearch] = useState('');
  const [reactId, setReactId] = useState(null);
  const [chats, setChats] = useState([]);
  const [chatFilter, setChatFilter] = useState('Primary');
  const [typingUsers, setTypingUsers] = useState({});
  const [pinned, setPinned] = useState([]);
  const [editId, setEditId] = useState(null);
  const [editText, setEditText] = useState('');
  const [forwardId, setForwardId] = useState(null);
  const [showMedia, setShowMedia] = useState(false);
  const [disappearing, setDisappearing] = useState(false);
  const bottomRef = useRef(null);
  const safeUsers = allUsers || [];
  const U2 = (id) => safeUsers.find(u => u.id === id) || safeUsers.find(u => u.uid === id) || { name: 'User', username: 'user', hue: 100, online: false, photo: '' };
  const chatUsers = (friends || []).map(fid => ({ cid: [user.uid, typeof fid === 'string' ? fid : fid.id].sort().join('_'), user: typeof fid === 'string' ? fid : fid.id }));

  useEffect(() => {
    if (!user) return;
    const off = onValue(ref(db, 'chats'), s => {
      const v = s.val() || {};
      const list = Object.entries(v).map(([id, c]) => ({ id, ...c })).filter(c => c.users && c.users.includes(user.uid));
      list.sort((a, b) => new Date(b.lastAt || b.createdAt || 0) - new Date(a.lastAt || a.createdAt || 0));
      setChats(list);
    });
    const off2 = onValue(ref(db, `users/${user.uid}/pinned`), (s) => setPinned(Object.keys(s.val() || {})));
    return () => { off(); off2(); };
  }, [user, db]);

  useEffect(() => {
    if (!chatId) return;
    return onValue(ref(db, `chats/${chatId}/messages`), s => {
      const v = s.val() || {};
      const arr = Object.entries(v).map(([id, m]) => ({ id, ...m }));
      arr.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      setMsgs(arr);
    });
  }, [chatId, db]);

  useEffect(() => { if (!chatId) return; return onValue(ref(db, `chats/${chatId}/typing`), (s) => setTypingUsers(s.val() || {})); }, [chatId, db]);
  useEffect(() => { if (bottomRef.current) bottomRef.current.scrollIntoView({ behavior: 'smooth' }); }, [msgs, typingUsers]);
  useEffect(() => { if (!chatId || !user) return; const upd0 = {}; upd0['unread_' + user.uid] = 0; update(ref(db, `chats/${chatId}`), upd0); }, [chatId, user, db]);

  const openChatWith = (fid) => { const cid = [user.uid, fid].sort().join('_'); setChatId(cid); setView('chat'); setSearch(''); };

  const send = async () => {
    if (!input.trim() || !chatId) return;
    const myText = input.trim();
    const otherId = chatId.split('_').find(id => id !== user.uid);
    const newRef = await push(ref(db, `chats/${chatId}/messages`), { from: safeUid(user), fromName: profile?.name || 'User', text: myText, type: 'text', reply: replyTo?.text || null, createdAt: new Date().toISOString(), seen: false });
    if (disappearing) setTimeout(() => { remove(ref(db, `chats/${chatId}/messages/${newRef.key}`)); }, 60000);
    const snap = await get(ref(db, `chats/${chatId}/unread_${otherId}`));
    const upd = {}; upd.lastMessage = myText; upd.lastAt = new Date().toISOString(); upd['unread_' + otherId] = (snap.val() || 0) + 1; upd.users = chatId.split('_');
    await update(ref(db, `chats/${chatId}`), upd);
    setInput(''); setReplyTo(null);
  };

  const reactMsg = async (msgId, emoji) => { const upd = {}; upd[user.uid] = emoji; await update(ref(db, `chats/${chatId}/messages/${msgId}/reactions`), upd); setReactId(null); };
  const saveEdit = async () => { if (!editText.trim()) return; await update(ref(db, `chats/${chatId}/messages/${editId}`), { text: editText.trim(), edited: true }); setEditId(null); setEditText(''); };
  const deleteMsg = async (m, forEveryone) => {
    if (!window.confirm(forEveryone ? 'Delete for everyone?' : 'Delete for you?')) return;
    if (forEveryone) await remove(ref(db, `chats/${chatId}/messages/${m.id}`));
    else await update(ref(db, `chats/${chatId}/messages/${m.id}`), { deletedFor: user.uid });
  };
  const forwardMsg = async (fid, m) => {
    const cid = [user.uid, fid].sort().join('_');
    await push(ref(db, `chats/${cid}/messages`), { from: safeUid(user), fromName: profile?.name || 'User', text: m.text, type: m.type || 'text', forwarded: true, createdAt: new Date().toISOString() });
    await update(ref(db, `chats/${cid}`), { lastMessage: m.text, lastAt: new Date().toISOString(), users: cid.split('_') });
    setForwardId(null); alert('Forwarded!');
  };
  const togglePin = async (cid) => {
    if (pinned.includes(cid)) await remove(ref(db, `users/${user.uid}/pinned/${cid}`));
    else await set(ref(db, `users/${user.uid}/pinned/${cid}`), true);
  };

  const q = search.trim().toLowerCase();
  const searchResults = q ? safeUsers.filter(u => (u.id || u.uid) !== user.uid && (((u.name || '').toLowerCase().includes(q)) || ((u.username || '').toLowerCase().includes(q)))) : [];
  const sharedMedia = msgs.filter((m) => m.type === 'shared' || m.sharedMedia);

  if (view === 'inbox' && !chatId) {
    const sorted = [...chats].sort((a, b) => (pinned.includes(b.id) ? 1 : 0) - (pinned.includes(a.id) ? 1 : 0));
    return (
      <div style={{ background: '#0B0B0B', minHeight: '100vh', fontFamily: 'Inter, system-ui' }}>
        <div className="topbar" style={{ padding: '12px 6px', background: '#0B0B0B' }}>
          <b style={{ fontSize: 28, fontWeight: 900 }}>RAWLY.</b>
          <div style={{ display: 'flex', gap: 10 }}><span style={{ fontSize: 22 }} onClick={() => setView('groups')}>✎</span><span style={{ fontSize: 22 }}>📹</span></div>
        </div>
        <div style={{ background: '#1a1a1a', borderRadius: 99, padding: '12px 16px', display: 'flex', gap: 8, alignItems: 'center', marginBottom: 14 }}>
          <span>🔍</span><input placeholder="Search messages or people" value={search} onChange={(e) => setSearch(e.target.value)} style={{ background: 'transparent', border: 'none', padding: 0, color: '#fff' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><b style={{ fontSize: 22 }}>Messages</b><span style={{ fontSize: 13, color: '#888' }} onClick={() => setView('settings')}>Chat Settings ›</span></div>
        {!q && (
          <div style={{ display: 'flex', gap: 14, overflowX: 'auto', padding: '14px 0', scrollbarWidth: 'none' }}>
            <div style={{ flexShrink: 0, width: 72, height: 72, borderRadius: 20, background: '#262626', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }} onClick={() => setView('groups')}>+</div>
            {safeUsers.filter((u) => (u.id || u.uid) !== user.uid).slice(0, 8).map((u) => {
              const uid = u.id || u.uid;
              return (<div key={uid} style={{ flexShrink: 0, width: 72, height: 72, borderRadius: 20, overflow: 'hidden', background: `hsl(${u.hue || 100} 55% 42%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 800 }} onClick={() => openChatWith(uid)}>{u.photo ? <img src={u.photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (u.name || 'U')[0]}</div>);
            })}
          </div>
        )}
        {!q && (
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 12, scrollbarWidth: 'none' }}>
            {['Primary', 'Requests', 'General', 'Groups'].map((f) => (
              <button key={f} className="pill" style={{ whiteSpace: 'nowrap', background: chatFilter === f ? '#fff' : '#1a1a1a', color: chatFilter === f ? '#111' : '#fff', padding: '8px 14px' }} onClick={() => { if (f === 'Requests') setView('requests'); else if (f === 'Groups') setView('groups'); else setChatFilter(f); }}>{f}</button>
            ))}
          </div>
        )}
        <div style={{ fontSize: 12, color: '#888', letterSpacing: 1, margin: '10px 0' }}>YOUR FRIENDS</div>
        {q ? (
          <div>{searchResults.length === 0 ? (<div className="center" style={{ paddingTop: 30 }}><p>No user found for &quot;{search}&quot;</p></div>) : (searchResults.map((u) => {
            const uid = u.id || u.uid;
            return (<div key={uid} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 6px' }} onClick={() => openChatWith(uid)}><div className="av" style={{ width: 56, height: 56 }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div style={{ flex: 1 }}><b>{u.name}</b><div className="small">Tap to Chat</div></div><span>›</span></div>);
          }))}</div>
        ) : (
          <div>
            {sorted.map((c) => {
              const otherId = (c.users || []).find((id) => id !== user.uid);
              const u = U2(otherId);
              const unread = c['unread_' + user.uid] || 0;
              const isTyping = typingUsers[otherId];
              return (
                <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 6px', borderBottom: '1px solid #1a1a1a' }} onClick={() => { setChatId(c.id); setView('chat'); }}>
                  <div style={{ position: 'relative' }}><div className="av" style={{ width: 56, height: 56, background: `hsl(${u.hue || 100} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><span style={{ position: 'absolute', bottom: 2, right: 2, width: 12, height: 12, background: '#3ddc84', borderRadius: '50%', border: '2px solid #0B0B0B' }} /></div>
                  <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 17 }}>{u.name} {pinned.includes(c.id) ? '📌' : ''}</b><div className="small" style={{ fontSize: 14, color: isTyping ? '#3ddc84' : '#9a9a9a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{isTyping ? 'Typing...' : (c.lastMessage || 'Sent a photo')}</div></div>
                  <div style={{ textAlign: 'right' }}><div className="small" style={{ fontSize: 12 }}>{c.lastAt ? timeAgo(c.lastAt) : '2m'}</div>{unread > 0 && <span style={{ background: '#0095f6', color: '#fff', fontSize: 11, minWidth: 20, height: 20, borderRadius: 99, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '0 5px', marginTop: 4 }}>{unread}</span>}</div>
                </div>
              );
            })}
            {chats.length === 0 && chatUsers.map(({ cid, user: fid }) => {
              const u = U2(fid);
              return (<div key={cid} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 6px', borderBottom: '1px solid #1a1a1a' }} onClick={() => { setChatId(cid); setView('chat'); }}><div className="av" style={{ width: 56, height: 56 }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div style={{ flex: 1 }}><b>{u.name}</b><div className="small">Active now</div></div><span>›</span></div>);
            })}
            {chats.length === 0 && chatUsers.length === 0 && (<div className="center" style={{ paddingTop: 30 }}><p>No chats yet</p><p className="small">Search lo peru type chesi chat chey</p></div>)}
          </div>
        )}
      </div>
    );
  }

  if (view === 'requests') return (
    <div style={{ background: '#0B0B0B', minHeight: '100vh', padding: 6 }}>
      <div className="topbar"><button className="iconbtn" onClick={() => setView('inbox')}>‹</button><b>Message Requests</b><span style={{ width: 38 }} /></div>
      <div className="center" style={{ paddingTop: 40 }}><p>No Requests yet</p><p className="small">Kotha vallu message chesthe - Ikkada vasthundi.</p></div>
    </div>
  );

  if (view === 'groups') return (
    <div style={{ background: '#0B0B0B', minHeight: '100vh', padding: 6 }}>
      <div className="topbar"><button className="iconbtn" onClick={() => setView('inbox')}>‹</button><b>Group Chats</b><span style={{ width: 38 }} /></div>
      <div className="card" style={{ textAlign: 'center' }}><p style={{ fontSize: 40 }}>👥</p><h3>Group Chats - Soon in V1</h3><p className="small">Create groups, share media, communicate with friends.</p><button className="pill" style={{ marginTop: 12, background: '#fff', color: '#111' }} onClick={() => alert('Group Create - V1.1 lo')}>+ Create Group</button></div>
      <div className="card" style={{ marginTop: 10 }}><b>🔥 Daily Connection</b><p className="small">Optional daily conversation activity - No public scores.</p></div>
      <div className="card" style={{ marginTop: 10 }}><b>📸 REAL Share</b><p className="small">Directly share your Moments, Clips and Drops inside chats.</p></div>
      <div className="card" style={{ marginTop: 10 }}><b>🖼️ Shared Memories</b><p className="small">Browse photos and videos shared between two friends in one place.</p></div>
      <div className="card" style={{ marginTop: 10 }}><b>🛡️ Privacy Controls</b><p className="small">Block, report, restrict, mute and control message requests.</p></div>
    </div>
  );

  if (view === 'settings') return (
    <div style={{ background: '#0B0B0B', minHeight: '100vh', padding: 6 }}>
      <div className="topbar"><button className="iconbtn" onClick={() => setView('inbox')}>‹</button><b>Chat Settings</b><span style={{ width: 38 }} /></div>
      <div className="set-list">
        <div className="set-row"><b style={{ flex: 1 }}>Theme - Dark #0B0B0B</b><span>✓</span></div>
        <div className="set-row" onClick={() => setDisappearing(!disappearing)}><b style={{ flex: 1 }}>Disappearing Messages {disappearing ? '(60s)' : '(Off)'}</b><button className={`toggle ${disappearing ? 'on' : ''}`} /></div>
        <div className="set-row"><b style={{ flex: 1 }}>Privacy - Block / Report / Mute / Requests</b><span>›</span></div>
        <div className="set-row"><b style={{ flex: 1 }}>Font - Inter / Rounded Corners</b><span>✓</span></div>
      </div>
      <div className="card" style={{ marginTop: 12 }}><b>REAL Share</b><p className="small">Moments, Clips, Drops - Direct ga chat lo share chey.</p></div>
    </div>
  );

  const otherId = chatId ? chatId.split('_').find((id) => id !== user.uid) : null;
  const u = otherId ? U2(otherId) : { name: 'User', hue: 100, photo: '' };
  const isTypingOther = otherId ? typingUsers[otherId] : false;

  return (
    <div style={{ background: '#0B0B0B', minHeight: '100vh', fontFamily: 'Inter, system-ui' }}>
      <div className="topbar" style={{ background: '#0B0B0B', borderBottom: '1px solid #1a1a1a' }}>
        <button className="iconbtn" onClick={() => { setChatId(null); setView('inbox'); }}>‹</button>
        <div className="row" style={{ flex: 1 }} onClick={() => setShowMedia(!showMedia)}>
          <div className="av sm" style={{ background: `hsl(${u.hue || 100} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
          <div><b>{u.name}</b><div className="small" style={{ color: '#3ddc84' }}>{isTypingOther ? 'Typing...' : 'Active now'}</div></div>
        </div>
        <span style={{ fontSize: 20 }}>📞</span><span style={{ fontSize: 20, marginLeft: 10 }}>📹</span><span style={{ fontSize: 20, marginLeft: 10 }} onClick={() => setView('settings')}>ⓘ</span>
      </div>

      {showMedia && (
        <div className="card">
          <div className="row-between"><b>Shared Media / Shared Memories</b><button className="iconbtn" onClick={() => setShowMedia(false)}>X</button></div>
          {sharedMedia.length === 0 ? (<p className="small" style={{ marginTop: 8 }}>No shared media yet.</p>) : (sharedMedia.map((m) => (<div key={m.id} className="card" style={{ marginTop: 8 }}><div className="small">{m.sharedCaption || m.text}</div>{m.sharedMedia ? <img src={m.sharedMedia} alt="" style={{ width: '100%', borderRadius: 12, marginTop: 6 }} /> : null}</div>)))}
          <button className="pill" style={{ width: '100%', marginTop: 10 }} onClick={() => togglePin(chatId)}>{pinned.includes(chatId) ? 'Unpin Chat 📌' : 'Pin Chat 📌'}</button>
        </div>
      )}

      <div style={{ padding: '10px 6px', minHeight: '55vh' }}>
        <div className="center" style={{ color: '#888', fontSize: 12, margin: '10px 0' }}>TODAY {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
        {msgs.length === 0 ? (<div className="center" style={{ paddingTop: 20 }}><p>No messages yet.</p><p className="small">Say Hi to {u.name} 👋</p></div>) : (msgs.filter((m) => m.deletedFor !== user.uid).map((m) => {
          const isMe = m.from === user.uid;
          const fr = m.reactions ? Object.values(m.reactions)[0] : null;
          return (
            <div key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start', marginBottom: 12 }}>
              <div style={{ position: 'relative', maxWidth: '80%' }}>
                <div style={{ background: isMe ? '#fff' : '#262626', color: isMe ? '#111' : '#fff', padding: '12px 16px', borderRadius: 20, borderBottomRightRadius: isMe ? 6 : 20, borderBottomLeftRadius: isMe ? 20 : 6, fontSize: 16, lineHeight: 1.4, cursor: 'pointer' }} onClick={() => setReplyTo(m)} onDoubleClick={() => setReactId(reactId === m.id ? null : m.id)}>
                  {m.forwarded && <div style={{ fontSize: 11, opacity: 0.6 }}>Forwarded</div>}
                  {m.reply && <div style={{ fontSize: 12, opacity: 0.6, marginBottom: 4, borderLeft: '2px solid #888', paddingLeft: 6 }}>Reply: {m.reply}</div>}
                  {m.type === 'shared' ? (<div><div style={{ fontSize: 12, opacity: 0.7 }}>Shared {m.sharedType} by {m.sharedBy}</div>{m.sharedMedia ? <DualMedia p={{ media: m.sharedMedia, frontMedia: m.sharedFrontMedia }} style={{ width: '100%', aspectRatio: '1/1', borderRadius: 12, marginTop: 6 }} /> : null}<div style={{ marginTop: 6 }}>{m.sharedCaption || ''}</div></div>)
                    : (editId === m.id ? <input value={editText} onChange={(e) => setEditText(e.target.value)} style={{ background: '#eee', color: '#111' }} /> : m.text)}
                  {m.edited && <span style={{ fontSize: 11, opacity: 0.6 }}> (edited)</span>}
                </div>
                {fr && <span style={{ position: 'absolute', bottom: -8, right: 6, background: '#1a1a1a', borderRadius: 99, padding: '2px 5px', fontSize: 13 }}>{fr}</span>}
              </div>
              {reactId === m.id && (<div style={{ display: 'flex', gap: 6, background: '#1a1a1a', borderRadius: 99, padding: '6px 10px', marginTop: 6 }}>{['❤️', '😂', '🔥', '👍', '😮', '😢'].map((e) => (<span key={e} onClick={() => reactMsg(m.id, e)} style={{ fontSize: 22 }}>{e}</span>))}</div>)}
              <div style={{ display: 'flex', gap: 8, marginTop: 4, alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="small" style={{ fontSize: 11 }}>{m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
                {isMe && <span style={{ fontSize: 11, color: '#888' }}>{m.seen ? 'Seen' : 'Sent'}</span>}
                <button onClick={() => setReplyTo(m)} style={{ background: 'none', border: 'none', color: '#888', fontSize: 11 }}>Reply</button>
                {isMe && <button onClick={() => { setEditId(m.id); setEditText(m.text); }} style={{ background: 'none', border: 'none', color: '#888', fontSize: 11 }}>Edit</button>}
                <button onClick={() => setForwardId(m.id)} style={{ background: 'none', border: 'none', color: '#888', fontSize: 11 }}>Forward</button>
                <button onClick={() => deleteMsg(m, false)} style={{ background: 'none', border: 'none', color: '#888', fontSize: 11 }}>Delete</button>
                {isMe && <button onClick={() => deleteMsg(m, true)} style={{ background: 'none', border: 'none', color: '#ff5a5a', fontSize: 11 }}>Delete for Everyone</button>}
              </div>
              {editId === m.id && <button className="pill" style={{ marginTop: 6, padding: '6px 12px' }} onClick={saveEdit}>Save Edit</button>}
            </div>
          );
        }))}
        {isTypingOther && <div className="small" style={{ color: '#3ddc84', marginLeft: 6 }}>Typing...</div>}
        <div ref={bottomRef} />
      </div>

      {forwardId && (
        <div className="backdrop" onClick={() => setForwardId(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="handle" /><b>Forward to...</b>
            {chatUsers.map(({ user: fid }) => { const fu = U2(fid); return (<div key={fid} className="card row-between" style={{ marginTop: 8 }}><b>{fu.name}</b><button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => forwardMsg(fid, msgs.find((mm) => mm.id === forwardId))}>Send</button></div>); })}
            <button className="pill" style={{ width: '100%', marginTop: 10 }} onClick={() => setForwardId(null)}>Cancel</button>
          </div>
        </div>
      )}
      {replyTo && (<div className="quote" style={{ margin: '0 6px 6px' }}>Replying to: {replyTo.text} <button onClick={() => setReplyTo(null)}>X</button></div>)}

      <div className="chat-input" style={{ position: 'sticky', bottom: 0, background: '#0B0B0B', borderRadius: 99, padding: '6px 6px 6px 14px', display: 'flex', alignItems: 'center', gap: 6, border: '1px solid #262626' }}>
        <span style={{ fontSize: 20 }}>📷</span>
        <input placeholder={'Message ' + u.name + '...'} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} style={{ background: 'transparent', border: 'none', flex: 1, color: '#fff' }} />
        <span style={{ fontSize: 20 }}>🎤</span><span style={{ fontSize: 20 }}>🖼️</span><span style={{ fontSize: 20 }}>❤️</span>
        <button className="send" style={{ background: '#fff', color: '#111' }} onClick={send}>➤</button>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 16, padding: '8px 0', fontSize: 12, color: '#888' }}>
        <span onClick={() => setView('inbox')}>Inbox</span><span onClick={() => setView('requests')}>Requests</span><span onClick={() => setView('groups')}>Groups</span><span onClick={() => setShowMedia(true)}>Shared Media</span><span onClick={() => setView('settings')}>Settings</span>
      </div>
    </div>
);
}

function CaptureTab({ setTab, showToast, db, user, profile, startMode, onModeUsed, allUsers }) {
  const [mode, setMode] = useState(startMode || null);
  const [captured, setCaptured] = useState(null);
  const [capturedFront, setCapturedFront] = useState(null);
  const [capturedType, setCapturedType] = useState('photo');
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [audience, setAudience] = useState('friends');
  const [recSec, setRecSec] = useState(0);
  const [isRec, setIsRec] = useState(false);
  const [dual, setDual] = useState(true);
  const [facingMode, setFacingMode] = useState('environment');
  const [zoomVal, setZoomVal] = useState(1);
  const [zoomLabel, setZoomLabel] = useState('1x');
  const [flashOn, setFlashOn] = useState(false);
  const [selectedMusic, setSelectedMusic] = useState(MUSIC_TRACKS[MUSIC_TRACKS.length - 1]);
  const [musicCat, setMusicCat] = useState('All');
  const [taggedUser, setTaggedUser] = useState('');
  const [locOn, setLocOn] = useState(true);
  const [showTag, setShowTag] = useState(false);
  const [showMusic, setShowMusic] = useState(false);

  const musicRef = useRef(null); const backRef = useRef(null); const frontRef = useRef(null);
  const canvasRef = useRef(null); const backStream = useRef(null); const frontStream = useRef(null);
  const timerRef = useRef(null); const recorderRef = useRef(null); const chunksRef = useRef([]); const drawRef = useRef(null);
  const color = mode === 'photo' ? '#ffc247' : mode === 'reel' ? '#ff5a8a' : '#3ad1ff';

  const stopAll = () => {
    [backStream, frontStream].forEach(r => {
      if (r.current) { r.current.getTracks().forEach(t => t.stop()); r.current = null; }
    });
  };

  useEffect(() => {
    if (startMode) { setMode(startMode); setCaptured(null); if (onModeUsed) onModeUsed(); }
  }, [startMode, onModeUsed]);

  useEffect(() => {
    return () => { stopAll(); if (timerRef.current) clearInterval(timerRef.current); if (drawRef.current) cancelAnimationFrame(drawRef.current); };
  }, []);

  const drawDual = () => {
    const c = canvasRef.current; const bv = backRef.current; const fv = frontRef.current;
    if (!c || !bv) return;
    const ctx = c.getContext('2d');
    if (bv.videoWidth) ctx.drawImage(bv, 0, 0, c.width, c.height);
    const frontOk = dual && fv && fv.videoWidth > 0 && fv.readyState >= 2 && frontStream.current && frontStream.current.getVideoTracks().length > 0 && frontStream.current.getVideoTracks()[0].enabled && !frontStream.current.getVideoTracks()[0].muted;
    if (frontOk) {
      const w = c.width * 0.28; const h = (w * 4) / 3; const px = 14; const py = 14;
      ctx.save(); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(px, py, w, h, 16); ctx.clip();
      ctx.save(); ctx.translate(px + w, py); ctx.scale(-1, 1); ctx.drawImage(fv, 0, 0, w, h); ctx.restore(); ctx.restore();
      ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(px, py, w, h, 16); ctx.stroke();
    }
    drawRef.current = requestAnimationFrame(drawDual);
  };

  const openCam = async () => {
    try {
      stopAll(); setCaptured(null);
      const back = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facingMode, width: { ideal: 720 }, height: { ideal: 1280 } }, audio: mode === 'reel' });
      backStream.current = back; if (backRef.current) backRef.current.srcObject = back;
      if (dual) { try { const front = await getFrontCameraStream(); frontStream.current = front; if (frontRef.current) frontRef.current.srcObject = front; } catch (e) { setDual(false); } }
      await applyZoomToStream(back, zoomVal);
      setTimeout(() => drawDual(), 300);
    } catch (e) { showToast('Camera permission ivvu', 'Browser lo Allow kotti malli try chey'); }
  };

  const switchCamera = async (nextMode) => {
    const next = nextMode || (facingMode === 'environment' ? 'user' : 'environment');
    setFacingMode(next); stopAll();
    setTimeout(async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: next, width: { ideal: 720 }, height: { ideal: 1280 } }, audio: mode === 'reel' });
        backStream.current = stream; if (backRef.current) backRef.current.srcObject = stream;
        if (dual) { try { const f = await getFrontCameraStream(); frontStream.current = f; if (frontRef.current) frontRef.current.srcObject = f; } catch {} }
        await applyZoomToStream(stream, zoomVal);
        setTimeout(() => drawDual(), 300);
        showToast(next === 'user' ? 'Front Camera ON' : 'Back Camera ON', 'User choice');
      } catch (e) { showToast('Camera permission ivvu', 'Allow kotti malli try chey'); }
    }, 300);
  };

  const onZoom = async (label, val) => {
    setZoomLabel(label); setZoomVal(val);
    await applyZoomToStream(backStream.current, val);
    await applyZoomToStream(frontStream.current, val);
  };

  const onFlash = async () => {
    const ok = await applyFlashToStream(backStream.current, !flashOn);
    if (ok) setFlashOn(!flashOn); else showToast('Flash support ledu', 'Ee phone lo torch ledu');
  };

  const capturePhoto = () => {
    if (!backRef.current || !backStream.current) { showToast('Mundhu Open Camera kotti', 'Camera open ayyaka capture chey'); return; }
    const c = canvasRef.current; if (!c) return;
    const out = document.createElement('canvas'); out.width = c.width; out.height = c.height;
    const octx = out.getContext('2d'); octx.drawImage(c, 0, 0);
    let frontUrl = '';
    if (dual && frontRef.current && frontRef.current.videoWidth > 0) {
      const fc = document.createElement('canvas'); fc.width = 360; fc.height = 480;
      const fctx = fc.getContext('2d'); fctx.save(); fctx.translate(360, 0); fctx.scale(-1, 1);
      fctx.drawImage(frontRef.current, 0, 0, 360, 480); fctx.restore();
      frontUrl = fc.toDataURL('image/jpeg', 0.85);
    }
    addWatermark(out);
    setCaptured(out.toDataURL('image/jpeg', 0.92)); setCapturedFront(frontUrl); setCapturedType('photo');
  };

  const toggleReel = () => {
    if (!backStream.current) { showToast('Mundhu Open Camera kotti', 'Camera open ayyaka record chey'); return; }
    if (!isRec) {
      chunksRef.current = [];
      const canvasStream = canvasRef.current.captureStream(30);
      const audioTrack = backStream.current.getAudioTracks()[0]; if (audioTrack) canvasStream.addTrack(audioTrack);
      const mime = MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : '';
      const rec = new MediaRecorder(canvasStream, mime ? { mimeType: mime } : undefined);
      recorderRef.current = rec;
      rec.ondataavailable = e => { if (e.data.size) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const reader = new FileReader(); reader.onload = () => { setCaptured(reader.result); setCapturedType('video'); };
        reader.readAsDataURL(blob);
      };
      rec.start(); setIsRec(true); setRecSec(0);
      timerRef.current = setInterval(() => {
        setRecSec(s => { if (s + 1 >= 15) { clearInterval(timerRef.current); rec.stop(); setIsRec(false); return 15; } return s + 1; });
      }, 1000);
    } else { clearInterval(timerRef.current); recorderRef.current?.stop(); setIsRec(false); }
  };

  const shutter = () => { if (mode === 'reel') toggleReel(); else capturePhoto(); };

  const postNow = async () => {
    if (!captured) return;
    const baseCaption = caption || 'My RAWLY moment';
    const finalCaption = taggedUser ? `${baseCaption} @${taggedUser}` : baseCaption;
    const finalLocation = locOn ? (location || 'Hyderabad') : '';
    const now = new Date(); const isLate = now.getHours() >= 18;
    showToast('Posting...', 'Firebase ki velthundi');
    try {
      if (mode === 'story') {
        await push(ref(db, 'stories'), {
          userId: safeUid(user), username: safeName(profile), type: 'story', media: captured, frontMedia: capturedFront || '',
          caption: finalCaption, hue: 20, createdAt: new Date().toISOString(), expiresAt: Date.now() + 24 * 60 * 60 * 1000,
          capturedLive: true, music: selectedMusic.id, musicName: selectedMusic.name, musicUrl: selectedMusic.url,
          location: finalLocation, audience, taggedUser: taggedUser || '', isLate, timestamp: Date.now()
        });
        showToast('Story Posted!', 'Story lo chudu');
      } else {
        const isVideo = capturedType === 'video' || mode === 'reel';
        await push(ref(db, 'posts'), {
          userId: safeUid(user), username: safeName(profile), type: isVideo ? 'REEL' : 'REAL', media: captured, frontMedia: capturedFront || '',
          caption: finalCaption, createdAt: new Date().toISOString(), hue: 20, capturedLive: true,
          music: selectedMusic.id, musicName: selectedMusic.name, musicUrl: selectedMusic.url,
          location: finalLocation, audience, taggedUser: taggedUser || '', isLate, timestamp: Date.now(), views: 0, reposts: 0
        });
        showToast('Posted!', 'Post lo chudu');
      }
    } catch (e) { window.alert('Post Fail: ' + e.message); return; }
    stopAll(); setCaptured(null); setCapturedFront(null); setCaption(''); setLocation(''); setTaggedUser(''); setTab('home');
  };

  if (!mode) {
    return (
      <>
        <div className="topbar"><button className="iconbtn" onClick={() => setTab('home')}>X</button><span>⚡</span></div>
        <h2 style={{ margin: '10px 0 14px' }}>Choose what to capture</h2>
        <div className="capture-choose" onClick={() => setMode('photo')}><span className="capture-choose-icon">📷</span><div><b>RAWLY Photo</b><div className="small">Share a moment — Live only, No filter</div></div><span>›</span></div>
        <div className="capture-choose" onClick={() => setMode('reel')}><span className="capture-choose-icon">🎬</span><div><b>RAWLY Clip</b><div className="small">Record a video — 15s, Dual</div></div><span>›</span></div>
        <div className="capture-choose" onClick={() => setMode('story')}><span className="capture-choose-icon">○</span><div><b>RAWLY Story</b><div className="small">Share for 24h — Friends only</div></div><span>›</span></div>
      </>
    );
  }

  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={() => { if (captured) { setCaptured(null); setCapturedFront(null); } else setMode(null); }}>X</button>
        {isRec ? <span className="rec-timer">00:{String(recSec).padStart(2, '0')}</span> : <span>⚡</span>}
        <span>🎵</span>
      </div>

      {captured ? (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {/* WISH — Caption paina */}
          <input placeholder="Add a caption..." value={caption} onChange={e => setCaption(e.target.value)} style={{ background: 'transparent', border: 'none', padding: '14px 4px', fontSize: 24, fontWeight: 700, borderRadius: 0 }} />

          <div style={{ borderRadius: 24, overflow: 'hidden', position: 'relative', background: '#111', aspectRatio: '3/4' }}>
            {capturedType === 'video' ? <video controls src={captured} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : <DualMedia p={{ media: captured, frontMedia: capturedFront }} style={{ width: '100%', height: '100%', borderRadius: 0 }} />}
            <button onClick={() => { setCaptured(null); setCapturedFront(null); }} style={{ position: 'absolute', top: 12, right: 12, width: 38, height: 38, borderRadius: '50%', background: 'rgba(0,0,0,.7)', border: 'none', color: '#fff', fontSize: 20, zIndex: 10 }}>✕</button>

            {/* WISH — Bottom pills */}
            <div style={{ position: 'absolute', bottom: 12, left: 0, right: 0, display: 'flex', gap: 6, justifyContent: 'center', zIndex: 10, flexWrap: 'wrap', padding: '0 8px' }}>
              <button onClick={() => setShowTag(!showTag)} style={{ background: '#000', border: 'none', color: '#fff', height: 38, minWidth: 38, padding: '0 10px', borderRadius: 99, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>👤 {taggedUser ? '@' + taggedUser : ''}</button>
              <button onClick={() => setAudience(audience === 'friends' ? 'public' : 'friends')} style={{ background: '#000', border: 'none', color: '#fff', height: 38, padding: '0 14px', borderRadius: 99, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>👥 {audience === 'friends' ? 'My Friends' : 'Everyone'}</button>
              <button onClick={() => setLocOn(!locOn)} style={{ background: '#000', border: 'none', color: '#fff', height: 38, padding: '0 14px', borderRadius: 99, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>✈ {locOn ? 'On' : 'Off'}</button>
              <button onClick={() => setShowMusic(!showMusic)} style={{ background: '#000', border: 'none', color: '#fff', height: 38, minWidth: 38, padding: '0 10px', borderRadius: 99, fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{selectedMusic.id === 'none' ? '♫' : '♪'}</button>
            </div>
          </div>

          {showTag && (
            <div className="card" style={{ marginTop: 10, maxHeight: 160, overflowY: 'auto' }}>
              <div className="row-between"><b>Tag a Friend</b><button className="iconbtn" onClick={() => setShowTag(false)}>✕</button></div>
              <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => { setTaggedUser(''); setShowTag(false); }}>No Tag</button>
              {(allUsers || []).filter(u => u.id !== user.uid).map(u => (
                <div key={u.id} className="row-between" style={{ padding: '10px 0', borderBottom: '1px solid #222' }} onClick={() => { setTaggedUser(u.username); setShowTag(false); }}>
                  <div className="row"><div className="av sm" style={{ background: `hsl(${u.hue || 100} 55% 42%)` }}>{(u.name || 'U')[0]}</div><b>@{u.username}</b></div>
                  <span>{taggedUser === u.username ? '✓' : '›'}</span>
                </div>
              ))}
            </div>
          )}

          {locOn && <input placeholder="📍 Location — ex: Hyderabad" value={location} onChange={e => setLocation(e.target.value)} style={{ marginTop: 10 }} />}

          {showMusic && (
            <div className="card" style={{ marginTop: 10, maxHeight: 200, overflowY: 'auto' }}>
              <div className="row-between"><b>🎵 Music</b><button className="iconbtn" onClick={() => setShowMusic(false)}>✕</button></div>
              <div style={{ display: 'flex', gap: 6, overflowX: 'auto', marginTop: 10, paddingBottom: 4 }}>
                {MUSIC_CATEGORIES.map(cat => (<button key={cat} className="pill" style={{ whiteSpace: 'nowrap', background: musicCat === cat ? '#fff' : '#1a1a1a', color: musicCat === cat ? '#111' : '#fff' }} onClick={() => setMusicCat(cat)}>{cat}</button>))}
              </div>
              {MUSIC_TRACKS.filter(t => musicCat === 'All' || t.cat === musicCat).map(t => (
                <div key={t.id} className="row-between" style={{ background: selectedMusic.id === t.id ? 'rgba(255,194,71,.15)' : '#1a1a1a', padding: '10px 12px', borderRadius: 12, marginTop: 6 }} onClick={() => { setSelectedMusic(t); if (musicRef.current) musicRef.current.pause(); if (t.url && musicRef.current) { musicRef.current.src = t.url; musicRef.current.play().catch(() => {}); } }}>
                  <div><b style={{ fontSize: 14 }}>{t.name}</b><div className="small">{t.artist} • {t.cat}</div></div>
                  <span>{selectedMusic.id === t.id ? '✓' : '▶'}</span>
                </div>
              ))}
              {selectedMusic.url && <audio ref={musicRef} src={selectedMusic.url} loop style={{ display: 'none' }} />}
            </div>
          )}

          <button onClick={postNow} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 44, fontWeight: 900, letterSpacing: -1, padding: '18px 0 6px', textAlign: 'center' }}>SEND &gt;</button>
        </div>
      ) : (
        <>
          <div className="viewfinder" style={{ position: 'relative' }}>
            <canvas ref={canvasRef} width={720} height={1280} style={{ width: '100%', height: '100%', objectFit: 'cover', display: backStream.current ? 'block' : 'none' }} />
            <video ref={backRef} autoPlay playsInline muted style={{ display: 'none' }} />
            <video ref={frontRef} autoPlay playsInline muted style={{ display: 'none' }} />
            {!backStream.current && <div className="sim">Tap Open Camera<br /><span className="viewfinder-caption">Normal ga open avthundi - Allow kotti chalu</span></div>}
            {backStream.current && <span style={{ position: 'absolute', top: 10, right: 10, background: dual ? '#3ddc84' : '#ffc247', color: '#111', padding: '4px 10px', borderRadius: 99, fontSize: 12, fontWeight: 800 }}>{facingMode === 'user' ? 'FRONT' : 'BACK'} {dual ? '+ DUAL' : ''} • {zoomLabel} {flashOn ? '• ⚡' : ''}</span>}
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button className="pill" style={{ flex: 1, background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff' }} onClick={openCam}>Open Camera</button>
            <button className="pill" style={{ flex: 1 }} onClick={() => setDual(!dual)}>{dual ? 'Dual: ON' : 'Dual: OFF'}</button>
            <button className="pill" style={{ flex: 1, background: flashOn ? '#ffc247' : '#1a1a1a', color: flashOn ? '#111' : '#fff' }} onClick={onFlash}>⚡ {flashOn ? 'ON' : 'OFF'}</button>
          </div>

          <div className="zoom-row">{[['0.5x', 0.5], ['1x', 1], ['2x', 2]].map(([label, val]) => (<button key={label} className={zoomLabel === label ? 'on' : ''} onClick={() => onZoom(label, val)}>{label}</button>))}</div>

          <div className="camera-bottom">
            <div className="camera-thumb" onClick={() => switchCamera('user')}>↻</div>
            <div className={`shutter ${mode} ${isRec ? 'stop' : ''}`} onClick={shutter}><div /></div>
            <div className="camera-thumb" onClick={() => switchCamera()}>⇄</div>
          </div>

          <div className="seg camera-seg">
            {['photo', 'reel', 'story'].map(m => (<button key={m} className={mode === m ? 'on ' + m : ''} onClick={() => { setMode(m); setCaptured(null); }}>{m === 'photo' ? 'Photo' : m === 'reel' ? 'Clip' : 'Story'}</button>))}
          </div>

          <div style={{ textAlign: 'center', marginTop: 6 }}>
            <span className="viewfinder-caption">{isRec ? `Recording ${recSec}s / 15s - Tap to Stop` : mode === 'reel' ? 'Tap shutter - 15s Video — Live only, No beauty filter' : 'Tap shutter - Photo — Live only, Original quality'}</span>
          </div>
        </>
      )}
    </>
  );
}

function FriendsTab({ user, profile, allUsers, showToast, db, setTab }) {
  const [seg, setSeg] = useState('Friends'); const [q, setQ] = useState('');
  const [friends, setFriends] = useState([]); const [reqIn, setReqIn] = useState([]);
  const [reqOut, setReqOut] = useState([]); const [sending, setSending] = useState(null);

  useEffect(() => {
    return onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      const all = Object.entries(v).map(([id, r]) => ({ id, ...r }));
      setReqIn(all.filter(r => r.toId === user.uid && r.status === 'pending'));
      setReqOut(all.filter(r => r.fromId === user.uid && r.status === 'pending'));
      const acc = all.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid));
      setFriends(acc.map(r => ({ id: r.fromId === user.uid ? r.toId : r.fromId, reqId: r.id })));
    });
  }, [user.uid, db]);

  const friendIds = friends.map(f => f.id);
  const U2 = (id) => allUsers.find(u => u.id === id) || { name: 'User', username: 'user', hue: 100, online: false };

  const sendReq = async (toUser) => {
    if (sending) return; setSending(toUser.id);
    try {
      await push(ref(db, 'friend_requests'), { fromId: safeUid(user), fromUsername: safeName(profile), toId: toUser.id, toUsername: toUser.username || 'user', status: 'pending', createdAt: new Date().toISOString() });
      showToast('Request sent', `To ${toUser.name}`);
    } finally { setSending(null); }
  };

  const suggested = (allUsers || []).filter(u => u.id !== user.uid && !friendIds.includes(u.id) && !reqIn.some(r => r.fromId === u.id) && !reqOut.some(r => r.toId === u.id));
  const matchQ = (u) => (u.name || '').toLowerCase().includes(q.toLowerCase()) || (u.username || '').toLowerCase().includes(q.toLowerCase());

  return (
    <>
      <div className="topbar"><button className="iconbtn" onClick={() => setTab('home')}>‹</button><b className="screen-title">Friends</b><span style={{ width: 38 }} /></div>
      <div className="seg2">
        {[['Friends', `Friends ${friends.length}`], ['Requests', `Requests ${reqIn.length}`], ['Find', 'Find']].map(([k, l]) => (
          <button key={k} className={seg === k ? 'on' : ''} onClick={() => setSeg(k)}>{l}</button>
        ))}
      </div>
      <input placeholder="Search friends..." value={q} onChange={e => setQ(e.target.value)} style={{ marginBottom: 10 }} />

      {seg === 'Friends' && (<>
        {friends.length === 0 ? (
          <div className="center"><h3>No Friends Yet</h3><p className="small">Rawly friends ni Find lo Add chey - Fake list chupincham.</p>
            <button className="pill large" style={{ width: '100%', background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff', padding: 14, marginTop: 14 }} onClick={() => setSeg('Find')}>Find Rawly Friends</button></div>
        ) : (friends.filter(f => matchQ(U2(f.id))).map(f => {
          const u = U2(f.id);
          return (
            <div key={f.id} className="card row-between">
              <div className="row"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">@{u.username}</div></div></div>
              <button className="pill" style={{ background: 'rgba(255,90,90,0.12)', color: '#ff5a5a' }} onClick={async () => { if (window.confirm(`Remove ${u.name}?`)) { if (f.reqId) await remove(ref(db, `friend_requests/${f.reqId}`)); } }}>Remove</button>
            </div>
          );
        }))}
      </>)}

      {seg === 'Requests' && (<>
        <div className="section-caption">Received</div>
        {reqIn.length === 0 ? <p className="small">No received requests</p> : reqIn.map(r => {
          const u = U2(r.fromId);
          return (
            <div key={r.id} className="card row-between">
              <div className="row"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || r.fromUsername || 'U')[0]}</div><div><b>{u.name !== 'User' ? u.name : r.fromUsername}</b></div></div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="pill" style={{ background: '#ffc247', color: '#111' }} onClick={async () => { await update(ref(db, `friend_requests/${r.id}`), { status: 'accepted' }); }}>Accept</button>
                <button className="pill" onClick={async () => { await update(ref(db, `friend_requests/${r.id}`), { status: 'rejected' }); }}>Reject</button>
              </div>
            </div>
          );
        })}
        <div className="section-caption" style={{ marginTop: 12 }}>Sent</div>
        {reqOut.length === 0 ? <p className="small">No sent requests</p> : reqOut.map(r => (
          <div key={r.id} className="card row-between"><b>{r.toUsername}</b><button className="pill" onClick={async () => { await remove(ref(db, `friend_requests/${r.id}`)); }}>Cancel</button></div>
        ))}
      </>)}

      {seg === 'Find' && (<>
        <div className="section-caption">Rawly users - Firebase nunchi</div>
        {suggested.length === 0 ? <p className="small center">No users yet. Friend account tho login chesi chudu.</p> : suggested.filter(matchQ).map(u => (
          <div key={u.id} className="card row-between">
            <div className="row"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">@{u.username}</div></div></div>
            <button className="pill" style={{ background: '#ffc247', color: '#111' }} onClick={() => sendReq(u)} disabled={sending === u.id}>{sending === u.id ? 'Sending...' : 'Add'}</button>
          </div>
        ))}
      </>)}
    </>
  );
}

function ProfileTab({ user, profile, friends, posts, stories, showToast, db, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, exportState, onOpenSettings }) {
  const [seg, setSeg] = useState('Photos'); const [edit, setEdit] = useState(false);
  const [name, setName] = useState(profile?.name || ''); const [bio, setBio] = useState(profile?.bio || '');
  const [isPublic, setIsPublic] = useState(true);
  const friendIds = (friends || []).map(f => (typeof f === 'string' ? f : f.id));

  useEffect(() => {
    if (profile) { setName(profile.name || ''); setBio(profile.bio || ''); if (typeof profile.isPublic === 'boolean') setIsPublic(profile.isPublic); }
  }, [profile]);

  const myPosts = posts.filter(p => p.userId === user.uid);
  const myPhotos = myPosts.filter(p => p.type === 'REAL' || p.type === 'photo');
  const myReels = myPosts.filter(p => p.type === 'REEL' || p.type === 'reel');
  const myStories = stories.filter(s => s.userId === user.uid);

  const saveProfile = async () => {
    if (!name.trim()) return;
    await update(ref(db, `users/${user.uid}`), { name: name.trim(), bio: bio.trim() });
    setEdit(false); showToast('Saved', 'Profile updated');
  };
  const deletePost = async (p) => { if (!window.confirm('Delete this Post?')) return; await remove(ref(db, `posts/${p.id}`)); };
  const deleteStory = async (s) => { if (!window.confirm('Delete this Story?')) return; await remove(ref(db, `stories/${s.id}`)); };

  return (
    <>
      <div className="topbar"><b className="screen-title">Profile</b><button className="iconbtn" style={{ fontSize: 20, fontWeight: 800 }} onClick={onOpenSettings}>☰</button></div>
      <div className="center" style={{ padding: '10px 10px 16px' }}>
        <div className="av lg" style={{ background: 'hsl(20 55% 42%)', margin: '0 auto' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.username?.slice(0, 2).toUpperCase() || 'AR')}</div>
        {edit ? (
          <>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Full name" style={{ margin: '12px 0 8px' }} />
            <input value={bio} onChange={e => setBio(e.target.value)} placeholder="Bio" />
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="pill" style={{ flex: 1, background: '#ffc247', color: '#111', marginTop: 8 }} onClick={saveProfile}>Save</button>
              <button className="pill" style={{ flex: 1, marginTop: 8 }} onClick={() => setEdit(false)}>Cancel</button>
            </div>
          </>
        ) : (
          <>
            <h2 style={{ marginTop: 14 }}>{profile?.name || 'Your Name'}</h2>
            <p className="small">@{safeName(profile)} • {isPublic ? 'Public' : 'Private'}</p>
            <p style={{ margin: '12px 0' }}>{profile?.bio || 'Catching the unfiltered bits.'}</p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 36, margin: '14px 0' }}>
              <div><div className="stat-num">{friendIds.length}</div><div className="stat-label">Friends</div></div>
              <div><div className="stat-num">{myPhotos.length}</div><div className="stat-label">Photos</div></div>
              <div><div className="stat-num">{myReels.length}</div><div className="stat-label">Clips</div></div>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="pill" onClick={() => setEdit(true)}>Edit profile</button>
              <button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => setSeg('Recaps')}>Daily Recap</button>
            </div>
          </>
        )}
      </div>

      <div className="seg2">{['Photos', 'Clips', 'Story archive', 'Recaps', 'Saved'].map(s => (<button key={s} className={seg === s ? 'on' : ''} onClick={() => setSeg(s)}>{s}</button>))}</div>

      {seg === 'Photos' && (<>
        {myPhotos.length === 0 ? <p className="small center">No photos yet. Capture lo Photo theesi Post chey - Rawly photo vasthundi.</p> : <div className="grid3">{myPhotos.map(p => (<div key={p.id} className="cell"><DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /><button style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,.6)', color: '#fff', borderRadius: '50%', width: 26, height: 26 }} onClick={() => deletePost(p)}>×</button></div>))}</div>}
      </>)}

      {seg === 'Clips' && (<>
        {myReels.length === 0 ? <p className="small center">No clips yet. Capture lo Clip record chesi Post chey.</p> : <div className="grid3">{myReels.map(p => (<div key={p.id} className="cell tall"><DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /><span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>▶</span><button style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,.6)', color: '#fff', borderRadius: '50%', width: 26, height: 26 }} onClick={() => deletePost(p)}>×</button></div>))}</div>}
      </>)}

      {seg === 'Story archive' && (<>
        {myStories.length === 0 ? <p className="small center">No stories yet.</p> : myStories.map(s => (
          <div key={s.id} className="card row-between">
            <div className="row"><div style={{ width: 48, height: 64, borderRadius: 12, background: hue(s.hue || 20), overflow: 'hidden' }}><DualMedia p={s} style={{ width: '100%', height: '100%', borderRadius: 0 }} /></div><div><b>Story</b><div className="timeline-caption">{timeAgo(s.createdAt)} ago {s.isLate ? '• Late' : ''}</div></div></div>
            <button className="pill" style={{ background: 'rgba(255,90,90,0.12)', color: '#ff5a5a' }} onClick={() => deleteStory(s)}>Del</button>
          </div>
        ))}
      </>)}

      {seg === 'Saved' && (<>
        <p className="small center">Saved posts — nee phone lo save avthayi 🔖</p>
        <div className="grid3">{myPosts.filter(p => JSON.parse(localStorage.getItem('rawly_saved') || '[]').includes(p.id)).map(p => (<div key={p.id} className="cell"><DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /></div>))}</div>
      </>)}

      {seg === 'Recaps' && (<>
        <div className="card" style={{ borderTop: '3px solid #ff5a8a' }}>
          <b>Recap Video - Rawly Moments Only</b>
          <p className="small" style={{ marginTop: 6 }}>Nee rawly posts + stories nunchi matrame video vasthundi. Fake moments levu.</p>
          <button className="pill large" style={{ width: '100%', marginTop: 10, background: '#ff5a8a', color: '#fff' }} onClick={() => {
            const today = new Date(); const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
            const r = getRecapFor(user.uid, key); if (!r.moments.length) { showToast('No moments today', 'Post chesi try chey'); return; } onExport(r.moments, key);
          }}>Export Today&apos;s Recap</button>
          {exportState?.url && <video controls src={exportState.url} style={{ width: '100%', borderRadius: 12, marginTop: 10 }} />}
        </div>
        <ProfileRecapSingle user={user} profile={profile} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={onExport} showToast={showToast} db={db} />
      </>)}
    </>
    );
    }

    function ReactionBar({ postId, user, db, side, isStory, storyId }) {
  const [reactions, setReactions] = useState({});
  const [realmojis, setRealmojis] = useState({});
  const [showPicker, setShowPicker] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [showCam, setShowCam] = useState(false);
  const [pickEmoji, setPickEmoji] = useState('❤️');
  const [facing, setFacing] = useState('front');
  const videoRef = useRef(null); const streamRef = useRef(null);

  const FIRST5 = ['❤️', '😂', '😮', '😢', '🔥'];
  const ALL = ['❤️', '😂', '😮', '😢', '🔥', '👍', '👏', '😍', '🤯', '😡', '🥳', '😴', '🙏', '💯', '🤮', '👀'];
  const visible = showAll ? ALL : FIRST5;
  const isRight = side === 'right';
  const basePath = isStory ? `stories/${storyId}` : `posts/${postId}`;

  useEffect(() => {
    const off1 = onValue(ref(db, `${basePath}/reactions`), s => setReactions(s.val() || {}));
    const off2 = onValue(ref(db, `${basePath}/realmojis`), s => setRealmojis(s.val() || {}));
    return () => { off1(); off2(); };
  }, [postId, db, basePath]);

  const myReaction = reactions[user?.uid];
  const myRealmoji = realmojis[user?.uid];
  const counts = {};
  Object.values(reactions).forEach(e => { counts[e] = (counts[e] || 0) + 1; });
  const top3 = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3);

  const stopCam = () => { streamRef.current?.getTracks().forEach(t => t.stop()); streamRef.current = null; };

  const startCam = async (face) => {
    stopCam();
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: face === 'front' ? 'user' : 'environment', width: { ideal: 720 }, height: { ideal: 720 } }, audio: false });
      streamRef.current = s;
      setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = s; }, 150);
    } catch (e) { window.alert('Camera Allow chey — RealMoji kosam'); setShowCam(false); }
  };

  const openRealmojiCam = (emoji) => {
    setPickEmoji(emoji); setShowPicker(false); setShowAll(false);
    setShowCam(true); setFacing('front'); setTimeout(() => startCam('front'), 100);
  };
  const flipCam = () => { const next = facing === 'front' ? 'back' : 'front'; setFacing(next); startCam(next); };
  const closeCam = () => { stopCam(); setShowCam(false); };

  const captureRealmoji = async () => {
    if (!videoRef.current) return;
    const c = document.createElement('canvas'); c.width = 300; c.height = 300;
    const ctx = c.getContext('2d'); ctx.save(); ctx.beginPath(); ctx.arc(150, 150, 150, 0, Math.PI * 2); ctx.clip();
    if (facing === 'front') { ctx.translate(300, 0); ctx.scale(-1, 1); }
    ctx.drawImage(videoRef.current, 0, 0, 300, 300); ctx.restore();
    const img = c.toDataURL('image/jpeg', 0.8);
    await set(ref(db, `${basePath}/realmojis/${user.uid}`), { image: img, emoji: pickEmoji, userId: user.uid, createdAt: new Date().toISOString() });
    await update(ref(db, `${basePath}/reactions`), { [user.uid]: pickEmoji });
    closeCam();
  };

  const deleteRealmoji = async () => {
    await remove(ref(db, `${basePath}/realmojis/${user.uid}`));
    await update(ref(db, `${basePath}/reactions`), { [user.uid]: null });
  };

  return (
    <div style={{ position: 'relative' }}>
      <button className="act" onClick={() => { setShowPicker(!showPicker); setShowAll(false); }} style={{ fontSize: 26, padding: 0, background: 'transparent', border: 'none' }}>
        {myRealmoji ? <img src={myRealmoji.image} alt="" style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', border: '2px solid #ffc247', display: 'block' }} /> : (myReaction || '😊')}
      </button>

      {top3.length > 0 && <div style={{ display: 'flex', gap: 2, marginTop: 2, justifyContent: isRight ? 'flex-end' : 'flex-start' }}>{top3.map(([e, c]) => (<span key={e} style={{ fontSize: 12, background: '#1a1a1a', padding: '2px 6px', borderRadius: 99 }}>{e} {c}</span>))}</div>}

      {/* WISH — Right lo duplicate grid ledu, RealMojis LEFT lo kanipisthayi */}

      {showPicker && (
        <div style={{ position: 'absolute', bottom: 45, left: isRight ? 'auto' : 0, right: isRight ? 0 : 'auto', background: '#1a1a1a', border: '1px solid #333', borderRadius: 20, padding: '12px', zIndex: 30, width: 270, boxShadow: '0 8px 24px rgba(0,0,0,.6)' }}>
          <b style={{ fontSize: 13 }}>RealMoji — Face tho React chey 📸</b>
          <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            {visible.map(e => (<button key={e} onClick={() => openRealmojiCam(e)} style={{ background: '#222', border: 'none', width: 44, height: 44, borderRadius: '50%', fontSize: 26 }}>{e}</button>))}
            {!showAll && <button onClick={() => setShowAll(true)} style={{ background: '#333', border: 'none', width: 44, height: 44, borderRadius: '50%', fontSize: 22, color: '#fff', fontWeight: 900 }}>+</button>}
          </div>
          {showAll && <button onClick={() => setShowAll(false)} style={{ background: 'none', border: 'none', color: '#888', fontSize: 12, marginTop: 8 }}>Show less ↑</button>}
          <p className="small" style={{ marginTop: 8 }}>Emoji nokku — Face selfie theesko — Adi RealMoji avthundi!</p>

          {/* WISH — Picker lo Others list */}
          {Object.keys(realmojis).length > 0 && (
            <div style={{ marginTop: 10, borderTop: '1px solid #333', paddingTop: 10 }}>
              <b style={{ fontSize: 12, color: '#aaa' }}>OTHERS REAL REACTIONS</b>
              <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                {Object.entries(realmojis).map(([uid, r]) => (
                  <div key={uid} style={{ position: 'relative' }} onClick={() => { if (uid === user.uid && window.confirm('RealMoji delete cheyala?')) deleteRealmoji(); }}>
                    <img src={r.image} alt="" style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', border: uid === user.uid ? '2px solid #ffc247' : '1px solid #333' }} />
                    <span style={{ position: 'absolute', bottom: -4, right: -4, fontSize: 12, background: '#111', borderRadius: '50%', width: 16, height: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{r.emoji}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <button onClick={() => setShowPicker(false)} style={{ background: 'none', border: 'none', color: '#888', fontSize: 13, marginTop: 6 }}>Close ✕</button>
        </div>
      )}

      {showCam && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.92)', backdropFilter: 'blur(8px)', zIndex: 300, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', padding: '14px 16px' }}>
            <button onClick={closeCam} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 28 }}>⌄</button>
            <b style={{ flex: 1, textAlign: 'center', fontSize: 24, fontWeight: 900 }}>RealMoji</b>
            <button onClick={flipCam} style={{ background: '#222', border: 'none', color: '#fff', width: 40, height: 40, borderRadius: '50%', fontSize: 20 }}>↻</button>
          </div>
          <p style={{ textAlign: 'center', color: '#aaa', fontSize: 15, padding: '0 28px', lineHeight: 1.4 }}>It&apos;s simple, just capture your own representation of the following emoji with a picture</p>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ width: '78vw', maxWidth: 320, aspectRatio: '1/1', borderRadius: '50%', overflow: 'hidden', border: '3px solid #000', background: '#111', boxShadow: '0 0 0 4px rgba(255,255,255,.1)' }}>
              <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: facing === 'front' ? 'scaleX(-1) scale(1.25)' : 'scale(1.25)', objectPosition: 'center 30%' }} />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingBottom: 36, gap: 10 }}>
            <button onClick={captureRealmoji} style={{ width: 84, height: 84, borderRadius: '50%', border: '4px solid #fff', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36 }}>{pickEmoji}</button>
            <button onClick={closeCam} style={{ background: 'none', border: 'none', color: '#888', fontSize: 14 }}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

function PostCard({ p, user, profile, U, db, showToast, posts, onOpenMenu, savedIds, onToggleSave, onRepost, onView }) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => { if (onView) onView(p.id); }, 1500);
    return () => clearTimeout(t);
  }, []);

  const togglePlayPause = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) { videoRef.current.play(); setPaused(false); } else { videoRef.current.pause(); setPaused(true); }
  };

  const u = U(p.userId);
  const isVideo = isVidUrl(p.media);
  const isSaved = savedIds?.includes(p.id);

  return (
    <article className="post" style={{ background: '#000', borderRadius: 0, marginBottom: 24 }}>
      <div className="post-head" style={{ padding: '10px 4px' }}>
        <div className="row" style={{ flex: 1, cursor: 'pointer' }} onClick={() => setProfileOpen(true)}>
          <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
          <div>
            <b style={{ fontSize: 16 }}>{u.username} {p.userId === user.uid ? '✓' : ''}</b>
            <div className="small" style={{ fontSize: 13 }}>{new Date(p.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} • {timeAgo(p.createdAt)} ago {p.isLate ? '• Late' : ''} {p.repostedFrom ? '• 🔁 Repost' : ''}</div>
          </div>
        </div>
        <button className="iconbtn" style={{ background: 'transparent' }} onClick={onOpenMenu}>...</button>
      </div>

      {p.caption && <p style={{ fontSize: 19, fontWeight: 700, padding: '0 4px 10px', lineHeight: 1.25 }}>{p.caption}</p>}

      <div className="media" style={{ borderRadius: 22, aspectRatio: '3/4', background: hue(p.hue || 20), position: 'relative', overflow: 'hidden' }}>
        {isVideo ? (
          <>
            <video ref={videoRef} src={p.media} autoPlay loop playsInline muted={muted} controlsList="nodownload" disablePictureInPicture onContextMenu={e => e.preventDefault()} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} onClick={() => togglePlayPause()} />
            {paused && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}><span style={{ background: 'rgba(0,0,0,.6)', width: 70, height: 70, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30 }}>▶</span></div>}
          </>
        ) : (<DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} />)}

        {isVideo && p.frontMedia && <div className="bereal-pip">{isVidUrl(p.frontMedia) ? <video src={p.frontMedia} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={p.frontMedia} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>}

        {/* WISH — LEFT BOTTOM */}
        <div style={{ position: 'absolute', left: 12, bottom: 16, zIndex: 10 }}>
          <RealReactionsLeft postId={p.id} db={db} user={user} />
        </div>

        {/* WISH — RIGHT: 😊 → 💬 → ↗ */}
        <div style={{ position: 'absolute', right: 12, bottom: 16, display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'center', zIndex: 10 }}>
          <div style={{ background: '#fff', width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,.4)' }}>
            <ReactionBar postId={p.id} user={user} db={db} side="right" />
          </div>
          <button onClick={() => setCommentsOpen(!commentsOpen)} style={{ background: '#fff', border: 'none', width: 44, height: 38, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 900, color: '#111', position: 'relative' }}>
            <CommentsCount postId={p.id} db={db} />+
            <span style={{ position: 'absolute', bottom: -6, left: '50%', transform: 'translateX(-50%)', width: 0, height: 0, borderLeft: '6px solid transparent', borderRight: '6px solid transparent', borderTop: '6px solid #fff' }} />
          </button>
          <button onClick={() => setShowShare(true)} style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: 28, filter: 'drop-shadow(0 2px 4px #000)' }}>↗</button>
        </div>

        {isVideo && <button onClick={() => setMuted(!muted)} style={{ position: 'absolute', bottom: 12, left: 12, background: 'rgba(0,0,0,.6)', border: 'none', color: '#fff', width: 34, height: 34, borderRadius: '50%', zIndex: 10 }}>{muted ? '🔇' : '🔊'}</button>}
      </div>

      <button onClick={() => setCommentsOpen(!commentsOpen)} style={{ background: 'none', border: 'none', color: '#888', fontSize: 15, padding: '10px 4px 0', display: 'flex', gap: 8, alignItems: 'center' }}>💬 View all <CommentsCount postId={p.id} db={db} /> comments</button>
      <div className="small" style={{ padding: '2px 4px 0' }}>👁 {p.views || 0} views • 🔁 {p.reposts || 0} reposts {p.location ? `• 📍 ${p.location}` : ''} {isSaved ? '• 🔖 Saved' : ''}</div>

      {commentsOpen && <div style={{ padding: '10px 4px 0' }}><NestedComments postId={p.id} user={user} profile={profile} db={db} /></div>}
      {profileOpen && <UserProfileSheet userId={p.userId} U={U} posts={posts} onClose={() => setProfileOpen(false)} user={user} profile={profile} showToast={showToast} />}
      {showShare && <ShareSheet item={p} type={p.type === 'REEL' || p.type === 'reel' ? 'clip' : 'photo'} user={user} profile={profile} db={db} onClose={() => setShowShare(false)} showToast={showToast} />}
    </article>
  );
}

function ClipsTab({ user, profile, posts, U, db, showToast, setTab }) {
  const clips = posts.filter(p => p.type === 'REEL' || p.type === 'reel');
  const [commentsOpenId, setCommentsOpenId] = useState(null);
  const [shareId, setShareId] = useState(null);
  const [pausedId, setPausedId] = useState(null);
  const [muted, setMuted] = useState(true);
  const videoRefs = useRef({});

  if (clips.length === 0) return (
    <>
      <div className="topbar"><b className="screen-title">Clips</b></div>
      <div className="center" style={{ paddingTop: 40 }}>
        <div style={{ fontSize: 56 }}>🎬</div>
        <h2 style={{ marginTop: 10 }}>No clips yet</h2>
        <p className="small">Capture lo Clip record chesi Post chey - Fake clips chupincham.</p>
        <button className="pill large" style={{ width: '100%', background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff', padding: 14, marginTop: 14 }} onClick={() => setTab('capture')}>Record First Clip</button>
      </div>
    </>
  );

  const togglePlay = (id) => {
    const v = videoRefs.current[id]; if (!v) return;
    if (v.paused) { v.play(); setPausedId(null); } else { v.pause(); setPausedId(id); }
  };

  return (
    <div style={{ height: 'calc(100vh - 110px)', overflowY: 'scroll', scrollSnapType: 'y mandatory', scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
      <div style={{ position: 'sticky', top: 0, zIndex: 5, display: 'flex', justifyContent: 'center', padding: '10px 0', background: 'rgba(0,0,0,0.4)' }}><b>Clips</b></div>
      {clips.map((cur) => {
        const u = U(cur.userId); const isVid = isVidUrl(cur.media);
        return (
          <div key={cur.id} style={{ height: 'calc(100vh - 130px)', scrollSnapAlign: 'start', position: 'relative', background: hue(cur.hue || 210), overflow: 'hidden', marginBottom: 8, borderRadius: 16 }}>
            {isVid ? (
              <>
                <video ref={el => { if (el) videoRefs.current[cur.id] = el; }} src={cur.media} autoPlay loop playsInline muted={muted} controlsList="nodownload" disablePictureInPicture onContextMenu={e => e.preventDefault()} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} onClick={() => togglePlay(cur.id)} />
                {pausedId === cur.id && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}><span style={{ background: 'rgba(0,0,0,0.6)', width: 80, height: 80, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34 }}>▶</span></div>}
              </>
            ) : (<div style={{ width: '100%', height: '100%', background: hue(cur.hue || 210) }} />)}

            {cur.frontMedia && <div className="bereal-pip">{isVidUrl(cur.frontMedia) ? <video src={cur.frontMedia} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={cur.frontMedia} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>}
            {cur.isLate && <span className="late-badge">Late Capture</span>}

            {/* WISH — LEFT BOTTOM */}
            <div style={{ position: 'absolute', left: 12, bottom: 110, zIndex: 3 }}>
              <RealReactionsLeft postId={cur.id} db={db} user={user} />
            </div>

            {/* WISH — RIGHT: 😊 → 💬 → ↗ */}
            <div style={{ position: 'absolute', right: 12, bottom: 110, display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'center', zIndex: 3 }}>
              <div style={{ background: '#fff', width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ReactionBar postId={cur.id} user={user} db={db} side="right" />
              </div>
              <button onClick={() => setCommentsOpenId(commentsOpenId === cur.id ? null : cur.id)} style={{ background: '#fff', border: 'none', width: 44, height: 38, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 900, color: '#111', position: 'relative' }}>
                <CommentsCount postId={cur.id} db={db} />+
                <span style={{ position: 'absolute', bottom: -6, left: '50%', transform: 'translateX(-50%)', width: 0, height: 0, borderLeft: '6px solid transparent', borderRight: '6px solid transparent', borderTop: '6px solid #fff' }} />
              </button>
              <button onClick={() => setShareId(cur.id)} style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: 30, filter: 'drop-shadow(0 2px 4px #000)' }}>↗</button>
              <button onClick={() => setMuted(!muted)} style={{ background: 'rgba(0,0,0,.4)', border: 'none', color: '#fff', width: 40, height: 40, fontSize: 18, borderRadius: '50%' }}>{muted ? '🔇' : '🔊'}</button>
            </div>

            <div style={{ position: 'absolute', left: 12, right: 80, bottom: 12, zIndex: 3 }}>
              <div className="row"><div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}</div><b style={{ textShadow: '0 1px 4px #000' }}>@{u.username}</b><span className="small">{timeAgo(cur.createdAt)} ago • 👁 {cur.views || 0}</span></div>
              <p style={{ marginTop: 8, textShadow: '0 1px 4px #000', fontSize: 17, fontWeight: 700 }}>{cur.caption}</p>
              {commentsOpenId === cur.id && <div className="card" style={{ marginTop: 10, maxHeight: 220, overflowY: 'auto' }}><NestedComments postId={cur.id} user={user} profile={profile} db={db} /></div>}
            </div>
            {shareId === cur.id && <ShareSheet item={cur} type="clip" user={user} profile={profile} db={db} onClose={() => setShareId(null)} showToast={showToast} />}
          </div>
        );
      })}
    </div>
);
}

function ProfileRecapSingle({ user, profile, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, showToast, db }) {
  const [openDate, setOpenDate] = useState(null);
  const [exportingDate, setExportingDate] = useState(null);
  const dates = getAllRecapDates(user.uid);

  return (
    <div style={{ marginTop: 14 }}>
      <b>Day-by-day Recap</b>
      <p className="small" style={{ marginTop: 4 }}>Nee rawly moments - Day wise - Tap to view / Export</p>

      {dates.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', marginTop: 12 }}>
          <p>No moments yet</p>
          <p className="small">Photo / Clip / Story post chesi - Recap vasthundi.</p>
        </div>
      ) : (dates.map(key => {
        const recap = getRecapFor(user.uid, key);
        const { label, tag } = formatRecapDate(key);
        const isOpen = openDate === key;
        return (
          <div key={key} className="card" style={{ marginTop: 10 }}>
            <div className="row-between" onClick={() => setOpenDate(isOpen ? null : key)} style={{ cursor: 'pointer' }}>
              <div><b>{label}</b><div className="small">{recap.moments.length} Rawly Moments {tag ? `• ${tag}` : ''}</div></div>
              <span>{isOpen ? '▲' : '▼'}</span>
            </div>
            {isOpen && (
              <div style={{ marginTop: 12 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {recap.moments.map(m => (
                    <div key={m.id} style={{ width: 64, height: 64, borderRadius: 12, overflow: 'hidden', background: hue(m.hue), position: 'relative' }}>
                      <DualMedia p={m} style={{ width: '100%', height: '100%', borderRadius: 0 }} />
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  <button className="pill" style={{ flex: 1, background: '#fff', color: '#111' }} onClick={() => setRecapView({ userId: user.uid, dateKey: key })}>View</button>
                  <button className="pill" style={{ flex: 1, background: '#ff5a8a', color: '#fff' }} onClick={async () => { setExportingDate(key); try { await onExport(recap.moments, key); } finally { setExportingDate(null); } }}>{exportingDate === key ? 'Exporting...' : 'Export'}</button>
                </div>
              </div>
            )}
          </div>
        );
      }))}
    </div>
  );
}

async function exportRecapVideo(moments, opts, onProgress) {
  const { durationPer = 3, title = 'My RAWLY Day' } = opts || {};
  const c = document.createElement('canvas');
  c.width = 720; c.height = 1280;
  const ctx = c.getContext('2d');
  const stream = c.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: 'video/webm', videoBitsPerSecond: 4000000 });
  const chunks = [];
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise(res => { rec.onstop = () => res(new Blob(chunks, { type: 'video/webm' })); });

  const loadMedia = (m) => new Promise(res => {
    if (isImgUrl(m.media)) { const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null); img.src = m.media; }
    else if (isVidUrl(m.media)) { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.oncanplay = () => res(v); v.onerror = () => res(null); v.src = m.media; }
    else res(null);
  });

  const loadFront = (m) => new Promise(res => {
    if (!m.frontMedia) return res(null);
    if (isImgUrl(m.frontMedia) || m.frontMedia.startsWith('data:image')) { const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null); img.src = m.frontMedia; }
    else res(null);
  });

  const drawFrame = async (m, elapsed) => {
    ctx.fillStyle = `hsl(${m.hue || 20} 45% 17%)`;
    ctx.fillRect(0, 0, c.width, c.height);
    const media = await loadMedia(m);
    if (media) {
      if (media.tagName === 'VIDEO') { try { await media.play(); media.currentTime = elapsed % (media.duration || 1); } catch (e) {} }
      const mw = media.videoWidth || media.width || 720;
      const mh = media.videoHeight || media.height || 1280;
      const scale = Math.max(c.width / mw, c.height / mh);
      const w = mw * scale; const h = mh * scale;
      ctx.drawImage(media, (c.width - w) / 2, (c.height - h) / 2, w, h);
    }

    // WISH — Front TOP-LEFT
    const front = await loadFront(m);
    if (front) {
      const fw = c.width * 0.28; const fh = (fw * 4) / 3; const px = 18; const py = 18;
      ctx.save(); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(px, py, fw, fh, 16); ctx.clip();
      ctx.drawImage(front, px, py, fw, fh); ctx.restore();
      ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(px, py, fw, fh, 16); ctx.stroke();
    }

    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, c.height - 200, c.width, 200);
    ctx.fillStyle = '#ffc247'; ctx.font = 'bold 48px system-ui'; ctx.textAlign = 'left';
    ctx.fillText('RAWLY', 40, c.height - 130);
    ctx.fillStyle = '#fff'; ctx.font = '28px system-ui';
    const cap = (m.caption || 'My RAWLY moment').slice(0, 32);
    ctx.fillText(cap, 40, c.height - 84);
    ctx.fillText(title, 40, c.height - 40);
  };

  rec.start();
  const fps = 30;
  const totalFrames = moments.length * durationPer * fps;
  for (let f = 0; f < totalFrames; f++) {
    const mi = Math.floor(f / (durationPer * fps));
    const m = moments[mi];
    const elapsed = (f % (durationPer * fps)) / fps;
    await drawFrame(m, elapsed);
    if (onProgress) onProgress(Math.floor((f / totalFrames) * 100));
    await new Promise(r => setTimeout(r, 1000 / fps));
  }
  rec.stop();
  const blob = await done;
  return blob;
}
