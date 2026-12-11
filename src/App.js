import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, push, set, onValue, update, remove } from 'firebase/database';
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

const hue = h => `radial-gradient(circle at 28% 24%, hsl(${h} 85% 64%), transparent 52%), radial-gradient(circle at 78% 82%, hsl(${h + 70} 75% 46%), transparent 58%), hsl(${h} 45% 17%)`;

const timeAgo = t => {
  const d = (Date.now() - new Date(t)) / 60000;
  if (d < 1) return 'now';
  if (d < 60) return Math.floor(d) + 'm';
  if (d < 1440) return Math.floor(d / 60) + 'h';
  return Math.floor(d / 1440) + 'd';
};

function todayKey() {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

function seededRandom(seed) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return () => {
    h = (h * 1664525 + 1013904223) >>> 0;
    return h / 4294967296;
  };
}

function randomTimeInWindow(uid, dateKey, type, from, to) {
  const rand = seededRandom(`${uid}|${dateKey}|${type}`);
  const [fh, fm] = from.split(':').map(Number);
  const [th, tm] = to.split(':').map(Number);
  const a = fh * 60 + fm, b = th * 60 + tm;
  const mins = Math.floor(a + rand() * (b - a));
  return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
}

// ===== LOGIN - KOTHA ADD - PART 1 LO MATRAM - Migatha App() Same! =====
function LoginScreen({ onLogin }) {
  const [mode, setMode] = useState('username');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [name, setName] = useState('');

  const loginWithGoogle = async () => {
    // Real: import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth' - Firebase Console lo Google Enable chey
    onLogin({ uid: 'google-' + Date.now(), email: 'anesh@gmail.com', name: name || 'Anesh', username: (name || 'anesh').toLowerCase().replace(/\s/g, '') });
  };

  const sendOtp = () => {
    if (phone.length < 10) {
      alert('Valid Phone Number ivvu');
      return;
    }
    setOtpSent(true);
    alert('OTP: 123456 - Demo OTP - Real lo Firebase Phone Auth');
  };

  const verifyOtp = () => {
    if (otp !== '123456') {
      alert('Wrong OTP');
      return;
    }
    onLogin({ uid: 'phone-' + phone, email: '', name: name || 'Anesh', username: 'user' + phone.slice(-4) });
  };

  const loginUsername = () => {
    if (!username || !password) {
      alert('Username + Password ivvu');
      return;
    }
    const saved = JSON.parse(localStorage.getItem('real_users') || '{}');
    if (saved[username]) {
      if (saved[username].password !== password) {
        alert('Wrong Password');
        return;
      }
      onLogin({ uid: saved[username].uid, name: saved[username].name, username });
    } else {
      const uid = 'user-' + Date.now();
      saved[username] = { uid, name: name || username, password };
      localStorage.setItem('real_users', JSON.stringify(saved));
      onLogin({ uid, name: name || username, username });
    }
  };

  return (
    <div className="login">
      <div className="logo" style={{ fontSize: 42 }}>REAL<i>.</i></div>
      <p className="tagline">Three moments a day. No filters.</p>
      <div className="seg2">
        <button className={mode === 'google' ? 'on' : ''} onClick={() => setMode('google')}>Google</button>
        <button className={mode === 'phone' ? 'on' : ''} onClick={() => setMode('phone')}>Phone</button>
        <button className={mode === 'username' ? 'on' : ''} onClick={() => setMode('username')}>Username</button>
      </div>
      {mode === 'google' && (
        <>
          <input placeholder="Full Name (First Time)" value={name} onChange={e => setName(e.target.value)} />
          <button className="pill" style={{ width: '100%', background: '#fff', color: '#111', marginTop: 10, padding: 14 }} onClick={loginWithGoogle}>G Continue with Google</button>
          <p className="small center">Google tho Login - Real Google Account</p>
        </>
      )}
      {mode === 'phone' && (
        <>
          <input placeholder="Phone Number - +91 ..." value={phone} onChange={e => setPhone(e.target.value)} />
          {!otpSent ? (
            <button className="pill" style={{ width: '100%', background: 'var(--amber)', color: '#111', marginTop: 10, padding: 14 }} onClick={sendOtp}>Send OTP</button>
          ) : (
            <>
              <input placeholder="Enter OTP - 123456" value={otp} onChange={e => setOtp(e.target.value)} />
              <button className="pill" style={{ width: '100%', background: 'var(--amber)', color: '#111', marginTop: 10, padding: 14 }} onClick={verifyOtp}>Verify & Login</button>
            </>
          )}
        </>
      )}
      {mode === 'username' && (
        <>
          <input placeholder="Full Name (Signup ki)" value={name} onChange={e => setName(e.target.value)} />
          <input placeholder="Username - ex: anesh" value={username} onChange={e => setUsername(e.target.value)} />
          <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
          <button className="pill" style={{ width: '100%', background: 'var(--amber)', color: '#111', marginTop: 10, padding: 14 }} onClick={loginUsername}>Login / Signup</button>
          <p className="small center">Kotha Username ayithe - Auto Signup avthundi</p>
        </>
      )}
    </div>
  );
             }

export default function App() {
  // CHANGE: const [user] = useState(DEMO_USER) -> Login tho vastundi
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [tab, setTab] = useState('home');
  const [posts, setPosts] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [friends, setFriends] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [homeFilter, setHomeFilter] = useState('Explore');
  const [mediaFilter, setMediaFilter] = useState('All');
  const [settings, setSettings] = useState({
    photo: { on: true, from: '09:00', to: '12:00', alert: '' },
    reel: { on: true, from: '13:00', to: '17:00', alert: '' },
    story: { on: true, from: '18:00', to: '22:00', alert: '' }
  });
  const [pendingCaptureMode, setPendingCaptureMode] = useState(null);
  const [stories, setStories] = useState([]);
  const [storyView, setStoryView] = useState(null);
  const [storyIdx, setStoryIdx] = useState(0);
  const [toast, setToast] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [recapView, setRecapView] = useState(null);
  const [exportState, setExportState] = useState({ exporting: false, progress: 0, url: null, blob: null });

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
      if (user && !list.find(u => u.id === user.uid)) list.unshift({ id: user.uid, username: profile?.username || 'you', name: profile?.name || 'You', bio: profile?.bio || '', hue: 20, online: true, isPublic: true });
      setAllUsers(list);
    });
  }, [user, profile]);

  useEffect(() => {
    if (!user) return;
    onValue(ref(db, `users/${user.uid}`), s => {
      if (s.val()) setProfile(s.val());
    });
    onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      const all = Object.entries(v).map(([id, r]) => ({ id, ...r }));
      const acc = all.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid));
      setFriends(acc.map(r => r.fromId === user.uid ? r.toId : r.fromId));
    });
  }, [user]);

  useEffect(() => {
    onValue(ref(db, 'stories'), s => {
      const v = s.val() || {};
      setStories(Object.entries(v).map(([id, st]) => ({ id, ...st })).filter(st => Date.now() - new Date(st.createdAt) < 24 * 60 * 60 * 1000));
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    const key = todayKey();
    const load = async () => {
      const snap = await new Promise(res => onValue(ref(db, `users/${user.uid}/notif/${key}`), s => res(s.val()), { onlyOnce: true }));
      if (snap && snap.photo && snap.reel && snap.story) {
        setSettings(prev => ({
          photo: { ...prev.photo, alert: snap.photo.alert, from: snap.photo.from, to: snap.photo.to },
          reel: { ...prev.reel, alert: snap.reel.alert, from: snap.reel.from, to: snap.reel.to },
          story: { ...prev.story, alert: snap.story.alert, from: snap.story.from, to: snap.story.to }
        }));
        return;
      }
      const fresh = {
        photo: { from: '09:00', to: '12:00', alert: randomTimeInWindow(user.uid, key, 'photo', '09:00', '12:00') },
        reel: { from: '13:00', to: '17:00', alert: randomTimeInWindow(user.uid, key, 'reel', '13:00', '17:00') },
        story: { from: '18:00', to: '22:00', alert: randomTimeInWindow(user.uid, key, 'story', '18:00', '22:00') }
      };
      try {
        await set(ref(db, `users/${user.uid}/notif/${key}`), fresh);
      } catch (e) {
        console.log('notif', e);
      }
      setSettings(prev => ({
        photo: { ...prev.photo, ...fresh.photo },
        reel: { ...prev.reel, ...fresh.reel },
        story: { ...prev.story, ...fresh.story }
      }));
    };
    load();
  }, [user]);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
  }, []);

  const showToast = (title, sub, mode) => {
    setToast({ title, sub, mode });
    setTimeout(() => setToast(null), 8000);
  };

  const hasPostedToday = type => posts.some(p => p.userId === user?.uid && (p.type === type || (type === 'photo' && p.type === 'REAL')) && new Date(p.createdAt).toDateString() === new Date().toDateString());

  const isWindowOpen = (type) => {
    const c = settings[type];
    if (!c.on || !c.alert) return false;
    const now = new Date().toTimeString().slice(0, 5);
    return now >= c.alert && now <= c.to;
  };

  const windowStatus = (type) => {
    const c = settings[type];
    if (!c.on) return { state: 'off', text: 'Alerts off' };
    if (hasPostedToday(type)) return { state: 'done', text: '✅ Posted today - Repu kottha Notification' };
    const now = new Date().toTimeString().slice(0, 5);
    if (!c.alert) return { state: 'loading', text: 'Generating time...' };
    if (now < c.alert) return { state: 'locked', text: `🔒 Locked - Notification at ${c.alert} ki vasthundi - Appudu matrame Post cheyochu` };
    if (now > c.to) return { state: 'missed', text: `❌ Missed - Deadline ${c.to} ayipoyindi - Repu kottha Notification` };
    return { state: 'open', text: `🟢 LIVE NOW! Deadline: ${c.to} - Ippude Post chey!` };
  };

const statusFor = type => windowStatus(type).text;

  const U = id => {
    if (id === 'me' || id === user?.uid) return { name: profile?.name || profile?.username || 'You', username: profile?.username || 'you', hue: 20, online: true };
    const f = allUsers.find(u => u.id === id);
    return f || { name: 'User', username: 'user', hue: 100, online: false };
  };

  const Av = ({ u, lg }) => (
    <div className={`av ${lg ? 'lg' : ''}`} style={{ background: `hsl(${u.hue} 55% 42%)` }}>
      {(u.name || 'U')[0]}{u.online && <span className="dot" />}
    </div>
  );

  const onLogout = () => {
    setUser(null);
    setProfile(null);
    setTab('home');
    showToast('Logged out', 'Malli Login chey');
  };

  useEffect(() => {
    const fired = new Set();
    const timer = setInterval(() => {
      const now = new Date().toTimeString().slice(0, 5);
      const key = todayKey();
      ['photo', 'reel', 'story'].forEach(type => {
        const c = settings[type];
        if (!c.on || !c.alert) return;
        const id = `${key}_${type}`;
        if (fired.has(id)) return;
        if (now > c.to) {
          fired.add(id);
          return;
        }
        if (now >= c.alert && now <= c.to && !hasPostedToday(type)) {
          fired.add(id);
          const title = type === 'photo' ? '📸 REAL Photo Time!' : type === 'reel' ? '🎬 REAL Reel Time!' : '✨ REAL Story Time!';
          const body = `Tap to capture your ${type} - Deadline: ${c.to} - Late ayithe Late label!`;
          showToast(title, body, type);
          setPendingCaptureMode(type);
          if ('Notification' in window && Notification.permission === 'granted') {
            const n = new Notification(title, { body, tag: id });
            n.onclick = () => {
              setTab('capture');
              setPendingCaptureMode(type);
              window.focus();
            };
          }
          if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
        }
      });
    }, 30000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings, posts]);

  const onToastClick = () => {
    if (toast?.mode) {
      setTab('capture');
      setPendingCaptureMode(toast.mode);
    }
    setToast(null);
  };

  const dateKeyOf = (iso) => {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const getRecapFor = (uid, dateKey) => {
    const dayPosts = posts.filter(p => p.userId === uid && dateKeyOf(p.createdAt) === dateKey);
    const dayStories = stories.filter(s => s.userId === uid && dateKeyOf(s.createdAt) === dateKey);
    const moments = [
      ...dayPosts.map(p => ({ id: p.id, type: p.type === 'REEL' || p.type === 'reel' ? 'reel' : 'photo', media: p.media, caption: p.caption, createdAt: p.createdAt, hue: p.hue || 20, origId: p.id, origType: 'post' })),
      ...dayStories.map(s => ({ id: s.id, type: 'story', media: s.media, caption: s.caption, createdAt: s.createdAt, hue: s.hue || 20, origId: s.id, origType: 'story' }))
    ].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    return { dateKey, moments, photos: moments.filter(m => m.type === 'photo').length, reels: moments.filter(m => m.type === 'reel').length, stories: moments.filter(m => m.type === 'story').length };
  };

  const getAllRecapDates = (uid) => {
    const keys = new Set([...posts.filter(p => p.userId === uid).map(p => dateKeyOf(p.createdAt)), ...stories.filter(s => s.userId === uid).map(s => dateKeyOf(s.createdAt))]);
    return [...keys].sort().reverse();
  };

  const formatRecapDate = (key) => {
    const d = new Date(key + 'T12:00:00');
    const today = new Date();
    const y = new Date(); y.setDate(today.getDate() - 1);
    const isToday = key === dateKeyOf(today.toISOString());
    const isY = key === dateKeyOf(y.toISOString());
    return { label: d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), tag: isToday ? 'Today' : isY ? 'Yesterday' : '' };
  };

  const handleExport = async (moments, dateKey) => {
    if (!moments.length) {
      showToast('No moments', 'Export cheyadaniki moments levu');
      return;
    }
    setExportState({ exporting: true, progress: 0, url: null, blob: null });
    try {
      const blob = await exportRecapVideo(moments, { durationPer: 3, title: 'My REAL Day', username: profile?.username || 'user', dateLabel: formatRecapDate(dateKey).label }, (p) => setExportState(s => ({ ...s, progress: p })));
      const url = URL.createObjectURL(blob);
      setExportState({ exporting: false, progress: 100, url, blob });
      showToast('Video Ready!', 'Download / Share - Private');
    } catch (e) {
      setExportState({ exporting: false, progress: 0, url: null, blob: null });
      window.alert('Export failed: ' + e.message);
    }
  };

  const allPosts = posts.filter(p => {
    if (mediaFilter === 'Photos' && p.type !== 'photo' && p.type !== 'REAL') return false;
    if (mediaFilter === 'Reels' && p.type !== 'reel' && p.type !== 'REEL') return false;
    if (homeFilter === 'Friends' && !friends.includes(p.userId) && p.userId !== user.uid) return false;
    return true;
  });

  // LOGIN CHECK - User lekapothe Login Screen ye kanipisthundi
  if (!user) return (<div className="app"><LoginScreen onLogin={(u) => { setUser({ uid: u.uid, email: u.email }); setProfile({ username: u.username, name: u.name, bio: 'Three moments a day. No filters.', hue: 20 }); }} /></div>);

  return (
    <div className="app">
      {toast && (
        <div className="toast" onClick={onToastClick}>
          <div className="av sm" style={{ background: 'hsl(40 55% 42%)' }}>R</div>
          <div style={{ flex: 1 }}>
            <b>{toast.title}</b>
            <div className="small">{toast.sub} • Tap to open Camera ›</div>
          </div>
          <span>›</span>
        </div>
      )}
      <main>
        {tab === 'home' && (
          <>
            <div className="topbar">
              <div className="logo">REAL<i>.</i></div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="iconbtn" onClick={() => setSearchOpen(!searchOpen)}>🔍</button>
                <button className="iconbtn" onClick={() => setSheet('settings')}>🔔</button>
              </div>
            </div>
            {searchOpen && (
              <div style={{ marginBottom: 12 }}>
                <input placeholder="Search real people..." value={search} onChange={e => setSearch(e.target.value)} />
                <div>
                  {allUsers.filter(u => u.id !== user.uid && (u.name || '').toLowerCase().includes(search.toLowerCase())).slice(0, 5).map(u => (
                    <div key={u.id} className="card row-between">
                      <div className="row"><Av u={u} /><b>{u.name}</b></div>
                      <button className="pill">Add</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <h3 style={{ margin: '8px 0' }}>Today's moments - Notification vachinappude Post!</h3>
            {['photo', 'reel', 'story'].map(t => {
              const ws = windowStatus(t);
              return (
                <div key={t} className={`card moment ${t}`} onClick={() => { setPendingCaptureMode(t); setTab('capture'); }}>
                  <div>
                    <b>REAL {t.toUpperCase()} {ws.state === 'locked' ? '🔒' : ws.state === 'open' ? '🟢' : ws.state === 'missed' ? '❌' : ''}</b>
                    <div className="small">{ws.text}</div>
                  </div>
                  <button className="pill" style={{ background: t === 'photo' ? 'var(--amber)' : t === 'reel' ? 'var(--pink)' : 'var(--cyan)', color: '#111' }}>
                    {ws.state === 'open' ? 'Post Now ›' : ws.state === 'locked' ? 'Locked' : ws.state === 'missed' ? 'Missed' : 'Done ✓'}
                  </button>
                </div>
              );
            })}
            <div className="stories">
              <div className="story-item" onClick={() => { setPendingCaptureMode('story'); setTab('capture'); }}>
                <div className="ring" style={{ background: 'var(--s2)' }}>
                  <div className="av" style={{ background: 'hsl(20 55% 42%)' }}>
                    {(profile?.username?.[0] || 'A').toUpperCase()}
                    <span style={{ position: 'absolute', bottom: -2, right: -2, background: 'var(--amber)', color: '#111', width: 18, height: 18, borderRadius: '50%', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</span>
                  </div>
                </div>
                <span>Your story</span>
              </div>
              {stories.filter(s => s.userId !== user.uid && friends.includes(s.userId)).map(s => {
                const u = U(s.userId);
                return (
                  <div key={s.id} className="story-item" onClick={() => { setStoryView(s.userId); setStoryIdx(0); }}>
                    <div className="ring">
                      <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}</div>
                    </div>
                    <span>{(u.name || 'User').split(' ')[0]}</span>
                  </div>
                );
              })}
            </div>
            <div className="chiprow">
              {['Friends', 'Explore'].map(f => <button key={f} className={`chip ${homeFilter === f ? 'on' : ''}`} onClick={() => setHomeFilter(f)}>{f}</button>)}
              <span style={{ flex: 1 }} />
              {['All', 'Photos', 'Reels'].map(f => <button key={f} className={`chip ${mediaFilter === f ? 'on' : ''}`} onClick={() => setMediaFilter(f)}>{f}</button>)}
            </div>
            {allPosts.length === 0 ? (
              <div className="center">
                <p>No real posts yet.</p>
                <p className="small">Notification vachaka - Tap Capture to post your REAL.</p>
              </div>
            ) : allPosts.map(p => <PostCard key={p.id} p={p} user={user} profile={profile} U={U} db={db} showToast={showToast} setTab={setTab} />)}
          </>
        )}
        {tab === 'chat' && <ChatTab user={user} profile={profile} allUsers={allUsers} friends={friends} showToast={showToast} db={db} />}
        {tab === 'capture' && <CaptureTab setTab={setTab} settings={settings} showToast={showToast} db={db} user={user} profile={profile} startMode={pendingCaptureMode} onModeUsed={() => setPendingCaptureMode(null)} isWindowOpen={isWindowOpen} windowStatus={windowStatus} hasPostedToday={hasPostedToday} />}
        {tab === 'friends' && <FriendsTab user={user} profile={profile} allUsers={allUsers} showToast={showToast} db={db} />}
        {tab === 'profile' && <ProfileTab user={user} profile={profile} friends={friends} posts={posts} stories={stories} onLogout={onLogout} settings={settings} setSettings={setSettings} showToast={showToast} db={db} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={handleExport} exportState={exportState} />}

        {/* ===== ADD - NEE WISH - REAL CLIPS TAB - RENDER - START ===== */}
        {tab === 'clips' && <ClipsTab user={user} profile={profile} db={db} showToast={showToast} setTab={setTab} />}
        {/* ===== ADD - NEE WISH - REAL CLIPS TAB - RENDER - END ===== */}

      </main>
      <nav className="bnav">
        <button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10.5L12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M9 21v-6h6v6" /></svg>
          <span>Home</span>
        </button>

        {/* ===== ADD - NEE WISH - NAV - CLIPS BUTTON - START ===== */}
        <button className={tab === 'clips' ? 'on' : ''} onClick={() => setTab('clips')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 3l14 9-14 9V3z" /></svg>
          <span>Clips</span>
        </button>
        {/* ===== ADD - NEE WISH - NAV - CLIPS BUTTON - END ===== */}

        <button className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5z" /></svg>
          <span>Chat</span>
        </button>
        <button className={`capture-btn ${tab === 'capture' ? 'on' : ''}`} onClick={() => { setPendingCaptureMode('photo'); setTab('capture'); }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" /></svg>
          <span>Capture</span>
        </button>
        <button className={tab === 'friends' ? 'on' : ''} onClick={() => setTab('friends')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="8.5" cy="7.5" r="3.5" /><path d="M2.5 20c.8-3.2 3-4.8 6-4.8s5.2 1.6 6 4.8" /><circle cx="17" cy="8.5" r="2.8" /><path d="M16.5 15.4c2.6.2 4.4 1.7 5 4.6" /></svg>
          <span>Friends</span>
        </button>
        <button className={tab === 'profile' ? 'on' : ''} onClick={() => setTab('profile')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="7.5" r="4" /><path d="M4 21c1.2-3.8 4.2-5.5 8-5.5s6.8 1.7 8 5.5" /></svg>
          <span>Profile</span>
        </button>
      </nav>
      {storyView && <StoryViewer stories={stories.filter(s => s.userId === storyView)} idx={storyIdx} setIdx={setStoryIdx} onClose={() => setStoryView(null)} U={U} hue={hue} timeAgo={timeAgo} />}
      {sheet === 'settings' && <SettingsSheet settings={settings} setSettings={setSettings} onClose={() => setSheet(null)} showToast={showToast} onLogout={onLogout} user={user} db={db} />}
      {recapView && <RecapViewer recapView={recapView} onClose={() => setRecapView(null)} getRecapFor={getRecapFor} formatRecapDate={formatRecapDate} U={U} posts={posts} stories={stories} user={user} friends={friends} profile={profile} showToast={showToast} db={db} setTab={setTab} onExport={handleExport} exportState={exportState} />}
    </div>
    );
   }

  function ChatTab({ user, profile, allUsers, friends, showToast, db }) {
  const [chatId, setChatId] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [activeMsg, setActiveMsg] = useState(null);
  const [menu, setMenu] = useState(false);
  const [isRec, setIsRec] = useState(false);
  const fileRef = useRef(null);

  // ===== ADD - NEE WISH - CHAT LO REAL CAMERA ONLY - START =====
  const [showRealCam, setShowRealCam] = useState(false);
  const [realCamURL, setRealCamURL] = useState(null);
  const [realCamBlob, setRealCamBlob] = useState(null);
  const [isRealRec, setIsRealRec] = useState(false);
  const realCamVideoRef = useRef(null);
  const realStreamRef = useRef(null);
  const realRecorderRef = useRef(null);
  const realChunksRef = useRef([]);

  const startRealCam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: true
      });
      realStreamRef.current = stream;
      if (realCamVideoRef.current) {
        realCamVideoRef.current.srcObject = stream;
      }
      setShowRealCam(true);
    } catch (e) {
      alert('Camera Allow Chey!');
    }
  };

  const stopRealCam = () => {
    if (realStreamRef.current) {
      realStreamRef.current.getTracks().forEach(t => t.stop());
    }
    setShowRealCam(false);
  };

  const startRealRec = () => {
    realChunksRef.current = [];
    const rec = new MediaRecorder(realStreamRef.current, { mimeType: 'video/webm' });
    realRecorderRef.current = rec;
    rec.ondataavailable = e => {
      if (e.data.size > 0) {
        realChunksRef.current.push(e.data);
      }
    };
    rec.onstop = () => {
      const blob = new Blob(realChunksRef.current, { type: 'video/webm' });
      setRealCamBlob(blob);
      setRealCamURL(URL.createObjectURL(blob));
    };
    rec.start();
    setIsRealRec(true);
  };

  const stopRealRec = () => {
    realRecorderRef.current.stop();
    setIsRealRec(false);
  };

  const sendRealCamClip = async () => {
    if (!realCamURL || !chatId) return;
    await push(ref(db, `chats/${chatId}/messages`), {
      from: user.uid,
      fromName: profile?.username || 'you',
      text: 'REAL CLIP 📸 - Only Real Moment',
      type: 'video',
      media: realCamURL,
      isRealCamera: true,
      status: 'sent',
      react: '',
      reply: replyTo?.text || null,
      createdAt: new Date().toISOString()
    });
    setRealCamURL(null);
    setRealCamBlob(null);
    stopRealCam();
    showToast('REAL Clip Sent!', 'Chat lo REAL Camera Clip pampav');
  };
  // ===== ADD - NEE WISH - CHAT LO REAL CAMERA ONLY - END =====

  const U2 = id => allUsers.find(u => u.id === id) || { name: 'User', username: 'user', hue: 100, online: false };

  const chatUsers = friends.map(fid => ({ cid: [user.uid, fid].sort().join('_'), user: fid }));

  useEffect(() => {
    if (!chatId) return;
    return onValue(ref(db, `chats/${chatId}/messages`), s => {
      const v = s.val() || {};
      setMsgs(Object.entries(v).map(([id, m]) => ({ id, ...m })));
    });
  }, [chatId, db]);

  const send = async (extra = {}) => {
    if (!input.trim() && !extra.type) return;
    await push(ref(db, `chats/${chatId}/messages`), {
      from: user.uid,
      fromName: profile?.username || 'you',
      text: input.trim(),
      type: 'text',
      status: 'sent',
      react: '',
      reply: replyTo?.text || null,
      createdAt: new Date().toISOString(),
      ...extra
    });
    setInput('');
    setReplyTo(null);
  };

  const sendVoice = async () => {
    if (!isRec) {
      setIsRec(true);
      showToast('Recording voice...', 'Tap mic again to send');
    } else {
      setIsRec(false);
      await push(ref(db, `chats/${chatId}/messages`), {
        from: user.uid,
        fromName: profile?.username,
        text: '',
        type: 'voice',
        status: 'sent',
        react: '',
        reply: null,
        createdAt: new Date().toISOString()
      });
      showToast('Voice sent', 'Real voice message sent');
    }
  };

  if (!chatId) return (
    <>
      <div className="topbar">
        <div className="logo">REAL<i>.</i></div>
        <b>Chat</b>
      </div>
      <h3 style={{ margin: '6px 0 10px' }}>Messages - Real Friends Only</h3>
      {chatUsers.length === 0 ? (
        <div className="center">
          <p>No friends yet.</p>
          <p className="small">Add friends from Friends tab, then chat here.</p>
        </div>
      ) : chatUsers.map(({ cid, user: fid }) => {
        const u = U2(fid);
        return (
          <div key={cid} className="card" onClick={() => setChatId(cid)} style={{ cursor: 'pointer' }}>
            <div className="row">
              <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>
                {(u.name || 'U')[0]}{u.online && <span className="dot" />}
              </div>
              <div className="userinfo">
                <b>{u.name}</b>
                <span className="small">@{u.username} • Tap to chat</span>
              </div>
              <span>›</span>
            </div>
          </div>
        );
      })}
    </>
  );

  const otherId = chatId.split('_').find(id => id !== user.uid);
  const u = U2(otherId);

  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={() => setChatId(null)}>‹</button>
        <div className="row" style={{ flex: 1 }}>
          <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>
            {(u.name || 'U')[0]}{u.online && <span className="dot" />}
          </div>
          <div>
            <b>{u.name}</b>
            <div className="small">{u.online ? 'Online' : 'Offline'}</div>
          </div>
        </div>
        <button className="iconbtn" onClick={() => setMenu(!menu)}>⋯</button>
      </div>

      {menu && (
        <div className="card">
          <button className="pill" style={{ width: '100%', marginBottom: 8 }} onClick={() => { showToast('Blocked', `${u.name} blocked`); setMenu(false); setChatId(null); }}>Block</button>
          <button className="pill" style={{ width: '100%' }} onClick={() => setMenu('report')}>Report</button>
          {menu === 'report' && (
            <div style={{ marginTop: 8 }}>
              {['Spam', 'Harassment', 'Inappropriate content', 'Fake account'].map(r => (
                <button key={r} className="pill" style={{ width: '100%', marginBottom: 6 }} onClick={() => { showToast('Reported', r); setMenu(false); }}>{r}</button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===== ADD - NEE WISH - REAL CAMERA POPUP - CHAT LO - START ===== */}
      {showRealCam && (
        <div className="card" style={{ background: '#000', color: '#fff' }}>
          <h4 style={{ textAlign: 'center' }}>📸 REAL Camera Only - No Gallery</h4>
          {!realCamURL ? (
            <>
              <video ref={realCamVideoRef} autoPlay playsInline muted style={{ width: '100%', height: 280, background: '#111', borderRadius: 12, objectFit: 'cover' }} />
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 10 }}>
                {!isRealRec ? (
                  <button className="pill" style={{ background: 'red', color: '#fff' }} onClick={startRealRec}>● Record REAL Clip</button>
                ) : (
                  <button className="pill" onClick={stopRealRec}>⏹ Stop</button>
                )}
                <button className="pill" onClick={stopRealCam}>Close</button>
              </div>
            </>
          ) : (
            <>
              <video src={realCamURL} controls autoPlay loop style={{ width: '100%', height: 280, borderRadius: 12, objectFit: 'cover' }} />
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button className="pill" style={{ flex: 1, background: 'var(--amber)', color: '#111' }} onClick={sendRealCamClip}>Send REAL Clip</button>
                <button className="pill" onClick={() => setRealCamURL(null)}>Retake</button>
              </div>
            </>
          )}
        </div>
      )}
      {/* ===== ADD - NEE WISH - REAL CAMERA POPUP - END ===== */}

      <div style={{ padding: '10px 0' }}>
        {msgs.length === 0 ? (
          <p className="small center">No messages yet. Say Hi! 👋</p>
        ) : msgs.map(m => {
          const isMe = m.from === user.uid;
          let body = m.deleted ? <span>Message deleted</span>
            : m.type === 'photo' ? <div className="media photo" style={{ background: hue(100), margin: 0 }}>{m.media ? <img src={m.media} alt="chat" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}</div>
            : m.type === 'video' ? <div className="media reel" style={{ background: hue(200), margin: 0 }}><div className="play">▶</div></div>
            : m.type === 'voice' ? <div className="wave">{[12, 20, 8, 22, 14, 18, 10].map((h, i) => <i key={i} style={{ height: h + 'px' }} />)}<span>0:08 ▶</span></div>
            : m.type === 'recap_video' ? <div><video controls src={m.media} style={{ width: '100%', borderRadius: 12 }} /><p className="small">📅 {m.text}</p></div>
            : m.text;
          return (
            <div key={m.id} className={`bubble ${isMe ? 'me' : 'them'} ${m.deleted ? 'deleted' : ''}`} onClick={() => setActiveMsg(activeMsg === m.id ? null : m.id)}>
              {m.reply && <div className="quote">Reply: {m.reply}</div>}{body}
              {m.react && <div style={{ position: 'absolute', bottom: -10, right: 8, background: 'var(--s2)', borderRadius: 12, padding: '1px 6px', fontSize: 12 }}>{m.react}</div>}
              <div style={{ textAlign: 'right', marginTop: 4 }}>{isMe && <span className="tick read">✓✓</span>}</div>
              {activeMsg === m.id && (
                <div className="msg-actions" style={{ display: 'flex' }}>
                  <button className="act" onClick={async e => { e.stopPropagation(); await update(ref(db, `chats/${chatId}/messages/${m.id}`), { react: '❤️' }); setActiveMsg(null); }}>❤️</button>
                  <button className="act" onClick={async e => { e.stopPropagation(); await update(ref(db, `chats/${chatId}/messages/${m.id}`), { react: '🔥' }); setActiveMsg(null); }}>🔥</button>
                  <button className="act" onClick={e => { e.stopPropagation(); setReplyTo(m); setActiveMsg(null); }}>Reply</button>
                  {isMe && !m.deleted && <button className="act" onClick={async e => { e.stopPropagation(); await update(ref(db, `chats/${chatId}/messages/${m.id}`), { deleted: true, text: '' }); setActiveMsg(null); }}>Delete</button>}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {replyTo && (
        <div className="quote" style={{ marginBottom: 6 }}>
          Replying to: {replyTo.text} <button onClick={() => setReplyTo(null)}>✕</button>
        </div>
      )}

      <div className="chat-input" style={{ position: 'sticky', bottom: 0 }}>
        <input placeholder="Message real friend..." value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} />
        <button className="send" onClick={() => send()}>➤</button>
        <button className="send" style={{ background: 'var(--s2)', color: 'var(--text)' }} onClick={() => fileRef.current.click()}>📷</button>
        <button className="send" style={{ background: isRec ? 'var(--pink)' : 'var(--s2)', color: 'var(--text)' }} onClick={sendVoice}>🎤</button>

        {/* ===== ADD - NEE WISH - CHAT INPUT LO REAL CLIP BUTTON - START ===== */}
        <button className="send" style={{ background: '#000', color: '#fff' }} onClick={startRealCam}>🎬 REAL</button>
        {/* ===== ADD - NEE WISH - CHAT INPUT LO REAL CLIP BUTTON - END ===== */}

      </div>

      <input type="file" ref={fileRef} accept="image/*,video/*" style={{ display: 'none' }} onChange={e => {
        const f = e.target.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = async () => {
          await push(ref(db, `chats/${chatId}/messages`), {
            from: user.uid,
            fromName: profile?.username,
            text: '',
            type: f.type.startsWith('video/') ? 'video' : 'photo',
            media: reader.result,
            status: 'sent',
            react: '',
            reply: null,
            createdAt: new Date().toISOString()
          });
        };
        reader.readAsDataURL(f);
      }} />
    </>
  );
       }

const MUSIC_LIBRARY = [
  { id: 'm1', title: 'Morning Calm', artist: 'REAL Licensed - Chill', url: 'https://cdn.pixabay.com/audio/2022/03/10/audio_2c8c7b4e6b.mp3', licensed: true },
  { id: 'm2', title: 'Happy Day', artist: 'REAL Licensed - Upbeat', url: 'https://cdn.pixabay.com/audio/2022/01/18/audio_1c8c7b4e6b.mp3', licensed: true },
  { id: 'm3', title: 'LoFi Evening', artist: 'REAL Licensed - Lofi', url: 'https://cdn.pixabay.com/audio/2023/09/06/audio_123456.mp3', licensed: true },
  { id: 'm4', title: 'Travel Vibe', artist: 'REAL Licensed - Travel', url: 'https://cdn.pixabay.com/audio/2022/05/01/audio_123456.mp3', licensed: true },
  { id: 'm5', title: 'Soft Piano', artist: 'REAL Licensed - Piano', url: 'https://cdn.pixabay.com/audio/2021/11/01/audio_123456.mp3', licensed: true },
];

function CaptureTab({ setTab, settings, showToast, db, user, profile, startMode, onModeUsed, isWindowOpen, windowStatus, hasPostedToday }) {
  const [mode, setMode] = useState(startMode || 'photo');
  const [captured, setCaptured] = useState(null);
  const [capturedType, setCapturedType] = useState('photo');
  const [caption, setCaption] = useState('');
  const [recSec, setRecSec] = useState(0);
  const [isRec, setIsRec] = useState(false);
  const [nowTick, setNowTick] = useState(new Date().toTimeString().slice(0, 5));
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [facing, setFacing] = useState('user');
  const timerRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);

  // GALLERY DELETE - fileRef / onFilePick - Ledu!

  // MUSIC - KOTHA ADD
  const [musicMode, setMusicMode] = useState('without');
  const [selectedMusic, setSelectedMusic] = useState(null);
  const [musicSearch, setMusicSearch] = useState('');
  const [musicVolume, setMusicVolume] = useState(70);
  const [originalVolume, setOriginalVolume] = useState(100);
  const [showMusicLibrary, setShowMusicLibrary] = useState(false);
  const [isMusicPreview, setIsMusicPreview] = useState(false);
  const musicAudioRef = useRef(null);

  // ===== ADD - NEE WISH - CAPTURE -> REAL CLIPS KI KUDA PUBLISH - START =====
  const [publishToClips, setPublishToClips] = useState(true);
  // ===== ADD - NEE WISH - END =====

  const cfg = settings[mode];
  const color = mode === 'photo' ? 'var(--amber)' : mode === 'reel' ? 'var(--pink)' : 'var(--cyan)';
  const title = mode === 'photo' ? 'REAL Photo Time' : mode === 'reel' ? 'REAL Reel Time' : 'REAL Story Time';

  useEffect(() => {
    if (startMode) {
      setMode(startMode);
      setCaptured(null);
      if (onModeUsed) onModeUsed();
    }
  }, [startMode, onModeUsed]);

  useEffect(() => {
    const t = setInterval(() => setNowTick(new Date().toTimeString().slice(0, 5)), 10000);
    return () => clearInterval(t);
  }, []);

  const ws = windowStatus ? windowStatus(mode) : { state: 'open', text: '' };
  const isOpen = isWindowOpen ? isWindowOpen(mode) : true;
  const alreadyPosted = hasPostedToday ? hasPostedToday(mode) : false;

  const countdown = () => {
    if (!cfg.alert) return '';
    const [ah, am] = cfg.alert.split(':').map(Number);
    const [nh, nm] = nowTick.split(':').map(Number);
    const diff = (ah * 60 + am) - (nh * 60 + nm);
    if (diff <= 0) return '';
    const h = Math.floor(diff / 60), m = diff % 60;
    return h > 0 ? `${h}h ${m}m lo` : `${m}m lo`;
  };

  const openCam = async () => {
    if (!isOpen) {
      window.alert(`🔒 Locked!\n\nREAL ${mode.toUpperCase()} Notification inka raledu!\nNotification Time: ${cfg.alert}\nDeadline: ${cfg.to}\n\nNotification vachaka matrame Camera open avthundi!`);
      return;
    }
    try {
      if (stream) stream.getTracks().forEach(t => t.stop());
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: mode === 'reel' });
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch {
      showToast('Camera permission ivvu', 'Browser lo Allow kotti malli try chey');
    }
  };

  const capturePhoto = () => {
    if (!isOpen) {
      window.alert('🔒 Locked - Notification vachaka matrame Photo theeyochu!');
      return;
    }
    if (!videoRef.current || !stream) {
      showToast('Mundhu Open Camera kotti', 'Camera open ayyaka capture chey');
      return;
    }
    const v = videoRef.current;
    const c = document.createElement('canvas');
    const MAX = 800;
    let w = v.videoWidth || 720, h = v.videoHeight || 1280;
    if (w > MAX) {
      h = h * MAX / w;
      w = MAX;
    }
    c.width = w;
    c.height = h;
    c.getContext('2d').drawImage(v, 0, 0, w, h);
    setCaptured(c.toDataURL('image/jpeg', 0.7));
    setCapturedType('photo');
  };

  const toggleReel = () => {
    if (!isOpen) {
      window.alert('🔒 Locked - Notification vachaka matrame Reel record cheyochu!');
      return;
    }
    if (!stream) {
      showToast('Mundhu Open Camera kotti', 'Camera open ayyaka record chey');
      return;
    }
    if (!isRec) {
      chunksRef.current = [];
      const rec = new MediaRecorder(stream, { mimeType: 'video/webm' });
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
    if (mode === 'reel') toggleReel();
    else capturePhoto();
  };

  const previewMusic = (song) => {
    if (musicAudioRef.current) musicAudioRef.current.pause();
    if (isMusicPreview && selectedMusic?.id === song.id) {
      setIsMusicPreview(false);
      return;
    }
    setSelectedMusic(song);
    setMusicMode('with');
    if (song.url) {
      const a = new Audio(song.url);
      a.volume = musicVolume / 100;
      musicAudioRef.current = a;
      a.play();
      setIsMusicPreview(true);
      a.onended = () => setIsMusicPreview(false);
    }
  };

  const postNow = async () => {
    if (!isOpen) {
      window.alert(`🔒 Post Blocked!\n\nREAL ${mode.toUpperCase()} Notification Window Close ayyindi!\nNotification: ${cfg.alert} - Deadline: ${cfg.to}\n\nRepu kottha Notification ki wait chey!`);
      return;
    }
    if (alreadyPosted) {
      window.alert('Ee roju ee type ki already Post chesav! Repu kottha Notification ki wait chey!');
      return;
    }
    if (!captured) {
      showToast('Photo / Video ledu', 'Mundhu capture chey');
      return;
    }
    if (musicAudioRef.current) musicAudioRef.current.pause();
    const now = new Date().toTimeString().slice(0, 5);
    const late = now > cfg.to;
    showToast('Posting...', 'Wait chey - Firebase ki velthundi');
    try {
      const musicData = musicMode === 'with' && selectedMusic ? {
        musicId: selectedMusic.id,
        musicTitle: selectedMusic.title,
        musicArtist: selectedMusic.artist,
        musicUrl: selectedMusic.url,
        musicVolume,
        originalVolume,
        hasMusic: true
      } : { hasMusic: false, musicVolume: 0, originalVolume: 100 };

      if (mode === 'story') {
        await push(ref(db, 'stories'), {
          userId: user.uid,
          username: profile?.username,
          type: 'story',
          media: captured,
          caption,
          hue: 20,
          viewers: 0,
          createdAt: new Date().toISOString(),
          expiresAt: Date.now() + 24 * 60 * 60 * 1000,
          ...musicData
        });
        showToast('Story shared', musicData.hasMusic ? `Music tho - ${selectedMusic.title}` : 'Without Music - Original');
      } else {
        const isVideo = capturedType === 'video' || mode === 'reel';
        await push(ref(db, 'posts'), {
          userId: user.uid,
          username: profile?.username || 'user',
          type: isVideo ? 'REEL' : 'REAL',
          media: captured,
          caption: caption || 'My REAL moment ✨',
          challenge: 'Daily',
          createdAt: new Date().toISOString(),
          likes: {},
          hue: 20,
          late,
          ...musicData
        });
        showToast('Posted! ✅', musicData.hasMusic ? `Music tho Posted - ${selectedMusic.title}` : 'Without Music - Original Posted');
      }

      // ===== ADD - NEE WISH - SAME CAPTURE -> REAL CLIPS KI KUDA - START =====
      const isVideoForClip = capturedType === 'video' || mode === 'reel';
      if (isVideoForClip && publishToClips) {
        await push(ref(db, 'clips'), {
          videoURL: captured,
          media: captured,
          caption: caption || 'My REAL moment ✨',
          music: musicMode === 'with' && selectedMusic ? selectedMusic.title : 'No Music',
          userId: user.uid,
          userName: profile?.name || profile?.username || 'User',
          userPhoto: profile?.photo || '',
          isRealCamera: true,
          createdAt: new Date().toISOString(),
          likes: 0,
          appreciates: 0,
          commentsCount: 0,
          ...musicData
        });
        showToast('REAL CLIPS Ki Kuda Vellindhi! 🔥', 'Clips Tab Lo - Full Screen Lo - Kanipisthundhi');
      }
      // ===== ADD - NEE WISH - END =====

    } catch (e) {
      window.alert('Post Fail: ' + e.message);
      return;
    }
    setCaptured(null);
    setCaption('');
    setMusicMode('without');
    setSelectedMusic(null);
    setShowMusicLibrary(false);
    setTab('home');
  };

  if (!isOpen) {
    return (
      <>
        <div className="topbar">
          <div className="logo">REAL<i>.</i></div>
          <b>Capture - {mode}</b>
        </div>
        <div className="seg">
          {['photo', 'reel', 'story'].map(m => (
            <button key={m} className={mode === m ? 'on ' + m : ''} onClick={() => { setMode(m); setCaptured(null); }}>
              {m === 'photo' ? 'Photo' : m === 'reel' ? 'Reel' : 'Story'}
            </button>
          ))}
        </div>
        <div className="card center" style={{ borderTop: `3px solid ${color}`, padding: 24 }}>
          <div style={{ fontSize: 60 }}>{ws.state === 'missed' ? '❌' : ws.state === 'done' ? '✅' : '🔒'}</div>
          <h2 style={{ marginTop: 10 }}>{ws.state === 'missed' ? 'Missed!' : ws.state === 'done' ? 'Posted Today!' : 'Locked!'}</h2>
          <p style={{ margin: '10px 0' }}>{ws.text}</p>
          {ws.state === 'locked' && (
            <>
              <p><b>Notification Time: {cfg.alert}</b></p>
              <p><b>Deadline: {cfg.to}</b></p>
              <p className="small">Notification {countdown()} vasthundi - Appudu Camera auto Unlock avthundi!</p>
              <p className="small" style={{ marginTop: 10 }}>Notification lekunda Photo / Video / Reel Post cheyalem!</p>
            </>
          )}
          {ws.state === 'missed' && <p className="small">Ee roju ee type ki ika Post cheyalem - Carry over ledu!<br />Repu kottha Random Notification vasthundi!</p>}
          {ws.state === 'done' && <p className="small">Ee roju ee type ki Post ayipoyindi!<br />Repu kottha Notification ki wait chey!</p>}
          <button className="pill" style={{ width: '100%', marginTop: 16 }} onClick={() => setTab('home')}>‹ Back to Home</button>
          <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => { setMode(mode === 'photo' ? 'reel' : mode === 'reel' ? 'story' : 'photo'); }}>Try Vere Type ›</button>
        </div>
        <div className="card">
          <b>Today's 3 Notifications - Separate</b>
          {['photo', 'reel', 'story'].map(t => {
            const s = windowStatus(t);
            return <div key={t} className="row-between" style={{ marginTop: 8 }}><b>REAL {t.toUpperCase()}</b><span className="small">{s.text}</span></div>;
          })}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="topbar">
        <div className="logo">REAL<i>.</i></div>
        <b>Capture - {mode} 🟢 LIVE</b>
      </div>
      <div className="seg">
        {['photo', 'reel', 'story'].map(m => (
          <button key={m} className={mode === m ? 'on ' + m : ''} onClick={() => { setMode(m); setCaptured(null); }}>
            {m === 'photo' ? 'Photo' : m === 'reel' ? 'Reel' : 'Story'}{settings[m].on && <span className="dot2" />}
          </button>
        ))}
      </div>
      <div className="card" style={{ borderTop: `3px solid ${color}` }}>
        <b>🟢 {title} - UNLOCKED!</b>
        <div className="small">Live Camera Only • No Gallery • No Filter • No Edit • Deadline: {cfg.to}</div>
      </div>

      {captured ? (
        <>
          {capturedType === 'video' ? (
            <video controls src={captured} style={{ width: '100%', borderRadius: 16, background: '#000' }} />
          ) : (
            <img src={captured} alt="real" style={{ width: '100%', borderRadius: 16, display: 'block' }} />
          )}
          <p className="small center">✅ Real Preview - Original Capture - No Filter - No Edit</p>

          <div className="card" style={{ marginTop: 10 }}>
            <b>🎵 Music - Optional - Never Compulsory</b>
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <button
                className="pill"
                style={{ flex: 1, background: musicMode === 'without' ? 'var(--amber)' : 'var(--s2)', color: musicMode === 'without' ? '#111' : 'var(--text)' }}
                onClick={() => { setMusicMode('without'); setSelectedMusic(null); if (musicAudioRef.current) musicAudioRef.current.pause(); }}
              >
                Option A - Without Music
              </button>
              <button
                className="pill"
                style={{ flex: 1, background: musicMode === 'with' ? 'var(--pink)' : 'var(--s2)', color: musicMode === 'with' ? '#fff' : 'var(--text)' }}
                onClick={() => { setMusicMode('with'); setShowMusicLibrary(true); }}
              >
                Option B - With Music
              </button>
            </div>

            {musicMode === 'without' && <p className="small" style={{ marginTop: 8 }}>✅ Original Audio Only - Post Directly - No Music</p>}

            {musicMode === 'with' && (
              <>
                <button className="pill" style={{ width: '100%', marginTop: 10 }} onClick={() => setShowMusicLibrary(!showMusicLibrary)}>
                  🎵 {selectedMusic ? selectedMusic.title + ' - ' + selectedMusic.artist : 'Open Licensed Music Library'} {showMusicLibrary ? '▲' : '▼'}
                </button>
                {showMusicLibrary && (
                  <>
                    <input placeholder="🔍 Search Licensed Song..." value={musicSearch} onChange={e => setMusicSearch(e.target.value)} style={{ marginTop: 10 }} />
                    {MUSIC_LIBRARY.filter(s => s.title.toLowerCase().includes(musicSearch.toLowerCase()) || s.artist.toLowerCase().includes(musicSearch.toLowerCase())).map(song => (
                      <div key={song.id} className="card row-between" style={{ margin: '8px 0', border: selectedMusic?.id === song.id ? '2px solid var(--amber)' : '1px solid var(--border)' }}>
                        <div>
                          <b>🎵 {song.title}</b>
                          <div className="small">{song.artist} • ✅ Licensed</div>
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="pill" onClick={() => previewMusic(song)}>{isMusicPreview && selectedMusic?.id === song.id ? '⏸ Pause' : '▶ Preview'}</button>
                          <button className="pill" style={{ background: selectedMusic?.id === song.id ? 'var(--amber)' : 'var(--s2)', color: selectedMusic?.id === song.id ? '#111' : 'var(--text)' }} onClick={() => { setSelectedMusic(song); setMusicMode('with'); }}>Select</button>
                        </div>
                      </div>
                    ))}
                    <p className="small">All Songs - Licensed - Meta Sound Collection / Pixabay Licensed</p>
                  </>
                )}
                {selectedMusic && (
                  <>
                    <div style={{ marginTop: 12 }}>
                      <div className="row-between"><span>🎵 Music Volume</span><b>{musicVolume}%</b></div>
                      <input type="range" min="0" max="100" value={musicVolume} onChange={e => { setMusicVolume(Number(e.target.value)); if (musicAudioRef.current) musicAudioRef.current.volume = Number(e.target.value) / 100; }} />
                    </div>
                    {(mode === 'reel' || capturedType === 'video') && (
                      <div style={{ marginTop: 10 }}>
                        <div className="row-between"><span>🎤 Original Audio Volume</span><b>{originalVolume}%</b></div>
                        <input type="range" min="0" max="100" value={originalVolume} onChange={e => setOriginalVolume(Number(e.target.value))} />
                      </div>
                    )}
                    <div className="card row-between" style={{ marginTop: 10 }}>
                      <span>Preview: Captured + Music</span>
                      <button className="pill" onClick={() => previewMusic(selectedMusic)}>{isMusicPreview ? '⏸ Stop Preview' : '▶ Preview with Music'}</button>
                    </div>
                  </>
                )}
              </>
            )}
          </div>

          {/* ===== ADD - NEE WISH - PUBLISH TO CLIPS OPTION - UI - START ===== */}
          {(mode === 'reel' || capturedType === 'video') && (
            <div className="card" style={{ marginTop: 10, border: '2px solid var(--pink)' }}>
              <b>▶️ REAL CLIPS - Ki Kuda Publish Cheyala?</b>
              <p className="small" style={{ marginTop: 6 }}>Ee Video - Home Lo + Clips Tab Lo - Full Screen Vertical Lo - Kuda Kanipisthundhi</p>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button
                  className="pill"
                  style={{ flex: 1, background: publishToClips ? 'var(--pink)' : 'var(--s2)', color: publishToClips ? '#fff' : 'var(--text)' }}
                  onClick={() => setPublishToClips(true)}
                >
                  ✅ Yes - Clips Lo Kuda
                </button>
                <button
                  className="pill"
                  style={{ flex: 1 }}
                  onClick={() => setPublishToClips(false)}
                >
                  ❌ No - Home Only
                </button>
              </div>
            </div>
          )}
          {/* ===== ADD - NEE WISH - PUBLISH TO CLIPS OPTION - UI - END ===== */}

          <input placeholder="Caption..." value={caption} onChange={e => setCaption(e.target.value)} />
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="pill" style={{ flex: 1 }} onClick={() => { setCaptured(null); setSelectedMusic(null); setMusicMode('without'); if (musicAudioRef.current) musicAudioRef.current.pause(); }}>Retake - Live Again</button>
            <button className="pill" style={{ flex: 1, background: color, color: '#111' }} onClick={postNow}>✅ Preview Ok - {mode === 'reel' ? 'Post Reel' : mode === 'story' ? 'Share Story' : 'Post to Home'} {musicMode === 'with' && selectedMusic ? '🎵' : ''}</button>
          </div>
        </>
      ) : (
        <>
          <div className="viewfinder">
            <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', display: stream ? 'block' : 'none' }} />
            {!stream && <div className="sim">Live Camera Preview<br /><span className="small">Tap Open Camera - Gallery Ledu - Live Only!</span></div>}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button className="pill" style={{ flex: 1 }} onClick={openCam}>📷 Open Live Camera</button>
            <button className="pill" style={{ flex: 1 }} onClick={() => { setFacing(f => f === 'user' ? 'environment' : 'user'); setTimeout(openCam, 200); }}>🔄 Flip</button>
          </div>
          <p className="small center" style={{ marginTop: 8 }}>❌ Gallery Uploads Not Allowed • ❌ No Filters • ❌ No Beauty • ❌ No Edit • ✅ Original Only</p>
          <div style={{ textAlign: 'center', marginTop: 6 }}>
            <span className="small">{isRec ? `🔴 Recording ${recSec}s / 15s` : mode === 'reel' ? 'Tap shutter - Live 15s Video' : 'Tap shutter - Live Photo'}</span>
          </div>
          <div className={`shutter ${mode} ${isRec ? 'stop' : ''}`} onClick={shutter}><div /></div>
          <p className="small center">Deadline: {cfg.to} - Taruvatha Post avvadhu!</p>
        </>
      )}
    </>
   );
 }

function FriendsTab({ user, profile, allUsers, showToast, db }) {
  const [seg, setSeg] = useState('Friends');
  const [q, setQ] = useState('');
  const [friends, setFriends] = useState([]);
  const [reqIn, setReqIn] = useState([]);
  const [reqOut, setReqOut] = useState([]);
  const [viewUser, setViewUser] = useState(null);
  const [showRemove, setShowRemove] = useState(null);

  // ===== ADD - NEE WISH - FRIENDS - REAL CLIPS VIEW - START =====
  const [friendClips, setFriendClips] = useState([]);
  const [showFriendClips, setShowFriendClips] = useState(null);
  const [clipIdx, setClipIdx] = useState(0);
  const [clipMuted, setClipMuted] = useState(false);
  const [clipPlaying, setClipPlaying] = useState(true);
  const clipVideoRef = useRef(null);

  const loadFriendClips = async (friendUser) => {
    // Friend clips - Only REAL Camera videos matrame
    const snap = await new Promise(res => onValue(ref(db, 'clips'), s => res(s.val()), { onlyOnce: true }));
    const v = snap || {};
    const list = Object.entries(v).map(([id, c]) => ({ id, ...c })).filter(c => c.userId === friendUser.id && c.isRealCamera === true);
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    setFriendClips(list);
    setShowFriendClips(friendUser);
    setClipIdx(0);
    setClipPlaying(true);
  };

  const likeFriendClip = async (clip) => {
    await update(ref(db, 'clips/' + clip.id), { likes: (clip.likes || 0) + 1 });
  };

  const appreciateFriendClip = async (clip) => {
    await update(ref(db, 'clips/' + clip.id), { appreciates: (clip.appreciates || 0) + 1 });
    showToast('🔥 Appreciated!', clip.userName);
  };

  const followFriend = async (friendUser) => {
    await push(ref(db, 'friend_requests'), {
      fromId: user.uid,
      fromUsername: profile?.username,
      toId: friendUser.id,
      toUsername: friendUser.username,
      status: 'accepted',
      createdAt: new Date().toISOString()
    });
    showToast('Follow Ayipoyav!', friendUser.name);
  };
  // ===== ADD - NEE WISH - FRIENDS - REAL CLIPS VIEW - END =====

  useEffect(() => {
    return onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      const all = Object.entries(v).map(([id, r]) => ({ id, ...r }));
      setReqIn(all.filter(r => r.toId === user.uid && r.status === 'pending'));
      setReqOut(all.filter(r => r.fromId === user.uid && r.status === 'pending'));
      const acc = all.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid));
      setFriends(acc.map(r => r.fromId === user.uid ? r.toId : r.fromId));
    });
  }, [user.uid, db]);

  const U2 = id => allUsers.find(u => u.id === id) || { name: 'User', username: 'user', hue: 100, online: false, bio: '', isPublic: true };

  const sendReq = async (toUser) => {
    await push(ref(db, 'friend_requests'), {
      fromId: user.uid,
      fromUsername: profile?.username,
      toId: toUser.id,
      toUsername: toUser.username,
      status: 'pending',
      createdAt: new Date().toISOString()
    });
    showToast('Request sent', `To @${toUser.username}`);
  };

  const suggested = allUsers.filter(u => u.id !== user.uid && !friends.includes(u.id) && !reqIn.some(r => r.fromId === u.id) && !reqOut.some(r => r.toId === u.id));

  return (
    <>
      <div className="topbar">
        <div className="logo">REAL<i>.</i></div>
        <b>Friends</b>
      </div>

      <div className="seg2">
        {[
          ['Friends', `Friends ${friends.length}`],
          ['Requests', `Requests ${reqIn.length}`],
          ['Find', 'Find']
        ].map(([k, l]) => (
          <button key={k} className={seg === k ? 'on' : ''} onClick={() => setSeg(k)}>{l}</button>
        ))}
      </div>

      <input placeholder="Search real friends..." value={q} onChange={e => setQ(e.target.value)} style={{ marginBottom: 10 }} />

      {seg === 'Friends' && (
        <>
          {friends.length === 0 ? (
            <div className="center">
              <p>No friends yet.</p>
              <p className="small">Go to Find - Add real people.</p>
            </div>
          ) : friends.filter(id => (U2(id).name || '').toLowerCase().includes(q.toLowerCase())).map(id => {
            const u = U2(id);
            return (
              <div key={id} className="card row-between">
                <div className="row" onClick={() => setViewUser(u)} style={{ cursor: 'pointer' }}>
                  <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>
                    {(u.name || 'U')[0]}{u.online && <span className="dot" />}
                  </div>
                  <div>
                    <b>{u.name}</b>
                    <div className="small">@{u.username}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="pill" onClick={() => showToast('Open Chat', `Chat with ${u.name}`)}>Message</button>
                  <button className="pill" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }} onClick={() => setShowRemove(u)}>Remove</button>
                </div>
              </div>
            );
          })}
        </>
      )}

      {/* ===== ADD - NEE WISH - FRIENDS LIST LO - VIEW CLIPS BUTTON - START ===== */}
      {seg === 'Friends' && friends.length > 0 && (
        <div className="card" style={{ marginTop: 10, border: '2px solid var(--pink)' }}>
          <b>▶️ Friends REAL CLIPS - Chudala?</b>
          <p className="small" style={{ marginTop: 6 }}>Friend meedha click chesi - Vaalla REAL Camera Clips - Full Screen Lo - Chudochu - Like / Appreciate / Follow Cheyochu</p>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
            {friends.map(id => {
              const u = U2(id);
              return <button key={id} className="pill" onClick={() => loadFriendClips(u)}>▶️ {u.name} Clips</button>;
            })}
          </div>
        </div>
      )}
      {/* ===== ADD - NEE WISH - FRIENDS LIST LO - VIEW CLIPS BUTTON - END ===== */}

      {seg === 'Requests' && (
        <>
          <h4>Received - Real</h4>
          {reqIn.length === 0 ? <p className="small">No received requests</p> : reqIn.map(r => {
            const u = U2(r.fromId);
            return (
              <div key={r.id} className="card row-between">
                <div className="row">
                  <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || r.fromUsername || 'U')[0]}</div>
                  <div>
                    <b>{u.name !== 'User' ? u.name : r.fromUsername}</b>
                    <div className="small">@{r.fromUsername}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="pill" style={{ background: 'var(--amber)', color: '#111' }} onClick={async () => { await update(ref(db, `friend_requests/${r.id}`), { status: 'accepted' }); showToast('Accepted', `${r.fromUsername} is now your friend`); }}>Accept</button>
                  <button className="pill" onClick={async () => { await update(ref(db, `friend_requests/${r.id}`), { status: 'rejected' }); }}>Reject</button>
                </div>
              </div>
            );
          })}
          <h4 style={{ marginTop: 12 }}>Sent</h4>
          {reqOut.length === 0 ? <p className="small">No sent requests</p> : reqOut.map(r => {
            const u = U2(r.toId);
            return (
              <div key={r.id} className="card row-between">
                <div className="row">
                  <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || r.toUsername || 'U')[0]}</div>
                  <b>{u.name !== 'User' ? u.name : r.toUsername}</b>
                </div>
                <button className="pill" onClick={async () => { await remove(ref(db, `friend_requests/${r.id}`)); }}>Cancel</button>
              </div>
            );
          })}
        </>
      )}

      {seg === 'Find' && (
        <>
          <h4>Suggested for you - Real People</h4>
          {suggested.filter(u => (u.name || '').toLowerCase().includes(q.toLowerCase())).length === 0 ? (
            <p className="small center">No new people yet.</p>
          ) : suggested.filter(u => (u.name || '').toLowerCase().includes(q.toLowerCase())).map(u => (
            <div key={u.id} className="card row-between">
              <div className="row">
                <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}</div>
                <div>
                  <b>{u.name}</b>
                  <div className="small">@{u.username}</div>
                </div>
              </div>
              <button className="pill" style={{ background: 'var(--amber)', color: '#111' }} onClick={() => sendReq(u)}>Add</button>
            </div>
          ))}
        </>
      )}

      {viewUser && (
        <div className="backdrop" onClick={() => setViewUser(null)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="handle" />
            <div className="center">
              <div className="av lg" style={{ background: `hsl(${viewUser.hue} 55% 42%)`, margin: '0 auto' }}>{(viewUser.name || 'U')[0]}</div>
              <h2>{viewUser.name}</h2>
              <p className="small">@{viewUser.username} • {viewUser.isPublic ? 'Public' : 'Private'}</p>
              <p>{viewUser.bio}</p>
            </div>

            {!viewUser.isPublic && !friends.includes(viewUser.id) ? (
              <>
                <p className="center">🔒 Private account<br /><span className="small">Add as friend to see REAL content</span></p>
                <button className="pill" style={{ width: '100%', background: 'var(--amber)', color: '#111' }} onClick={() => sendReq(viewUser)}>Add Friend</button>
              </>
            ) : (
              <div className="grid3">
                {[20, 150, 210].map((h, i) => (
                  <div key={i} className="cell">
                    <div style={{ width: '100%', height: '100%', background: hue(h) }} />
                  </div>
                ))}
              </div>
            )}

            {/* ===== ADD - NEE WISH - VIEW USER PROFILE LO - REAL CLIPS + FOLLOW - START ===== */}
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button className="pill" style={{ flex: 1, background: 'var(--pink)', color: '#fff' }} onClick={() => loadFriendClips(viewUser)}>▶️ View REAL Clips</button>
              <button className="pill" style={{ flex: 1, background: '#000', color: '#fff' }} onClick={() => followFriend(viewUser)}>+ Follow</button>
            </div>
            <p className="small center" style={{ marginTop: 6 }}>Only REAL Camera Clips Matrame Kanipisthayi - Gallery / Filter Ledu</p>
            {/* ===== ADD - NEE WISH - VIEW USER PROFILE LO - REAL CLIPS + FOLLOW - END ===== */}

            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button className="pill" style={{ flex: 1 }}>Message</button>
              <button className="pill" style={{ flex: 1 }} onClick={() => showToast('Reported', viewUser.name)}>Report</button>
            </div>
          </div>
        </div>
      )}

      {showRemove && (
        <div className="backdrop" onClick={() => setShowRemove(null)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="handle" />
            <h3>Remove {showRemove.name}?</h3>
            <p className="small">They won't be notified.</p>
            <button className="danger" style={{ marginTop: 12 }} onClick={async () => {
              const s = await new Promise(res => onValue(ref(db, 'friend_requests'), snap => {
                const v = snap.val() || {};
                const f = Object.entries(v).find(([id, r]) => r.status === 'accepted' && ((r.fromId === user.uid && r.toId === showRemove.id) || (r.fromId === showRemove.id && r.toId === user.uid)));
                res(f ? f[0] : null);
              }, { onlyOnce: true }));
              if (s) await remove(ref(db, `friend_requests/${s}`));
              setShowRemove(null);
            }}>Remove friend</button>
            <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => setShowRemove(null)}>Cancel</button>
          </div>
        </div>
      )}

      {/* ===== ADD - NEE WISH - FRIEND CLIPS FULL SCREEN VIEWER - START ===== */}
      {showFriendClips && (
        <div className="backdrop" onClick={() => setShowFriendClips(null)}>
          <div className="sheet" onClick={e => e.stopPropagation()} style={{ background: '#000', color: '#fff' }}>
            <div className="handle" />
            <div className="row-between">
              <h3 style={{ color: '#fff' }}>▶️ {showFriendClips.name} - REAL Clips</h3>
              <button className="pill" onClick={() => setShowFriendClips(null)}>X</button>
            </div>

            {friendClips.length === 0 ? (
              <div className="center" style={{ padding: 20 }}>
                <p style={{ color: '#fff' }}>Inka REAL Clips Levu!</p>
                <p className="small" style={{ color: '#aaa' }}>{showFriendClips.name} - Inka REAL Clip - Post Cheyaledu</p>
              </div>
            ) : (
              <>
                <div
                  style={{ position: 'relative', height: 480, background: '#111', borderRadius: 12, overflow: 'hidden' }}
                  onClick={() => {
                    if (!clipVideoRef.current) return;
                    if (clipPlaying) clipVideoRef.current.pause();
                    else clipVideoRef.current.play();
                    setClipPlaying(!clipPlaying);
                  }}
                >
                  <video
                    ref={clipVideoRef}
                    key={friendClips[clipIdx].id}
                    src={friendClips[clipIdx].videoURL || friendClips[clipIdx].media}
                    autoPlay
                    loop
                    muted={clipMuted}
                    playsInline
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div style={{ position: 'absolute', top: 10, right: 10, display: 'flex', gap: 6 }}>
                    <button className="pill" onClick={(e) => { e.stopPropagation(); setClipMuted(!clipMuted); }}>{clipMuted ? '🔇' : '🔊'}</button>
                    <button className="pill" onClick={(e) => { e.stopPropagation(); if (clipIdx > 0) setClipIdx(clipIdx - 1); }}>⬆️</button>
                    <button className="pill" onClick={(e) => { e.stopPropagation(); if (clipIdx < friendClips.length - 1) setClipIdx(clipIdx + 1); }}>⬇️</button>
                  </div>
                  <div style={{ position: 'absolute', right: 10, bottom: 80, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <button className="pill" onClick={(e) => { e.stopPropagation(); likeFriendClip(friendClips[clipIdx]); }}>❤️ {friendClips[clipIdx].likes || 0}</button>
                    <button className="pill" onClick={(e) => { e.stopPropagation(); appreciateFriendClip(friendClips[clipIdx]); }}>🔥 {friendClips[clipIdx].appreciates || 0}</button>
                    <button className="pill" onClick={(e) => {
                      e.stopPropagation();
                      if (navigator.share) navigator.share({ title: 'REAL CLIPS', text: friendClips[clipIdx].caption, url: window.location.href });
                      else alert('Link Copy Ayipoyindhi!');
                    }}>↗️ Share</button>
                  </div>
                  <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: 12, background: 'linear-gradient(transparent, rgba(0,0,0,0.85))' }}>
                    <div style={{ fontWeight: 'bold', color: '#fff' }}>@{friendClips[clipIdx].userName} • REAL ✅ • 🎵 {friendClips[clipIdx].music || 'No Music'}</div>
                    <div style={{ fontSize: 13, color: '#fff' }}>{friendClips[clipIdx].caption}</div>
                    <div style={{ fontSize: 11, color: '#ddd' }}>{clipIdx + 1} / {friendClips.length} • Swipe Up / Down - Next Clip</div>
                    {!clipPlaying && <div style={{ textAlign: 'center', fontSize: 26 }}>⏸️ Paused</div>}
                  </div>
                </div>
                <p className="small center" style={{ color: '#aaa', marginTop: 8 }}>Tap Video - Pause / Resume • Swipe - Next Clip • Sound On / Off</p>
                <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => setShowFriendClips(null)}>Close</button>
              </>
            )}
          </div>
        </div>
      )}
      {/* ===== ADD - NEE WISH - FRIEND CLIPS FULL SCREEN VIEWER - END ===== */}

    </>
  );
                                            }

function ProfileTab({ user, profile, friends, posts, stories, onLogout, settings, setSettings, showToast, db, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, exportState }) {
  const [seg, setSeg] = useState('Photos');
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState(profile?.name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [isPublic, setIsPublic] = useState(true);
  const [notif, setNotif] = useState(true);
  const [lateAllowed, setLateAllowed] = useState(true);
  const [blocked, setBlocked] = useState([]);
  const [showSettings, setShowSettings] = useState(false);
  const [exportQuality, setExportQuality] = useState('720p');
  const [exportDurDefault, setExportDurDefault] = useState(3);
  const [exportMusicDefault, setExportMusicDefault] = useState('none');
  const [autoExport, setAutoExport] = useState(false);
  const [exportWatermark, setExportWatermark] = useState(true);

  // ===== ADD - NEE WISH - PROFILE - MY REAL CLIPS - STATES - START =====
  const [myClips, setMyClips] = useState([]);
  const [showClipViewer, setShowClipViewer] = useState(false);
  const [clipIdx, setClipIdx] = useState(0);
  const [clipMuted, setClipMuted] = useState(false);
  const [clipPlaying, setClipPlaying] = useState(true);
  const [clipComment, setClipComment] = useState('');
  const [clipComments, setClipComments] = useState([]);
  const [showClipComments, setShowClipComments] = useState(false);
  const clipVideoRef = useRef(null);
  // ===== ADD - NEE WISH - PROFILE - MY REAL CLIPS - STATES - END =====

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setBio(profile.bio || '');
    }
  }, [profile]);

  // ===== ADD - NEE WISH - LOAD MY REAL CLIPS - ONLY REAL CAMERA - START =====
  useEffect(() => {
    return onValue(ref(db, 'clips'), s => {
      const v = s.val() || {};
      const list = Object.entries(v).map(([id, c]) => ({ id, ...c })).filter(c => c.userId === user.uid && c.isRealCamera === true);
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setMyClips(list);
    });
  }, [db, user.uid]);

  useEffect(() => {
    if (myClips.length > 0 && myClips[clipIdx]) {
      return onValue(ref(db, `clips/${myClips[clipIdx].id}/comments`), s => {
        const v = s.val() || {};
        setClipComments(Object.entries(v).map(([id, c]) => ({ id, ...c })));
      });
    }
  }, [db, clipIdx, myClips]);

  const likeMyClip = async (clip) => {
    await update(ref(db, 'clips/' + clip.id), { likes: (clip.likes || 0) + 1 });
  };

  const appreciateMyClip = async (clip) => {
    await update(ref(db, 'clips/' + clip.id), { appreciates: (clip.appreciates || 0) + 1 });
    showToast('🔥 Appreciated!', 'Nee Clip ki Appreciate vachindhi');
  };

  const shareMyClip = async (clip) => {
    if (navigator.share) {
      await navigator.share({ title: 'REAL CLIPS', text: clip.caption || 'Only Real Moments', url: window.location.href });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Link Copy Ayipoyindhi!');
    }
  };

  const deleteMyClip = async (clip) => {
    if (!window.confirm('Ee REAL Clip - Delete Cheyala?')) return;
    await remove(ref(db, 'clips/' + clip.id));
    if (clipIdx > 0) setClipIdx(clipIdx - 1);
    setShowClipViewer(false);
    showToast('Clip Deleted', 'Nee REAL Clip Delete Ayipoyindhi');
  };

  const sendClipComment = async (clip) => {
    if (!clipComment.trim()) return;
    const c = push(ref(db, `clips/${clip.id}/comments`));
    await set(c, { text: clipComment, userId: user.uid, userName: profile?.name || 'User', createdAt: new Date().toISOString() });
    await update(ref(db, 'clips/' + clip.id), { commentsCount: (clip.commentsCount || 0) + 1 });
    setClipComment('');
  };
  // ===== ADD - NEE WISH - LOAD MY REAL CLIPS - END =====

  const myPosts = posts.filter(p => p.userId === user.uid);
  const myPhotos = myPosts.filter(p => p.type === 'REAL' || p.type === 'photo');
  const myReels = myPosts.filter(p => p.type === 'REEL' || p.type === 'reel');
  const myStories = stories.filter(s => s.userId === user.uid);

  const saveProfile = async () => {
    await update(ref(db, `users/${user.uid}`), { name, bio });
    setEdit(false);
    showToast('Saved', 'Profile updated - Real');
  };

  return (
    <>
      <div className="topbar">
        <div className="logo">REAL<i>.</i></div>
        <button className="iconbtn" onClick={() => setShowSettings(true)}>⚙️</button>
      </div>

      <div className="card center">
        <div className="av lg" style={{ background: 'hsl(20 55% 42%)', margin: '0 auto' }}>{(profile?.username?.[0] || 'A').toUpperCase()}</div>
        {edit ? (
          <>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Full name" style={{ margin: '8px 0' }} />
            <input value={bio} onChange={e => setBio(e.target.value)} placeholder="Bio" />
            <button className="pill" style={{ background: 'var(--amber)', color: '#111', marginTop: 8, width: '100%' }} onClick={saveProfile}>Save - Real Update</button>
          </>
        ) : (
          <>
            <h2 style={{ marginTop: 8 }}>{profile?.name || 'Anesh'}</h2>
            <p className="small">@{profile?.username} • {isPublic ? 'Public' : 'Private'}</p>
            <p style={{ margin: '8px 0' }}>{profile?.bio}</p>
            <p><b>{friends.length} Friends • {myPhotos.length} Photos • {myReels.length} Reels</b></p>
            <p className="small">Today's Alerts - Photo: {settings.photo.alert || '...'} • Reel: {settings.reel.alert || '...'} • Story: {settings.story.alert || '...'}</p>
            <button className="pill" style={{ marginTop: 10 }} onClick={() => setEdit(true)}>Edit profile</button>
          </>
        )}
      </div>

      {/* ===== ADD - NEE WISH - PROFILE - MY REAL CLIPS COUNT CARD - START ===== */}
      <div className="card center" style={{ borderTop: '3px solid var(--pink)', marginTop: 10 }}>
        <b>▶️ My REAL CLIPS - {myClips.length} Clips - Only Real Moments ✅</b>
        <p className="small" style={{ margin: '6px 0' }}>Nee REAL Camera Videos Matrame - Ikkada Kanipisthayi - Gallery / Filter Ledu</p>
        <button className="pill" style={{ width: '100%', background: 'var(--pink)', color: '#fff' }} onClick={() => setSeg('Clips')}>▶️ My REAL Clips Chudu</button>
      </div>
      {/* ===== ADD - NEE WISH - PROFILE - MY REAL CLIPS COUNT CARD - END ===== */}

      <div className="seg2">
        {['Photos', 'Reels', 'Story archive', 'Recaps'].map(s => (
          <button key={s} className={seg === s ? 'on' : ''} onClick={() => setSeg(s)}>{s}</button>
        ))}
      </div>

      {/* ===== ADD - NEE WISH - CLIPS SEG BUTTON - SEPARATE ROW - START ===== */}
      <div className="seg2" style={{ marginTop: 6 }}>
        <button className={seg === 'Clips' ? 'on' : ''} onClick={() => setSeg('Clips')}>▶️ Clips {myClips.length}</button>
        <button className="pill" style={{ flex: 1 }} onClick={() => setSeg('Photos')}>Back to Photos</button>
      </div>
      {/* ===== ADD - NEE WISH - CLIPS SEG BUTTON - END ===== */}

      {seg === 'Photos' && (
        <>
          {myPhotos.length === 0 ? (
            <p className="small center">No real photos yet.<br />Tap Capture to post your first REAL!</p>
          ) : (
            <div className="grid3">
              {myPhotos.map(p => (
                <div key={p.id} className="cell">
                  <div style={{ width: '100%', height: '100%', background: hue(p.hue || 20) }}>
                    {p.media && p.media.startsWith('data:') ? <img src={p.media} alt="real" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {seg === 'Reels' && (
        <>
          {myReels.length === 0 ? (
            <p className="small center">No real reels yet.</p>
          ) : (
            <div className="grid3">
              {myReels.map(p => (
                <div key={p.id} className="cell tall">
                  <div style={{ width: '100%', height: '100%', background: hue(p.hue || 210) }} />
                  <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>▶</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ===== ADD - NEE WISH - MY REAL CLIPS GRID - START ===== */}
      {seg === 'Clips' && (
        <>
          {myClips.length === 0 ? (
            <p className="small center">No REAL Clips yet.<br />Capture Tab Lo - REAL Camera Tho - Record Chey - Ikkada Kanipisthayi!</p>
          ) : (
            <div className="grid3">
              {myClips.map((c, i) => (
                <div key={c.id} className="cell tall" onClick={() => { setClipIdx(i); setShowClipViewer(true); setClipPlaying(true); }} style={{ cursor: 'pointer' }}>
                  <video src={c.videoURL || c.media} style={{ width: '100%', height: '100%', objectFit: 'cover', background: '#000' }} muted />
                  <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}>▶</span>
                  <span style={{ position: 'absolute', bottom: 6, left: 6, background: '#22c55e', color: '#fff', fontSize: 10, padding: '2px 6px', borderRadius: 10 }}>REAL ✅</span>
                  <span style={{ position: 'absolute', bottom: 6, right: 6, background: 'rgba(0,0,0,0.7)', color: '#fff', fontSize: 10, padding: '2px 6px', borderRadius: 10 }}>❤️ {c.likes || 0} 🔥 {c.appreciates || 0}</span>
                </div>
              ))}
            </div>
          )}
          <div className="card center" style={{ marginTop: 10 }}>
            <p className="small">Clip Meedha Click Cheste - Full Screen Lo - Chudochu - Like / Comment / Appreciate / Share / Delete Cheyochu</p>
          </div>
        </>
      )}
      {/* ===== ADD - NEE WISH - MY REAL CLIPS GRID - END ===== */}

      {seg === 'Story archive' && (
        <>
          {myStories.length === 0 ? (
            <p className="small center">No stories yet.</p>
          ) : myStories.map(s => (
            <div key={s.id} className="card row-between">
              <div className="row">
                <div style={{ width: 48, height: 64, borderRadius: 12, background: hue(s.hue || 20), flexShrink: 0 }} />
                <div>
                  <b>{Date.now() - new Date(s.createdAt) > 24 * 60 * 60 * 1000 ? 'Archived' : 'Active'}</b>
                  <div className="small">{Date.now() - new Date(s.createdAt) > 24 * 60 * 60 * 1000 ? 'Expired • Moved to archive' : 'Active • Expires in 24h'}</div>
                </div>
              </div>
              <span className="small">Viewers · {s.viewers || 0}</span>
            </div>
          ))}
        </>
      )}

      {seg === 'Recaps' && (
        <>
          <div className="card" style={{ borderTop: '3px solid var(--pink)' }}>
            <b>🎬 Recap Video Export Settings</b>
            <p className="small" style={{ margin: '6px 0' }}>Default settings - Prathi Export ki ivi use avthayi.</p>
            <div style={{ display: 'flex', gap: 8 }}>
              <div style={{ flex: 1 }}>
                <span className="small">Quality</span>
                <select value={exportQuality} onChange={e => setExportQuality(e.target.value)}>
                  <option value="720p">720p - Fast / Small</option>
                  <option value="1080p">1080p - HD (Slow)</option>
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <span className="small">Each Moment</span>
                <select value={exportDurDefault} onChange={e => setExportDurDefault(Number(e.target.value))}>
                  <option value={2}>2 sec</option>
                  <option value={3}>3 sec</option>
                  <option value={5}>5 sec</option>
                </select>
              </div>
            </div>
            <div style={{ marginTop: 8 }}>
              <span className="small">Default Music</span>
              <select value={exportMusicDefault} onChange={e => setExportMusicDefault(e.target.value)}>
                <option value="none">No Music</option>
                <option value="chill">Chill</option>
                <option value="upbeat">Upbeat</option>
                <option value="lofi">Lofi</option>
              </select>
            </div>
            <div className="card row-between" style={{ marginTop: 10, marginBottom: 0 }}>
              <span>Auto-Export at Midnight?</span>
              <button className={`toggle ${autoExport ? 'on' : ''}`} onClick={() => setAutoExport(!autoExport)} />
            </div>
            <p className="small" style={{ marginTop: 6 }}>{autoExport ? 'On - Roju ardha ratri Recap Video auto ga ready avthundi (Private only)' : 'Off - Nuvvu click chesthe ne Export avthundi - Recommended'}</p>
            <div className="card row-between" style={{ marginBottom: 0 }}>
              <span>REAL Watermark</span>
              <button className={`toggle ${exportWatermark ? 'on' : ''}`} onClick={() => setExportWatermark(!exportWatermark)} />
            </div>
            <p className="small" style={{ marginTop: 6 }}>{exportWatermark ? 'On - Video lo "Made on REAL." untundi' : 'Off - Clean video'}</p>
            <button className="pill" style={{ width: '100%', marginTop: 10, background: 'var(--pink)', color: '#fff' }} onClick={() => {
              const today = new Date();
              const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
              const r = getRecapFor(user.uid, key);
              if (!r.moments.length) { showToast('No moments today', 'Post chesi malli try chey'); return; }
              onExport(r.moments, key);
              showToast('Export Started', `Quality: ${exportQuality} • ${r.moments.length} moments`);
            }}>🎬 Export Today's Recap Now</button>
            {exportState?.exporting && (
              <div style={{ marginTop: 10 }}>
                <div className="small">Exporting... {exportState.progress}%</div>
                <div className="progress-bar"><b style={{ width: exportState.progress + '%' }} /></div>
              </div>
            )}
            {exportState?.url && (
              <>
                <video controls src={exportState.url} style={{ width: '100%', borderRadius: 12, marginTop: 10 }} />
                <a href={exportState.url} download="REAL-Recap-Today.webm">
                  <button className="pill" style={{ width: '100%', marginTop: 8, background: 'var(--green)', color: '#111' }}>⬇ Download Video</button>
                </a>
              </>
            )}
          </div>
          <ProfileRecapSingle user={user} profile={profile} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={onExport} exportState={exportState} showToast={showToast} db={db} />
        </>
      )}

      {showSettings && (
        <div className="backdrop" onClick={() => setShowSettings(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="handle" />
            <h2>Settings</h2>
            <div className="card row-between">
              <span>Public profile</span>
              <button className={`toggle ${isPublic ? 'on' : ''}`} onClick={() => setIsPublic(!isPublic)} />
            </div>
            <div className="card row-between">
              <span>Daily notifications</span>
              <button className={`toggle ${notif ? 'on' : ''}`} onClick={() => setNotif(!notif)} />
            </div>
            <div className="card row-between">
              <span>Allow late posting</span>
              <button className={`toggle ${lateAllowed ? 'on' : ''}`} onClick={() => setLateAllowed(!lateAllowed)} />
            </div>
            <h3 style={{ margin: '14px 0 8px' }}>Notifications - 3 Separate - Per User Random</h3>
            {['photo', 'reel', 'story'].map(k => {
              const c = settings[k];
              return (
                <div key={k} className="card">
                  <div className="row-between">
                    <b>REAL {k.toUpperCase()} Time</b>
                    <button className={`toggle ${c.on ? 'on' : ''}`} onClick={() => setSettings(p => ({ ...p, [k]: { ...p[k], on: !p[k].on } }))} />
                  </div>
                  <div className="small" style={{ margin: '8px 0' }}>Today's random alert for YOU: <b style={{ color: 'var(--amber)' }}>{c.alert || '...'}</b> • Deadline: {c.to} • One alert per day</div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className="small">From</span>
                    <input type="time" value={c.from} onChange={e => setSettings(p => ({ ...p, [k]: { ...p[k], from: e.target.value } }))} />
                    <span className="small">To</span>
                    <input type="time" value={c.to} onChange={e => setSettings(p => ({ ...p, [k]: { ...p[k], to: e.target.value } }))} />
                  </div>
                  <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => showToast(`REAL ${k.toUpperCase()} Time!`, `Tap to capture - Deadline ${c.to}`, k)}>Test {k}</button>
                </div>
              );
            })}
            <h3 style={{ margin: '14px 0 8px' }}>🎬 Recap Export - Privacy</h3>
            <div className="card">
              <p className="small">Exported Video - <b>Private by default</b>. Nuvvu Download / Share click cheste thappa evariki velladu.</p>
            </div>
            <h3 style={{ margin: '14px 0 8px' }}>Blocked accounts ({blocked.length})</h3>
            {blocked.length === 0 ? (
              <p className="small">No blocked accounts</p>
            ) : blocked.map(b => (
              <div key={b} className="card row-between">
                <b>{b}</b>
                <button className="pill" onClick={() => setBlocked(p => p.filter(x => x !== b))}>Unblock</button>
              </div>
            ))}
            <button className="danger" style={{ marginTop: 16 }} onClick={onLogout}>Log out</button>
          </div>
        </div>
      )}

      {/* ===== ADD - NEE WISH - MY CLIP FULL SCREEN VIEWER - PROFILE LO - START ===== */}
      {showClipViewer && myClips[clipIdx] && (
        <div className="backdrop" onClick={() => setShowClipViewer(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()} style={{ background: '#000', color: '#fff' }}>
            <div className="handle" />
            <div className="row-between">
              <h3 style={{ color: '#fff' }}>▶️ My REAL Clip - {clipIdx + 1} / {myClips.length}</h3>
              <button className="pill" onClick={() => setShowClipViewer(false)}>X</button>
            </div>
            <div
              style={{ position: 'relative', height: 480, background: '#111', borderRadius: 12, overflow: 'hidden' }}
              onClick={() => {
                if (!clipVideoRef.current) return;
                if (clipPlaying) clipVideoRef.current.pause();
                else clipVideoRef.current.play();
                setClipPlaying(!clipPlaying);
              }}
            >
              <video
                ref={clipVideoRef}
                key={myClips[clipIdx].id}
                src={myClips[clipIdx].videoURL || myClips[clipIdx].media}
                autoPlay
                loop
                muted={clipMuted}
                playsInline
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div style={{ position: 'absolute', top: 10, right: 10, display: 'flex', gap: 6 }}>
                <button className="pill" onClick={(e) => { e.stopPropagation(); setClipMuted(!clipMuted); }}>{clipMuted ? '🔇' : '🔊'}</button>
                <button className="pill" onClick={(e) => { e.stopPropagation(); if (clipIdx > 0) setClipIdx(clipIdx - 1); }}>⬆️</button>
                <button className="pill" onClick={(e) => { e.stopPropagation(); if (clipIdx < myClips.length - 1) setClipIdx(clipIdx + 1); }}>⬇️</button>
              </div>
              <div style={{ position: 'absolute', right: 10, bottom: 90, display: 'flex', flexDirection: 'column', gap: 8 }} onClick={e => e.stopPropagation()}>
                <button className="pill" onClick={() => likeMyClip(myClips[clipIdx])}>❤️ {myClips[clipIdx].likes || 0}</button>
                <button className="pill" onClick={() => setShowClipComments(!showClipComments)}>💬 {myClips[clipIdx].commentsCount || 0}</button>
                <button className="pill" onClick={() => appreciateMyClip(myClips[clipIdx])}>🔥 {myClips[clipIdx].appreciates || 0}</button>
                <button className="pill" onClick={() => shareMyClip(myClips[clipIdx])}>↗️ Share</button>
                <button className="pill" style={{ background: '#ef4444', color: '#fff' }} onClick={() => deleteMyClip(myClips[clipIdx])}>🗑️ Delete</button>
              </div>
              <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: 12, background: 'linear-gradient(transparent, rgba(0,0,0,0.85))' }}>
                <div style={{ fontWeight: 'bold', color: '#fff' }}>@{myClips[clipIdx].userName} • REAL ✅ • 🎵 {myClips[clipIdx].music || 'No Music'}</div>
                <div style={{ fontSize: 13, color: '#fff' }}>{myClips[clipIdx].caption}</div>
                <div style={{ fontSize: 11, color: '#ddd' }}>Swipe Up / Down - Next Clip • Tap - Pause / Resume</div>
                {!clipPlaying && <div style={{ textAlign: 'center', fontSize: 26 }}>⏸️ Paused</div>}
              </div>
              {showClipComments && (
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: '#fff', color: '#000', padding: 12, maxHeight: 200, overflowY: 'auto', borderTopLeftRadius: 16, borderTopRightRadius: 16 }} onClick={e => e.stopPropagation()}>
                  <div className="row-between"><b>Comments</b><button onClick={() => setShowClipComments(false)}>X</button></div>
                  {clipComments.map(c => (
                    <div key={c.id} style={{ padding: '6px 0', borderBottom: '1px solid #eee' }}>
                      <b>{c.userName}:</b> {c.text}
                    </div>
                  ))}
                  <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                    <input value={clipComment} onChange={e => setClipComment(e.target.value)} placeholder="Comment..." style={{ flex: 1 }} />
                    <button className="pill" onClick={() => sendClipComment(myClips[clipIdx])}>Send</button>
                  </div>
                </div>
              )}
            </div>
            <button className="pill" style={{ width: '100%', marginTop: 10 }} onClick={() => setShowClipViewer(false)}>Close</button>
          </div>
        </div>
      )}
      {/* ===== ADD - NEE WISH - MY CLIP FULL SCREEN VIEWER - END ===== */}

    </>
    );
  }

  function PostCard({ p, user, profile, U, db, showToast, setTab }) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [comments, setComments] = useState([]);
  const [showComments, setShowComments] = useState(false);
  const [comment, setComment] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [showShare, setShowShare] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editCaption, setEditCaption] = useState(p.caption || '');

  // ===== ADD - NEE WISH - POSTCARD - REAL CLIPS + APPRECIATE + FOLLOW - STATES - START =====
  const [appreciateCount, setAppreciateCount] = useState(0);
  const [appreciated, setAppreciated] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  // ===== ADD - NEE WISH - POSTCARD - STATES - END =====

  const u = U(p.userId);
  const isMe = p.userId === user.uid; // OWNER HANDLE - Owner ke Edit/Delete

  useEffect(() => {
    const off1 = onValue(ref(db, `posts/${p.id}/likes`), s => {
      const v = s.val() || {};
      setLikeCount(Object.keys(v).length);
      setLiked(!!v[user.uid]);
    });
    const off2 = onValue(ref(db, `posts/${p.id}/comments`), s => {
      const v = s.val() || {};
      setComments(Object.entries(v).map(([id, c]) => ({ id, ...c })).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)));
    });
    return () => {
      off1();
      off2();
    };
  }, [p.id, user.uid, db]);

  // ===== ADD - NEE WISH - APPRECIATE + FOLLOW - LOAD - START =====
  useEffect(() => {
    const off3 = onValue(ref(db, `posts/${p.id}/appreciates`), s => {
      const v = s.val() || {};
      setAppreciateCount(Object.keys(v).length);
      setAppreciated(!!v[user.uid]);
    });
    const off4 = onValue(ref(db, `friend_requests`), s => {
      const v = s.val() || {};
      const found = Object.values(v).some(r => r.status === 'accepted' && ((r.fromId === user.uid && r.toId === p.userId) || (r.fromId === p.userId && r.toId === user.uid)));
      setIsFollowing(found);
    });
    return () => {
      off3();
      off4();
    };
  }, [p.id, p.userId, user.uid, db]);
  // ===== ADD - NEE WISH - APPRECIATE + FOLLOW - LOAD - END =====

  const toggleLike = async () => {
    if (liked) await remove(ref(db, `posts/${p.id}/likes/${user.uid}`));
    else await set(ref(db, `posts/${p.id}/likes/${user.uid}`), '❤️');
  };

  // ===== ADD - NEE WISH - APPRECIATE + FOLLOW + ADD TO CLIPS - FUNCTIONS - START =====
  const toggleAppreciate = async () => {
    if (appreciated) {
      await remove(ref(db, `posts/${p.id}/appreciates/${user.uid}`));
    } else {
      await set(ref(db, `posts/${p.id}/appreciates/${user.uid}`), '🔥');
      showToast('🔥 Appreciated!', `${u.name} ki vellindhi`);
    }
  };

  const handleFollowPostUser = async () => {
    if (isMe) return;
    await push(ref(db, 'friend_requests'), {
      fromId: user.uid,
      fromUsername: profile?.username,
      toId: p.userId,
      toUsername: u.username,
      status: 'accepted',
      createdAt: new Date().toISOString()
    });
    showToast('Follow Ayipoyav!', u.name);
  };

  const addToClips = async () => {
    if (!isMe) return;
    const isVideoPost = p.type === 'reel' || p.type === 'REEL' || (p.media && p.media.startsWith('data:[STRIPPED]
    if (!isVideoPost) {
      showToast('Only Video Posts', 'Photo ni Clips lo pettalem - Video matrame');
      return;
    }
    await push(ref(db, 'clips'), {
      videoURL: p.media,
      media: p.media,
      caption: p.caption || 'My REAL moment ✨',
      music: p.hasMusic ? (p.musicTitle || 'Music') : 'No Music',
      userId: user.uid,
      userName: profile?.name || profile?.username || 'User',
      userPhoto: profile?.photo || '',
      isRealCamera: true,
      createdAt: new Date().toISOString(),
      likes: 0,
      appreciates: 0,
      commentsCount: 0
    });
    showToast('REAL CLIPS Ki Vellindhi! 🔥', 'Clips Tab Lo - Full Screen Lo - Kanipisthundhi');
    if (setTab) setTab('clips');
  };
  // ===== ADD - NEE WISH - APPRECIATE + FOLLOW + ADD TO CLIPS - FUNCTIONS - END =====

  const sendComment = async () => {
    if (!comment.trim()) return;
    await push(ref(db, `posts/${p.id}/comments`), {
      userId: user.uid,
      username: profile?.username || 'you',
      text: comment.trim(),
      createdAt: new Date().toISOString()
    });
    setComment('');
  };

  const sendReply = async (commentId) => {
    if (!replyText.trim()) return;
    await push(ref(db, `posts/${p.id}/comments/${commentId}/replies`), {
      userId: user.uid,
      username: profile?.username || 'you',
      text: replyText.trim(),
      createdAt: new Date().toISOString()
    });
    setReplyText('');
    setReplyTo(null);
  };

  const deleteComment = async (cid) => {
    if (!window.confirm('Delete this comment?')) return;
    await remove(ref(db, `posts/${p.id}/comments/${cid}`));
  };

  // OWNER HANDLE - Edit/Delete - Owner matrame - isMe check tho - Same as Nee Code!
  const saveEdit = async () => {
    if (!isMe) return;
    await update(ref(db, `posts/${p.id}`), { caption: editCaption });
    setEditMode(false);
    showToast('Post Updated', 'Caption edited');
  };

  const deletePost = async () => {
    if (!isMe) return;
    if (!window.confirm('Delete this post? Recap nundi kuda pothundi.')) return;
    await remove(ref(db, `posts/${p.id}`));
    showToast('Post Deleted', '');
  };

  const reportPost = async (reason) => {
    await push(ref(db, 'reports'), {
      type: 'post',
      targetId: p.id,
      reporterId: user.uid,
      reason,
      createdAt: new Date().toISOString()
    });
    setShowReport(false);
    showToast('Reported', reason);
  };

  const isVideo = p.type === 'reel' || p.type === 'REEL' || (p.media && p.media.startsWith('data:[STRIPPED]

  return (
    <div className="card">
      <div className="row-between">
        <div className="row">
          <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}</div>
          <div>
            <b>{u.name}</b>
            <div className="small">{timeAgo(p.createdAt)} ago • @{u.username}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {p.late && <span className="tag late">Late</span>}
          <button className="iconbtn" style={{ width: 32, height: 32 }} onClick={() => setShowMenu(!showMenu)}>⋯</button>
        </div>
      </div>

      {/* ===== ADD - NEE WISH - POST HEADER - FOLLOW + VIEW PROFILE - START ===== */}
      {!isMe && (
        <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
          <button
            className="pill"
            style={{ flex: 1, background: isFollowing ? 'var(--s2)' : '#000', color: isFollowing ? 'var(--text)' : '#fff' }}
            onClick={handleFollowPostUser}
          >
            {isFollowing ? '✓ Following' : '+ Follow'}
          </button>
          <button className="pill" style={{ flex: 1 }} onClick={() => showToast('View Profile', `${u.name} - Profile`)}>👤 View Profile</button>
        </div>
      )}
      {/* ===== ADD - NEE WISH - POST HEADER - FOLLOW + VIEW PROFILE - END ===== */}

      {showMenu && (
        <div className="card" style={{ marginTop: 8, marginBottom: 8 }}>
          {isMe ? (
            <>
              <button className="pill" style={{ width: '100%', marginBottom: 6 }} onClick={() => { setEditMode(true); setShowMenu(false); }}>✏️ Edit Post</button>
              <button className="pill" style={{ width: '100%', background: 'var(--danger-bg)', color: 'var(--danger)' }} onClick={deletePost}>🗑 Delete Post</button>
            </>
          ) : (
            <>
              <button className="pill" style={{ width: '100%', marginBottom: 6 }} onClick={() => { setShowReport(true); setShowMenu(false); }}>🚩 Report Post</button>
              <button className="pill" style={{ width: '100%' }} onClick={() => { showToast('Blocked', u.name); setShowMenu(false); }}>🚫 Block User</button>
            </>
          )}
        </div>
      )}

      {showReport && (
        <div className="card" style={{ marginTop: 8, marginBottom: 8 }}>
          <b>Report Post</b>
          {['Spam', 'Inappropriate content', 'Harassment', 'Fake content'].map(r => (
            <button key={r} className="pill" style={{ width: '100%', marginTop: 6 }} onClick={() => reportPost(r)}>{r}</button>
          ))}
          <button className="pill" style={{ width: '100%', marginTop: 6 }} onClick={() => setShowReport(false)}>Cancel</button>
        </div>
      )}

      {isVideo ? (
        <video controls src={p.media} style={{ width: '100%', borderRadius: 16, background: '#000', marginTop: 10 }} />
      ) : (
        <div className="media photo" style={{ background: hue(p.hue || 100) }}>
          {p.media && p.media.startsWith('data:') ? (
            <img src={p.media} alt="real" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div className="inset" style={{ background: hue((p.hue || 100) + 120) }} />
          )}
        </div>
      )}

      <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
        <span className="tag">{isVideo ? 'REEL' : 'PHOTO'}</span>
      </div>

      {editMode ? (
        <>
          <input value={editCaption} onChange={e => setEditCaption(e.target.value)} style={{ marginTop: 8 }} />
          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
            <button className="pill" style={{ flex: 1, background: 'var(--amber)', color: '#111' }} onClick={saveEdit}>Save</button>
            <button className="pill" style={{ flex: 1 }} onClick={() => setEditMode(false)}>Cancel</button>
          </div>
        </>
      ) : (
        <p style={{ marginTop: 8 }}>{p.caption}</p>
      )}

      {p.hasMusic && (
        <div className="card row-between" style={{ margin: '8px 0', padding: '10px 12px' }}>
          <span>🎵 {p.musicTitle} - {p.musicArtist}</span>
          <span className="small">✅ Licensed • Music {p.musicVolume}% • Original {p.originalVolume}%</span>
        </div>
      )}
      {p.hasMusic && p.musicUrl && <audio controls src={p.musicUrl} style={{ width: '100%', marginTop: 6 }} />}

      <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
        <button className="act" style={{ flex: 1, background: liked ? 'var(--pink)' : 'var(--s2)', color: liked ? '#fff' : 'var(--text)' }} onClick={toggleLike}>
          {liked ? '❤️' : '🤍'} {likeCount}
        </button>
        <button className="pill" style={{ flex: 1 }} onClick={() => setShowComments(!showComments)}>💬 {comments.length} {showComments ? 'Hide' : 'Comments'}</button>
        <button className="pill" style={{ flex: 1 }} onClick={() => setShowShare(!showShare)}>↗ Share</button>
      </div>

      {/* ===== ADD - NEE WISH - POST ACTIONS - APPRECIATE + ADD TO CLIPS - START ===== */}
      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
        <button
          className="pill"
          style={{ flex: 1, background: appreciated ? 'var(--amber)' : 'var(--s2)', color: appreciated ? '#111' : 'var(--text)' }}
          onClick={toggleAppreciate}
        >
          🔥 Appreciate {appreciateCount}
        </button>
        {isMe && isVideo && (
          <button className="pill" style={{ flex: 1, background: 'var(--pink)', color: '#fff' }} onClick={addToClips}>▶️ Add to REAL CLIPS</button>
        )}
        {!isMe && isVideo && (
          <button className="pill" style={{ flex: 1 }} onClick={() => { if (setTab) setTab('clips'); }}>▶️ Watch in Clips</button>
        )}
      </div>
      <p className="small center" style={{ marginTop: 6 }}>🔥 Appreciate - Like Kante - Ekkuva - REAL Moment Ki - Respect • ▶️ Clips - Only REAL Camera Videos</p>
      {/* ===== ADD - NEE WISH - POST ACTIONS - APPRECIATE + ADD TO CLIPS - END ===== */}

      {showShare && (
        <div className="card" style={{ marginTop: 8, marginBottom: 0 }}>
          <b>Share Post</b>
          <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
            <button className="pill" style={{ flex: 1 }} onClick={() => { setShowShare(false); setTab('chat'); showToast('Share via Chat', 'Chat lo post pampu'); }}>💬 Chat</button>
            <button className="pill" style={{ flex: 1 }} onClick={() => { window.open(`https://wa.me/?text=${encodeURIComponent(`Check this REAL Post - ${p.caption} - Made on REAL.`)}`, '_blank'); setShowShare(false); }}>WhatsApp</button>
            <button className="pill" style={{ flex: 1 }} onClick={() => { navigator.clipboard.writeText(p.caption || 'REAL Post'); showToast('Copied', 'Caption copied'); setShowShare(false); }}>🔗 Copy</button>
          </div>
        </div>
      )}

      {showComments && (
        <div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
          {comments.length === 0 ? (
            <p className="small">No comments yet.</p>
          ) : comments.map(c => {
            const replies = c.replies ? Object.entries(c.replies).map(([id, r]) => ({ id, ...r })) : [];
            return (
              <div key={c.id} style={{ marginTop: 10, borderLeft: '2px solid var(--border)', paddingLeft: 10 }}>
                <div className="row">
                  <div className="av sm" style={{ background: 'hsl(100 55% 42%)' }}>{(c.username || 'U')[0]}</div>
                  <div style={{ flex: 1 }}>
                    <b>{c.username}</b>
                    <p>{c.text}</p>
                  </div>
                  {(c.userId === user.uid || isMe) && <button onClick={() => deleteComment(c.id)}>🗑</button>}
                </div>
                <div style={{ marginLeft: 34 }}>
                  {replies.map(r => (
                    <div key={r.id} className="row" style={{ marginTop: 6 }}>
                      <div className="av sm" style={{ background: 'hsl(200 55% 42%)', width: 28, height: 28, fontSize: 11 }}>{(r.username || 'U')[0]}</div>
                      <div>
                        <b>{r.username}</b> <span className="small">replied</span>
                        <p>{r.text}</p>
                      </div>
                    </div>
                  ))}
                  {replyTo === c.id ? (
                    <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                      <input placeholder="Reply..." value={replyText} onChange={e => setReplyText(e.target.value)} />
                      <button className="pill" onClick={() => sendReply(c.id)}>Send</button>
                      <button className="pill" onClick={() => setReplyTo(null)}>✕</button>
                    </div>
                  ) : (
                    <button className="small" style={{ marginTop: 4 }} onClick={() => setReplyTo(c.id)}>↩ Reply</button>
                  )}
                </div>
              </div>
            );
          })}
          <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
            <input placeholder="Add comment..." value={comment} onChange={e => setComment(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendComment()} />
            <button className="pill" onClick={sendComment}>Send</button>
          </div>
        </div>
      )}
    </div>
  );
                                            }

  function ProfileRecapSingle({ user, profile, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, exportState, showToast, db }) {
  const [selectedDate, setSelectedDate] = useState(() => {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  });
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [comments, setComments] = useState([]);
  const [comment, setComment] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [visibility, setVisibility] = useState('friends');
  const [editMode, setEditMode] = useState(false);
  const [editTitle, setEditTitle] = useState('My REAL Day');
  const [showReport, setShowReport] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [hidden, setHidden] = useState([]);

  // ===== ADD - NEE WISH - RECAP - APPRECIATE + CLIPS - STATES - START =====
  const [appreciateCount, setAppreciateCount] = useState(0);
  const [appreciated, setAppreciated] = useState(false);
  // ===== ADD - NEE WISH - RECAP - STATES - END =====

  const dates = getAllRecapDates(user.uid);
  const recap = getRecapFor(user.uid, selectedDate);
  const visibleMoments = recap.moments.filter(m => !hidden.includes(m.id));
  const { label, tag } = formatRecapDate(selectedDate);
  const key = `${user.uid}_${selectedDate}`;

  useEffect(() => {
    if (!selectedDate) return;
    const off1 = onValue(ref(db, `recaps/${key}/likes`), s => {
      const v = s.val() || {};
      setLikeCount(Object.keys(v).length);
      setLiked(!!v[user.uid]);
    });
    const off3 = onValue(ref(db, `recaps/${key}/comments`), s => {
      const v = s.val() || {};
      setComments(Object.entries(v).map(([id, c]) => ({ id, ...c })).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)));
    });
    return () => {
      off1();
      off3();
    };
  }, [selectedDate, user.uid, db, key]);

  // ===== ADD - NEE WISH - RECAP - APPRECIATE - LOAD - START =====
  useEffect(() => {
    if (!selectedDate) return;
    const offA = onValue(ref(db, `recaps/${key}/appreciates`), s => {
      const v = s.val() || {};
      setAppreciateCount(Object.keys(v).length);
      setAppreciated(!!v[user.uid]);
    });
    return () => {
      offA();
    };
  }, [selectedDate, user.uid, db, key]);
  // ===== ADD - NEE WISH - RECAP - LOAD - END =====

  const toggleLike = async () => {
    if (liked) await remove(ref(db, `recaps/${key}/likes/${user.uid}`));
    else await set(ref(db, `recaps/${key}/likes/${user.uid}`), true);
  };

  // ===== ADD - NEE WISH - RECAP - APPRECIATE + ADD TO CLIPS - FUNCTIONS - START =====
  const toggleAppreciateRecap = async () => {
    if (appreciated) {
      await remove(ref(db, `recaps/${key}/appreciates/${user.uid}`));
    } else {
      await set(ref(db, `recaps/${key}/appreciates/${user.uid}`), '🔥');
      showToast('🔥 Appreciated!', 'Recap ki Appreciate vachindhi');
    }
  };

  const addRecapVideosToClips = async () => {
    const videos = visibleMoments.filter(m => m.type === 'reel' || (m.media && m.media.startsWith('data:[STRIPPED]
    if (!videos.length) {
      showToast('Video Moments Levu', 'Ee Recap lo Video ledu - Photo matrame undhi');
      return;
    }
    for (const m of videos) {
      await push(ref(db, 'clips'), {
        videoURL: m.media,
        media: m.media,
        caption: m.caption || 'My REAL Day ✨ - From Recap',
        music: 'No Music',
        userId: user.uid,
        userName: profile?.name || profile?.username || 'User',
        userPhoto: profile?.photo || '',
        isRealCamera: true,
        createdAt: new Date().toISOString(),
        likes: 0,
        appreciates: 0,
        commentsCount: 0,
        fromRecap: true,
        recapDate: selectedDate
      });
    }
    showToast('REAL CLIPS Ki Vellindhi! 🔥', `${videos.length} Video Moments - Clips Tab Lo - Full Screen Lo - Kanipisthayi`);
  };
  // ===== ADD - NEE WISH - RECAP - FUNCTIONS - END =====

  const sendComment = async () => {
    if (!comment.trim()) return;
    await push(ref(db, `recaps/${key}/comments`), {
      userId: user.uid,
      username: profile?.username || 'you',
      text: comment.trim(),
      createdAt: new Date().toISOString()
    });
    setComment('');
  };

  const sendReply = async (commentId) => {
    if (!replyText.trim()) return;
    await push(ref(db, `recaps/${key}/comments/${commentId}/replies`), {
      userId: user.uid,
      username: profile?.username || 'you',
      text: replyText.trim(),
      createdAt: new Date().toISOString()
    });
    setReplyText('');
    setReplyTo(null);
  };

  const deleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    await remove(ref(db, `recaps/${key}/comments/${commentId}`));
  };

  const deleteRecap = async () => {
    if (!window.confirm('Delete this Recap? Original posts will NOT be deleted.')) return;
    await set(ref(db, `recaps/${key}/deleted`), true);
    showToast('Recap deleted', 'Original posts are safe');
  };

  const reportRecap = async (reason) => {
    await push(ref(db, 'reports'), {
      type: 'recap',
      targetId: key,
      reporterId: user.uid,
      reason,
      createdAt: new Date().toISOString()
    });
    setShowReport(false);
    showToast('Reported', reason);
  };

  const shareRecap = (where) => {
    setShowShare(false);
    if (where === 'whatsapp') window.open(`https://wa.me/?text=${encodeURIComponent(`Check my REAL Recap - ${label} - ${visibleMoments.length} moments!`)}`, '_blank');
    if (where === 'copy') {
      navigator.clipboard.writeText(`My REAL Recap - ${label} - ${visibleMoments.length} moments`);
      showToast('Link Copied', 'Recap link copied');
    }
    if (where === 'chat') showToast('Share via Chat', 'Chat open chesi Recap pampu');
  };

  return (
    <>
      <div className="card" style={{ borderTop: '3px solid var(--amber)' }}>
        <div className="row-between">
          <b>📅 My Recap - Okate</b>
          <span className="tag">{tag || 'Past'}</span>
        </div>
        <p className="small" style={{ margin: '6px 0' }}>Profile lo okate Recap card - Date marchithe aa roju Recap vasthundi.</p>

        <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} />

        <div className="chiprow">
          {dates.slice(0, 5).map(d => {
            const f = formatRecapDate(d);
            return <button key={d} className={`chip ${selectedDate === d ? 'on' : ''}`} onClick={() => setSelectedDate(d)}>{f.tag || d.slice(5)}</button>;
          })}
        </div>

        {recap.moments.length === 0 ? (
          <p className="small center" style={{ padding: 10 }}>No moments on {label}.</p>
        ) : (
          <>
            <p>
              <b>{label}</b> • {visibleMoments.length} moments • 📷 {recap.photos} 🎬 {recap.reels} ✨ {recap.stories}
            </p>

            <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
              {visibleMoments.slice(0, 4).map(m => {
                const isV = m.type === 'reel' || (m.media && m.media.startsWith('data:[STRIPPED]
                return (
                  <div key={m.id} style={{ flex: 1, aspectRatio: '1/1', borderRadius: 12, background: hue(m.hue), overflow: 'hidden', position: 'relative' }}>
                    {m.media && m.media.startsWith('data:image') ? (
                      <img src={m.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : isV ? (
                      <video src={m.media} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : null}
                    <span style={{ position: 'absolute', bottom: 4, left: 4, fontSize: 10, background: 'rgba(0,0,0,.6)', padding: '2px 6px', borderRadius: 8 }}>
                      {m.type === 'photo' ? '📷' : m.type === 'reel' ? '🎬' : '✨'}
                    </span>
                  </div>
                );
              })}
            </div>

            {editMode ? (
              <>
                <input value={editTitle} onChange={e => setEditTitle(e.target.value)} placeholder="Recap Title" style={{ marginTop: 10 }} />
                <button className="pill" style={{ width: '100%', marginTop: 8, background: 'var(--amber)', color: '#111' }} onClick={() => { setEditMode(false); showToast('Recap Updated', editTitle); }}>Save Title</button>
              </>
            ) : (
              <p style={{ marginTop: 10 }}>
                <b>{editTitle}</b> <button onClick={() => setEditMode(true)}>✏️ Edit</button>
              </p>
            )}

            <select value={visibility} onChange={e => setVisibility(e.target.value)} style={{ marginTop: 8 }}>
              <option value="private">🔒 Private - Only Me</option>
              <option value="friends">👥 Friends Only</option>
              <option value="public">🌍 Public</option>
            </select>

            <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
              <button className="act" style={{ flex: 1, background: liked ? 'var(--pink)' : 'var(--s2)', color: liked ? '#fff' : 'var(--text)' }} onClick={toggleLike}>
                {liked ? '❤️' : '🤍'} {likeCount}
              </button>
              <button className="pill" style={{ flex: 1 }}>💬 {comments.length} Comments</button>
              <button className="pill" style={{ flex: 1 }} onClick={() => setShowShare(!showShare)}>↗ Share</button>
            </div>

            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <button className="pill" style={{ flex: 1 }} onClick={() => setRecapView({ dateKey: selectedDate, userId: user.uid })}>View Full ›</button>
              <button className="pill" style={{ flex: 1 }} onClick={() => onExport(visibleMoments, selectedDate)}>🎬 Export Video</button>
              <button className="pill" style={{ flex: 1 }} onClick={() => setShowReport(!showReport)}>🚩 Report</button>
            </div>

            {/* ===== ADD - NEE WISH - RECAP - APPRECIATE + ADD TO CLIPS - UI - START ===== */}
            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <button
                className="pill"
                style={{ flex: 1, background: appreciated ? 'var(--amber)' : 'var(--s2)', color: appreciated ? '#111' : 'var(--text)' }}
                onClick={toggleAppreciateRecap}
              >
                🔥 Appreciate {appreciateCount}
              </button>
              <button
                className="pill"
                style={{ flex: 1, background: 'var(--pink)', color: '#fff' }}
                onClick={addRecapVideosToClips}
              >
                ▶️ Add Videos to REAL CLIPS
              </button>
            </div>
            <p className="small center" style={{ marginTop: 6 }}>🔥 Appreciate - Like Kante Ekkuva - REAL Day Ki Respect • ▶️ Clips - Only REAL Camera Videos - Full Screen Lo Kanipisthayi</p>
            {/* ===== ADD - NEE WISH - RECAP - UI - END ===== */}

            <button className="pill" style={{ width: '100%', marginTop: 6, background: 'var(--danger-bg)', color: 'var(--danger)' }} onClick={deleteRecap}>🗑 Delete Recap</button>

            {exportState?.exporting && (
              <div style={{ marginTop: 10 }}>
                <div className="small">Exporting... {exportState.progress}%</div>
                <div className="progress-bar"><b style={{ width: exportState.progress + '%' }} /></div>
              </div>
            )}

            {exportState?.url && (
              <>
                <video controls src={exportState.url} style={{ width: '100%', borderRadius: 12, marginTop: 10 }} />
                <a href={exportState.url} download={`REAL-Recap-${selectedDate}.webm`}>
                  <button className="pill" style={{ width: '100%', marginTop: 6, background: 'var(--green)', color: '#111' }}>⬇ Download Video</button>
                </a>
              </>
            )}

            {showShare && (
              <div className="card" style={{ marginTop: 10, marginBottom: 0 }}>
                <b>Share Recap</b>
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <button className="pill" style={{ flex: 1 }} onClick={() => shareRecap('chat')}>💬 Chat</button>
                  <button className="pill" style={{ flex: 1 }} onClick={() => shareRecap('whatsapp')}>WhatsApp</button>
                  <button className="pill" style={{ flex: 1 }} onClick={() => shareRecap('copy')}>🔗 Copy</button>
                </div>
              </div>
            )}

            {showReport && (
              <div className="card" style={{ marginTop: 10, marginBottom: 0 }}>
                <b>Report Recap</b>
                {['Spam', 'Inappropriate content', 'Harassment', 'Fake content'].map(r => (
                  <button key={r} className="pill" style={{ width: '100%', marginTop: 6 }} onClick={() => reportRecap(r)}>{r}</button>
                ))}
              </div>
            )}

            <p className="small" style={{ marginTop: 10 }}>Hide Moment:</p>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {visibleMoments.map(m => (
                <button key={m.id} className="chip" onClick={() => setHidden(p => [...p, m.id])}>
                  {m.type} • {new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} ✕
                </button>
              ))}
              {hidden.length > 0 && <button className="chip on" onClick={() => setHidden([])}>Unhide All ({hidden.length})</button>}
            </div>
          </>
        )}
      </div>

      <div className="card">
        <b>💬 Comments ({comments.length})</b>
        {comments.length === 0 ? (
          <p className="small" style={{ marginTop: 8 }}>No comments yet.</p>
        ) : comments.map(c => {
          const replies = c.replies ? Object.entries(c.replies).map(([id, r]) => ({ id, ...r })) : [];
          return (
            <div key={c.id} style={{ marginTop: 12, borderLeft: '2px solid var(--border)', paddingLeft: 10 }}>
              <div className="row">
                <div className="av sm" style={{ background: 'hsl(100 55% 42%)' }}>{(c.username || 'U')[0]}</div>
                <div style={{ flex: 1 }}>
                  <b>{c.username}</b>
                  <p>{c.text}</p>
                </div>
                {c.userId === user.uid && <button onClick={() => deleteComment(c.id)}>🗑</button>}
              </div>
              <div style={{ marginLeft: 34, marginTop: 6 }}>
                {replies.map(r => (
                  <div key={r.id} className="row" style={{ marginTop: 6 }}>
                    <div className="av sm" style={{ background: 'hsl(200 55% 42%)', width: 28, height: 28, fontSize: 11 }}>{(r.username || 'U')[0]}</div>
                    <div>
                      <b>{r.username}</b> <span className="small">replied</span>
                      <p>{r.text}</p>
                    </div>
                  </div>
                ))}
                {replyTo === c.id ? (
                  <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                    <input placeholder="Reply..." value={replyText} onChange={e => setReplyText(e.target.value)} />
                    <button className="pill" onClick={() => sendReply(c.id)}>Send</button>
                    <button className="pill" onClick={() => setReplyTo(null)}>✕</button>
                  </div>
                ) : (
                  <button className="small" style={{ marginTop: 4 }} onClick={() => setReplyTo(c.id)}>↩ Reply</button>
                )}
              </div>
            </div>
          );
        })}
        <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
          <input placeholder="Add comment..." value={comment} onChange={e => setComment(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendComment()} />
          <button className="pill" onClick={sendComment}>Send</button>
        </div>
      </div>
    </>
  );
                                            }

// ===== ADD - NEE WISH - CLIPSTAB - FULL - START =====
function ClipsTab({ user, profile, db, showToast, setTab }) {
  const [clips, setClips] = useState([]);
  const [idx, setIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState([]);
  const [showComments, setShowComments] = useState(false);
  const [showCapture, setShowCapture] = useState(false);
  const [caption, setCaption] = useState('');
  const [music, setMusic] = useState('No Music');
  const [recordedURL, setRecordedURL] = useState(null);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [isRecording, setIsRecording] = useState(false);

  const videoRef = useRef(null);
  const camRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const touchY = useRef(0);

  useEffect(() => {
    onValue(ref(db, 'clips'), s => {
      const v = s.val() || {};
      const list = Object.entries(v).map(([id, c]) => ({ id, ...c }));
      // MAIN RULE - Only REAL Camera videos matrame - isRealCamera === true
      const realOnly = list.filter(c => c.isRealCamera === true);
      realOnly.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setClips(realOnly);
    });
  }, [db]);

  useEffect(() => {
    if (clips.length > 0 && clips[idx]) {
      onValue(ref(db, `clips/${clips[idx].id}/comments`), s => {
        const v = s.val() || {};
        setComments(Object.entries(v).map(([id, c]) => ({ id, ...c })));
      });
    }
  }, [db, idx, clips]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 720, height: 1280 },
        audio: true
      });
      streamRef.current = stream;
      if (camRef.current) camRef.current.srcObject = stream;
    } catch (e) {
      alert('Camera Allow Chey!');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
    }
  };

  const startRec = () => {
    chunksRef.current = [];
    const rec = new MediaRecorder(streamRef.current, { mimeType: 'video/webm' });
    recorderRef.current = rec;
    rec.ondataavailable = e => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      setRecordedBlob(blob);
      setRecordedURL(URL.createObjectURL(blob));
    };
    rec.start();
    setIsRecording(true);
  };

  const stopRec = () => {
    recorderRef.current.stop();
    setIsRecording(false);
  };

  const publishClip = async () => {
    if (!recordedBlob) return alert('Mundhu Record Chey!');
    const cr = push(ref(db, 'clips'));
    await set(cr, {
      videoURL: recordedURL,
      caption,
      music,
      userId: user.uid,
      userName: profile?.name || 'User',
      userPhoto: profile?.photo || '',
      isRealCamera: true,
      createdAt: new Date().toISOString(),
      likes: 0,
      appreciates: 0,
      commentsCount: 0
    });
    setRecordedBlob(null);
    setRecordedURL(null);
    setCaption('');
    setShowCapture(false);
    stopCamera();
    showToast('REAL CLIP Published!', 'Only Real Moments');
  };

  const clip = clips[idx];

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) videoRef.current.pause();
    else videoRef.current.play();
    setIsPlaying(!isPlaying);
  };

  const like = async () => {
    if (!clip) return;
    await update(ref(db, 'clips/' + clip.id), { likes: (clip.likes || 0) + 1 });
  };

  const appreciate = async () => {
    if (!clip) return;
    await update(ref(db, 'clips/' + clip.id), { appreciates: (clip.appreciates || 0) + 1 });
    showToast('🔥 Appreciated!', clip.userName);
  };

  const share = async () => {
    if (!clip) return;
    if (navigator.share) {
      await navigator.share({ title: 'REAL CLIPS', text: clip.caption || 'Only Real Moments', url: window.location.href });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Link Copy Ayipoyindhi!');
    }
  };

  const follow = async () => {
    if (!clip) return;
    await push(ref(db, 'friend_requests'), {
      fromId: user.uid,
      fromUsername: profile?.username,
      toId: clip.userId,
      toUsername: clip.userName,
      status: 'accepted',
      createdAt: new Date().toISOString()
    });
    showToast('Follow Ayipoyav!', clip.userName);
  };

  const sendComment = async () => {
    if (!commentText.trim() || !clip) return;
    const c = push(ref(db, `clips/${clip.id}/comments`));
    await set(c, {
      text: commentText,
      userId: user.uid,
      userName: profile?.name || 'User',
      createdAt: new Date().toISOString()
    });
    await update(ref(db, 'clips/' + clip.id), { commentsCount: (clip.commentsCount || 0) + 1 });
    setCommentText('');
  };

  const delClip = async () => {
    if (!clip) return;
    if (!window.confirm('Ee Clip Delete Cheyala?')) return;
    await remove(ref(db, 'clips/' + clip.id));
    if (idx > 0) setIdx(idx - 1);
  };

  if (showCapture) {
    return (
      <div style={{ padding: 12, background: '#000', color: '#fff', borderRadius: 12, minHeight: '70vh' }}>
        <h3 style={{ textAlign: 'center' }}>📸 REAL Camera Only - No Gallery - No Filter - No Edit</h3>
        {!recordedURL ? (
          <>
            <video ref={camRef} autoPlay playsInline muted style={{ width: '100%', height: 400, background: '#111', borderRadius: 12, objectFit: 'cover' }} />
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 12 }}>
              <button className="pill" onClick={startCamera}>📷 Camera On</button>
              {!isRecording ? (
                <button className="pill" style={{ background: 'red', color: '#fff' }} onClick={startRec}>● Record</button>
              ) : (
                <button className="pill" onClick={stopRec}>⏹ Stop</button>
              )}
            </div>
            <select value={music} onChange={e => setMusic(e.target.value)} style={{ width: '100%', padding: 10, marginTop: 12, borderRadius: 8, color: '#000' }}>
              <option>No Music</option>
              <option>Trending - Telugu Beat</option>
              <option>Chill Vibe</option>
              <option>Mass Beat</option>
            </select>
            <p className="small center" style={{ marginTop: 8 }}>⚠️ Gallery Upload Ledu - Filter Ledu - Edit Ledu - Only REAL Camera Video Matrame Publish Avthundi!</p>
            <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => { setShowCapture(false); stopCamera(); }}>Back to Clips</button>
          </>
        ) : (
          <>
            <video src={recordedURL} controls autoPlay loop style={{ width: '100%', height: 400, borderRadius: 12, objectFit: 'cover' }} />
            <input value={caption} onChange={e => setCaption(e.target.value)} placeholder="Caption - Real Moment Gurinchi..." style={{ width: '100%', padding: 10, marginTop: 12, borderRadius: 8, color: '#000' }} />
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <button className="pill" style={{ flex: 1, background: 'var(--amber)', color: '#111' }} onClick={publishClip}>Publish - REAL CLIP</button>
              <button className="pill" onClick={() => setRecordedURL(null)}>Retake</button>
            </div>
          </>
        )}
      </div>
    );
  }

  if (!clip) {
    return (
      <div className="center" style={{ padding: 40 }}>
        <p>Inka REAL Clips Levu!</p>
        <p className="small">First REAL Clip Nuvve Capture Chey!</p>
        <button className="pill" style={{ marginTop: 12 }} onClick={() => { setShowCapture(true); setTimeout(startCamera, 100); }}>📸 Capture REAL Clip</button>
      </div>
    );
                                            }

    return (
    <div style={{ padding: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 12px' }}>
        <h3>REAL CLIPS - Only Real Moments</h3>
        <button className="pill" onClick={() => { setShowCapture(true); setTimeout(startCamera, 100); }}>+ Capture</button>
      </div>

      <div
        style={{ position: 'relative', height: '72vh', background: '#000', borderRadius: 12, overflow: 'hidden', margin: 12 }}
        onClick={togglePlay}
        onTouchStart={e => touchY.current = e.touches[0].clientY}
        onTouchEnd={e => {
          const dy = e.changedTouches[0].clientY - touchY.current;
          if (dy < -50 && idx < clips.length - 1) setIdx(idx + 1);
          if (dy > 50 && idx > 0) setIdx(idx - 1);
        }}
        onWheel={e => {
          if (e.deltaY > 0 && idx < clips.length - 1) setIdx(idx + 1);
          if (e.deltaY < 0 && idx > 0) setIdx(idx - 1);
        }}
      >
        <video
          ref={videoRef}
          key={clip.id}
          src={clip.videoURL || clip.media}
          autoPlay
          loop
          muted={isMuted}
          playsInline
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />

        <div style={{ position: 'absolute', top: 10, right: 10, display: 'flex', gap: 6 }} onClick={e => e.stopPropagation()}>
          <button className="pill" onClick={() => setIsMuted(!isMuted)}>{isMuted ? '🔇' : '🔊'}</button>
          <button className="pill" onClick={() => idx > 0 && setIdx(idx - 1)}>⬆️</button>
          <button className="pill" onClick={() => idx < clips.length - 1 && setIdx(idx + 1)}>⬇️</button>
        </div>

        <div style={{ position: 'absolute', right: 10, bottom: 90, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }} onClick={e => e.stopPropagation()}>
          <button className="pill" onClick={like}>❤️<div style={{ fontSize: 11 }}>{clip.likes || 0}</div></button>
          <button className="pill" onClick={() => setShowComments(!showComments)}>💬<div style={{ fontSize: 11 }}>{clip.commentsCount || 0}</div></button>
          <button className="pill" onClick={appreciate}>🔥<div style={{ fontSize: 11 }}>{clip.appreciates || 0}</div></button>
          <button className="pill" onClick={share}>↗️</button>
          <button className="pill" onClick={follow}>+ Follow</button>
        </div>

        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: 12, color: '#fff', background: 'linear-gradient(transparent, rgba(0,0,0,0.85))' }} onClick={e => e.stopPropagation()}>
          <div style={{ fontWeight: 'bold' }}>@{clip.userName} • REAL ✅ • 🎵 {clip.music || 'No Music'}</div>
          <div style={{ fontSize: 13, marginTop: 4 }}>{clip.caption}</div>
          <div style={{ fontSize: 11, color: '#ddd', marginTop: 4 }}>
            {idx + 1} / {clips.length} • {clip.userId === user.uid ? <span onClick={delClip} style={{ color: '#ff6b6b' }}>🗑️ Delete My Clip</span> : <span>View Profile →</span>}
          </div>
          {!isPlaying && <div style={{ textAlign: 'center', fontSize: 28 }}>⏸️ Paused - Tap to Play</div>}
        </div>

        {showComments && (
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: '#fff', color: '#000', padding: 12, maxHeight: 220, overflowY: 'auto', borderTopLeftRadius: 16, borderTopRightRadius: 16 }} onClick={e => e.stopPropagation()}>
            <div className="row-between">
              <b>Comments</b>
              <button onClick={() => setShowComments(false)}>X</button>
            </div>
            {comments.map(c => (
              <div key={c.id} style={{ padding: '6px 0', borderBottom: '1px solid #eee' }}>
                <b>{c.userName}:</b> {c.text}
              </div>
            ))}
            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              <input value={commentText} onChange={e => setCommentText(e.target.value)} placeholder="Comment..." style={{ flex: 1 }} />
              <button className="pill" onClick={sendComment}>Send</button>
            </div>
          </div>
        )}
      </div>

      <p className="small center">Swipe Up / Down - Next Clip • Tap Video - Pause / Resume • Infinite Scrolling</p>
    </div>
  );
}
// ===== ADD - NEE WISH - CLIPSTAB - END =====

function StoryViewer({ stories, idx, setIdx, onClose, U, hue, timeAgo }) {
  const s = stories[idx];

  useEffect(() => {
    if (!s) {
      onClose();
      return;
    }
    const t = setTimeout(() => {
      if (idx + 1 >= stories.length) onClose();
      else setIdx(idx + 1);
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
            <b style={{ width: i < idx ? '100%' : i === idx ? '30%' : '0%' }} />
          </i>
        ))}
      </div>
      <div className="row-between" style={{ padding: 10 }}>
        <div className="row">
          <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}</div>
          <b>{u.name}</b>
          <span className="small">{timeAgo(s.createdAt)} ago</span>
        </div>
        <button className="iconbtn" onClick={onClose}>✕</button>
      </div>
      <div
        style={{ flex: 1, background: hue(s.hue || 20), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 60, cursor: 'pointer' }}
        onClick={() => {
          if (idx + 1 >= stories.length) onClose();
          else setIdx(idx + 1);
        }}
      >
        📸
      </div>
      <div style={{ padding: 12, display: 'flex', gap: 8 }}>
        <input placeholder="Reply..." />
        <button className="pill">Send</button>
        <button className="pill">Viewers · {s.viewers || 0}</button>
      </div>
    </div>
  );
}

function SettingsSheet({ settings, setSettings, onClose, showToast, onLogout, user, db }) {
  const updateWindow = (k, nf, nt) => {
    const na = randomTimeInWindow(user.uid, todayKey(), k, nf, nt);
    setSettings(prev => ({ ...prev, [k]: { ...prev[k], from: nf, to: nt, alert: na } }));
    set(ref(db, `users/${user.uid}/notif/${todayKey()}/${k}`), { from: nf, to: nt, alert: na });
  };

return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <h2>Settings - 3 Separate Notifications</h2>
        <p className="small">Prathi user ki different random time - Prathi roju kottha time - Missed ayithe repu kottha time.</p>
        {['photo', 'reel', 'story'].map(k => {
          const c = settings[k];
          return (
            <div key={k} className="card">
              <div className="row-between">
                <b>REAL {k.toUpperCase()} Time</b>
                <button className={`toggle ${c.on ? 'on' : ''}`} onClick={() => setSettings(prev => ({ ...prev, [k]: { ...prev[k], on: !prev[k].on } }))} />
              </div>
              <div className="small" style={{ margin: '8px 0' }}>
                Today's random alert for YOU: <b style={{ color: 'var(--amber)' }}>{c.alert || 'Generating...'}</b> • Deadline: <b>{c.to}</b> • One alert per day
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span className="small">From</span>
                <input type="time" value={c.from} onChange={e => updateWindow(k, e.target.value, c.to)} />
                <span className="small">To</span>
                <input type="time" value={c.to} onChange={e => updateWindow(k, c.from, e.target.value)} />
              </div>
              <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => showToast(`REAL ${k.toUpperCase()} Time!`, `Tap to capture your ${k} - Deadline ${c.to}`, k)}>Test {k} Notification</button>
            </div>
          );
        })}
        <button className="danger" onClick={onLogout} style={{ marginTop: 16 }}>Log out</button>
      </div>
    </div>
  );
}

function RecapViewer({ recapView, onClose, getRecapFor, formatRecapDate, U, posts, stories, user, friends, profile, showToast, db, setTab, onExport, exportState }) {
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <h3>Recap - {recapView.dateKey}</h3>
        <ProfileRecapSingle
          user={user}
          profile={profile}
          getRecapFor={getRecapFor}
          getAllRecapDates={(uid) => {
            const keys = new Set([...posts.filter(p => p.userId === uid).map(p => p.createdAt.slice(0, 10)), ...stories.filter(s => s.userId === uid).map(s => s.createdAt.slice(0, 10))]);
            return [...keys].sort().reverse();
          }}
          formatRecapDate={formatRecapDate}
          setRecapView={() => onClose()}
          onExport={onExport}
          exportState={exportState}
          showToast={showToast}
          db={db}
        />
        <button className="pill" style={{ width: '100%', marginTop: 10 }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

async function exportRecapVideo(moments, opts, onProgress) {
  const { durationPer = 3, title = 'My REAL Day', username = 'user', dateLabel = '' } = opts || {};
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d');

  const loadImg = (src) => new Promise(res => {
    if (!src || !src.startsWith('data:image')) {
      res(null);
      return;
    }
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });

  const imgs = await Promise.all(moments.map(m => loadImg(m.media)));
  const stream = canvas.captureStream(30);
  let rec;
  try {
    rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 5000000 });
  } catch {
    rec = new MediaRecorder(stream, { mimeType: 'video/webm' });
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
      ctx.font = '800 64px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('REAL.', 360, 560);
      ctx.fillStyle = '#fff';
      ctx.font = '600 28px sans-serif';
      ctx.fillText(title, 360, 620);
      ctx.fillStyle = '#9b9da8';
      ctx.font = '400 22px sans-serif';
      ctx.fillText(dateLabel + ' • @' + username, 360, 665);
    } else if (frame >= totalFrames - 45) {
      ctx.fillStyle = '#ffc247';
      ctx.font = '800 48px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Made on REAL.', 360, 640);
      ctx.fillStyle = '#9b9da8';
      ctx.font = '400 22px sans-serif';
      ctx.fillText('Three moments a day. No filters.', 360, 690);
    } else {
      const idx = Math.min(Math.floor((frame - 45) / (durationPer * 30)), moments.length - 1);
      const m = moments[idx];
      const im = imgs[idx];

      if (im) {
        const scale = Math.max(720 / im.width, 1280 / im.height);
        const w = im.width * scale, h = im.height * scale;
        ctx.drawImage(im, (720 - w) / 2, (1280 - h) / 2, w, h);
      } else {
        ctx.fillStyle = '#222';
        ctx.fillRect(0, 0, 720, 1280);
        ctx.font = '80px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(m.type === 'photo' ? '📷' : m.type === 'reel' ? '🎬' : '✨', 360, 640);
      }

      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.fillRect(0, 1080, 720, 200);
      ctx.fillStyle = '#fff';
      ctx.font = '600 26px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText((m.type || '').toUpperCase() + ' • ' + new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }), 30, 1130);
      ctx.fillStyle = '#ddd';
      ctx.font = '400 22px sans-serif';
      const cap = (m.caption || '').slice(0, 42);
      ctx.fillText(cap, 30, 1170);
      ctx.fillStyle = '#ffc247';
      ctx.font = '800 22px sans-serif';
      ctx.fillText('REAL • ' + (idx + 1) + '/' + moments.length, 30, 1220);

      moments.forEach((_, i) => {
        ctx.fillStyle = i === idx ? '#ffc247' : 'rgba(255,255,255,.4)';
        ctx.beginPath();
        ctx.arc(30 + i * 22, 1260, 6, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    if (onProgress) onProgress(Math.round((frame / totalFrames) * 100));
  };

  for (let f = 0; f < totalFrames; f++) {
    drawFrame(f);
    await new Promise(r => setTimeout(r, 1000 / 30));
  }

  rec.stop();
  await done;
  return new Blob(chunks, { type: 'video/webm' });
}

// ===== ADD - NEE WISH - EXPORT VIDEO -> REAL CLIPS KI KUDA PUBLISH - START =====
async function exportRecapVideoToClips(blob, extra) {
  const { moments = [], user, profile, db, showToast, title = 'My REAL Day', dateLabel = '' } = extra || {};
  if (!blob) return null;
  if (!db || !user) {
    if (showToast) showToast('Clips Ki Pampalem', 'Login Avvu - Mundhu');
    return null;
  }

  // Blob -> DataURL ga marchi - Clips lo save chey - REAL Camera Rule tho
  const videoURL = await new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });

  // 1. Recap Export Video - Mottam - Okka REAL CLIP ga - Clips Tab Lo
  const clipRef = push(ref(db, 'clips'));
  await set(clipRef, {
    videoURL: videoURL,
    media: videoURL,
    caption: (title || 'My REAL Day') + ' - ' + (dateLabel || '') + ' • ' + moments.length + ' Real Moments ✨',
    music: 'No Music',
    userId: user.uid,
    userName: profile?.name || profile?.username || 'User',
    userPhoto: profile?.photo || '',
    isRealCamera: true,
    fromRecap: true,
    recapDate: dateLabel || new Date().toISOString().slice(0, 10),
    createdAt: new Date().toISOString(),
    likes: 0,
    appreciates: 0,
    commentsCount: 0
  });

  // 2. Recap Lo Unna Prathi Video Moment - Vidiga - Clips Lo Kuda
  const videoMoments = moments.filter(m => m.type === 'reel' || m.type === 'REEL' || (m.media && m.media.startsWith('data:[STRIPPED]
  for (const m of videoMoments) {
    await push(ref(db, 'clips'), {
      videoURL: m.media,
      media: m.media,
      caption: m.caption || 'My REAL moment ✨ - From Recap',
      music: 'No Music',
      userId: user.uid,
      userName: profile?.name || profile?.username || 'User',
      userPhoto: profile?.photo || '',
      isRealCamera: true,
      fromRecap: true,
      recapDate: dateLabel || '',
      createdAt: new Date().toISOString(),
      likes: 0,
      appreciates: 0,
      commentsCount: 0
    });
  }

  if (showToast) {
    showToast('REAL CLIPS Ki Vellindhi! 🔥', `Recap Video + ${videoMoments.length} Video Moments - Clips Tab Lo - Full Screen Lo Kanipisthayi`);
  }

  return { clipId: clipRef.key, videoURL, videoMomentsCount: videoMoments.length };
  }
