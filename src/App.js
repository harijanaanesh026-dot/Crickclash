import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, push, set, onValue, update, remove, get } from 'firebase/database';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, deleteUser } from 'firebase/auth';
import './App.css';

const firebaseConfig = {
  apiKey: "PASTE_API_KEY",
  authDomain: "crickclash-d30fe.firebaseapp.com",
  databaseURL: "https://crickclash-d30fe-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "crickclash-d30fe",
  storageBucket: "crickclash-d30fe.appspot.com",
  messagingSenderId: "PASTE_SENDER_ID",
  appId: "PASTE_APP_ID"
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

// ===== RealReactionsLeft — LEFT ONLY — Count ikkade matrame =====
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

      {/* ===== Bottom Nav — Photo laaga — Glossy Pill ===== */}
      <nav className="bnav">
        <button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}><span className="bnav-ico">🏠</span><span>Home</span></button>
        <button className={tab === 'clips' ? 'on' : ''} onClick={() => setTab('clips')}><span className="bnav-ico">🎬</span><span>Clips</span></button>
        <button className={`${tab === 'capture' ? 'on' : ''} bnav-center`} onClick={() => setTab('capture')}><span className="bnav-ico">📷</span><span>Capture</span></button>
        <button className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}><span className="bnav-ico">💬</span><span>Chat</span></button>
        <button className={tab === 'profile' ? 'on' : ''} onClick={() => setTab('profile')}><span className="bnav-ico">👤</span><span>Profile</span></button>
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

        {/* LEFT BOTTOM — Count ikkade matrame */}
        <div style={{ position: 'absolute', left: 12, bottom: 20, zIndex: 10 }} onClick={e => e.stopPropagation()}>
          <RealReactionsLeft postId={s.id} db={db} user={user} isStory={true} storyId={s.id} />
        </div>

        {/* RIGHT: 😊 → 💬 → ↗ — Count ledu */}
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
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('All');
  const [friends, setFriends] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showFriends, setShowFriends] = useState(false);
  const [activeSheet, setActiveSheet] = useState(null);
  const [selectedPost, setSelectedPost] = useState(null);
  const [showShare, setShowShare] = useState(null);
  const [showReactions, setShowReactions] = useState(null);

  useEffect(() => {
    return onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      const acc = Object.values(v).filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid));
      setFriends(acc.map(r => (r.fromId === user.uid ? r.toId : r.fromId)));
    });
  }, [db, user.uid]);

  const filtered = posts.filter(p => {
    const u = U(p.userId);
    if (filter === 'Friends' && !friends.includes(p.userId) && p.userId !== user.uid) return false;
    if (filter === 'Photos' && !['REAL', 'photo'].includes(p.type)) return false;
    if (filter === 'Clips' && !['REEL', 'reel'].includes(p.type)) return false;
    if (q.trim()) { const s = (p.caption || '') + ' ' + (u.name || '') + ' ' + (u.username || ''); if (!s.toLowerCase().includes(q.toLowerCase())) return false; }
    return true;
  });

  const categories = [
    { id: 'All', icon: '🏠', label: 'All' },
    { id: 'Friends', icon: '👥', label: 'Friends' },
    { id: 'Photos', icon: '📸', label: 'Photos' },
    { id: 'Clips', icon: '🎬', label: 'Clips' },
  ];

  if (selectedUser) return <UserProfileSheet userId={selectedUser} U={U} posts={posts} onClose={() => setSelectedUser(null)} user={user} profile={profile} showToast={showToast} />;

  return (
    <div>
      <div className="topbar"><b style={{ fontSize: 26 }}>Discover</b><button className="iconbtn" onClick={() => setTab('friends')}>👥</button></div>
      <div style={{ position: 'relative', margin: '6px 0 14px' }}>
        <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#888', fontSize: 18 }}>🔍</span>
        <input placeholder="Search posts, users..." value={q} onChange={e => setQ(e.target.value)} style={{ paddingLeft: 42, background: '#111', border: '1px solid #222' }} />
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {categories.map(c => (
          <button key={c.id} className={`chip ${filter === c.id ? 'on' : ''}`} onClick={() => setFilter(c.id)}>{c.icon} {c.label}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="center" style={{ marginTop: 30 }}><div style={{ fontSize: 52 }}>🔍</div><h2>No Results Found</h2><p className="small">Search vere name tho try chey.</p></div>
      ) : (
        <div className="grid3">
          {filtered.map(p => {
            const u = U(p.userId);
            return (
              <div key={p.id} className="cell" onClick={() => setSelectedPost(p)}>
                <DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} />
                {['REEL', 'reel'].includes(p.type) && <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>▶</span>}
                <div style={{ position: 'absolute', bottom: 4, left: 4, display: 'flex', alignItems: 'center', gap: 4, zIndex: 5 }}>
                  <div className="av" style={{ width: 22, height: 22, fontSize: 9, background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}</div>
                  <span style={{ fontSize: 10, fontWeight: 700, textShadow: '0 1px 4px #000' }}>@{u.username}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedPost && (
        <div className="backdrop" onClick={() => setSelectedPost(null)}>
          <div className="sheet" onClick={e => e.stopPropagation()} style={{ maxHeight: '92vh' }}>
            <div className="handle" />
            <div className="row-between" style={{ marginBottom: 12 }}>
              <div className="row"><div className="av" style={{ background: `hsl(${U(selectedPost.userId).hue} 55% 42%)` }}>{(U(selectedPost.userId).name || 'U')[0]}</div><div><b>{U(selectedPost.userId).name}</b><div className="small">@{U(selectedPost.userId).username} • {timeAgo(selectedPost.createdAt)} ago</div></div></div>
              <button className="iconbtn" onClick={() => setSelectedPost(null)}>X</button>
            </div>
            <div style={{ borderRadius: 16, overflow: 'hidden', aspectRatio: '1/1', position: 'relative' }}><DualMedia p={selectedPost} style={{ width: '100%', height: '100%' }} /></div>
            {selectedPost.caption && <p style={{ marginTop: 12, fontSize: 16 }}>{selectedPost.caption}</p>}
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button className="pill" style={{ flex: 1, background: '#fff', color: '#111' }} onClick={() => setShowReactions(selectedPost)}>😊 Real React</button>
              <button className="pill" style={{ flex: 1 }} onClick={() => setActiveSheet({ type: 'comments', postId: selectedPost.id })}>💬 Comments</button>
              <button className="pill" style={{ flex: 1 }} onClick={() => setShowShare(selectedPost)}>↗ Share</button>
            </div>
            <button className="pill" style={{ width: '100%', marginTop: 10, background: '#1a1a1a' }} onClick={() => { setSelectedPost(null); setSelectedUser(selectedPost.userId); }}>View Profile →</button>
          </div>
        </div>
      )}
      {activeSheet?.type === 'comments' && (
        <div className="backdrop" onClick={() => setActiveSheet(null)}>
          <div className="sheet" onClick={e => e.stopPropagation()}><div className="handle" /><div className="row-between"><b>Comments</b><button className="iconbtn" onClick={() => setActiveSheet(null)}>X</button></div><NestedComments postId={activeSheet.postId} user={user} profile={profile} db={db} /></div>
        </div>
      )}
      {showShare && <ShareSheet item={showShare} type={showShare.type === 'REEL' || showShare.type === 'reel' ? 'reel' : 'photo'} user={user} profile={profile} db={db} onClose={() => setShowShare(null)} showToast={showToast} />}
      {showReactions && <RealReactionSheet item={showReactions} type="photo" user={user} profile={profile} db={db} onClose={() => setShowReactions(null)} showToast={showToast} />}
    </div>
  );
}

// ===== RecapViewer =====
function RecapViewer({ recapView, onClose, getRecapFor, posts, stories, user, profile, db, onExport, exportState }) {
  const recap = getRecapFor(recapView.uid, recapView.dateKey);
  const [selected, setSelected] = useState(null);
  if (!recap.moments.length) return (
    <div className="backdrop" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}><div className="handle" /><div className="center" style={{ padding: 20 }}><div style={{ fontSize: 52 }}>📅</div><h2>No Moments</h2><p className="small">Ee roju emi post cheyaledu.</p><button className="pill" style={{ marginTop: 14 }} onClick={onClose}>Close</button></div></div></div>
  );
  const p = profile || {};
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()} style={{ maxHeight: '92vh' }}>
        <div className="handle" />
        <div className="row-between"><b style={{ fontSize: 18 }}>My RAWLY Day — {recapView.dateKey}</b><button className="iconbtn" onClick={onClose}>X</button></div>
        <p className="small" style={{ marginTop: 6 }}>{recap.moments.length} moments • {recapView.uid === user.uid ? 'Nee day' : 'Friend day'}</p>
        <div className="grid3" style={{ marginTop: 12 }}>
          {recap.moments.map(m => (
            <div key={m.id} className="cell" onClick={() => setSelected(m)}>
              {isImgUrl(m.media) ? <img src={m.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : isVidUrl(m.media) ? <video src={m.media} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ background: hue(m.hue || 20), width: '100%', height: '100%' }} />}
              {m.type === 'reel' && <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>▶</span>}
              {m.frontMedia && <img src={m.frontMedia} alt="" style={{ position: 'absolute', top: 4, left: 4, width: 26, height: 34, objectFit: 'cover', borderRadius: 6, border: '2px solid #000' }} />}
              <span style={{ position: 'absolute', bottom: 4, right: 4, fontSize: 9, background: 'rgba(0,0,0,.6)', padding: '2px 6px', borderRadius: 99 }}>{new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          ))}
        </div>
        {exportState?.exporting ? <p className="small center" style={{ marginTop: 12 }}>Exporting... {exportState.progress}%</p> : exportState?.url ? (
          <div className="card" style={{ marginTop: 12 }}><video src={exportState.url} controls style={{ width: '100%', borderRadius: 12 }} /><a href={exportState.url} download="rawly-recap.webm" style={{ display: 'block', textAlign: 'center', marginTop: 8, color: '#ffc247', fontWeight: 800 }}>⬇ Download Recap Video</a></div>
        ) : null}
        <button className="pill large" style={{ width: '100%', background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff', padding: 15, marginTop: 14 }} onClick={() => onExport(recap.moments)}>🎬 Export Recap Video</button>
        <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={onClose}>Close</button>
      </div>
      {selected && (
        <div className="backdrop" onClick={() => setSelected(null)} style={{ zIndex: 120 }}>
          <div className="sheet" onClick={e => e.stopPropagation()}><div className="handle" /><div style={{ borderRadius: 16, overflow: 'hidden', aspectRatio: '1/1' }}><DualMedia p={selected} style={{ width: '100%', height: '100%' }} /></div>{selected.caption && <p style={{ marginTop: 12 }}>{selected.caption}</p>}<button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={() => setSelected(null)}>Close</button></div>
        </div>
      )}
    </div>
  );
}

// ===== ShareSheet — Copy / WhatsApp / Instagram / X / Telegram / Save / Share =====
function ShareSheet({ item, type, user, profile, db, onClose, showToast }) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  if (!item) return null;
  const link = window.location.origin + (type === 'story' ? `/story/${item.id}` : `/post/${item.id}`);
  const text = `${profile?.username || 'RAWLY'} — ${item.caption || 'Check this on RAWLY'} ${link}`;
  const doCopy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); showToast('Link Copied!', link); setTimeout(() => setCopied(false), 2000); }
    catch { window.prompt('Copy this link:', link); }
  };
  const doSave = () => {
    setSaved(!saved);
    if (!saved) { const arr = JSON.parse(localStorage.getItem('rawly_saved') || '[]'); if (!arr.includes(item.id)) localStorage.setItem('rawly_saved', JSON.stringify([...arr, item.id])); showToast('Saved!', 'Saved lo kanipisthundi'); }
    else showToast('Unsaved', '');
  };
  const doNativeShare = async () => {
    try { if (navigator.share) await navigator.share({ title: 'RAWLY', text, url: link }); else doCopy(); }
    catch {}
  };
  const doOpen = (url) => window.open(url, '_blank', 'noopener,noreferrer');
  return (
    <div className="backdrop" onClick={onClose} style={{ zIndex: 130 }}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><b style={{ fontSize: 18 }}>Share {type === 'reel' ? 'Clip' : type === 'story' ? 'Story' : 'Photo'}</b><button className="iconbtn" onClick={onClose}>X</button></div>
        {item.caption && <p className="small" style={{ marginTop: 8 }}>{item.caption}</p>}
        <div className="share-grid">
          <button className="share-item" onClick={doCopy}><span>🔗</span>{copied ? 'Copied ✓' : 'Copy'}</button>
          <button className="share-item" onClick={() => doOpen(`https://wa.me/?text=${encodeURIComponent(text)}`)}><span>💚</span>WhatsApp</button>
          <button className="share-item" onClick={() => { doCopy(); doOpen('https://www.instagram.com/'); }}><span>📸</span>Instagram</button>
          <button className="share-item" onClick={() => doOpen(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`)}><span>𝕏</span>X</button>
          <button className="share-item" onClick={() => doOpen(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`)}><span>✈️</span>Telegram</button>
          <button className="share-item" onClick={doSave}><span>{saved ? '🔖' : '📌'}</span>{saved ? 'Saved' : 'Save'}</button>
          <button className="share-item" onClick={doNativeShare}><span>↗</span>Share</button>
          <button className="share-item" onClick={onClose}><span>✕</span>Close</button>
        </div>
        <div className="card" style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center' }}><span style={{ flex: 1, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{link}</span><button className="pill" onClick={doCopy}>{copied ? 'Copied ✓' : 'Copy'}</button></div>
      </div>
    </div>
  );
}

function ChatTab({ user, profile, allUsers, friends, db }) {
  const [chats, setChats] = useState([]);
  const [openChatId, setOpenChatId] = useState(null);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [search, setSearch] = useState('');
  const [showNewChat, setShowNewChat] = useState(false);

  useEffect(() => {
    if (!user) return;
    return onValue(ref(db, 'chats'), s => {
      const v = s.val() || {};
      const myChats = Object.entries(v).filter(([id, c]) => c.members?.includes(user.uid)).map(([id, c]) => ({ id, ...c }));
      myChats.sort((a, b) => new Date(b.lastMessageAt || b.createdAt || 0) - new Date(a.lastMessageAt || a.createdAt || 0));
      setChats(myChats);
    });
  }, [db, user]);

  const openChat = (id, otherId) => { setOpenChatId(id); setSelectedUserId(otherId); setShowNewChat(false); };
  const startNewChat = async (otherId) => {
    if (otherId === user.uid) { showToastMsg('Nee tho chat cheyalem'); return; }
    try {
      const ids = [user.uid, otherId].sort();
      const snap = await get(ref(db, 'chats'));
      const v = snap.val() || {};
      const existing = Object.entries(v).find(([id, c]) => c.members && c.members.length === 2 && c.members.includes(user.uid) && c.members.includes(otherId));
      if (existing) { openChat(existing[0], otherId); return; }
      const newRef = push(ref(db, 'chats'));
      await set(newRef, { members: ids, createdAt: new Date().toISOString(), lastMessage: '', lastMessageAt: new Date().toISOString() });
      openChat(newRef.key, otherId);
    } catch (e) { window.alert(e.message); }
  };
  const showToastMsg = (m) => { const t = document.createElement('div'); t.textContent = m; t.style.cssText = 'position:fixed;top:60px;left:50%;transform:translateX(-50%);background:#1a1a1a;padding:12px 18px;border-radius:12px;z-index:9999;color:#fff;font-size:14px;'; document.body.appendChild(t); setTimeout(() => t.remove(), 2000); };
  const otherIdOf = (c) => c.members?.find(m => m !== user.uid);

  if (openChatId) {
    const otherId = selectedUserId || otherIdOf(chats.find(c => c.id === openChatId) || {});
    const other = allUsers.find(u => u.id === otherId) || { name: 'User', username: 'user', hue: 100 };
    return <ChatRoom chatId={openChatId} other={other} otherId={otherId} user={user} profile={profile} db={db} onBack={() => setOpenChatId(null)} />;
  }

  const filteredUsers = allUsers.filter(u => u.id !== user.uid && (!search.trim() || (u.name || '').toLowerCase().includes(search.toLowerCase()) || (u.username || '').toLowerCase().includes(search.toLowerCase())));
  const filteredChats = chats.filter(c => { const oid = otherIdOf(c); const ou = allUsers.find(u => u.id === oid); return !search.trim() || (ou?.name || '').toLowerCase().includes(search.toLowerCase()) || (ou?.username || '').toLowerCase().includes(search.toLowerCase()); });

  return (
    <div>
      <div className="topbar"><b style={{ fontSize: 26 }}>Chat</b><button className="iconbtn" onClick={() => setShowNewChat(!showNewChat)}>{showNewChat ? 'X' : '✏️'}</button></div>
      <div style={{ position: 'relative', margin: '6px 0 14px' }}>
        <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#888' }}>🔍</span>
        <input placeholder="Search friends..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 42, background: '#111', border: '1px solid #222' }} />
      </div>
      {showNewChat && (
        <div className="card" style={{ marginBottom: 14 }}>
          <b>New Chat — Friends</b>
          {filteredUsers.length === 0 ? <p className="small" style={{ marginTop: 8 }}>Friends leru. Friends tab lo add chey.</p> : filteredUsers.slice(0, 10).map(u => (
            <div key={u.id} className="row-between" style={{ marginTop: 10 }}>
              <div className="row"><div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">@{u.username}</div></div></div>
              <button className="pill" onClick={() => startNewChat(u.id)}>Chat →</button>
            </div>
          ))}
        </div>
      )}
      <div className="section-caption">Chats</div>
      {filteredChats.length === 0 ? (
        <div className="center" style={{ padding: '30px 0' }}><div style={{ fontSize: 52 }}>💬</div><h2 style={{ marginTop: 10 }}>No Chats Yet</h2><p className="small">Friends tho chat start chey.</p><button className="pill" style={{ marginTop: 12 }} onClick={() => setShowNewChat(true)}>Start New Chat</button></div>
      ) : filteredChats.map(c => {
        const oid = otherIdOf(c);
        const ou = allUsers.find(u => u.id === oid) || { name: 'User', username: 'user', hue: 100 };
        return (
          <div key={c.id} className="card row-between" style={{ marginTop: 8 }} onClick={() => openChat(c.id, oid)}>
            <div className="row"><div className="av" style={{ background: `hsl(${ou.hue} 55% 42%)` }}>{ou.photo ? <img src={ou.photo} alt="" /> : (ou.name || 'U')[0]}</div><div><b>{ou.name}</b><div className="small">@{ou.username} • {c.lastMessage ? c.lastMessage.slice(0, 30) : 'Say hi 👋'}</div></div></div>
            <span>›</span>
          </div>
        );
      })}
    </div>
  );
}

function ChatRoom({ chatId, other, otherId, user, profile, db, onBack }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [img, setImg] = useState(null);
  const [otherTyping, setOtherTyping] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    return onValue(ref(db, `chats/${chatId}/messages`), s => {
      const v = s.val() || {};
      setMessages(Object.entries(v).map(([id, m]) => ({ id, ...m })).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)));
    });
  }, [chatId, db]);

  useEffect(() => {
    return onValue(ref(db, `chats/${chatId}/typing/${otherId}`), s => setOtherTyping(!!s.val()));
  }, [chatId, db, otherId]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, otherTyping]);

  const send = async () => {
    if (!text.trim() && !img) return;
    const payload = { senderId: user.uid, senderName: profile?.name || 'You', text: text.trim(), image: img || '', createdAt: new Date().toISOString() };
    await push(ref(db, `chats/${chatId}/messages`), payload);
    await update(ref(db, `chats/${chatId}`), { lastMessage: text.trim() || '📷 Photo', lastMessageAt: new Date().toISOString() });
    await set(ref(db, `chats/${chatId}/typing/${user.uid}`), false);
    setText(''); setImg(null);
  };

  const onTyping = async (val) => {
    setText(val);
    await set(ref(db, `chats/${chatId}/typing/${user.uid}`), !!val.trim());
  };

  const onImg = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => setImg(r.result);
    r.readAsDataURL(f);
  };

  return (
    <div style={{ paddingBottom: 20 }}>
      <div className="topbar"><button className="iconbtn" onClick={onBack}>‹</button><div className="row"><div className="av sm" style={{ background: `hsl(${other.hue} 55% 42%)` }}>{other.photo ? <img src={other.photo} alt="" /> : (other.name || 'U')[0]}</div><div><b>{other.name}</b><div className="small">@{other.username}</div></div></div><button className="iconbtn">📞</button></div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 320 }}>
        {messages.length === 0 ? <p className="small center" style={{ marginTop: 40 }}>No messages yet — Say hi 👋</p> : messages.map(m => {
          const mine = m.senderId === user.uid;
          return (
            <div key={m.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '78%', background: mine ? '#fff' : '#1a1a1a', color: mine ? '#111' : '#fff', padding: '10px 14px', borderRadius: 18, borderBottomRightRadius: mine ? 6 : 18, borderBottomLeftRadius: mine ? 18 : 6 }}>
              {m.image && <img src={m.image} alt="" style={{ width: '100%', borderRadius: 12, marginBottom: 6 }} />}
              {m.text && <div style={{ fontSize: 15 }}>{m.text}</div>}
              <div style={{ fontSize: 10, opacity: .6, marginTop: 4, textAlign: 'right' }}>{new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</div>
            </div>
          );
        })}
        {otherTyping && <div style={{ alignSelf: 'flex-start', background: '#1a1a1a', padding: '10px 14px', borderRadius: 18, fontSize: 14 }}>Typing...</div>}
        <div ref={endRef} />
      </div>
      {img && <div style={{ position: 'relative', marginTop: 12, width: 120 }}><img src={img} alt="" style={{ width: 120, borderRadius: 12 }} /><button className="iconbtn" style={{ position: 'absolute', top: -8, right: -8 }} onClick={() => setImg(null)}>X</button></div>}
      <div className="chat-input" style={{ marginTop: 14, background: '#111', borderRadius: 99, padding: '4px 4px 4px 14px' }}>
        <label style={{ fontSize: 20, cursor: 'pointer' }}>📷<input type="file" accept="image/*" hidden onChange={onImg} /></label>
        <input placeholder="Message..." value={text} onChange={e => onTyping(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} style={{ background: 'transparent', padding: '10px 0' }} />
        <button className="send" onClick={send}>➤</button>
      </div>
    </div>
);
}

// ===== ReactionBar — RIGHT SIDE — Count LEHU, Button matrame =====
function ReactionBar({ postId, user, db, side, isStory, storyId }) {
  const [reactions, setReactions] = useState({});
  const [realmojis, setRealmojis] = useState({});
  const [showPicker, setShowPicker] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const basePath = isStory ? `stories/${storyId}` : `posts/${postId}`;
  const EMOJIS = ['❤️', '🔥', '😂', '😮', '😢', '👏', '😍', '🤯'];

  useEffect(() => {
    const u1 = onValue(ref(db, `${basePath}/reactions`), s => setReactions(s.val() || {}));
    const u2 = onValue(ref(db, `${basePath}/realmojis`), s => setRealmojis(s.val() || {}));
    return () => { u1(); u2(); };
  }, [postId, db, basePath]);

  const myReaction = reactions[user?.uid];
  const myRealmoji = realmojis[user?.uid];
  // ❌ top3 / counts — THEESESAM — RIGHT lo count vaddu

  const doEmoji = async (e) => {
    await set(ref(db, `${basePath}/reactions/${user.uid}`), e);
    setShowPicker(false);
  };
  const doRealmoji = async (emoji) => {
    const image = `https://api.dicebear.com/9.x/personas/svg?seed=${user.uid}-${emoji}&backgroundColor=${encodeURIComponent('ffd5dc,ffdfbf')}`;
    await set(ref(db, `${basePath}/realmojis/${user.uid}`), { emoji, image, createdAt: new Date().toISOString() });
    setShowPicker(false);
  };

  return (
    <div style={{ position: 'relative' }}>
      <button className="act" onClick={() => { setShowPicker(!showPicker); setShowAll(false); }} style={{ fontSize: myRealmoji ? 0 : 24 }}>
        {myRealmoji ? <img src={myRealmoji.image} alt="" style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', border: '2px solid #ffc247' }} /> : (myReaction || '😊')}
      </button>

      {showPicker && (
        <div style={{ position: 'absolute', bottom: 44, right: 0, background: '#1c1c1c', borderRadius: 16, padding: 10, zIndex: 30, width: 260, boxShadow: '0 10px 30px rgba(0,0,0,.6)', border: '1px solid #333' }}>
          <div className="row-between"><b style={{ fontSize: 14 }}>Real Reaction</b><button onClick={() => setShowPicker(false)} style={{ background: 'none', border: 'none', color: '#fff' }}>X</button></div>
          <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
            {EMOJIS.map(e => (
              <button key={e} onClick={() => doEmoji(e)} style={{ fontSize: 24, background: myReaction === e ? '#333' : 'transparent', border: 'none', borderRadius: 10, width: 40, height: 40 }}>{e}</button>
            ))}
          </div>
          <button className="pill" style={{ width: '100%', marginTop: 8, background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff' }} onClick={() => doRealmoji('❤️')}>📸 RealMoji — Selfie Teesko</button>
          <button className="pill" style={{ width: '100%', marginTop: 6 }} onClick={() => { setShowPicker(false); setShowAll(true); }}>See All Reactions →</button>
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
                <img src={r.image} alt="" style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }} />
                <div><b>{uid === user.uid ? 'You' : 'Friend'}</b><div className="small">{r.emoji} • RealMoji</div></div>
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
    </div>
  );
}

// ===== PostCard — Home Feed =====
function PostCard({ p, user, profile, U, db, showToast, posts, onOpenMenu, savedIds, onToggleSave, onRepost, onView }) {
  const [showComments, setShowComments] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showUser, setShowUser] = useState(false);
  const [imgError, setImgError] = useState(false);
  const u = U(p.userId);
  const isMine = p.userId === user.uid;
  const saved = savedIds?.includes(p.id);

  useEffect(() => { onView(p.id); }, []);

  return (
    <div className="post">
      <div className="post-head">
        <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }} onClick={() => setShowUser(true)}>
          {u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}
        </div>
        <div style={{ flex: 1 }} onClick={() => setShowUser(true)}>
          <div><b>@{u.username}</b>{p.isLate && <span style={{ background: '#ff3b30', color: '#fff', fontSize: 10, padding: '2px 6px', borderRadius: 99, marginLeft: 6 }}>Late</span>}</div>
          <div className="small">{timeAgo(p.createdAt)} ago {p.location ? `• 📍 ${p.location}` : ''}</div>
        </div>
        <button className="iconbtn" onClick={() => onOpenMenu()}>⋯</button>
      </div>

      <div className="media" style={{ position: 'relative' }}>
        {!imgError ? (
          <DualMedia p={p} />
        ) : (
          <div style={{ width: '100%', height: '100%', background: hue(p.hue || 20), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>📸</div>
        )}
        {/* Caption — Media paina */}
        {p.caption && <div className="media-cap">{p.caption}</div>}

        {/* LEFT BOTTOM — Real Reactions + Count — OKKATE */}
        <div style={{ position: 'absolute', left: 12, bottom: 12, zIndex: 10 }}>
          <RealReactionsLeft postId={p.id} db={db} user={user} />
        </div>

        {/* RIGHT — 😊 → 💬 → ↗ — Count ledu */}
        <div style={{ position: 'absolute', right: 12, bottom: 12, display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center', zIndex: 10 }}>
          <div style={{ background: '#fff', width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ReactionBar postId={p.id} user={user} db={db} side="right" />
          </div>
          <button className="act" onClick={() => setShowComments(!showComments)} style={{ filter: 'drop-shadow(0 2px 4px #000)' }}>💬</button>
          <button className="act" onClick={() => setShowShare(true)} style={{ filter: 'drop-shadow(0 2px 4px #000)' }}>↗</button>
        </div>
      </div>

      <div className="post-stats">
        <div className="row-between">
          <span className="small">👁 {fmtNum(p.views || 0)} views • 💬 <CommentsCount postId={p.id} db={db} /> comments</span>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={() => onToggleSave(p.id)} style={{ background: 'none', border: 'none', fontSize: 20 }}>{saved ? '🔖' : '📌'}</button>
            <button onClick={() => { onRepost(p); }} style={{ background: 'none', border: 'none', fontSize: 20 }}>🔁</button>
          </div>
        </div>
        {showComments && <NestedComments postId={p.id} user={user} profile={profile} db={db} />}
      </div>

      {showShare && <ShareSheet item={p} type="photo" user={user} profile={profile} db={db} onClose={() => setShowShare(false)} showToast={showToast} />}
      {showUser && <UserProfileSheet userId={p.userId} U={U} posts={posts} onClose={() => setShowUser(false)} user={user} profile={profile} showToast={showToast} />}
    </div>
  );
}

// ===== ClipsTab =====
function ClipsTab({ user, profile, posts, U, db, showToast, setTab }) {
  const [idx, setIdx] = useState(0);
  const [showShare, setShowShare] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const clips = posts.filter(p => p.type === 'REEL' || p.type === 'reel' || p.type === 'CLIP');
  const clip = clips[idx];
  const u = clip ? U(clip.userId) : null;

  if (clips.length === 0) return (
    <div className="center" style={{ paddingTop: 60 }}>
      <div style={{ fontSize: 60 }}>🎬</div>
      <h2 style={{ marginTop: 12 }}>No Clips Yet</h2>
      <p className="small">First Clip — Nuvve Teesko!</p>
      <button className="pill large" style={{ width: '100%', background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff', padding: 14, marginTop: 16 }} onClick={() => setTab('capture')}>Create Clip</button>
    </div>
  );

  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <b style={{ fontSize: 24 }}>Clips</b>
        <button className="pill" onClick={() => { setTab('capture'); }}>+ New Clip</button>
      </div>

      <div className="post" style={{ position: 'relative' }}>
        <div style={{ position: 'relative', width: '100%', aspectRatio: '9/16', background: '#111', borderRadius: 20, overflow: 'hidden' }}>
          <DualMedia p={clip} style={{ width: '100%', height: '100%', borderRadius: 0 }} />

          {/* Top — User */}
          <div style={{ position: 'absolute', top: 12, left: 12, right: 12, display: 'flex', alignItems: 'center', gap: 10, zIndex: 10 }}>
            <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
            <div style={{ flex: 1 }}><b style={{ textShadow: '0 1px 6px #000' }}>@{u.username}</b><div className="small" style={{ color: '#ddd', textShadow: '0 1px 4px #000' }}>{timeAgo(clip.createdAt)} ago</div></div>
            <span style={{ background: 'rgba(0,0,0,.5)', padding: '4px 10px', borderRadius: 99, fontSize: 12 }}>🎬 Clip {idx + 1}/{clips.length}</span>
          </div>

          {/* Caption — Media paina */}
          {clip.caption && <div className="media-cap" style={{ bottom: 70 }}>{clip.caption}</div>}

          {/* LEFT BOTTOM — Count ikkade matrame */}
          <div style={{ position: 'absolute', left: 12, bottom: 16, zIndex: 10 }}>
            <RealReactionsLeft postId={clip.id} db={db} user={user} />
          </div>

          {/* RIGHT — Count ledu */}
          <div style={{ position: 'absolute', right: 12, bottom: 16, display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center', zIndex: 10 }}>
            <div style={{ background: '#fff', width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ReactionBar postId={clip.id} user={user} db={db} side="right" />
            </div>
            <button className="act" onClick={() => setShowComments(!showComments)} style={{ filter: 'drop-shadow(0 2px 4px #000)' }}>💬</button>
            <button className="act" onClick={() => setShowShare(true)} style={{ filter: 'drop-shadow(0 2px 4px #000)' }}>↗</button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, padding: 12 }}>
          <button className="pill" style={{ flex: 1 }} disabled={idx === 0} onClick={() => setIdx(idx - 1)}>‹ Prev</button>
          <button className="pill" style={{ flex: 1, background: '#fff', color: '#111' }} disabled={idx >= clips.length - 1} onClick={() => setIdx(idx + 1)}>Next ›</button>
        </div>
        {showComments && <div style={{ padding: '0 12px 12px' }}><NestedComments postId={clip.id} user={user} profile={profile} db={db} /></div>}
      </div>

      {showShare && <ShareSheet item={clip} type="reel" user={user} profile={profile} db={db} onClose={() => setShowShare(false)} showToast={showToast} />}
    </div>
  );
}

function CaptureTab({ setTab, showToast, db, user, profile, startMode, onModeUsed, allUsers }) {
  const [mode, setMode] = useState(startMode || 'photo');
  const [step, setStep] = useState('choose');
  const [frontImage, setFrontImage] = useState('');
  const [backImage, setBackImage] = useState('');
  const [dualMode, setDualMode] = useState(false);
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
  const [location, setLocation] = useState('');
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
      showToast('Live Camera On', 'Front + Back Dual Ready');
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
    if (isLive) {
      const fC = frontCanvasRef.current, bC = backCanvasRef.current;
      if (fC && frontVideoRef.current) {
        const fv = frontVideoRef.current;
        fC.width = fv.videoWidth || 480; fC.height = fv.videoHeight || 640;
        const ctx = fC.getContext('2d'); ctx.drawImage(fv, 0, 0, fC.width, fC.height);
        if (dualMode) addWatermark(fC);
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
    }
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

  const uploadFile = (e, which) => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { if (which === 'front') setFrontImage(r.result); else setBackImage(r.result); setStep('send'); };
    r.readAsDataURL(f);
  };

  const doSend = async () => {
    if (!backImage && !frontImage) { showToast('Photo ledu', 'Mundhu photo teesko'); return; }
    try {
      const payload = {
        userId: safeUid(user), username: safeName(profile), caption: caption || '',
        media: backImage || frontImage, frontMedia: dualMode || frontImage ? frontImage : '',
        type: mode === 'reel' ? 'REEL' : mode === 'story' ? 'STORY' : 'REAL',
        hue: Math.floor(Math.random() * 360), createdAt: new Date().toISOString(),
        location: location || '', musicName: selectedMusic?.name || '', views: 0,
        isLate: new Date().getHours() >= 22
      };
      if (mode === 'story') await push(ref(db, 'stories'), payload);
      else await push(ref(db, 'posts'), payload);
      showToast(mode === 'story' ? 'Story Posted! 🎉' : 'RAWLY Posted! 🎉', caption ? caption.slice(0, 30) : '');
      setStep('choose'); setFrontImage(''); setBackImage(''); setCaption(''); setLocation('');
      setTab('home');
    } catch (e) { window.alert('Post Fail: ' + e.message); }
  };

  if (step === 'choose') return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}><b style={{ fontSize: 24 }}>Capture</b><span className="small">No Filters. Only Real.</span></div>
      <div className="seg">
        <button className={mode === 'photo' ? 'on photo' : ''} onClick={() => setMode('photo')}>📸 Photo</button>
        <button className={mode === 'reel' ? 'on reel' : ''} onClick={() => setMode('reel')}>🎬 Reel</button>
        <button className={mode === 'story' ? 'on story' : ''} onClick={() => setMode('story')}>✨ Story</button>
      </div>
      <label className="capture-choose"><span className="capture-choose-icon">📷</span><div style={{ flex: 1 }}><b>Take {mode === 'photo' ? 'Photo' : mode === 'reel' ? 'Reel' : 'Story'}</b><div className="small">Front + Back Dual • 2 min lo</div></div><span>›</span><input type="file" accept="image/*,video/*" capture="environment" hidden onChange={e => uploadFile(e, 'back')} /></label>
      <label className="capture-choose"><span className="capture-choose-icon">🖼️</span><div style={{ flex: 1 }}><b>Upload from Gallery</b><div className="small">Gallery nunchi photo / video</div></div><span>›</span><input type="file" accept="image/*,video/*" hidden onChange={e => uploadFile(e, 'back')} /></label>
      <div className="capture-choose" onClick={() => { setStep('camera'); }}><span className="capture-choose-icon">🎥</span><div style={{ flex: 1 }}><b>Open Live Camera</b><div className="small">Dual Camera • Zoom • Flash • Music</div></div><span>›</span></div>
      <div className="card" style={{ marginTop: 6 }}>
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
        <b style={{ fontSize: 18 }}>{mode === 'photo' ? '📸 Photo' : mode === 'reel' ? '🎬 Reel' : '✨ Story'}</b>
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
              <div style={{ position: 'absolute', top: 14, left: 14, width: '28%', aspectRatio: '3/4', borderRadius: 16, overflow: 'hidden', border: '3px solid #000', boxShadow: '0 6px 20px rgba(0,0,0,.6)', zIndex: 5 }}>
                <video ref={frontVideoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            )}
          </>
        ) : (
          <div className="sim" onClick={startLive}>📷<br />Tap to Start Camera<br /><span className="viewfinder-caption">Front + Back Dual</span></div>
        )}
        {timer > 0 && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 90, fontWeight: 900, background: 'rgba(0,0,0,.4)', zIndex: 10 }}>{timer}</div>}
        {recording && <div style={{ position: 'absolute', top: 12, right: 12, zIndex: 10 }}><span className="rec-timer">● REC {elapsed}s / 15s</span></div>}
        <canvas ref={frontCanvasRef} hidden /><canvas ref={backCanvasRef} hidden />
      </div>

      <div className="zoom-row">
        {[0.5, 1, 2].map(z => <button key={z} className={zoom === z ? 'on' : ''} onClick={() => handleZoom(z)}>{z}x</button>)}
      </div>

      <div className="camera-bottom">
        <label className="camera-thumb">🖼️<input type="file" accept="image/*,video/*" hidden onChange={e => uploadFile(e, 'back')} /></label>
        <button className={`shutter ${mode} ${recording ? 'stop' : ''}`} onClick={handleShutter}><div /></button>
        <button className="camera-thumb" onClick={() => { if (!isLive) startLive(); else stopStreams(); }}>{isLive ? '⏹' : '▶'}</button>
      </div>

      <div className="seg camera-seg">
        <button className={mode === 'photo' ? 'on photo' : ''} onClick={() => setMode('photo')}>Photo</button>
        <button className={mode === 'reel' ? 'on reel' : ''} onClick={() => setMode('reel')}>Reel</button>
        <button className={mode === 'story' ? 'on story' : ''} onClick={() => setMode('story')}>Story</button>
      </div>
      <p className="small center">Timer: <b style={{ color: '#fff' }} onClick={() => setTimer(3)}>3s</b> • Dual: {dualMode ? 'ON' : 'OFF'} • Zoom: {zoom}x</p>
    </div>
  );

  // ===== SEND Screen =====
  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <button className="iconbtn" onClick={() => setStep('choose')}>‹</button>
        <b style={{ fontSize: 18 }}>Send RAWLY</b>
        <span style={{ width: 38 }} />
      </div>
      <div style={{ position: 'relative', width: '100%', aspectRatio: '3/4', borderRadius: 20, overflow: 'hidden', background: '#111' }}>
        {backImage ? (isVidUrl(backImage) ? <video src={backImage} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={backImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />) : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>📸</div>}
        {frontImage && <div style={{ position: 'absolute', top: 14, left: 14, width: '28%', aspectRatio: '3/4', borderRadius: 16, overflow: 'hidden', border: '3px solid #000' }}>{isVidUrl(frontImage) ? <video src={frontImage} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={frontImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>}
        {caption && <div style={{ position: 'absolute', left: 12, right: 12, bottom: 12, color: '#fff', textShadow: '0 1px 6px #000', fontWeight: 600 }}>{caption}</div>}
      </div>
      <input placeholder="Add a caption... #rawly" value={caption} onChange={e => setCaption(e.target.value)} style={{ marginTop: 12 }} />
      <input placeholder="📍 Add Location — ex: Hyderabad" value={location} onChange={e => setLocation(e.target.value)} style={{ marginTop: 8 }} />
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
      <button className="pill large" style={{ width: '100%', background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff', padding: 15, marginTop: 14 }} onClick={doSend}>Send RAWLY →</button>
      <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => setStep('choose')}>Retake</button>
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

  const others = allUsers.filter(u => u.id !== user.uid && (u.username || '').toLowerCase().includes(q.toLowerCase()) || (u.name || '').toLowerCase().includes(q.toLowerCase()));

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
                <button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => acceptReq(r)}>Accept</button>
                <button className="pill" onClick={() => rejectReq(r)}>X</button>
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
          <button className="pill" style={{ background: sent.includes(u.id) ? '#1a1a1a' : '#fff', color: sent.includes(u.id) ? '#888' : '#111' }} onClick={() => !sent.includes(u.id) && sendReq(u)}>{sent.includes(u.id) ? 'Requested' : 'Add Friend'}</button>
        </div>
      ))}
      <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={() => setTab('chat')}>Go to Chat →</button>
    </div>
  );
}

function ProfileTab({ user, profile, friends, posts, stories, showToast, db, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, exportState, onOpenSettings }) {
  const [tab2, setTab2] = useState('photos');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile?.name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [showFriends, setShowFriends] = useState(false);
  const [showRecaps, setShowRecaps] = useState(false);

  useEffect(() => { setName(profile?.name || ''); setBio(profile?.bio || ''); }, [profile]);

  const myPosts = posts.filter(p => p.userId === user.uid);
  const photos = myPosts.filter(p => p.type === 'REAL' || p.type === 'photo');
  const clips = myPosts.filter(p => p.type === 'REEL' || p.type === 'reel' || p.type === 'CLIP');
  const myStories = stories.filter(s => s.userId === user.uid);
  const recapDates = getAllRecapDates(user.uid);
  const savedPosts = posts.filter(p => JSON.parse(localStorage.getItem('rawly_saved') || '[]').includes(p.id));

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
              <button className="pill" style={{ flex: 1, background: '#fff', color: '#111' }} onClick={saveProfile}>Save</button>
              <button className="pill" style={{ flex: 1 }} onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <>
            <h2 style={{ marginTop: 12 }}>{profile?.name}</h2>
            <p className="small">@{profile?.username} • {profile?.bio}</p>
            <button className="pill" style={{ marginTop: 10 }} onClick={() => setEditing(true)}>✏️ Edit Profile</button>
          </>
        )}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 28, margin: '16px 0' }}>
          <div onClick={() => setTab2('photos')}><div className="stat-num">{photos.length}</div><div className="stat-label">Photos</div></div>
          <div onClick={() => setTab2('clips')}><div className="stat-num">{clips.length}</div><div className="stat-label">Clips</div></div>
          <div onClick={() => setShowFriends(true)}><div className="stat-num">{friends.length}</div><div className="stat-label">Friends</div></div>
        </div>
      </div>

      {/* Recap */}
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
                  <button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => setRecapView({ uid: user.uid, dateKey: dk })}>▶ Play</button>
                </div>
              );
            })}
            {exportState.exporting && <p className="small" style={{ marginTop: 8 }}>Exporting... {exportState.progress}%</p>}
            {exportState.url && <a href={exportState.url} download="rawly-recap.webm" style={{ color: '#ffc247', fontSize: 14 }}>⬇ Download Recap Video</a>}
          </div>
        )}
      </div>

      <div className="seg2">
        <button className={tab2 === 'photos' ? 'on' : ''} onClick={() => setTab2('photos')}>📸 Photos</button>
        <button className={tab2 === 'clips' ? 'on' : ''} onClick={() => setTab2('clips')}>🎬 Clips</button>
        <button className={tab2 === 'saved' ? 'on' : ''} onClick={() => setTab2('saved')}>🔖 Saved</button>
      </div>

      {tab2 === 'photos' && (photos.length === 0 ? <p className="small center" style={{ padding: 20 }}>No photos yet — Capture nunchi teesko.</p> : <div className="grid3">{photos.map(p => (<div key={p.id} className="cell"><DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /></div>))}</div>)}
      {tab2 === 'clips' && (clips.length === 0 ? <p className="small center" style={{ padding: 20 }}>No clips yet.</p> : <div className="grid3">{clips.map(p => (<div key={p.id} className="cell tall"><DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /><span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>▶</span></div>))}</div>)}
      {tab2 === 'saved' && (savedPosts.length === 0 ? <p className="small center" style={{ padding: 20 }}>No saved posts.</p> : <div className="grid3">{savedPosts.map(p => (<div key={p.id} className="cell"><DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /></div>))}</div>)}

      <p className="small center" style={{ marginTop: 16 }}>My Stories — {myStories.length} • Active 24h</p>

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
    </div>
  );
}

// ===== DiscoverTab =====
function DiscoverTab({ posts, U, user, profile, db, showToast, setTab }) {
  const [q, setQ] = useState('');
  const [showShare, setShowShare] = useState(null);
  const filtered = posts.filter(p => (p.caption || '').toLowerCase().includes(q.toLowerCase()) || (p.username || '').toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}><b style={{ fontSize: 24 }}>Discover</b><button className="iconbtn" onClick={() => setTab('home')}>X</button></div>
      <input placeholder="🔍 Search posts, people, captions..." value={q} onChange={e => setQ(e.target.value)} />
      <div className="chiprow" style={{ marginTop: 12 }}>
        <button className="chip on">All</button><button className="chip">Photos</button><button className="chip">Clips</button><button className="chip">Stories</button>
      </div>
      {filtered.length === 0 ? <p className="small center" style={{ padding: 30 }}>Emi dorakaledu — Verela search chey.</p> : (
        <div className="grid3">
          {filtered.map(p => (
            <div key={p.id} className="cell" onClick={() => setShowShare(p)}>
              <DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} />
              {p.caption && <span style={{ position: 'absolute', left: 6, bottom: 6, fontSize: 11, color: '#fff', textShadow: '0 1px 4px #000', zIndex: 5 }}>{(p.caption || '').slice(0, 18)}</span>}
            </div>
          ))}
        </div>
      )}
      {showShare && <ShareSheet item={showShare} type="photo" user={user} profile={profile} db={db} onClose={() => setShowShare(null)} showToast={showToast} />}
    </div>
  );
}

// ===== ShareSheet — Copy + WhatsApp + Instagram + X + Telegram + Save + Share =====
function ShareSheet({ item, type, user, profile, db, onClose, showToast }) {
  const [copied, setCopied] = useState(false);
  const link = window.location.origin + '/' + (type === 'story' ? 'story/' : 'post/') + item.id;
  const text = `${item.caption || 'Check this RAWLY!'} — ${link}`;

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); showToast('Link Copied!', ''); setTimeout(() => setCopied(false), 2000); }
    catch { window.alert(link); }
  };
  const openApp = (url) => window.open(url, '_blank');

  const saveImage = async () => {
    try {
      const src = item.media || item.frontMedia || '';
      if (!src) { showToast('Save Fail', 'Media ledu'); return; }
      const a = document.createElement('a'); a.href = src; a.download = `rawly-${item.id}.jpg`; a.click();
      showToast('Saved!', 'Gallery lo save ayindhi');
    } catch { showToast('Save Fail', 'Malli try chey'); }
  };

  const nativeShare = async () => {
    try {
      if (navigator.share) await navigator.share({ title: 'RAWLY', text: item.caption || 'Check this RAWLY!', url: link });
      else copyLink();
    } catch {}
  };

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><b style={{ fontSize: 18 }}>Share {type === 'story' ? 'Story' : type === 'reel' ? 'Clip' : 'Photo'}</b><button className="iconbtn" onClick={onClose}>X</button></div>
        {item.caption && <p style={{ marginTop: 8 }}>{item.caption}</p>}
        <div className="share-grid">
          <button className="share-item" onClick={copyLink}><span>🔗</span>{copied ? 'Copied!' : 'Copy'}</button>
          <button className="share-item" onClick={() => openApp(`https://wa.me/?text=${encodeURIComponent(text)}`)}><span style={{ color: '#25D366' }}>💬</span>WhatsApp</button>
          <button className="share-item" onClick={() => openApp(`https://www.instagram.com/`)}><span style={{ color: '#E1306C' }}>📸</span>Instagram</button>
          <button className="share-item" onClick={() => openApp(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`)}><span>𝕏</span>X</button>
          <button className="share-item" onClick={() => openApp(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(item.caption || 'RAWLY')}`)}><span style={{ color: '#229ED9' }}>✈️</span>Telegram</button>
          <button className="share-item" onClick={saveImage}><span>⬇️</span>Save</button>
          <button className="share-item" onClick={nativeShare}><span>↗</span>More</button>
          <button className="share-item" onClick={onClose}><span>✖️</span>Close</button>
        </div>
        <div className="card" style={{ marginTop: 12, background: '#1a1a1a' }}>
          <div className="small">Link</div><div style={{ fontSize: 13, wordBreak: 'break-all', marginTop: 4 }}>{link}</div>
        </div>
        <button className="pill" style={{ width: '100%', marginTop: 12, background: '#fff', color: '#111', padding: 14 }} onClick={nativeShare}>Share RAWLY →</button>
      </div>
    </div>
  );
}

// ===== ChatTab =====
function ChatTab({ user, profile, allUsers, friends, db }) {
  const [selected, setSelected] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [q, setQ] = useState('');

  const chatId = (a, b) => [a, b].sort().join('_');

  useEffect(() => {
    if (!selected) return;
    return onValue(ref(db, `chats/${chatId(user.uid, selected.id)}/messages`), s => {
      const v = s.val() || {};
      setMsgs(Object.entries(v).map(([id, m]) => ({ id, ...m })).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)));
    });
  }, [selected, db, user.uid]);

  const sendMsg = async () => {
    if (!text.trim() || !selected) return;
    await push(ref(db, `chats/${chatId(user.uid, selected.id)}/messages`), { fromId: user.uid, text: text.trim(), createdAt: new Date().toISOString() });
    setText('');
  };

  if (selected) {
    return (
      <div>
        <div className="row-between" style={{ padding: '12px 0' }}>
          <div className="row">
            <button className="iconbtn" onClick={() => setSelected(null)}>‹</button>
            <div className="av sm" style={{ background: `hsl(${selected.hue} 55% 42%)` }}>{selected.photo ? <img src={selected.photo} alt="" /> : (selected.name || 'U')[0]}</div>
            <div><b>{selected.name}</b><div className="small">@{selected.username} • Online</div></div>
          </div>
          <button className="iconbtn">📞</button>
        </div>
        <div style={{ minHeight: '55vh', paddingBottom: 10 }}>
          {msgs.length === 0 ? <div className="center" style={{ paddingTop: 60 }}><div style={{ fontSize: 48 }}>💬</div><p className="small" style={{ marginTop: 10 }}>Say Hi to {selected.name}!</p></div>
            : msgs.map(m => (
              <div key={m.id} style={{ display: 'flex', justifyContent: m.fromId === user.uid ? 'flex-end' : 'flex-start', marginBottom: 8 }}>
                <div style={{ background: m.fromId === user.uid ? '#fff' : '#1a1a1a', color: m.fromId === user.uid ? '#111' : '#fff', padding: '10px 14px', borderRadius: 18, maxWidth: '75%', fontSize: 15 }}>{m.text}<div className="small" style={{ color: m.fromId === user.uid ? '#666' : '#888', fontSize: 10, marginTop: 4 }}>{timeAgo(m.createdAt)} ago</div></div>
              </div>
            ))}
        </div>
        <div className="chat-input" style={{ position: 'sticky', bottom: 90, background: '#111', borderRadius: 99, padding: '4px 4px 4px 14px' }}>
          <input placeholder="Message..." value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendMsg()} />
          <button className="send" onClick={sendMsg}>➤</button>
        </div>
      </div>
    );
  }

  const list = allUsers.filter(u => u.id !== user.uid && ((u.username || '').toLowerCase().includes(q.toLowerCase()) || (u.name || '').toLowerCase().includes(q.toLowerCase())));

  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}><b style={{ fontSize: 24 }}>Chat</b><span className="small">{friends.length} friends</span></div>
      <input placeholder="🔍 Search chat..." value={q} onChange={e => setQ(e.target.value)} />
      {list.length === 0 ? <p className="small center" style={{ padding: 30 }}>Chat cheyadaniki evaru leru — Friends add chey.</p> : list.map(u => (
        <div key={u.id} className="card row-between" style={{ marginTop: 10 }} onClick={() => setSelected(u)}>
          <div className="row">
            <div style={{ position: 'relative' }}><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>{u.online && <span style={{ position: 'absolute', bottom: 2, right: 2, width: 12, height: 12, background: '#3ddc84', borderRadius: '50%', border: '2px solid #000' }} />}</div>
            <div><b>{u.name}</b><div className="small">@{u.username} • Tap to chat</div></div>
          </div><span>›</span>
        </div>
      ))}
    </div>
  );
}

// ===== RecapViewer =====
function RecapViewer({ recapView, onClose, getRecapFor, user, profile, db, onExport, exportState }) {
  const [idx, setIdx] = useState(0);
  const recap = getRecapFor(recapView.uid, recapView.dateKey);
  const m = recap.moments[idx];
  useEffect(() => {
    if (!recap.moments.length) return;
    const t = setTimeout(() => { if (idx + 1 < recap.moments.length) setIdx(idx + 1); }, 3000);
    return () => clearTimeout(t);
  }, [idx, recap.moments.length]);
  if (!recap.moments.length) return (
    <div className="backdrop" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}><div className="handle" /><p className="small center">Ee roju moments levu.</p><button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={onClose}>Close</button></div></div>
  );
  return (
    <div className="story-viewer">
      <div className="progress">{recap.moments.map((_, i) => (<i key={i}><b style={{ width: i < idx ? '100%' : i === idx ? '40%' : '0%' }} /></i>))}</div>
      <div className="row-between" style={{ padding: '6px 10px' }}>
        <div className="row"><div className="av sm" style={{ background: 'hsl(20 55% 42%)' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : 'A'}</div><b>{profile?.name} — Recap</b><span className="small">{recapView.dateKey} • {idx + 1}/{recap.moments.length}</span></div>
        <button className="iconbtn" onClick={onClose}>X</button>
      </div>
      <div style={{ flex: 1, position: 'relative', background: '#111', overflow: 'hidden' }} onClick={() => { if (idx + 1 < recap.moments.length) setIdx(idx + 1); else onClose(); }}>
        {m && <DualMedia p={m} style={{ width: '100%', height: '100%', borderRadius: 0 }} />}
        {m?.caption && <div className="media-cap" style={{ bottom: 20 }}>{m.caption}</div>}
      </div>
      <div style={{ padding: 12, display: 'flex', gap: 8 }}>
        <button className="pill" style={{ flex: 1 }} disabled={idx === 0} onClick={() => setIdx(idx - 1)}>‹ Prev</button>
        <button className="pill" style={{ flex: 1, background: '#fff', color: '#111' }} onClick={() => onExport(recap.moments)}>{exportState.exporting ? `Exporting ${exportState.progress}%` : '⬇ Export Video'}</button>
        <button className="pill" style={{ flex: 1 }} disabled={idx >= recap.moments.length - 1} onClick={() => setIdx(idx + 1)}>Next ›</button>
      </div>
      {exportState.url && <div style={{ padding: '0 12px 12px' }}><a href={exportState.url} download="rawly-recap.webm" style={{ color: '#ffc247' }}>⬇ Download Recap Video</a></div>}
    </div>
  );
}

// ===== Export Recap Video =====
async function exportRecapVideo(moments, opts, onProgress) {
  const canvas = document.createElement('canvas');
  canvas.width = 720; canvas.height = 1280;
  const ctx = canvas.getContext('2d');
  const stream = canvas.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
  const chunks = [];
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise(res => rec.onstop = res);
  rec.start();
  for (let i = 0; i < moments.length; i++) {
    const mom = moments[i];
    const img = new Image(); img.crossOrigin = 'anonymous';
    await new Promise((res, rej) => { img.onload = res; img.onerror = res; img.src = mom.media || ''; });
    const start = Date.now();
    const dur = (opts.durationPer || 3) * 1000;
    while (Date.now() - start < dur) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 720, 1280);
      try { ctx.drawImage(img, 0, 0, 720, 1280); } catch {}
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 1228, 720, 52);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 22px sans-serif'; ctx.fillText('RAWLY', 18, 1260);
      if (mom.caption) { ctx.font = '20px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(mom.caption.slice(0, 30), 18, 1200); }
      if (onProgress) onProgress(Math.round(((i + (Date.now() - start) / dur) / moments.length) * 100));
      await new Promise(r => setTimeout(r, 33));
    }
  }
  rec.stop(); await done;
  return new Blob(chunks, { type: 'video/webm' });
}
