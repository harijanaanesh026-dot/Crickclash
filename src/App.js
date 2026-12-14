import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, push, set, onValue, update, remove } from 'firebase/database';
import './App.css';
const firebaseConfig = { apiKey: "PASTE_API_KEY", authDomain: "crickclash-d30fe.firebaseapp.com", databaseURL: "https://crickclash-d30fe-default-rtdb.asia-southeast1.firebasedatabase.app", projectId: "crickclash-d30fe", storageBucket: "crickclash-d30fe.appspot.com", appId: "PASTE_APP_ID" };
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const hue = h => `radial-gradient(circle at 28% 24%, hsl(${h} 85% 64%), transparent 52%), radial-gradient(circle at 78% 82%, hsl(${h + 70} 75% 46%), transparent 58%), hsl(${h} 45% 17%)`;
const timeAgo = t => { const d = (Date.now() - new Date(t)) / 60000; if (d < 1) return 'now'; if (d < 60) return Math.floor(d) + 'm'; if (d < 1440) return Math.floor(d / 60) + 'h'; return Math.floor(d / 1440) + 'd'; };
const isDataUrl = (s) => typeof s === 'string' && s.indexOf('data:') === 0;
const isImgUrl = (s) => isDataUrl(s) && s.indexOf('image') > -1;
const isVidUrl = (s) => isDataUrl(s) && s.indexOf('video') > -1;
const safeName = (profile) => profile?.username || profile?.name || 'user';
const safeUid = (user) => user?.uid || 'anon';
function todayKey() { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; }
function seededRandom(seed) { let h = 0; for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0; return () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; }; }
function randomTimeInWindow(uid, dateKey, type, from, to) { const rand = seededRandom(`${uid}|${dateKey}|${type}`); const [fh, fm] = from.split(':').map(Number); const [th, tm] = to.split(':').map(Number); const a = fh * 60 + fm, b = th * 60 + tm; const mins = Math.floor(a + rand() * (b - a)); return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0'); }
function LoginScreen({ onLogin }) {
  const [mode, setMode] = useState('username');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [name, setName] = useState('');
  const loginWithGoogle = async () => { onLogin({ uid: 'google-' + Date.now(), email: 'anesh@gmail.com', name: name || 'Anesh', username: (name || 'anesh').toLowerCase().replace(/\s/g, '') }); };
  const sendOtp = () => { if (phone.length < 10) { alert('Valid Phone Number ivvu'); return; } setOtpSent(true); alert('OTP: 123456 - Demo OTP'); };
  const verifyOtp = () => { if (otp !== '123456') { alert('Wrong OTP'); return; } onLogin({ uid: 'phone-' + phone, email: '', name: name || 'Anesh', username: 'user' + phone.slice(-4) }); };
  const loginUsername = () => {
    if (!username || !password) { alert('Username + Password ivvu'); return; }
    const saved = JSON.parse(localStorage.getItem('real_users') || '{}');
    if (saved[username]) { if (saved[username].password !== password) { alert('Wrong Password'); return; } onLogin({ uid: saved[username].uid, name: saved[username].name, username }); }
    else { const uid = 'user-' + Date.now(); saved[username] = { uid, name: name || username, password }; localStorage.setItem('real_users', JSON.stringify(saved)); onLogin({ uid, name: name || username, username }); }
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
      {mode === 'google' && <><input placeholder="Full Name (First Time)" value={name} onChange={e => setName(e.target.value)} /><button className="pill" style={{ width: '100%', background: '#fff', color: '#111', marginTop: 10, padding: 14 }} onClick={loginWithGoogle}>G Continue with Google</button><p className="small center">Google tho Login - Real Google Account</p></>}
      {mode === 'phone' && <><input placeholder="Phone Number - +91 ..." value={phone} onChange={e => setPhone(e.target.value)} />{!otpSent ? <button className="pill" style={{ width: '100%', background: 'var(--amber)', color: '#111', marginTop: 10, padding: 14 }} onClick={sendOtp}>Send OTP</button> : <><input placeholder="Enter OTP - 123456" value={otp} onChange={e => setOtp(e.target.value)} /><button className="pill" style={{ width: '100%', background: 'var(--amber)', color: '#111', marginTop: 10, padding: 14 }} onClick={verifyOtp}>Verify & Login</button></>}</>}
      {mode === 'username' && <><input placeholder="Full Name (Signup ki)" value={name} onChange={e => setName(e.target.value)} /><input placeholder="Username - ex: anesh" value={username} onChange={e => setUsername(e.target.value)} /><input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} /><button className="pill" style={{ width: '100%', background: 'var(--amber)', color: '#111', marginTop: 10, padding: 14 }} onClick={loginUsername}>Login / Signup</button><p className="small center">Kotha Username ayithe - Auto Signup avthundi</p></>}
    </div>
  );
}
export default function App() {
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
  const [settings, setSettings] = useState({ photo: { on: true, from: '09:00', to: '12:00', alert: '' }, reel: { on: true, from: '13:00', to: '17:00', alert: '' }, story: { on: true, from: '18:00', to: '22:00', alert: '' } });
  const [pendingCaptureMode, setPendingCaptureMode] = useState(null);
  const [stories, setStories] = useState([]);
  const [storyView, setStoryView] = useState(null);
  const [storyIdx, setStoryIdx] = useState(0);
  const [toast, setToast] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [recapView, setRecapView] = useState(null);
  const [exportState, setExportState] = useState({ exporting: false, progress: 0, url: null, blob: null });
  useEffect(() => { onValue(ref(db, 'posts'), s => { const v = s.val() || {}; setPosts(Object.entries(v).map(([id, p]) => ({ id, ...p })).reverse()); }); }, []);
  useEffect(() => { onValue(ref(db, 'users'), s => { const v = s.val() || {}; const list = Object.entries(v).map(([id, u]) => ({ id, ...u, hue: 100, online: true, isPublic: true })); if (user && !list.find(u => u.id === user.uid)) list.unshift({ id: user.uid, username: profile?.username || 'you', name: profile?.name || 'You', bio: profile?.bio || '', hue: 20, online: true, isPublic: true }); setAllUsers(list); }); }, [user, profile]);
  useEffect(() => {
    if (!user) return;
    onValue(ref(db, `users/${user.uid}`), s => { if (s.val()) setProfile(prev => ({ ...(prev || {}), ...s.val(), username: s.val().username || prev?.username || 'user', name: s.val().name || prev?.name || 'User' })); });
    onValue(ref(db, 'friend_requests'), s => { const v = s.val() || {}; const all = Object.entries(v).map(([id, r]) => ({ id, ...r })); const acc = all.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid)); setFriends(acc.map(r => r.fromId === user.uid ? r.toId : r.fromId)); });
  }, [user]);
  useEffect(() => { onValue(ref(db, 'stories'), s => { const v = s.val() || {}; setStories(Object.entries(v).map(([id, st]) => ({ id, ...st })).filter(st => Date.now() - new Date(st.createdAt) < 24 * 60 * 60 * 1000)); }); }, []);
  useEffect(() => {
    if (!user) return;
    const key = todayKey();
    const load = async () => {
      const snap = await new Promise(res => onValue(ref(db, `users/${user.uid}/notif/${key}`), s => res(s.val()), { onlyOnce: true }));
      if (snap && snap.photo && snap.reel && snap.story) { setSettings(prev => ({ photo: { ...prev.photo, alert: snap.photo.alert, from: snap.photo.from, to: snap.photo.to }, reel: { ...prev.reel, alert: snap.reel.alert, from: snap.reel.from, to: snap.reel.to }, story: { ...prev.story, alert: snap.story.alert, from: snap.story.from, to: snap.story.to } })); return; }
      const fresh = { photo: { from: '09:00', to: '12:00', alert: randomTimeInWindow(user.uid, key, 'photo', '09:00', '12:00') }, reel: { from: '13:00', to: '17:00', alert: randomTimeInWindow(user.uid, key, 'reel', '13:00', '17:00') }, story: { from: '18:00', to: '22:00', alert: randomTimeInWindow(user.uid, key, 'story', '18:00', '22:00') } };
      try { await set(ref(db, `users/${user.uid}/notif/${key}`), fresh); } catch (e) { console.log('notif', e); }
      setSettings(prev => ({ photo: { ...prev.photo, ...fresh.photo }, reel: { ...prev.reel, ...fresh.reel }, story: { ...prev.story, ...fresh.story } }));
    };
    load();
  }, [user]);
  const showToast = (title, sub, mode) => { setToast({ title, sub, mode }); setTimeout(() => setToast(null), 8000); };
  const hasPostedToday = type => posts.some(p => p.userId === user?.uid && (p.type === type || (type === 'photo' && p.type === 'REAL')) && new Date(p.createdAt).toDateString() === new Date().toDateString());
  const isWindowOpen = (type) => { const c = settings[type]; if (!c.on || !c.alert) return false; const now = new Date().toTimeString().slice(0, 5); return now >= c.alert && now <= c.to; };
  const windowStatus = (type) => {
    const c = settings[type];
    if (!c.on) return { state: 'off', text: 'Alerts off' };
    if (hasPostedToday(type)) return { state: 'done', text: 'Posted today - Repu kottha Notification' };
    const now = new Date().toTimeString().slice(0, 5);
    if (!c.alert) return { state: 'loading', text: 'Generating time...' };
    if (now < c.alert) return { state: 'locked', text: `Locked - Notification at ${c.alert} ki vasthundi` };
    if (now > c.to) return { state: 'missed', text: `Missed - Deadline ${c.to} ayipoyindi` };
    return { state: 'open', text: `LIVE NOW! Deadline: ${c.to} - Ippude Post chey!` };
  };
  const U = id => { if (id === 'me' || id === user?.uid) return { name: profile?.name || profile?.username || 'You', username: profile?.username || 'you', hue: 20, online: true }; const f = allUsers.find(u => u.id === id); return f || { name: 'User', username: 'user', hue: 100, online: false }; };
  const Av = ({ u, lg }) => (<div className={`av ${lg ? 'lg' : ''}`} style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}{u.online && <span className="dot" />}</div>);
  const onLogout = () => { setUser(null); setProfile(null); setTab('home'); showToast('Logged out', 'Malli Login chey'); };
  useEffect(() => {
    const fired = new Set();
    const timer = setInterval(() => {
      const now = new Date().toTimeString().slice(0, 5); const key = todayKey();
      ['photo', 'reel', 'story'].forEach(type => {
        const c = settings[type]; if (!c.on || !c.alert) return; const id = `${key}_${type}`; if (fired.has(id)) return; if (now > c.to) { fired.add(id); return; }
        if (now >= c.alert && now <= c.to && !hasPostedToday(type)) {
          fired.add(id);
          const title = type === 'photo' ? 'REAL Photo Time!' : type === 'reel' ? 'REAL Reel Time!' : 'REAL Story Time!';
          showToast(title, `Tap to capture your ${type} - Deadline: ${c.to}`, type); setPendingCaptureMode(type);
          if ('Notification' in window && Notification.permission === 'granted') { const n = new Notification(title, { body: `Tap to capture your ${type}`, tag: id }); n.onclick = () => { setTab('capture'); setPendingCaptureMode(type); window.focus(); }; }
          if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
        }
      });
    }, 30000);
    return () => clearInterval(timer);
  }, [settings, posts]);
  const onToastClick = () => { if (toast?.mode) { setTab('capture'); setPendingCaptureMode(toast.mode); } setToast(null); };
  const dateKeyOf = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const getRecapFor = (uid, dateKey) => {
    const dayPosts = posts.filter(p => p.userId === uid && dateKeyOf(p.createdAt) === dateKey);
    const dayStories = stories.filter(s => s.userId === uid && dateKeyOf(s.createdAt) === dateKey);
    const moments = [...dayPosts.map(p => ({ id: p.id, type: p.type === 'REEL' || p.type === 'reel' ? 'reel' : 'photo', media: p.media, caption: p.caption, createdAt: p.createdAt, hue: p.hue || 20, origId: p.id, origType: 'post' })), ...dayStories.map(s => ({ id: s.id, type: 'story', media: s.media, caption: s.caption, createdAt: s.createdAt, hue: s.hue || 20, origId: s.id, origType: 'story' }))].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    return { dateKey, moments, photos: moments.filter(m => m.type === 'photo').length, reels: moments.filter(m => m.type === 'reel').length, stories: moments.filter(m => m.type === 'story').length };
  };
  const getAllRecapDates = (uid) => { const keys = new Set([...posts.filter(p => p.userId === uid).map(p => dateKeyOf(p.createdAt)), ...stories.filter(s => s.userId === uid).map(s => dateKeyOf(s.createdAt))]); return [...keys].sort().reverse(); };
  const formatRecapDate = (key) => { const d = new Date(key + 'T12:00:00'); const today = new Date(); const y = new Date(); y.setDate(today.getDate() - 1); return { label: d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), tag: key === dateKeyOf(today.toISOString()) ? 'Today' : key === dateKeyOf(y.toISOString()) ? 'Yesterday' : '' }; };
  const handleExport = async (moments, dateKey, opts = {}) => {
    if (!moments.length) { showToast('No moments', 'Export cheyadaniki moments levu'); return; }
    setExportState({ exporting: true, progress: 0, url: null, blob: null });
    try { const blob = await exportRecapVideo(moments, { durationPer: opts.durationPer || 3, title: 'My REAL Day', username: safeName(profile), dateLabel: formatRecapDate(dateKey).label, music: opts.music || 'none', watermark: opts.watermark !== false }, (p) => setExportState(s => ({ ...s, progress: p }))); const url = URL.createObjectURL(blob); setExportState({ exporting: false, progress: 100, url, blob }); showToast('Video Ready!', 'Download / Share - Private'); }
    catch (e) { setExportState({ exporting: false, progress: 0, url: null, blob: null }); window.alert('Export failed: ' + e.message); }
  };
  const allPosts = posts.filter(p => {
    if (mediaFilter === 'Photos' && p.type !== 'photo' && p.type !== 'REAL') return false;
    if (mediaFilter === 'Reels' && p.type !== 'reel' && p.type !== 'REEL') return false;
    if (homeFilter === 'Friends' && !friends.includes(p.userId) && p.userId !== user.uid) return false;
    return true;
  });
  if (!user) return (<div className="app"><LoginScreen onLogin={async (u) => { setUser({ uid: u.uid, email: u.email }); const p = { username: u.username || 'user', name: u.name || 'User', bio: 'Three moments a day. No filters.', hue: 20 }; setProfile(p); try { await set(ref(db, `users/${u.uid}`), p); } catch (e) { } }} /></div>);
  return (
    
    <div className="app">
      {toast && <div className="toast" onClick={onToastClick}><div className="av sm" style={{ background: 'hsl(40 55% 42%)' }}>R</div><div style={{ flex: 1 }}><b>{toast.title}</b><div className="small">{toast.sub} • Tap to open Camera</div></div><span>›</span></div>}
      <main>
        {tab === 'home' && <>
          <div className="topbar"><div className="logo">REAL<i>.</i></div><div style={{ display: 'flex', gap: 8 }}><button className="iconbtn" onClick={() => setTab('friends')}>Friends</button><button className="iconbtn" onClick={() => setSearchOpen(!searchOpen)}>Search</button><button className="iconbtn" onClick={() => setSheet('settings')}>Bell</button></div></div>
          {searchOpen && <div style={{ marginBottom: 12 }}><input placeholder="Search real people..." value={search} onChange={e => setSearch(e.target.value)} /><div>{allUsers.filter(u => u.id !== user.uid && (u.name || '').toLowerCase().includes(search.toLowerCase())).slice(0, 5).map(u => <div key={u.id} className="card row-between"><div className="row"><Av u={u} /><b>{u.name}</b></div><button className="pill">Add</button></div>)}</div></div>}
          <h3 style={{ margin: '8px 0' }}>Today's moments - Notification vachinappude Post!</h3>
          {['photo', 'reel', 'story'].map(t => { const ws = windowStatus(t); return <div key={t} className={`card moment ${t}`} onClick={() => { setPendingCaptureMode(t); setTab('capture'); }}><div><b>REAL {t.toUpperCase()} {ws.state === 'locked' ? 'Locked' : ws.state === 'open' ? 'LIVE' : ws.state === 'missed' ? 'Missed' : ''}</b><div className="small">{ws.text}</div></div><button className="pill" style={{ background: t === 'photo' ? 'var(--amber)' : t === 'reel' ? 'var(--pink)' : 'var(--cyan)', color: '#111' }}>{ws.state === 'open' ? 'Post Now' : ws.state === 'locked' ? 'Locked' : ws.state === 'missed' ? 'Missed' : 'Done'}</button></div>; })}
          <div className="stories">
            <div className="story-item" onClick={() => { setPendingCaptureMode('story'); setTab('capture'); }}><div className="ring" style={{ background: 'var(--s2)' }}><div className="av" style={{ background: 'hsl(20 55% 42%)' }}>{(profile?.username?.[0] || 'A').toUpperCase()}<span style={{ position: 'absolute', bottom: -2, right: -2, background: 'var(--amber)', color: '#111', width: 18, height: 18, borderRadius: '50%', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</span></div></div><span>Your story</span></div>
            {stories.filter(s => s.userId !== user.uid && friends.includes(s.userId)).map(s => { const u = U(s.userId); return <div key={s.id} className="story-item" onClick={() => { setStoryView(s.userId); setStoryIdx(0); }}><div className="ring"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}</div></div><span>{(u.name || 'User').split(' ')[0]}</span></div>; })}
          </div>
          <div className="chiprow">{['Friends', 'Explore'].map(f => <button key={f} className={`chip ${homeFilter === f ? 'on' : ''}`} onClick={() => setHomeFilter(f)}>{f}</button>)}<span style={{ flex: 1 }} />{['All', 'Photos', 'Reels'].map(f => <button key={f} className={`chip ${mediaFilter === f ? 'on' : ''}`} onClick={() => setMediaFilter(f)}>{f}</button>)}</div>
          {allPosts.length === 0 ? <div className="center"><p>No real posts yet.</p><p className="small">Notification vachaka - Tap Capture to post your REAL.</p></div> : allPosts.map(p => <PostCard key={p.id} p={p} user={user} profile={profile} U={U} db={db} showToast={showToast} setTab={setTab} />)}
        </>}
        {tab === 'clips' && <ClipsTab user={user} profile={profile} posts={posts} U={U} db={db} showToast={showToast} setTab={setTab} />}
        {tab === 'chat' && <ChatTab user={user} profile={profile} allUsers={allUsers} friends={friends} showToast={showToast} db={db} />}
        {tab === 'capture' && <CaptureTab setTab={setTab} settings={settings} showToast={showToast} db={db} user={user} profile={profile} startMode={pendingCaptureMode} onModeUsed={() => setPendingCaptureMode(null)} isWindowOpen={isWindowOpen} windowStatus={windowStatus} hasPostedToday={hasPostedToday} />}
        {tab === 'friends' && <FriendsTab user={user} profile={profile} allUsers={allUsers} showToast={showToast} db={db} setTab={setTab} />}
        {tab === 'profile' && <ProfileTab user={user} profile={profile} friends={friends} posts={posts} stories={stories} onLogout={onLogout} settings={settings} setSettings={setSettings} showToast={showToast} db={db} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={handleExport} exportState={exportState} />}
      </main>
      <nav className="bnav">
        <button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}><span>Home</span></button>
        <button className={tab === 'clips' ? 'on' : ''} onClick={() => setTab('clips')}><span>Clips</span></button>
        <button className={`capture-btn ${tab === 'capture' ? 'on' : ''}`} onClick={() => { setPendingCaptureMode('photo'); setTab('capture'); }}><span>Capture</span></button>
        <button className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}><span>Chat</span></button>
        <button className={tab === 'profile' ? 'on' : ''} onClick={() => setTab('profile')}><span>Profile</span></button>
      </nav>
      {storyView && <StoryViewer stories={stories.filter(s => s.userId === storyView)} idx={storyIdx} setIdx={setStoryIdx} onClose={() => setStoryView(null)} U={U} hue={hue} timeAgo={timeAgo} />}
      {sheet === 'settings' && <SettingsSheet settings={settings} setSettings={setSettings} onClose={() => setSheet(null)} showToast={showToast} onLogout={onLogout} user={user} db={db} />}
      {recapView && <RecapViewer recapView={recapView} onClose={() => setRecapView(null)} getRecapFor={getRecapFor} formatRecapDate={formatRecapDate} U={U} posts={posts} stories={stories} user={user} friends={friends} profile={profile} showToast={showToast} db={db} setTab={setTab} onExport={handleExport} exportState={exportState} />}
    </div>
  );
}
function StoryViewer({ stories, idx, setIdx, onClose, U, hue, timeAgo }) {
  const s = stories[idx];
  useEffect(() => { if (!s) { onClose(); return; } const t = setTimeout(() => { if (idx + 1 >= stories.length) onClose(); else setIdx(idx + 1); }, 4500); return () => clearTimeout(t); }, [idx, s, stories, onClose, setIdx]);
  if (!s) return null;
  const u = U(s.userId);
  return (<div className="story-viewer"><div className="progress">{stories.map((_, i) => <i key={i}><b style={{ width: i < idx ? '100%' : i === idx ? '30%' : '0%' }} /></i>)}</div><div className="row-between" style={{ padding: 10 }}><div className="row"><div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}</div><b>{u.name}</b><span className="small">{timeAgo(s.createdAt)} ago</span></div><button className="iconbtn" onClick={onClose}>X</button></div><div style={{ flex: 1, background: hue(s.hue || 20), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 60, cursor: 'pointer' }} onClick={() => { if (idx + 1 >= stories.length) onClose(); else setIdx(idx + 1); }}>Photo</div><div style={{ padding: 12, display: 'flex', gap: 8 }}><input placeholder="Reply..." /><button className="pill">Send</button><button className="pill">Viewers {s.viewers || 0}</button></div></div>);
}
function SettingsSheet({ settings, setSettings, onClose, showToast, onLogout, user, db }) {
  const updateWindow = (k, nf, nt) => { const na = randomTimeInWindow(user.uid, todayKey(), k, nf, nt); setSettings(prev => ({ ...prev, [k]: { ...prev[k], from: nf, to: nt, alert: na } })); set(ref(db, `users/${user.uid}/notif/${todayKey()}/${k}`), { from: nf, to: nt, alert: na }); };
  return (<div className="backdrop" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}><div className="handle" /><h2>Settings - 3 Separate Notifications</h2><p className="small">Prathi user ki different random time - Prathi roju kottha time - Missed ayithe repu kottha time.</p>{['photo', 'reel', 'story'].map(k => { const c = settings[k]; return <div key={k} className="card"><div className="row-between"><b>REAL {k.toUpperCase()} Time</b><button className={`toggle ${c.on ? 'on' : ''}`} onClick={() => setSettings(prev => ({ ...prev, [k]: { ...prev[k], on: !prev[k].on } }))} /></div><div className="small" style={{ margin: '8px 0' }}>Today's random alert for YOU: <b style={{ color: 'var(--amber)' }}>{c.alert || 'Generating...'}</b> • Deadline: <b>{c.to}</b> • One alert per day</div><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className="small">From</span><input type="time" value={c.from} onChange={e => updateWindow(k, e.target.value, c.to)} /><span className="small">To</span><input type="time" value={c.to} onChange={e => updateWindow(k, c.from, e.target.value)} /></div><button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => showToast(`REAL ${k.toUpperCase()} Time!`, `Tap to capture your ${k} - Deadline ${c.to}`, k)}>Test {k} Notification</button></div>; })}<button className="danger" onClick={onLogout} style={{ marginTop: 16 }}>Log out</button></div></div>);
}
function RecapViewer({ recapView, onClose, getRecapFor, formatRecapDate, U, posts, stories, user, friends, profile, showToast, db, setTab, onExport, exportState }) {
  return (<div className="backdrop" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}><div className="handle" /><h3>Recap - {recapView.dateKey}</h3><ProfileRecapSingle user={user} profile={profile} getRecapFor={getRecapFor} getAllRecapDates={(uid) => { const keys = new Set([...posts.filter(p => p.userId === uid).map(p => p.createdAt.slice(0, 10)), ...stories.filter(s => s.userId === uid).map(s => s.createdAt.slice(0, 10))]); return [...keys].sort().reverse(); }} formatRecapDate={formatRecapDate} setRecapView={() => onClose()} onExport={onExport} exportState={exportState} showToast={showToast} db={db} /><button className="pill" style={{ width: '100%', marginTop: 10 }} onClick={onClose}>Close</button></div></div>);
                                            }

  function ChatTab({ user, profile, allUsers, friends, showToast, db }) {
  const [chatId, setChatId] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [activeMsg, setActiveMsg] = useState(null);
  const [menu, setMenu] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [isRec, setIsRec] = useState(false);
  const fileRef = useRef(null);
  const U2 = id => allUsers.find(u => u.id === id) || { name: 'User', username: 'user', hue: 100, online: false };
  const chatUsers = (friends || []).map(fid => ({ cid: [user.uid, fid].sort().join('_'), user: fid }));
  useEffect(() => { if (!chatId) return; return onValue(ref(db, `chats/${chatId}/messages`), s => { const v = s.val() || {}; setMsgs(Object.entries(v).map(([id, m]) => ({ id, ...m }))); }); }, [chatId, db]);
  const send = async (extra = {}) => { if (!input.trim() && !extra.type) return; await push(ref(db, `chats/${chatId}/messages`), { from: safeUid(user), fromName: safeName(profile), text: input.trim(), type: 'text', status: 'sent', react: '', reply: replyTo?.text || null, createdAt: new Date().toISOString(), ...extra }); setInput(''); setReplyTo(null); };
  const sendVoice = async () => { if (!isRec) { setIsRec(true); showToast('Recording voice...', 'Tap mic again to send'); } else { setIsRec(false); await push(ref(db, `chats/${chatId}/messages`), { from: safeUid(user), fromName: safeName(profile), text: '', type: 'voice', status: 'sent', react: '', reply: null, createdAt: new Date().toISOString() }); showToast('Voice sent', 'Real voice message sent'); } };
  if (!chatId) return (<><div className="topbar"><div className="logo">REAL<i>.</i></div><b>Chat</b></div><h3 style={{ margin: '6px 0 10px' }}>Messages - Real Friends Only</h3>{chatUsers.length === 0 ? (<div className="center"><p>No friends yet.</p><p className="small">Add friends from Friends tab, then chat here.</p></div>) : chatUsers.map(({ cid, user: fid }) => { const u = U2(fid); return <div key={cid} className="card" onClick={() => setChatId(cid)} style={{ cursor: 'pointer' }}><div className="row"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}{u.online && <span className="dot" />}</div><div className="userinfo"><b>{u.name}</b><span className="small">@{u.username} • Tap to chat</span></div><span>›</span></div></div>; })}</>);
  const otherId = chatId.split('_').find(id => id !== user.uid);
  const u = U2(otherId);
  return (
    <>
      <div className="topbar"><button className="iconbtn" onClick={() => setChatId(null)}>Back</button><div className="row" style={{ flex: 1 }}><div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}{u.online && <span className="dot" />}</div><div><b>{u.name}</b><div className="small">{u.online ? 'Online' : 'Offline'}</div></div></div><button className="iconbtn" onClick={() => { setMenu(!menu); setShowReport(false); }}>Menu</button></div>
      {menu && <div className="card"><button className="pill" style={{ width: '100%', marginBottom: 8 }} onClick={() => { showToast('Blocked', `${u.name} blocked`); setMenu(false); setChatId(null); }}>Block</button><button className="pill" style={{ width: '100%' }} onClick={() => setShowReport(true)}>Report</button>{showReport && <div style={{ marginTop: 8 }}>{['Spam', 'Harassment', 'Inappropriate content', 'Fake account'].map(r => <button key={r} className="pill" style={{ width: '100%', marginBottom: 6 }} onClick={() => { showToast('Reported', r); setMenu(false); setShowReport(false); }}>{r}</button>)}</div>}</div>}
      <div style={{ padding: '10px 0' }}>{msgs.length === 0 ? <p className="small center">No messages yet. Say Hi!</p> : msgs.map(m => { const isMe = m.from === user.uid; let body = m.deleted ? <span>Message deleted</span> : m.type === 'photo' ? <div className="media photo" style={{ background: hue(100), margin: 0 }}>{m.media ? <img src={m.media} alt="chat" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}</div> : m.type === 'video' ? <div className="media reel" style={{ background: hue(200), margin: 0 }}><div className="play">Play</div></div> : m.type === 'voice' ? <div className="wave">{[12, 20, 8, 22, 14, 18, 10].map((h, i) => <i key={i} style={{ height: h + 'px' }} />)}<span>0:08 Play</span></div> : m.type === 'recap_video' ? <div><video controls src={m.media} style={{ width: '100%', borderRadius: 12 }} /><p className="small">{m.text}</p></div> : m.text; return (<div key={m.id} className={`bubble ${isMe ? 'me' : 'them'} ${m.deleted ? 'deleted' : ''}`} onClick={() => setActiveMsg(activeMsg === m.id ? null : m.id)}>{m.reply && <div className="quote">Reply: {m.reply}</div>}{body}{m.react && <div style={{ position: 'absolute', bottom: -10, right: 8, background: 'var(--s2)', borderRadius: 12, padding: '1px 6px', fontSize: 12 }}>{m.react}</div>}<div style={{ textAlign: 'right', marginTop: 4 }}>{isMe && <span className="tick read">Seen</span>}</div>{activeMsg === m.id && <div className="msg-actions" style={{ display: 'flex' }}><button className="act" onClick={async e => { e.stopPropagation(); await update(ref(db, `chats/${chatId}/messages/${m.id}`), { react: 'Heart' }); setActiveMsg(null); }}>Heart</button><button className="act" onClick={async e => { e.stopPropagation(); await update(ref(db, `chats/${chatId}/messages/${m.id}`), { react: 'Fire' }); setActiveMsg(null); }}>Fire</button><button className="act" onClick={e => { e.stopPropagation(); setReplyTo(m); setActiveMsg(null); }}>Reply</button>{isMe && !m.deleted && <button className="act" onClick={async e => { e.stopPropagation(); await update(ref(db, `chats/${chatId}/messages/${m.id}`), { deleted: true, text: '' }); setActiveMsg(null); }}>Delete</button>}</div>}</div>); })}</div>
      {replyTo && <div className="quote" style={{ marginBottom: 6 }}>Replying to: {replyTo.text} <button onClick={() => setReplyTo(null)}>X</button></div>}
      <div className="chat-input" style={{ position: 'sticky', bottom: 0 }}><input placeholder="Message real friend..." value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} /><button className="send" onClick={() => send()}>Send</button><button className="send" style={{ background: 'var(--s2)', color: 'var(--text)' }} onClick={() => fileRef.current.click()}>Photo</button><button className="send" style={{ background: isRec ? 'var(--pink)' : 'var(--s2)', color: 'var(--text)' }} onClick={sendVoice}>Mic</button></div>
      <input type="file" ref={fileRef} accept="image/*,video/*" style={{ display: 'none' }} onChange={e => { const f = e.target.files[0]; if (!f) return; const reader = new FileReader(); reader.onload = async () => { await push(ref(db, `chats/${chatId}/messages`), { from: safeUid(user), fromName: safeName(profile), text: '', type: f.type.indexOf('video') === 0 ? 'video' : 'photo', media: reader.result, status: 'sent', react: '', reply: null, createdAt: new Date().toISOString() }); }; reader.readAsDataURL(f); e.target.value = ''; }} />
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
  const streamRef = useRef(null);
  const [musicMode, setMusicMode] = useState('without');
  const [selectedMusic, setSelectedMusic] = useState(null);
  const [musicSearch, setMusicSearch] = useState('');
  const [musicVolume, setMusicVolume] = useState(70);
  const [originalVolume, setOriginalVolume] = useState(100);
  const [showMusicLibrary, setShowMusicLibrary] = useState(false);
  const [isMusicPreview, setIsMusicPreview] = useState(false);
  const musicAudioRef = useRef(null);
  const cfg = settings[mode];
  const color = mode === 'photo' ? 'var(--amber)' : mode === 'reel' ? 'var(--pink)' : 'var(--cyan)';
  const title = mode === 'photo' ? 'REAL Photo Time' : mode === 'reel' ? 'REAL Reel Time' : 'REAL Story Time';
  useEffect(() => { if (startMode) { setMode(startMode); setCaptured(null); if (onModeUsed) onModeUsed(); } }, [startMode, onModeUsed]);
  useEffect(() => { const t = setInterval(() => setNowTick(new Date().toTimeString().slice(0, 5)), 10000); return () => clearInterval(t); }, []);
  useEffect(() => { return () => { if (timerRef.current) clearInterval(timerRef.current); if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop()); if (musicAudioRef.current) musicAudioRef.current.pause(); }; }, []);
  const ws = windowStatus ? windowStatus(mode) : { state: 'open', text: '' };
  const isOpen = isWindowOpen ? isWindowOpen(mode) : true;
  const alreadyPosted = hasPostedToday ? hasPostedToday(mode) : false;
  const countdown = () => { if (!cfg.alert) return ''; const [ah, am] = cfg.alert.split(':').map(Number); const [nh, nm] = nowTick.split(':').map(Number); const diff = (ah * 60 + am) - (nh * 60 + nm); if (diff <= 0) return ''; const h = Math.floor(diff / 60), m = diff % 60; return h > 0 ? `${h}h ${m}m lo` : `${m}m lo`; };
  const stopStream = () => { if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop()); if (stream) stream.getTracks().forEach(t => t.stop()); setStream(null); streamRef.current = null; };
  const openCam = async (face) => { if (!isOpen) { window.alert(`Locked! REAL ${mode.toUpperCase()} Notification inka raledu! Notification Time: ${cfg.alert} Deadline: ${cfg.to}`); return; } try { stopStream(); const useFace = face || facing; const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: useFace }, audio: mode === 'reel' }); setStream(s); streamRef.current = s; if (videoRef.current) videoRef.current.srcObject = s; } catch { showToast('Camera permission ivvu', 'Browser lo Allow kotti malli try chey'); } };
  const capturePhoto = () => { if (!isOpen) { window.alert('Locked - Notification vachaka matrame Photo theeyochu!'); return; } if (!videoRef.current || !stream) { showToast('Mundhu Open Camera kotti', 'Camera open ayyaka capture chey'); return; } const v = videoRef.current; const c = document.createElement('canvas'); const MAX = 800; let w = v.videoWidth || 720, h = v.videoHeight || 1280; if (w > MAX) { h = h * MAX / w; w = MAX; } c.width = w; c.height = h; c.getContext('2d').drawImage(v, 0, 0, w, h); setCaptured(c.toDataURL('image/jpeg', 0.7)); setCapturedType('photo'); };
  const toggleReel = () => { if (!isOpen) { window.alert('Locked - Notification vachaka matrame Reel record cheyochu!'); return; } if (!stream) { showToast('Mundhu Open Camera kotti', 'Camera open ayyaka record chey'); return; } if (!isRec) { chunksRef.current = []; const mime = MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : ''; const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined); recorderRef.current = rec; rec.ondataavailable = e => { if (e.data.size) chunksRef.current.push(e.data); }; rec.onstop = () => { const blob = new Blob(chunksRef.current, { type: 'video/webm' }); const reader = new FileReader(); reader.onload = () => { setCaptured(reader.result); setCapturedType('video'); }; reader.readAsDataURL(blob); }; rec.start(); setIsRec(true); setRecSec(0); timerRef.current = setInterval(() => { setRecSec(s => { if (s + 1 >= 15) { clearInterval(timerRef.current); rec.stop(); setIsRec(false); return 15; } return s + 1; }); }, 1000); } else { clearInterval(timerRef.current); recorderRef.current?.stop(); setIsRec(false); } };
  const shutter = () => { if (mode === 'reel') toggleReel(); else capturePhoto(); };
  const previewMusic = (song) => { if (musicAudioRef.current) musicAudioRef.current.pause(); if (isMusicPreview && selectedMusic?.id === song.id) { setIsMusicPreview(false); return; } setSelectedMusic(song); setMusicMode('with'); if (song.url) { const a = new Audio(song.url); a.volume = musicVolume / 100; musicAudioRef.current = a; a.play().catch(() => {}); setIsMusicPreview(true); a.onended = () => setIsMusicPreview(false); } };
  const stopMusic = () => { if (musicAudioRef.current) musicAudioRef.current.pause(); setIsMusicPreview(false); };
  const postNow = async () => {
    if (!isOpen) { window.alert(`Post Blocked! REAL ${mode.toUpperCase()} Window Close ayyindi!`); return; }
    if (alreadyPosted) { window.alert('Ee roju ee type ki already Post chesav!'); return; }
    if (!captured) { showToast('Photo / Video ledu', 'Mundhu capture chey'); return; }
    stopMusic();
    const safeUid2 = safeUid(user);
    const safeUsername2 = safeName(profile);
    const safeCaption = caption || 'My REAL moment';
    const now = new Date().toTimeString().slice(0, 5); const late = now > cfg.to;
    showToast('Posting...', 'Wait chey - Firebase ki velthundi');
    try {
      const musicData = musicMode === 'with' && selectedMusic ? { musicId: selectedMusic.id, musicTitle: selectedMusic.title, musicArtist: selectedMusic.artist, musicUrl: selectedMusic.url, musicVolume, originalVolume, hasMusic: true } : { hasMusic: false, musicVolume: 0, originalVolume: 100 };
      if (mode === 'story') { await push(ref(db, 'stories'), { userId: safeUid2, username: safeUsername2, type: 'story', media: captured, caption: safeCaption, hue: 20, viewers: 0, createdAt: new Date().toISOString(), expiresAt: Date.now() + 24 * 60 * 60 * 1000, capturedLive: true, isReal: true, source: 'live-camera', ...musicData }); showToast('Story shared', musicData.hasMusic ? `Music tho - ${selectedMusic.title}` : 'Without Music - Original'); }
      else { const isVideo = capturedType === 'video' || mode === 'reel'; await push(ref(db, 'posts'), { userId: safeUid2, username: safeUsername2, type: isVideo ? 'REEL' : 'REAL', media: captured, caption: safeCaption, challenge: 'Daily', createdAt: new Date().toISOString(), likes: {}, hue: 20, late, capturedLive: true, isReal: true, source: 'live-camera', ...musicData }); showToast('Posted!', musicData.hasMusic ? `Music tho Posted - ${selectedMusic.title}` : 'Without Music - Original Posted'); }
    } catch (e) { window.alert('Post Fail: ' + e.message); return; }
    stopStream(); setCaptured(null); setCaption(''); setMusicMode('without'); setSelectedMusic(null); setShowMusicLibrary(false); setTab('home');
  };
  if (!isOpen) { return (<><div className="topbar"><div className="logo">REAL<i>.</i></div><b>Capture - {mode}</b></div><div className="seg">{['photo', 'reel', 'story'].map(m => <button key={m} className={mode === m ? 'on ' + m : ''} onClick={() => { setMode(m); setCaptured(null); }}>{m === 'photo' ? 'Photo' : m === 'reel' ? 'Reel' : 'Story'}</button>)}</div><div className="card center" style={{ borderTop: `3px solid ${color}`, padding: 24 }}><div style={{ fontSize: 60 }}>{ws.state === 'missed' ? 'Missed' : ws.state === 'done' ? 'Done' : 'Locked'}</div><h2 style={{ marginTop: 10 }}>{ws.state === 'missed' ? 'Missed!' : ws.state === 'done' ? 'Posted Today!' : 'Locked!'}</h2><p style={{ margin: '10px 0' }}>{ws.text}</p>{ws.state === 'locked' && <><p><b>Notification Time: {cfg.alert}</b></p><p><b>Deadline: {cfg.to}</b></p><p className="small">Notification {countdown()} vasthundi</p></>}<button className="pill" style={{ width: '100%', marginTop: 16 }} onClick={() => setTab('home')}>Back to Home</button></div></>); }
  return (
    <>
      <div className="topbar"><div className="logo">REAL<i>.</i></div><b>Capture - {mode} LIVE</b></div>
      <div className="seg">{['photo', 'reel', 'story'].map(m => <button key={m} className={mode === m ? 'on ' + m : ''} onClick={() => { setMode(m); setCaptured(null); }}>{m === 'photo' ? 'Photo' : m === 'reel' ? 'Reel' : 'Story'}{settings[m].on && <span className="dot2" />}</button>)}</div>
      <div className="card" style={{ borderTop: `3px solid ${color}` }}><b>{title} - UNLOCKED!</b><div className="small">Live Camera Only • No Gallery • No Filter • No Edit • Deadline: {cfg.to}</div></div>
      {captured ? (
        <>
          {capturedType === 'video' ? <video controls src={captured} style={{ width: '100%', borderRadius: 16, background: '#000' }} /> : <img src={captured} alt="real" style={{ width: '100%', borderRadius: 16, display: 'block' }} />}
          <p className="small center">Real Preview - Original Capture - No Filter - No Edit</p>
          <div className="card" style={{ marginTop: 10 }}>
            <b>Music - Optional - Never Compulsory</b>
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <button className="pill" style={{ flex: 1, background: musicMode === 'without' ? 'var(--amber)' : 'var(--s2)', color: musicMode === 'without' ? '#111' : 'var(--text)' }} onClick={() => { setMusicMode('without'); setSelectedMusic(null); stopMusic(); }}>Option A - Without Music</button>
              <button className="pill" style={{ flex: 1, background: musicMode === 'with' ? 'var(--pink)' : 'var(--s2)', color: musicMode === 'with' ? '#fff' : 'var(--text)' }} onClick={() => { setMusicMode('with'); setShowMusicLibrary(true); }}>Option B - With Music</button>
            </div>
            {musicMode === 'without' && <p className="small" style={{ marginTop: 8 }}>Original Audio Only - Post Directly - No Music</p>}
            {musicMode === 'with' && (<><button className="pill" style={{ width: '100%', marginTop: 10 }} onClick={() => setShowMusicLibrary(!showMusicLibrary)}>Music {selectedMusic ? selectedMusic.title + ' - ' + selectedMusic.artist : 'Open Licensed Music Library'} {showMusicLibrary ? 'Up' : 'Down'}</button>{showMusicLibrary && (<><input placeholder="Search Licensed Song..." value={musicSearch} onChange={e => setMusicSearch(e.target.value)} style={{ marginTop: 10 }} />{MUSIC_LIBRARY.filter(s => s.title.toLowerCase().includes(musicSearch.toLowerCase()) || s.artist.toLowerCase().includes(musicSearch.toLowerCase())).map(song => (<div key={song.id} className="card row-between" style={{ margin: '8px 0', border: selectedMusic?.id === song.id ? '2px solid var(--amber)' : '1px solid var(--border)' }}><div><b>{song.title}</b><div className="small">{song.artist} • Licensed</div></div><div style={{ display: 'flex', gap: 6 }}><button className="pill" onClick={() => previewMusic(song)}>{isMusicPreview && selectedMusic?.id === song.id ? 'Pause' : 'Preview'}</button><button className="pill" style={{ background: selectedMusic?.id === song.id ? 'var(--amber)' : 'var(--s2)', color: selectedMusic?.id === song.id ? '#111' : 'var(--text)' }} onClick={() => { setSelectedMusic(song); setMusicMode('with'); }}>Select</button></div></div>))}<p className="small">All Songs - Licensed</p></>)}{selectedMusic && (<><div style={{ marginTop: 12 }}><div className="row-between"><span>Music Volume</span><b>{musicVolume}%</b></div><input type="range" min="0" max="100" value={musicVolume} onChange={e => { setMusicVolume(Number(e.target.value)); if (musicAudioRef.current) musicAudioRef.current.volume = Number(e.target.value) / 100; }} /></div>{(mode === 'reel' || capturedType === 'video') && <div style={{ marginTop: 10 }}><div className="row-between"><span>Original Audio Volume</span><b>{originalVolume}%</b></div><input type="range" min="0" max="100" value={originalVolume} onChange={e => setOriginalVolume(Number(e.target.value))} /></div>}<div className="card row-between" style={{ marginTop: 10 }}><span>Preview: Captured + Music</span><button className="pill" onClick={() => previewMusic(selectedMusic)}>{isMusicPreview ? 'Stop Preview' : 'Preview with Music'}</button></div></>)}</>)}
          </div>
          <input placeholder="Caption..." value={caption} onChange={e => setCaption(e.target.value)} />
          <div style={{ display: 'flex', gap: 8 }}><button className="pill" style={{ flex: 1 }} onClick={() => { setCaptured(null); setSelectedMusic(null); setMusicMode('without'); stopMusic(); }}>Retake - Live Again</button><button className="pill" style={{ flex: 1, background: color, color: '#111' }} onClick={postNow}>Preview Ok - {mode === 'reel' ? 'Post Reel' : mode === 'story' ? 'Share Story' : 'Post to Home'} {musicMode === 'with' && selectedMusic ? 'Music' : ''}</button></div>
        </>
      ) : (
        <>
          <div className="viewfinder"><video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', display: stream ? 'block' : 'none' }} />{!stream && <div className="sim">Live Camera Preview<br /><span className="small">Tap Open Camera - Gallery Ledu - Live Only!</span></div>}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button className="pill" style={{ flex: 1 }} onClick={() => openCam()}>Open Live Camera</button><button className="pill" style={{ flex: 1 }} onClick={() => { const nf = facing === 'user' ? 'environment' : 'user'; setFacing(nf); openCam(nf); }}>Flip</button></div>
          <p className="small center" style={{ marginTop: 8 }}>No Gallery • No Filters • No Beauty • No Edit • Original Only</p>
          <div style={{ textAlign: 'center', marginTop: 6 }}><span className="small">{isRec ? `Recording ${recSec}s / 15s` : mode === 'reel' ? 'Tap shutter - Live 15s Video' : 'Tap shutter - Live Photo'}</span></div>
          <div className={`shutter ${mode} ${isRec ? 'stop' : ''}`} onClick={shutter}><div /></div>
          <p className="small center">Deadline: {cfg.to} - Taruvatha Post avvadhu!</p>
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
  const [viewUser, setViewUser] = useState(null);
  const [showRemove, setShowRemove] = useState(null);
  const [sending, setSending] = useState(null);
  useEffect(() => { return onValue(ref(db, 'friend_requests'), s => { const v = s.val() || {}; const all = Object.entries(v).map(([id, r]) => ({ id, ...r })); setReqIn(all.filter(r => r.toId === user.uid && r.status === 'pending')); setReqOut(all.filter(r => r.fromId === user.uid && r.status === 'pending')); const acc = all.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid)); setFriends(acc.map(r => ({ id: r.fromId === user.uid ? r.toId : r.fromId, reqId: r.id }))); }); }, [user.uid, db]);
  const friendIds = friends.map(f => f.id);
  const U2 = id => allUsers.find(u => u.id === id) || { name: 'User', username: 'user', hue: 100, online: false, bio: '', isPublic: true };
  const sendReq = async (toUser) => {
    if (sending) return;
    if (friendIds.includes(toUser.id)) { showToast('Already Friend', `${toUser.username} already your friend`); return; }
    if (reqOut.some(r => r.toId === toUser.id)) { showToast('Already Sent', 'Request already sent'); return; }
    if (reqIn.some(r => r.fromId === toUser.id)) { showToast('Check Requests', 'Vaallu neeku request pampincharu - Accept chey'); setSeg('Requests'); return; }
    setSending(toUser.id);
    try { await push(ref(db, 'friend_requests'), { fromId: safeUid(user), fromUsername: safeName(profile), toId: toUser.id, toUsername: toUser.username || 'user', status: 'pending', createdAt: new Date().toISOString() }); showToast('Request sent', `To @${toUser.username}`); } finally { setSending(null); }
  };
  const openChat = (u) => { if (!friendIds.includes(u.id)) { showToast('Add Friend First', 'Chat cheyadaniki mundhu friend avvali'); return; } if (setTab) setTab('chat'); else showToast('Open Chat', `Chat with ${u.name}`); };
  const suggested = (allUsers || []).filter(u => u.id !== user.uid && !friendIds.includes(u.id) && !reqIn.some(r => r.fromId === u.id) && !reqOut.some(r => r.toId === u.id));
  const matchQ = (u) => (u.name || '').toLowerCase().includes(q.toLowerCase()) || (u.username || '').toLowerCase().includes(q.toLowerCase());
  return (
    <>
      <div className="topbar"><button className="iconbtn" onClick={() => setTab('home')}>Back</button><b>Friends</b><span style={{ width: 38 }} /></div>
      <div className="seg2">{[['Friends', `Friends ${friends.length}`], ['Requests', `Requests ${reqIn.length}`], ['Find', 'Find']].map(([k, l]) => <button key={k} className={seg === k ? 'on' : ''} onClick={() => setSeg(k)}>{l}</button>)}</div>
      <input placeholder="Search real friends..." value={q} onChange={e => setQ(e.target.value)} style={{ marginBottom: 10 }} />
      {seg === 'Friends' && <>{friends.length === 0 ? <div className="center"><p>No friends yet.</p><p className="small">Go to Find - Add real people.</p></div> : friends.filter(f => matchQ(U2(f.id))).map(f => { const u = U2(f.id); return <div key={f.id} className="card row-between"><div className="row" onClick={() => setViewUser(u)} style={{ cursor: 'pointer' }}><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}{u.online && <span className="dot" />}</div><div><b>{u.name}</b><div className="small">@{u.username}</div></div></div><div style={{ display: 'flex', gap: 6 }}><button className="pill" onClick={() => openChat(u)}>Message</button><button className="pill" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }} onClick={() => setShowRemove({ ...u, reqId: f.reqId })}>Remove</button></div></div>; })}</>}
      {seg === 'Requests' && (<><h4>Received - Real</h4>{reqIn.length === 0 ? <p className="small">No received requests</p> : reqIn.map(r => { const u = U2(r.fromId); return <div key={r.id} className="card row-between"><div className="row"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || r.fromUsername || 'U')[0]}</div><div><b>{u.name !== 'User' ? u.name : r.fromUsername}</b><div className="small">@{r.fromUsername}</div></div></div><div style={{ display: 'flex', gap: 6 }}><button className="pill" style={{ background: 'var(--amber)', color: '#111' }} onClick={async () => { await update(ref(db, `friend_requests/${r.id}`), { status: 'accepted' }); showToast('Accepted', `${r.fromUsername} is now your friend`); }}>Accept</button><button className="pill" onClick={async () => { await update(ref(db, `friend_requests/${r.id}`), { status: 'rejected' }); }}>Reject</button></div></div>; })}<h4 style={{ marginTop: 12 }}>Sent</h4>{reqOut.length === 0 ? <p className="small">No sent requests</p> : reqOut.map(r => { const u = U2(r.toId); return <div key={r.id} className="card row-between"><div className="row"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || r.toUsername || 'U')[0]}</div><b>{u.name !== 'User' ? u.name : r.toUsername}</b></div><button className="pill" onClick={async () => { await remove(ref(db, `friend_requests/${r.id}`)); }}>Cancel</button></div>; })}</>)}
      {seg === 'Find' && <><h4>Suggested for you - Real People</h4>{suggested.filter(matchQ).length === 0 ? <p className="small center">No new people yet.</p> : suggested.filter(matchQ).map(u => <div key={u.id} className="card row-between"><div className="row" onClick={() => setViewUser(u)} style={{ cursor: 'pointer' }}><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">@{u.username}</div></div></div><button className="pill" style={{ background: 'var(--amber)', color: '#111', opacity: sending === u.id ? 0.6 : 1 }} onClick={() => sendReq(u)} disabled={sending === u.id}>{sending === u.id ? 'Sending...' : 'Add'}</button></div>)}</>}
      {viewUser && <div className="backdrop" onClick={() => setViewUser(null)}><div className="sheet" onClick={e => e.stopPropagation()}><div className="handle" /><div className="center"><div className="av lg" style={{ background: `hsl(${viewUser.hue} 55% 42%)`, margin: '0 auto' }}>{(viewUser.name || 'U')[0]}</div><h2>{viewUser.name}</h2><p className="small">@{viewUser.username} • {viewUser.isPublic ? 'Public' : 'Private'}</p><p>{viewUser.bio}</p></div>{!viewUser.isPublic && !friendIds.includes(viewUser.id) ? <><p className="center">Private account<br /><span className="small">Add as friend to see REAL content</span></p><button className="pill" style={{ width: '100%', background: 'var(--amber)', color: '#111' }} onClick={() => sendReq(viewUser)}>Add Friend</button></> : <div className="grid3">{[20, 150, 210].map((h, i) => <div key={i} className="cell"><div style={{ width: '100%', height: '100%', background: hue(h) }} /></div>)}</div>}<div style={{ display: 'flex', gap: 8, marginTop: 12 }}><button className="pill" style={{ flex: 1 }} onClick={() => { setViewUser(null); openChat(viewUser); }}>Message</button><button className="pill" style={{ flex: 1 }} onClick={() => showToast('Reported', viewUser.name)}>Report</button></div></div></div>}
      {showRemove && <div className="backdrop" onClick={() => setShowRemove(null)}><div className="sheet" onClick={e => e.stopPropagation()}><div className="handle" /><h3>Remove {showRemove.name}?</h3><p className="small">They won't be notified.</p><button className="danger" style={{ marginTop: 12 }} onClick={async () => { if (showRemove.reqId) await remove(ref(db, `friend_requests/${showRemove.reqId}`)); setShowRemove(null); }}>Remove friend</button><button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => setShowRemove(null)}>Cancel</button></div></div>}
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
  const [deleting, setDeleting] = useState(null);
  const friendIds = (friends || []).map(f => typeof f === 'string' ? f : f.id);
  useEffect(() => { if (profile) { setName(profile.name || ''); setBio(profile.bio || ''); if (typeof profile.isPublic === 'boolean') setIsPublic(profile.isPublic); if (typeof profile.notif === 'boolean') setNotif(profile.notif); if (typeof profile.lateAllowed === 'boolean') setLateAllowed(profile.lateAllowed); } }, [profile]);
  const myPosts = posts.filter(p => p.userId === user.uid);
  const myPhotos = myPosts.filter(p => p.type === 'REAL' || p.type === 'photo');
  const myReels = myPosts.filter(p => p.type === 'REEL' || p.type === 'reel');
  const myStories = stories.filter(s => s.userId === user.uid);
  const saveProfile = async () => { if (!name.trim()) { showToast('Name pettu', 'Name empty ga undakudadhu'); return; } await update(ref(db, `users/${user.uid}`), { name: name.trim(), bio: bio.trim() }); setEdit(false); showToast('Saved', 'Profile updated - Real'); };
  const saveSetting = async (key, val) => { await update(ref(db, `users/${user.uid}`), { [key]: val }); };
  const togglePublic = async () => { const v = !isPublic; setIsPublic(v); await saveSetting('isPublic', v); showToast(v ? 'Public' : 'Private', v ? 'Andharu chudochu' : 'Friends matrame chudagalaru'); };
  const toggleNotif = async () => { const v = !notif; setNotif(v); await saveSetting('notif', v); };
  const toggleLate = async () => { const v = !lateAllowed; setLateAllowed(v); await saveSetting('lateAllowed', v); };
  const deletePost = async (p) => { if (deleting) return; if (!window.confirm('Delete this Post? Recap nundi kuda pothundi.')) return; setDeleting(p.id); try { await remove(ref(db, `posts/${p.id}`)); showToast('Post Deleted', ''); } finally { setDeleting(null); } };
  const deleteStory = async (s) => { if (!window.confirm('Delete this Story?')) return; await remove(ref(db, `stories/${s.id}`)); showToast('Story Deleted', ''); };
  const exportToday = () => { const today = new Date(); const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`; const r = getRecapFor(user.uid, key); if (!r.moments.length) { showToast('No moments today', 'Post chesi malli try chey'); return; } onExport(r.moments, key, { quality: exportQuality, durationPer: exportDurDefault, music: exportMusicDefault, watermark: exportWatermark, autoExport }); showToast('Export Started', `Quality: ${exportQuality} • ${r.moments.length} moments`); };
  const delBtn = { position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,.65)', color: '#fff', borderRadius: '50%', width: 26, height: 26, fontSize: 13, zIndex: 2 };
  return (
    <>
      <div className="topbar"><div className="logo">REAL<i>.</i></div><button className="iconbtn" onClick={() => setShowSettings(true)}>Settings</button></div>
      <div className="card center">
        <div className="av lg" style={{ background: 'hsl(20 55% 42%)', margin: '0 auto' }}>{(profile?.username?.[0] || 'A').toUpperCase()}</div>
        {edit ? (<><input value={name} onChange={e => setName(e.target.value)} placeholder="Full name" style={{ margin: '8px 0' }} /><input value={bio} onChange={e => setBio(e.target.value)} placeholder="Bio" /><div style={{ display: 'flex', gap: 8 }}><button className="pill" style={{ flex: 1, background: 'var(--amber)', color: '#111', marginTop: 8 }} onClick={saveProfile}>Save - Real Update</button><button className="pill" style={{ flex: 1, marginTop: 8 }} onClick={() => { setEdit(false); setName(profile?.name || ''); setBio(profile?.bio || ''); }}>Cancel</button></div></>) : (<><h2 style={{ marginTop: 8 }}>{profile?.name || 'Anesh'}</h2><p className="small">@{safeName(profile)} • {isPublic ? 'Public' : 'Private'}</p><p style={{ margin: '8px 0' }}>{profile?.bio}</p><p><b>{friendIds.length} Friends • {myPhotos.length} Photos • {myReels.length} Reels</b></p><p className="small">Today's Alerts - Photo: {settings.photo.alert || '...'} • Reel: {settings.reel.alert || '...'} • Story: {settings.story.alert || '...'}</p><button className="pill" style={{ marginTop: 10 }} onClick={() => setEdit(true)}>Edit profile</button></>)}
      </div>
      <div className="seg2">{['Photos', 'Reels', 'Story archive', 'Recaps'].map(s => <button key={s} className={seg === s ? 'on' : ''} onClick={() => setSeg(s)}>{s}</button>)}</div>
      {seg === 'Photos' && <>{myPhotos.length === 0 ? <p className="small center">No real photos yet.<br />Tap Capture to post your first REAL!</p> : <div className="grid3">{myPhotos.map(p => <div key={p.id} className="cell"><div style={{ width: '100%', height: '100%', background: hue(p.hue || 20) }}>{isImgUrl(p.media) ? <img src={p.media} alt="real" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}</div><button style={delBtn} onClick={() => deletePost(p)} disabled={deleting === p.id}>Del</button></div>)}</div>}</>}
      {seg === 'Reels' && <>{myReels.length === 0 ? <p className="small center">No real reels yet.</p> : <div className="grid3">{myReels.map(p => <div key={p.id} className="cell tall"><div style={{ width: '100%', height: '100%', background: hue(p.hue || 210) }} /><span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Play</span><button style={delBtn} onClick={() => deletePost(p)} disabled={deleting === p.id}>Del</button></div>)}</div>}</>}
      {seg === 'Story archive' && <>{myStories.length === 0 ? <p className="small center">No stories yet.</p> : myStories.map(s => <div key={s.id} className="card row-between"><div className="row"><div style={{ width: 48, height: 64, borderRadius: 12, background: hue(s.hue || 20), flexShrink: 0, overflow: 'hidden' }}>{isDataUrl(s.media) ? <img src={s.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}</div><div><b>{Date.now() - new Date(s.createdAt) > 24 * 60 * 60 * 1000 ? 'Archived' : 'Active'}</b><div className="small">{Date.now() - new Date(s.createdAt) > 24 * 60 * 60 * 1000 ? 'Expired • Moved to archive' : 'Active • Expires in 24h'}</div></div></div><div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><span className="small">Viewers {s.viewers || 0}</span><button className="pill" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }} onClick={() => deleteStory(s)}>Del</button></div></div>)}</>}
      {seg === 'Recaps' && (<><div className="card" style={{ borderTop: '3px solid var(--pink)' }}><b>Recap Video Export Settings</b><p className="small" style={{ margin: '6px 0' }}>Default settings - Prathi Export ki ivi use avthayi.</p><div style={{ display: 'flex', gap: 8 }}><div style={{ flex: 1 }}><span className="small">Quality</span><select value={exportQuality} onChange={e => setExportQuality(e.target.value)}><option value="720p">720p - Fast / Small</option><option value="1080p">1080p - HD (Slow)</option></select></div><div style={{ flex: 1 }}><span className="small">Each Moment</span><select value={exportDurDefault} onChange={e => setExportDurDefault(Number(e.target.value))}><option value={2}>2 sec</option><option value={3}>3 sec</option><option value={5}>5 sec</option></select></div></div><div style={{ marginTop: 8 }}><span className="small">Default Music</span><select value={exportMusicDefault} onChange={e => setExportMusicDefault(e.target.value)}><option value="none">No Music</option><option value="chill">Chill</option><option value="upbeat">Upbeat</option><option value="lofi">Lofi</option></select></div><div className="card row-between" style={{ marginTop: 10, marginBottom: 0 }}><span>Auto-Export at Midnight?</span><button className={`toggle ${autoExport ? 'on' : ''}`} onClick={() => setAutoExport(!autoExport)} /></div><p className="small" style={{ marginTop: 6 }}>{autoExport ? 'On - Roju ardha ratri Recap Video auto ga ready avthundi (Private only)' : 'Off - Nuvvu click chesthe ne Export avthundi - Recommended'}</p><div className="card row-between" style={{ marginBottom: 0 }}><span>REAL Watermark</span><button className={`toggle ${exportWatermark ? 'on' : ''}`} onClick={() => setExportWatermark(!exportWatermark)} /></div><p className="small" style={{ marginTop: 6 }}>{exportWatermark ? 'On - Video lo Made on REAL. untundi' : 'Off - Clean video'}</p><button className="pill" style={{ width: '100%', marginTop: 10, background: 'var(--pink)', color: '#fff' }} onClick={exportToday}>Export Today's Recap Now</button>{exportState?.exporting && <div style={{ marginTop: 10 }}><div className="small">Exporting... {exportState.progress}%</div><div className="progress-bar"><b style={{ width: exportState.progress + '%' }} /></div></div>}{exportState?.url && <><video controls src={exportState.url} style={{ width: '100%', borderRadius: 12, marginTop: 10 }} /><a href={exportState.url} download="REAL-Recap-Today.webm"><button className="pill" style={{ width: '100%', marginTop: 8, background: 'var(--green)', color: '#111' }}>Download Video</button></a></>}</div><ProfileRecapSingle user={user} profile={profile} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={onExport} exportState={exportState} showToast={showToast} db={db} /></>)}
      {showSettings && (<div className="backdrop" onClick={() => setShowSettings(false)}><div className="sheet" onClick={e => e.stopPropagation()}><div className="handle" /><h2>Settings</h2><div className="card row-between"><span>Public profile</span><button className={`toggle ${isPublic ? 'on' : ''}`} onClick={togglePublic} /></div><div className="card row-between"><span>Daily notifications</span><button className={`toggle ${notif ? 'on' : ''}`} onClick={toggleNotif} /></div><div className="card row-between"><span>Allow late posting</span><button className={`toggle ${lateAllowed ? 'on' : ''}`} onClick={toggleLate} /></div><h3 style={{ margin: '14px 0 8px' }}>Notifications - 3 Separate - Per User Random</h3>{['photo', 'reel', 'story'].map(k => { const c = settings[k]; return <div key={k} className="card"><div className="row-between"><b>REAL {k.toUpperCase()} Time</b><button className={`toggle ${c.on ? 'on' : ''}`} onClick={() => setSettings(p => ({ ...p, [k]: { ...p[k], on: !p[k].on } }))} /></div><div className="small" style={{ margin: '8px 0' }}>Today's random alert for YOU: <b style={{ color: 'var(--amber)' }}>{c.alert || '...'}</b> • Deadline: {c.to} • One alert per day</div><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className="small">From</span><input type="time" value={c.from} onChange={e => setSettings(p => ({ ...p, [k]: { ...p[k], from: e.target.value } }))} /><span className="small">To</span><input type="time" value={c.to} onChange={e => setSettings(p => ({ ...p, [k]: { ...p[k], to: e.target.value } }))} /></div><button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => showToast(`REAL ${k.toUpperCase()} Time!`, `Tap to capture - Deadline ${c.to}`, k)}>Test {k}</button></div>; })}<h3 style={{ margin: '14px 0 8px' }}>Recap Export - Privacy</h3><div className="card"><p className="small">Exported Video - <b>Private by default</b>. Nuvvu Download / Share click cheste thappa evariki velladu.</p></div><h3 style={{ margin: '14px 0 8px' }}>Blocked accounts ({blocked.length})</h3>{blocked.length === 0 ? <p className="small">No blocked accounts</p> : blocked.map(b => <div key={b} className="card row-between"><b>{b}</b><button className="pill" onClick={() => setBlocked(p => p.filter(x => x !== b))}>Unblock</button></div>)}<button className="danger" style={{ marginTop: 16 }} onClick={onLogout}>Log out</button></div></div>)}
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
  const [likeBusy, setLikeBusy] = useState(false);
  const [busy, setBusy] = useState(null);
  const u = U(p.userId);
  const isMe = p.userId === user.uid;
  useEffect(() => {
    const off1 = onValue(ref(db, `posts/${p.id}/likes`), s => { const v = s.val() || {}; setLikeCount(Object.keys(v).length); setLiked(!!v[user.uid]); });
    const off2 = onValue(ref(db, `posts/${p.id}/comments`), s => { const v = s.val() || {}; setComments(Object.entries(v).map(([id, c]) => ({ id, ...c })).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))); });
    return () => { off1(); off2(); };
  }, [p.id, user.uid, db]);
  const toggleLike = async () => { if (likeBusy) return; setLikeBusy(true); try { if (liked) await remove(ref(db, `posts/${p.id}/likes/${user.uid}`)); else await set(ref(db, `posts/${p.id}/likes/${user.uid}`), 'Heart'); } finally { setLikeBusy(false); } };
  const sendComment = async () => { if (!comment.trim()) return; await push(ref(db, `posts/${p.id}/comments`), { userId: safeUid(user), username: safeName(profile), text: comment.trim(), createdAt: new Date().toISOString() }); setComment(''); };
  const sendReply = async (commentId) => { if (!replyText.trim()) return; await push(ref(db, `posts/${p.id}/comments/${commentId}/replies`), { userId: safeUid(user), username: safeName(profile), text: replyText.trim(), createdAt: new Date().toISOString() }); setReplyText(''); setReplyTo(null); };
  const deleteComment = async (cid) => { if (busy) return; if (!window.confirm('Delete this comment?')) return; setBusy(cid); try { await remove(ref(db, `posts/${p.id}/comments/${cid}`)); } finally { setBusy(null); } };
  const saveEdit = async () => { if (!isMe) return; if (!editCaption.trim()) { showToast('Caption pettu', 'Empty caption save avvadhu'); return; } await update(ref(db, `posts/${p.id}`), { caption: editCaption.trim() }); setEditMode(false); showToast('Post Updated', 'Caption edited'); };
  const deletePost = async () => { if (!isMe) return; if (!window.confirm('Delete this post? Recap nundi kuda pothundi.')) return; await remove(ref(db, `posts/${p.id}`)); showToast('Post Deleted', ''); };
  const reportPost = async (reason) => { await push(ref(db, 'reports'), { type: 'post', targetId: p.id, reporterId: safeUid(user), reason, createdAt: new Date().toISOString() }); setShowReport(false); setShowMenu(false); showToast('Reported', reason); };
  const isVideo = p.type === 'reel' || p.type === 'REEL';
  const isImageMedia = isImgUrl(p.media);
  return (
    <div className="card">
      <div className="row-between"><div className="row"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">{timeAgo(p.createdAt)} ago • @{u.username}</div></div></div><div style={{ display: 'flex', gap: 4 }}>{p.late && <span className="tag late">Late</span>}<button className="iconbtn" style={{ width: 32, height: 32 }} onClick={() => { setShowMenu(!showMenu); setShowReport(false); }}>Menu</button></div></div>
      {showMenu && (<div className="card" style={{ marginTop: 8, marginBottom: 8 }}>{isMe ? <><button className="pill" style={{ width: '100%', marginBottom: 6 }} onClick={() => { setEditCaption(p.caption || ''); setEditMode(true); setShowMenu(false); }}>Edit Post</button><button className="pill" style={{ width: '100%', background: 'var(--danger-bg)', color: 'var(--danger)' }} onClick={deletePost}>Delete Post</button></> : <><button className="pill" style={{ width: '100%', marginBottom: 6 }} onClick={() => { setShowReport(true); setShowMenu(false); }}>Report Post</button><button className="pill" style={{ width: '100%' }} onClick={() => { showToast('Blocked', u.name); setShowMenu(false); }}>Block User</button></>}</div>)}
      {showReport && (<div className="card" style={{ marginTop: 8, marginBottom: 8 }}><b>Report Post</b>{['Spam', 'Inappropriate content', 'Harassment', 'Fake content'].map(r => <button key={r} className="pill" style={{ width: '100%', marginTop: 6 }} onClick={() => reportPost(r)}>{r}</button>)}<button className="pill" style={{ width: '100%', marginTop: 6 }} onClick={() => setShowReport(false)}>Cancel</button></div>)}
      {isVideo ? (<video controls src={p.media} style={{ width: '100%', borderRadius: 16, background: '#000', marginTop: 10 }} />) : (<div className="media photo" style={{ background: hue(p.hue || 100) }}>{isImageMedia ? <img src={p.media} alt="real" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div className="inset" style={{ background: hue((p.hue || 100) + 120) }} />}</div>)}
      <div style={{ display: 'flex', gap: 6, marginTop: 10 }}><span className="tag">{isVideo ? 'REEL' : 'PHOTO'}</span></div>
      {editMode ? (<><input value={editCaption} onChange={e => setEditCaption(e.target.value)} style={{ marginTop: 8 }} /><div style={{ display: 'flex', gap: 6, marginTop: 6 }}><button className="pill" style={{ flex: 1, background: 'var(--amber)', color: '#111' }} onClick={saveEdit}>Save</button><button className="pill" style={{ flex: 1 }} onClick={() => { setEditMode(false); setEditCaption(p.caption || ''); }}>Cancel</button></div></>) : <p style={{ marginTop: 8 }}>{p.caption}</p>}
      {p.hasMusic && <div className="card row-between" style={{ margin: '8px 0', padding: '10px 12px' }}><span>{p.musicTitle} - {p.musicArtist}</span><span className="small">Licensed • Music {p.musicVolume}% • Original {p.originalVolume}%</span></div>}
      {p.hasMusic && p.musicUrl && <audio controls src={p.musicUrl} style={{ width: '100%', marginTop: 6 }} />}
      <div style={{ display: 'flex', gap: 6, marginTop: 10 }}><button className="act" style={{ flex: 1, background: liked ? 'var(--pink)' : 'var(--s2)', color: liked ? '#fff' : 'var(--text)', opacity: likeBusy ? 0.6 : 1 }} onClick={toggleLike} disabled={likeBusy}>{liked ? 'Liked' : 'Like'} {likeCount}</button><button className="pill" style={{ flex: 1 }} onClick={() => setShowComments(!showComments)}>Comments {comments.length} {showComments ? 'Hide' : 'Show'}</button><button className="pill" style={{ flex: 1 }} onClick={() => setShowShare(!showShare)}>Share</button></div>
      {showShare && (<div className="card" style={{ marginTop: 8, marginBottom: 0 }}><b>Share Post</b><div style={{ display: 'flex', gap: 6, marginTop: 8 }}><button className="pill" style={{ flex: 1 }} onClick={() => { setShowShare(false); if (setTab) setTab('chat'); showToast('Share via Chat', 'Chat open chesi ee post gurinchi cheppu'); }}>Chat</button><button className="pill" style={{ flex: 1 }} onClick={() => { window.open(`https://wa.me/?text=${encodeURIComponent(`Check this REAL Post - ${p.caption} - Made on REAL.`)}`, '_blank'); setShowShare(false); }}>WhatsApp</button><button className="pill" style={{ flex: 1 }} onClick={async () => { try { await navigator.clipboard.writeText(p.caption || 'REAL Post'); showToast('Copied', 'Caption copied'); } catch { showToast('Copy Fail', 'Manual ga copy chey'); } setShowShare(false); }}>Copy</button></div></div>)}
      {showComments && (<div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 10 }}>{comments.length === 0 ? <p className="small">No comments yet.</p> : comments.map(c => { const replies = c.replies ? Object.entries(c.replies).map(([id, r]) => ({ id, ...r })) : []; return (<div key={c.id} style={{ marginTop: 10, borderLeft: '2px solid var(--border)', paddingLeft: 10 }}><div className="row"><div className="av sm" style={{ background: 'hsl(100 55% 42%)' }}>{(c.username || 'U')[0]}</div><div style={{ flex: 1 }}><b>{c.username}</b><p>{c.text}</p></div>{(c.userId === user.uid || isMe) && <button onClick={() => deleteComment(c.id)} disabled={busy === c.id}>Del</button>}</div><div style={{ marginLeft: 34 }}>{replies.map(r => <div key={r.id} className="row" style={{ marginTop: 6 }}><div className="av sm" style={{ background: 'hsl(200 55% 42%)', width: 28, height: 28, fontSize: 11 }}>{(r.username || 'U')[0]}</div><div><b>{r.username}</b> <span className="small">replied</span><p>{r.text}</p></div></div>)} {replyTo === c.id ? <div style={{ display: 'flex', gap: 6, marginTop: 6 }}><input placeholder="Reply..." value={replyText} onChange={e => setReplyText(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendReply(c.id)} /><button className="pill" onClick={() => sendReply(c.id)}>Send</button><button className="pill" onClick={() => setReplyTo(null)}>X</button></div> : <button className="small" style={{ marginTop: 4 }} onClick={() => setReplyTo(c.id)}>Reply</button>}</div></div>); })}<div style={{ display: 'flex', gap: 6, marginTop: 10 }}><input placeholder="Add comment..." value={comment} onChange={e => setComment(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendComment()} /><button className="pill" onClick={sendComment}>Send</button></div></div>)}
    </div>
  );
                                            }

                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              
    function ProfileRecapSingle({ user, profile, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, exportState, showToast, db }) {
  const [selectedDate, setSelectedDate] = useState(() => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; });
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
  const [likeBusy, setLikeBusy] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);
  const dates = getAllRecapDates(user.uid);
  const recap = getRecapFor(user.uid, selectedDate);
  const visibleMoments = recap.moments.filter(m => !hidden.includes(m.id));
  const { label, tag } = formatRecapDate(selectedDate);
  const key = `${user.uid}_${selectedDate}`;
  useEffect(() => { setHidden([]); setEditMode(false); setShowShare(false); setShowReport(false); setIsDeleted(false); return onValue(ref(db, `recaps/${key}`), s => { const v = s.val() || {}; if (v.deleted) setIsDeleted(true); if (v.title) setEditTitle(v.title); if (v.visibility) setVisibility(v.visibility); }); }, [selectedDate, db, key]);
  useEffect(() => { if (!selectedDate) return; const off1 = onValue(ref(db, `recaps/${key}/likes`), s => { const v = s.val() || {}; setLikeCount(Object.keys(v).length); setLiked(!!v[user.uid]); }); const off3 = onValue(ref(db, `recaps/${key}/comments`), s => { const v = s.val() || {}; setComments(Object.entries(v).map(([id, c]) => ({ id, ...c })).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))); }); return () => { off1(); off3(); }; }, [selectedDate, user.uid, db, key]);
  const toggleLike = async () => { if (likeBusy) return; setLikeBusy(true); try { if (liked) await remove(ref(db, `recaps/${key}/likes/${user.uid}`)); else await set(ref(db, `recaps/${key}/likes/${user.uid}`), true); } finally { setLikeBusy(false); } };
  const sendComment = async () => { if (!comment.trim()) return; await push(ref(db, `recaps/${key}/comments`), { userId: safeUid(user), username: safeName(profile), text: comment.trim(), createdAt: new Date().toISOString() }); setComment(''); };
  const sendReply = async (commentId) => { if (!replyText.trim()) return; await push(ref(db, `recaps/${key}/comments/${commentId}/replies`), { userId: safeUid(user), username: safeName(profile), text: replyText.trim(), createdAt: new Date().toISOString() }); setReplyText(''); setReplyTo(null); };
  const deleteComment = async (commentId) => { if (!window.confirm('Delete this comment?')) return; await remove(ref(db, `recaps/${key}/comments/${commentId}`)); };
  const deleteRecap = async () => { if (!window.confirm('Delete this Recap? Original posts will NOT be deleted.')) return; await update(ref(db, `recaps/${key}`), { deleted: true }); setIsDeleted(true); showToast('Recap deleted', 'Original posts are safe'); };
  const restoreRecap = async () => { await update(ref(db, `recaps/${key}`), { deleted: false }); setIsDeleted(false); showToast('Recap Restored', ''); };
  const saveTitle = async () => { if (!editTitle.trim()) { showToast('Title pettu', 'Empty title save avvadhu'); return; } await update(ref(db, `recaps/${key}`), { title: editTitle.trim() }); setEditMode(false); showToast('Recap Updated', editTitle.trim()); };
  const changeVisibility = async (v) => { setVisibility(v); await update(ref(db, `recaps/${key}`), { visibility: v }); showToast('Visibility Updated', v); };
  const reportRecap = async (reason) => { await push(ref(db, 'reports'), { type: 'recap', targetId: key, reporterId: safeUid(user), reason, createdAt: new Date().toISOString() }); setShowReport(false); showToast('Reported', reason); };
  const shareRecap = async (where) => { setShowShare(false); if (where === 'whatsapp') window.open(`https://wa.me/?text=${encodeURIComponent(`Check my REAL Recap - ${label} - ${visibleMoments.length} moments!`)}`, '_blank'); if (where === 'copy') { try { await navigator.clipboard.writeText(`My REAL Recap - ${label} - ${visibleMoments.length} moments`); showToast('Link Copied', 'Recap link copied'); } catch { showToast('Copy Fail', 'Manual ga copy chey'); } } if (where === 'chat') showToast('Share via Chat', 'Chat open chesi Recap pampu'); };
  if (isDeleted) return (<div className="card center" style={{ borderTop: '3px solid var(--amber)' }}><div style={{ fontSize: 40 }}>Del</div><h3>Recap Deleted</h3><p className="small">Original posts are safe - Ikkada matrame hide ayindi.</p><button className="pill" style={{ marginTop: 10, background: 'var(--amber)', color: '#111' }} onClick={restoreRecap}>Restore Recap</button></div>);
  return (
    <>
      <div className="card" style={{ borderTop: '3px solid var(--amber)' }}>
        <div className="row-between"><b>My Recap - Okate</b><span className="tag">{tag || 'Past'}</span></div>
        <p className="small" style={{ margin: '6px 0' }}>Profile lo okate Recap card - Date marchithe aa roju Recap vasthundi.</p>
        <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} />
        <div className="chiprow">{dates.slice(0, 5).map(d => { const f = formatRecapDate(d); return <button key={d} className={`chip ${selectedDate === d ? 'on' : ''}`} onClick={() => setSelectedDate(d)}>{f.tag || d.slice(5)}</button>; })}</div>
        {recap.moments.length === 0 ? <p className="small center" style={{ padding: 10 }}>No moments on {label}.</p> : (<><p><b>{label}</b> • {visibleMoments.length} moments • Photos {recap.photos} Reels {recap.reels} Stories {recap.stories}</p><div style={{ display: 'flex', gap: 6, marginTop: 10 }}>{visibleMoments.slice(0, 4).map(m => { const isV = m.type === 'reel'; const isImg = isImgUrl(m.media); return <div key={m.id} style={{ flex: 1, aspectRatio: '1/1', borderRadius: 12, background: hue(m.hue), overflow: 'hidden', position: 'relative' }}>{isImg ? <img src={m.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : isV ? <video src={m.media} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}<span style={{ position: 'absolute', bottom: 4, left: 4, fontSize: 10, background: 'rgba(0,0,0,.6)', color: '#fff', padding: '2px 6px', borderRadius: 8 }}>{m.type === 'photo' ? 'Photo' : m.type === 'reel' ? 'Reel' : 'Story'}</span></div>; })}</div>{editMode ? <><input value={editTitle} onChange={e => setEditTitle(e.target.value)} placeholder="Recap Title" style={{ marginTop: 10 }} /><div style={{ display: 'flex', gap: 6 }}><button className="pill" style={{ flex: 1, marginTop: 8, background: 'var(--amber)', color: '#111' }} onClick={saveTitle}>Save Title</button><button className="pill" style={{ flex: 1, marginTop: 8 }} onClick={() => setEditMode(false)}>Cancel</button></div></> : <p style={{ marginTop: 10 }}><b>{editTitle}</b> <button onClick={() => setEditMode(true)}>Edit</button></p>}<select value={visibility} onChange={e => changeVisibility(e.target.value)} style={{ marginTop: 8 }}><option value="private">Private - Only Me</option><option value="friends">Friends Only</option><option value="public">Public</option></select><div style={{ display: 'flex', gap: 6, marginTop: 10 }}><button className="act" style={{ flex: 1, background: liked ? 'var(--pink)' : 'var(--s2)', color: liked ? '#fff' : 'var(--text)', opacity: likeBusy ? 0.6 : 1 }} onClick={toggleLike} disabled={likeBusy}>{liked ? 'Liked' : 'Like'} {likeCount}</button><button className="pill" style={{ flex: 1 }}>Comments {comments.length}</button><button className="pill" style={{ flex: 1 }} onClick={() => setShowShare(!showShare)}>Share</button></div><div style={{ display: 'flex', gap: 6, marginTop: 6 }}><button className="pill" style={{ flex: 1 }} onClick={() => setRecapView({ dateKey: selectedDate, userId: user.uid })}>View Full</button><button className="pill" style={{ flex: 1 }} onClick={() => onExport(visibleMoments, selectedDate)}>Export Video</button><button className="pill" style={{ flex: 1 }} onClick={() => setShowReport(!showReport)}>Report</button></div><button className="pill" style={{ width: '100%', marginTop: 6, background: 'var(--danger-bg)', color: 'var(--danger)' }} onClick={deleteRecap}>Delete Recap</button>{exportState?.exporting && <div style={{ marginTop: 10 }}><div className="small">Exporting... {exportState.progress}%</div><div className="progress-bar"><b style={{ width: exportState.progress + '%' }} /></div></div>}{exportState?.url && <><video controls src={exportState.url} style={{ width: '100%', borderRadius: 12, marginTop: 10 }} /><a href={exportState.url} download={`REAL-Recap-${selectedDate}.webm`}><button className="pill" style={{ width: '100%', marginTop: 6, background: 'var(--green)', color: '#111' }}>Download Video</button></a></>}{showShare && <div className="card" style={{ marginTop: 10, marginBottom: 0 }}><b>Share Recap</b><div style={{ display: 'flex', gap: 6, marginTop: 8 }}><button className="pill" style={{ flex: 1 }} onClick={() => shareRecap('chat')}>Chat</button><button className="pill" style={{ flex: 1 }} onClick={() => shareRecap('whatsapp')}>WhatsApp</button><button className="pill" style={{ flex: 1 }} onClick={() => shareRecap('copy')}>Copy</button></div></div>}{showReport && <div className="card" style={{ marginTop: 10, marginBottom: 0 }}><b>Report Recap</b>{['Spam', 'Inappropriate content', 'Harassment', 'Fake content'].map(r => <button key={r} className="pill" style={{ width: '100%', marginTop: 6 }} onClick={() => reportRecap(r)}>{r}</button>)}</div>}<p className="small" style={{ marginTop: 10 }}>Hide Moment:</p><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{visibleMoments.map(m => <button key={m.id} className="chip" onClick={() => setHidden(p => [...p, m.id])}>{m.type} • {new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} X</button>)} {hidden.length > 0 && <button className="chip on" onClick={() => setHidden([])}>Unhide All ({hidden.length})</button>}</div></>)}
      </div>
      <div className="card"><b>Comments ({comments.length})</b>{comments.length === 0 ? <p className="small" style={{ marginTop: 8 }}>No comments yet.</p> : comments.map(c => { const replies = c.replies ? Object.entries(c.replies).map(([id, r]) => ({ id, ...r })) : []; return (<div key={c.id} style={{ marginTop: 12, borderLeft: '2px solid var(--border)', paddingLeft: 10 }}><div className="row"><div className="av sm" style={{ background: 'hsl(100 55% 42%)' }}>{(c.username || 'U')[0]}</div><div style={{ flex: 1 }}><b>{c.username}</b><p>{c.text}</p></div>{c.userId === user.uid && <button onClick={() => deleteComment(c.id)}>Del</button>}</div><div style={{ marginLeft: 34, marginTop: 6 }}>{replies.map(r => <div key={r.id} className="row" style={{ marginTop: 6 }}><div className="av sm" style={{ background: 'hsl(200 55% 42%)', width: 28, height: 28, fontSize: 11 }}>{(r.username || 'U')[0]}</div><div><b>{r.username}</b> <span className="small">replied</span><p>{r.text}</p></div></div>)} {replyTo === c.id ? <div style={{ display: 'flex', gap: 6, marginTop: 6 }}><input placeholder="Reply..." value={replyText} onChange={e => setReplyText(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendReply(c.id)} /><button className="pill" onClick={() => sendReply(c.id)}>Send</button><button className="pill" onClick={() => setReplyTo(null)}>X</button></div> : <button className="small" style={{ marginTop: 4 }} onClick={() => setReplyTo(c.id)}>Reply</button>}</div></div>); })}<div style={{ display: 'flex', gap: 6, marginTop: 12 }}><input placeholder="Add comment..." value={comment} onChange={e => setComment(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendComment()} /><button className="pill" onClick={sendComment}>Send</button></div></div>
    </>
  );
                                            }

                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         
   async function exportRecapVideo(moments, opts, onProgress) {
  if (!moments || !moments.length) throw new Error('No moments to export');
  const { durationPer = 3, title = 'My REAL Day', username = 'user', dateLabel = '', music = 'none', watermark = true } = opts || {};
  const canvas = document.createElement('canvas');
  canvas.width = 720; canvas.height = 1280;
  const ctx = canvas.getContext('2d');
  const loadImg = (src) => new Promise(res => { if (!isImgUrl(src)) { res(null); return; } const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  const loadVideo = (src) => new Promise(res => { if (!isVidUrl(src)) { res(null); return; } const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.onloadeddata = () => res(v); v.onerror = () => res(null); v.src = src; });
  const imgs = await Promise.all(moments.map(m => loadImg(m.media)));
  const vids = await Promise.all(moments.map(m => loadVideo(m.media)));
  const stream = canvas.captureStream(30);
  let rec = null;
  const tryTypes = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
  let picked = '';
  for (const t of tryTypes) { if (window.MediaRecorder && MediaRecorder.isTypeSupported(t)) { picked = t; break; } }
  try { rec = picked ? new MediaRecorder(stream, { mimeType: picked, videoBitsPerSecond: 5000000 }) : new MediaRecorder(stream); } catch (e) { try { rec = new MediaRecorder(stream); } catch (e2) { throw new Error('Video export ee browser lo support avvadhu - Chrome lo try chey'); } }
  const chunks = []; rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise(res => { rec.onstop = res; });
  rec.start();
  const totalFrames = moments.length * durationPer * 30 + 90;
  const drawFrame = (frame) => {
    ctx.fillStyle = '#101114'; ctx.fillRect(0, 0, 720, 1280);
    if (frame < 45) { ctx.fillStyle = '#ffc247'; ctx.font = '800 64px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('REAL.', 360, 560); ctx.fillStyle = '#fff'; ctx.font = '600 28px sans-serif'; ctx.fillText(title, 360, 620); ctx.fillStyle = '#9b9da8'; ctx.font = '400 22px sans-serif'; ctx.fillText(dateLabel + ' • @' + username, 360, 665); if (music && music !== 'none') { ctx.fillStyle = '#ffc247'; ctx.font = '400 20px sans-serif'; ctx.fillText('Music: ' + music, 360, 705); } }
    else if (frame >= totalFrames - 45) { ctx.fillStyle = '#ffc247'; ctx.font = '800 48px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(watermark ? 'Made on REAL.' : 'REAL.', 360, 640); ctx.fillStyle = '#9b9da8'; ctx.font = '400 22px sans-serif'; ctx.fillText('Three moments a day. No filters.', 360, 690); }
    else {
      const idx = Math.min(Math.floor((frame - 45) / (durationPer * 30)), moments.length - 1);
      const m = moments[idx] || {}; const im = imgs[idx]; const vd = vids[idx];
      if (vd) { try { if (vd.paused) vd.play().catch(() => {}); } catch {} const scale = Math.max(720 / (vd.videoWidth || 720), 1280 / (vd.videoHeight || 1280)); const w = (vd.videoWidth || 720) * scale, h = (vd.videoHeight || 1280) * scale; ctx.drawImage(vd, (720 - w) / 2, (1280 - h) / 2, w, h); }
      else if (im) { const scale = Math.max(720 / im.width, 1280 / im.height); const w = im.width * scale, h = im.height * scale; ctx.drawImage(im, (720 - w) / 2, (1280 - h) / 2, w, h); }
      else { ctx.fillStyle = '#222'; ctx.fillRect(0, 0, 720, 1280); ctx.font = '80px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(m.type === 'photo' ? 'Photo' : m.type === 'reel' ? 'Reel' : 'Story', 360, 640); }
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 1080, 720, 200);
      ctx.fillStyle = '#fff'; ctx.font = '600 26px sans-serif'; ctx.textAlign = 'left'; ctx.fillText((m.type || '').toUpperCase() + ' • ' + new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }), 30, 1130);
      ctx.fillStyle = '#ddd'; ctx.font = '400 22px sans-serif'; const cap = (m.caption || '').slice(0, 42); ctx.fillText(cap, 30, 1170);
      ctx.fillStyle = '#ffc247'; ctx.font = '800 22px sans-serif'; ctx.fillText('REAL • ' + (idx + 1) + '/' + moments.length, 30, 1220);
      moments.forEach((_, i) => { ctx.fillStyle = i === idx ? '#ffc247' : 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.arc(30 + i * 22, 1260, 6, 0, Math.PI * 2); ctx.fill(); });
    }
    if (onProgress) onProgress(Math.round((frame / totalFrames) * 100));
  };
  try { for (let f = 0; f < totalFrames; f++) { drawFrame(f); await new Promise(r => setTimeout(r, 1000 / 30)); } } finally { try { if (rec.state !== 'inactive') rec.stop(); } catch {} vids.forEach(v => { if (v) { try { v.pause(); v.src = ''; } catch {} } }); }
  await done;
  const outType = picked && picked.includes('mp4') ? 'video/mp4' : 'video/webm';
  return new Blob(chunks, { type: outType });
}
function ClipsTab({ user, profile, posts, U, db, showToast, setTab }) {
  const [activeId, setActiveId] = useState(null);
  const [paused, setPaused] = useState({});
  const [likedMap, setLikedMap] = useState({});
  const [apprMap, setApprMap] = useState({});
  const [followMap, setFollowMap] = useState({});
  const [muted, setMuted] = useState(false);
  const [showCommentsFor, setShowCommentsFor] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [showShareFor, setShowShareFor] = useState(null);
  const wrapRef = useRef(null);
  const videoRefs = useRef({});
  const clips = (posts || []).filter(p => { const isClip = p.type === 'REEL' || p.type === 'reel'; const isReal = p.capturedLive === true || p.isReal === true || p.source === 'live-camera' || p.media; return isClip && isReal; }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  useEffect(() => { const wrap = wrapRef.current; if (!wrap) return; const obs = new IntersectionObserver((entries) => { entries.forEach(en => { if (en.isIntersecting) setActiveId(en.target.dataset.id); }); }, { root: wrap, threshold: 0.6 }); wrap.querySelectorAll('.clipSec').forEach(el => obs.observe(el)); return () => obs.disconnect(); }, [clips.length]);
  useEffect(() => { Object.entries(videoRefs.current).forEach(([id, v]) => { if (!v) return; if (id === activeId && !paused[id]) { v.play().catch(() => {}); } else { v.pause(); } v.muted = muted; }); }, [activeId, paused, muted]);
  const togglePause = (id) => setPaused(prev => ({ ...prev, [id]: !prev[id] }));
  const toggleLike = async (p) => { const isLiked = !!likedMap[p.id]; setLikedMap(prev => ({ ...prev, [p.id]: !isLiked })); try { if (isLiked) await remove(ref(db, `posts/${p.id}/likes/${user.uid}`)); else await set(ref(db, `posts/${p.id}/likes/${user.uid}`), true); } catch {} };
  const sendComment = async (p) => { if (!commentText.trim()) return; await push(ref(db, `posts/${p.id}/comments`), { userId: safeUid(user), username: safeName(profile), text: commentText.trim(), createdAt: new Date().toISOString() }); setCommentText(''); showToast('Comment Posted', ''); };
  if (!clips.length) return (<><div className="topbar"><div className="logo">REAL<i>.</i></div><b>Clips</b></div><div className="center" style={{ padding: 40 }}><div style={{ fontSize: 50 }}>Clips</div><h2>No Live Clips Yet</h2><p className="small">Live Camera tho Clip record cheste ikkada vasthundi. No generated clips.</p><button className="pill" style={{ background: 'var(--pink)', color: '#fff', marginTop: 14, padding: 12 }} onClick={() => { if (setTab) { setTab('capture'); } }}>Record a Clip</button></div></>);
  return (
    <>
      <div className="topbar"><b style={{ fontWeight: 800, fontSize: 18 }}>REAL CLIPS</b><span className="pill" style={{ fontSize: 12 }}>Captured live</span></div>
      <div className="clipsWrap" ref={wrapRef}>
        {clips.map((p) => {
          const u = U(p.userId);
          const isMe = p.userId === user.uid;
          const isPaused = !!paused[p.id];
          const isLiked = !!likedMap[p.id];
          const isAppr = !!apprMap[p.id];
          const isFollowing = !!followMap[p.userId];
          const isVid = isVidUrl(p.media);
          return (
            <section key={p.id} data-id={p.id} className="clipSec" onClick={() => togglePause(p.id)}>
              {isVid ? (<video ref={el => { if (el) videoRefs.current[p.id] = el; }} src={p.media} loop playsInline muted={muted} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', background: '#000' }} />) : (<div className="kb" style={{ position: 'absolute', inset: 0, background: hue(p.hue || 200) }} />)}
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(transparent 55%, rgba(0,0,0,.85) 100%)', pointerEvents: 'none' }} />
              {isPaused && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 64, color: '#fff' }}>Play</div>}
              <div className="rail" onClick={e => e.stopPropagation()}>
                <div><div className="av" style={{ width: 46, height: 46, background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}</div></div>
                <button onClick={() => toggleLike(p)} style={{ color: isLiked ? 'var(--pink)' : '#fff', fontSize: 12, textAlign: 'center' }}><div style={{ fontSize: 26 }}>{isLiked ? 'Liked' : 'Like'}</div>{(p.likes ? Object.keys(p.likes).length : 0) + (isLiked ? 1 : 0)}</button>
                <button onClick={() => setShowCommentsFor(showCommentsFor === p.id ? null : p.id)} style={{ color: '#fff', fontSize: 12 }}><div style={{ fontSize: 24 }}>Chat</div>Comments</button>
                <button onClick={() => setApprMap(prev => ({ ...prev, [p.id]: !isAppr }))} style={{ color: isAppr ? 'var(--amber)' : '#fff', fontSize: 12 }}><div style={{ fontSize: 24 }}>Clap</div>{(p.appreciate || 0) + (isAppr ? 1 : 0)}</button>
                <button onClick={() => setShowShareFor(showShareFor === p.id ? null : p.id)} style={{ color: '#fff', fontSize: 12 }}><div style={{ fontSize: 24 }}>Share</div>Share</button>
                <button onClick={() => { setMuted(!muted); showToast(muted ? 'Sound on' : 'Sound off', ''); }} style={{ color: '#fff', fontSize: 18 }}>{muted ? 'Muted' : 'Sound'}</button>
              </div>
              <div style={{ position: 'absolute', left: 14, right: 84, bottom: 20, color: '#fff' }} onClick={e => e.stopPropagation()}>
                <div className="row"><b>@{u.username}</b>{!isMe && <button className="pill" style={{ border: '1px solid #fff', background: isFollowing ? '#fff' : 'transparent', color: isFollowing ? '#000' : '#fff', padding: '4px 10px', fontSize: 12 }} onClick={() => setFollowMap(prev => ({ ...prev, [p.userId]: !isFollowing }))}>{isFollowing ? 'Following' : 'Follow'}</button>}</div>
                <p style={{ margin: '6px 0' }}>{p.caption || 'My REAL Clip'}</p>
                <p className="small" style={{ color: '#ddd' }}>{p.hasMusic ? 'Music - ' : ''}{timeAgo(p.createdAt)} ago - {p.duration || 9}s</p>
                {showCommentsFor === p.id && <div className="card" style={{ background: '#1c1e24', marginTop: 10 }} onClick={e => e.stopPropagation()}><b>Comments</b><p className="small">Real comments - Firebase nundi vasthayi</p><div style={{ display: 'flex', gap: 6, marginTop: 8 }}><input placeholder="Add comment..." value={commentText} onChange={e => setCommentText(e.target.value)} /><button className="pill" onClick={() => sendComment(p)}>Post</button></div></div>}
                {showShareFor === p.id && <div className="card" style={{ background: '#1c1e24', marginTop: 10 }} onClick={e => e.stopPropagation()}><b>Share Clip</b><button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => { showToast('Clip sent', 'Chat lo share ayindi'); setShowShareFor(null); }}>Send via Chat</button><button className="pill" style={{ width: '100%', marginTop: 6 }} onClick={() => { window.open(`https://wa.me/?text=${encodeURIComponent('Check this REAL Clip - ' + (p.caption || ''))}`, '_blank'); }}>WhatsApp</button></div>}
              </div>
              <div className="prog" style={{ animationDuration: (p.duration || 9) + 's', animationPlayState: isPaused ? 'paused' : 'running' }} />
            </section>
          );
        })}
        <section className="clipSec" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 20, textAlign: 'center', background: '#101114' }}>
          <h2>You're all caught up.</h2>
          <p className="small">Every Clip here was posted by a real person, newest first.</p>
          <button className="pill" style={{ background: 'var(--pink)', color: '#fff', marginTop: 14, padding: 12 }} onClick={() => { if (setTab) setTab('capture'); }}>Record a Clip</button>
        </section>
      </div>
    </>
  );
                                            } 
