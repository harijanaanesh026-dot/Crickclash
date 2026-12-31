import React, { useState, useEffect, useRef, useCallback } from 'react';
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
const C = { bg: '#080909', surface: '#171919', text: '#F5F5F0', muted: '#929692', accent: '#C7FF3D', border: '#292D2B' };
const hue = () => '#080909';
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
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace('.0', '') + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1).replace('.0', '') + 'K';
  return String(n || 0);
};
const fmtViews = (n) => fmtNum(n) + ' views';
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
const CLIP_REACTIONS = [
  { id: 'love', emoji: '🙏', label: 'Love' },
  { id: 'funny', emoji: '😂', label: 'Funny' },
  { id: 'wow', emoji: '😮', label: 'Wow' },
  { id: 'sad', emoji: '😢', label: 'Sad' },
  { id: 'fire', emoji: '🔥', label: 'Fire' },
  { id: 'like', emoji: '👍', label: 'Like' },
];
const MUSIC_CATEGORIES = ['All', 'Mass', 'Love', 'Chill', 'Sad', 'Party', 'Devotional', 'LoFi', 'Trending'];
const MUSIC_TRACKS = [
  { id: 'mass1', name: 'Mass Beat - Entry', artist: 'RAWLY Beats', cat: 'Mass', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 'love1', name: 'Love Feel - Soft', artist: 'RAWLY Beats', cat: 'Love', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
  { id: 'chill1', name: 'Chill Evening', artist: 'RAWLY Beats', cat: 'Chill', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3' },
  { id: 'sad1', name: 'Emotional Piano', artist: 'RAWLY Beats', cat: 'Sad', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3' },
  { id: 'party1', name: 'Party Night', artist: 'RAWLY Beats', cat: 'Party', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3' },
  { id: 'trend1', name: 'Trending Reel Beat', artist: 'RAWLY Beats', cat: 'Trending', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3' },
  { id: 'none', name: 'No Music - Original Audio', artist: 'Original Sound', cat: 'All', url: '' },
];
const addWatermark = (canvas) => {
  const ctx = canvas.getContext('2d');
  const now = new Date();
  ctx.fillStyle = 'rgba(8,9,9,0.6)';
  ctx.fillRect(0, canvas.height - 52, canvas.width, 52);
  ctx.fillStyle = '#F5F5F0'; ctx.font = 'bold 22px Manrope, sans-serif';
  ctx.fillText('RAWLY', 18, canvas.height - 20);
  ctx.font = '16px Manrope, sans-serif'; ctx.fillStyle = '#F5F5F0';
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
const getFrontCameraStream = async (withAudio) => {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const vids = devices.filter(d => d.kind === 'videoinput');
  const frontCam = vids.find(d => /front|selfie|user|facing/i.test(d.label)) || vids[1] || vids[0];
  const audio = withAudio ? { echoCancellation: true, noiseSuppression: true } : false;
  if (frontCam?.deviceId) return navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: frontCam.deviceId }, width: { ideal: 720 }, height: { ideal: 1280 } }, audio });
  return navigator.mediaDevices.getUserMedia({ video: { facingMode: { exact: 'user' }, width: { ideal: 720 }, height: { ideal: 1280 } }, audio });
};
const getDualCameraStreams = async (withAudio) => {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const vids = devices.filter(d => d.kind === 'videoinput');
  const frontCam = vids.find(d => /front|selfie|user|facing/i.test(d.label)) || vids[1] || vids[0];
  const backCam = vids.find(d => /back|rear|environment/i.test(d.label)) || vids[0];
  const audio = withAudio ? { echoCancellation: true, noiseSuppression: true } : false;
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
async function sendClipNotification(db, ownerId, actorId, actorName, postId, kind, text) {
  if (!ownerId || ownerId === actorId) return;
  try {
    await push(ref(db, `notifications/${ownerId}`), { type: kind, fromId: actorId, fromName: actorName || 'User', postId: postId || '', emoji: '', text: text || 'New activity on your Clip', createdAt: new Date().toISOString(), read: false });
  } catch (e) {}
}
async function reportReaction(db, basePath, uid, reason, reporterId) {
  await push(ref(db, 'reports'), { basePath, targetUid: uid, reason: reason || 'Inappropriate', reporterId, createdAt: new Date().toISOString(), status: 'pending', type: 'reaction' });
}
async function trackClipView(db, clipId, viewerUid) {
  if (!clipId || !viewerUid) return;
  try {
    await set(ref(db, `posts/${clipId}/views/${viewerUid}`), { at: new Date().toISOString() });
  } catch (e) {}
}
function DualMedia({ p, style }) {
  if (!p) return null;
  const front = p.frontMedia || p.frontImage || '';
  return (
    <div className="dual-media" style={style}>
      {isVidUrl(p.media) ? <video src={p.media} autoPlay loop playsInline muted className="dual-back" />
        : isImgUrl(p.media) ? <img src={p.media} alt="" className="dual-back" />
        : <div className="dual-back" style={{ background: '#080909', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>📸</div>}
      {front && (isVidUrl(front) ? <video src={front} autoPlay loop playsInline muted className="dual-front" /> : <img src={front} alt="" className="dual-front" />)}
      <span className="dual-watermark">RAWLY •</span>
      {p.isLate && <span className="late-badge">Late Capture</span>}
    </div>
  );
}
function RealCountBadge({ postId, db }) {
  const [count, setCount] = useState(0);
  const [firstEmoji, setFirstEmoji] = useState('🙏');
  useEffect(() => {
    return onValue(ref(db, `posts/${postId}/realmojis`), s => {
      const v = s.val() || {};
      const list = Object.values(v);
      setCount(list.length);
      if (list[0]) setFirstEmoji(list[0].emoji || '🙏');
    });
  }, [postId, db]);
  if (count === 0) return null;
  return (
    <span style={{ position: 'absolute', left: 6, bottom: 6, background: 'rgba(8,9,9,.7)', padding: '3px 8px', borderRadius: 99, fontSize: 12, fontWeight: 800, zIndex: 5, display: 'flex', alignItems: 'center', gap: 4, color: '#F5F5F0' }}>
      {firstEmoji} {fmtNum(count)}
    </span>
  );
}
function RawlyLogo({ size }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: size ? size * 0.55 : 48, fontWeight: 900, letterSpacing: -1, color: '#F5F5F0', lineHeight: 1 }}>RAWLY</div>
      <div className="logo-letters">UNFILTERED • UNEDITED • UNFAKE</div>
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
        <button className="pill large" style={{ width: '100%', background: '#C7FF3D', color: '#080909', padding: 15, marginTop: 14 }} onClick={loginDemo}>Continue</button>
        <button className="pill" style={{ width: '100%', marginTop: 8, background: '#171919', color: '#F5F5F0' }} onClick={() => setMode('main')}>Back</button>
      </div>
    );
  }
  return (
    <div className="login">
      <RawlyLogo size={90} />
      <p className="tagline" style={{ marginTop: 20 }}>Welcome back</p>
      <p className="small">Real Time Only - No Filters</p>
      {error && <div className="card" style={{ background: '#3A1111', color: '#FF8A8A', marginTop: 12 }}>{error}</div>}
      <button className="pill large" style={{ width: '100%', background: '#C7FF3D', color: '#080909', padding: 15, marginTop: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }} onClick={loginWithGoogle} disabled={loading}>
        <span style={{ color: '#080909', fontWeight: 800, fontSize: 18 }}>G</span>{loading ? 'Opening Google...' : 'Continue with Google'}
      </button>
      <button className="login-outline" onClick={() => setMode('phone')}>Continue with Phone</button>
      <button className="login-outline" onClick={() => setMode('email')}>Continue with Email</button>
      <p className="small" style={{ marginTop: 16 }}>Don&apos;t have an account? <b style={{ color: '#F5F5F0' }}>Sign Up</b></p>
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
    notif: { comments: true, follows: true, mentions: true, real: true, photo: true, clip: true, story: true, reposts: true, views: false }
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
  const [repostedIds, setRepostedIds] = useState(() => JSON.parse(localStorage.getItem('rawly_reposted') || '[]'));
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
          showToast('⚡ Time to be RAWLY!', k === 'photo' ? 'Photo capture time — Live Camera tho' : k === 'reel' ? 'Clip time — Live video' : 'Story time — 24h kosam');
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
  const toggleRepost = async (clip) => {
    if (repostedIds.includes(clip.id)) {
      setRepostedIds(prev => { const n = prev.filter(x => x !== clip.id); localStorage.setItem('rawly_reposted', JSON.stringify(n)); return n; });
      await remove(ref(db, `posts/${clip.id}/reposts/${user.uid}`));
      showToast('Repost removed', '');
      return;
    }
    setRepostedIds(prev => { const n = [...prev, clip.id]; localStorage.setItem('rawly_reposted', JSON.stringify(n)); return n; });
    await set(ref(db, `posts/${clip.id}/reposts/${user.uid}`), { username: profile?.username || 'user', createdAt: new Date().toISOString() });
    await sendClipNotification(db, clip.userId, user.uid, profile?.name || profile?.username, clip.id, 'repost', `${profile?.name || 'User'} reposted your Clip`);
    showToast('Reposted!', 'Nee profile lo kanipisthundi');
  };
  const allPosts = posts.filter(p => {
    if (hiddenPosts.includes(p.id)) return false;
    if (homeFilter === 'Friends' && !friends.includes(p.userId) && p.userId !== user.uid) return false;
    return true;
  });
  if (authLoading) return (<div className="app splash"><RawlyLogo size={100} /><p className="small" style={{ marginTop: 14 }}>Loading...</p></div>);
  if (splash) return (<div className="app splash"><RawlyLogo size={110} /><p className="splash-sub">UNFILTERED. UNEDITED. UNFAKE.</p></div>);
  if (onboard && !user) {
    return (
      <div className="app" style={{ padding: 20, textAlign: 'center' }}>
        <RawlyLogo size={90} />
        <div style={{ marginTop: 30, background: '#171919', borderRadius: 16, padding: 20, border: '1px solid #292D2B' }}>
          <h2 style={{ fontSize: 28 }}>No Filters.<br />No Fake.<br />Only Rawly.</h2>
          <p className="small" style={{ marginTop: 10 }}>Real people. Real videos. Real moments.</p>
        </div>
        <button className="pill large" style={{ width: '100%', background: '#C7FF3D', color: '#080909', padding: 16, fontSize: 15, marginTop: 20 }} onClick={() => { localStorage.setItem('rawly_onboard', 'done'); setOnboard(false); }}>Get Started - It&apos;s Free</button>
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
      {toast && (<div className="toast" onClick={onToastClick}><div className="av sm" style={{ background: '#C7FF3D', color: '#080909' }}>R</div><div style={{ flex: 1 }}><b>{toast.title}</b><div className="small">{toast.sub}</div></div><span>›</span></div>)}
      <main>
        {tab === 'home' && (
          <>
            <div className="topbar">
              <div className="logo-premium">RAWLY<span style={{ color: '#C7FF3D' }}>.</span></div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="iconbtn" onClick={() => setTab('discover')} aria-label="Search">🔍</button>
                <button className="iconbtn" onClick={() => setShowNotif(true)} aria-label="Notifications" style={{ position: 'relative' }}>
                  🔔<span style={{ position: 'absolute', top: 8, right: 9, width: 8, height: 8, background: '#C7FF3D', borderRadius: '50%', border: '2px solid #080909' }} />
                </button>
              </div>
            </div>
            <div className="stories">
              <div className="story-item" onClick={() => {
                if (stories.some(s => s.userId === user.uid)) { setStoryView(user.uid); setStoryIdx(0); }
                else { setPendingCaptureMode('story'); setTab('capture'); }
              }}>
                <div className="ring" style={{ background: stories.some(s => s.userId === user.uid) ? undefined : '#292D2B' }}>
                  <div className="av" style={{ background: '#292D2B' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.username?.[0] || 'A').toUpperCase()}<span className="story-plus">+</span></div>
                </div><span>Your Story</span>
              </div>
              {stories.filter(s => s.userId !== user.uid).map(s => {
                const u = U(s.userId);
                return (
                  <div key={s.id} className="story-item" onClick={() => { setStoryView(s.userId); setStoryIdx(0); }}>
                    <div className="ring"><div className="av" style={{ background: '#292D2B' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div></div>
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
                <div style={{ background: '#171919', borderRadius: 16, padding: 22, border: '1px solid #292D2B' }}>
                  <div style={{ fontSize: 52 }}>📸</div>
                  <h2 style={{ marginTop: 10 }}>Be The First Rawly!</h2>
                  <p className="small">Nee rawly moment tho start chey — Live Camera tho matrame.</p>
                  <button className="pill large" style={{ width: '100%', background: '#C7FF3D', color: '#080909', padding: 14, marginTop: 14 }} onClick={() => { setPendingCaptureMode('photo'); setTab('capture'); }}>Post Your First RAWLY</button>
                </div>
              </div>
            ) : (allPosts.map(p => (
              <PostCard key={p.id} p={p} user={user} profile={profile} U={U} db={db} showToast={showToast} posts={posts} onOpenMenu={() => setPostMenu(p)} savedIds={savedIds} onToggleSave={toggleSave} repostedIds={repostedIds} onToggleRepost={toggleRepost} />
            )))}
          </>
        )}
        {tab === 'discover' && <DiscoverTab posts={posts} U={U} user={user} profile={profile} db={db} showToast={showToast} setTab={setTab} savedIds={savedIds} onToggleSave={toggleSave} repostedIds={repostedIds} onToggleRepost={toggleRepost} />}
        {tab === 'clips' && <ClipsTab user={user} profile={profile} posts={posts} U={U} db={db} showToast={showToast} setTab={setTab} savedIds={savedIds} onToggleSave={toggleSave} repostedIds={repostedIds} onToggleRepost={toggleRepost} friends={friends} />}
        {tab === 'chat' && <ChatTab user={user} profile={profile} allUsers={allUsers} friends={friends} db={db} />}
        {tab === 'capture' && <CaptureTab setTab={setTab} showToast={showToast} db={db} user={user} profile={profile} startMode={pendingCaptureMode} onModeUsed={() => setPendingCaptureMode(null)} allUsers={allUsers} />}
        {tab === 'friends' && <FriendsTab user={user} profile={profile} allUsers={allUsers} showToast={showToast} db={db} setTab={setTab} />}
        {tab === 'profile' && <ProfileTab user={user} profile={profile} friends={friends} posts={posts} stories={stories} showToast={showToast} db={db} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={handleExport} exportState={exportState} onOpenSettings={() => setSheet('settings')} savedIds={savedIds} onToggleSave={toggleSave} repostedIds={repostedIds} onToggleRepost={toggleRepost} />}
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
      {postMenu && <PostMenuSheet post={postMenu} meUid={user.uid} savedIds={savedIds} onToggleSave={toggleSave} onClose={() => setPostMenu(null)} showToast={showToast} onHide={(id) => { setHiddenPosts(prev => [...prev, id]); setPostMenu(null); }} onDelete={async (id) => { await remove(ref(db, `posts/${id}`)); setPostMenu(null); }} repostedIds={repostedIds} onToggleRepost={toggleRepost} />}
    </div>
  );
}
function PostMenuSheet({ post, meUid, savedIds, onToggleSave, onClose, showToast, onHide, onDelete, repostedIds, onToggleRepost }) {
  const [saved, setSaved] = useState(savedIds?.includes(post.id));
  const [showShare, setShowShare] = useState(false);
  const [showInsights, setShowInsights] = useState(false);
  const [insights, setInsights] = useState(null);
  const isMine = post.userId === meUid;
  const isClip = post.type === 'REEL' || post.type === 'reel' || post.type === 'CLIP';
  useEffect(() => {
    if (!showInsights) return;
    const un = onValue(ref(db, `posts/${post.id}`), s => { const v = s.val() || {}; setInsights({ views: v.views ? Object.keys(v.views).length : 0, reactions: v.reactions ? Object.keys(v.reactions).length : 0, real: v.realmojis ? Object.keys(v.realmojis).length : 0, comments: v.comments ? Object.keys(v.comments).length : 0, reposts: v.reposts ? Object.keys(v.reposts).length : 0 }); });
    return () => un();
  }, [showInsights, post.id, db]);
  return (
    <>
      <div className="backdrop" onClick={onClose}>
        <div className="sheet" onClick={e => e.stopPropagation()}>
          <div className="handle" />
          {!showInsights ? (
            <>
              <div className="set-list">
                <div className="set-row" onClick={() => { setSaved(!saved); onToggleSave(post.id); }}><span>🔖</span><b style={{ flex: 1 }}>{saved ? 'Unsave' : 'Save'}</b></div>
                <div className="set-row" onClick={() => setShowShare(true)}><span>↗</span><b style={{ flex: 1 }}>Share</b></div>
                {isClip && <div className="set-row" onClick={() => onToggleRepost(post)}><span>🔁</span><b style={{ flex: 1 }}>{repostedIds?.includes(post.id) ? 'Remove Repost' : 'Repost'}</b></div>}
                <div className="set-row" onClick={async () => {
                  try { await navigator.clipboard.writeText(window.location.origin + '/post/' + post.id); showToast('Link Copied', ''); } catch (e) {}
                  onClose();
                }}><span>🔗</span><b style={{ flex: 1 }}>Copy Link</b></div>
                {!isMine ? (
                  <>
                    <div className="set-row" onClick={() => { showToast('Opening Profile', ''); onClose(); }}><span>👤</span><b style={{ flex: 1 }}>View Profile</b></div>
                    <div className="set-row" onClick={() => onHide(post.id)}><span>👁️</span><b style={{ flex: 1 }}>Not Interested</b></div>
                    <div className="set-row" onClick={() => { showToast('Reported', 'Team review chesthundi'); onClose(); }}><span>🚩</span><b style={{ flex: 1 }}>Report</b></div>
                  </>
                ) : (
                  <>
                    <div className="set-row" onClick={() => { showToast('Edit — Caption change cheyachu', ''); onClose(); }}><span>✏️</span><b style={{ flex: 1 }}>Edit Caption</b></div>
                    {isClip && <div className="set-row" onClick={() => setShowInsights(true)}><span>📊</span><b style={{ flex: 1 }}>View Insights</b></div>}
                    <div className="set-row" onClick={() => { if (window.confirm('Delete this post?')) onDelete(post.id); }}><span style={{ color: '#ff3b30' }}>🗑️</span><b style={{ flex: 1, color: '#ff3b30' }}>Delete</b></div>
                  </>
                )}
              </div>
              <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={onClose}>Cancel</button>
            </>
          ) : (
            <>
              <div className="row-between"><b style={{ fontSize: 20 }}>Clip Insights</b><button className="iconbtn" onClick={() => setShowInsights(false)}>‹</button></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 14 }}>
                {[['Views', insights?.views || 0], ['Reactions', insights?.reactions || 0], ['Real Reactions', insights?.real || 0], ['Comments', insights?.comments || 0], ['Reposts', insights?.reposts || 0]].map(([l, v]) => (
                  <div key={l} className="card" style={{ textAlign: 'center' }}><div style={{ fontSize: 26, fontWeight: 900, color: '#C7FF3D' }}>{fmtNum(v)}</div><div className="small">{l}</div></div>
                ))}
              </div>
              <p className="small" style={{ marginTop: 12 }}>Views = unique viewers. No artificial boost. Real numbers only.</p>
              <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={onClose}>Close</button>
            </>
          )}
        </div>
      </div>
      {showShare && <ShareSheet item={post} type={isClip ? 'reel' : 'photo'} user={{ uid: meUid }} profile={{}} db={db} onClose={() => { setShowShare(false); onClose(); }} showToast={showToast} />}
    </>
  );
}
function NotificationsSheet({ onClose, user, db, U, setTab }) {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('All');
  useEffect(() => {
    const u1 = onValue(ref(db, 'posts'), s => {
      const v = s.val() || {};
      const list = [];
      Object.entries(v).forEach(([id, p]) => {
        const comments = p.comments ? Object.keys(p.comments).length : 0;
        if (p.userId === user.uid && comments > 0) list.push({ id: id + '_c', type: 'comment', text: `Nee post ki ${comments} comments vachayi`, time: p.createdAt });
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
      const list = Object.entries(v).map(([id, n]) => ({ id, type: n.type || 'reaction', text: n.text || 'New reaction', time: n.createdAt }));
      setItems(prev => {
        const old = prev.filter(x => x.id.endsWith('_c'));
        const merged = [...old, ...list];
        merged.sort((a, b) => new Date(b.time) - new Date(a.time));
        return merged;
      });
    });
    return () => { u1(); u2(); };
  }, [db, user.uid]);
  const shown = filter === 'All' ? items : items.filter(i => i.type === filter || (filter === 'reaction' && i.type === 'emoji') || (filter === 'real' && i.type === 'real'));
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><b style={{ fontSize: 20 }}>Notifications</b><button className="iconbtn" onClick={onClose}>X</button></div>
        <div className="chiprow">{['All', 'reaction', 'real', 'comment', 'repost'].map(f => (<button key={f} className={`chip ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>{f === 'All' ? 'All' : f === 'reaction' ? 'Reactions' : f === 'real' ? 'Real' : f === 'comment' ? 'Comments' : 'Reposts'}</button>))}</div>
        {shown.length === 0 ? (
          <div className="center" style={{ padding: 30 }}><div style={{ fontSize: 48 }}>🔔</div><h3 style={{ marginTop: 10 }}>No Notifications Yet</h3><p className="small">Reaction / Real Reaction / Comment / Repost vasthe - Ikkada vasthundi.</p></div>
        ) : (shown.map(n => (
          <div key={n.id} className="card row-between" style={{ marginTop: 10 }} onClick={() => { onClose(); setTab(n.type === 'repost' ? 'clips' : 'home'); }}>
            <div className="row"><div className="av sm" style={{ background: '#C7FF3D', color: '#080909' }}>R</div><div><b>{n.text}</b><div className="small">{timeAgo(n.time)} ago • {n.type}</div></div></div><span>›</span>
          </div>
        )))}
        <button className="pill" style={{ width: '100%', marginTop: 14 }} onClick={onClose}>Close</button>
      </div>
    </div>
);
}

function NestedComments({ postId, user, profile, db, ownerId }) {
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [likedIds, setLikedIds] = useState([]);
  useEffect(() => {
    return onValue(ref(db, `posts/${postId}/comments`), s => {
      const v = s.val() || {};
      setComments(Object.entries(v).map(([id, c]) => ({ id, ...c })).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)));
    });
  }, [postId, db]);
  useEffect(() => {
    if (!user) return;
    return onValue(ref(db, `posts/${postId}/commentLikes`), s => {
      const v = s.val() || {};
      setLikedIds(Object.entries(v).filter(([_, uids]) => uids && uids[user.uid]).map(([cid]) => cid));
    });
  }, [postId, db, user]);
  const send = async (parentId) => {
    const t = parentId ? replyText : text;
    if (!t.trim()) return;
    const newRef = await push(ref(db, `posts/${postId}/comments`), {
      userId: safeUid(user), username: safeName(profile), text: t.trim(),
      parentId: parentId || null, createdAt: new Date().toISOString()
    });
    const targetOwner = ownerId || '';
    if (targetOwner && targetOwner !== user.uid) {
      await sendClipNotification(db, targetOwner, user.uid, profile?.name || profile?.username, postId, parentId ? 'reply' : 'comment', parentId ? `${profile?.name || 'User'} replied to your comment` : `${profile?.name || 'User'} commented on your Clip`);
    }
    if (parentId) {
      const parent = comments.find(c => c.id === parentId);
      if (parent && parent.userId !== user.uid && parent.userId !== targetOwner) {
        await sendClipNotification(db, parent.userId, user.uid, profile?.name || profile?.username, postId, 'reply', `${profile?.name || 'User'} replied to your comment`);
      }
    }
    if (parentId) { setReplyText(''); setReplyTo(null); } else setText('');
  };
  const toggleLikeComment = async (c) => {
    const path = ref(db, `posts/${postId}/commentLikes/${c.id}/${user.uid}`);
    if (likedIds.includes(c.id)) await remove(path);
    else await set(path, true);
  };
  const reportComment = async (c) => {
    if (!window.confirm('Ee comment report cheyala?')) return;
    await push(ref(db, 'reports'), { basePath: `posts/${postId}/comments/${c.id}`, targetUid: c.userId, reason: 'Inappropriate comment', reporterId: user.uid, createdAt: new Date().toISOString(), status: 'pending', type: 'comment' });
    window.alert('Reported - Team review chesthundi');
  };
  const deleteComment = async (c) => {
    if (c.userId !== user?.uid) return;
    if (!window.confirm('Delete this comment?')) return;
    await remove(ref(db, `posts/${postId}/comments/${c.id}`));
    await remove(ref(db, `posts/${postId}/commentLikes/${c.id}`));
    const reps = comments.filter(x => x.parentId === c.id);
    for (const r of reps) { await remove(ref(db, `posts/${postId}/comments/${r.id}`)); await remove(ref(db, `posts/${postId}/commentLikes/${r.id}`)); }
  };
  const top = comments.filter(c => !c.parentId);
  const repliesOf = (pid) => comments.filter(c => c.parentId === pid);
  const likeCount = (cid) => {
    return 0;
  };
  return (
    <div className="nested-wrap">
      {top.length === 0 ? <p className="small">No comments yet. First comment chey!</p> : top.map(c => (
        <div key={c.id} className="nested-item">
          <div className="row" style={{ gap: 8 }}>
            <div className="av" style={{ width: 30, height: 30, fontSize: 11, background: '#292D2B' }}>{(c.username || 'U')[0].toUpperCase()}</div>
            <div style={{ flex: 1 }}><b style={{ fontSize: 14 }}>@{c.username}</b><span className="small" style={{ marginLeft: 8 }}>{timeAgo(c.createdAt)} ago</span></div>
            <button onClick={() => toggleLikeComment(c)} style={{ background: 'transparent', border: 'none', fontSize: 16, color: likedIds.includes(c.id) ? '#C7FF3D' : '#929692' }}>{likedIds.includes(c.id) ? '♥' : '♡'}</button>
            {c.userId !== user?.uid && <button onClick={() => reportComment(c)} style={{ background: 'transparent', border: 'none', fontSize: 14 }}>🚩</button>}
            {c.userId === user?.uid && <button onClick={() => deleteComment(c)} style={{ background: 'transparent', border: 'none', color: '#ff5a5a', fontSize: 16, cursor: 'pointer' }}>🗑️</button>}
          </div>
          <p style={{ margin: '6px 0 4px 38px', fontSize: 15, color: '#F5F5F0' }}>{c.text}</p>
          <button className="reply-btn" onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>Reply</button>
          {repliesOf(c.id).map(r => (
            <div key={r.id} className="nested-reply">
              <div className="row" style={{ gap: 8 }}>
                <div className="av" style={{ width: 26, height: 26, fontSize: 10, background: '#292D2B' }}>{(r.username || 'U')[0].toUpperCase()}</div>
                <b style={{ fontSize: 14 }}>@{r.username}</b><span className="small">{timeAgo(r.createdAt)} ago</span>
                <button onClick={() => toggleLikeComment(r)} style={{ background: 'transparent', border: 'none', fontSize: 14, color: likedIds.includes(r.id) ? '#C7FF3D' : '#929692', marginLeft: 'auto' }}>{likedIds.includes(r.id) ? '♥' : '♡'}</button>
                {r.userId !== user?.uid && <button onClick={() => reportComment(r)} style={{ background: 'transparent', border: 'none', fontSize: 13 }}>🚩</button>}
                {r.userId === user?.uid && <button onClick={() => deleteComment(r)} style={{ background: 'transparent', border: 'none', color: '#ff5a5a', fontSize: 14, cursor: 'pointer' }}>🗑️</button>}
              </div>
              <p style={{ margin: '4px 0 0 34px', fontSize: 15, color: '#F5F5F0' }}>{r.text}</p>
              <button className="reply-btn" style={{ marginLeft: 34 }} onClick={() => setReplyTo(replyTo === r.id ? null : r.id)}>Reply</button>
              {replyTo === r.id && <div style={{ display: 'flex', gap: 6, margin: '8px 0 0 34px' }}><input placeholder={`Reply to @${r.username}...`} value={replyText} onChange={e => setReplyText(e.target.value)} /><button className="pill" onClick={() => send(c.id)}>Send</button></div>}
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
          <div className="av lg" style={{ background: '#292D2B', margin: '0 auto' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
          <h2 style={{ marginTop: 12 }}>{u.name}</h2><p className="small">@{u.username}</p><p style={{ marginTop: 8 }}>{u.bio || 'Catching the unfiltered bits.'}</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 28, margin: '14px 0' }}>
            <div><div className="stat-num">{photos.length}</div><div className="stat-label">Photos</div></div>
            <div><div className="stat-num">{clips.length}</div><div className="stat-label">Clips</div></div>
            <div><div className="stat-num">{myPosts.length}</div><div className="stat-label">Posts</div></div>
          </div>
          {!isMe && <div style={{ display: 'flex', gap: 8 }}>
            <button className="pill" style={{ flex: 1, background: following ? '#171919' : '#C7FF3D', color: following ? '#F5F5F0' : '#080909', padding: 13 }} onClick={() => setFollowing(!following)}>{following ? 'Following' : 'Follow'}</button>
            <button className="pill" style={{ flex: 1, padding: 13, background: '#171919', color: '#F5F5F0' }} onClick={() => { onClose(); showToast('Share - Chat lo - Pampinchachu', ''); }}>Share Profile</button>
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
          <div className="av sm" style={{ background: '#292D2B' }}>{(u.name || 'U')[0]}</div>
          <b style={{ color: '#F5F5F0' }}>{u.name}</b><span className="small">{timeAgo(s.createdAt)} ago</span>
          {s.isLate && <span className="late-badge" style={{ position: 'static' }}>Late</span>}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="iconbtn" onClick={() => setShowEditor(!showEditor)}>Aa</button>
          <button className="iconbtn" onClick={onClose}>X</button>
        </div>
      </div>
      {s.caption && <p style={{ padding: '0 12px 8px', fontSize: 19, fontWeight: 700, color: '#F5F5F0' }}>{s.caption}</p>}
      <div style={{ flex: 1, background: '#080909', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }} onClick={() => { if (idx + 1 >= stories.length) onClose(); else setIdx(idx + 1); }}>
        {isImgUrl(s.media) ? <img src={s.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : isVidUrl(s.media) ? <video src={s.media} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : 'Photo'}
        {s.frontMedia && <div className="bereal-pip">{isVidUrl(s.frontMedia) ? <video src={s.frontMedia} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={s.frontMedia} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>}
        <div style={{ position: 'absolute', left: 12, bottom: 20, zIndex: 10 }} onClick={e => e.stopPropagation()}>
          <RealReactionsLeft postId={s.id} db={db} user={user} isStory={true} storyId={s.id} ownerId={s.userId} post={s} />
        </div>
        <div style={{ position: 'absolute', right: 12, bottom: 20, display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'center', zIndex: 10 }} onClick={e => e.stopPropagation()}>
          <div style={{ background: '#F5F5F0', width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ReactionBar postId={s.id} user={user} profile={profile} db={db} side="right" isStory={true} storyId={s.id} ownerId={s.userId} post={s} />
          </div>
          <button onClick={() => setShowEditor(!showEditor)} style={{ background: '#F5F5F0', width: 44, height: 44, borderRadius: '50%', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: '#080909' }}>💬</button>
          <button onClick={() => setShowShareStory(true)} style={{ background: '#F5F5F0', width: 44, height: 44, borderRadius: '50%', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: '#080909' }}>↗</button>
        </div>
        {showEditor && (
          <div style={{ position: 'absolute', bottom: 20, left: 12, right: 70, background: '#171919', border: '1px solid #292D2B', padding: 12, borderRadius: 14, zIndex: 20 }} onClick={e => e.stopPropagation()}>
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
        <div className="row" style={{ flex: 1 }}><div className="av sm" style={{ background: '#292D2B' }}>Y</div><span className="small">Your Story</span></div>
        <button className="pill" style={{ background: '#C7FF3D', color: '#080909' }} onClick={() => setShowShareStory(true)}>Share →</button>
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
          <ToggleRow label="Reactions" val={n.comments} onChange={() => setN('comments')} />
          <ToggleRow label="Real Reactions" val={n.real} onChange={() => setN('real')} />
          <ToggleRow label="Comments" val={n.comments} onChange={() => setN('comments')} />
          <ToggleRow label="Comment Replies" val={n.mentions} onChange={() => setN('mentions')} />
          <ToggleRow label="Reposts" val={n.reposts} onChange={() => setN('reposts')} />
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
              <div className="small" style={{ margin: '8px 0' }}>Today alert: <b style={{ color: '#F5F5F0' }}>{c.alert || '...'}</b> • Deadline: <b>{c.to}</b> • Gallery: OFF</div>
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
          {!showDanger ? <button className="pill" style={{ width: '100%', marginTop: 12, background: '#171919', color: '#ff5a5a', padding: 14 }} onClick={() => setShowDanger(true)}>Deactivate or Delete Account ›</button>
            : (<>
              <button className="pill" style={{ width: '100%', marginTop: 12, background: '#F5F5F0', color: '#080909', padding: 14 }} onClick={deactivateAccount}>Deactivate Account</button>
              <p className="small" style={{ marginTop: 14 }}>Delete cheyali ante - <b style={{ color: '#F5F5F0' }}>DELETE</b> ani type chey:</p>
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

function DiscoverTab({ posts, U, user, profile, db, showToast, setTab, savedIds, onToggleSave, repostedIds, onToggleRepost }) {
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
              <PostCard p={viewPost} user={user} profile={profile} U={U} db={db} showToast={showToast} posts={posts} onOpenMenu={() => {}} savedIds={savedIds} onToggleSave={onToggleSave} repostedIds={repostedIds} onToggleRepost={onToggleRepost} />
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
            <div style={{ width: 58, height: 58, borderRadius: '50%', background: '#171919', border: '1px solid #292D2B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>💬</div>
            <div className="small" style={{ marginTop: 6 }}>Chat</div>
          </div>
          <div onClick={shareToStory}>
            <div style={{ width: 58, height: 58, borderRadius: '50%', background: '#171919', border: '1px solid #292D2B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>✨</div>
            <div className="small" style={{ marginTop: 6 }}>Story</div>
          </div>
          <div onClick={copyLink}>
            <div style={{ width: 58, height: 58, borderRadius: '50%', background: '#171919', border: '1px solid #292D2B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>{copied ? '✅' : '🔗'}</div>
            <div className="small" style={{ marginTop: 6 }}>{copied ? 'Copied!' : 'Copy Link'}</div>
          </div>
          <div onClick={nativeShare}>
            <div style={{ width: 58, height: 58, borderRadius: '50%', background: '#171919', border: '1px solid #292D2B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>⋯</div>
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
                      <div className="av sm" style={{ background: '#292D2B' }}>{(c.otherId || 'U')[0].toUpperCase()}</div>
                      <div><b>{(c.otherId || '').slice(0, 12)}...</b><div className="small">{c.lastMessage || 'No messages'}</div></div>
                    </div>
                    <button className="pill" style={{ background: sentTo.includes(c.id) ? '#171919' : '#C7FF3D', color: sentTo.includes(c.id) ? '#929692' : '#080909' }} onClick={() => shareToChat(c)}>{sentTo.includes(c.id) ? 'Sent' : 'Send'}</button>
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
        <div className="row-between" style={{ padding: '10px 0', borderBottom: '1px solid #292D2B' }}>
          <div className="row">
            <button className="iconbtn" onClick={() => setActiveChat(null)}>‹</button>
            <div className="av sm" style={{ background: '#292D2B' }}>{ou.photo ? <img src={ou.photo} alt="" /> : (ou.name || 'U')[0]}</div>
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
                <div key={m.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '78%', background: mine ? '#C7FF3D' : '#171919', color: mine ? '#080909' : '#F5F5F0', padding: '10px 14px', borderRadius: mine ? '18px 18px 4px 18px' : '18px 18px 18px 4px' }}>
                  {m.sharedItem ? (
                    <div>
                      <div style={{ fontSize: 13, opacity: 0.9 }}>Shared {m.sharedItem.type}</div>
                      {m.sharedItem.media && (<img src={m.sharedItem.media} alt="" style={{ width: 160, height: 200, objectFit: 'cover', borderRadius: 12, marginTop: 6 }} />)}
                      <div style={{ fontSize: 14, marginTop: 4 }}>{m.sharedItem.caption}</div>
                    </div>
                  ) : (m.text)}
                  <div className="small" style={{ textAlign: 'right', marginTop: 4, opacity: 0.7, color: mine ? '#080909' : '#929692' }}>{timeAgo(m.createdAt)}</div>
                </div>
              );
            })
          )}
        </div>
        <div style={{ display: 'flex', gap: 8, padding: '10px 0' }}>
          <input placeholder="Message..." value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendMsg()} />
          <button className="pill" style={{ background: '#C7FF3D', color: '#080909' }} onClick={sendMsg}>Send</button>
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
            <div key={u.id} className="row-between" style={{ padding: '10px 0', borderBottom: '1px solid #292D2B' }}>
              <div className="row">
                <div className="av sm" style={{ background: '#292D2B' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
                <div><b>{u.name}</b><div className="small">@{u.username}</div></div>
              </div>
              <button className="pill" style={{ background: '#C7FF3D', color: '#080909' }} onClick={() => startChat(u)}>Chat</button>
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
                  <div className="av" style={{ background: '#292D2B' }}>{ou.photo ? <img src={ou.photo} alt="" /> : (ou.name || 'U')[0]}</div>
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
        s = await getFrontCameraStream(false);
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
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(8,9,9,.7)', backdropFilter: 'blur(20px)', zIndex: 300, display: 'flex', flexDirection: 'column', padding: '14px 20px 30px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={close} style={{ background: 'none', border: 'none', color: '#F5F5F0', fontSize: 28 }}>⌄</button>
        <b style={{ fontSize: 26, flex: 1, textAlign: 'center', marginRight: 28, color: '#F5F5F0' }}>Real Reaction</b>
      </div>
      <p style={{ textAlign: 'center', color: '#929692', fontSize: 15, lineHeight: 1.4, marginTop: 14, padding: '0 20px' }}>Capture your live face for <b style={{ color: '#F5F5F0' }}>{emoji}</b> — No gallery, no filter. Just real you.</p>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="realmoji-circle" style={{ width: 'min(78vw, 340px)', aspectRatio: '1/1' }}>
          {preview ? <img src={preview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />}
        </div>
      </div>
      {!preview ? (
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <button onClick={capture} style={{ width: 78, height: 78, borderRadius: '50%', border: '4px solid #C7FF3D', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: 38 }}>{emoji}</span></button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={retake} style={{ flex: 1, background: '#171919', color: '#F5F5F0', border: '1px solid #292D2B', padding: 15, borderRadius: 99, fontSize: 15, fontWeight: 700 }}>Retake</button>
          <button onClick={confirm} style={{ flex: 1, background: '#C7FF3D', color: '#080909', border: 'none', padding: 15, borderRadius: 99, fontSize: 15, fontWeight: 700 }}>Confirm ✓</button>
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
  const [selectedEmoji, setSelectedEmoji] = useState('🙏');
  const basePath = isStory ? `stories/${storyId}` : `posts/${postId}`;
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
        {myRealmoji ? <img src={myRealmoji.image} alt="" style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', border: '2px solid #C7FF3D' }} /> : (myEmoji || '😊')}
      </button>
      {showPicker && (
        <div style={{ position: 'absolute', bottom: 44, right: 0, background: '#171919', borderRadius: 16, padding: 12, zIndex: 30, width: 290, border: '1px solid #292D2B' }}>
          <div className="row-between"><b style={{ fontSize: 14 }}>Reactions</b><button onClick={() => setShowPicker(false)} style={{ background: 'none', border: 'none', color: '#F5F5F0' }}>X</button></div>
          <p className="small" style={{ marginTop: 8 }}>Emoji Reaction — 1 per user • Tap again to remove</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6, marginTop: 8 }}>
            {CLIP_REACTIONS.map(r => (
              <button key={r.id} onClick={() => { setSelectedEmoji(r.emoji); doEmoji(r.emoji); }} style={{ background: myEmoji === r.emoji ? '#C7FF3D' : '#080909', border: selectedEmoji === r.emoji ? '2px solid #C7FF3D' : '1px solid #292D2B', borderRadius: 12, padding: '10px 4px', color: '#F5F5F0' }}>
                <div style={{ fontSize: 22 }}>{r.emoji}</div><div style={{ fontSize: 11, marginTop: 2 }}>{r.label} • {emojiCounts[r.emoji] || 0}</div>
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, background: '#080909', padding: '4px 8px', borderRadius: 99 }}>Total {totalEmoji}</span>
            <span style={{ fontSize: 12, background: '#080909', padding: '4px 8px', borderRadius: 99 }}>Real {totalReal}</span>
          </div>
          <p className="small" style={{ marginTop: 10 }}>Real Reaction — Live Selfie • Selected: <b style={{ color: '#F5F5F0', fontSize: 16 }}>{selectedEmoji}</b></p>
          <button className="pill" style={{ width: '100%', marginTop: 8, background: '#C7FF3D', color: '#080909' }} onClick={() => doRealmoji(selectedEmoji)}>{selectedEmoji} Real Reaction — Face Selfie</button>
          {myRealmoji && <button className="pill" style={{ width: '100%', marginTop: 6, background: '#171919', color: '#ff5a5a' }} onClick={removeRealmoji}>Remove My Real Reaction</button>}
          {myEmoji && <button className="pill" style={{ width: '100%', marginTop: 6, background: '#171919', color: '#F5F5F0' }} onClick={() => doEmoji(myEmoji)}>Remove My Emoji Reaction</button>}
          <button className="pill" style={{ width: '100%', marginTop: 6, background: '#171919', color: '#F5F5F0' }} onClick={() => { setShowPicker(false); setShowAll(true); }}>See All Reactions →</button>
        </div>
      )}
      {showAll && (
        <div className="backdrop" onClick={() => setShowAll(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="handle" />
            <div className="row-between"><b style={{ fontSize: 18 }}>All Reactions</b><button className="iconbtn" onClick={() => setShowAll(false)}>X</button></div>
            <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, background: '#080909', padding: '6px 10px', borderRadius: 99 }}>Emoji Total: {totalEmoji}</span>
              <span style={{ fontSize: 12, background: '#080909', padding: '6px 10px', borderRadius: 99 }}>Real Total: {totalReal}</span>
              {CLIP_REACTIONS.map(r => (<span key={r.id} style={{ fontSize: 12, background: '#080909', padding: '6px 10px', borderRadius: 99 }}>{r.emoji} {emojiCounts[r.emoji] || 0}</span>))}
            </div>
            <p style={{ marginTop: 14 }}><b>Real Reactions — {totalReal}</b></p>
            {Object.entries(realmojis).length === 0 && <p className="small">Inka Real Reactions levu.</p>}
            {Object.entries(realmojis).map(([uid, r]) => (
              <div key={uid} className="card row-between" style={{ marginTop: 8 }}>
                <div className="row">
                  <div style={{ position: 'relative' }}>
                    <img src={r.image} alt="" style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover' }} />
                    <span style={{ position: 'absolute', bottom: -2, right: -2, fontSize: 16, background: '#F5F5F0', borderRadius: '50%', width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{r.emoji}</span>
                  </div>
                  <div><b>{uid === user.uid ? 'You' : (r.username || 'Friend')}</b><div className="small">{r.emoji} • Real • {timeAgo(r.createdAt)} ago</div></div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {uid !== user.uid && <button className="iconbtn" onClick={() => report(uid)}>🚩</button>}
                  {uid === user.uid && <button className="pill" style={{ background: '#171919', color: '#F5F5F0' }} onClick={removeRealmoji}>Del</button>}
                </div>
              </div>
            ))}
            <p style={{ marginTop: 14 }}><b>Emoji Reactions — {totalEmoji}</b></p>
            {Object.entries(reactions).length === 0 && <p className="small">Inka Emoji Reactions levu.</p>}
            {Object.entries(reactions).map(([uid, r]) => {
              const e = typeof r === 'string' ? r : r?.emoji;
              const name = typeof r === 'string' ? 'Friend' : (r?.username || 'Friend');
              const label = CLIP_REACTIONS.find(x => x.emoji === e)?.label || '';
              return (
                <div key={uid} className="card row-between" style={{ marginTop: 8 }}>
                  <div className="row"><span style={{ fontSize: 26 }}>{e}</span><div><b>{uid === user.uid ? 'You' : name}</b><div className="small">{e} {label} • {timeAgo(r?.createdAt)} ago</div></div></div>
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
          <img key={uid} src={r.image} alt="" style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', border: '2px solid #C7FF3D', marginLeft: i === 0 ? 0 : -12, zIndex: 2 - i }} />
        ))}
        {rest > 0 && <div style={{ width: 38, height: 38, borderRadius: '50%', background: '#171919', border: '2px solid #C7FF3D', marginLeft: -12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 900, color: '#F5F5F0', zIndex: 1 }}>+{fmtNum(rest)}</div>}
        <span style={{ background: 'rgba(8,9,9,.7)', padding: '4px 10px', borderRadius: 99, fontSize: 12, fontWeight: 800, color: '#F5F5F0' }}>❤️ {totalEmoji} • 📸 {totalReal}</span>
      </div>
      {showAll && (
        <div className="backdrop" onClick={() => setShowAll(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()} style={{ maxHeight: '70vh' }}>
            <div className="handle" />
            <div className="row-between"><b style={{ fontSize: 18 }}>Reactions — Emoji {totalEmoji} • Real {totalReal}</b><button className="iconbtn" onClick={() => setShowAll(false)}>X</button></div>
            <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
              {CLIP_REACTIONS.map(r => (<span key={r.id} style={{ fontSize: 12, background: '#080909', padding: '6px 10px', borderRadius: 99 }}>{r.emoji} {r.label} {emojiCounts[r.emoji] || 0}</span>))}
            </div>
            <p style={{ marginTop: 14 }}><b>Real Reactions</b></p>
            {list.map(([uid, r]) => (
              <div key={uid} className="card row-between" style={{ marginTop: 8 }}>
                <div className="row">
                  <div style={{ position: 'relative' }}>
                    <img src={r.image} alt="" style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover' }} />
                    <span style={{ position: 'absolute', bottom: -2, right: -2, fontSize: 16, background: '#F5F5F0', borderRadius: '50%', width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{r.emoji}</span>
                  </div>
                  <div><b>{uid === user.uid ? 'You' : (r.username || 'Friend')}</b><div className="small">{r.emoji} • Real • {timeAgo(r.createdAt)} ago</div></div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {uid !== user.uid && <button className="iconbtn" onClick={async () => { if (window.confirm('Report cheyala?')) { await reportReaction(db, basePath, uid, 'Inappropriate Real Reaction', user.uid); window.alert('Reported'); } }}>🚩</button>}
                  {uid === user.uid && <button className="pill" style={{ background: '#171919', color: '#F5F5F0' }} onClick={async () => { if (window.confirm('Real Reaction delete cheyala?')) await remove(ref(db, `${basePath}/realmojis/${uid}`)); }}>Del</button>}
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
function PostCard({ p, user, profile, U, db, showToast, posts, onOpenMenu, savedIds, onToggleSave, repostedIds, onToggleRepost }) {
  const [showComments, setShowComments] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showUser, setShowUser] = useState(false);
  const u = U(p.userId);
  const saved = savedIds?.includes(p.id);
  const reposted = repostedIds?.includes(p.id);
  return (
    <div className="post">
      <div className="post-head">
        <div className="av" style={{ background: '#292D2B' }} onClick={() => setShowUser(true)}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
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
          <div style={{ background: '#F5F5F0', width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ReactionBar postId={p.id} user={user} profile={profile} db={db} side="right" ownerId={p.userId} post={p} /></div>
          <button className="act" onClick={() => setShowComments(!showComments)} style={{ background: '#F5F5F0', width: 44, height: 44, borderRadius: '50%', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: '#080909' }}>💬</button>
          <button className="act" onClick={() => setShowShare(true)} style={{ background: '#F5F5F0', width: 44, height: 44, borderRadius: '50%', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: '#080909' }}>↗</button>
          {(p.type === 'REEL' || p.type === 'reel') && <button className="act" onClick={() => onToggleRepost && onToggleRepost(p)} style={{ background: reposted ? '#C7FF3D' : '#F5F5F0', width: 44, height: 44, borderRadius: '50%', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: '#080909' }}>🔁</button>}
        </div>
      </div>
      <div className="post-stats">
        <div className="row-between">
          <span className="small">💬 <CommentsCount postId={p.id} db={db} /> comments</span>
          <button onClick={() => onToggleSave(p.id)} style={{ background: 'none', border: 'none', fontSize: 22, color: saved ? '#C7FF3D' : '#929692' }} title={saved ? 'Saved - Click to Unsave' : 'Save'}>🔖</button>
        </div>
        {showComments && <NestedComments postId={p.id} user={user} profile={profile} db={db} ownerId={p.userId} />}
      </div>
      {showShare && <ShareSheet item={p} type="photo" user={user} profile={profile} db={db} onClose={() => setShowShare(false)} showToast={showToast} />}
      {showUser && <UserProfileSheet userId={p.userId} U={U} posts={posts} onClose={() => setShowUser(false)} user={user} profile={profile} showToast={showToast} />}
    </div>
  );
}
function ClipItem({ clip, u, user, profile, db, showToast, isActive, index, total, onShowComments, showComments, onShowShare, onToggleSave, saved, onToggleRepost, reposted, onOpenMenu }) {
  const videoRef = useRef(null);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [views, setViews] = useState(0);
  const [reposts, setReposts] = useState(0);
  useEffect(() => {
    return onValue(ref(db, `posts/${clip.id}/views`), s => { const v = s.val() || {}; setViews(Object.keys(v).length); });
  }, [clip.id, db]);
  useEffect(() => {
    return onValue(ref(db, `posts/${clip.id}/reposts`), s => { const v = s.val() || {}; setReposts(Object.keys(v).length); });
  }, [clip.id, db]);
  useEffect(() => {
    if (isActive && user) trackClipView(db, clip.id, user.uid);
  }, [isActive, clip.id, user, db]);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isActive && !paused) v.play().catch(() => {});
    else v.pause();
  }, [isActive, paused]);
  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted]);
  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) { v.play(); setPaused(false); } else { v.pause(); setPaused(true); }
  };
  const replay = () => { const v = videoRef.current; if (!v) return; v.currentTime = 0; v.play(); setPaused(false); };
  const handleTime = () => { const v = videoRef.current; if (v && v.duration) setProgress((v.currentTime / v.duration) * 100); };
  const handleEnded = () => { setPaused(true); };
  return (
    <div className="clip-item" data-id={clip.id}>
      <div style={{ position: 'absolute', inset: 0, background: '#080909' }} onClick={togglePlay}>
        {isVidUrl(clip.media)
          ? <video ref={videoRef} src={clip.media} autoPlay={isActive} loop playsInline muted={muted} preload={isActive ? 'auto' : 'metadata'} onTimeUpdate={handleTime} onWaiting={() => setLoading(true)} onPlaying={() => setLoading(false)} onCanPlay={() => setLoading(false)} onEnded={handleEnded} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <DualMedia p={clip} style={{ width: '100%', height: '100%', borderRadius: 0 }} />}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(8,9,9,.75) 0%, transparent 32%, transparent 68%, rgba(8,9,9,.45) 100%)' }} />
      </div>
      <div className="clip-topbar">
        <div className="logo-premium" style={{ fontSize: 22 }}>RAWLY<span style={{ color: '#C7FF3D' }}>.</span></div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="iconbtn" onClick={(e) => { e.stopPropagation(); showToast('Search', 'Discover lo search chey'); }}>🔍</button>
          <button className="iconbtn" onClick={(e) => { e.stopPropagation(); showToast('Notifications', 'Bell tab lo chudu'); }}>🔔</button>
        </div>
      </div>
      {loading && isVidUrl(clip.media) && <div className="clip-loading"><div className="clip-spinner" /></div>}
      {paused && <div className="clip-paused" onClick={togglePlay}>▶</div>}
      <div style={{ position: 'absolute', top: 64, right: 12, zIndex: 10, display: 'flex', gap: 6 }}>
        <button className="clip-mini" onClick={(e) => { e.stopPropagation(); setMuted(!muted); }}>{muted ? '🔇' : '🔊'}</button>
        <button className="clip-mini" onClick={(e) => { e.stopPropagation(); replay(); }}>↻</button>
        <button className="clip-mini" onClick={(e) => { e.stopPropagation(); onOpenMenu(clip); }}>⋯</button>
      </div>
      <div className="clip-progress"><i style={{ width: `${progress}%` }} /></div>
      <div style={{ position: 'absolute', left: 12, right: 72, bottom: 18, zIndex: 10 }}>
        <div className="row" style={{ marginBottom: 8 }}>
          <div className="av sm" style={{ background: '#292D2B' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
          <b style={{ textShadow: '0 1px 6px #000', color: '#F5F5F0' }}>@{u.username}</b>
          <button className="clip-follow" onClick={(e) => { e.stopPropagation(); showToast('Follow', `@${u.username} follow ayyav`); }}>Follow</button>
          <span className="small" style={{ color: '#F5F5F0' }}>{timeAgo(clip.createdAt)} ago</span>
        </div>
        {clip.caption && <p style={{ fontSize: 14, lineHeight: 1.4, textShadow: '0 1px 6px #000', color: '#F5F5F0' }}>{clip.caption}</p>}
        {clip.location && <p className="small" style={{ color: '#F5F5F0', marginTop: 4 }}>📍 {clip.location}</p>}
        {clip.musicName && <p className="small" style={{ color: '#F5F5F0', marginTop: 6 }}>🎵 {clip.musicName}{clip.musicName === 'No Music - Original Audio' ? '' : ' • Original Audio preserved'}</p>}
        {clip.isOriginalAudio && <p className="small" style={{ color: '#C7FF3D', marginTop: 2 }}>● Original Audio • No Filter</p>}
        <div style={{ marginTop: 10 }}><RealReactionsLeft postId={clip.id} db={db} user={user} ownerId={clip.userId} post={clip} /></div>
      </div>
      <div style={{ position: 'absolute', right: 12, bottom: 18, display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center', zIndex: 10 }}>
        <div className="clip-action">
          <div style={{ background: '#F5F5F0', width: 48, height: 48, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ReactionBar postId={clip.id} user={user} profile={profile} db={db} side="right" ownerId={clip.userId} post={clip} /></div>
          <span>React</span>
        </div>
        <div className="clip-action">
          <button className="clip-action-btn" onClick={(e) => { e.stopPropagation(); onShowComments(clip); }}>💬</button>
          <span><CommentsCount postId={clip.id} db={db} /></span>
        </div>
        <div className="clip-action">
          <button className="clip-action-btn" onClick={(e) => { e.stopPropagation(); onShowShare(clip); }}>↗</button>
          <span>Send</span>
        </div>
        <div className="clip-action">
          <button className="clip-action-btn" style={{ background: saved ? '#C7FF3D' : '#F5F5F0' }} onClick={(e) => { e.stopPropagation(); onToggleSave(clip.id); }}>🔖</button>
          <span>{saved ? 'Saved' : 'Save'}</span>
        </div>
        <div className="clip-action">
          <button className="clip-action-btn" style={{ background: reposted ? '#C7FF3D' : '#F5F5F0' }} onClick={(e) => { e.stopPropagation(); onToggleRepost(clip); }}>🔁</button>
          <span>{fmtNum(reposts)}</span>
        </div>
        <div className="clip-action">
          <div className="clip-action-btn" style={{ fontSize: 18 }}>👁️</div>
          <span>{fmtViews(views)}</span>
        </div>
      </div>
      {showComments && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, background: '#171919', border: '1px solid #292D2B', borderRadius: '20px 20px 0 0', padding: 14, maxHeight: '52%', overflowY: 'auto', zIndex: 20 }} onClick={e => e.stopPropagation()}>
          <div className="row-between"><b>Comments • <CommentsCount postId={clip.id} db={db} /></b><button className="iconbtn" onClick={() => onShowComments(null)}>X</button></div>
          <NestedComments postId={clip.id} user={user} profile={profile} db={db} ownerId={clip.userId} />
        </div>
      )}
    </div>
  );
}
function ClipsTab({ user, profile, posts, U, db, showToast, setTab, savedIds, onToggleSave, repostedIds, onToggleRepost, friends }) {
  const [showShare, setShowShare] = useState(null);
  const [showComments, setShowComments] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [clipMenu, setClipMenu] = useState(null);
  const [filter, setFilter] = useState('All');
  const listRef = useRef(null);
  let clips = posts.filter(p => p.type === 'REEL' || p.type === 'reel' || p.type === 'CLIP');
  if (filter === 'Friends') clips = clips.filter(p => friends?.includes(p.userId) || p.userId === user.uid);
  if (filter === 'Saved') clips = clips.filter(p => savedIds?.includes(p.id));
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
    <div>
      <div className="clip-topbar"><div className="logo-premium" style={{ fontSize: 22 }}>RAWLY<span style={{ color: '#C7FF3D' }}>.</span></div><div style={{ display: 'flex', gap: 8 }}><button className="iconbtn">🔍</button><button className="iconbtn">🔔</button></div></div>
      <div className="center" style={{ paddingTop: 60 }}>
        <div style={{ fontSize: 60 }}>🎬</div>
        <h2 style={{ marginTop: 12 }}>No Clips Yet</h2>
        <p className="small">First Clip — Nuvve Teesko! Live Camera tho • Original Audio • No Filter</p>
        <button className="pill large" style={{ width: '100%', background: '#C7FF3D', color: '#080909', padding: 14, marginTop: 16 }} onClick={() => setTab('capture')}>Create Clip</button>
      </div>
    </div>
  );
  return (
    <div>
      <div className="chiprow" style={{ padding: '4px 0' }}>
        <button className={`chip ${filter === 'All' ? 'on' : ''}`} onClick={() => setFilter('All')}>All Clips</button>
        <button className={`chip ${filter === 'Friends' ? 'on' : ''}`} onClick={() => setFilter('Friends')}>Friends</button>
        <button className={`chip ${filter === 'Saved' ? 'on' : ''}`} onClick={() => setFilter('Saved')}>Saved</button>
        <button className="chip" onClick={() => setTab('capture')}>+ New Clip</button>
      </div>
      <div ref={listRef} className="clips-scroll">
        {clips.map((clip, i) => {
          const u = U(clip.userId);
          return (
            <ClipItem key={clip.id} clip={clip} u={u} user={user} profile={profile} db={db} showToast={showToast} isActive={activeId === clip.id} index={i} total={clips.length} onShowComments={(c) => setShowComments(showComments?.id === c?.id ? null : c)} showComments={showComments?.id === clip.id} onShowShare={setShowShare} onToggleSave={onToggleSave} saved={savedIds?.includes(clip.id)} onToggleRepost={onToggleRepost} reposted={repostedIds?.includes(clip.id)} onOpenMenu={setClipMenu} />
          );
        })}
      </div>
      {showShare && <ShareSheet item={showShare} type="reel" user={user} profile={profile} db={db} onClose={() => setShowShare(null)} showToast={showToast} />}
      {clipMenu && (
        <div className="backdrop" onClick={() => setClipMenu(null)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="handle" />
            <div className="row-between"><b>@{U(clipMenu.userId).username} — Clip Menu</b><button className="iconbtn" onClick={() => setClipMenu(null)}>X</button></div>
            {clipMenu.userId === user.uid ? (
              <div className="set-list" style={{ marginTop: 12 }}>
                <div className="set-row" onClick={() => { showToast('Edit Caption', 'Caption edit - Soon'); setClipMenu(null); }}><span>✏️</span><b style={{ flex: 1 }}>Edit Caption</b></div>
                <div className="set-row" onClick={() => { showToast('Insights', 'Post menu lo View Insights chudu'); setClipMenu(null); }}><span>📊</span><b style={{ flex: 1 }}>View Insights</b></div>
                <div className="set-row" onClick={async () => { if (window.confirm('Delete this Clip?')) { await remove(ref(db, `posts/${clipMenu.id}`)); setClipMenu(null); } }}><span style={{ color: '#ff3b30' }}>🗑️</span><b style={{ flex: 1, color: '#ff3b30' }}>Delete Clip</b></div>
              </div>
            ) : (
              <div className="set-list" style={{ marginTop: 12 }}>
                <div className="set-row" onClick={() => { showToast('Profile', 'Opening profile'); setClipMenu(null); }}><span>👤</span><b style={{ flex: 1 }}>View Profile</b></div>
                <div className="set-row" onClick={() => { showToast('Not Interested', 'Ee Clip malli chupincham'); setClipMenu(null); }}><span>👁️</span><b style={{ flex: 1 }}>Not Interested</b></div>
                <div className="set-row" onClick={() => { showToast('Reported', 'Team review chesthundi'); setClipMenu(null); }}><span>🚩</span><b style={{ flex: 1 }}>Report</b></div>
              </div>
            )}
            <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={() => setClipMenu(null)}>Cancel</button>
          </div>
        </div>
      )}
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
    await sendClipNotification(db, to.id, user.uid, profile?.name || profile?.username, '', 'follow', `${profile?.name || 'User'} sent you a friend request`);
    showToast('Request Sent', `To @${to.username}`);
  };
  const acceptReq = async (r) => {
    await update(ref(db, `friend_requests/${r.id}`), { status: 'accepted' });
    await sendClipNotification(db, r.fromId, user.uid, profile?.name || profile?.username, '', 'follow', `${profile?.name || 'User'} accepted your friend request`);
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
              <div className="row"><div className="av sm" style={{ background: '#292D2B' }}>{(r.fromName || 'U')[0]}</div><div><b>{r.fromName}</b><div className="small">{timeAgo(r.createdAt)} ago</div></div></div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="pill" style={{ background: '#C7FF3D', color: '#080909' }} onClick={() => acceptReq(r)}>Accept</button>
                <button className="pill" style={{ background: '#171919', color: '#F5F5F0' }} onClick={() => rejectReq(r)}>X</button>
              </div>
            </div>
          ))}
        </>
      )}
      <p style={{ margin: '16px 0 8px' }}><b>Discover People</b></p>
      {others.length === 0 ? <p className="small">Evaru leru — Friends ni invite chey.</p> : others.map(u => (
        <div key={u.id} className="card row-between" style={{ marginBottom: 8 }}>
          <div className="row">
            <div className="av sm" style={{ background: '#292D2B' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
            <div><b>{u.name}</b><div className="small">@{u.username}</div></div>
          </div>
          <button className="pill" style={{ background: sent.includes(u.id) ? '#171919' : '#C7FF3D', color: sent.includes(u.id) ? '#929692' : '#080909' }} onClick={() => !sent.includes(u.id) && sendReq(u)}>{sent.includes(u.id) ? 'Requested' : 'Add Friend'}</button>
        </div>
      ))}
      <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={() => setTab('chat')}>Go to Chat →</button>
    </div>
  );
}
function ProfileTab({ user, profile, friends, posts, stories, showToast, db, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, exportState, onOpenSettings, savedIds, onToggleSave, repostedIds, onToggleRepost }) {
  const [tab2, setTab2] = useState('clips');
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
  const repostedPosts = posts.filter(p => (repostedIds || []).includes(p.id));
  const totalViews = myPosts.reduce((sum, p) => sum + (p.views ? Object.keys(p.views).length : 0), 0);
  const myRealTotal = myPosts.reduce((sum, p) => sum + (p.realmojis ? Object.keys(p.realmojis).length : 0), 0);
  const myEmojiTotal = myPosts.reduce((sum, p) => sum + (p.reactions ? Object.keys(p.reactions).length : 0), 0);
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
        <div className="av lg" style={{ background: '#292D2B', margin: '0 auto' }}>
          {profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'A')[0]}
        </div>
        {editing ? (
          <div style={{ marginTop: 12 }}>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Name" />
            <input value={bio} onChange={e => setBio(e.target.value)} placeholder="Bio" style={{ marginTop: 8 }} />
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button className="pill" style={{ flex: 1, background: '#C7FF3D', color: '#080909' }} onClick={saveProfile}>Save</button>
              <button className="pill" style={{ flex: 1, background: '#171919', color: '#F5F5F0' }} onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <>
            <h2 style={{ marginTop: 12 }}>{profile?.name}</h2>
            <p className="small">@{profile?.username} • {profile?.bio}</p>
            <p className="small" style={{ color: '#C7FF3D', marginTop: 4 }}>UNFILTERED • UNEDITED • UNFAKE</p>
            <button className="pill" style={{ marginTop: 10, background: '#171919', color: '#F5F5F0' }} onClick={() => setEditing(true)}>✏️ Edit Profile</button>
          </>
        )}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 22, margin: '16px 0', flexWrap: 'wrap' }}>
          <div onClick={() => setTab2('photos')}><div className="stat-num">{photos.length}</div><div className="stat-label">Photos</div></div>
          <div onClick={() => setTab2('clips')}><div className="stat-num">{clips.length}</div><div className="stat-label">Clips</div></div>
          <div onClick={() => setTab2('reposts')}><div className="stat-num">{repostedPosts.length}</div><div className="stat-label">Reposts</div></div>
          <div onClick={() => setShowFriends(true)}><div className="stat-num">{friends.length}</div><div className="stat-label">Friends</div></div>
          <div><div className="stat-num">{fmtNum(totalViews)}</div><div className="stat-label">Views</div></div>
          <div><div className="stat-num">{myRealTotal}</div><div className="stat-label">Real</div></div>
          <div><div className="stat-num">{myEmojiTotal}</div><div className="stat-label">Emoji</div></div>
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
                <div key={dk} className="row-between" style={{ padding: '10px 0', borderBottom: '1px solid #292D2B' }}>
                  <div><b style={{ fontSize: 14 }}>{f.label}</b><div className="small">{f.tag} • {r.moments.length} moments</div></div>
                  <button className="pill" style={{ background: '#C7FF3D', color: '#080909' }} onClick={() => setRecapView({ uid: user.uid, dateKey: dk })}>▶ Play</button>
                </div>
              );
            })}
            {exportState.exporting && <p className="small" style={{ marginTop: 8 }}>Exporting... {exportState.progress}%</p>}
            {exportState.url && <a href={exportState.url} download="rawly-recap.webm" style={{ color: '#F5F5F0', fontSize: 14 }}>⬇ Download Recap Video</a>}
          </div>
        )}
      </div>
      <div className="seg2">
        <button className={tab2 === 'clips' ? 'on' : ''} onClick={() => setTab2('clips')}>🎬 Clips ({clips.length})</button>
        <button className={tab2 === 'photos' ? 'on' : ''} onClick={() => setTab2('photos')}>📸 Photos</button>
        <button className={tab2 === 'reposts' ? 'on' : ''} onClick={() => setTab2('reposts')}>🔁 Reposts</button>
        <button className={tab2 === 'saved' ? 'on' : ''} onClick={() => setTab2('saved')}>🔖 Saved</button>
      </div>
      <p className="small" style={{ marginBottom: 10 }}>Clips — Published • Views • Reactions • Real Reactions • Saved (private)</p>
      {tab2 === 'clips' && (clips.length === 0 ? <p className="small center" style={{ padding: 20 }}>No clips yet — Live Camera nunchi teesko.</p> : <div className="grid3">{clips.map(p => (
        <div key={p.id} className="cell tall" onClick={() => setViewPost(p)}>
          <DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} />
          <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>▶</span>
          <span style={{ position: 'absolute', left: 6, top: 6, background: 'rgba(8,9,9,.7)', padding: '3px 8px', borderRadius: 99, fontSize: 11, fontWeight: 800 }}>👁️ {fmtNum(p.views ? Object.keys(p.views).length : 0)}</span>
          <RealCountBadge postId={p.id} db={db} />
        </div>
      ))}</div>)}
      {tab2 === 'photos' && (photos.length === 0 ? <p className="small center" style={{ padding: 20 }}>No photos yet.</p> : <div className="grid3">{photos.map(p => (
        <div key={p.id} className="cell" onClick={() => setViewPost(p)}>
          <DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} />
          <RealCountBadge postId={p.id} db={db} />
        </div>
      ))}</div>)}
      {tab2 === 'reposts' && (repostedPosts.length === 0 ? <p className="small center" style={{ padding: 20 }}>No reposts yet — Clip lo 🔁 Repost click chey.</p> : <div className="grid3">{repostedPosts.map(p => (
        <div key={p.id} className="cell tall" onClick={() => setViewPost(p)}>
          <DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} />
          <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>🔁</span>
          <RealCountBadge postId={p.id} db={db} />
        </div>
      ))}</div>)}
      {tab2 === 'saved' && (savedPosts.length === 0 ? <p className="small center" style={{ padding: 20 }}>No saved posts — Post lo 🔖 Save click chey. Private — only you see this.</p> : <div className="grid3">{savedPosts.map(p => (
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
              <div key={fid} className="card row" style={{ marginTop: 8 }}><div className="av sm" style={{ background: '#292D2B' }}>{fid.slice(0, 1).toUpperCase()}</div><b>{fid.slice(0, 8)}...</b></div>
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
              <PostCard p={viewPost} user={user} profile={profile} U={(id) => ({ name: profile?.name, username: profile?.username, hue: 20, photo: profile?.photo })} db={db} showToast={showToast} posts={posts} onOpenMenu={() => {}} savedIds={savedIds} onToggleSave={onToggleSave} repostedIds={repostedIds} onToggleRepost={onToggleRepost} />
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
      ctx.fillStyle = '#080909'; ctx.fillRect(0, 0, 720, 1280);
      if (img) ctx.drawImage(img, 0, 0, 720, 1280);
      else { ctx.fillStyle = '#171919'; ctx.fillRect(0, 0, 720, 1280); ctx.fillStyle = '#F5F5F0'; ctx.font = '60px Manrope, Arial'; ctx.fillText('📸', 320, 640); }
      if (front) { ctx.save(); ctx.beginPath(); ctx.roundRect(36, 36, 190, 250, 18); ctx.clip(); ctx.drawImage(front, 36, 36, 190, 250); ctx.restore(); }
      ctx.fillStyle = 'rgba(8,9,9,.6)'; ctx.fillRect(0, 1080, 720, 200);
      ctx.fillStyle = '#F5F5F0'; ctx.font = 'bold 34px Manrope, Arial'; ctx.fillText(opts.title || 'My RAWLY Day', 36, 1140);
      ctx.font = '26px Manrope, Arial'; ctx.fillText((m.caption || '').slice(0, 40), 36, 1185);
      ctx.font = '22px Manrope, Arial'; ctx.fillText(`${i + 1}/${moments.length}`, 36, 1230);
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
        <div className="row"><div className="av sm" style={{ background: '#292D2B' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'U')[0]}</div><b style={{ color: '#F5F5F0' }}>{profile?.name} — Recap</b><span className="small">{recapView.dateKey}</span></div>
        <button className="iconbtn" onClick={onClose}>X</button>
      </div>
      <div style={{ flex: 1, background: '#080909', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }} onClick={() => { if (idx + 1 >= moments.length) onClose(); else setIdx(idx + 1); }}>
        {m && (isImgUrl(m.media) ? <img src={m.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : isVidUrl(m.media) ? <video src={m.media} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ fontSize: 60 }}>📸</span>)}
        {m?.frontMedia && <div className="bereal-pip">{isVidUrl(m.frontMedia) ? <video src={m.frontMedia} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={m.frontMedia} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>}
        <div style={{ position: 'absolute', left: 12, bottom: 16, right: 12 }}><b style={{ textShadow: '0 1px 6px #000', color: '#F5F5F0' }}>{m?.caption || ''}</b><div className="small" style={{ color: '#ddd' }}>{idx + 1}/{moments.length} • {m?.type}</div></div>
      </div>
      <div style={{ padding: 12, display: 'flex', gap: 8, background: '#080909' }}>
        <button className="pill" style={{ flex: 1, background: '#C7FF3D', color: '#080909' }} onClick={() => onExport(moments)} disabled={exportState.exporting}>{exportState.exporting ? `Exporting ${exportState.progress}%...` : '⬇ Export as Video'}</button>
        <button className="pill" style={{ flex: 1, background: '#171919', color: '#F5F5F0' }} onClick={onClose}>Close</button>
      </div>
      {exportState.url && <div style={{ padding: '0 12px 12px', textAlign: 'center', background: '#080909' }}><a href={exportState.url} download="rawly-recap.webm" style={{ color: '#F5F5F0', fontWeight: 700 }}>⬇ Download Video</a></div>}
    </div>
  );
}

function ClipPreview({ videoUrl, isVideo, frontImage, backImage, caption, setCaption, audience, setAudience, location, setLocation, onPublish, onRetake, onCancel, publishing, mode, selectedMusic, isOriginalAudio }) {
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = muted;
    if (playing) v.play().catch(() => {}); else v.pause();
  }, [playing, muted]);
  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <button className="iconbtn" onClick={onCancel}>‹</button>
        <b style={{ fontSize: 18 }}>Preview — {mode === 'reel' ? 'Clip' : mode === 'story' ? 'Story' : 'Photo'}</b>
        <span style={{ width: 38 }} />
      </div>
      <div style={{ position: 'relative', width: '100%', aspectRatio: '9/16', maxHeight: '58vh', borderRadius: 16, overflow: 'hidden', background: '#080909' }} onClick={() => setPlaying(!playing)}>
        {isVideo && videoUrl ? <video ref={videoRef} src={videoUrl} autoPlay loop playsInline muted={muted} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : backImage ? (isVidUrl(backImage) ? <video ref={videoRef} src={backImage} autoPlay loop playsInline muted={muted} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={backImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />)
          : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>📸</div>}
        {frontImage && <div style={{ position: 'absolute', top: 14, left: 14, width: '28%', aspectRatio: '3/4', borderRadius: 16, overflow: 'hidden', border: '2px solid #C7FF3D' }}>{isVidUrl(frontImage) ? <video src={frontImage} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={frontImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>}
        {!playing && <div className="clip-paused">▶</div>}
        <button className="clip-mini" style={{ position: 'absolute', top: 12, right: 12 }} onClick={(e) => { e.stopPropagation(); setMuted(!muted); }}>{muted ? '🔇' : '🔊'}</button>
        {caption && <div style={{ position: 'absolute', left: 12, right: 12, bottom: 12, color: '#F5F5F0', textShadow: '0 1px 6px #000', fontWeight: 600 }}>{caption}</div>}
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button className="pill" style={{ flex: 1, background: '#171919', color: '#F5F5F0' }} onClick={() => setPlaying(!playing)}>{playing ? '⏸ Pause' : '▶ Play'}</button>
        <button className="pill" style={{ flex: 1, background: '#171919', color: '#F5F5F0' }} onClick={onRetake}>🔄 Retake</button>
        <button className="pill" style={{ flex: 1, background: '#171919', color: '#ff5a5a' }} onClick={onCancel}>Cancel</button>
      </div>
      <input placeholder="Add a caption... #rawly" value={caption} onChange={e => setCaption(e.target.value)} style={{ marginTop: 12 }} />
      <input placeholder="Location (optional) — e.g. Hyderabad" value={location} onChange={e => setLocation(e.target.value)} style={{ marginTop: 8 }} />
      <div className="row-between" style={{ marginTop: 12 }}>
        <span className="small">Audience</span>
        <div style={{ display: 'flex', gap: 6 }}>
          {['Everyone', 'Friends'].map(a => <button key={a} className={`chip ${audience === a ? 'on' : ''}`} onClick={() => setAudience(a)}>{a}</button>)}
        </div>
      </div>
      <div className="card" style={{ marginTop: 10 }}>
        <b style={{ fontSize: 14 }}>Audio</b>
        <p className="small" style={{ marginTop: 4 }}>{isOriginalAudio ? '● Original Audio — preserved, no filter' : `🎵 ${selectedMusic?.name || 'Original Audio'}`}</p>
        <p className="small">No beauty filter • No face enhancement • Original quality</p>
      </div>
      <button className="pill large" style={{ width: '100%', background: '#C7FF3D', color: '#080909', padding: 15, marginTop: 14 }} onClick={onPublish} disabled={publishing}>{publishing ? 'Publishing...' : mode === 'reel' ? 'Publish Clip →' : mode === 'story' ? 'Publish Story →' : 'Send RAWLY →'}</button>
      <p className="small center" style={{ marginTop: 8 }}>Video auto-publish avvadu — Nuvvu confirm cheste matrame publish avthundi.</p>
    </div>
  );
}
function CaptureTab({ setTab, showToast, db, user, profile, startMode, onModeUsed, allUsers }) {
  const [mode, setMode] = useState(startMode || 'reel');
  const [step, setStep] = useState('choose');
  const [frontImage, setFrontImage] = useState('');
  const [backImage, setBackImage] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [dualMode, setDualMode] = useState(true);
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [isLive, setIsLive] = useState(false);
  const [frontStream, setFrontStream] = useState(null);
  const [backStream, setBackStream] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [flash, setFlash] = useState(false);
  const [timer, setTimer] = useState(0);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [selectedMusic, setSelectedMusic] = useState(MUSIC_TRACKS[6]);
  const [musicCat, setMusicCat] = useState('All');
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [recapMode, setRecapMode] = useState(false);
  const [audience, setAudience] = useState('Everyone');
  const [publishing, setPublishing] = useState(false);
  const [camError, setCamError] = useState('');
  const frontVideoRef = useRef(null);
  const backVideoRef = useRef(null);
  const frontCanvasRef = useRef(null);
  const backCanvasRef = useRef(null);
  const audioRef = useRef(null);
  const timerRef = useRef(null);
  const recTimerRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const MAX_REC = mode === 'reel' ? 60 : 15;
  useEffect(() => { if (startMode) { setMode(startMode); setStep('camera'); onModeUsed && onModeUsed(); } }, [startMode]);
  useEffect(() => () => { stopStreams(); if (audioRef.current) audioRef.current.pause(); }, []);
  const startLive = async () => {
    setCamError('');
    try {
      const front = await getFrontCameraStream(true);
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
      showToast('Live Camera On', 'Front + Back Dual Ready — Real Time Only • Mic ON');
    } catch (e) { setCamError('Camera / Mic permission ivvu: ' + e.message); window.alert('Camera permission ivvu: ' + e.message); }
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
    const fC = frontCanvasRef.current, bC = backCanvasRef.current;
    if (fC && frontVideoRef.current) {
      const fv = frontVideoRef.current;
      fC.width = fv.videoWidth || 480; fC.height = fv.videoHeight || 640;
      const ctx = fC.getContext('2d'); ctx.drawImage(fv, 0, 0, fC.width, fC.height);
      addWatermark(fC);
      setFrontImage(fC.toDataURL('image/jpeg', 0.85));
    }
    if (bC && backVideoRef.current) {
      const bv = backVideoRef.current;
      bC.width = bv.videoWidth || 480; bC.height = bv.videoHeight || 640;
      const ctx = bC.getContext('2d'); ctx.drawImage(bv, 0, 0, bC.width, bC.height);
      addWatermark(bC);
      setBackImage(bC.toDataURL('image/jpeg', 0.85));
    }
    setVideoUrl('');
    stopStreams();
    setStep('preview');
  };
  const startRecording = async () => {
    try {
      const stream = frontStream || backStream || await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: { echoCancellation: true, noiseSuppression: true } });
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : '';
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 2500000 } : { videoBitsPerSecond: 2500000 });
      chunksRef.current = [];
      rec.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const reader = new FileReader();
        reader.onload = () => { setFrontImage(''); setBackImage(''); setVideoUrl(reader.result); setStep('preview'); };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = rec; rec.start(250); setRecording(true); setElapsed(0);
      showToast('● Recording...', `Original Audio ON • Max ${MAX_REC}s`);
    } catch (e) { window.alert('Recording Fail: ' + e.message); }
  };
  const stopRecording = () => { if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop(); setRecording(false); };
  const cancelRecording = () => { if (mediaRecorderRef.current?.state === 'recording') { mediaRecorderRef.current.onstop = null; mediaRecorderRef.current.stop(); } setRecording(false); setElapsed(0); showToast('Recording Cancelled', ''); };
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
    if (!ok) showToast(next ? 'Flash On (Sim)' : 'Flash Off', 'Ee device lo torch support ledu');
  };
  const resetAll = () => { setStep('choose'); setFrontImage(''); setBackImage(''); setVideoUrl(''); setCaption(''); setLocation(''); setElapsed(0); };
  const doSend = async () => {
    if (!backImage && !frontImage && !videoUrl) { showToast('Clip ledu', 'Mundhu Live Camera tho record chey'); return; }
    if (publishing) return;
    setPublishing(true);
    try {
      const isOriginalAudio = !selectedMusic || selectedMusic.id === 'none';
      const payload = {
        userId: safeUid(user), username: safeName(profile), caption: caption || '',
        media: videoUrl || backImage || frontImage, frontMedia: frontImage || '',
        type: mode === 'reel' ? 'REEL' : mode === 'story' ? 'STORY' : 'REAL',
        hue: 20, createdAt: new Date().toISOString(),
        musicName: isOriginalAudio ? 'Original Audio' : selectedMusic?.name || 'Original Audio',
        isOriginalAudio, isRealTime: true, audience,
        location: location.trim() || '', duration: elapsed || 0,
        isLate: new Date().getHours() >= 22
      };
      if (!payload.media) throw new Error('Media missing');
      if (mode === 'story') await push(ref(db, 'stories'), payload);
      else await push(ref(db, 'posts'), payload);
      showToast(mode === 'story' ? 'Story Posted! 🎉' : mode === 'reel' ? 'Clip Published! 🎉' : 'RAWLY Posted! 🎉', caption ? caption.slice(0, 30) : '');
      resetAll();
      setTab(mode === 'reel' ? 'clips' : 'home');
    } catch (e) { window.alert('Post Fail: ' + e.message); }
    finally { setPublishing(false); }
  };
  if (step === 'preview') return (
    <ClipPreview videoUrl={videoUrl} isVideo={!!videoUrl} frontImage={frontImage} backImage={backImage} caption={caption} setCaption={setCaption} audience={audience} setAudience={setAudience} location={location} setLocation={setLocation} onPublish={doSend} onRetake={() => { setFrontImage(''); setBackImage(''); setVideoUrl(''); setStep('camera'); startLive(); }} onCancel={() => { setFrontImage(''); setBackImage(''); setVideoUrl(''); setStep('choose'); }} publishing={publishing} mode={mode} selectedMusic={selectedMusic} isOriginalAudio={!selectedMusic || selectedMusic.id === 'none'} />
  );
  if (step === 'choose') return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}><b style={{ fontSize: 24 }}>Capture</b><span className="small">Real Time Only • No Gallery</span></div>
      <div className="seg">
        <button className={mode === 'photo' ? 'on photo' : ''} onClick={() => setMode('photo')}>📸 Photo</button>
        <button className={mode === 'reel' ? 'on reel' : ''} onClick={() => setMode('reel')}>🎬 Clip</button>
        <button className={mode === 'story' ? 'on story' : ''} onClick={() => setMode('story')}>✨ Story</button>
      </div>
      <div className="capture-choose" onClick={() => { setStep('camera'); startLive(); }} style={{ border: '1px solid #292D2B' }}>
        <span className="capture-choose-icon">🎥</span>
        <div style={{ flex: 1 }}><b>Open Live Camera — {mode === 'photo' ? 'Photo' : mode === 'reel' ? `Clip (up to ${MAX_REC}s)` : 'Story'}</b><div className="small">Front + Back Dual • Real Time • No Filters • Mic ON</div></div>
        <span>›</span>
      </div>
      {camError && <div className="card" style={{ background: '#3A1111', color: '#FF8A8A', marginBottom: 10 }}>{camError}</div>}
      <div className="card" style={{ background: '#171919', border: '1px solid #292D2B' }}>
        <b>⚡ Real Time Rule</b>
        <p className="small" style={{ marginTop: 6 }}>Photos, Clips, Stories — anni Live Camera tho matrame vastayi. Gallery nunchi upload cheyalemu — Fake undadu, Only Real untundi. Original Audio preserved. No beauty filter.</p>
      </div>
      <div className="card" style={{ marginTop: 10 }}>
        <b>🎵 Audio — {selectedMusic?.name}</b>
        <p className="small" style={{ marginTop: 4 }}>Music optional. Default = Original Audio. No mandatory music.</p>
        <div style={{ display: 'flex', gap: 6, marginTop: 8, overflowX: 'auto' }}>
          {MUSIC_CATEGORIES.map(c => <button key={c} className={`chip ${musicCat === c ? 'on' : ''}`} onClick={() => setMusicCat(c)}>{c}</button>)}
        </div>
        <div style={{ marginTop: 8 }}>
          {MUSIC_TRACKS.filter(t => musicCat === 'All' || t.cat === musicCat).slice(0, 5).map(t => (
            <div key={t.id} className="row-between" style={{ padding: '8px 0', borderBottom: '1px solid #292D2B' }}>
              <div><b style={{ fontSize: 14 }}>{t.name}</b><div className="small">{t.artist} • {t.cat}</div></div>
              <button className="pill" onClick={() => { setSelectedMusic(t); if (t.url && audioRef.current) { audioRef.current.src = t.url; audioRef.current.play(); setIsMusicPlaying(true); } else if (audioRef.current) { audioRef.current.pause(); setIsMusicPlaying(false); } }}>{selectedMusic?.id === t.id && isMusicPlaying ? '⏸' : '▶'}</button>
            </div>
          ))}
        </div>
        <audio ref={audioRef} hidden />
      </div>
    </div>
  );
  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <button className="iconbtn" onClick={() => { stopStreams(); if (recording) cancelRecording(); setStep('choose'); }}>‹</button>
        <b style={{ fontSize: 18 }}>{mode === 'photo' ? '📸 Photo — Live' : mode === 'reel' ? '🎬 Clip — Live' : '✨ Story — Live'}</b>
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
              <div style={{ position: 'absolute', top: 14, left: 14, width: '28%', aspectRatio: '3/4', borderRadius: 16, overflow: 'hidden', border: '2px solid #C7FF3D', boxShadow: '0 6px 20px rgba(0,0,0,.6)', zIndex: 5 }}>
                <video ref={frontVideoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            )}
          </>
        ) : (
          <div className="sim" onClick={startLive}>📷<br />Tap to Start Camera<br /><span className="viewfinder-caption">Real Time Only — No Gallery • Mic ON</span></div>
        )}
        {timer > 0 && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 90, fontWeight: 900, background: 'rgba(8,9,9,.4)', zIndex: 10, color: '#F5F5F0' }}>{timer}</div>}
        {recording && <div style={{ position: 'absolute', top: 12, right: 12, zIndex: 10 }}><span className="rec-timer">● REC {elapsed}s / {MAX_REC}s</span></div>}
        {recording && <div className="clip-progress" style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 11 }}><i style={{ width: `${(elapsed / MAX_REC) * 100}%` }} /></div>}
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
      {recording && <button className="pill" style={{ width: '100%', marginTop: 8, background: '#171919', color: '#ff5a5a' }} onClick={cancelRecording}>Cancel Recording</button>}
      <div className="seg camera-seg">
        <button className={mode === 'photo' ? 'on photo' : ''} onClick={() => setMode('photo')}>Photo</button>
        <button className={mode === 'reel' ? 'on reel' : ''} onClick={() => setMode('reel')}>Clip</button>
        <button className={mode === 'story' ? 'on story' : ''} onClick={() => setMode('story')}>Story</button>
      </div>
      <p className="small center">Timer: <b style={{ color: '#F5F5F0' }} onClick={() => setTimer(3)}>3s</b> • Dual: {dualMode ? 'ON' : 'OFF'} • Zoom: {zoom}x • Mic: ON • No Gallery</p>
    </div>
  );
}

// Helpers + LoginScreen + Export — Paste ABOVE App() if missing, or keep in same file
function safeUid(u) { return u?.uid || 'anon'; }
function safeName(p) { return p?.name || p?.username || 'User'; }
function isImgUrl(u) { return typeof u === 'string' && (u.startsWith('data:image') || /\.(jpg|jpeg|png|webp|gif|avif)(\?|$)/i.test(u) || u.includes('images') || u.includes('photo')); }
function isVidUrl(u) { return typeof u === 'string' && (u.startsWith('data:video') || /\.mp4|\.webm|\.mov|\.m4v/i.test(u)); }
function timeAgo(iso) {
  if (!iso) return 'now';
  const s = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (s < 60) return 'now';
  if (s < 3600) return Math.floor(s / 60) + 'm';
  if (s < 86400) return Math.floor(s / 3600) + 'h';
  return Math.floor(s / 86400) + 'd';
}
function todayKey() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function fmtNum(n) { if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M'; if (n >= 1000) return (n / 1000).toFixed(1) + 'K'; return String(n); }
function fmtViews(n) { if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M'; if (n >= 1000) return (n / 1000).toFixed(1) + 'K'; return String(n); }
async function sendClipNotification(db, toUid, fromUid, fromName, postId, type, text) {
  if (!toUid || toUid === fromUid) return;
  try { await push(ref(db, `notifications/${toUid}`), { fromUid, fromName, postId, type, text, createdAt: new Date().toISOString(), read: false }); } catch (e) {}
}
async function sendReactionNotification(db, ownerId, fromUid, fromName, postId, type, emoji) {
  if (!ownerId || ownerId === fromUid) return;
  const text = type === 'real' ? `${fromName} sent a Real Reaction ${emoji}` : `${fromName} reacted ${emoji}`;
  await sendClipNotification(db, ownerId, fromUid, fromName, postId, type === 'real' ? 'real' : 'reaction', text);
}
async function reportReaction(db, basePath, targetUid, reason, reporterId) {
  await push(ref(db, 'reports'), { basePath, targetUid, reason, reporterId, createdAt: new Date().toISOString(), status: 'pending', type: 'reaction' });
}
async function trackClipView(db, postId, viewerUid) {
  if (!viewerUid) return;
  try { await set(ref(db, `posts/${postId}/views/${viewerUid}`), { createdAt: new Date().toISOString() }); } catch (e) {}
}
function randomTimeInWindow(uid, dateKey, kind, from, to) {
  const [fh, fm] = from.split(':').map(Number); const [th] = to.split(':').map(Number);
  const h = fh + Math.floor(Math.random() * Math.max(1, th - fh));
  return `${String(h).padStart(2, '0')}:${String(fm).padStart(2, '0')}`;
}
async function getFrontCameraStream(withAudio) {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const vids = devices.filter(d => d.kind === 'videoinput');
  const front = vids.find(d => /front|user|selfie/i.test(d.label)) || vids[0];
  const constraints = { video: front ? { deviceId: { exact: front.deviceId }, width: { ideal: 480 }, height: { ideal: 640 } } : { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 640 } }, audio: withAudio ? { echoCancellation: true, noiseSuppression: true } : false };
  return await navigator.mediaDevices.getUserMedia(constraints);
}
function attachStream(videoEl, stream) { if (videoEl) videoEl.srcObject = stream; }
async function applyZoomToStream(stream, zoom) {
  try { const track = stream.getVideoTracks()[0]; const caps = track.getCapabilities?.(); if (caps?.zoom) await track.applyConstraints({ advanced: [{ zoom }] }); return true; } catch (e) { return false; }
}
async function applyFlashToStream(stream, on) {
  try { const track = stream?.getVideoTracks?.()[0]; if (!track) return false; const caps = track.getCapabilities?.(); if (caps?.torch) { await track.applyConstraints({ advanced: [{ torch: on }] }); return true; } return false; } catch (e) { return false; }
}
function addWatermark(canvas) {
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(8,9,9,.55)'; ctx.fillRect(10, canvas.height - 34, 130, 24);
  ctx.fillStyle = '#C7FF3D'; ctx.font = 'bold 14px Manrope, Arial'; ctx.fillText('RAWLY • REAL', 16, canvas.height - 17);
}
function LoginScreen({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState(''); const [username, setUsername] = useState(''); const [email, setEmail] = useState(''); const [pass, setPass] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async () => {
    setErr(''); if (!email.includes('@')) { setErr('Valid email ivvu'); return; } if (pass.length < 6) { setErr('Password min 6 chars'); return; }
    if (mode === 'signup' && !username.trim()) { setErr('Username ivvu'); return; }
    setBusy(true);
    try {
      if (mode === 'login') { const cred = await signInWithEmailAndPassword(auth, email, pass); onLogin({ uid: cred.user.uid, email: cred.user.email, name: cred.user.displayName || '', username: username || cred.user.email.split('@')[0], photo: cred.user.photoURL || '' }); }
      else { const cred = await createUserWithEmailAndPassword(auth, email, pass); await updateProfile(cred.user, { displayName: name || username }); onLogin({ uid: cred.user.uid, email: cred.user.email, name: name || username, username: username || email.split('@')[0], photo: '' }); }
    } catch (e) { setErr(e.message.replace('Firebase: ', '').replace(/\(auth\/[^)]+\)/, '')); }
    setBusy(false);
  };
  const google = async () => {
    try { const r = await signInWithPopup(auth, new GoogleAuthProvider()); onLogin({ uid: r.user.uid, email: r.user.email, name: r.user.displayName || '', username: r.user.displayName?.replace(/\s/g, '').toLowerCase() || r.user.email.split('@')[0], photo: r.user.photoURL || '' }); } catch (e) { setErr(e.message); }
  };
  return (
    <div style={{ padding: '28px 4px 10px' }}>
      <div className="center"><RawlyLogo size={72} /><h1 style={{ fontSize: 34, margin: '14px 0 4px' }}>Welcome to RAWLY</h1><p className="small">No Filters. No Fake. Only Real.</p></div>
      <div className="seg" style={{ marginTop: 22 }}><button className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Login</button><button className={mode === 'signup' ? 'on' : ''} onClick={() => setMode('signup')}>Sign Up</button></div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
        {mode === 'signup' && (<><input placeholder="Full Name" value={name} onChange={e => setName(e.target.value)} /><input placeholder="Username (no spaces)" value={username} onChange={e => setUsername(e.target.value.replace(/\s/g, ''))} /></>)}
        <input placeholder="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} />
        <input placeholder="Password (min 6)" type="password" value={pass} onChange={e => setPass(e.target.value)} />
        {err && <div style={{ color: '#ff5a5a', fontSize: 13 }}>{err}</div>}
        <button className="pill large" style={{ width: '100%', padding: 15 }} onClick={submit} disabled={busy}>{busy ? 'Please wait...' : mode === 'login' ? 'Login →' : 'Create Account →'}</button>
        <div style={{ textAlign: 'center', color: '#929692', fontSize: 12 }}>or</div>
        <button className="pill" style={{ width: '100%', background: '#F5F5F0', color: '#080909', padding: 14 }} onClick={google}>G Continue with Google</button>
      </div>
      <p className="small center" style={{ marginTop: 18 }}>By continuing, you agree — Real Time Only. No Gallery Uploads. No Filters.</p>
    </div>
  );
}
function RawlyLogo({ size }) { return (<div style={{ width: size, height: size, borderRadius: 22, background: '#C7FF3D', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.42, fontWeight: 900, color: '#080909', margin: '0 auto' }}>R</div>); }
function DualMedia({ p, style }) {
  const main = p.media || '';
  const front = p.frontMedia || '';
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', ...style }}>
      {isVidUrl(main) ? <video src={main} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : isImgUrl(main) ? <img src={main} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36 }}>📸</div>}
      {front && <div className="bereal-pip" style={{ width: '28%', top: 10, left: 10 }}>{isVidUrl(front) ? <video src={front} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={front} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>}
    </div>
  );
}
function RealCountBadge({ postId, db }) {
  const [real, setReal] = useState(0); const [emoji, setEmoji] = useState(0);
  useEffect(() => {
    const u1 = onValue(ref(db, `posts/${postId}/realmojis`), s => setReal(Object.keys(s.val() || {}).length));
    const u2 = onValue(ref(db, `posts/${postId}/reactions`), s => setEmoji(Object.keys(s.val() || {}).length));
    return () => { u1(); u2(); };
  }, [postId, db]);
  if (real === 0 && emoji === 0) return null;
  return <span style={{ position: 'absolute', right: 6, bottom: 6, background: 'rgba(8,9,9,.75)', padding: '3px 8px', borderRadius: 99, fontSize: 11, fontWeight: 800, color: '#F5F5F0' }}>❤️ {emoji} • 📸 {real}</span>;
}
const CLIP_REACTIONS = [
  { id: 'love', emoji: '❤️', label: 'Love' },
  { id: 'funny', emoji: '😂', label: 'Funny' },
  { id: 'wow', emoji: '😮', label: 'Wow' },
  { id: 'sad', emoji: '😢', label: 'Sad' },
  { id: 'fire', emoji: '🔥', label: 'Fire' },
  { id: 'like', emoji: '👍', label: 'Like' },
];
const MUSIC_CATEGORIES = ['All', 'Trending', 'Telugu', 'Hindi', 'English', 'Lo-Fi', 'Viral'];
const MUSIC_TRACKS = [
  { id: 'none', name: 'No Music - Original Audio', artist: 'Original', cat: 'All', url: '' },
  { id: 't1', name: 'Pushpa Beat', artist: 'Telugu', cat: 'Telugu', url: '' },
  { id: 't2', name: 'Mass Vibe', artist: 'Telugu', cat: 'Telugu', url: '' },
  { id: 'h1', name: 'Bollywood Hit', artist: 'Hindi', cat: 'Hindi', url: '' },
  { id: 'e1', name: 'Chill Pop', artist: 'English', cat: 'English', url: '' },
  { id: 'l1', name: 'Lo-Fi Rain', artist: 'Lo-Fi', cat: 'Lo-Fi', url: '' },
  { id: 'v1', name: 'Viral Trend', artist: 'Viral', cat: 'Viral', url: '' },
];
export default App;
