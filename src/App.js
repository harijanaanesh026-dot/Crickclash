import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import { getDatabase, ref, push, set, onValue } from 'firebase/database';
import './App.css';

// --- NEE FIREBASE CONFIG ---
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

const hue = h => `radial-gradient(circle at 28% 24%, hsl(${h} 85% 64%), transparent 52%), radial-gradient(circle at 78% 82%, hsl(${h + 70} 75% 46%), transparent 58%), hsl(${h} 45% 17%)`;
const randTime = (from, to) => { const [fh, fm] = from.split(':').map(Number), [th, tm] = to.split(':').map(Number); const a = fh * 60 + fm, b = th * 60 + tm; const r = a + Math.floor(Math.random() * (b - a)); return String(Math.floor(r / 60)).padStart(2, '0') + ':' + String(r % 60).padStart(2, '0'); };
const timeAgo = t => { const d = (Date.now() - new Date(t)) / 60000; if (d < 1) return 'now'; if (d < 60) return Math.floor(d) + 'm'; if (d < 1440) return Math.floor(d / 60) + 'h'; return Math.floor(d / 1440) + 'd'; };
const COLORS = ['#e4572e', '#17a398', '#7b5ea7', '#f2a541', '#2e86ab', '#c44569'];

const DEMO_USERS = [
  { id: 'u1', name: 'Maya Chen', username: 'maya.chen', hue: 150, online: true, bio: 'Coffee + mornings', isPublic: true },
  { id: 'u2', name: 'Jonas Weber', username: 'jonas.w', hue: 210, online: true, bio: 'Berlin vibes', isPublic: true },
  { id: 'u3', name: 'Priya Nair', username: 'priya.nair', hue: 280, online: false, bio: 'Food lover', isPublic: false },
  { id: 'u4', name: 'Theo Laurent', username: 'theo.l', hue: 30, online: true, bio: 'Paris', isPublic: true },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [tab, setTab] = useState('home');
  const [posts, setPosts] = useState([]);
  const [allUsers, setAllUsers] = useState(DEMO_USERS);
  const [friends, setFriends] = useState(['u1', 'u2', 'u3', 'u4']);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [homeFilter, setHomeFilter] = useState('Friends');
  const [mediaFilter, setMediaFilter] = useState('All');
  const [email, setEmail] = useState(''); const [pass, setPass] = useState(''); const [uname, setUname] = useState('');
  const [settings, setSettings] = useState({
    photo: { on: true, from: '09:00', to: '12:00', alert: randTime('09:00', '12:00') },
    reel: { on: true, from: '13:00', to: '17:00', alert: randTime('13:00', '17:00') },
    story: { on: true, from: '18:00', to: '22:00', alert: randTime('18:00', '22:00') }
  });
  const [stories, setStories] = useState([
    { id: 's1', user: 'me', hue: 20, time: Date.now() - 1000000, viewers: 3, expired: false },
    { id: 's2', user: 'u1', hue: 150, time: Date.now() - 2000000, viewers: 0, expired: false },
    { id: 's3', user: 'u2', hue: 210, time: Date.now() - 3000000, viewers: 0, expired: false },
    { id: 's4', user: 'u1', hue: 150, time: Date.now() - 1000 * 60 * 60 * 30, viewers: 2, expired: true },
  ]);
  const [storyView, setStoryView] = useState(null);
  const [storyIdx, setStoryIdx] = useState(0);
  const [toast, setToast] = useState(null);
  const [sheet, setSheet] = useState(null);

  useEffect(() => { onAuthStateChanged(auth, u => setUser(u)); }, []);
  useEffect(() => {
    onValue(ref(db, 'posts'), s => { const v = s.val() || {}; setPosts(Object.entries(v).map(([id, p]) => ({ id, ...p })).reverse()); });
    onValue(ref(db, 'users'), s => { const v = s.val() || {}; if (Object.keys(v).length) setAllUsers([...DEMO_USERS, ...Object.entries(v).map(([id, u]) => ({ id, ...u, hue: 100, online: true, isPublic: true }))]); });
  }, []);
  useEffect(() => { if (user) onValue(ref(db, `users/${user.uid}`), s => setProfile(s.val())); }, [user]);

  const showToast = (title, sub, mode) => { setToast({ title, sub, mode }); setTimeout(() => setToast(null), 6000); };
  const hasPostedToday = type => posts.some(p => p.userId === user?.uid && p.type === type && new Date(p.createdAt).toDateString() === new Date().toDateString());
  const statusFor = type => { const c = settings[type]; if (!c.on) return 'Alerts off'; if (hasPostedToday(type)) return 'Posted today'; const now = new Date().toTimeString().slice(0, 5); if (now > c.to) return 'Missed'; return `Alert at ${c.alert}`; };
  const U = id => id === 'me' ? { name: profile?.username || 'Alex Rivera', username: profile?.username || 'alex.real', hue: 20, online: true } : allUsers.find(u => u.id === id) || { name: 'User', username: 'user', hue: 100, online: false };
  const Av = ({ u, lg }) => <div className={`av ${lg ? 'lg' : ''}`} style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.name[0]}{u.online && <span className="dot" />}</div>;
  const signup = async () => { try { const r = await createUserWithEmailAndPassword(auth, email, pass); await set(ref(db, `users/${r.user.uid}`), { username: uname, name: uname, bio: 'Three moments a day. No filters.', color: COLORS[Math.floor(Math.random() * COLORS.length)] }); alert('Account created!'); } catch (e) { alert(e.message); } };
  const login = async () => { try { await signInWithEmailAndPassword(auth, email, pass); } catch (e) { alert(e.message); } };

  if (!user) return (
    <div className="app"><div className="login center"><div className="logo" style={{ fontSize: 48 }}>REAL<i>.</i></div><p className="tagline">Three moments a day. No filters.</p>
      <input placeholder="Username" value={uname} onChange={e => setUname(e.target.value)} /><input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} /><input placeholder="Password" type="password" value={pass} onChange={e => setPass(e.target.value)} />
      <button className="pill" onClick={signup} style={{ width: '100%', background: 'var(--amber)', color: '#111', padding: 14 }}>SIGN UP</button><button className="pill" onClick={login} style={{ width: '100%', marginTop: 8 }}>LOGIN</button></div></div>
  );

  const seedPosts = [
    { id: 'seed1', user: 'u1', type: 'photo', hue: 150, caption: 'Morning coffee ☕', likes: 12, late: false, createdAt: new Date(Date.now() - 1000 * 60 * 32).toISOString(), comments: [{ username: 'jonas.w', text: 'So real!' }] },
    { id: 'seed2', user: 'u2', type: 'reel', hue: 210, caption: 'Berlin street 🎬', likes: 8, late: true, createdAt: new Date(Date.now() - 1000 * 60 * 65).toISOString(), comments: [] },
  ];
  const allPosts = [...posts, ...seedPosts].filter(p => {
    if (mediaFilter === 'Photos' && p.type !== 'photo' && p.type !== 'REAL') return false;
    if (mediaFilter === 'Reels' && p.type !== 'reel' && p.type !== 'REEL') return false;
    if (homeFilter === 'Friends' && !friends.includes(p.user) && p.userId !== user.uid && p.user !== 'me') return false;
    return true;
  });

  return (
    <div className="app">
      {toast && <div className="toast" onClick={() => { if (toast.mode && toast.mode !== 'chat') setTab('capture'); setToast(null); }}><div className="av sm" style={{ background: 'hsl(40 55% 42%)' }}>R</div><div style={{ flex: 1 }}><b>{toast.title}</b><div className="small">{toast.sub}</div></div><span>›</span></div>}
      <main>
        {tab === 'home' && <>
          <div className="topbar"><div className="logo">REAL<i>.</i></div><div style={{ display: 'flex', gap: 8 }}><button className="iconbtn" onClick={() => setSearchOpen(!searchOpen)}>🔍</button><button className="iconbtn" onClick={() => setSheet('settings')}>🔔</button></div></div>
          {searchOpen && <div style={{ marginBottom: 12 }}><input placeholder="Search people..." value={search} onChange={e => setSearch(e.target.value)} /><div>{allUsers.filter(u => u.name.toLowerCase().includes(search.toLowerCase())).slice(0, 5).map(u => <div key={u.id} className="card row-between"><div className="row"><Av u={u} /><b>{u.name}</b></div><button className="pill" onClick={() => showToast('Request sent', `To ${u.name}`)}>Add</button></div>)}</div></div>}
          <h3 style={{ margin: '8px 0' }}>Today's moments</h3>
          {['photo', 'reel', 'story'].map(t => <div key={t} className={`card moment ${t}`} onClick={() => setTab('capture')}><div><b>REAL {t.toUpperCase()}</b><div className="small">{statusFor(t)} • Waiting for you</div></div><button className="pill" style={{ background: t === 'photo' ? 'var(--amber)' : t === 'reel' ? 'var(--pink)' : 'var(--cyan)', color: '#111' }}>Open ›</button></div>)}
          <div className="stories">
            <div className="story-item" onClick={() => setTab('capture')}><div className="ring" style={{ background: 'var(--s2)' }}><div className="av" style={{ background: 'hsl(20 55% 42%)' }}>A<span style={{ position: 'absolute', bottom: -2, right: -2, background: 'var(--amber)', color: '#111', width: 18, height: 18, borderRadius: '50%', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</span></div></div><span>Your story</span></div>
            {stories.filter(s => s.user !== 'me' && !s.expired && friends.includes(s.user)).map(s => { const u = U(s.user); return <div key={s.id} className="story-item" onClick={() => { setStoryView(s.user); setStoryIdx(0); }}><div className="ring"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.name[0]}</div></div><span>{u.name.split(' ')[0]}</span></div>; })}
          </div>
          <div className="chiprow">{['Friends', 'Explore'].map(f => <button key={f} className={`chip ${homeFilter === f ? 'on' : ''}`} onClick={() => setHomeFilter(f)}>{f}</button>)}<span style={{ flex: 1 }} />{['All', 'Photos', 'Reels'].map(f => <button key={f} className={`chip ${mediaFilter === f ? 'on' : ''}`} onClick={() => setMediaFilter(f)}>{f}</button>)}</div>
          {homeFilter === 'Explore' && <><h3 style={{ margin: '10px 0 8px' }}>Suggested people</h3><div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 8 }}>{[{ id: 'u8', name: 'Lena Fischer', username: 'lena.f', hue: 260 }, { id: 'u9', name: 'Omar Haddad', username: 'omar.h', hue: 40 }, { id: 'u10', name: 'Ravi Patel', username: 'ravi.p', hue: 120 }].map(u => <div key={u.id} className="card" style={{ minWidth: 140, margin: 0, textAlign: 'center' }}><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)`, margin: '0 auto' }}>{u.name[0]}</div><b style={{ display: 'block', marginTop: 6 }}>{u.name}</b><span className="small">@{u.username}</span><button className="pill" style={{ width: '100%', marginTop: 8, background: 'var(--amber)', color: '#111' }}>Add</button></div>)}</div></>}
          {allPosts.map(p => { const u = p.userId ? { name: p.username, username: p.username, hue: 20, online: true } : U(p.user); return (
            <div key={p.id} className="card"><div className="row-between"><div className="row"><Av u={u} /><div><b>{u.name}</b><div className="small">{timeAgo(p.createdAt)} ago • @{u.username}</div></div></div>{p.late && <span className="tag late">Late</span>}</div>
              {p.type === 'reel' || p.type === 'REEL' ? <div className="media reel" style={{ background: hue(p.hue || 100) }}><div className="play">▶</div></div> : <div className="media photo" style={{ background: hue(p.hue || 100) }}><div className="inset" style={{ background: hue((p.hue || 100) + 120) }} /></div>}
              <div style={{ display: 'flex', gap: 6, marginTop: 10 }}><span className="tag">{p.type === 'reel' || p.type === 'REEL' ? 'REEL 9s' : 'PHOTO'}</span></div><p style={{ marginTop: 8 }}>{p.caption}</p>
              <div className="actions"><button className="act" onClick={() => showToast('Liked', '❤️')}>❤️ {p.likes || 0}</button><button className="act">😊 React</button><button className="act" onClick={() => setSheet('comments-' + p.id)}>💬 {(p.comments || []).length}</button></div>
              <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>{['❤️', '🔥', '😂', '😮', '👏'].map(e => <button key={e} className="act" onClick={() => showToast('Reacted', e)}>{e}</button>)}</div>
            </div>); })}
        </>}
        {/* PART 2 HERE */}
        {/* PART 3 HERE */}
      </main>
      <nav className="bnav">
        <button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}>🏠<br />Home</button>
        <button className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}>💬<br />Chat</button>
        <button className="plus" onClick={() => setTab('capture')}>+</button>
        <button className={tab === 'friends' ? 'on' : ''} onClick={() => setTab('friends')}>👥<br />Friends</button>
        <button className={tab === 'profile' ? 'on' : ''} onClick={() => setTab('profile')}>👤<br />Profile</button>
      </nav>
      {storyView && <StoryViewer stories={stories.filter(s => s.user === storyView && !s.expired)} idx={storyIdx} setIdx={setStoryIdx} onClose={() => setStoryView(null)} U={U} hue={hue} timeAgo={timeAgo} />}
      {sheet === 'settings' && <SettingsSheet settings={settings} setSettings={setSettings} onClose={() => setSheet(null)} showToast={showToast} onLogout={() => signOut(auth)} />}
    </div>
  );
}
function StoryViewer({ stories, idx, setIdx, onClose, U, hue, timeAgo }) {
  const s = stories[idx]; useEffect(() => { if (!s) { onClose(); return; } const t = setTimeout(() => { if (idx + 1 >= stories.length) onClose(); else setIdx(idx + 1); }, 4500); return () => clearTimeout(t); }, [idx, s]);
  if (!s) return null; const u = U(s.user);
  return <div className="story-viewer"><div className="progress">{stories.map((_, i) => <i key={i}><b style={{ width: i < idx ? '100%' : i === idx ? '30%' : '0%' }} /></i>)}</div>
    <div className="row-between" style={{ padding: 10 }}><div className="row"><div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.name[0]}</div><b>{u.name}</b><span className="small">{timeAgo(s.time)} ago</span></div><button className="iconbtn" onClick={onClose}>✕</button></div>
    <div style={{ flex: 1, background: hue(s.hue), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 60, cursor: 'pointer' }} onClick={() => { if (idx + 1 >= stories.length) onClose(); else setIdx(idx + 1); }}>📸</div>
    <div style={{ padding: 12, display: 'flex', gap: 8 }}><input placeholder="Reply..." /><button className="pill">Send</button>{s.user === 'me' && <button className="pill">Viewers · {s.viewers}</button>}</div></div>;
}
function SettingsSheet({ settings, setSettings, onClose, showToast, onLogout }) {
  return <div className="backdrop" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}><div className="handle" /><h2>Settings</h2>
    {['photo', 'reel', 'story'].map(k => { const c = settings[k]; return <div key={k} className="card"><div className="row-between"><b>REAL {k.toUpperCase()} Time</b><button className={`toggle ${c.on ? 'on' : ''}`} onClick={() => setSettings(prev => ({ ...prev, [k]: { ...prev[k], on: !prev[k].on } }))} /></div><div className="small" style={{ margin: '8px 0' }}>Today's random alert: <b style={{ color: 'var(--amber)' }}>{c.alert}</b></div><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className="small">From</span><input type="time" value={c.from} onChange={e => setSettings(prev => ({ ...prev, [k]: { ...prev[k], from: e.target.value, alert: randTime(e.target.value, prev[k].to) } }))} /><span className="small">To</span><input type="time" value={c.to} onChange={e => setSettings(prev => ({ ...prev, [k]: { ...prev[k], to: e.target.value } }))} /></div><button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => showToast(`REAL ${k.toUpperCase()} Time!`, `Tap to capture your ${k}`, k)}>Test</button></div>; })}
    <button className="danger" onClick={onLogout} style={{ marginTop: 16 }}>Log out</button></div></div>;
                                                                                                      }

  // ===== PART 2/3 - CHAT + CAPTURE =====
function ChatTab({ U, showToast }) {
  const [chatId, setChatId] = useState(null);
  const [msgs, setMsgs] = useState({
    c1: [{ id: 'm1', from: 'u1', text: 'Hey! Your REAL today was so good 🔥', type: 'text', status: 'read', react: '', reply: null }, { id: 'm2', from: 'me', text: 'Thank you! Yours too', type: 'text', status: 'read', react: '❤️', reply: null }],
    c2: [{ id: 'm3', from: 'u2', text: 'Did you see my Reel?', type: 'text', status: 'delivered', react: '', reply: null }],
    c3: [{ id: 'm4', from: 'me', text: 'Paris looks amazing!', type: 'text', status: 'read', react: '', reply: null }],
  });
  const [typing, setTyping] = useState({});
  const [unread, setUnread] = useState({ c2: 1 });
  const [input, setInput] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [activeMsg, setActiveMsg] = useState(null);
  const [menu, setMenu] = useState(false);
  const [isRec, setIsRec] = useState(false);
  const fileRef = useRef(null);
  const CHAT_USERS = [{ cid: 'c1', user: 'u1' }, { cid: 'c2', user: 'u2' }, { cid: 'c3', user: 'u4' }];

  const send = (extra = {}) => {
    if (!input.trim() && !extra.type) return;
    const m = { id: 'm' + Date.now(), from: 'me', text: input.trim(), type: 'text', status: 'sent', react: '', reply: replyTo?.text || null, ...extra };
    setMsgs(prev => ({ ...prev, [chatId]: [...(prev[chatId] || []), m] }));
    setInput(''); setReplyTo(null);
    setTimeout(() => { setMsgs(prev => ({ ...prev, [chatId]: prev[chatId].map(x => x.id === m.id ? { ...x, status: 'delivered' } : x) })); }, 500);
    setTimeout(() => { setMsgs(prev => ({ ...prev, [chatId]: prev[chatId].map(x => x.id === m.id ? { ...x, status: 'read' } : x) })); setTyping(p => ({ ...p, [chatId]: true })); }, 1500);
    setTimeout(() => {
      setTyping(p => ({ ...p, [chatId]: false }));
      setMsgs(prev => ({ ...prev, [chatId]: [...prev[chatId], { id: 'm' + Date.now(), from: CHAT_USERS.find(c => c.cid === chatId)?.user, text: 'Haha so real! 🔥 Loved it', type: 'text', status: 'read', react: '', reply: null }] }));
    }, 3400);
  };
  const sendVoice = () => {
    if (!isRec) { setIsRec(true); showToast('Recording voice...', 'Tap mic again to send'); }
    else { setIsRec(false); const m = { id: 'm' + Date.now(), from: 'me', text: '', type: 'voice', status: 'sent', react: '', reply: null }; setMsgs(p => ({ ...p, [chatId]: [...p[chatId], m] })); showToast('Voice sent', 'Voice message sent'); }
  };

  if (!chatId) return <>
    <div className="topbar"><div className="logo">REAL<i>.</i></div><b>Chat</b></div><h3 style={{ margin: '6px 0 10px' }}>Messages</h3>
    {CHAT_USERS.map(({ cid, user: uid }) => { const u = U(uid); const last = msgs[cid][msgs[cid].length - 1]; return <div key={cid} className="card" onClick={() => { setChatId(cid); setUnread(p => ({ ...p, [cid]: 0 })); }} style={{ cursor: 'pointer' }}><div className="row"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.name[0]}{u.online && <span className="dot" />}</div><div className="userinfo"><b>{u.name}</b><span className="small">{typing[cid] ? <span style={{ color: 'var(--cyan)' }}>typing…</span> : last.deleted ? 'Message deleted' : last.text || (last.type === 'photo' ? '📷 Photo' : last.type === 'video' ? '🎬 Video' : '🎤 Voice')}</span></div>{unread[cid] ? <span className="badge" style={{ position: 'static' }}>{unread[cid]}</span> : ''}</div></div>; })}
  </>;

  const u = U(CHAT_USERS.find(c => c.cid === chatId)?.user);
  const list = msgs[chatId] || [];
  return <>
    <div className="topbar"><button className="iconbtn" onClick={() => setChatId(null)}>‹</button><div className="row" style={{ flex: 1 }}><div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.name[0]}{u.online && <span className="dot" />}</div><div><b>{u.name}</b><div className="small">{typing[chatId] ? <span style={{ color: 'var(--cyan)' }}>typing…</span> : u.online ? 'Online' : 'Offline'}</div></div></div><button className="iconbtn" onClick={() => setMenu(!menu)}>⋯</button></div>
    {menu && <div className="card"><button className="pill" style={{ width: '100%', marginBottom: 8 }} onClick={() => { showToast('Blocked', `${u.name} blocked`); setMenu(false); setChatId(null); }}>Block</button><button className="pill" style={{ width: '100%' }} onClick={() => setMenu('report')}>Report</button>{menu === 'report' && <div style={{ marginTop: 8 }}>{['Spam', 'Harassment', 'Inappropriate content', 'Fake account'].map(r => <button key={r} className="pill" style={{ width: '100%', marginBottom: 6 }} onClick={() => { showToast('Reported', r); setMenu(false); }}>{r}</button>)}</div>}</div>}
    <div style={{ padding: '10px 0' }}>{list.map(m => {
      const isMe = m.from === 'me';
      const ticks = m.status === 'read' ? <span className="tick read">✓✓</span> : m.status === 'delivered' ? <span className="tick">✓✓</span> : <span className="tick">✓</span>;
      let body = m.deleted ? <span>Message deleted</span> : m.type === 'photo' ? <div className="media photo" style={{ background: hue(100), margin: 0 }} /> : m.type === 'video' ? <div className="media reel" style={{ background: hue(200), margin: 0 }}><div className="play">▶</div></div> : m.type === 'voice' ? <div className="wave">{[12, 20, 8, 22, 14, 18, 10].map((h, i) => <i key={i} style={{ height: h + 'px' }} />)}<span>0:08 ▶</span></div> : m.text;
      return <div key={m.id} className={`bubble ${isMe ? 'me' : 'them'} ${m.deleted ? 'deleted' : ''}`} onClick={() => setActiveMsg(activeMsg === m.id ? null : m.id)}>
        {m.reply && <div className="quote">Reply: {m.reply}</div>}{body}
        {m.react && <div style={{ position: 'absolute', bottom: -10, right: 8, background: 'var(--s2)', borderRadius: 12, padding: '1px 6px', fontSize: 12 }}>{m.react}</div>}
        <div style={{ textAlign: 'right', marginTop: 4 }}>{isMe && ticks}</div>
        {activeMsg === m.id && <div className="msg-actions" style={{ display: 'flex' }}><button className="act" onClick={e => { e.stopPropagation(); setMsgs(p => ({ ...p, [chatId]: p[chatId].map(x => x.id === m.id ? { ...x, react: '❤️' } : x) })); setActiveMsg(null); }}>❤️</button><button className="act" onClick={e => { e.stopPropagation(); setMsgs(p => ({ ...p, [chatId]: p[chatId].map(x => x.id === m.id ? { ...x, react: '🔥' } : x) })); setActiveMsg(null); }}>🔥</button><button className="act" onClick={e => { e.stopPropagation(); setReplyTo(m); setActiveMsg(null); }}>Reply</button>{isMe && !m.deleted && <button className="act" onClick={e => { e.stopPropagation(); setMsgs(p => ({ ...p, [chatId]: p[chatId].map(x => x.id === m.id ? { ...x, deleted: true, text: '' } : x) })); setActiveMsg(null); }}>Delete</button>}</div>}
      </div>;
    })}</div>
    {replyTo && <div className="quote" style={{ marginBottom: 6 }}>Replying to: {replyTo.text} <button onClick={() => setReplyTo(null)}>✕</button></div>}
    <div className="chat-input" style={{ position: 'sticky', bottom: 0 }}><input placeholder="Message..." value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} /><button className="send" onClick={() => send()}>➤</button><button className="send" style={{ background: 'var(--s2)', color: 'var(--text)' }} onClick={() => fileRef.current.click()}>📷</button><button className="send" style={{ background: isRec ? 'var(--pink)' : 'var(--s2)', color: 'var(--text)' }} onClick={sendVoice}>🎤</button></div>
    <input type="file" ref={fileRef} accept="image/*,video/*" className="hidden" onChange={e => { const f = e.target.files[0]; if (!f) return; send({ type: f.type.startsWith('video/') ? 'video' : 'photo', text: '' }); }} style={{ display: 'none' }} />
    <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button className="pill" style={{ flex: 1 }} onClick={() => send({ type: 'photo', text: '' })}>Fake 📷 Photo</button><button className="pill" style={{ flex: 1 }} onClick={() => send({ type: 'video', text: '' })}>Fake 🎬 Video</button></div>
  </>;
}

// ===== PART 2 - CAPTURE =====
function CaptureTab({ setTab, settings, showToast, db, user, profile, setStories }) {
  const [mode, setMode] = useState('photo');
  const [captured, setCaptured] = useState(null);
  const [caption, setCaption] = useState('');
  const [recSec, setRecSec] = useState(0);
  const [isRec, setIsRec] = useState(false);
  const [storyType, setStoryType] = useState('photo');
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [facing, setFacing] = useState('user');
  const timerRef = useRef(null);
  const cfg = settings[mode];
  const color = mode === 'photo' ? 'var(--amber)' : mode === 'reel' ? 'var(--pink)' : 'var(--cyan)';
  const title = mode === 'photo' ? 'REAL Photo Time' : mode === 'reel' ? 'REAL Reel Time' : 'REAL Story Time';

  const openCam = async () => {
    try { if (stream) stream.getTracks().forEach(t => t.stop()); const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing } }); setStream(s); if (videoRef.current) videoRef.current.srcObject = s; } catch { showToast('Camera simulated', 'Using simulated preview'); }
  };
  const shutter = () => {
    if (mode === 'photo' || mode === 'story') { setCaptured(mode); return; }
    if (!isRec) { setIsRec(true); setRecSec(0); timerRef.current = setInterval(() => { setRecSec(s => { if (s + 1 >= 15) { clearInterval(timerRef.current); setIsRec(false); setCaptured('reel'); return 15; } return s + 1; }); }, 1000); }
    else { clearInterval(timerRef.current); setIsRec(false); setCaptured('reel'); }
  };
  const postNow = async () => {
    try { await push(ref(db, 'posts'), { userId: user.uid, username: profile?.username || 'alex.real', type: mode === 'reel' ? 'REEL' : 'REAL', media: 'demo', caption: caption || 'My REAL moment ✨', challenge: 'Daily', createdAt: new Date().toISOString(), likes: {} }); } catch { }
    if (mode === 'story') { setStories(prev => [{ id: 's' + Date.now(), user: 'me', hue: 20, time: Date.now(), viewers: 0, expired: false }, ...prev]); showToast('Story shared', 'Shared with all friends · expires in 24h'); }
    else showToast('Posted!', mode === 'reel' ? 'REAL Reel posted' : 'REAL Photo posted');
    setCaptured(null); setCaption(''); setTab('home');
  };

  return <>
    <div className="topbar"><div className="logo">REAL<i>.</i></div><b>Capture</b></div>
    <div className="seg">{['photo', 'reel', 'story'].map(m => <button key={m} className={mode === m ? 'on ' + m : ''} onClick={() => { setMode(m); setCaptured(null); }}>{m === 'photo' ? 'Photo' : m === 'reel' ? 'Reel' : 'Story'}{settings[m].on && <span className="dot2" />}</button>)}</div>
    <div className="card" style={{ borderTop: `3px solid ${color}` }}><b>{title}</b><div className="small">{cfg.on ? `Alert at ${cfg.alert} • Window ${cfg.from} - ${cfg.to}` : 'Alerts off'} • Late posting allowed</div></div>
    {captured ? <>
      <div className="media photo" style={{ background: hue(20) }}><div className="inset" style={{ background: hue(140) }} />{captured === 'reel' && <div className="play">▶</div>}</div>
      <p className="small center">Preview • No filters • Real only</p>
      <input placeholder="Caption..." value={caption} onChange={e => setCaption(e.target.value)} />
      <div style={{ display: 'flex', gap: 8 }}><button className="pill" style={{ flex: 1 }} onClick={() => setCaptured(null)}>Retake</button><button className="pill" style={{ flex: 1, background: color, color: '#111' }} onClick={postNow}>{mode === 'reel' ? 'Post Reel' : mode === 'story' ? 'Share story' : 'Post to Home'}</button></div>
      {mode === 'story' && <p className="small center">Shared with all friends · expires in 24h</p>}
    </> : <>
      <div className="viewfinder"><video ref={videoRef} autoPlay playsInline muted className={stream ? '' : 'hidden'} style={{ width: '100%', height: '100%', objectFit: 'cover', display: stream ? 'block' : 'none' }} />{!stream && <div className="sim">Camera preview simulated<br /><span className="small">Tap Open Camera for real camera</span></div>}</div>
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button className="pill" style={{ flex: 1 }} onClick={openCam}>📷 Open Camera</button><button className="pill" style={{ flex: 1 }} onClick={() => { setFacing(f => f === 'user' ? 'environment' : 'user'); showToast('Camera flipped', 'Front ↔ Back'); }}>🔄 Flip</button></div>
      {mode === 'story' && <div className="chiprow"><button className={`chip ${storyType === 'photo' ? 'on' : ''}`} onClick={() => setStoryType('photo')}>Photo</button><button className={`chip ${storyType === 'video' ? 'on' : ''}`} onClick={() => setStoryType('video')}>Video</button></div>}
      <div style={{ textAlign: 'center', marginTop: 6 }}><span className="small">{isRec ? `${recSec}s / 15s` : mode === 'reel' ? 'Max 15s • No editing' : 'Front + Back • No filters'}</span></div>
      <div className={`shutter ${mode} ${isRec ? 'stop' : ''}`} onClick={shutter}><div /></div>
      <p className="small center">{mode === 'photo' ? 'Tap to capture dual photo' : mode === 'reel' ? 'Tap to start • Tap square to stop' : 'Tap to capture story'}</p>
    </>}
  </>;
  }

// ===== PART 3/3 - FRIENDS + PROFILE =====
function FriendsTab({ U, showToast }) {
  const [seg, setSeg] = useState('Friends');
  const [q, setQ] = useState('');
  const [friends, setFriends] = useState(['u1', 'u2', 'u3', 'u4']);
  const [reqIn, setReqIn] = useState([
    { id: 'r1', from: 'u5', name: 'Sofia Rossi', username: 'sofia.r', hue: 340 },
    { id: 'r2', from: 'u6', name: 'Kenji Mori', username: 'kenji.m', hue: 190 }
  ]);
  const [reqOut, setReqOut] = useState([{ id: 's1', to: 'u7', name: 'Zoe Adams', username: 'zoe.a', hue: 100 }]);
  const [suggested, setSuggested] = useState([
    { id: 'u8', name: 'Lena Fischer', username: 'lena.f', hue: 260 },
    { id: 'u9', name: 'Omar Haddad', username: 'omar.h', hue: 40 },
    { id: 'u10', name: 'Ravi Patel', username: 'ravi.p', hue: 120 }
  ]);
  const [viewUser, setViewUser] = useState(null);
  const [showRemove, setShowRemove] = useState(null);

  return <>
    <div className="topbar"><div className="logo">REAL<i>.</i></div><b>Friends</b></div>
    <div className="seg2">{[['Friends', `Friends ${friends.length}`], ['Requests', `Requests ${reqIn.length}`], ['Find', 'Find']].map(([k, l]) => <button key={k} className={seg === k ? 'on' : ''} onClick={() => setSeg(k)}>{l}</button>)}</div>
    <input placeholder="Search friends..." value={q} onChange={e => setQ(e.target.value)} style={{ marginBottom: 10 }} />
    {seg === 'Friends' && friends.filter(id => U(id).name.toLowerCase().includes(q.toLowerCase())).map(id => { const u = U(id); return <div key={id} className="card row-between"><div className="row" onClick={() => setViewUser(u)} style={{ cursor: 'pointer' }}><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.name[0]}{u.online && <span className="dot" />}</div><div><b>{u.name}</b><div className="small">@{u.username}</div></div></div><div style={{ display: 'flex', gap: 6 }}><button className="pill" onClick={() => showToast('Opening chat', `Chat with ${u.name}`)}>Message</button><button className="pill" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }} onClick={() => setShowRemove(u)}>Remove</button></div></div>; })}
    {seg === 'Friends' && friends.length === 0 && <p className="small center">No friends yet</p>}
    {seg === 'Requests' && <><h4>Received</h4>{reqIn.length === 0 ? <p className="small">No received requests</p> : reqIn.map(r => <div key={r.id} className="card row-between"><div className="row"><div className="av" style={{ background: `hsl(${r.hue} 55% 42%)` }}>{r.name[0]}</div><div><b>{r.name}</b><div className="small">@{r.username}</div></div></div><div style={{ display: 'flex', gap: 6 }}><button className="pill" style={{ background: 'var(--amber)', color: '#111' }} onClick={() => { setFriends(p => [...p, r.from]); setReqIn(p => p.filter(x => x.id !== r.id)); showToast('Accepted', `${r.name} is now your friend`); }}>Accept</button><button className="pill" onClick={() => setReqIn(p => p.filter(x => x.id !== r.id))}>Reject</button></div></div>)}
      <h4 style={{ marginTop: 12 }}>Sent</h4>{reqOut.length === 0 ? <p className="small">No sent requests</p> : reqOut.map(r => <div key={r.id} className="card row-between"><div className="row"><div className="av" style={{ background: `hsl(${r.hue} 55% 42%)` }}>{r.name[0]}</div><b>{r.name}</b></div><button className="pill" onClick={() => setReqOut(p => p.filter(x => x.id !== r.id))}>Cancel</button></div>)}</>}
    {seg === 'Find' && <><h4>Suggested for you</h4>{suggested.filter(u => u.name.toLowerCase().includes(q.toLowerCase())).map(u => <div key={u.id} className="card row-between"><div className="row"><div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.name[0]}</div><div><b>{u.name}</b><div className="small">@{u.username}</div></div></div><button className="pill" style={{ background: 'var(--amber)', color: '#111' }} onClick={() => { setSuggested(p => p.filter(x => x.id !== u.id)); setReqOut(p => [...p, { id: 's' + Date.now(), to: u.id, name: u.name, username: u.username, hue: u.hue }]); showToast('Request sent', `To ${u.name}`); }}>Add</button></div>)}</>}

    {viewUser && <div className="backdrop" onClick={() => setViewUser(null)}><div className="sheet" onClick={e => e.stopPropagation()}><div className="handle" /><div className="center"><div className="av lg" style={{ background: `hsl(${viewUser.hue} 55% 42%)`, margin: '0 auto' }}>{viewUser.name[0]}</div><h2>{viewUser.name}</h2><p className="small">@{viewUser.username} • {viewUser.isPublic ? 'Public' : 'Private'}</p><p>{viewUser.bio}</p></div>
      {!viewUser.isPublic && !friends.includes(viewUser.id) ? <><p className="center">🔒 Private account<br /><span className="small">Add as friend to see REAL content</span></p><button className="pill" style={{ width: '100%', background: 'var(--amber)', color: '#111' }} onClick={() => { setSuggested(p => p.filter(x => x.id !== viewUser.id)); showToast('Request sent', `To ${viewUser.name}`); }}>Add Friend</button></> : <div className="grid3">{[150, 210, 30].map((h, i) => <div key={i} className="cell"><div style={{ width: '100%', height: '100%', background: hue(h) }} /></div>)}</div>}
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}><button className="pill" style={{ flex: 1 }} onClick={() => showToast('Opening chat', `Chat with ${viewUser.name}`)}>Message</button><button className="pill" style={{ flex: 1 }} onClick={() => showToast('Reported', viewUser.name)}>Report</button></div></div></div>}
    {showRemove && <div className="backdrop" onClick={() => setShowRemove(null)}><div className="sheet" onClick={e => e.stopPropagation()}><div className="handle" /><h3>Remove {showRemove.name}?</h3><p className="small">They won't be notified.</p><button className="danger" style={{ marginTop: 12 }} onClick={() => { setFriends(p => p.filter(x => x !== showRemove.id)); setShowRemove(null); }}>Remove friend</button><button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => setShowRemove(null)}>Cancel</button></div></div>}
  </>;
}

function ProfileTab({ profile, onLogout, settings, setSettings, showToast, stories }) {
  const [seg, setSeg] = useState('Photos');
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState('Alex Rivera');
  const [bio, setBio] = useState('Three moments a day. No filters.');
  const [isPublic, setIsPublic] = useState(true);
  const [notif, setNotif] = useState(true);
  const [lateAllowed, setLateAllowed] = useState(true);
  const [blocked, setBlocked] = useState([]);
  const [showSettings, setShowSettings] = useState(false);
  const myName = profile?.username || 'alex.real';

  return <>
    <div className="topbar"><div className="logo">REAL<i>.</i></div><button className="iconbtn" onClick={() => setShowSettings(true)}>⚙️</button></div>
    <div className="card center"><div className="av lg" style={{ background: 'hsl(20 55% 42%)', margin: '0 auto' }}>A</div>
      {edit ? <><input value={name} onChange={e => setName(e.target.value)} style={{ margin: '8px 0' }} /><input value={bio} onChange={e => setBio(e.target.value)} /><button className="pill" style={{ background: 'var(--amber)', color: '#111', marginTop: 8, width: '100%' }} onClick={() => setEdit(false)}>Save</button></>
        : <><h2 style={{ marginTop: 8 }}>{name}</h2><p className="small">@{myName} • {isPublic ? 'Public' : 'Private'}</p><p style={{ margin: '8px 0' }}>{bio}</p><p><b>4 Friends • 2 Photos • 1 Reels</b></p><button className="pill" style={{ marginTop: 10 }} onClick={() => setEdit(true)}>Edit profile</button></>}</div>
    <div className="seg2">{['Photos', 'Reels', 'Story archive'].map(s => <button key={s} className={seg === s ? 'on' : ''} onClick={() => setSeg(s)}>{s}</button>)}</div>
    {seg === 'Photos' && <div className="grid3">{[20, 150].map((h, i) => <div key={i} className="cell"><div style={{ width: '100%', height: '100%', background: hue(h) }} /></div>)}</div>}
    {seg === 'Reels' && <div className="grid3"><div className="cell tall"><div style={{ width: '100%', height: '100%', background: hue(210) }} /><span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>▶</span></div></div>}
    {seg === 'Story archive' && stories.filter(s => s.user === 'me').map(s => <div key={s.id} className="card row-between"><div className="row"><div style={{ width: 48, height: 64, borderRadius: 12, background: hue(s.hue), flexShrink: 0 }} /><div><b>{s.expired ? 'Archived' : 'Active'}</b><div className="small">{s.expired ? Math.floor((Date.now() - s.time) / 86400000) + 'd ago • Expired • Moved to archive' : 'Active • Expires in 24h'}</div></div></div><span className="small">Viewers · {s.viewers}</span></div>)}

    {showSettings && <div className="backdrop" onClick={() => setShowSettings(false)}><div className="sheet" onClick={e => e.stopPropagation()}><div className="handle" /><h2>Settings</h2>
      <div className="card row-between"><span>Public profile</span><button className={`toggle ${isPublic ? 'on' : ''}`} onClick={() => setIsPublic(!isPublic)} /></div>
      <div className="card row-between"><span>Daily notifications</span><button className={`toggle ${notif ? 'on' : ''}`} onClick={() => setNotif(!notif)} /></div>
      <div className="card row-between"><span>Allow late posting</span><button className={`toggle ${lateAllowed ? 'on' : ''}`} onClick={() => setLateAllowed(!lateAllowed)} /></div>
      <h3 style={{ margin: '14px 0 8px' }}>Notifications - 3 Separate</h3>
      {['photo', 'reel', 'story'].map(k => { const c = settings[k]; return <div key={k} className="card"><div className="row-between"><b>REAL {k.toUpperCase()} Time</b><button className={`toggle ${c.on ? 'on' : ''}`} onClick={() => setSettings(p => ({ ...p, [k]: { ...p[k], on: !p[k].on } }))} /></div><div className="small" style={{ margin: '8px 0' }}>Today's random alert: <b style={{ color: 'var(--amber)' }}>{c.alert}</b> • One alert per day</div><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className="small">From</span><input type="time" value={c.from} onChange={e => setSettings(p => ({ ...p, [k]: { ...p[k], from: e.target.value } }))} /><span className="small">To</span><input type="time" value={c.to} onChange={e => setSettings(p => ({ ...p, [k]: { ...p[k], to: e.target.value } }))} /></div><button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => showToast(`REAL ${k.toUpperCase()} Time!`, `Tap to capture`, k)}>Test</button></div>; })}
      <h3 style={{ margin: '14px 0 8px' }}>Blocked accounts ({blocked.length})</h3>{blocked.length === 0 ? <p className="small">No blocked accounts</p> : blocked.map(b => <div key={b} className="card row-between"><b>{b}</b><button className="pill" onClick={() => setBlocked(p => p.filter(x => x !== b))}>Unblock</button></div>)}
      <button className="danger" style={{ marginTop: 16 }} onClick={onLogout}>Log out</button></div></div>}
  </>;
      }
