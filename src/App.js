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
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return () => {
    h = (h * 1664525 + 1013904223) >>> 0;
    return h / 4294967296;
  };
}

function randomTimeInWindow(uid, dateKey, type, from, to) {
  const rand = seededRandom(`${uid}|${dateKey}|${type}`);
  const [fh, fm] = from.split(':').map(Number);
  const [th, tm] = to.split(':').map(Number);
  const a = fh * 60 + fm;
  const b = th * 60 + tm;
  const mins = Math.floor(a + rand() * (b - a));
  return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
}

const MUSIC_CATEGORIES = [
  'All',
  'Mass',
  'Love',
  'Chill',
  'Sad',
  'Party',
  'Devotional',
  'LoFi',
  'Trending'
];

const MUSIC_TRACKS = [
  {
    id: 'mass1',
    name: 'Mass Beat - Entry',
    artist: 'REAL Beats',
    cat: 'Mass',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
  },
  {
    id: 'mass2',
    name: 'Power Intro',
    artist: 'REAL Beats',
    cat: 'Mass',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
  },
  {
    id: 'mass3',
    name: 'Hero Entry BGM',
    artist: 'REAL Beats',
    cat: 'Mass',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
  },
  {
    id: 'love1',
    name: 'Love Feel - Soft',
    artist: 'REAL Beats',
    cat: 'Love',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
  },
  {
    id: 'love2',
    name: 'Nee Kosam',
    artist: 'REAL Beats',
    cat: 'Love',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3'
  },
  {
    id: 'love3',
    name: 'Heart Beat',
    artist: 'REAL Beats',
    cat: 'Love',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3'
  },
  {
    id: 'chill1',
    name: 'Chill Evening',
    artist: 'REAL Beats',
    cat: 'Chill',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3'
  },
  {
    id: 'chill2',
    name: 'Good Vibes',
    artist: 'REAL Beats',
    cat: 'Chill',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
  },
  {
    id: 'sad1',
    name: 'Emotional Piano',
    artist: 'REAL Beats',
    cat: 'Sad',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3'
  },
  {
    id: 'party1',
    name: 'Party Night',
    artist: 'REAL Beats',
    cat: 'Party',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3'
  },
  {
    id: 'dev1',
    name: 'Devotional Calm',
    artist: 'REAL Beats',
    cat: 'Devotional',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3'
  },
  {
    id: 'lofi1',
    name: 'LoFi Study',
    artist: 'REAL Beats',
    cat: 'LoFi',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3'
  },
  {
    id: 'trend1',
    name: 'Trending Reel Beat',
    artist: 'REAL Beats',
    cat: 'Trending',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3'
  },
  {
    id: 'none',
    name: 'No Music',
    artist: 'Original Sound',
    cat: 'All',
    url: ''
  },
];

function RealLogo({ size }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <svg
        viewBox="0 0 100 80"
        width={size || 90}
        height={size ? size * 0.8 : 72}
        fill="#fff"
      >
        <path d="M20 10 C30 10 45 15 50 25 C55 35 45 40 35 42 L60 70 L45 70 L22 44 C18 50 20 60 30 62 L22 70 C10 62 5 45 12 30 C18 18 25 10 20 10 Z" />
        <circle cx="68" cy="22" r="10" />
      </svg>
      <div className="logo-letters">
        R E A L
      </div>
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
    setLoading(true);
    setError('');
    try {
      const r = await signInWithPopup(auth, googleProvider);
      const g = r.user;
      const au = (g.displayName || g.email?.split('@')[0] || 'user')
        .toLowerCase()
        .replace(/[^a-z0-9._]/g, '')
        .slice(0, 20) || 'user';
      localStorage.setItem('real_user', JSON.stringify({ uid: g.uid, email: g.email }));
      localStorage.setItem('real_onboard', 'done');
      onLogin({
        uid: g.uid,
        email: g.email,
        name: g.displayName || 'User',
        username: au,
        photo: g.photoURL || ''
      });
    } catch (e) {
      if (e.code === 'auth/popup-closed-by-user') {
        setError('Popup close chesav - Malli try chey');
      } else if (e.code === 'auth/unauthorized-domain') {
        setError('Vercel Domain - Firebase Authorized domains lo Add chey');
      } else if (e.code === 'auth/operation-not-allowed') {
        setError('Firebase Console lo - Google Enable chey');
      } else {
        setError(e.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const loginDemo = () => {
    const uid = 'demo_' + Date.now();
    localStorage.setItem('real_user', JSON.stringify({ uid, email: email || phone + '@real.app' }));
    localStorage.setItem('real_onboard', 'done');
    onLogin({
      uid,
      email: email || phone,
      name: 'Anesh',
      username: 'anesh',
      photo: ''
    });
  };

  if (mode !== 'main') {
    return (
      <div className="login">
        <RealLogo size={80} />
        <p className="tagline" style={{ marginTop: 18 }}>
          Welcome back
        </p>
        <p className="small">
          Log in to continue
        </p>
        {mode === 'phone' ? (
          <input
            placeholder="+91 Phone number"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            style={{ marginTop: 20 }}
          />
        ) : (
          <input
            placeholder="Email address"
            value={email}
            onChange={e => setEmail(e.target.value)}
            style={{ marginTop: 20 }}
          />
        )}
        <button
          className="pill large"
          style={{ width: '100%', background: '#fff', color: '#111', padding: 15, marginTop: 14 }}
          onClick={loginDemo}
        >
          Continue
        </button>
        <button
          className="pill"
          style={{ width: '100%', marginTop: 8 }}
          onClick={() => setMode('main')}
        >
          Back
        </button>
      </div>
    );
  }

  return (
    <div className="login">
      <RealLogo size={90} />
      <p className="tagline" style={{ marginTop: 20 }}>
        Welcome back
      </p>
      <p className="small">
        Log in to continue
      </p>
      {error && (
        <div
          className="card"
          style={{ background: 'rgba(255,90,90,0.12)', color: '#ff5a5a', marginTop: 12 }}
        >
          {error}
        </div>
      )}
      <button
        className="pill large"
        style={{
          width: '100%',
          background: '#fff',
          color: '#111',
          padding: 15,
          marginTop: 22,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8
        }}
        onClick={loginWithGoogle}
        disabled={loading}
      >
        <span style={{ color: '#4285F4', fontWeight: 800, fontSize: 18 }}>
          G
        </span>
        {loading ? 'Opening Google...' : 'Continue with Google'}
      </button>
      <button
        className="login-outline"
        onClick={() => setMode('phone')}
      >
        Continue with Phone
      </button>
      <button
        className="login-outline"
        onClick={() => setMode('email')}
      >
        Continue with Email
      </button>
      <p className="small" style={{ marginTop: 16 }}>
        Don&apos;t have an account?{' '}
        <b style={{ color: '#fff' }}>
          Sign Up
        </b>
      </p>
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
    photo: {
      on: true,
      from: '09:00',
      to: '12:00',
      alert: ''
    },
    reel: {
      on: true,
      from: '13:00',
      to: '17:00',
      alert: ''
    },
    story: {
      on: true,
      from: '18:00',
      to: '22:00',
      alert: ''
    },
    privateAccount: false,
    notif: {
      likes: true,
      comments: true,
      follows: true,
      mentions: true,
      real: true,
      photo: true,
      clip: true,
      story: true
    }
  });

  const [pendingCaptureMode, setPendingCaptureMode] = useState(null);
  const [stories, setStories] = useState([]);
  const [storyView, setStoryView] = useState(null);
  const [storyIdx, setStoryIdx] = useState(0);
  const [toast, setToast] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [recapView, setRecapView] = useState(null);

  const [exportState, setExportState] = useState({
    exporting: false,
    progress: 0,
    url: null,
    blob: null
  });

  const [splash, setSplash] = useState(true);
  const [onboard, setOnboard] = useState(false);
  const [postMenu, setPostMenu] = useState(null);
  const [showNotif, setShowNotif] = useState(false);
  const [hiddenPosts, setHiddenPosts] = useState([]);

  useEffect(() => {
    setTimeout(() => {
      setSplash(false);
      if (!localStorage.getItem('real_onboard')) {
        setOnboard(true);
      }
    }, 1800);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (gUser) => {
      if (gUser) {
        const snap = await new Promise(res =>
          onValue(
            ref(db, `users/${gUser.uid}`),
            s => res(s.val()),
            { onlyOnce: true }
          )
        );

        const uname =
          snap?.username ||
          gUser.displayName ||
          (gUser.email ? gUser.email.split('@')[0] : 'user');

        setUser({
          uid: gUser.uid,
          email: gUser.email
        });

        const p = {
          username: uname,
          name: snap?.name || gUser.displayName || 'Anesh',
          bio: snap?.bio || 'Catching the unfiltered bits.',
          hue: 20,
          photo: snap?.photo || gUser.photoURL || '',
          email: gUser.email
        };

        setProfile(p);

        localStorage.setItem(
          'real_user',
          JSON.stringify({ uid: gUser.uid, email: gUser.email })
        );

        try {
          await set(ref(db, `users/${gUser.uid}`), p);
        } catch (e) {}
      } else {
        const saved = localStorage.getItem('real_user');
        if (!saved) {
          setUser(null);
          setProfile(null);
        }
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    onValue(ref(db, 'posts'), s => {
      const v = s.val() || {};
      setPosts(
        Object.entries(v)
          .map(([id, p]) => ({ id, ...p }))
          .reverse()
      );
    });
  }, []);

  useEffect(() => {
    onValue(ref(db, 'users'), s => {
      const v = s.val() || {};
      const list = Object.entries(v).map(([id, u]) => ({
        id,
        ...u,
        hue: 100,
        online: true,
        isPublic: true
      }));

      if (user && !list.find(u => u.id === user.uid)) {
        list.unshift({
          id: user.uid,
          username: profile?.username || 'you',
          name: profile?.name || 'You',
          bio: profile?.bio || '',
          hue: 20,
          online: true,
          isPublic: true
        });
      }

      setAllUsers(list);
    });
  }, [user, profile]);

  useEffect(() => {
    if (!user) return;

    onValue(ref(db, `users/${user.uid}`), s => {
      if (s.val()) {
        setProfile(prev => ({ ...prev, ...s.val() }));
      }
    });

    onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      const all = Object.entries(v).map(([id, r]) => ({ id, ...r }));
      const acc = all.filter(
        r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid)
      );
      setFriends(
        acc.map(r => (r.fromId === user.uid ? r.toId : r.fromId))
      );
    });
  }, [user]);

  useEffect(() => {
    onValue(ref(db, 'stories'), s => {
      const v = s.val() || {};
      setStories(
        Object.entries(v)
          .map(([id, st]) => ({ id, ...st }))
          .filter(st => Date.now() - new Date(st.createdAt) < 24 * 60 * 60 * 1000)
      );
    });
  }, []);

  const showToast = (title, sub, mode) => {
    setToast({ title, sub, mode });
    setTimeout(() => setToast(null), 8000);
  };

  const U = (id) => {
    if (id === 'me' || id === user?.uid) {
      return {
        name: profile?.name || profile?.username || 'You',
        username: profile?.username || 'you',
        hue: 20,
        online: true,
        photo: profile?.photo || ''
      };
    }
    const f = allUsers.find(u => u.id === id);
    return f || { name: 'User', username: 'user', hue: 100, online: false };
  };

  const onLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {}
    localStorage.removeItem('real_user');
    localStorage.removeItem('real_onboard');
    setUser(null);
    setProfile(null);
    setTab('home');
    showToast('Logged out', 'Malli Login chey');
  };

  const dateKeyOf = (iso) => {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const getRecapFor = (uid, dateKey) => {
    const dayPosts = posts.filter(
      p => p.userId === uid && dateKeyOf(p.createdAt) === dateKey
    );
    const dayStories = stories.filter(
      s => s.userId === uid && dateKeyOf(s.createdAt) === dateKey
    );

    const moments = [
      ...dayPosts.map(p => ({
        id: p.id,
        type: p.type === 'REEL' || p.type === 'reel' ? 'reel' : 'photo',
        media: p.media,
        caption: p.caption,
        createdAt: p.createdAt,
        hue: p.hue || 20
      })),
      ...dayStories.map(s => ({
        id: s.id,
        type: 'story',
        media: s.media,
        caption: s.caption,
        createdAt: s.createdAt,
        hue: s.hue || 20
      }))
    ].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    return { dateKey, moments };
  };

  const getAllRecapDates = (uid) => {
    const keys = new Set([
      ...posts.filter(p => p.userId === uid).map(p => dateKeyOf(p.createdAt)),
      ...stories.filter(s => s.userId === uid).map(s => dateKeyOf(s.createdAt))
    ]);
    return [...keys].sort().reverse();
  };

  const formatRecapDate = (key) => {
    const d = new Date(key + 'T12:00:00');
    const today = new Date();
    const y = new Date();
    y.setDate(today.getDate() - 1);
    return {
      label: d.toLocaleDateString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }),
      tag:
        key === dateKeyOf(today.toISOString())
          ? 'Today'
          : key === dateKeyOf(y.toISOString())
          ? 'Yesterday'
          : ''
    };
  };

  const handleExport = async (moments) => {
    if (!moments.length) {
      showToast('No moments', 'Moments levu');
      return;
    }

    setExportState({
      exporting: true,
      progress: 0,
      url: null,
      blob: null
    });

    try {
      const blob = await exportRecapVideo(
        moments,
        { durationPer: 3, title: 'My REAL Day' },
        (p) => setExportState(s => ({ ...s, progress: p }))
      );
      const url = URL.createObjectURL(blob);
      setExportState({
        exporting: false,
        progress: 100,
        url,
        blob
      });
      showToast('Video Ready!', 'Download / Share');
    } catch (e) {
      setExportState({
        exporting: false,
        progress: 0,
        url: null,
        blob: null
      });
      window.alert('Export failed: ' + e.message);
    }
  };

  const allPosts = posts.filter(p => {
    if (hiddenPosts.includes(p.id)) return false;
    if (homeFilter === 'Friends' && !friends.includes(p.userId) && p.userId !== user.uid) {
      return false;
    }
    return true;
  });

  if (authLoading) {
    return (
      <div className="app splash">
        <RealLogo size={100} />
        <p className="small" style={{ marginTop: 14 }}>
          Loading...
        </p>
      </div>
    );
  }

  if (splash) {
    return (
      <div className="app splash">
        <RealLogo size={110} />
        <p className="splash-sub">
          Capture. Share. Be Real.
        </p>
      </div>
    );
  }

  if (onboard && !user) {
    return (
      <div className="app" style={{ padding: 20, textAlign: 'center' }}>
        <RealLogo size={90} />
        <div style={{ marginTop: 30, background: '#111', borderRadius: 20, padding: 20 }}>
          <h2 style={{ fontSize: 28 }}>
            No Filters.
            <br />
            No Fake.
            <br />
            Only Real.
          </h2>
        </div>
        <button
          className="pill large"
          style={{
            width: '100%',
            background: 'linear-gradient(90deg,#ffc247,#ff5a8a)',
            color: '#fff',
            padding: 16,
            fontSize: 15,
            marginTop: 20
          }}
          onClick={() => {
            localStorage.setItem('real_onboard', 'done');
            setOnboard(false);
          }}
        >
          Get Started - It&apos;s Free
        </button>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="app">
        <LoginScreen
          onLogin={async (u) => {
            setUser({ uid: u.uid, email: u.email });
            const p = {
              username: u.username || 'user',
              name: u.name || 'User',
              bio: 'Catching the unfiltered bits.',
              hue: 20,
              photo: u.photo || '',
              email: u.email || ''
            };
            setProfile(p);
            try {
              await set(ref(db, `users/${u.uid}`), p);
            } catch (e) {}
          }}
        />
      </div>
    );
    }

  const onToastClick = () => {
    if (toast?.mode) {
      setTab('capture');
      setPendingCaptureMode(toast.mode);
    }
    setToast(null);
  };

  return (
    <div className="app">
      {toast && (
        <div className="toast" onClick={onToastClick}>
          <div
            className="av sm"
            style={{ background: 'hsl(40 55% 42%)' }}
          >
            R
          </div>
          <div style={{ flex: 1 }}>
            <b>
              {toast.title}
            </b>
            <div className="small">
              {toast.sub}
            </div>
          </div>
          <span>
            ›
          </span>
        </div>
      )}

      <main>
        {tab === 'home' && (
          <>
            <div className="topbar">
              <div className="logo-premium">
                REAL
                <span>
                  .
                </span>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="iconbtn"
                  onClick={() => setTab('discover')}
                  aria-label="Search"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle
                      cx="11"
                      cy="11"
                      r="7"
                    />
                    <path d="M21 21 L16.5 16.5" />
                  </svg>
                </button>

                <button
                  className="iconbtn"
                  onClick={() => setShowNotif(true)}
                  aria-label="Notifications"
                  style={{ position: 'relative' }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 9 C18 5.5 15.3 3 12 3 C8.7 3 6 5.5 6 9 C6 13 4.5 14.5 4 16 C4 17 5 18 6 18 L18 18 C19 18 20 17 20 16 C19.5 14.5 18 13 18 9 Z" />
                    <path d="M10 18 C10 19.5 11 21 12 21 C13 21 14 19.5 14 18" />
                  </svg>
                  <span
                    style={{
                      position: 'absolute',
                      top: 8,
                      right: 9,
                      width: 8,
                      height: 8,
                      background: '#ff3b30',
                      borderRadius: '50%',
                      border: '2px solid #000'
                    }}
                  />
                </button>
              </div>
            </div>

            <div className="stories">
              <div
                className="story-item"
                onClick={() => {
                  if (stories.some(s => s.userId === user.uid)) {
                    setStoryView(user.uid);
                    setStoryIdx(0);
                  } else {
                    setPendingCaptureMode('story');
                    setTab('capture');
                  }
                }}
              >
                <div
                  className="ring"
                  style={{
                    background: stories.some(s => s.userId === user.uid)
                      ? undefined
                      : '#222'
                  }}
                >
                  <div
                    className="av"
                    style={{ background: 'hsl(20 55% 42%)' }}
                  >
                    {profile?.photo ? (
                      <img src={profile.photo} alt="" />
                    ) : (
                      (profile?.username?.[0] || 'A').toUpperCase()
                    )}
                    <span className="story-plus">
                      +
                    </span>
                  </div>
                </div>
                <span>
                  Your Story
                </span>
              </div>

              {stories
                .filter(s => s.userId !== user.uid)
                .map(s => {
                  const u = U(s.userId);
                  return (
                    <div
                      key={s.id}
                      className="story-item"
                      onClick={() => {
                        setStoryView(s.userId);
                        setStoryIdx(0);
                      }}
                    >
                      <div className="ring">
                        <div
                          className="av"
                          style={{ background: `hsl(${u.hue} 55% 42%)` }}
                        >
                          {u.photo ? (
                            <img src={u.photo} alt="" />
                          ) : (
                            (u.name || 'U')[0]
                          )}
                        </div>
                      </div>
                      <span>
                        {(u.name || 'User').split(' ')[0]}
                      </span>
                    </div>
                  );
                })}
            </div>

            <div className="chiprow">
              <button
                className={`chip ${homeFilter === 'Friends' ? 'on' : ''}`}
                onClick={() => setHomeFilter('Friends')}
              >
                Friends
              </button>
              <button
                className={`chip ${homeFilter === 'Explore' ? 'on' : ''}`}
                onClick={() => setHomeFilter('Explore')}
              >
                All
              </button>
            </div>

            {allPosts.length === 0 ? (
              <div className="center">
                <div
                  style={{
                    background: '#111',
                    borderRadius: 20,
                    padding: 22
                  }}
                >
                  <div style={{ fontSize: 52 }}>
                    📸
                  </div>
                  <h2 style={{ marginTop: 10 }}>
                    Be The First Real!
                  </h2>
                  <p className="small">
                    Nee real moment tho start chey - Fake post chupincham.
                  </p>
                  <button
                    className="pill large"
                    style={{
                      width: '100%',
                      background: 'linear-gradient(90deg,#ffc247,#ff5a8a)',
                      color: '#fff',
                      padding: 14,
                      marginTop: 14
                    }}
                    onClick={() => {
                      setPendingCaptureMode('photo');
                      setTab('capture');
                    }}
                  >
                    Post Your First REAL
                  </button>
                </div>
              </div>
            ) : (
              allPosts.map(p => (
                <PostCard
                  key={p.id}
                  p={p}
                  user={user}
                  profile={profile}
                  U={U}
                  db={db}
                  showToast={showToast}
                  posts={posts}
                  onOpenMenu={() => setPostMenu(p)}
                />
              ))
            )}
          </>
        )}

        {tab === 'discover' && (
          <DiscoverTab
            posts={posts}
            U={U}
            user={user}
            profile={profile}
            db={db}
            showToast={showToast}
            setTab={setTab}
          />
        )}

        {tab === 'clips' && (
          <ClipsTab
            user={user}
            profile={profile}
            posts={posts}
            U={U}
            db={db}
            showToast={showToast}
            setTab={setTab}
          />
        )}

        {tab === 'chat' && (
          <ChatTab
            user={user}
            profile={profile}
            allUsers={allUsers}
            friends={friends}
            db={db}
          />
        )}

        {tab === 'capture' && (
          <CaptureTab
            setTab={setTab}
            showToast={showToast}
            db={db}
            user={user}
            profile={profile}
            startMode={pendingCaptureMode}
            onModeUsed={() => setPendingCaptureMode(null)}
          />
        )}

        {tab === 'friends' && (
          <FriendsTab
            user={user}
            profile={profile}
            allUsers={allUsers}
            showToast={showToast}
            db={db}
            setTab={setTab}
          />
        )}

        {tab === 'profile' && (
          <ProfileTab
            user={user}
            profile={profile}
            friends={friends}
            posts={posts}
            stories={stories}
            showToast={showToast}
            db={db}
            getRecapFor={getRecapFor}
            getAllRecapDates={getAllRecapDates}
            formatRecapDate={formatRecapDate}
            setRecapView={setRecapView}
            onExport={handleExport}
            exportState={exportState}
            onOpenSettings={() => setSheet('settings')}
          />
        )}
      </main>

      <nav className="bnav">
        <button
          className={tab === 'home' ? 'on' : ''}
          onClick={() => setTab('home')}
        >
          <svg
            viewBox="0 0 24 24"
            width="27"
            height="27"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 11.5 L12 3 L21 11.5" />
            <path d="M5.5 10.5 V20 H18.5 V10.5" />
            <path d="M9.5 20 V14.5 H14.5 V20" />
          </svg>
          <span>
            Home
          </span>
        </button>

        <button
          className={tab === 'clips' ? 'on' : ''}
          onClick={() => setTab('clips')}
        >
          <svg
            viewBox="0 0 24 24"
            width="27"
            height="27"
            fill="currentColor"
          >
            <path d="M7 4.5 L20 12 L7 19.5 Z" />
          </svg>
          <span>
            Clips
          </span>
        </button>

        <button
          className={tab === 'capture' ? 'on' : ''}
          onClick={() => setTab('capture')}
        >
          <svg
            viewBox="0 0 24 24"
            width="29"
            height="29"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="4" />
          </svg>
          <span>
            Capture
          </span>
        </button>

        <button
          className={tab === 'chat' ? 'on' : ''}
          onClick={() => setTab('chat')}
        >
          <svg
            viewBox="0 0 24 24"
            width="27"
            height="27"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 3.5 C6.5 3.5 2.5 7 2.5 11.3 C2.5 14 4 16.3 6.3 17.6 L5.2 20.5 L8.8 19.2 C9.9 19.6 10.9 19.8 12 19.8 C17.5 19.8 21.5 16.2 21.5 11.3 C21.5 7 17.5 3.5 12 3.5 Z" />
          </svg>
          <span>
            Chat
          </span>
        </button>

        <button
          className={tab === 'profile' ? 'on' : ''}
          onClick={() => setTab('profile')}
        >
          <svg
            viewBox="0 0 24 24"
            width="27"
            height="27"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="7.5" r="3.8" />
            <path d="M4.5 20.5 C5.5 15.8 8.5 14.2 12 14.2 C15.5 14.2 18.5 15.8 19.5 20.5" />
          </svg>
          <span>
            Profile
          </span>
        </button>
      </nav>

      {storyView && (
        <StoryViewer
          stories={stories.filter(s => s.userId === storyView)}
          idx={storyIdx}
          setIdx={setStoryIdx}
          onClose={() => setStoryView(null)}
          U={U}
          hue={hue}
          timeAgo={timeAgo}
          user={user}
          profile={profile}
          db={db}
        />
      )}

      {sheet && (
        <SettingsSheet
          settings={settings}
          setSettings={setSettings}
          onClose={() => setSheet(null)}
          onLogout={onLogout}
          user={user}
          db={db}
          profile={profile}
          initial={sheet}
        />
      )}

      {recapView && (
        <RecapViewer
          recapView={recapView}
          onClose={() => setRecapView(null)}
          getRecapFor={getRecapFor}
          posts={posts}
          stories={stories}
          user={user}
          profile={profile}
          db={db}
          onExport={handleExport}
          exportState={exportState}
        />
      )}

      {showNotif && (
        <NotificationsSheet
          onClose={() => setShowNotif(false)}
          user={user}
          db={db}
          U={U}
          setTab={setTab}
        />
      )}

      {postMenu && (
        <PostMenuSheet
          post={postMenu}
          onClose={() => setPostMenu(null)}
          showToast={showToast}
          onHide={(id) => {
            setHiddenPosts(prev => [...prev, id]);
            setPostMenu(null);
          }}
          onDelete={async (id) => {
            await remove(ref(db, `posts/${id}`));
            setPostMenu(null);
          }}
        />
      )}
    </div>
  );
}

function PostMenuSheet({ post, onClose, showToast, onHide, onDelete }) {
  const [saved, setSaved] = useState(false);

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />

        <div className="set-list">
          <div
            className="set-row"
            onClick={() => {
              setSaved(!saved);
              showToast(saved ? 'Removed from Saved' : 'Saved!', '');
            }}
          >
            <span>
              🔖
            </span>
            <b style={{ flex: 1 }}>
              {saved ? 'Unsave' : 'Save'}
            </b>
          </div>

          <div
            className="set-row"
            onClick={() => {
              showToast('Link Copied', '');
              onClose();
            }}
          >
            <span>
              ↗
            </span>
            <b style={{ flex: 1 }}>
              Share
            </b>
          </div>

          <div
            className="set-row"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  window.location.origin + '/post/' + post.id
                );
                showToast('Link Copied', '');
              } catch (e) {}
              onClose();
            }}
          >
            <span>
              🔗
            </span>
            <b style={{ flex: 1 }}>
              Copy Link
            </b>
          </div>

          <div
            className="set-row"
            onClick={() => onHide(post.id)}
          >
            <span>
              👁️
            </span>
            <b style={{ flex: 1 }}>
              Hide Post
            </b>
          </div>

          <div
            className="set-row"
            onClick={() => {
              showToast('Reported', 'Team review chesthundi');
              onClose();
            }}
          >
            <span>
              🚩
            </span>
            <b style={{ flex: 1 }}>
              Report
            </b>
          </div>

          <div
            className="set-row"
            onClick={() => {
              if (window.confirm('Delete this post?')) {
                onDelete(post.id);
              }
            }}
          >
            <span style={{ color: '#ff3b30' }}>
              🗑️
            </span>
            <b style={{ flex: 1, color: '#ff3b30' }}>
              Delete
            </b>
          </div>
        </div>

        <button
          className="pill"
          style={{ width: '100%', marginTop: 12 }}
          onClick={onClose}
        >
          Cancel
        </button>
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

        if (p.userId === user.uid && (likes > 0 || comments > 0)) {
          list.push({
            id,
            text: `Nee post ki ${likes} likes, ${comments} comments vachayi`,
            time: p.createdAt
          });
        }
      });

      list.sort((a, b) => new Date(b.time) - new Date(a.time));
      setItems(list);
    });
  }, [db, user.uid]);

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />

        <div className="row-between">
          <b style={{ fontSize: 20 }}>
            Notifications
          </b>
          <button className="iconbtn" onClick={onClose}>
            X
          </button>
        </div>

        {items.length === 0 ? (
          <div className="center" style={{ padding: 30 }}>
            <div style={{ fontSize: 48 }}>
              🔔
            </div>
            <h3 style={{ marginTop: 10 }}>
              No Notifications Yet
            </h3>
            <p className="small">
              Nee post ki like / comment vasthe - Ikkada vasthundi. Fake notification chupincham.
            </p>
          </div>
        ) : (
          items.map(n => (
            <div
              key={n.id}
              className="card row-between"
              style={{ marginTop: 10 }}
              onClick={() => {
                onClose();
                setTab('home');
              }}
            >
              <div className="row">
                <div
                  className="av sm"
                  style={{ background: 'hsl(40 55% 42%)' }}
                >
                  R
                </div>
                <div>
                  <b>
                    {n.text}
                  </b>
                  <div className="small">
                    {timeAgo(n.time)} ago
                  </div>
                </div>
              </div>
              <span>
                ›
              </span>
            </div>
          ))
        )}

        <button
          className="pill"
          style={{ width: '100%', marginTop: 14 }}
          onClick={onClose}
        >
          Close
        </button>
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
      setComments(
        Object.entries(v)
          .map(([id, c]) => ({ id, ...c }))
          .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      );
    });
  }, [postId, db]);

  const send = async (parentId) => {
    const t = parentId ? replyText : text;
    if (!t.trim()) return;

    await push(ref(db, `posts/${postId}/comments`), {
      userId: safeUid(user),
      username: safeName(profile),
      text: t.trim(),
      parentId: parentId || null,
      createdAt: new Date().toISOString()
    });

    if (parentId) {
      setReplyText('');
      setReplyTo(null);
    } else {
      setText('');
    }
  };

  const top = comments.filter(c => !c.parentId);

  const repliesOf = (pid) => {
    return comments.filter(c => c.parentId === pid);
  };

  return (
    <div className="nested-wrap">
      {top.length === 0 ? (
        <p className="small">
          No comments yet. First comment chey!
        </p>
      ) : (
        top.map(c => (
          <div key={c.id} className="nested-item">
            <div className="row" style={{ gap: 8 }}>
              <div
                className="av"
                style={{
                  width: 30,
                  height: 30,
                  fontSize: 11,
                  background: 'hsl(200 55% 42%)'
                }}
              >
                {(c.username || 'U')[0].toUpperCase()}
              </div>
              <div style={{ flex: 1 }}>
                <b style={{ fontSize: 14 }}>
                  @{c.username}
                </b>
                <span className="small" style={{ marginLeft: 8 }}>
                  {timeAgo(c.createdAt)} ago
                </span>
              </div>
            </div>

            <p style={{ margin: '6px 0 4px 38px', fontSize: 15 }}>
              {c.text}
            </p>

            <button
              className="reply-btn"
              onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}
            >
              Reply
            </button>

            {repliesOf(c.id).map(r => (
              <div key={r.id} className="nested-reply">
                <div className="row" style={{ gap: 8 }}>
                  <div
                    className="av"
                    style={{
                      width: 26,
                      height: 26,
                      fontSize: 10,
                      background: 'hsl(320 55% 42%)'
                    }}
                  >
                    {(r.username || 'U')[0].toUpperCase()}
                  </div>
                  <b style={{ fontSize: 14 }}>
                    @{r.username}
                  </b>
                  <span className="small">
                    {timeAgo(r.createdAt)} ago
                  </span>
                </div>
                <p style={{ margin: '4px 0 0 34px', fontSize: 15 }}>
                  {r.text}
                </p>
              </div>
            ))}

            {replyTo === c.id && (
              <div
                style={{
                  display: 'flex',
                  gap: 6,
                  margin: '8px 0 0 38px'
                }}
              >
                <input
                  placeholder={`Reply to @${c.username}...`}
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                />
                <button className="pill" onClick={() => send(c.id)}>
                  Send
                </button>
              </div>
            )}
          </div>
        ))
      )}

      <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
        <input
          placeholder="Add comment..."
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send(null)}
        />
        <button className="pill" onClick={() => send(null)}>
          Send
        </button>
      </div>
    </div>
  );
}

function UserProfileSheet({ userId, U, posts, onClose, user, profile, showToast }) {
  const u = U(userId);
  const isMe = userId === user?.uid;
  const myPosts = posts.filter(p => p.userId === userId);

  const photos = myPosts.filter(
    p => p.type === 'REAL' || p.type === 'photo'
  );

  const clips = myPosts.filter(
    p => p.type === 'REEL' || p.type === 'reel'
  );

  const [following, setFollowing] = useState(false);

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />

        <div className="row-between">
          <b style={{ fontSize: 18 }}>
            @{u.username} - Profile
          </b>
          <button className="iconbtn" onClick={onClose}>
            X
          </button>
        </div>

        <div className="center" style={{ padding: '16px 0 8px' }}>
          <div
            className="av lg"
            style={{
              background: `hsl(${u.hue} 55% 42%)`,
              margin: '0 auto'
            }}
          >
            {u.photo ? (
              <img src={u.photo} alt="" />
            ) : (
              (u.name || 'U')[0]
            )}
          </div>

          <h2 style={{ marginTop: 12 }}>
            {u.name}
          </h2>

          <p className="small">
            @{u.username}
          </p>

          <p style={{ marginTop: 8 }}>
            {u.bio || 'Catching the unfiltered bits.'}
          </p>

          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: 28,
              margin: '14px 0'
            }}
          >
            <div>
              <div className="stat-num">
                {photos.length}
              </div>
              <div className="stat-label">
                Photos
              </div>
            </div>
            <div>
              <div className="stat-num">
                {clips.length}
              </div>
              <div className="stat-label">
                Clips
              </div>
            </div>
            <div>
              <div className="stat-num">
                {myPosts.length}
              </div>
              <div className="stat-label">
                Posts
              </div>
            </div>
          </div>

          {!isMe && (
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="pill"
                style={{
                  flex: 1,
                  background: following ? '#1a1a1a' : '#fff',
                  color: following ? '#fff' : '#111',
                  padding: 13
                }}
                onClick={() => setFollowing(!following)}
              >
                {following ? 'Following' : 'Follow'}
              </button>
              <button
                className="pill"
                style={{ flex: 1, padding: 13 }}
                onClick={() => {
                  onClose();
                  showToast('Share - Chat lo - Pampinchachu', '');
                }}
              >
                Share Profile
              </button>
            </div>
          )}
        </div>

        <h3 style={{ margin: '14px 0 10px' }}>
          Photos
        </h3>

        {photos.length === 0 ? (
          <p className="small">
            No photos yet.
          </p>
        ) : (
          <div className="grid3">
            {photos.map(p => (
              <div key={p.id} className="cell">
                {isImgUrl(p.media) ? (
                  <img
                    src={p.media}
                    alt=""
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      background: hue(p.hue || 20)
                    }}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        <h3 style={{ margin: '14px 0 10px' }}>
          Clips
        </h3>

        {clips.length === 0 ? (
          <p className="small">
            No clips yet.
          </p>
        ) : (
          <div className="grid3">
            {clips.map(p => (
              <div key={p.id} className="cell tall">
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    background: hue(p.hue || 210)
                  }}
                />
                <span
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  ▶
                </span>
              </div>
            ))}
          </div>
        )}

        <button
          className="pill"
          style={{ width: '100%', marginTop: 16 }}
          onClick={onClose}
        >
          Close
        </button>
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
    if (!s) {
      onClose();
      return;
    }
    const t = setTimeout(() => {
      if (idx + 1 >= stories.length) {
        onClose();
      } else {
        setIdx(idx + 1);
      }
    }, 4500);
    return () => clearTimeout(t);
  }, [idx, s, stories, onClose, setIdx]);

  if (!s) return null;

  const u = U(s.userId);

  return (
    <div className="story-viewer">
      <div className="progress">
        {stories.map((_, i) => (
          <i key={i}>
            <b
              style={{
                width: i < idx ? '100%' : i === idx ? '30%' : '0%'
              }}
            />
          </i>
        ))}
      </div>

      <div className="row-between" style={{ padding: 10 }}>
        <div className="row">
          <div
            className="av sm"
            style={{ background: `hsl(${u.hue} 55% 42%)` }}
          >
            {(u.name || 'U')[0]}
          </div>
          <b>
            {u.name}
          </b>
          <span className="small">
            {timeAgo(s.createdAt)} ago
          </span>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button
            className="iconbtn"
            onClick={() => setShowEditor(!showEditor)}
          >
            Aa
          </button>
          <button className="iconbtn" onClick={onClose}>
            X
          </button>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          background: hue(s.hue || 20),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          position: 'relative'
        }}
        onClick={() => {
          if (idx + 1 >= stories.length) {
            onClose();
          } else {
            setIdx(idx + 1);
          }
        }}
      >
        {isImgUrl(s.media) ? (
          <img
            src={s.media}
            alt=""
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          'Photo'
        )}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 42,
            fontStyle: 'italic',
            color: '#fff',
            textShadow: '0 2px 10px #000',
            textAlign: 'center'
          }}
        >
          {text} ♡
        </div>

        {showEditor && (
          <div
            style={{
              position: 'absolute',
              bottom: 20,
              left: 12,
              right: 12,
              background: '#111',
              padding: 12,
              borderRadius: 14
            }}
            onClick={e => e.stopPropagation()}
          >
            <input
              value={text}
              onChange={e => setText(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              <button className="pill" style={{ flex: 1 }}>
                Aa
              </button>
              <button className="pill" style={{ flex: 1 }}>
                😊
              </button>
              <button className="pill" style={{ flex: 1 }}>
                🎵
              </button>
            </div>
          </div>
        )}
      </div>

      <div style={{ padding: 12, display: 'flex', gap: 8 }}>
        <div className="row" style={{ flex: 1 }}>
          <div
            className="av sm"
            style={{ background: 'hsl(20 55% 42%)' }}
          >
            Y
          </div>
          <span className="small">
            Your Story
          </span>
        </div>
        <button
          className="pill"
          style={{ background: '#fff', color: '#111' }}
          onClick={() => setShowShareStory(true)}
        >
          Share →
        </button>
      </div>

      {showShareStory && (
        <ShareSheet
          item={s}
          type="story"
          user={user}
          profile={profile}
          db={db}
          onClose={() => setShowShareStory(false)}
          showToast={() => {}}
        />
      )}
    </div>
  );
}

function SettingsSheet({ settings, setSettings, onClose, onLogout, user, db, profile, initial }) {
  const [view, setView] = useState(
    initial && initial !== 'settings' ? initial : 'main'
  );
  const [showDanger, setShowDanger] = useState(false);
  const [deleteText, setDeleteText] = useState('');

  const updateWindow = (k, nf, nt) => {
    const na = randomTimeInWindow(user.uid, todayKey(), k, nf, nt);
    setSettings(prev => ({
      ...prev,
      [k]: { ...prev[k], from: nf, to: nt, alert: na }
    }));
    set(ref(db, `users/${user.uid}/notif/${todayKey()}/${k}`), {
      from: nf,
      to: nt,
      alert: na
    });
  };

  const deactivateAccount = async () => {
    if (!window.confirm('Deactivate cheyala?')) return;
    try {
      await update(ref(db, `users/${user.uid}`), {
        deactivated: true,
        deactivatedAt: new Date().toISOString()
      });
      onLogout();
    } catch (e) {
      window.alert('Deactivate Fail: ' + e.message);
    }
  };

  const deleteAccount = async () => {
    if (deleteText !== 'DELETE') {
      window.alert('Delete cheyali ante - DELETE ani type chey');
      return;
    }
    if (!window.confirm('FINAL WARNING: Anni pothayi. Confirm cheyala?')) {
      return;
    }
    try {
      const ps = await new Promise(res =>
        onValue(ref(db, 'posts'), s => res(s.val()), { onlyOnce: true })
      );
      const ap = ps || {};
      for (const pid of Object.keys(ap)) {
        if (ap[pid].userId === user.uid) {
          await remove(ref(db, `posts/${pid}`));
        }
      }

      const ss = await new Promise(res =>
        onValue(ref(db, 'stories'), s => res(s.val()), { onlyOnce: true })
      );
      const as = ss || {};
      for (const sid of Object.keys(as)) {
        if (as[sid].userId === user.uid) {
          await remove(ref(db, `stories/${sid}`));
        }
      }

      await remove(ref(db, `users/${user.uid}`));

      if (auth.currentUser) {
        await deleteUser(auth.currentUser);
      }

      localStorage.clear();
      onLogout();
      window.alert('Account Deleted');
    } catch (e) {
      if (e.code === 'auth/requires-recent-login') {
        window.alert('Security kosam - Malli Login chesi - Malli Delete try chey');
        onLogout();
      } else {
        window.alert('Delete Fail: ' + e.message);
      }
    }
  };

  const ToggleRow = ({ label, val, onChange }) => (
    <div className="set-row" style={{ cursor: 'default' }}>
      <div style={{ flex: 1 }}>
        <b style={{ fontSize: 17 }}>
          {label}
        </b>
      </div>
      <button
        className={`toggle ${val ? 'on' : ''}`}
        onClick={onChange}
      />
    </div>
  );

  if (view === 'privacy') {
    return (
      <div className="backdrop" onClick={onClose}>
        <div className="sheet" onClick={e => e.stopPropagation()}>
          <div className="handle" />
          <div className="row-between">
            <button className="iconbtn" onClick={() => setView('main')}>
              ‹
            </button>
            <b>
              Privacy
            </b>
            <span style={{ width: 38 }} />
          </div>

          <div className="set-list" style={{ marginTop: 14 }}>
            <div style={{ padding: '14px 14px 0' }}>
              <b>
                Account Privacy
              </b>
            </div>

            <ToggleRow
              label="Private Account"
              val={settings.privateAccount}
              onChange={() =>
                setSettings(prev => ({
                  ...prev,
                  privateAccount: !prev.privateAccount
                }))
              }
            />

            <div style={{ padding: '14px 14px 0' }}>
              <b>
                Interactions
              </b>
            </div>

            <div className="set-row">
              <div style={{ flex: 1 }}>
                <b>
                  Comments
                </b>
              </div>
              <span>
                ›
              </span>
            </div>

            <div className="set-row">
              <div style={{ flex: 1 }}>
                <b>
                  Mentions
                </b>
              </div>
              <span>
                ›
              </span>
            </div>

            <div className="set-row">
              <div style={{ flex: 1 }}>
                <b>
                  Story
                </b>
              </div>
              <span>
                ›
              </span>
            </div>

            <div className="set-row">
              <div style={{ flex: 1 }}>
                <b>
                  Activity Status
                </b>
              </div>
              <span>
                ›
              </span>
            </div>

            <div style={{ padding: '14px 14px 0' }}>
              <b>
                Messages
              </b>
            </div>

            <div className="set-row">
              <div style={{ flex: 1 }}>
                <b>
                  Message Controls
                </b>
              </div>
              <span>
                ›
              </span>
            </div>
          </div>

          <button
            className="pill"
            style={{ width: '100%', marginTop: 12 }}
            onClick={() => setView('main')}
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  if (view === 'notifications') {
    const n = settings.notif;

    const setN = (k) => {
      setSettings(prev => ({
        ...prev,
        notif: { ...prev.notif, [k]: !prev.notif[k] }
      }));
    };

    return (
      <div className="backdrop" onClick={onClose}>
        <div className="sheet" onClick={e => e.stopPropagation()}>
          <div className="handle" />
          <div className="row-between">
            <button className="iconbtn" onClick={() => setView('main')}>
              ‹
                       </button>
            <b>
              Notifications
            </b>
            <span style={{ width: 38 }} />
          </div>

          <div className="set-list" style={{ marginTop: 14 }}>
            <ToggleRow
              label="Likes"
              val={n.likes}
              onChange={() => setN('likes')}
            />
            <ToggleRow
              label="Comments"
              val={n.comments}
              onChange={() => setN('comments')}
            />
            <ToggleRow
              label="Follows"
              val={n.follows}
              onChange={() => setN('follows')}
            />
            <ToggleRow
              label="Mentions"
              val={n.mentions}
              onChange={() => setN('mentions')}
            />
            <ToggleRow
              label="REAL Notifications"
              val={n.real}
              onChange={() => setN('real')}
            />

            <div style={{ padding: '10px 14px 0' }}>
              <b>
                Content Types
              </b>
            </div>

            <ToggleRow
              label="Photo Notifications"
              val={n.photo}
              onChange={() => setN('photo')}
            />
            <ToggleRow
              label="Clip Notifications"
              val={n.clip}
              onChange={() => setN('clip')}
            />
            <ToggleRow
              label="Story Notifications"
              val={n.story}
              onChange={() => setN('story')}
            />
          </div>

          <button
            className="pill"
            style={{ width: '100%', marginTop: 12 }}
            onClick={() => setView('main')}
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  if (view === 'capture') {
    return (
      <div className="backdrop" onClick={onClose}>
        <div className="sheet" onClick={e => e.stopPropagation()}>
          <div className="handle" />
          <div className="row-between">
            <button className="iconbtn" onClick={() => setView('main')}>
              ‹
            </button>
            <b>
              Capture settings
            </b>
            <span style={{ width: 38 }} />
          </div>

          <div style={{ marginTop: 14 }}>
            {['photo', 'reel', 'story'].map(k => {
              const c = settings[k];
              return (
                <div key={k} className="card">
                  <div className="row-between">
                    <b>
                      REAL {k.toUpperCase()} Time
                    </b>
                    <button
                      className={`toggle ${c.on ? 'on' : ''}`}
                      onClick={() =>
                        setSettings(prev => ({
                          ...prev,
                          [k]: { ...prev[k], on: !prev[k].on }
                        }))
                      }
                    />
                  </div>

                  <div className="small" style={{ margin: '8px 0' }}>
                    Today alert:{' '}
                    <b style={{ color: '#ffc247' }}>
                      {c.alert || '...'}
                    </b>
                    {' '}• Deadline:{' '}
                    <b>
                      {c.to}
                    </b>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      gap: 8,
                      alignItems: 'center'
                    }}
                  >
                    <span className="small">
                      From
                    </span>
                    <input
                      type="time"
                      value={c.from}
                      onChange={e => updateWindow(k, e.target.value, c.to)}
                    />
                    <span className="small">
                      To
                    </span>
                    <input
                      type="time"
                      value={c.to}
                      onChange={e => updateWindow(k, c.from, e.target.value)}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <button
            className="pill"
            style={{ width: '100%', marginTop: 12 }}
            onClick={() => setView('main')}
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  if (view !== 'main') {
    const titles = {
      account: 'Account',
      content: 'Content Preferences',
      chat: 'Chat settings',
      appearance: 'Appearance',
      language: 'Language',
      accessibility: 'Accessibility',
      help: 'Help & support',
      report: 'Report a problem',
      terms: 'Terms & policies',
      about: 'About REAL',
      storage: 'Storage & Data'
    };

    return (
      <div className="backdrop" onClick={onClose}>
        <div className="sheet" onClick={e => e.stopPropagation()}>
          <div className="handle" />
          <div className="row-between">
            <button className="iconbtn" onClick={() => setView('main')}>
              ‹
            </button>
            <b>
              {titles[view] || 'Settings'}
            </b>
            <span style={{ width: 38 }} />
          </div>

          <div className="card" style={{ marginTop: 14 }}>
            {view === 'account' ? (
              <>
                <p>
                  Name: {profile?.name}
                </p>
                <p>
                  Username: @{profile?.username}
                </p>
                <p>
                  Email: {profile?.email || user?.email}
                </p>
                <p className="small">
                  Bio: {profile?.bio}
                </p>
              </>
            ) : view === 'about' ? (
              <p>
                REAL • Version 1.0.0 - Three moments a day. No filters.
              </p>
            ) : (
              <p className="small">
                Ee option - Soon - V1 lo Basic ga undhi.
              </p>
            )}
          </div>

          <button
            className="pill"
            style={{ width: '100%', marginTop: 12 }}
            onClick={() => setView('main')}
          >
            Back to Settings
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="backdrop" onClick={onClose}>
      <div
        className="sheet"
        onClick={e => e.stopPropagation()}
        style={{ maxHeight: '92vh' }}
      >
        <div className="handle" />

        <div className="row-between">
          <div>
            <div
              className="small"
              style={{ letterSpacing: 1, fontWeight: 600 }}
            >
              YOUR EXPERIENCE
            </div>
            <h1
              style={{
                fontSize: 42,
                fontWeight: 800,
                letterSpacing: -1,
                marginTop: 2
              }}
            >
              Settings
            </h1>
          </div>
          <button className="iconbtn" style={{ width: 52, height: 52 }}>
            🔍
          </button>
        </div>

        <div className="set-list" style={{ marginTop: 16 }}>
          {[
            ['account', '👤', 'Account'],
            ['privacy', '🔒', 'Privacy'],
            ['notifications', '🔔', 'Notifications'],
            ['content', '⚙️', 'Content Preferences'],
            ['storage', '💾', 'Storage & Data'],
            ['capture', '📷', 'Capture settings'],
            ['chat', '💬', 'Chat settings'],
            ['help', '❔', 'Help'],
            ['about', 'ℹ️', 'About REAL']
          ].map(([key, icon, title]) => (
            <div
              key={key}
              className="set-row"
              onClick={() => setView(key)}
            >
              <span style={{ fontSize: 20 }}>
                {icon}
              </span>
              <b style={{ flex: 1, fontSize: 18 }}>
                {title}
              </b>
              <span>
                ›
              </span>
            </div>
          ))}
        </div>

        <div className="set-list" style={{ marginTop: 16 }}>
          <div
            className="set-row"
            onClick={onLogout}
            style={{ padding: '18px 14px' }}
          >
            <span style={{ fontSize: 20, color: '#ff5a5a' }}>
              ↪
            </span>
            <b style={{ flex: 1, fontSize: 18, color: '#ff5a5a' }}>
              Log Out
            </b>
          </div>
        </div>

        <div
          className="card"
          style={{ marginTop: 12, borderColor: 'rgba(255,90,90,0.3)' }}
        >
          <b style={{ color: '#ff5a5a', fontSize: 18 }}>
            Deactivate or Delete Account
          </b>

          {!showDanger ? (
            <button
              className="pill"
              style={{
                width: '100%',
                marginTop: 12,
                background: 'rgba(255,90,90,0.12)',
                color: '#ff5a5a',
                padding: 14
              }}
              onClick={() => setShowDanger(true)}
            >
              Deactivate or Delete Account ›
            </button>
          ) : (
            <>
              <button
                className="pill"
                style={{
                  width: '100%',
                  marginTop: 12,
                  background: '#ffc247',
                  color: '#111',
                  padding: 14
                }}
                onClick={deactivateAccount}
              >
                Deactivate Account
              </button>

              <p className="small" style={{ marginTop: 14 }}>
                Delete cheyali ante -{' '}
                <b style={{ color: '#fff' }}>
                  DELETE
                </b>{' '}
                ani type chey:
              </p>

              <input
                placeholder="Type DELETE"
                value={deleteText}
                onChange={e => setDeleteText(e.target.value)}
                style={{ marginTop: 8 }}
              />

              <button
                className="pill"
                style={{
                  width: '100%',
                  marginTop: 8,
                  background: '#ff3b30',
                  color: '#fff',
                  padding: 14
                }}
                onClick={deleteAccount}
              >
                Delete My Account Forever
              </button>

              <button
                className="pill"
                style={{ width: '100%', marginTop: 8 }}
                onClick={() => setShowDanger(false)}
              >
                Cancel
              </button>
            </>
          )}
        </div>

        <p className="small center" style={{ marginTop: 8 }}>
          REAL • Version 1.0.0
        </p>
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
      <div className="topbar">
        <b className="screen-title">
          Discover
        </b>
        <button className="iconbtn">
          🔍
        </button>
      </div>

      <div className="seg2">
        {['For You', 'Trending', 'Following'].map(s => (
          <button
            key={s}
            className={seg === s ? 'on' : ''}
            onClick={() => setSeg(s)}
          >
            {s}
          </button>
        ))}
      </div>

      <input
        placeholder="Search..."
        value={q}
        onChange={e => setQ(e.target.value)}
        style={{ marginBottom: 12 }}
      />

      {list.length === 0 ? (
        <div className="center">
          <p>
            No posts yet.
          </p>
          <p className="small">
            Real posts vasthe - Ikkada kanipisthayi.
          </p>
        </div>
      ) : (
        <div className="grid3">
          {list.map(p => (
            <div key={p.id} className="cell">
              {isImgUrl(p.media) ? (
                <img
                  src={p.media}
                  alt=""
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover'
                  }}
                />
              ) : (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    background: hue(p.hue || 200)
                  }}
                />
              )}
            </div>
          ))}
        </div>
      )}

      <div className="card" style={{ marginTop: 12, textAlign: 'center' }}>
        <b>
          Your REAL moments from this week ✨
        </b>
        <p className="small" style={{ marginTop: 6 }}>
          Real posts count: {posts.filter(p => p.userId === user.uid).length}
        </p>
        <button
          className="pill large"
          style={{
            width: '100%',
            background: '#fff',
            color: '#111',
            marginTop: 12
          }}
          onClick={() => setTab('profile')}
        >
          View Recap →
        </button>
      </div>
    </>
  );
}

function RecapViewer({ recapView, onClose, getRecapFor, posts, stories, user, profile, db, onExport, exportState }) {
  const recap = getRecapFor(recapView.userId || user.uid, recapView.dateKey);

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />

        <h3>
          Recap - {recapView.dateKey}
        </h3>

        <div className="card" style={{ textAlign: 'center' }}>
          <p className="small">
            Your REAL moments - Real data only ✨
          </p>

          <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
            {recap.moments.slice(0, 4).map(m => (
              <div
                key={m.id}
                style={{
                  flex: 1,
                  aspectRatio: '1/1',
                  borderRadius: 12,
                  overflow: 'hidden',
                  background: hue(m.hue)
                }}
              >
                {isImgUrl(m.media) ? (
                  <img
                    src={m.media}
                    alt=""
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                  />
                ) : (
                  <video
                    src={m.media}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                  />
                )}
              </div>
            ))}
          </div>

          <p style={{ marginTop: 10 }}>
            {recap.moments.length} Real Moments
          </p>

          <button
            className="pill large"
            style={{
              width: '100%',
              background: '#fff',
              color: '#111',
              marginTop: 10
            }}
            onClick={() => onExport(recap.moments, recapView.dateKey)}
          >
            View Recap →
          </button>

          {exportState?.url && (
            <video
              controls
              src={exportState.url}
              style={{ width: '100%', borderRadius: 12, marginTop: 10 }}
            />
          )}
        </div>

        <button
          className="pill"
          style={{ width: '100%', marginTop: 10 }}
          onClick={onClose}
        >
          Close
        </button>
      </div>
    </div>
  );
}

function ShareSheet({ item, type, user, profile, db, onClose, showToast }) {
  const [friends, setFriends] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [sendingTo, setSendingTo] = useState(null);
  const [searchF, setSearchF] = useState('');

  useEffect(() => {
    const off1 = onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      const all = Object.entries(v).map(([id, r]) => ({ id, ...r }));
      const acc = all.filter(
        r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid)
      );
      setFriends(
        acc.map(r => (r.fromId === user.uid ? r.toId : r.fromId))
      );
    });

    const off2 = onValue(ref(db, 'users'), s => {
      const v = s.val() || {};
      setAllUsers(
        Object.entries(v).map(([id, u]) => ({ id, ...u }))
      );
    });

    return () => {
      off1();
      off2();
    };
  }, [user.uid, db]);

  const U2 = (id) => {
    return allUsers.find(u => u.id === id) || {
      name: 'Friend',
      username: 'user',
      hue: 100
    };
  };

  const shareToFriend = async (fid) => {
    if (sendingTo) return;
    setSendingTo(fid);

    const chatId = [user.uid, fid].sort().join('_');

    try {
      await push(ref(db, `chats/${chatId}/messages`), {
        from: safeUid(user),
        fromName: safeName(profile),
        type: 'shared',
        sharedType: type,
        sharedId: item.id,
        sharedMedia: item.media || '',
        sharedCaption: item.caption || '',
        sharedBy: safeName(profile),
        text: `Shared a ${type}`,
        createdAt: new Date().toISOString()
      });
      showToast('Shared!', 'Friend ki pampincha');
      onClose();
    } catch (e) {
      window.alert('Share Fail: ' + e.message);
    } finally {
      setSendingTo(null);
    }
  };

  const list = friends
    .map(id => U2(id))
    .filter(u =>
      (u.name || '').toLowerCase().includes(searchF.toLowerCase()) ||
      (u.username || '').toLowerCase().includes(searchF.toLowerCase())
    );

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />

        <h3>
          Share to Friend - {type}
        </h3>

        <input
          placeholder="Search friend..."
          value={searchF}
          onChange={e => setSearchF(e.target.value)}
          style={{ marginTop: 10 }}
        />

        {friends.length === 0 ? (
          <div className="center">
            <p>
              No friends yet.
            </p>
          </div>
        ) : (
          list.map(u => (
            <div
              key={u.id}
              className="card row-between"
              style={{ marginTop: 10 }}
            >
              <div className="row">
                <div
                  className="av"
                  style={{ background: `hsl(${u.hue || 100} 55% 42%)` }}
                >
                  {(u.name || 'U')[0]}
                </div>
                <div>
                  <b>
                    {u.name}
                  </b>
                  <div className="small">
                    @{u.username}
                  </div>
                </div>
              </div>

              <button
                className="pill"
                style={{ background: '#ffc247', color: '#111' }}
                onClick={() => shareToFriend(u.id)}
                disabled={sendingTo === u.id}
              >
                {sendingTo === u.id ? 'Sending...' : 'Send'}
              </button>
            </div>
          ))
        )}

        <button
          className="pill"
          style={{ width: '100%', marginTop: 12 }}
          onClick={onClose}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function ChatTab({ user, profile, allUsers, friends, db }) {
  const [chatId, setChatId] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState('');
  const [replyTo, setReplyTo] = useState(null);

  const U2 = (id) => {
    return allUsers.find(u => u.id === id) || {
      name: 'User',
      username: 'user',
      hue: 100,
      online: false
    };
  };

  const chatUsers = (friends || []).map(fid => ({
    cid: [user.uid, fid].sort().join('_'),
    user: fid
  }));

  useEffect(() => {
    if (!chatId) return;
    return onValue(ref(db, `chats/${chatId}/messages`), s => {
      const v = s.val() || {};
      setMsgs(
        Object.entries(v).map(([id, m]) => ({ id, ...m }))
      );
    });
  }, [chatId, db]);

  const send = async () => {
    if (!input.trim()) return;

    await push(ref(db, `chats/${chatId}/messages`), {
      from: safeUid(user),
      fromName: safeName(profile),
      text: input.trim(),
      type: 'text',
      reply: replyTo?.text || null,
      createdAt: new Date().toISOString()
    });

    setInput('');
    setReplyTo(null);
  };

  if (!chatId) {
    return (
      <>
        <div className="topbar">
          <b className="screen-title">
            Friends
          </b>
          <button className="iconbtn">
            👤
          </button>
        </div>

        <div className="seg2">
          {[
            ['All', 'All'],
            ['Requests', 'Requests'],
            ['Suggested', 'Suggested']
          ].map(([k, l]) => (
            <button
              key={k}
              className={k === 'All' ? 'on' : ''}
            >
              {l}
            </button>
          ))}
        </div>

        {chatUsers.length === 0 ? (
          <div className="center" style={{ paddingTop: 40 }}>
            <p>
              No chats yet.
            </p>
            <p className="small">
              Friend ni Add chesi - Accept ayyaka - Chat vasthundi. Fake chat ledu.
            </p>
          </div>
        ) : (
          chatUsers.map(({ cid, user: fid }) => {
            const u = U2(fid);
            return (
              <div
                key={cid}
                className="card"
                onClick={() => setChatId(cid)}
                style={{ cursor: 'pointer' }}
              >
                <div className="row">
                  <div
                    className="av"
                    style={{ background: `hsl(${u.hue} 55% 42%)` }}
                  >
                    {(u.name || 'U')[0]}
                  </div>
                  <div className="userinfo">
                    <b>
                      {u.name}
                    </b>
                    <span className="small">
                      @{u.username} - Tap to chat
                    </span>
                  </div>
                  <span>
                    ›
                  </span>
                </div>
              </div>
            );
          })
        )}
      </>
    );
  }

  const otherId = chatId.split('_').find(id => id !== user.uid);
  const u = U2(otherId);

  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={() => setChatId(null)}>
          ‹
        </button>

        <div className="row" style={{ flex: 1 }}>
          <div
            className="av sm"
            style={{ background: `hsl(${u.hue} 55% 42%)` }}
          >
            {(u.name || 'U')[0]}
          </div>
          <div>
            <b>
              {u.name}
            </b>
            <div className="small" style={{ color: '#3ddc84' }}>
              {u.online ? 'Online' : 'Offline'}
            </div>
          </div>
        </div>

        <span style={{ fontSize: 20 }}>
          📞
        </span>
        <span style={{ fontSize: 20, marginLeft: 10 }}>
          📹
        </span>
      </div>

      <div style={{ padding: '10px 0' }}>
        {msgs.length === 0 ? (
          <div className="center" style={{ paddingTop: 40 }}>
            <p>
              No messages yet.
            </p>
            <p className="small">
              Real message pampithe - Ikkada vasthundi. Fake chat chupincham.
            </p>
          </div>
        ) : (
          msgs.map(m => {
            const isMe = m.from === user.uid;
            let body;

            if (m.type === 'shared') {
              body = (
                <div>
                  <div style={{ fontSize: 12, opacity: 0.8 }}>
                    Shared {m.sharedType} by @{m.sharedBy}
                  </div>
                  {m.sharedMedia ? (
                    m.sharedType === 'clip' ? (
                      <video
                        src={m.sharedMedia}
                        controls
                        style={{ width: '100%' }}
                      />
                    ) : (
                      <img
                        src={m.sharedMedia}
                        alt="shared"
                        style={{ width: '100%', display: 'block' }}
                      />
                    )
                  ) : null}
                  <div style={{ marginTop: 6 }}>
                    {m.sharedCaption || ''}
                  </div>
                </div>
              );
            } else {
              body = m.text;
            }

            return (
              <div
                key={m.id}
                className={`bubble ${isMe ? 'me' : 'them'}`}
                onClick={() => setReplyTo(m)}
              >
                {m.reply && (
                  <div className="quote">
                    Reply: {m.reply}
                  </div>
                )}
                {body}
              </div>
            );
          })
        )}
      </div>

      {replyTo && (
        <div className="quote" style={{ marginBottom: 6 }}>
          Replying to: {replyTo.text}{' '}
          <button onClick={() => setReplyTo(null)}>
            X
          </button>
        </div>
      )}

      <div className="chat-input" style={{ position: 'sticky', bottom: 0 }}>
        <button className="iconbtn">
          😊
        </button>
        <input
          placeholder="Type a message..."
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send()}
        />
        <button className="send" onClick={send}>
          ➤
        </button>
      </div>
    </>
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

  const [selectedMusic, setSelectedMusic] = useState(
    MUSIC_TRACKS[MUSIC_TRACKS.length - 1]
  );
  const [musicCat, setMusicCat] = useState('All');
  const [musicPlaying, setMusicPlaying] = useState(false);
  const musicRef = useRef(null);

  const backRef = useRef(null);
  const frontRef = useRef(null);
  const canvasRef = useRef(null);
  const backStream = useRef(null);
  const frontStream = useRef(null);
  const timerRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const drawRef = useRef(null);

  const color =
    mode === 'photo'
      ? '#ffc247'
      : mode === 'reel'
      ? '#ff5a8a'
      : '#3ad1ff';

  useEffect(() => {
    if (startMode) {
      setMode(startMode);
      setCaptured(null);
      if (onModeUsed) onModeUsed();
    }
  }, [startMode, onModeUsed]);

  useEffect(() => {
    return () => {
      stopAll();
      if (timerRef.current) clearInterval(timerRef.current);
      if (drawRef.current) cancelAnimationFrame(drawRef.current);
    };
  }, []);

  const stopAll = () => {
    [backStream, frontStream].forEach(r => {
      if (r.current) {
        r.current.getTracks().forEach(t => t.stop());
        r.current = null;
      }
    });
  };

  const drawDual = () => {
    const c = canvasRef.current;
    const bv = backRef.current;
    const fv = frontRef.current;
    if (!c || !bv) return;

    const ctx = c.getContext('2d');
    if (bv.videoWidth) {
      ctx.drawImage(bv, 0, 0, c.width, c.height);
    }

    const frontOk =
      dual &&
      fv &&
      fv.videoWidth > 0 &&
      fv.readyState >= 2 &&
      frontStream.current &&
      frontStream.current.getVideoTracks().length > 0 &&
      frontStream.current.getVideoTracks()[0].enabled &&
      !frontStream.current.getVideoTracks()[0].muted;

    if (frontOk) {
      const w = c.width * 0.28;
      const h = (w * 4) / 3;
      ctx.save();
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(14, 14, w, h, 16);
      }
      ctx.clip();
      ctx.drawImage(fv, 14, 14, w, h);
      ctx.restore();
    }

    drawRef.current = requestAnimationFrame(drawDual);
  };

  const openCam = async () => {
    try {
      stopAll();
      setCaptured(null);

      const back = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facingMode,
          width: { ideal: 720 },
          height: { ideal: 1280 }
        },
        audio: mode === 'reel'
      });

      backStream.current = back;

      if (backRef.current) {
        backRef.current.srcObject = back;
      }

      if (dual) {
        try {
          const front = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: 'user',
              width: { ideal: 360 },
              height: { ideal: 480 }
            },
            audio: false
          });
          frontStream.current = front;
          if (frontRef.current) {
            frontRef.current.srcObject = front;
          }
        } catch (e) {
          setDual(false);
        }
      }

      setTimeout(() => drawDual(), 300);
    } catch (e) {
      showToast(
        'Camera permission ivvu',
        'Browser lo Allow kotti malli try chey'
      );
    }
  };

  const switchCamera = async (nextMode) => {
    const next =
      nextMode || (facingMode === 'environment' ? 'user' : 'environment');

    setFacingMode(next);
    stopAll();

    setTimeout(async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: next,
            width: { ideal: 720 },
            height: { ideal: 1280 }
          },
          audio: mode === 'reel'
        });

        backStream.current = stream;

        if (backRef.current) {
          backRef.current.srcObject = stream;
        }

        setTimeout(() => drawDual(), 300);

        showToast(
          next === 'user' ? 'Front Camera ON' : 'Back Camera ON',
          'User choice'
        );
      } catch (e) {
        showToast(
          'Camera permission ivvu',
          'Allow kotti malli try chey'
        );
      }
    }, 300);
  };

  const capturePhoto = () => {
    if (!backRef.current || !backStream.current) {
      showToast(
        'Mundhu Open Camera kotti',
        'Camera open ayyaka capture chey'
      );
      return;
    }

    const c = canvasRef.current;
    if (!c) return;

    const out = document.createElement('canvas');
    out.width = c.width;
    out.height = c.height;
    out.getContext('2d').drawImage(c, 0, 0);

    setCaptured(out.toDataURL('image/jpeg', 0.8));
    setCapturedType('photo');
  };

  const toggleReel = () => {
    if (!backStream.current) {
      showToast(
        'Mundhu Open Camera kotti',
        'Camera open ayyaka record chey'
      );
      return;
    }

    if (!isRec) {
      chunksRef.current = [];

      const canvasStream = canvasRef.current.captureStream(30);
      const audioTrack = backStream.current.getAudioTracks()[0];
      if (audioTrack) {
        canvasStream.addTrack(audioTrack);
      }

      const mime = MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : '';

      const rec = new MediaRecorder(
        canvasStream,
        mime ? { mimeType: mime } : undefined
      );

      recorderRef.current = rec;

      rec.ondataavailable = e => {
        if (e.data.size) chunksRef.current.push(e.data);
      };

      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          setCaptured(reader.result);
          setCapturedType('video');
        };
        reader.readAsDataURL(blob);
      };

      rec.start();
      setIsRec(true);
      setRecSec(0);

      timerRef.current = setInterval(() => {
        setRecSec(s => {
          if (s + 1 >= 15) {
            clearInterval(timerRef.current);
            rec.stop();
            setIsRec(false);
            return 15;
          }
          return s + 1;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
      recorderRef.current?.stop();
      setIsRec(false);
    }
  };

  const shutter = () => {
    if (mode === 'reel') {
      toggleReel();
    } else {
      capturePhoto();
    }
  };

  const postNow = async () => {
    if (!captured) return;

    const safeCaption = caption || 'My REAL moment';
    showToast('Posting...', 'Firebase ki velthundi');

    try {
      if (mode === 'story') {
        await push(ref(db, 'stories'), {
          userId: safeUid(user),
          username: safeName(profile),
          type: 'story',
          media: captured,
          caption: safeCaption,
          hue: 20,
          createdAt: new Date().toISOString(),
          expiresAt: Date.now() + 24 * 60 * 60 * 1000,
          capturedLive: true,
          music: selectedMusic.id,
          musicName: selectedMusic.name,
          musicUrl: selectedMusic.url
        });
        showToast('Story Posted!', 'Story lo chudu');
      } else {
        const isVideo = capturedType === 'video' || mode === 'reel';

        await push(ref(db, 'posts'), {
          userId: safeUid(user),
          username: safeName(profile),
          type: isVideo ? 'REEL' : 'REAL',
          media: captured,
          caption: safeCaption,
          createdAt: new Date().toISOString(),
          likes: {},
          hue: 20,
          capturedLive: true,
          music: selectedMusic.id,
          musicName: selectedMusic.name,
          musicUrl: selectedMusic.url
        });
        showToast('Posted!', 'Post lo chudu');
      }
    } catch (e) {
      window.alert('Post Fail: ' + e.message);
      return;
    }

    stopAll();
    setCaptured(null);
    setCaption('');
    setTab('home');
  };

  if (!mode) {
    return (
      <>
        <div className="topbar">
          <button className="iconbtn" onClick={() => setTab('home')}>
            X
          </button>
          <span>
            ⚡
          </span>
        </div>

        <h2 style={{ margin: '10px 0 14px' }}>
          Choose what to capture
        </h2>

        <div
          className="capture-choose"
          onClick={() => setMode('photo')}
        >
          <span className="capture-choose-icon">
            📷
          </span>
          <div>
            <b>
              REAL Photo
            </b>
            <div className="small">
              Share a moment
            </div>
          </div>
          <span>
            ›
          </span>
        </div>

        <div
          className="capture-choose"
          onClick={() => setMode('reel')}
        >
          <span className="capture-choose-icon">
            🎬
          </span>
          <div>
            <b>
              REAL Clip
            </b>
            <div className="small">
              Record a video
            </div>
          </div>
          <span>
            ›
          </span>
        </div>

        <div
          className="capture-choose"
          onClick={() => setMode('story')}
        >
          <span className="capture-choose-icon">
            ○
          </span>
          <div>
            <b>
              REAL Story
            </b>
            <div className="small">
              Share for 24h
            </div>
          </div>
          <span>
            ›
          </span>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={() => setMode(null)}>
          X
        </button>
        {isRec ? (
          <span className="rec-timer">
            00:{String(recSec).padStart(2, '0')}
          </span>
        ) : (
          <span>
            ⚡
          </span>
        )}
        <span>
          🎵
        </span>
      </div>

      {captured ? (
        <>
          <video
            controls
            src={captured}
            style={{
              width: '100%',
              borderRadius: 16,
              background: '#000',
              display: capturedType === 'video' ? 'block' : 'none'
            }}
          />

          {capturedType !== 'video' && (
            <img
              src={captured}
              alt="real"
              style={{
                width: '100%',
                borderRadius: 16,
                display: 'block'
              }}
            />
          )}

          <div className="card" style={{ marginTop: 10 }}>
            <div className="row-between">
              <b>
                🎵 Music - All Types
              </b>
              <span className="small">
                {selectedMusic.name}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                gap: 6,
                overflowX: 'auto',
                marginTop: 10,
                paddingBottom: 4
              }}
            >
              {MUSIC_CATEGORIES.map(cat => (
                <button
                  key={cat}
                  className="pill"
                  style={{
                    whiteSpace: 'nowrap',
                    background: musicCat === cat ? '#fff' : '#1a1a1a',
                    color: musicCat === cat ? '#111' : '#fff'
                  }}
                  onClick={() => setMusicCat(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                marginTop: 10,
                maxHeight: 180,
                overflowY: 'auto'
              }}
            >
              {MUSIC_TRACKS
                .filter(t => musicCat === 'All' || t.cat === musicCat)
                .map(t => (
                  <div
                    key={t.id}
                    className="row-between"
                    style={{
                      background:
                        selectedMusic.id === t.id
                          ? 'rgba(255,194,71,0.15)'
                          : '#1a1a1a',
                      padding: '10px 12px',
                      borderRadius: 12
                    }}
                    onClick={() => {
                      setSelectedMusic(t);
                      if (musicRef.current) {
                        musicRef.current.pause();
                        setMusicPlaying(false);
                      }
                      if (t.url && musicRef.current) {
                        musicRef.current.src = t.url;
                        musicRef.current.play().catch(() => {});
                        setMusicPlaying(true);
                      }
                    }}
                  >
                    <div>
                      <b style={{ fontSize: 14 }}>
                        {t.name}
                      </b>
                      <div className="small">
                        {t.artist} • {t.cat}
                      </div>
                    </div>
                    <span>
                      {selectedMusic.id === t.id ? '✓' : '▶'}
                    </span>
                  </div>
                ))}
            </div>

            {selectedMusic.url && (
              <div className="row" style={{ marginTop: 10 }}>
                <audio
                  ref={musicRef}
                  src={selectedMusic.url}
                  loop
                />
                <button
                  className="pill"
                  style={{ flex: 1 }}
                  onClick={() => {
                    if (musicPlaying) {
                      musicRef.current.pause();
                      setMusicPlaying(false);
                    } else {
                      musicRef.current.play().catch(() => {});
                      setMusicPlaying(true);
                    }
                  }}
                >
                  {musicPlaying ? '⏸ Pause Preview' : '▶ Play Preview'}
                </button>
              </div>
            )}
          </div>

          <input
            placeholder="Caption - Ex: My Fan Moment"
            value={caption}
            onChange={e => setCaption(e.target.value)}
          />

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="pill"
              style={{ flex: 1 }}
              onClick={() => setCaptured(null)}
            >
              Retake
            </button>
            <button
              className="pill"
              style={{ flex: 1, background: color, color: '#111' }}
              onClick={postNow}
            >
              Post {mode === 'reel' ? 'Clip' : mode === 'story' ? 'Story' : 'Photo'}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="viewfinder" style={{ position: 'relative' }}>
            <canvas
              ref={canvasRef}
              width={720}
              height={1280}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: backStream.current ? 'block' : 'none'
              }}
            />
            <video
              ref={backRef}
              autoPlay
              playsInline
              muted
              style={{ display: 'none' }}
            />
            <video
              ref={frontRef}
              autoPlay
              playsInline
              muted
              style={{ display: 'none' }}
            />

            {!backStream.current && (
              <div className="sim">
                Tap Open Camera
                <br />
                <span className="viewfinder-caption">
                  Normal ga open avthundi - Allow kotti chalu
                </span>
              </div>
            )}

            {backStream.current && (
              <span
                style={{
                  position: 'absolute',
                  top: 10,
                  right: 10,
                  background: dual ? '#3ddc84' : '#ffc247',
                  color: '#111',
                  padding: '4px 10px',
                  borderRadius: 99,
                  fontSize: 12,
                  fontWeight: 800
                }}
              >
                {facingMode === 'user' ? 'FRONT' : 'BACK'} {dual ? '+ DUAL' : ''}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button
              className="pill"
              style={{
                flex: 1,
                background: 'linear-gradient(90deg,#ffc247,#ff5a8a)',
                color: '#fff'
              }}
              onClick={openCam}
            >
              Open Camera
            </button>
            <button
              className="pill"
              style={{ flex: 1 }}
              onClick={() => setDual(!dual)}
            >
              {dual ? 'Dual: ON' : 'Dual: OFF'}
            </button>
          </div>

          <div className="zoom-row">
            {['0.5', '1x', '2'].map(z => (
              <button
                key={z}
                className={zoom === z ? 'on' : ''}
                onClick={() => setZoom(z)}
              >
                {z}
              </button>
            ))}
          </div>

          <div className="camera-bottom">
            <div
              className="camera-thumb"
              onClick={() => switchCamera('user')}
            >
              ↻
            </div>

            <div
              className={`shutter ${mode} ${isRec ? 'stop' : ''}`}
              onClick={shutter}
            >
              <div />
            </div>

            <div
              className="camera-thumb"
              onClick={() => switchCamera()}
            >
              ⇄
            </div>
          </div>

          <div className="seg camera-seg">
            {['photo', 'reel', 'story'].map(m => (
              <button
                key={m}
                className={mode === m ? 'on ' + m : ''}
                onClick={() => {
                  setMode(m);
                  setCaptured(null);
                }}
              >
                {m === 'photo' ? 'Photo' : m === 'reel' ? 'Clip' : 'Story'}
              </button>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: 6 }}>
            <span className="viewfinder-caption">
              {isRec
                ? `Recording ${recSec}s / 15s - Tap to Stop`
                : mode === 'reel'
                ? 'Tap shutter - 15s Video'
                : 'Tap shutter - Photo'}
            </span>
          </div>
        </>
      )}
    </>
  );
}

function FriendsTab({ user, profile, allUsers, showToast, db, setTab }) {
  const [seg, setSeg] = useState('Friends');
  const [q, setQ] = useState('');
  const [friends, setFriends] = useState([]);
  const [reqIn, setReqIn] = useState([]);
  const [reqOut, setReqOut] = useState([]);
  const [sending, setSending] = useState(null);

   useEffect(() => {
    return onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      const all = Object.entries(v).map(([id, r]) => ({ id, ...r }));

      setReqIn(
        all.filter(r => r.toId === user.uid && r.status === 'pending')
      );

      setReqOut(
        all.filter(r => r.fromId === user.uid && r.status === 'pending')
      );

      const acc = all.filter(
        r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid)
      );

      setFriends(
        acc.map(r => ({
          id: r.fromId === user.uid ? r.toId : r.fromId,
          reqId: r.id
        }))
      );
    });
  }, [user.uid, db]);

  const friendIds = friends.map(f => f.id);

  const U2 = (id) => {
    return allUsers.find(u => u.id === id) || {
      name: 'User',
      username: 'user',
      hue: 100,
      online: false
    };
  };

  const sendReq = async (toUser) => {
    if (sending) return;
    setSending(toUser.id);

    try {
      await push(ref(db, 'friend_requests'), {
        fromId: safeUid(user),
        fromUsername: safeName(profile),
        toId: toUser.id,
        toUsername: toUser.username || 'user',
        status: 'pending',
        createdAt: new Date().toISOString()
      });
      showToast('Request sent', `To @${toUser.username}`);
    } finally {
      setSending(null);
    }
  };

  const suggested = (allUsers || []).filter(
    u =>
      u.id !== user.uid &&
      !friendIds.includes(u.id) &&
      !reqIn.some(r => r.fromId === u.id) &&
      !reqOut.some(r => r.toId === u.id)
  );

  const matchQ = (u) => {
    return (
      (u.name || '').toLowerCase().includes(q.toLowerCase()) ||
      (u.username || '').toLowerCase().includes(q.toLowerCase())
    );
  };

  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={() => setTab('home')}>
          ‹
        </button>
        <b className="screen-title">
          Friends
        </b>
        <span style={{ width: 38 }} />
      </div>

      <div className="seg2">
        {[
          ['Friends', `Friends ${friends.length}`],
          ['Requests', `Requests ${reqIn.length}`],
          ['Find', 'Find']
        ].map(([k, l]) => (
          <button
            key={k}
            className={seg === k ? 'on' : ''}
            onClick={() => setSeg(k)}
          >
            {l}
          </button>
        ))}
      </div>

      <input
        placeholder="Search friends..."
        value={q}
        onChange={e => setQ(e.target.value)}
        style={{ marginBottom: 10 }}
      />

      {seg === 'Friends' && (
        <>
          {friends.length === 0 ? (
            <div className="center">
              <h3>
                No Friends Yet
              </h3>
              <p className="small">
                Real friends ni Find lo Add chey - Fake list chupincham.
              </p>
              <button
                className="pill large"
                style={{
                  width: '100%',
                  background: 'linear-gradient(90deg,#ffc247,#ff5a8a)',
                  color: '#fff',
                  padding: 14,
                  marginTop: 14
                }}
                onClick={() => setSeg('Find')}
              >
                Find Real Friends
              </button>
            </div>
          ) : (
            friends
              .filter(f => matchQ(U2(f.id)))
              .map(f => {
                const u = U2(f.id);
                return (
                  <div key={f.id} className="card row-between">
                    <div className="row">
                      <div
                        className="av"
                        style={{ background: `hsl(${u.hue} 55% 42%)` }}
                      >
                        {u.photo ? (
                          <img src={u.photo} alt="" />
                        ) : (
                          (u.name || 'U')[0]
                        )}
                      </div>
                      <div>
                        <b>
                          {u.name}
                        </b>
                        <div className="small">
                          @{u.username}
                        </div>
                      </div>
                    </div>

                    <button
                      className="pill"
                      style={{
                        background: 'rgba(255,90,90,0.12)',
                        color: '#ff5a5a'
                      }}
                      onClick={async () => {
                        if (window.confirm(`Remove ${u.name}?`)) {
                          if (f.reqId) {
                            await remove(ref(db, `friend_requests/${f.reqId}`));
                          }
                        }
                      }}
                    >
                      Remove
                    </button>
                  </div>
                );
              })
          )}
        </>
      )}

      {seg === 'Requests' && (
        <>
          <div className="section-caption">
            Received
          </div>

          {reqIn.length === 0 ? (
            <p className="small">
              No received requests
            </p>
          ) : (
            reqIn.map(r => {
              const u = U2(r.fromId);
              return (
                <div key={r.id} className="card row-between">
                  <div className="row">
                    <div
                      className="av"
                      style={{ background: `hsl(${u.hue} 55% 42%)` }}
                    >
                      {(u.name || r.fromUsername || 'U')[0]}
                    </div>
                    <div>
                      <b>
                        {u.name !== 'User' ? u.name : r.fromUsername}
                      </b>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="pill"
                      style={{ background: '#ffc247', color: '#111' }}
                      onClick={async () => {
                        await update(ref(db, `friend_requests/${r.id}`), {
                          status: 'accepted'
                        });
                      }}
                    >
                      Accept
                    </button>
                    <button
                      className="pill"
                      onClick={async () => {
                        await update(ref(db, `friend_requests/${r.id}`), {
                          status: 'rejected'
                        });
                      }}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              );
            })
          )}

          <div className="section-caption" style={{ marginTop: 12 }}>
            Sent
          </div>

          {reqOut.length === 0 ? (
            <p className="small">
              No sent requests
            </p>
          ) : (
            reqOut.map(r => (
              <div key={r.id} className="card row-between">
                <b>
                  {r.toUsername}
                </b>
                <button
                  className="pill"
                  onClick={async () => {
                    await remove(ref(db, `friend_requests/${r.id}`));
                  }}
                >
                  Cancel
                </button>
              </div>
            ))
          )}
        </>
      )}

      {seg === 'Find' && (
        <>
          <div className="section-caption">
            Real users - Firebase nunchi
          </div>

          {suggested.length === 0 ? (
            <p className="small center">
              No users yet. Friend account tho login chesi chudu.
            </p>
          ) : (
            suggested
              .filter(matchQ)
              .map(u => (
                <div key={u.id} className="card row-between">
                  <div className="row">
                    <div
                      className="av"
                      style={{ background: `hsl(${u.hue} 55% 42%)` }}
                    >
                      {u.photo ? (
                        <img src={u.photo} alt="" />
                      ) : (
                        (u.name || 'U')[0]
                      )}
                    </div>
                    <div>
                      <b>
                        {u.name}
                      </b>
                      <div className="small">
                        @{u.username}
                      </div>
                    </div>
                  </div>

                  <button
                    className="pill"
                    style={{ background: '#ffc247', color: '#111' }}
                    onClick={() => sendReq(u)}
                    disabled={sending === u.id}
                  >
                    {sending === u.id ? 'Sending...' : 'Add'}
                  </button>
                </div>
              ))
          )}
        </>
      )}
    </>
  );
}

function ProfileTab({ user, profile, friends, posts, stories, showToast, db, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, exportState, onOpenSettings }) {
  const [seg, setSeg] = useState('Photos');
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState(profile?.name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [isPublic, setIsPublic] = useState(true);

  const friendIds = (friends || []).map(
    f => (typeof f === 'string' ? f : f.id)
  );

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setBio(profile.bio || '');
      if (typeof profile.isPublic === 'boolean') {
        setIsPublic(profile.isPublic);
      }
    }
  }, [profile]);

  const myPosts = posts.filter(p => p.userId === user.uid);

  const myPhotos = myPosts.filter(
    p => p.type === 'REAL' || p.type === 'photo'
  );

  const myReels = myPosts.filter(
    p => p.type === 'REEL' || p.type === 'reel'
  );

  const myStories = stories.filter(s => s.userId === user.uid);

  const saveProfile = async () => {
    if (!name.trim()) return;
    await update(ref(db, `users/${user.uid}`), {
      name: name.trim(),
      bio: bio.trim()
    });
    setEdit(false);
    showToast('Saved', 'Profile updated');
  };

  const deletePost = async (p) => {
    if (!window.confirm('Delete this Post?')) return;
    await remove(ref(db, `posts/${p.id}`));
  };

  const deleteStory = async (s) => {
    if (!window.confirm('Delete this Story?')) return;
    await remove(ref(db, `stories/${s.id}`));
  };

  return (
    <>
      <div className="topbar">
        <b className="screen-title">
          Profile
        </b>
        <button
          className="iconbtn"
          style={{ fontSize: 20, fontWeight: 800 }}
          onClick={onOpenSettings}
        >
          ☰
        </button>
      </div>

      <div className="center" style={{ padding: '10px 10px 16px' }}>
        <div
          className="av lg"
          style={{ background: 'hsl(20 55% 42%)', margin: '0 auto' }}
        >
          {profile?.photo ? (
            <img src={profile.photo} alt="" />
          ) : (
            (profile?.username?.slice(0, 2).toUpperCase() || 'AR')
          )}
        </div>

        {edit ? (
          <>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Full name"
              style={{ margin: '12px 0 8px' }}
            />
            <input
              value={bio}
              onChange={e => setBio(e.target.value)}
              placeholder="Bio"
            />

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="pill"
                style={{
                  flex: 1,
                  background: '#ffc247',
                  color: '#111',
                  marginTop: 8
                }}
                onClick={saveProfile}
              >
                Save
              </button>
              <button
                className="pill"
                style={{ flex: 1, marginTop: 8 }}
                onClick={() => setEdit(false)}
              >
                Cancel
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 style={{ marginTop: 14 }}>
              {profile?.name || 'Your Name'}
            </h2>

            <p className="small">
              @{safeName(profile)} • {isPublic ? 'Public' : 'Private'}
            </p>

            <p style={{ margin: '12px 0' }}>
              {profile?.bio || 'Catching the unfiltered bits.'}
            </p>

            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                gap: 36,
                margin: '14px 0'
              }}
            >
              <div>
                <div className="stat-num">
                  {friendIds.length}
                </div>
                <div className="stat-label">
                  Friends
                </div>
              </div>
              <div>
                <div className="stat-num">
                  {myPhotos.length}
                </div>
                <div className="stat-label">
                  Photos
                </div>
              </div>
              <div>
                <div className="stat-num">
                  {myReels.length}
                </div>
                <div className="stat-label">
                  Clips
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                gap: 8,
                justifyContent: 'center',
                flexWrap: 'wrap'
              }}
            >
              <button className="pill" onClick={() => setEdit(true)}>
                Edit profile
              </button>
              <button
                className="pill"
                style={{ background: '#fff', color: '#111' }}
                onClick={() => setSeg('Recaps')}
              >
                Daily Recap
              </button>
            </div>
          </>
        )}
      </div>

      <div className="seg2">
        {['Photos', 'Clips', 'Story archive', 'Recaps'].map(s => (
          <button
            key={s}
            className={seg === s ? 'on' : ''}
            onClick={() => setSeg(s)}
          >
            {s}
          </button>
        ))}
      </div>

      {seg === 'Photos' && (
        <>
          {myPhotos.length === 0 ? (
            <p className="small center">
              No photos yet. Capture lo Photo theesi Post chey - Real photo vasthundi.
            </p>
          ) : (
            <div className="grid3">
              {myPhotos.map(p => (
                <div key={p.id} className="cell">
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      background: hue(p.hue || 20)
                    }}
                  >
                    {isImgUrl(p.media) ? (
                      <img
                        src={p.media}
                        alt="real"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover'
                        }}
                      />
                    ) : null}
                  </div>
                  <button
                    style={{
                      position: 'absolute',
                      top: 4,
                      right: 4,
                      background: 'rgba(0,0,0,.6)',
                      color: '#fff',
                      borderRadius: '50%',
                      width: 26,
                      height: 26
                    }}
                    onClick={() => deletePost(p)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {seg === 'Clips' && (
        <>
          {myReels.length === 0 ? (
            <p className="small center">
              No clips yet. Capture lo Clip record chesi Post chey.
            </p>
          ) : (
            <div className="grid3">
              {myReels.map(p => (
                <div key={p.id} className="cell tall">
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      background: hue(p.hue || 210)
                    }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    ▶
                  </span>
                  <button
                    style={{
                      position: 'absolute',
                      top: 4,
                      right: 4,
                      background: 'rgba(0,0,0,.6)',
                      color: '#fff',
                      borderRadius: '50%',
                      width: 26,
                      height: 26
                    }}
                    onClick={() => deletePost(p)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {seg === 'Story archive' && (
        <>
          {myStories.length === 0 ? (
            <p className="small center">
              No stories yet.
            </p>
          ) : (
            myStories.map(s => (
              <div key={s.id} className="card row-between">
                <div className="row">
                  <div
                    style={{
                      width: 48,
                      height: 64,
                      borderRadius: 12,
                      background: hue(s.hue || 20),
                      overflow: 'hidden'
                    }}
                  >
                    {isDataUrl(s.media) ? (
                      <img
                        src={s.media}
                        alt=""
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover'
                        }}
                      />
                    ) : null}
                  </div>
                  <div>
                    <b>
                      Story
                    </b>
                    <div className="timeline-caption">
                      {timeAgo(s.createdAt)} ago
                    </div>
                  </div>
                </div>

                <button
                  className="pill"
                  style={{
                    background: 'rgba(255,90,90,0.12)',
                    color: '#ff5a5a'
                  }}
                  onClick={() => deleteStory(s)}
                >
                  Del
                </button>
              </div>
            ))
          )}
        </>
      )}

      {seg === 'Recaps' && (
        <>
          <div
            className="card"
            style={{ borderTop: '3px solid #ff5a8a' }}
          >
            <b>
              Recap Video - Real Moments Only
            </b>
            <p className="small" style={{ marginTop: 6 }}>
              Nee real posts + stories nunchi matrame video vasthundi. Fake moments levu.
            </p>

            <button
              className="pill large"
              style={{
                width: '100%',
                marginTop: 10,
                        background: '#ff5a8a',
                color: '#fff'
              }}
              onClick={() => {
                const today = new Date();
                const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                const r = getRecapFor(user.uid, key);
                if (!r.moments.length) {
                  showToast('No moments today', 'Post chesi try chey');
                  return;
                }
                onExport(r.moments, key);
              }}
            >
              Export Today&apos;s Recap
            </button>

            {exportState?.url && (
              <video
                controls
                src={exportState.url}
                style={{
                  width: '100%',
                  borderRadius: 12,
                  marginTop: 10
                }}
              />
            )}
          </div>

          <ProfileRecapSingle
            user={user}
            profile={profile}
            getRecapFor={getRecapFor}
            getAllRecapDates={getAllRecapDates}
            formatRecapDate={formatRecapDate}
            setRecapView={setRecapView}
            onExport={onExport}
            showToast={showToast}
            db={db}
          />
        </>
      )}
    </>
  );
}

function PostCard({ p, user, profile, U, db, showToast, posts, onOpenMenu }) {
  const [comments, setComments] = useState([]);
  const [showComments, setShowComments] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editCaption, setEditCaption] = useState(p.caption || '');
  const [showShare, setShowShare] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [myReaction, setMyReaction] = useState('');
  const [reactionCounts, setReactionCounts] = useState({});
  const [likeCount, setLikeCount] = useState(0);
  const [viewUser, setViewUser] = useState(null);

  const u = U(p.userId);
  const isMe = p.userId === user.uid;

  useEffect(() => {
    const off1 = onValue(ref(db, `posts/${p.id}/likes`), s => {
      const v = s.val() || {};
      setLikeCount(Object.keys(v).length);
    });

    const off2 = onValue(ref(db, `posts/${p.id}/comments`), s => {
      const v = s.val() || {};
      setComments(
        Object.entries(v).map(([id, c]) => ({ id, ...c }))
      );
    });

    return () => {
      off1();
      off2();
    };
  }, [p.id, db]);

  useEffect(() => {
    return onValue(ref(db, `posts/${p.id}/reactions`), s => {
      const v = s.val() || {};
      const counts = {};

      Object.values(v).forEach(r => {
        counts[r] = (counts[r] || 0) + 1;
      });

      setReactionCounts(counts);
      setMyReaction(v[user.uid] || '');
    });
  }, [p.id, user.uid, db]);

  const react = async (emoji) => {
    if (myReaction === emoji) {
      await remove(ref(db, `posts/${p.id}/reactions/${user.uid}`));
    } else {
      await set(ref(db, `posts/${p.id}/reactions/${user.uid}`), emoji);
    }
    setShowReactions(false);
  };

  const saveEdit = async () => {
    if (!editCaption.trim()) return;
    await update(ref(db, `posts/${p.id}`), {
      caption: editCaption.trim()
    });
    setEditMode(false);
  };

  const deletePost = async () => {
    if (!window.confirm('Delete this post?')) return;
    await remove(ref(db, `posts/${p.id}`));
  };

  const isVideo = p.type === 'reel' || p.type === 'REEL';
  const isImageMedia = isImgUrl(p.media);

  const realTotal =
    likeCount +
    Object.values(reactionCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="card">
      <div className="row-between">
        <div className="row">
          <div
            className="av"
            style={{
              background: `hsl(${u.hue} 55% 42%)`,
              cursor: 'pointer'
            }}
            onClick={() => setViewUser(p.userId)}
          >
            {u.photo ? (
              <img src={u.photo} alt="" />
            ) : (
              (u.name || 'U')[0]
            )}
          </div>

          <div>
            <b
              style={{ cursor: 'pointer' }}
              onClick={() => setViewUser(p.userId)}
            >
              {u.name}
            </b>
            <div className="small">
              {timeAgo(p.createdAt)} ago • @{u.username}
            </div>
          </div>
        </div>

        <button
          className="iconbtn"
          onClick={() => {
            if (onOpenMenu) {
              onOpenMenu();
            } else {
              setShowMenu(!showMenu);
            }
          }}
        >
          ...
        </button>
      </div>

      {showMenu && (
        <div className="card" style={{ marginTop: 10, padding: 8 }}>
          {isMe ? (
            <>
              <button
                className="pill"
                style={{ width: '100%', marginBottom: 6 }}
                onClick={() => {
                  setEditCaption(p.caption || '');
                  setEditMode(true);
                  setShowMenu(false);
                }}
              >
                Edit Post
              </button>
              <button
                className="pill"
                style={{
                  width: '100%',
                  background: 'rgba(255,90,90,0.12)',
                  color: '#ff5a5a'
                }}
                onClick={deletePost}
              >
                Delete Post
              </button>
            </>
          ) : (
            <button
              className="pill"
              style={{ width: '100%' }}
              onClick={() => setShowMenu(false)}
            >
              Report
            </button>
          )}
        </div>
      )}

      <div className="bereal-wrap">
        {isVideo ? (
          <video
            controls
            src={p.media}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover'
            }}
          />
        ) : isImageMedia ? (
          <img src={p.media} alt="real" />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              background: hue(p.hue || 100)
            }}
          />
        )}

        <div className="bereal-mini">
          {isImageMedia ? (
            <img src={p.media} alt="" />
          ) : null}
        </div>

        <span className={isVideo ? 'tag clip' : 'tag'}>
          {isVideo ? 'CLIP' : 'PHOTO'}
        </span>
      </div>

      {editMode ? (
        <>
          <input
            value={editCaption}
            onChange={e => setEditCaption(e.target.value)}
            style={{ marginTop: 8 }}
          />

          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
            <button
              className="pill"
              style={{ flex: 1, background: '#ffc247', color: '#111' }}
              onClick={saveEdit}
            >
              Save
            </button>
            <button
              className="pill"
              style={{ flex: 1 }}
              onClick={() => setEditMode(false)}
            >
              Cancel
            </button>
          </div>
        </>
      ) : (
        <p style={{ marginTop: 8 }}>
          {p.caption}
        </p>
      )}

      <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <button
            className="act"
            style={{
              width: '100%',
              background: myReaction ? '#ffc247' : '#1a1a1a',
              color: myReaction ? '#111' : '#fff'
            }}
            onClick={() => setShowReactions(!showReactions)}
          >
            {myReaction || '♡'} {realTotal}
          </button>

          {showReactions && (
            <div
              style={{
                position: 'absolute',
                bottom: 46,
                left: 0,
                background: '#2a2a31',
                borderRadius: 99,
                padding: '10px 12px',
                display: 'flex',
                gap: 12,
                fontSize: 26,
                zIndex: 20
              }}
            >
              {['❤️', '🔥', '😂', '😮', '😢', '👏'].map(e => (
                <span
                  key={e}
                  style={{ cursor: 'pointer' }}
                  onClick={() => react(e)}
                >
                  {e}
                </span>
              ))}
            </div>
          )}
        </div>

        <button
          className="pill"
          style={{ flex: 1 }}
          onClick={() => setShowComments(!showComments)}
        >
          💬 {comments.length}
        </button>

        <button
          className="pill"
          style={{ flex: 1, background: '#ffc247', color: '#111' }}
          onClick={() => setShowShare(true)}
        >
          Share
        </button>
      </div>

      {showComments && (
        <div
          style={{
            marginTop: 12,
            borderTop: '1px solid #222',
            paddingTop: 10
          }}
        >
          <NestedComments
            postId={p.id}
            user={user}
            profile={profile}
            db={db}
          />
        </div>
      )}

      {showShare && (
        <ShareSheet
          item={p}
          type={isVideo ? 'clip' : 'post'}
          user={user}
          profile={profile}
          db={db}
          onClose={() => setShowShare(false)}
          showToast={showToast}
        />
      )}

      {viewUser && (
        <UserProfileSheet
          userId={viewUser}
          U={U}
          posts={posts || []}
          onClose={() => setViewUser(null)}
          user={user}
          profile={profile}
          showToast={showToast}
        />
      )}
    </div>
  );
}

function ProfileRecapSingle({ user, profile, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, showToast, db }) {
  const [selectedDate, setSelectedDate] = useState(() => {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  });

  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [comments, setComments] = useState([]);
  const [comment, setComment] = useState('');
  const [visibility, setVisibility] = useState('friends');
  const [editMode, setEditMode] = useState(false);
  const [editTitle, setEditTitle] = useState('My REAL Day');
  const [isDeleted, setIsDeleted] = useState(false);

  const dates = getAllRecapDates(user.uid);
  const recap = getRecapFor(user.uid, selectedDate);
  const { label, tag } = formatRecapDate(selectedDate);
  const key = `${user.uid}_${selectedDate}`;

  useEffect(() => {
    setEditMode(false);
    setIsDeleted(false);

    return onValue(ref(db, `recaps/${key}`), s => {
      const v = s.val() || {};
      if (v.deleted) setIsDeleted(true);
      if (v.title) setEditTitle(v.title);
      if (v.visibility) setVisibility(v.visibility);
    });
  }, [selectedDate, db, key]);

  useEffect(() => {
    const off1 = onValue(ref(db, `recaps/${key}/likes`), s => {
      const v = s.val() || {};
      setLikeCount(Object.keys(v).length);
      setLiked(!!v[user.uid]);
    });

    const off3 = onValue(ref(db, `recaps/${key}/comments`), s => {
      const v = s.val() || {};
      setComments(
        Object.entries(v).map(([id, c]) => ({ id, ...c }))
      );
    });

    return () => {
      off1();
      off3();
    };
  }, [selectedDate, user.uid, db, key]);

  const toggleLike = async () => {
    if (liked) {
      await remove(ref(db, `recaps/${key}/likes/${user.uid}`));
    } else {
      await set(ref(db, `recaps/${key}/likes/${user.uid}`), true);
    }
  };

  const sendComment = async () => {
    if (!comment.trim()) return;

    await push(ref(db, `recaps/${key}/comments`), {
      userId: safeUid(user),
      username: safeName(profile),
      text: comment.trim(),
      createdAt: new Date().toISOString()
    });

    setComment('');
  };

  const deleteRecap = async () => {
    if (!window.confirm('Delete this Recap? Original posts will NOT be deleted.')) {
      return;
    }
    await update(ref(db, `recaps/${key}`), { deleted: true });
    setIsDeleted(true);
  };

  const restoreRecap = async () => {
    await update(ref(db, `recaps/${key}`), { deleted: false });
    setIsDeleted(false);
  };

  const saveTitle = async () => {
    if (!editTitle.trim()) return;
    await update(ref(db, `recaps/${key}`), {
      title: editTitle.trim()
    });
    setEditMode(false);
  };

  if (isDeleted) {
    return (
      <div className="card center">
        <h3>
          Recap Deleted
        </h3>
        <button
          className="pill"
          style={{ marginTop: 10, background: '#ffc247', color: '#111' }}
          onClick={restoreRecap}
        >
          Restore Recap
        </button>
      </div>
    );
  }

  return (
    <>
      <div
        className="card"
        style={{ borderTop: '3px solid #ffc247' }}
      >
        <div className="row-between">
          <b>
            My Recap
          </b>
          <span className="tag" style={{ position: 'static' }}>
            {tag || 'Past'}
          </span>
        </div>

        <p className="small" style={{ margin: '6px 0' }}>
          Date marchithe aa roju Recap vasthundi - Real moments matrame.
        </p>

        <input
          type="date"
          value={selectedDate}
          onChange={e => setSelectedDate(e.target.value)}
        />

        <div className="chiprow">
          {dates.slice(0, 5).map(d => {
            const f = formatRecapDate(d);
            return (
              <button
                key={d}
                className={`chip ${selectedDate === d ? 'on' : ''}`}
                onClick={() => setSelectedDate(d)}
              >
                {f.tag || d.slice(5)}
              </button>
            );
          })}
        </div>

        {recap.moments.length === 0 ? (
          <p className="small center" style={{ padding: 10 }}>
            No moments on {label}.
          </p>
        ) : (
          <>
            <p>
              <span className="recap-weekday">
                {label}
              </span>
              {' '}• {recap.moments.length} real moments
            </p>

            <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
              {recap.moments.slice(0, 4).map(m => {
                const isImg = isImgUrl(m.media);
                return (
                  <div
                    key={m.id}
                    style={{
                      flex: 1,
                      aspectRatio: '1/1',
                      borderRadius: 12,
                      background: hue(m.hue),
                      overflow: 'hidden'
                    }}
                  >
                    {isImg ? (
                      <img
                        src={m.media}
                        alt=""
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover'
                        }}
                      />
                    ) : (
                      <video
                        src={m.media}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover'
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {editMode ? (
              <>
                <input
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  style={{ marginTop: 10 }}
                />

                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className="pill"
                    style={{
                      flex: 1,
                      marginTop: 8,
                      background: '#ffc247',
                      color: '#111'
                    }}
                    onClick={saveTitle}
                  >
                    Save
                  </button>
                  <button
                    className="pill"
                    style={{ flex: 1, marginTop: 8 }}
                    onClick={() => setEditMode(false)}
                  >
                    Cancel
                  </button>
                </div>
              </>
            ) : (
              <p style={{ marginTop: 10 }}>
                <b>
                  {editTitle}
                </b>{' '}
                <button onClick={() => setEditMode(true)}>
                  Edit
                </button>
              </p>
            )}

            <select
              value={visibility}
              onChange={async e => {
                setVisibility(e.target.value);
                await update(ref(db, `recaps/${key}`), {
                  visibility: e.target.value
                });
              }}
              style={{ marginTop: 8 }}
            >
              <option value="private">
                Private - Only Me
              </option>
              <option value="friends">
                Friends Only
              </option>
              <option value="public">
                Public
              </option>
            </select>

            <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
              <button
                className="act"
                style={{
                  flex: 1,
                  background: liked ? '#ff5a8a' : '#1a1a1a',
                  color: '#fff'
                }}
                onClick={toggleLike}
              >
                {liked ? 'Liked' : 'Like'} {likeCount}
              </button>
              <button className="pill" style={{ flex: 1 }}>
                Comments {comments.length}
              </button>
            </div>

            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <button
                className="pill"
                style={{ flex: 1 }}
                onClick={() =>
                  setRecapView({ dateKey: selectedDate, userId: user.uid })
                }
              >
                View Full
              </button>
              <button
                className="pill"
                style={{ flex: 1 }}
                onClick={() => onExport(recap.moments, selectedDate)}
              >
                Export Video
              </button>
            </div>

            <button
              className="pill"
              style={{
                width: '100%',
                marginTop: 6,
                background: 'rgba(255,90,90,0.12)',
                color: '#ff5a5a'
              }}
              onClick={deleteRecap}
            >
              Delete Recap
            </button>
          </>
        )}
      </div>

      <div className="card">
        <b>
          Comments ({comments.length})
        </b>

        {comments.map(c => (
          <div key={c.id} style={{ marginTop: 8 }}>
            <b>
              {c.username}
            </b>
            {' '}- {c.text}
          </div>
        ))}

        <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
          <input
            placeholder="Add comment..."
            value={comment}
            onChange={e => setComment(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && sendComment()}
          />
          <button className="pill" onClick={sendComment}>
            Send
          </button>
        </div>
      </div>
    </>
  );
    }

async function exportRecapVideo(moments, opts, onProgress) {
  if (!moments || !moments.length) {
    throw new Error('No moments to export');
  }

  const {
    durationPer = 3,
    title = 'My REAL Day',
    watermark = true
  } = opts || {};

  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 1280;

  const ctx = canvas.getContext('2d');

  const loadImg = (src) => new Promise(res => {
    if (!isImgUrl(src)) {
      res(null);
      return;
    }
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });

  const loadVideo = (src) => new Promise(res => {
    if (!isVidUrl(src)) {
      res(null);
      return;
    }
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.onloadeddata = () => res(v);
    v.onerror = () => res(null);
    v.src = src;
  });

  const imgs = await Promise.all(
    moments.map(m => loadImg(m.media))
  );

  const vids = await Promise.all(
    moments.map(m => loadVideo(m.media))
  );

  const stream = canvas.captureStream(30);

  let rec = null;

  const tryTypes = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4'
  ];

  let picked = '';

  for (const t of tryTypes) {
    if (window.MediaRecorder && MediaRecorder.isTypeSupported(t)) {
      picked = t;
      break;
    }
  }

  try {
    rec = picked
      ? new MediaRecorder(stream, {
          mimeType: picked,
          videoBitsPerSecond: 5000000
        })
      : new MediaRecorder(stream);
  } catch (e) {
    rec = new MediaRecorder(stream);
  }

  const chunks = [];

  rec.ondataavailable = e => {
    if (e.data.size) chunks.push(e.data);
  };

  const done = new Promise(res => {
    rec.onstop = res;
  });

  rec.start();

  const totalFrames = moments.length * durationPer * 30 + 90;

  const drawFrame = (frame) => {
    ctx.fillStyle = '#101114';
    ctx.fillRect(0, 0, 720, 1280);

    if (frame < 45) {
      ctx.fillStyle = '#ffc247';
      ctx.font = '800 64px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('REAL.', 360, 560);

      ctx.fillStyle = '#fff';
      ctx.font = '600 28px "Bricolage Grotesque", sans-serif';
      ctx.fillText(title, 360, 620);
    } else if (frame >= totalFrames - 45) {
      ctx.fillStyle = '#ffc247';
      ctx.font = '800 48px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(watermark ? 'Made on REAL.' : 'REAL.', 360, 640);
    } else {
      const idx = Math.min(
        Math.floor((frame - 45) / (durationPer * 30)),
        moments.length - 1
      );

      const m = moments[idx] || {};
      const im = imgs[idx];
      const vd = vids[idx];

      if (vd) {
        try {
          if (vd.paused) vd.play().catch(() => {});
        } catch (e) {}

        const scale = Math.max(
          720 / (vd.videoWidth || 720),
          1280 / (vd.videoHeight || 1280)
        );

        const w = (vd.videoWidth || 720) * scale;
        const h = (vd.videoHeight || 1280) * scale;

        ctx.drawImage(vd, (720 - w) / 2, (1280 - h) / 2, w, h);
      } else if (im) {
        const scale = Math.max(720 / im.width, 1280 / im.height);
        const w = im.width * scale;
        const h = im.height * scale;
        ctx.drawImage(im, (720 - w) / 2, (1280 - h) / 2, w, h);
      }

      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.fillRect(0, 1080, 720, 200);

      ctx.fillStyle = '#fff';
      ctx.font = '600 26px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText((m.type || '').toUpperCase(), 30, 1130);
    }

    if (onProgress) {
      onProgress(Math.round((frame / totalFrames) * 100));
    }
  };

  try {
    for (let f = 0; f < totalFrames; f++) {
      drawFrame(f);
      await new Promise(r => setTimeout(r, 1000 / 30));
    }
  } finally {
    try {
      if (rec.state !== 'inactive') rec.stop();
    } catch (e) {}

    vids.forEach(v => {
      if (v) {
        try {
          v.pause();
          v.src = '';
        } catch (e) {}
      }
    });
  }

  await done;

  const outType =
    picked && picked.includes('mp4') ? 'video/mp4' : 'video/webm';

  return new Blob(chunks, { type: outType });
}

function ClipsTab({ user, profile, posts, U, db, showToast, setTab }) {
  const [activeId, setActiveId] = useState(null);
  const [paused, setPaused] = useState({});
  const [likedMap, setLikedMap] = useState({});
  const [savedMap, setSavedMap] = useState({});
  const [muted, setMuted] = useState(false);
  const [showCommentsFor, setShowCommentsFor] = useState(null);
  const [showShareClip, setShowShareClip] = useState(null);
  const [countsMap, setCountsMap] = useState({});
  const [viewUser, setViewUser] = useState(null);

  const wrapRef = useRef(null);
  const videoRefs = useRef({});

  const clips = (posts || [])
    .filter(p => (p.type === 'REEL' || p.type === 'reel') && p.media)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const obs = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          setActiveId(en.target.dataset.id);

          const pid = en.target.dataset.id;

          if (pid) {
            push(
              ref(db, `posts/${pid}/views`),
              {
                viewer: safeUid(user),
                at: new Date().toISOString()
              }
            ).catch(() => {});
          }
        }
      });
    }, { root: wrap, threshold: 0.6 });

    wrap.querySelectorAll('.clipSec').forEach(el => obs.observe(el));

    return () => obs.disconnect();
  }, [clips.length]);

  useEffect(() => {
    Object.entries(videoRefs.current).forEach(([id, v]) => {
      if (!v) return;

      if (id === activeId && !paused[id]) {
        v.play().catch(() => {});
      } else {
        v.pause();
      }

      v.muted = muted;
    });
  }, [activeId, paused, muted]);

  useEffect(() => {
    const offs = clips.slice(0, 12).map(p => {
      const o1 = onValue(ref(db, `posts/${p.id}/comments`), s => {
        const v = s.val() || {};
        setCountsMap(prev => ({
          ...prev,
          [p.id]: {
            ...(prev[p.id] || {}),
            comments: Object.keys(v).length
          }
        }));
      });

      const o2 = onValue(ref(db, `posts/${p.id}/views`), s => {
        const v = s.val() || {};
        setCountsMap(prev => ({
          ...prev,
          [p.id]: {
            ...(prev[p.id] || {}),
            views: Object.keys(v).length
          }
        }));
      });

      const o3 = onValue(ref(db, `posts/${p.id}/likes`), s => {
        const v = s.val() || {};
        setCountsMap(prev => ({
          ...prev,
          [p.id]: {
            ...(prev[p.id] || {}),
            likes: Object.keys(v).length
          }
        }));
      });

      const o4 = onValue(ref(db, `posts/${p.id}/saves`), s => {
        const v = s.val() || {};
        setCountsMap(prev => ({
          ...prev,
          [p.id]: {
            ...(prev[p.id] || {}),
            saves: Object.keys(v).length
          }
        }));
      });

      const o5 = onValue(ref(db, `posts/${p.id}/reposts`), s => {
        const v = s.val() || {};
        setCountsMap(prev => ({
          ...prev,
          [p.id]: {
            ...(prev[p.id] || {}),
            reposts: Object.keys(v).length
          }
        }));
      });

      return () => {
        o1();
        o2();
        o3();
        o4();
        o5();
      };
    });

    return () => offs.forEach(o => o && o());
  }, [clips.length]);

  const togglePause = (id) => {
    setPaused(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleLike = async (p) => {
    const isLiked = !!likedMap[p.id];
    setLikedMap(prev => ({ ...prev, [p.id]: !isLiked }));

    try {
      if (isLiked) {
        await remove(ref(db, `posts/${p.id}/likes/${user.uid}`));
      } else {
        await set(ref(db, `posts/${p.id}/likes/${user.uid}`), true);
      }
    } catch (e) {}
  };

  const toggleSave = async (p) => {
    const isSaved = !!savedMap[p.id];
    setSavedMap(prev => ({ ...prev, [p.id]: !isSaved }));

    try {
      if (isSaved) {
        await remove(ref(db, `posts/${p.id}/saves/${user.uid}`));
      } else {
        await set(ref(db, `posts/${p.id}/saves/${user.uid}`), true);
      }
    } catch (e) {}

    showToast(isSaved ? 'Removed from Saved' : 'Saved!', '');
  };

  const doRepost = async (p) => {
    try {
      await push(ref(db, `posts/${p.id}/reposts`), {
        userId: safeUid(user),
        createdAt: new Date().toISOString()
      });
      showToast('Reposted!', '');
    } catch (e) {}
  };

  if (!clips.length) {
    return (
      <>
        <div className="topbar">
          <div className="logo-premium">
            REAL
            <span>
              .
            </span>
          </div>
          <b>
            Clips
          </b>
        </div>

        <div className="center" style={{ padding: 40 }}>
          <h2>
            No Live Clips Yet
          </h2>
          <p className="small">
            Real clip record chesi post cheste - Ikkada vasthundi. Fake clip chupincham.
          </p>
          <button
            className="pill large"
            style={{
              background: '#ff5a8a',
              color: '#fff',
              marginTop: 14,
              padding: 12
            }}
            onClick={() => setTab('capture')}
          >
            Record a Clip
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="clipsWrap" ref={wrapRef}>
        {clips.map(p => {
          const u = U(p.userId);
          const isPaused = !!paused[p.id];
          const isLiked = !!likedMap[p.id];
          const isSaved = !!savedMap[p.id];
          const isVid = isVidUrl(p.media);
          const c = countsMap[p.id] || {};

          return (
            <section
              key={p.id}
              data-id={p.id}
              className="clipSec"
              onClick={() => togglePause(p.id)}
              style={{ background: '#000', position: 'relative' }}
            >
              {isVid ? (
                <video
                  ref={el => {
                    if (el) videoRefs.current[p.id] = el;
                  }}
                  src={p.media}
                  loop
                  playsInline
                  muted={muted}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    background: '#000'
                  }}
                />
              ) : (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: hue(p.hue || 200)
                  }}
                />
              )}

              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(transparent 55%, rgba(0,0,0,.75) 100%)',
                  pointerEvents: 'none'
                }}
              />

              {isPaused && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 64,
                    color: '#fff'
                  }}
                >
                  ▶
                </div>
              )}

              <div className="clips-overlay-top">
                <div className="clips-overlay-title">
                  REAL CLIPS
                </div>
                <div className="captured-live-pill">
                  <span className="live-dot" />
                  Captured live
                </div>
              </div>

              <div
                className="clip-rail"
                onClick={e => e.stopPropagation()}
              >
                <div
                  className="clip-rail-avatar"
                  style={{
                    background: `hsl(${u.hue} 55% 42%)`,
                    cursor: 'pointer'
                  }}
                  onClick={() => setViewUser(p.userId)}
                >
                  {u.photo ? (
                    <img src={u.photo} alt="" />
                  ) : (
                    (u.name || 'M').slice(0, 2).toUpperCase()
                  )}
                </div>

                <button
                  className="clip-rail-btn"
                  onClick={() => toggleLike(p)}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="32"
                    height="32"
                    fill={isLiked ? '#ff5a5a' : 'none'}
                    stroke={isLiked ? '#ff5a5a' : '#fff'}
                    strokeWidth="1.8"
                  >
                    <path d="M12 20.5 C6 16.5 3 13.2 3 9.5 C3 6.2 5.5 4 8 4 C9.8 4 11.2 5 12 6.5 C12.8 5 14.2 4 16 4 C18.5 4 21 6.2 21 9.5 C21 13.2 18 16.5 12 20.5 Z" />
                  </svg>
                  <span>
                    {fmtNum(c.likes || 0)}
                  </span>
                </button>

                <button
                  className="clip-rail-btn"
                  onClick={() =>
                    setShowCommentsFor(
                      showCommentsFor === p.id ? null : p.id
                    )
                  }
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="32"
                    height="32"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="1.8"
                  >
                    <path d="M3 4 H21 V16 H8 L3 20 Z" />
                  </svg>
                  <span>
                    {fmtNum(c.comments || 0)}
                  </span>
                </button>

                <button
                  className="clip-rail-btn"
                  onClick={() => setShowShareClip(p)}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="32"
                    height="32"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="1.8"
                  >
                    <path d="M3 11.5 L21 3 L14 21 L11 14 Z" />
                  </svg>
                  <span>
                    Share
                  </span>
                </button>

                <button
                  className="clip-rail-btn"
                  onClick={() => toggleSave(p)}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="32"
                    height="32"
                    fill={isSaved ? '#ffc247' : 'none'}
                    stroke={isSaved ? '#ffc247' : '#fff'}
                    strokeWidth="1.8"
                  >
                    <path d="M6 3 H18 V21 L12 16.5 L6 21 Z" />
                  </svg>
                  <span>
                    {fmtNum(c.saves || 0)}
                  </span>
                </button>

                <button
                  className="clip-rail-btn"
                  onClick={() => doRepost(p)}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="32"
                    height="32"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="1.8"
                  >
                    <path d="M4 7 H14 L10 3.5" />
                    <path d="M20 17 H10 L14 20.5" />
                  </svg>
                  <span>
                    {fmtNum(c.reposts || 0)}
                  </span>
                </button>

                <div
                  className="clip-rail-btn"
                  style={{ cursor: 'default' }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="32"
                    height="32"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="1.8"
                  >
                    <path d="M2 12 C5 6 9 4 12 4 C15 4 19 6 22 12 C19 18 15 20 12 20 C9 20 5 18 2 12 Z" />
                    <circle cx="12" cy="12" r="3.2" />
                  </svg>
                  <span>
                    {fmtNum(c.views || 0)}
                  </span>
                </div>

                <button
                  className="clip-rail-btn"
                  onClick={() => setMuted(!muted)}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="30"
                    height="30"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="1.8"
                  >
                    <path d="M4 10 V14 H7 L13 19 V5 L7 10 Z" />
                    <path d="M16 8 C17.5 10 17.5 14 16 16" />
                  </svg>
                </button>
              </div>

              <div
                className="clip-bottom"
                onClick={e => e.stopPropagation()}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10
                  }}
                >
                  <b
                    className="clip-username"
                    style={{ cursor: 'pointer' }}
                    onClick={() => setViewUser(p.userId)}
                  >
                    @{u.username}
                  </b>
                  <span className="clip-friends-pill">
                    Friends
                  </span>
                </div>

                {p.caption ? (
                  <p
                    className="clip-caption"
                    style={{ margin: '10px 0 6px' }}
                  >
                    {p.caption}
                  </p>
                ) : null}

                {p.musicName && p.musicName !== 'No Music' && (
                  <div className="row" style={{ marginTop: 8 }}>
                    <span style={{ fontSize: 14 }}>
                      🎵
                    </span>
                    <span className="small" style={{ color: '#fff' }}>
                      {p.musicName}
                    </span>
                    {p.musicUrl && (
                      <audio
                        src={p.musicUrl}
                        loop
                        autoPlay
                        muted={muted}
                        style={{ display: 'none' }}
                      />
                    )}
                  </div>
                )}

                <p className="clip-meta" style={{ margin: 0 }}>
                  {timeAgo(p.createdAt)} ago · 11s
                </p>

                {showCommentsFor === p.id && (
                  <div
                    className="card"
                    style={{ background: '#1c1e24', marginTop: 12 }}
                  >
                    <b>
                      Comments
                    </b>
                    <NestedComments
                      postId={p.id}
                      user={user}
                      profile={profile}
                      db={db}
                    />
                  </div>
                )}
              </div>

              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: 3,
                                   background: 'rgba(255,255,255,0.2)'
                }}
              >
                <div
                  style={{
                    height: '100%',
                    background: '#fff',
                    width: '30%'
                  }}
                />
              </div>
            </section>
          );
        })}

        <section
          className="clipSec"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            textAlign: 'center',
            background: '#101114'
          }}
        >
          <h2>
            You are all caught up.
          </h2>
          <button
            className="pill large"
            style={{
              background: '#ff5a8a',
              color: '#fff',
              marginTop: 14,
              padding: 12
            }}
            onClick={() => setTab('capture')}
          >
            Record a Clip
          </button>
        </section>
      </div>

      {showShareClip && (
        <ShareSheet
          item={showShareClip}
          type="clip"
          user={user}
          profile={profile}
          db={db}
          onClose={() => setShowShareClip(null)}
          showToast={showToast}
        />
      )}

      {viewUser && (
        <UserProfileSheet
          userId={viewUser}
          U={U}
          posts={posts}
          onClose={() => setViewUser(null)}
          user={user}
          profile={profile}
          showToast={showToast}
        />
      )}
    </>
  );
      }
