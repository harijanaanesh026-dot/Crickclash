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
  const a = fh * 60 + fm; const b = th * 60 + tm;
  const mins = Math.floor(a + rand() * (b - a));
  return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
}

// ===== UNIQUE 1 - RAW SCORE =====
function calcRawScore(posts, userId) {
  const mine = (posts || []).filter(p => p.userId === userId);
  if (mine.length === 0) return 50;
  let score = 50;
  mine.forEach(p => {
    if (p.capturedLive) score += 5;
    if (p.isLate) score -= 5;
    if (p.onTime) score += 10;
  });
  return Math.max(0, Math.min(100, score));
}
function rawScoreLabel(score) {
  if (score >= 90) return '100% REAL 🔥';
  if (score >= 75) return 'Mostly Real 💯';
  if (score >= 50) return 'Getting Real 🙂';
  return 'Fake Risk ⚠️';
}

// ===== UNIQUE 2 - TIME CAPSULE =====
function isCapsuleLocked(capsule) {
  if (!capsule || !capsule.unlockDate) return false;
  return new Date() < new Date(capsule.unlockDate);
}
function capsuleUnlockLabel(capsule) {
  if (!capsule?.unlockDate) return '';
  const d = new Date(capsule.unlockDate);
  return 'Unlocks on ' + d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

const MUSIC_CATEGORIES = ['All','Mass','Love','Chill','Sad','Party','Devotional','LoFi','Trending'];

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
        {mode === 'phone' ? <input placeholder="+91 Phone number" value={phone} onChange={e => setPhone(e.target.value)} style={{ marginTop: 20 }} /> : <input placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} style={{ marginTop: 20 }} />}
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
  const [openChatUserId, setOpenChatUserId] = useState(null);
  // Followers / Following - Real - Firebase follows node nunchi
  const [followersMap, setFollowersMap] = useState({});

  const [settings, setSettings] = useState({
    photo: { on: true, from: '09:00', to: '12:00', alert: '' },
    reel: { on: true, from: '13:00', to: '17:00', alert: '' },
    story: { on: true, from: '18:00', to: '22:00', alert: '' },
    privateAccount: false,
    notif: { likes: true, comments: true, follows: true, mentions: true, real: true, photo: true, clip: true, story: true }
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

  useEffect(() => {
    setTimeout(() => {
      setSplash(false);
      if (!localStorage.getItem('rawly_onboard')) setOnboard(true);
    }, 1800);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (gUser) => {
      if (gUser) {
        const snap = await new Promise(res => onValue(ref(db, `users/${gUser.uid}`), s => res(s.val()), { onlyOnce: true }));
        const uname = snap?.username || gUser.displayName || (gUser.email ? gUser.email.split('@')[0] : 'user');
        setUser({ uid: gUser.uid, email: gUser.email });
        const p = { username: uname, name: snap?.name || gUser.displayName || 'Anesh', bio: snap?.bio || 'Catching the unfiltered bits.', hue: 20, photo: snap?.photo || gUser.photoURL || '', email: gUser.email };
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
    onValue(ref(db, 'posts'), s => {
      const v = s.val() || {};
      setPosts(Object.entries(v).map(([id, p]) => ({ id, ...p })).reverse());
    });
  }, []);

  useEffect(() => {
    onValue(ref(db, 'users'), s => {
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

  // Followers Map - followersMap[followerId][followingId] = true
  useEffect(() => {
    onValue(ref(db, 'follows'), s => setFollowersMap(s.val() || {}));
  }, []);

  const getFollowersCount = (uid) => {
    let c = 0;
    Object.keys(followersMap).forEach(fid => { if (followersMap[fid]?.[uid]) c++; });
    return c;
  };
  const getFollowingCount = (uid) => Object.keys(followersMap[uid] || {}).length;
  const isFollowing = (uid) => !!(user?.uid && followersMap[user.uid]?.[uid]);

  useEffect(() => {
    onValue(ref(db, 'stories'), s => {
      const v = s.val() || {};
      setStories(Object.entries(v).map(([id, st]) => ({ id, ...st })).filter(st => Date.now() - new Date(st.createdAt) < 24 * 60 * 60 * 1000));
    });
  }, []);

  const showToast = (title, sub, mode) => {
    setToast({ title, sub, mode });
    setTimeout(() => setToast(null), 8000);
  };

  const U = (id) => {
    if (id === 'me' || id === user?.uid) {
      return { name: profile?.name || profile?.username || 'You', username: profile?.username || 'you', hue: 20, online: true, photo: profile?.photo || '' };
    }
    const f = allUsers.find(u => u.id === id);
    return f || { name: 'User', username: 'user', hue: 100, online: false };
  };

  const openChatWith = (otherId) => {
    setOpenChatUserId(otherId);
    setTab('chat');
  };

  const toggleFollow = async (targetId, targetUsername) => {
    if (!user?.uid || targetId === user.uid) return;
    const followRef = ref(db, `follows/${user.uid}/${targetId}`);
    if (followersMap[user.uid]?.[targetId]) {
      await remove(followRef);
      showToast('Unfollowed', `@${targetUsername} ni unfollow chesav`);
    } else {
      await set(followRef, { createdAt: new Date().toISOString(), username: targetUsername || 'user' });
      showToast('Following!', `@${targetUsername} ni follow chesav`);
    }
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
      ...dayPosts.map(p => ({ id: p.id, type: p.type === 'REEL' || p.type === 'reel' ? 'reel' : 'photo', media: p.media, caption: p.caption, createdAt: p.createdAt, hue: p.hue || 20 })),
      ...dayStories.map(s => ({ id: s.id, type: 'story', media: s.media, caption: s.caption, createdAt: s.createdAt, hue: s.hue || 20 }))
    ].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    return { dateKey, moments };
  };

  const getAllRecapDates = (uid) => {
    const keys = new Set([...posts.filter(p => p.userId === uid).map(p => dateKeyOf(p.createdAt)), ...stories.filter(s => s.userId === uid).map(s => dateKeyOf(s.createdAt))]);
    return [...keys].sort().reverse();
  };

  const formatRecapDate = (key) => {
    const d = new Date(key + 'T12:00:00');
    const today = new Date();
    const y = new Date(); y.setDate(today.getDate() - 1);
    return { label: d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), tag: key === dateKeyOf(today.toISOString()) ? 'Today' : key === dateKeyOf(y.toISOString()) ? 'Yesterday' : '' };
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

  const allPosts = posts.filter(p => {
    if (hiddenPosts.includes(p.id)) return false;
    if (homeFilter === 'Friends' && !friends.includes(p.userId) && p.userId !== user.uid) return false;
    return true;
  });

  if (authLoading) {
    return (<div className="app splash"><RawlyLogo size={100} /><p className="small" style={{ marginTop: 14 }}>Loading...</p></div>);
  }
  if (splash) {
    return (<div className="app splash"><RawlyLogo size={110} /><p className="splash-sub">Capture. Share. Be Rawly.</p></div>);
  }
  if (onboard && !user) {
    return (
      <div className="app" style={{ padding: 20, textAlign: 'center' }}>
        <RawlyLogo size={90} />
        <div style={{ marginTop: 30, background: '#111', borderRadius: 20, padding: 20 }}><h2 style={{ fontSize: 28 }}>No Filters.<br />No Fake.<br />Only Rawly.</h2></div>
        <button className="pill large" style={{ width: '100%', background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff', padding: 16, fontSize: 15, marginTop: 20 }} onClick={() => { localStorage.setItem('rawly_onboard', 'done'); setOnboard(false); }}>Get Started - It&apos;s Free</button>
      </div>
    );
  }
  if (!user) {
    return (
      <div className="app">
        <LoginScreen onLogin={async (u) => {
          setUser({ uid: u.uid, email: u.email });
          const p = { username: u.username || 'user', name: u.name || 'User', bio: 'Catching the unfiltered bits.', hue: 20, photo: u.photo || '', email: u.email || '' };
          setProfile(p);
          try { await set(ref(db, `users/${u.uid}`), p); } catch (e) {}
        }} />
      </div>
    );
  }

  const onToastClick = () => {
    if (toast?.mode) { setTab('capture'); setPendingCaptureMode(toast.mode); }
    setToast(null);
  };

  const myRawScore = calcRawScore(posts, user.uid);

  return (
    <div className="app">
      {toast && (
        <div className="toast" onClick={onToastClick}>
          <div className="av sm" style={{ background: 'hsl(40 55% 42%)' }}>R</div>
          <div style={{ flex: 1 }}><b>{toast.title}</b><div className="small">{toast.sub}</div></div>
          <span>›</span>
        </div>
      )}

      <main>
        {tab === 'home' && (
          <>
            <div className="topbar">
              <div className="logo-premium">RAWLY<span>.</span></div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="iconbtn" onClick={() => setTab('friends')} aria-label="Friends">👥</button>
                <button className="iconbtn" onClick={() => setTab('discover')} aria-label="Search">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><path d="M21 21 L16.5 16.5" /></svg>
                </button>
                <button className="iconbtn" onClick={() => setShowNotif(true)} aria-label="Notifications" style={{ position: 'relative' }}>
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 9 C18 5.5 15.3 3 12 3 C8.7 3 6 5.5 6 9 C6 13 4.5 14.5 4 16 C4 17 5 18 6 18 L18 18 C19 18 20 17 20 16 C19.5 14.5 18 13 18 9 Z" /><path d="M10 18 C10 19.5 11 21 12 21 C13 21 14 19.5 14 18" /></svg>
                  <span style={{ position: 'absolute', top: 8, right: 9, width: 8, height: 8, background: '#ff3b30', borderRadius: '50%', border: '2px solid #000' }} />
                </button>
              </div>
            </div>

            {/* RAW SCORE - BeReal lo ledu */}
            <div className="card" style={{ margin: '0 14px 10px', borderLeft: '3px solid #ffc247', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div><b>💯 RAW SCORE: {myRawScore}</b><div className="small">{rawScoreLabel(myRawScore)}</div></div>
              <span style={{ fontSize: 24 }}>🔥</span>
            </div>

            <div className="stories">
              <div className="story-item" onClick={() => { if (stories.some(s => s.userId === user.uid)) { setStoryView(user.uid); setStoryIdx(0); } else { setPendingCaptureMode('story'); setTab('capture'); } }}>
                <div className="ring" style={{ background: stories.some(s => s.userId === user.uid) ? undefined : '#222' }}>
                  <div className="av" style={{ background: 'hsl(20 55% 42%)' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.username?.[0] || 'A').toUpperCase()}<span className="story-plus">+</span></div>
                </div>
                <span>Your Drop</span>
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
            ) : (
              allPosts.map(p => <PostCard key={p.id} p={p} user={user} profile={profile} U={U} db={db} showToast={showToast} posts={posts} onOpenMenu={() => setPostMenu(p)} onMessage={openChatWith} onToggleFollow={toggleFollow} isFollowing={isFollowing} getFollowersCount={getFollowersCount} getFollowingCount={getFollowingCount} />)
            )}
          </>
        )}

        {tab === 'discover' && <DiscoverTab posts={posts} U={U} user={user} profile={profile} db={db} showToast={showToast} setTab={setTab} />}
        {tab === 'clips' && <ClipsTab user={user} profile={profile} posts={posts} U={U} db={db} showToast={showToast} setTab={setTab} />}
        {tab === 'chat' && <ChatTab user={user} profile={profile} allUsers={allUsers} friends={friends} db={db} openChatUserId={openChatUserId} clearOpenChat={() => setOpenChatUserId(null)} />}
        {tab === 'capture' && <CaptureTab setTab={setTab} showToast={showToast} db={db} user={user} profile={profile} startMode={pendingCaptureMode} onModeUsed={() => setPendingCaptureMode(null)} />}
        {tab === 'friends' && <FriendsTab user={user} profile={profile} allUsers={allUsers} showToast={showToast} db={db} setTab={setTab} onMessage={openChatWith} onToggleFollow={toggleFollow} isFollowing={isFollowing} />}
        {tab === 'profile' && <ProfileTab user={user} profile={profile} friends={friends} posts={posts} stories={stories} showToast={showToast} db={db} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={handleExport} exportState={exportState} onOpenSettings={() => setSheet('settings')} getFollowersCount={getFollowersCount} getFollowingCount={getFollowingCount} rawScore={myRawScore} />}
      </main>

      <nav className="bnav">
        <button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}>
          <svg viewBox="0 0 24 24" width="27" height="27" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11.5 L12 3 L21 11.5" /><path d="M5.5 10.5 V20 H18.5 V10.5" /><path d="M9.5 20 V14.5 H14.5 V20" /></svg>
          <span>Home</span>
        </button>
        <button className={tab === 'clips' ? 'on' : ''} onClick={() => setTab('clips')}>
          <svg viewBox="0 0 24 24" width="27" height="27" fill="currentColor"><path d="M7 4.5 L20 12 L7 19.5 Z" /></svg>
          <span>Clips</span>
        </button>
        <button className={tab === 'capture' ? 'on' : ''} onClick={() => setTab('capture')}>
          <svg viewBox="0 0 24 24" width="29" height="29" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /></svg>
          <span>Capture</span>
        </button>
        <button className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}>
          <svg viewBox="0 0 24 24" width="27" height="27" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3.5 C6.5 3.5 2.5 7 2.5 11.3 C2.5 14 4 16.3 6.3 17.6 L5.2 20.5 L8.8 19.2 C9.9 19.6 10.9 19.8 12 19.8 C17.5 19.8 21.5 16.2 21.5 11.3 C21.5 7 17.5 3.5 12 3.5 Z" /></svg>
          <span>Chat</span>
        </button>
        <button className={tab === 'profile' ? 'on' : ''} onClick={() => setTab('profile')}>
          <svg viewBox="0 0 24 24" width="27" height="27" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="7.5" r="3.8" /><path d="M4.5 20.5 C5.5 15.8 8.5 14.2 12 14.2 C15.5 14.2 18.5 15.8 19.5 20.5" /></svg>
          <span>Profile</span>
        </button>
      </nav>

      {storyView && <StoryViewer stories={stories.filter(s => s.userId === storyView)} idx={storyIdx} setIdx={setStoryIdx} onClose={() => setStoryView(null)} U={U} hue={hue} timeAgo={timeAgo} user={user} profile={profile} db={db} />}
      {sheet && <SettingsSheet settings={settings} setSettings={setSettings} onClose={() => setSheet(null)} onLogout={onLogout} user={user} db={db} profile={profile} initial={sheet} />}
      {recapView && <RecapViewer recapView={recapView} onClose={() => setRecapView(null)} getRecapFor={getRecapFor} posts={posts} stories={stories} user={user} profile={profile} db={db} onExport={handleExport} exportState={exportState} />}
      {showNotif && <NotificationsSheet onClose={() => setShowNotif(false)} user={user} db={db} U={U} setTab={setTab} />}
      {postMenu && (
        <PostMenuSheet post={postMenu} user={user} onClose={() => setPostMenu(null)} showToast={showToast}
          onHide={(id) => { setHiddenPosts(prev => [...prev, id]); setPostMenu(null); }}
          onDelete={async (id) => { await remove(ref(db, `posts/${id}`)); setPostMenu(null); }} />
      )}
    </div>
  );
}

function PostMenuSheet({ post, user, onClose, showToast, onHide, onDelete }) {
  const [saved, setSaved] = useState(false);
  const isMine = post.userId === user?.uid;
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="set-list">
          <div className="set-row" onClick={() => { setSaved(!saved); showToast(saved ? 'Removed from Saved' : 'Saved!', ''); }}><span>🔖</span><b style={{ flex: 1 }}>{saved ? 'Unsave' : 'Save'}</b></div>
          <div className="set-row" onClick={() => { showToast('Link Copied', ''); onClose(); }}><span>↗</span><b style={{ flex: 1 }}>Share</b></div>
          <div className="set-row" onClick={async () => { try { await navigator.clipboard.writeText(window.location.origin + '/post/' + post.id); showToast('Link Copied', ''); } catch (e) {} onClose(); }}><span>🔗</span><b style={{ flex: 1 }}>Copy Link</b></div>
          <div className="set-row" onClick={() => onHide(post.id)}><span>👁️</span><b style={{ flex: 1 }}>Hide Post</b></div>
          <div className="set-row" onClick={() => { showToast('Reported', 'Team review chesthundi'); onClose(); }}><span>🚩</span><b style={{ flex: 1 }}>Report</b></div>
          {isMine && (
          <div className="set-row" onClick={() => { if (window.confirm('Delete this Moment / Clip / Drop?')) onDelete(post.id); }}><span style={{ color: '#ff3b30' }}>🗑️</span><b style={{ flex: 1, color: '#ff3b30' }}>Delete</b></div>
          )}
        </div>
        <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

function NotificationsSheet({ onClose, user, db, U, setTab }) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    return onValue(ref(db, 'posts'), s => {
      const v = s.val() || {};
      const list = [];
      Object.entries(v).forEach(([id, p]) => {
        const likes = p.likes ? Object.keys(p.likes).length : 0;
        const comments = p.comments ? Object.keys(p.comments).length : 0;
        if (p.userId === user.uid && (likes > 0 || comments > 0)) list.push({ id, text: `Nee post ki ${likes} likes, ${comments} comments vachayi`, time: p.createdAt });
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
          <div className="center" style={{ padding: 30 }}><div style={{ fontSize: 48 }}>🔔</div><h3 style={{ marginTop: 10 }}>No Notifications Yet</h3><p className="small">Nee post ki like / comment vasthe - Ikkada vasthundi. Fake notification chupincham.</p></div>
        ) : items.map(n => (
          <div key={n.id} className="card row-between" style={{ marginTop: 10 }} onClick={() => { onClose(); setTab('home'); }}>
            <div className="row"><div className="av sm" style={{ background: 'hsl(40 55% 42%)' }}>R</div><div><b>{n.text}</b><div className="small">{timeAgo(n.time)} ago</div></div></div><span>›</span>
          </div>
        ))}
        <button className="pill" style={{ width: '100%', marginTop: 14 }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

function PostCard({ p, user, profile, U, db, showToast, posts, onOpenMenu, onMessage, onToggleFollow, isFollowing, getFollowersCount, getFollowingCount }) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentsCount, setCommentsCount] = useState(0);
  const u = U(p.userId);
  const likes = p.likes || {};
  const count = Object.keys(likes).length;
  const liked = !!likes[user.uid];
  const mine = p.userId === user.uid;

  // Comments Count - Live
  useEffect(() => {
    return onValue(ref(db, `posts/${p.id}/comments`), s => {
      setCommentsCount(Object.keys(s.val() || {}).length);
    });
  }, [p.id, db]);

  const toggleLike = async () => {
    const likeRef = ref(db, `posts/${p.id}/likes/${user.uid}`);
    if (liked) await remove(likeRef); else await set(likeRef, true);
  };

  const isReel = p.type === 'REEL' || p.type === 'reel';
  const typeLabel = isReel ? 'RAWLY Clip' : p.type === 'story' ? 'RAWLY Drop' : 'RAWLY Moment';

  return (
    <div className="card post">
      <div className="row-between" style={{ marginBottom: 8 }}>
        <div className="row" style={{ flex: 1 }}>
          <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <b>{u.username}</b>
              {p.capturedLive && <span className="pill" style={{ fontSize: 9, padding: '2px 6px', background: '#00e07a', color: '#000' }}>LIVE 📸</span>}
              {p.isLate && <span className="pill" style={{ fontSize: 9, padding: '2px 6px', background: '#ff3b30' }}>LATE</span>}
            </div>
            <div className="small">{timeAgo(p.createdAt)} · {typeLabel} {p.caption}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {!mine && (
            <button className="pill" style={{ padding: '6px 12px', fontSize: 12, background: isFollowing?.(p.userId) ? '#222' : '#fff', color: isFollowing?.(p.userId) ? '#fff' : '#000' }} onClick={() => onToggleFollow?.(p.userId, u.username)}>
              {isFollowing?.(p.userId) ? 'Following' : 'Follow'}
            </button>
          )}
          {!mine && <button className="pill" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => onMessage?.(p.userId)}>Message</button>}
          <button className="iconbtn" onClick={onOpenMenu}>•••</button>
        </div>
      </div>

      {p.capsule && isCapsuleLocked(p.capsule) ? (
        <div style={{ borderRadius: 14, padding: 40, textAlign: 'center', background: 'hsl(260 50% 15%)' }}>
          <div style={{ fontSize: 48 }}>🔒</div>
          <b>TIME CAPSULE</b>
          <div className="small" style={{ marginTop: 6 }}>{capsuleUnlockLabel(p.capsule)}</div>
          <div className="small">Ee Moment - aa date varaku Locked. Fake ga chupincham.</div>
        </div>
      ) : (
        <div className="post-media">
          {isImgUrl(p.media) ? <img src={p.media} alt="" /> : isVidUrl(p.media) ? <video src={p.media} controls playsInline /> : <div style={{ padding: 22, textAlign: 'center', background: hue(p.hue || 20), borderRadius: 14 }}><h2>{p.caption || 'RAWLY'}</h2></div>}
          {p.music && p.music !== 'none' && <div className="music-badge">🎵 {p.music}</div>}
        </div>
      )}

      <div className="row" style={{ gap: 6, marginTop: 10 }}>
        <button className="act" onClick={toggleLike} style={{ color: liked ? '#ff3b30' : '#fff' }}>{liked ? '❤️' : '🤍'}</button>
        <button className="act" onClick={() => setCommentsOpen(!commentsOpen)}>💬</button>
        <button className="act" onClick={() => { showToast('Link Copied', ''); }}>↗</button>
      </div>

      <div className="post-stats" style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        {count > 0 && <b>{fmtNum(count)} likes</b>}
        {count === 0 && <span className="small">Be the first to like</span>}
        <b onClick={() => setCommentsOpen(!commentsOpen)} style={{ cursor: 'pointer' }}>💬 {fmtNum(commentsCount)} comments</b>
      </div>
      {p.caption && <div style={{ marginTop: 6 }}><b>{u.username}</b> {p.caption}</div>}
      {commentsOpen && <NestedComments postId={p.id} user={user} U={U} db={db} />}
    </div>
  );
}

function NestedComments({ postId, user, U, db }) {
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');

  useEffect(() => {
    return onValue(ref(db, `posts/${postId}/comments`), s => {
      const v = s.val() || {};
      setComments(Object.entries(v).map(([id, c]) => ({ id, ...c })).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)));
    });
  }, [postId, db]);

  const addComment = async () => {
    const t = text.trim();
    if (!t) return;
    setText('');
    await push(ref(db, `posts/${postId}/comments`), { userId: user.uid, text: t, createdAt: new Date().toISOString() });
  };

  return (
    <div style={{ marginTop: 10 }}>
      {comments.map(c => {
        const cu = U(c.userId);
        return (
          <div key={c.id} className="row" style={{ alignItems: 'flex-start', marginBottom: 8 }}>
            <div className="av sm" style={{ background: `hsl(${cu.hue} 55% 42%)` }}>{cu.photo ? <img src={cu.photo} alt="" /> : (cu.name || 'U')[0]}</div>
            <div style={{ background: '#181818', borderRadius: 12, padding: '8px 10px', flex: 1 }}><b style={{ fontSize: 13 }}>{cu.username}</b><div style={{ fontSize: 14 }}>{c.text}</div><div className="small">{timeAgo(c.createdAt)}</div></div>
          </div>
        );
      })}
      <div className="row" style={{ marginTop: 8 }}>
        <input value={text} onChange={e => setText(e.target.value)} placeholder="Add a comment..." onKeyDown={e => { if (e.key === 'Enter') addComment(); }} style={{ flex: 1 }} />
        <button className="pill" onClick={addComment}>Send</button>
      </div>
    </div>
  );
}

function ProfileSheet({ id, user, U, db, onClose, onMessage, onToggleFollow, isFollowing, getFollowersCount, getFollowingCount }) {
  const u = U(id);
  const [postsCount, setPostsCount] = useState(0);
  useEffect(() => {
    return onValue(ref(db, 'posts'), s => {
      const v = s.val() || {};
      setPostsCount(Object.values(v).filter(p => p.userId === id).length);
    });
  }, [id, db]);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="center">
          <div className="av xl" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
          <h3 style={{ marginTop: 10 }}>{u.name}</h3>
          <div className="small">@{u.username}</div>
          <div className="row" style={{ justifyContent: 'center', gap: 18, marginTop: 12 }}>
            <div className="center"><b>{postsCount}</b><div className="small">Moments</div></div>
            <div className="center"><b>{fmtNum(getFollowersCount?.(id) || 0)}</b><div className="small">Followers</div></div>
            <div className="center"><b>{fmtNum(getFollowingCount?.(id) || 0)}</b><div className="small">Following</div></div>
          </div>
          <div className="row" style={{ justifyContent: 'center', marginTop: 14 }}>
            {id !== user.uid && <button className="pill" style={{ background: '#fff', color: '#000' }} onClick={() => { onMessage(id); onClose(); }}>Message</button>}
            {id !== user.uid && <button className="pill" onClick={() => onToggleFollow(id, u.username)}>{isFollowing?.(id) ? 'Following' : 'Follow'}</button>}
            <button className="pill" onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DiscoverTab({ posts, U, user, profile, db, showToast, setTab }) {
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState(null);
  const [profiles, setProfiles] = useState([]);
  useEffect(() => {
    return onValue(ref(db, 'users'), s => {
      const v = s.val() || {};
      setProfiles(Object.entries(v).map(([id, u]) => ({ id, ...u })));
    });
  }, [db]);
  const filtered = profiles.filter(p => p.id !== user.uid && (`${p.username || ''} ${p.name || ''}`.toLowerCase().includes(q.toLowerCase())));
  const gridPosts = posts.filter(p => p.userId !== user.uid);
  return (
    <div style={{ padding: 14 }}>
      <h2 style={{ marginBottom: 12 }}>Discover</h2>
      <div style={{ position: 'relative' }}>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search people..." style={{ width: '100%', paddingRight: 36 }} />
        {q && <button onClick={() => setQ('')} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#fff', fontSize: 18, cursor: 'pointer' }}>×</button>}
      </div>
      {q ? (
        <div style={{ marginTop: 14 }}>
          {filtered.length === 0 && <p className="small">No users found for “{q}”</p>}
          {filtered.map(p => (
            <div key={p.id} className="card row-between" onClick={() => setSelected(p.id)} style={{ marginBottom: 8, cursor: 'pointer' }}>
              <div className="row"><div className="av" style={{ background: `hsl(100 55% 42%)` }}>{p.photo ? <img src={p.photo} alt="" /> : (p.name || 'U')[0]}</div><div><b>{p.username}</b><div className="small">{p.name}</div></div></div><span>›</span>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="grid" style={{ marginTop: 14 }}>
            {gridPosts.map(p => (
              <div key={p.id} className="grid-item" onClick={() => setTab('home')} style={{ background: hue(p.hue || 20) }}>
                {isImgUrl(p.media) ? <img src={p.media} alt="" /> : isVidUrl(p.media) ? <video src={p.media} muted playsInline /> : <span style={{ fontSize: 28 }}>📸</span>}
              </div>
            ))}
          </div>
          {gridPosts.length === 0 && <p className="small center" style={{ marginTop: 20 }}>Inka posts levu - Nuvve first post chey!</p>}
        </>
      )}
      {selected && <ProfileSheet id={selected} user={user} U={U} db={db} onClose={() => setSelected(null)} onMessage={() => { setTab('chat'); }} onToggleFollow={() => {}} isFollowing={() => false} getFollowersCount={() => 0} getFollowingCount={() => 0} />}
    </div>
  );
}

function FriendsTab({ user, profile, allUsers, showToast, db, setTab, onMessage, onToggleFollow, isFollowing }) {
  const [q, setQ] = useState('');
  const [reqs, setReqs] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    return onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      setReqs(Object.entries(v).map(([id, r]) => ({ id, ...r })));
    });
  }, [db]);

  const incoming = reqs.filter(r => r.toId === user.uid && r.status === 'pending');
  const acceptedIds = reqs.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid)).map(r => r.fromId === user.uid ? r.toId : r.fromId);
  const sentIds = reqs.filter(r => r.fromId === user.uid && r.status === 'pending').map(r => r.toId);
  const others = allUsers.filter(u => u.id !== user.uid && !acceptedIds.includes(u.id) && !sentIds.includes(u.id) && (`${u.username || ''} ${u.name || ''}`.toLowerCase().includes(q.toLowerCase())));
  const friendsList = allUsers.filter(u => acceptedIds.includes(u.id) && (`${u.username || ''} ${u.name || ''}`.toLowerCase().includes(q.toLowerCase())));

  const sendRequest = async (toId) => {
    const exists = reqs.find(r => r.fromId === user.uid && r.toId === toId && r.status === 'pending');
    if (exists) return;
    await push(ref(db, 'friend_requests'), { fromId: user.uid, toId, status: 'pending', createdAt: new Date().toISOString() });
    showToast('Request Sent', 'Friend request pampincham');
  };
  const acceptRequest = async (r) => {
    await update(ref(db, `friend_requests/${r.id}`), { status: 'accepted' });
    showToast('Friend Added!', 'Ippudu chat cheyochu');
  };

  const Ulocal = (id) => allUsers.find(u => u.id === id) || { username: 'user', name: 'User', hue: 100 };

  return (
    <div style={{ padding: 14 }}>
      <h2 style={{ marginBottom: 12 }}>Friends</h2>
      <div style={{ position: 'relative' }}>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search friends..." style={{ width: '100%', paddingRight: 36 }} />
        {q && <button onClick={() => setQ('')} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#fff', fontSize: 18, cursor: 'pointer' }}>×</button>}
      </div>

      {incoming.length > 0 && (
        <>
          <h3 style={{ marginTop: 18 }}>Requests ({incoming.length})</h3>
          {incoming.map(r => {
            const u = Ulocal(r.fromId);
            return (
              <div key={r.id} className="card row-between" style={{ marginTop: 8 }}>
                <div className="row"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.username}</b><div className="small">{u.name}</div></div></div>
                <button className="pill" style={{ background: '#fff', color: '#000' }} onClick={() => acceptRequest(r)}>Accept</button>
              </div>
            );
          })}
        </>
      )}

      <h3 style={{ marginTop: 18 }}>My Friends ({friendsList.length})</h3>
      {friendsList.length === 0 && <p className="small">Inka friends leru - Kindha nunchi add chey.</p>}
      {friendsList.map(u => (
        <div key={u.id} className="card row-between" style={{ marginTop: 8 }}>
          <div className="row" style={{ flex: 1 }} onClick={() => setSelected(u.id)}><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.username}</b><div className="small">{u.name} · {u.bio || ''}</div></div></div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="pill" onClick={() => onMessage(u.id)}>Message</button>
            <button className="pill" onClick={() => onToggleFollow(u.id, u.username)}>{isFollowing(u.id) ? 'Following' : 'Follow'}</button>
          </div>
        </div>
      ))}

      <h3 style={{ marginTop: 18 }}>People You May Know</h3>
      {others.map(u => (
        <div key={u.id} className="card row-between" style={{ marginTop: 8 }}>
          <div className="row" style={{ flex: 1 }} onClick={() => setSelected(u.id)}><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.username}</b><div className="small">{u.name}</div></div></div>
          <button className="pill" style={{ background: '#fff', color: '#000' }} onClick={() => sendRequest(u.id)}>+ Add</button>
        </div>
      ))}
      {selected && <ProfileSheet id={selected} user={user} U={Ulocal} db={db} onClose={() => setSelected(null)} onMessage={onMessage} onToggleFollow={onToggleFollow} isFollowing={isFollowing} getFollowersCount={() => 0} getFollowingCount={() => 0} />}
    </div>
  );
}

function ChatTab({ user, profile, allUsers, friends, db, openChatUserId, clearOpenChat }) {
  const [selectedId, setSelectedId] = useState(null);
  const [q, setQ] = useState('');
  const [chats, setChats] = useState({});
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    if (openChatUserId) { setSelectedId(openChatUserId); clearOpenChat(); }
  }, [openChatUserId, clearOpenChat]);

  useEffect(() => {
    return onValue(ref(db, 'chats'), s => setChats(s.val() || {}));
  }, [db]);

  const chatIdFor = (a, b) => [a, b].sort().join('_');
  useEffect(() => {
    if (!selectedId) return;
    return onValue(ref(db, `chats/${chatIdFor(user.uid, selectedId)}/messages`), s => {
      const v = s.val() || {};
      setMsgs(Object.entries(v).map(([id, m]) => ({ id, ...m })).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)));
    });
  }, [selectedId, user.uid, db]);

  const Ulocal = (id) => allUsers.find(u => u.id === id) || { username: 'user', name: 'User', hue: 100, photo: '' };
  const chatList = allUsers.filter(u => u.id !== user.uid && (`${u.username || ''} ${u.name || ''}`.toLowerCase().includes(q.toLowerCase())));

  const sendMsg = async () => {
    const t = text.trim();
    if (!t || !selectedId) return;
    setText('');
    await push(ref(db, `chats/${chatIdFor(user.uid, selectedId)}/messages`), { fromId: user.uid, text: t, createdAt: new Date().toISOString() });
  };

  if (selectedId) {
    const u = Ulocal(selectedId);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <div className="row" style={{ padding: 12, borderBottom: '1px solid #222' }}>
          <button className="iconbtn" onClick={() => setSelectedId(null)}>←</button>
          <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
          <div style={{ flex: 1 }}><b>{u.username}</b><div className="small">● Online</div></div>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: 14 }}>
          {msgs.length === 0 && <p className="small center" style={{ marginTop: 40 }}>Say Hi 👋 - First message pampu!</p>}
          {msgs.map(m => {
            const isMe = m.fromId === user.uid;
            return (
              <div key={m.id} style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start', marginBottom: 8 }}>
                <div style={{ background: isMe ? '#fff' : '#222', color: isMe ? '#000' : '#fff', padding: '8px 12px', borderRadius: 16, maxWidth: '75%' }}>{m.text}<div className="small" style={{ color: isMe ? '#666' : '#999', fontSize: 10 }}>{timeAgo(m.createdAt)}</div></div>
              </div>
            );
          })}
          {typing && <div className="small">Typing...</div>}
        </div>
        <div className="row" style={{ padding: 12, borderTop: '1px solid #222' }}>
          <input value={text} onChange={e => setText(e.target.value)} placeholder="Message..." onKeyDown={e => { if (e.key === 'Enter') sendMsg(); }} style={{ flex: 1 }} />
          <button className="pill" style={{ background: '#fff', color: '#000' }} onClick={sendMsg}>Send</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: 14 }}>
      <h2 style={{ marginBottom: 12 }}>Chats</h2>
      <div style={{ position: 'relative' }}>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search chats..." style={{ width: '100%', paddingRight: 36 }} />
        {q && <button onClick={() => setQ('')} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#fff', fontSize: 18, cursor: 'pointer' }}>×</button>}
      </div>
      <div style={{ marginTop: 14 }}>
        {chatList.map(u => {
          const cid = chatIdFor(user.uid, u.id);
          const last = chats[cid]?.messages ? Object.values(chats[cid].messages).pop() : null;
          return (
            <div key={u.id} className="card row-between" style={{ marginBottom: 8, cursor: 'pointer' }} onClick={() => setSelectedId(u.id)}>
              <div className="row"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.username}</b><div className="small">{last ? last.text.slice(0, 40) : 'Say Hi 👋'}</div></div></div>
              <span>›</span>
            </div>
          );
        })}
        {chatList.length === 0 && <p className="small center" style={{ marginTop: 20 }}>No chats - Friends nunchi Message kotti start chey.</p>}
      </div>
    </div>
  );
}

function CaptureTab({ setTab, showToast, db, user, profile, startMode, onModeUsed }) {
  const [mode, setMode] = useState(null); // null = Selection Screen - Indhaka laaga
  const [facingMode, setFacingMode] = useState('user');
  const [captured, setCaptured] = useState(null);
  const [recording, setRecording] = useState(false);
  const [caption, setCaption] = useState('');
  const [selectedMusic, setSelectedMusic] = useState(null);
  const [musicCat, setMusicCat] = useState('All');
  const [isCapsule, setIsCapsule] = useState(false);
  const [capsuleDate, setCapsuleDate] = useState('');
  const [flashOn, setFlashOn] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const backStream = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  useEffect(() => {
    if (startMode) {
      if (startMode === 'photo') setMode('photo');
      else if (startMode === 'reel') setMode('reel');
      else if (startMode === 'story') setMode('story');
      onModeUsed && onModeUsed();
    }
  }, [startMode, onModeUsed]);

  // Camera - Mode select chesaka matrame start avvali
  useEffect(() => {
    if (!mode || captured) return;
    startCamera();
    return () => stopCamera();
    // eslint-disable-next-line
  }, [facingMode, mode, captured]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode }, audio: mode === 'reel' });
      if (videoRef.current) videoRef.current.srcObject = stream;
      streamRef.current = stream;
      backStream.current = stream;
    } catch (e) {
      showToast('Camera Blocked', 'Browser lo Camera Permission Allow chey');
    }
  };
  const stopCamera = () => {
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    streamRef.current = null;
  };

  const takePhoto = () => {
    const v = videoRef.current;
    if (!v) return;
    const c = canvasRef.current;
    c.width = v.videoWidth; c.height = v.videoHeight;
    const ctx = c.getContext('2d');
    if (facingMode === 'user') { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(v, 0, 0);
    const out = document.createElement('canvas');
    out.width = c.width; out.height = c.height;
    const octx = out.getContext('2d');
    octx.drawImage(c, 0, 0);
    if (flashOn) { octx.fillStyle = 'rgba(255,255,255,0.25)'; octx.fillRect(0, 0, out.width, out.height); }
    setCaptured(out.toDataURL('image/jpeg', 0.8));
    stopCamera();
  };

  const startRecording = () => {
    const v = videoRef.current;
    if (!v || !v.srcObject) return;
    chunksRef.current = [];
    const rec = new MediaRecorder(v.srcObject, { mimeType: 'video/webm' });
    rec.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const reader = new FileReader();
      reader.onload = () => setCaptured(reader.result);
      reader.readAsDataURL(blob);
      stopCamera();
    };
    mediaRecorderRef.current = rec;
    rec.start();
    setRecording(true);
    timerRef.current = setTimeout(() => stopRecording(), 15000);
  };
  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') mediaRecorderRef.current.stop();
    clearTimeout(timerRef.current);
    setRecording(false);
  };

  const retake = () => { setCaptured(null); setCaption(''); };
  const postNow = async () => {
    if (!captured) return;
    // RAWLY RULE: Only Live Camera Capture - Gallery NOT Allowed
    if (!backStream.current && !captured) return;
    const now = new Date().toISOString();
    const post = {
      userId: user.uid, username: profile?.username || 'user', media: captured, caption: caption || '',
      type: mode === 'reel' ? 'REEL' : mode === 'story' ? 'story' : 'photo',
      hue: 20, createdAt: now, capturedLive: true, onTime: true, isLate: false,
      music: selectedMusic?.id || 'none',
      capsule: isCapsule && capsuleDate ? { unlockDate: capsuleDate, createdAt: now } : null,
    };
    if (mode === 'story') {
      await push(ref(db, 'stories'), post);
    } else {
      await push(ref(db, 'posts'), post);
    }
    showToast(mode === 'reel' ? 'RAWLY Clip Posted!' : mode === 'story' ? 'RAWLY Drop Posted!' : 'RAWLY Moment Posted!', 'Real ga capture chesav 🔥');
    setCaptured(null); setCaption(''); setIsCapsule(false); setCapsuleDate(''); setSelectedMusic(null);
    setTab('home');
  };

  const filteredMusic = MUSIC_TRACKS.filter(t => musicCat === 'All' || t.cat === musicCat);

  // ===== SELECTION SCREEN - Capture click chesaka - Indhaka laaga =====
  if (!mode) {
    return (
      <div style={{ padding: 14 }}>
        <h2 style={{ marginBottom: 4 }}>Capture</h2>
        <p className="small" style={{ marginBottom: 16 }}>Emi capture chesthav? - Real Camera Only 📸</p>

        <div className="capture-opt" onClick={() => setMode('photo')} style={{ background: 'linear-gradient(135deg,#ffc247,#ff5a8a)', borderRadius: 20, padding: 20, marginBottom: 12, cursor: 'pointer' }}>
          <div style={{ fontSize: 40 }}>📸</div>
          <b style={{ fontSize: 20 }}>RAWLY Moment</b>
          <div style={{ fontSize: 13, opacity: 0.9 }}>Photo - Live Camera - Feed lo untundi</div>
          <div style={{ marginTop: 10, fontSize: 13, fontWeight: 700 }}>Tap to Capture →</div>
        </div>

        <div className="capture-opt" onClick={() => setMode('reel')} style={{ background: 'linear-gradient(135deg,#a855f7,#ff5a8a)', borderRadius: 20, padding: 20, marginBottom: 12, cursor: 'pointer' }}>
          <div style={{ fontSize: 40 }}>🎬</div>
          <b style={{ fontSize: 20 }}>RAWLY Clip</b>
          <div style={{ fontSize: 13, opacity: 0.9 }}>15s Video + Music - Clips lo untundi</div>
          <div style={{ marginTop: 10, fontSize: 13, fontWeight: 700 }}>Tap to Record →</div>
        </div>

        <div className="capture-opt" onClick={() => setMode('story')} style={{ background: 'linear-gradient(135deg,#00e07a,#00bfff)', borderRadius: 20, padding: 20, cursor: 'pointer' }}>
          <div style={{ fontSize: 40 }}>💧</div>
          <b style={{ fontSize: 20 }}>RAWLY Drops</b>
          <div style={{ fontSize: 13, opacity: 0.9 }}>Photo / Video - 24h lo pothundi - Archive lo untundi</div>
          <div style={{ marginTop: 10, fontSize: 13, fontWeight: 700 }}>Tap to Drop →</div>
        </div>

        <p className="small center" style={{ marginTop: 16 }}>Gallery nunchi upload cheyaleru - Only Live Camera ✅</p>
      </div>
    );
  }

  return (
    <div style={{ padding: 14 }}>
      <div className="row" style={{ marginBottom: 4 }}>
        <button className="iconbtn" onClick={() => { stopCamera(); setMode(null); setCaptured(null); }}>←</button>
        <h2>Capture</h2>
      </div>
      <p className="small" style={{ marginBottom: 12 }}>Real Camera Only - Gallery nunchi upload cheyaleru 📸</p>

      <div className="chiprow" style={{ marginBottom: 12 }}>
        <button className={`chip ${mode === 'photo' ? 'on' : ''}`} onClick={() => { setMode('photo'); setCaptured(null); }}>RAWLY Moment</button>
        <button className={`chip ${mode === 'reel' ? 'on' : ''}`} onClick={() => { setMode('reel'); setCaptured(null); }}>RAWLY Clip</button>
        <button className={`chip ${mode === 'story' ? 'on' : ''}`} onClick={() => { setMode('story'); setCaptured(null); }}>RAWLY Drops</button>
      </div>

      {!captured ? (
        <div style={{ borderRadius: 18, overflow: 'hidden', background: '#000', position: 'relative', aspectRatio: '4/5' }}>
          <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' }} />
          <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', gap: 6 }}>
            <button className="pill" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => setFacingMode(f => f === 'user' ? 'environment' : 'user')}>🔄 Flip</button>
            <button className="pill" style={{ padding: '6px 10px', fontSize: 12, background: flashOn ? '#ffc247' : '#222', color: flashOn ? '#000' : '#fff' }} onClick={() => setFlashOn(f => !f)}>⚡ {flashOn ? 'On' : 'Off'}</button>
          </div>
          {recording && <div style={{ position: 'absolute', top: 12, right: 12, background: '#ff3b30', padding: '4px 10px', borderRadius: 20, fontSize: 12 }}>● REC</div>}
          <div style={{ position: 'absolute', bottom: 16, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 12 }}>
            {mode === 'reel' ? (
              recording ? <button className="pill large" style={{ background: '#ff3b30', color: '#fff', padding: '14px 24px' }} onClick={stopRecording}>Stop Recording</button>
              : <button className="pill large" style={{ background: '#ff3b30', color: '#fff', padding: '14px 24px' }} onClick={startRecording}>● Record Clip (15s)</button>
            ) : (
              <button style={{ width: 68, height: 68, borderRadius: '50%', background: '#fff', border: '4px solid #000', cursor: 'pointer' }} onClick={takePhoto} />
            )}
          </div>
        </div>
      ) : (
        <div style={{ borderRadius: 18, overflow: 'hidden', background: '#000' }}>
          {isVidUrl(captured) ? <video src={captured} controls playsInline style={{ width: '100%' }} /> : <img src={captured} alt="" style={{ width: '100%' }} />}
        </div>
      )}
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {captured && (
        <div style={{ marginTop: 14 }}>
          <input value={caption} onChange={e => setCaption(e.target.value)} placeholder="Write a caption..." style={{ width: '100%' }} />
          {mode === 'reel' && (
            <div style={{ marginTop: 12 }}>
              <b>🎵 Add Music</b>
              <div className="chiprow" style={{ marginTop: 8 }}>{MUSIC_CATEGORIES.map(c => <button key={c} className={`chip ${musicCat === c ? 'on' : ''}`} onClick={() => setMusicCat(c)}>{c}</button>)}</div>
              <div style={{ marginTop: 8, maxHeight: 180, overflowY: 'auto' }}>
                {filteredMusic.map(t => (
                  <div key={t.id} className="card row-between" style={{ marginBottom: 6, border: selectedMusic?.id === t.id ? '2px solid #ffc247' : undefined }} onClick={() => setSelectedMusic(t)}>
                    <div><b>{t.name}</b><div className="small">{t.artist} · {t.cat}</div></div><span>{selectedMusic?.id === t.id ? '✓' : '▶'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div style={{ marginTop: 12, background: '#111', borderRadius: 12, padding: 12 }}>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={isCapsule} onChange={e => setIsCapsule(e.target.checked)} /> <b>🔒 Time Capsule - Future lo Open avvali</b></label>
            {isCapsule && <input type="date" value={capsuleDate} onChange={e => setCapsuleDate(e.target.value)} style={{ marginTop: 8, width: '100%' }} />}
          </div>
          <div className="row" style={{ marginTop: 14 }}>
            <button className="pill" style={{ flex: 1 }} onClick={retake}>Retake</button>
            <button className="pill" style={{ flex: 1, background: '#fff', color: '#000' }} onClick={postNow}>Post {mode === 'reel' ? 'Clip' : mode === 'story' ? 'Drop' : 'Moment'}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function ClipsTab({ user, profile, posts, U, db, showToast, setTab }) {
  const clips = posts.filter(p => p.type === 'REEL' || p.type === 'reel');
  const [i, setI] = useState(0);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [clipCommentsCount, setClipCommentsCount] = useState(0);
  const cur = clips[i];
  const vidRef = useRef(null);

  useEffect(() => {
    if (!cur?.id) return;
    return onValue(ref(db, `posts/${cur.id}/comments`), s => {
      setClipCommentsCount(Object.keys(s.val() || {}).length);
    });
  }, [cur?.id, db]);

  useEffect(() => { setCommentsOpen(false); }, [i]);
  useEffect(() => { if (vidRef.current) vidRef.current.play().catch(() => {}); }, [i, cur?.id]);

  if (clips.length === 0) {
    return (
      <div className="center" style={{ padding: 20 }}>
        <div style={{ background: '#111', borderRadius: 20, padding: 22, textAlign: 'center' }}>
          <div style={{ fontSize: 52 }}>🎬</div>
          <h2 style={{ marginTop: 10 }}>No Clips Yet</h2>
          <p className="small">Nuvve first Clip chey - 15s Real Video</p>
          <button className="pill large" style={{ width: '100%', background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff', padding: 14, marginTop: 14 }} onClick={() => setTab('capture')}>Record First Clip</button>
        </div>
      </div>
    );
  }

  const u = U(cur.userId);
  const likes = cur.likes || {};
  const liked = !!likes[user.uid];
  const toggleLike = async () => {
    const likeRef = ref(db, `posts/${cur.id}/likes/${user.uid}`);
    if (liked) await remove(likeRef); else await set(likeRef, true);
  };

  return (
    <div style={{ padding: 0, position: 'relative', height: '100%' }}>
      <div style={{ position: 'relative', height: 'calc(100vh - 140px)', background: '#000', borderRadius: 18, overflow: 'hidden', margin: 12 }}>
        {isVidUrl(cur.media) ? <video ref={vidRef} src={cur.media} loop playsInline controls style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        : isImgUrl(cur.media) ? <img src={cur.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        : <div style={{ height: '100%', background: hue(cur.hue || 20), display: 'flex', alignItems: 'center', justifyContent: 'center' }}><h2>{cur.caption}</h2></div>}
        <div style={{ position: 'absolute', top: 12, left: 12, background: 'rgba(0,0,0,0.6)', padding: '4px 10px', borderRadius: 20, fontSize: 12 }}>RAWLY Clip · {i + 1}/{clips.length}</div>
        <div style={{ position: 'absolute', right: 12, bottom: 100, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
          <button className="pill" style={{ width: 48, height: 48, borderRadius: '50%', padding: 0, fontSize: 20 }} onClick={toggleLike}>{liked ? '❤️' : '🤍'}</button>
          <span className="small">{Object.keys(likes).length}</span>
          <button className="pill" style={{ width: 48, height: 48, borderRadius: '50%', padding: 0, fontSize: 20 }} onClick={() => setCommentsOpen(!commentsOpen)}>💬</button>
          <span className="small">{clipCommentsCount} Comments</span>
          <button className="pill" style={{ width: 48, height: 48, borderRadius: '50%', padding: 0, fontSize: 18 }} onClick={() => showToast('Link Copied', '')}>↗</button>
        </div>
        <div style={{ position: 'absolute', left: 12, bottom: 12, right: 80 }}>
          <b>@{u.username}</b>
          <div className="small">{cur.caption}</div>
          {cur.music && cur.music !== 'none' && <div className="small">🎵 {cur.music}</div>}
        </div>
      </div>
      <div className="row" style={{ justifyContent: 'center', gap: 12, paddingBottom: 10 }}>
        <button className="pill" disabled={i === 0} onClick={() => setI(i - 1)}>← Prev</button>
        <button className="pill" disabled={i >= clips.length - 1} onClick={() => setI(i + 1)}>Next →</button>
      </div>
      {commentsOpen && <div style={{ padding: '0 14px 14px' }}><NestedComments postId={cur.id} user={user} U={U} db={db} /></div>}
    </div>
  );
}

function ProfileTab({ user, profile, friends, posts, stories, showToast, db, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, exportState, onOpenSettings, getFollowersCount, getFollowingCount, rawScore }) {
  const [activeTab, setActiveTab] = useState('moments');
  const myPosts = posts.filter(p => p.userId === user.uid);
  const myMoments = myPosts.filter(p => p.type !== 'REEL' && p.type !== 'reel' && p.type !== 'story');
  const myClips = myPosts.filter(p => p.type === 'REEL' || p.type === 'reel');
  const myDrops = stories.filter(s => s.userId === user.uid);
  const recapDates = getAllRecapDates(user.uid);

  const deletePost = async (id, label) => {
    if (!window.confirm(`Delete this ${label}?`)) return;
    await remove(ref(db, `posts/${id}`));
    showToast('Deleted', `${label} delete chesam`);
  };
  const deleteStory = async (id) => {
    if (!window.confirm('Delete this Drop?')) return;
    await remove(ref(db, `stories/${id}`));
    showToast('Deleted', 'Drop delete chesam');
  };

  return (
    <div style={{ padding: 14 }}>
      <div className="row-between">
        <b style={{ fontSize: 20 }}>@{profile?.username}</b>
        <button className="iconbtn" onClick={onOpenSettings}>⚙️</button>
      </div>
      <div className="center" style={{ marginTop: 14 }}>
        <div className="av xl" style={{ background: 'hsl(20 55% 42%)' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.username?.[0] || 'A').toUpperCase()}</div>
        <h3 style={{ marginTop: 10 }}>{profile?.name}</h3>
        <p className="small">{profile?.bio}</p>
        <div className="row" style={{ justifyContent: 'center', gap: 22, marginTop: 12 }}>
          <div className="center"><b>{myPosts.length}</b><div className="small">Moments</div></div>
          <div className="center"><b>{fmtNum(getFollowersCount?.(user.uid) || 0)}</b><div className="small">Followers</div></div>
          <div className="center"><b>{fmtNum(getFollowingCount?.(user.uid) || 0)}</b><div className="small">Following</div></div>
          <div className="center"><b>{friends.length}</b><div className="small">Friends</div></div>
        </div>
        <div className="card" style={{ marginTop: 12, borderLeft: '3px solid #ffc247' }}><b>💯 RAW SCORE: {rawScore}</b><div className="small">{rawScoreLabel(rawScore)}</div></div>
      </div>

      <div className="chiprow" style={{ marginTop: 18, justifyContent: 'center' }}>
        <button className={`chip ${activeTab === 'moments' ? 'on' : ''}`} onClick={() => setActiveTab('moments')}>Moments</button>
        <button className={`chip ${activeTab === 'clips' ? 'on' : ''}`} onClick={() => setActiveTab('clips')}>Clips</button>
        <button className={`chip ${activeTab === 'drops' ? 'on' : ''}`} onClick={() => setActiveTab('drops')}>Drops Archive</button>
        <button className={`chip ${activeTab === 'recap' ? 'on' : ''}`} onClick={() => setActiveTab('recap')}>Recap</button>
      </div>

      {activeTab === 'moments' && (
        <div className="grid" style={{ marginTop: 14 }}>
          {myMoments.map(p => (
            <div key={p.id} className="grid-item" style={{ position: 'relative' }}>
              {isImgUrl(p.media) ? <img src={p.media} alt="" /> : <span>📸</span>}
              <button onClick={() => deletePost(p.id, 'Moment')} style={{ position: 'absolute', top: 4, right: 4, background: '#ff3b30', border: 'none', color: '#fff', borderRadius: '50%', width: 24, height: 24, cursor: 'pointer' }}>×</button>
            </div>
          ))}
          {myMoments.length === 0 && <p className="small">No Moments yet - Capture lo Moment chey.</p>}
        </div>
      )}
      {activeTab === 'clips' && (
        <div className="grid" style={{ marginTop: 14 }}>
          {myClips.map(p => (
            <div key={p.id} className="grid-item" style={{ position: 'relative' }}>
              {isVidUrl(p.media) ? <video src={p.media} muted playsInline /> : <span>🎬</span>}
              <button onClick={() => deletePost(p.id, 'Clip')} style={{ position: 'absolute', top: 4, right: 4, background: '#ff3b30', border: 'none', color: '#fff', borderRadius: '50%', width: 24, height: 24, cursor: 'pointer' }}>×</button>
            </div>
          ))}
          {myClips.length === 0 && <p className="small">No Clips yet.</p>}
        </div>
      )}
      {activeTab === 'drops' && (
        <div style={{ marginTop: 14 }}>
          {myDrops.map(s => (
            <div key={s.id} className="card row-between" style={{ marginBottom: 8 }}>
              <div className="row"><div className="av" style={{ background: '#222' }}>{isImgUrl(s.media) ? <img src={s.media} alt="" /> : '📸'}</div><div><b>Drop</b><div className="small">{timeAgo(s.createdAt)} · {s.caption || ''}</div></div></div>
              <button className="pill" style={{ background: '#ff3b30' }} onClick={() => deleteStory(s.id)}>Del</button>
            </div>
          ))}
          {myDrops.length === 0 && <p className="small">No Drops - Drops 24h lo pothai, kani ikkada Archive lo untai.</p>}
        </div>
      )}
      {activeTab === 'recap' && (
        <div style={{ marginTop: 14 }}>
          {recapDates.map(k => {
            const f = formatRecapDate(k);
            const r = getRecapFor(user.uid, k);
            return (
              <div key={k} className="card row-between" style={{ marginBottom: 8, cursor: 'pointer' }} onClick={() => setRecapView({ uid: user.uid, dateKey: k })}>
                <div><b>{f.label}</b><div className="small">{r.moments.length} moments {f.tag ? '· ' + f.tag : ''}</div></div><span>›</span>
              </div>
            );
          })}
          {recapDates.length === 0 && <p className="small">Recap ledu - Oka Moment post chey.</p>}
        </div>
      )}
    </div>
  );
}

function StoryViewer({ stories, idx, setIdx, onClose, U, hue, timeAgo, user, profile, db }) {
  const s = stories[idx];
  useEffect(() => {
    const t = setTimeout(() => { if (idx < stories.length - 1) setIdx(idx + 1); else onClose(); }, 5000);
    return () => clearTimeout(t);
  }, [idx, stories.length, setIdx, onClose]);
  if (!s) return null;
  const u = U(s.userId);
  return (
    <div className="backdrop" onClick={onClose} style={{ background: '#000' }}>
      <div style={{ position: 'relative', width: '100%', maxWidth: 420, height: '85vh', borderRadius: 18, overflow: 'hidden', background: hue(s.hue || 20) }} onClick={e => e.stopPropagation()}>
        {isImgUrl(s.media) ? <img src={s.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : isVidUrl(s.media) ? <video src={s.media} autoPlay loop playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div className="center" style={{ height: '100%' }}><h2>{s.caption}</h2></div>}
        <div className="row" style={{ position: 'absolute', top: 12, left: 12, right: 12 }}>
          <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><b>@{u.username}</b><span className="small">{timeAgo(s.createdAt)}</span>
          <button className="iconbtn" style={{ marginLeft: 'auto' }} onClick={onClose}>X</button>
        </div>
        {s.caption && <div style={{ position: 'absolute', bottom: 16, left: 12, right: 12 }}><b>{s.caption}</b></div>}
      </div>
    </div>
  );
}

function RecapViewer({ recapView, onClose, getRecapFor, posts, stories, user, profile, db, onExport, exportState }) {
  const recap = getRecapFor(recapView.uid, recapView.dateKey);
  const [idx, setIdx] = useState(0);
  const cur = recap.moments[idx];
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><b>Recap - {recapView.dateKey}</b><button className="iconbtn" onClick={onClose}>X</button></div>
        {cur ? (
          <div style={{ marginTop: 12, borderRadius: 16, overflow: 'hidden', background: '#000', minHeight: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {isImgUrl(cur.media) ? <img src={cur.media} alt="" style={{ width: '100%' }} /> : isVidUrl(cur.media) ? <video src={cur.media} controls playsInline style={{ width: '100%' }} /> : <h2>{cur.caption}</h2>}
          </div>
        ) : <p className="small" style={{ marginTop: 12 }}>No moments this day.</p>}
        <div className="row" style={{ marginTop: 12, justifyContent: 'center' }}>
          <button className="pill" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>← Prev</button>
          <span className="small">{recap.moments.length ? `${idx + 1}/${recap.moments.length}` : '0/0'}</span>
          <button className="pill" disabled={idx >= recap.moments.length - 1} onClick={() => setIdx(idx + 1)}>Next →</button>
        </div>
        <button className="pill large" style={{ width: '100%', background: '#fff', color: '#000', marginTop: 12 }} onClick={() => onExport(recap.moments)} disabled={exportState.exporting}>{exportState.exporting ? `Exporting... ${exportState.progress}%` : 'Export as Video'}</button>
        {exportState.url && <a href={exportState.url} download="rawly-recap.webm" style={{ display: 'block', textAlign: 'center', marginTop: 10, color: '#ffc247' }}>Download Video</a>}
      </div>
    </div>
  );
}

function SettingsSheet({ settings, setSettings, onClose, onLogout, user, db, profile, initial }) {
  const [section, setSection] = useState(initial || 'settings');
  const [name, setName] = useState(profile?.name || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const saveProfile = async () => {
    await update(ref(db, `users/${user.uid}`), { name, username, bio });
    onClose();
  };
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><b style={{ fontSize: 20 }}>Settings</b><button className="iconbtn" onClick={onClose}>X</button></div>
        <div className="chiprow" style={{ marginTop: 12 }}>
          <button className={`chip ${section === 'settings' ? 'on' : ''}`} onClick={() => setSection('settings')}>Settings</button>
          <button className={`chip ${section === 'profile' ? 'on' : ''}`} onClick={() => setSection('profile')}>Edit Profile</button>
        </div>
        {section === 'profile' ? (
          <div style={{ marginTop: 14 }}>
            <label className="small">Name</label><input value={name} onChange={e => setName(e.target.value)} style={{ width: '100%', marginBottom: 10 }} />
            <label className="small">Username</label><input value={username} onChange={e => setUsername(e.target.value)} style={{ width: '100%', marginBottom: 10 }} />
            <label className="small">Bio</label><input value={bio} onChange={e => setBio(e.target.value)} style={{ width: '100%', marginBottom: 10 }} />
            <button className="pill large" style={{ width: '100%', background: '#fff', color: '#000' }} onClick={saveProfile}>Save Profile</button>
          </div>
        ) : (
          <div style={{ marginTop: 14 }}>
            <div className="set-list">
              <div className="set-row"><span>🔒</span><div style={{ flex: 1 }}><b>Private Account</b><div className="small">Only friends chustharu</div></div><input type="checkbox" checked={settings.privateAccount} onChange={e => setSettings(s => ({ ...s, privateAccount: e.target.checked }))} /></div>
              <div className="set-row"><span>📸</span><div style={{ flex: 1 }}><b>RAWLY Moment Time</b><div className="small">{settings.photo.from} - {settings.photo.to}</div></div></div>
              <div className="set-row"><span>🎬</span><div style={{ flex: 1 }}><b>RAWLY Clip Time</b><div className="small">{settings.reel.from} - {settings.reel.to}</div></div></div>
              <div className="set-row"><span>💧</span><div style={{ flex: 1 }}><b>RAWLY Drops Time</b><div className="small">{settings.story.from} - {settings.story.to}</div></div></div>
            </div>
            <button className="pill" style={{ width: '100%', marginTop: 14, background: '#ff3b30' }} onClick={onLogout}>Log Out</button>
          </div>
        )}
      </div>
    </div>
  );
}

async function exportRecapVideo(moments, opts, onProgress) {
  const canvas = document.createElement('canvas');
  canvas.width = 720; canvas.height = 1280;
  const ctx = canvas.getContext('2d');
  const stream = canvas.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: 'video/webm' });
  const chunks = [];
  rec.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
  const done = new Promise(res => { rec.onstop = () => res(new Blob(chunks, { type: 'video/webm' })); });
  rec.start();
  const dur = (opts.durationPer || 3) * 1000;
  for (let i = 0; i < moments.length; i++) {
    const m = moments[i];
    onProgress && onProgress(Math.floor((i / moments.length) * 100));
    const t0 = performance.now();
    while (performance.now() - t0 < dur) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 720, 1280);
      if (isImgUrl(m.media)) {
        const img = new Image(); img.src = m.media;
        await new Promise(r => { img.onload = r; img.onerror = r; });
        ctx.drawImage(img, 0, 0, 720, 1280);
      } else {
        ctx.fillStyle = '#111'; ctx.fillRect(0, 0, 720, 1280);
      }
      ctx.fillStyle = '#fff'; ctx.font = 'bold 32px sans-serif'; ctx.fillText(m.caption || 'RAWLY', 30, 1220);
      await new Promise(r => setTimeout(r, 33));
    }
  }
  rec.stop();
  return done;
}
