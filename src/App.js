import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, push, set, update, remove } from 'firebase/database';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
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

const MUSIC_TRACKS = [
  { id: 1, name: 'Calm Vibes', artist: 'RAWLY', cat: 'Chill', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, name: 'Telugu Beat', artist: 'RAWLY', cat: 'Telugu', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, name: 'LoFi Night', artist: 'RAWLY', cat: 'Chill', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];
const MUSIC_CATEGORIES = ['All', 'Chill', 'Telugu'];

function safeUid(user) { return user?.uid || 'anon'; }
function safeName(profile) { return profile?.username || profile?.name || 'user'; }
function isVidUrl(u) { return typeof u === 'string' && (u.startsWith('data:video') || u.includes('video/') || /\.mp4|\.webm|\.mov/i.test(u.split('?')[0])); }
function isImgUrl(u) { return typeof u === 'string' && (u.startsWith('data:image') || /\.(jpg|jpeg|png|webp|gif)/i.test(u.split('?')[0])); }
function timeAgo(iso) {
  if (!iso) return '';
  const s = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (s < 60) return 'now';
  if (s < 3600) return Math.floor(s / 60) + 'm';
  if (s < 86400) return Math.floor(s / 3600) + 'h';
  return Math.floor(s / 86400) + 'd';
}
function formatBeRealDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${d.getDate()} ${months[d.getMonth()]}`;
}
function getYearFromDate(iso) { if (!iso) return new Date().getFullYear(); return new Date(iso).getFullYear(); }
function getAllYears(posts, stories, uid) {
  const years = new Set();
  [...(posts || []), ...(stories || [])].forEach((m) => { if (uid && m.userId !== uid) return; years.add(getYearFromDate(m.createdAt)); });
  return [...years].sort((a, b) => b - a);
}
function getYearlyMoments(posts, stories, uid, year) {
  const all = [
    ...(posts || []).map((p) => ({ ...p, kind: p.type === 'REEL' ? 'Clip' : 'Photo' })),
    ...(stories || []).map((s) => ({ ...s, kind: 'Story' })),
  ].filter((m) => m.userId === uid && getYearFromDate(m.createdAt) === year);
  all.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  return all;
}
function getYearlyStats(posts, stories, uid, year) {
  const moments = getYearlyMoments(posts, stories, uid, year);
  return { total: moments.length, photos: moments.filter((m) => m.kind === 'Photo').length, clips: moments.filter((m) => m.kind === 'Clip').length, stories: moments.filter((m) => m.kind === 'Story').length, moments };
}

async function getFrontCameraStream() {
  return await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 640 } }, audio: false });
}
async function applyZoomToStream(stream, z) {
  try { const t = stream.getVideoTracks()[0]; await t.applyConstraints({ advanced: [{ zoom: z }] }); return true; } catch { return false; }
}
async function applyFlashToStream(stream, on) {
  try { const t = stream?.getVideoTracks()[0]; if (!t) return false; await t.applyConstraints({ advanced: [{ torch: on }] }); return true; } catch { return false; }
}
function addWatermark(canvas) {
  try { const ctx = canvas.getContext('2d'); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = 'bold 14px Arial'; ctx.fillText('RAWLY', 10, canvas.height - 10); } catch {}
}

// ===== DualMedia — Back full + Front PIP top-left chinna =====
function DualMedia({ p, style }) {
  const back = p.media || '';
  const front = p.frontMedia || p.frontImage || '';
  return (
    <div className="dual-media" style={style}>
      {isVidUrl(back) ? <video src={back} autoPlay loop playsInline muted className="dual-back" /> : back ? <img src={back} alt="" className="dual-back" /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>📸</div>}
      {front && (isVidUrl(front) ? <video src={front} autoPlay loop playsInline muted className="dual-front" /> : <img src={front} alt="" className="dual-front" />)}
      {p.isLate && <span className="late-badge">Late</span>}
    </div>
  );
}

function RealCountBadge({ postId, db }) {
  const [n, setN] = useState(0);
  useEffect(() => { return onValue(ref(db, `posts/${postId}/realmojis`), (s) => setN(Object.keys(s.val() || {}).length)); }, [postId, db]);
  if (n === 0) return null;
  return <span style={{ position: 'absolute', bottom: 6, right: 6, background: 'rgba(0,0,0,.6)', color: '#fff', fontSize: 11, padding: '3px 7px', borderRadius: 99, zIndex: 6 }}>{n} 😊</span>;
}
function CommentsCount({ postId, db }) {
  const [n, setN] = useState(0);
  useEffect(() => { return onValue(ref(db, `posts/${postId}/comments`), (s) => setN(Object.keys(s.val() || {}).length)); }, [postId, db]);
  return <>{n}</>;
}

// ===== LEFT SIDE — Real Reactions — Vere vallu pettina RealMoji Photos + Counting =====
// BeReal lo left-bottom lo kanipistundi: 2 photos overlapping + +count
function RealMojiLeftStack({ postId, db, onClick }) {
  const [list, setList] = useState([]);
  useEffect(() => {
    return onValue(ref(db, `posts/${postId}/realmojis`), (s) => {
      const v = s.val() || {};
      setList(Object.entries(v).map(([uid, r]) => ({ uid, ...r })));
    });
  }, [postId, db]);
  if (list.length === 0) return null;
  const shown = list.slice(0, 2);
  const rest = list.length - shown.length;
  return (
    <div onClick={onClick} style={{ position: 'absolute', left: 12, bottom: 12, display: 'flex', alignItems: 'center', zIndex: 10, cursor: 'pointer' }}>
      {shown.map((r, i) => (
        <img key={r.uid} src={r.image} alt="" style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', border: '2px solid #000', marginLeft: i === 0 ? 0 : -12, background: '#111' }} />
      ))}
      <span style={{ minWidth: 38, height: 38, borderRadius: '50%', background: '#000', border: '2px solid #fff', color: '#fff', fontSize: 12, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: -12, padding: '0 4px' }}>
        {list.length > 99 ? '+99' : `+${list.length}`}
      </span>
    </div>
  );
}

function NestedComments({ postId, user, profile, db }) {
  const [list, setList] = useState([]);
  const [text, setText] = useState('');
  useEffect(() => {
    return onValue(ref(db, `posts/${postId}/comments`), (s) => {
      const v = s.val() || {};
      const arr = Object.entries(v).map(([id, c]) => ({ id, ...c }));
      arr.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      setList(arr);
    });
  }, [postId, db]);
  const send = async () => {
    if (!text.trim()) return;
    await push(ref(db, `posts/${postId}/comments`), { userId: user.uid, username: profile?.username || 'you', text: text.trim(), createdAt: new Date().toISOString() });
    setText('');
  };
  return (
    <div className="nested-wrap">
      {list.map((c) => (
        <div key={c.id} className="nested-item">
          <div className="row"><b style={{ fontSize: 14 }}>{c.username}</b><span className="small">{timeAgo(c.createdAt)}</span></div>
          <div style={{ fontSize: 14, marginTop: 2 }}>{c.text}</div>
        </div>
      ))}
      <div style={{ display: 'flex', gap: 8 }}>
        <input placeholder="Add comment..." value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} />
        <button className="pill" onClick={send}>Send</button>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [tab, setTab] = useState('home');
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [recapView, setRecapView] = useState(null);
  const [captureMode, setCaptureMode] = useState(null);
  const [savedIds, setSavedIds] = useState([]);
  const [exportState, setExportState] = useState({ exporting: false, progress: 0, url: '' });
  const [menuPost, setMenuPost] = useState(null);
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [authMode, setAuthMode] = useState('login');

  const showToast = (t, s) => { setToast({ t, s }); setTimeout(() => setToast(null), 2500); };
  useEffect(() => { return onAuthStateChanged(auth, (u) => { setUser(u); setLoading(false); }); }, []);
  useEffect(() => {
    if (!user?.uid) return;
    return onValue(ref(db, `users/${user.uid}`), (s) => setProfile(s.val() || null));
  }, [user?.uid]);
  useEffect(() => {
    return onValue(ref(db, 'posts'), (s) => {
      const v = s.val() || {};
      const arr = Object.entries(v).map(([id, p]) => ({ id, ...p }));
      arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setPosts(arr);
    });
  }, []);
  useEffect(() => {
    return onValue(ref(db, 'stories'), (s) => {
      const v = s.val() || {};
      const arr = Object.entries(v).map(([id, st]) => ({ id, ...st }));
      arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setStories(arr.filter((st) => Date.now() - new Date(st.createdAt).getTime() < 24 * 60 * 60 * 1000));
    });
  }, []);
  useEffect(() => {
    return onValue(ref(db, 'users'), (s) => {
      const v = s.val() || {};
      setAllUsers(Object.entries(v).map(([id, u]) => ({ id, ...u })));
    });
  }, []);
  useEffect(() => {
    if (!user?.uid) return;
    return onValue(ref(db, 'friend_requests'), (s) => {
      const v = s.val() || {};
      const f = [];
      Object.values(v).forEach((r) => {
        if (r.status === 'accepted' && r.fromId === user.uid) f.push(r.toId);
        if (r.status === 'accepted' && r.toId === user.uid) f.push(r.fromId);
      });
      setFriends([...new Set(f)]);
    });
  }, [user?.uid]);

  const U = (id) => allUsers.find((x) => x.id === id) || { name: 'User', username: 'user', hue: 200, photo: '' };
  const onToggleSave = (id) => setSavedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);

  const getRecapFor = (uid, dateKey) => {
    const moments = [...posts, ...stories].filter((m) => m.userId === uid && m.createdAt?.slice(0, 10) === dateKey);
    moments.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    return { moments };
  };
  const getAllRecapDates = (uid) => {
    const setD = new Set();
    [...posts, ...stories].forEach((m) => { if (m.userId === uid) setD.add(m.createdAt?.slice(0, 10)); });
    return [...setD].filter(Boolean).sort((a, b) => b.localeCompare(a));
  };
  const formatRecapDate = (dk) => {
    const d = new Date(dk);
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return { label: `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`, tag: 'Daily Recap' };
  };
  const onExport = async (moments) => {
    if (!moments?.length) return;
    setExportState({ exporting: true, progress: 0, url: '' });
    const blob = await exportRecapVideo(moments, { title: 'My RAWLY Day', durationPer: 3 }, (p) => setExportState((prev) => ({ ...prev, progress: p })));
    const url = URL.createObjectURL(blob);
    setExportState({ exporting: false, progress: 100, url });
    showToast('Video Ready!', 'Download chey');
  };

  const doAuth = async () => {
    try {
      if (authMode === 'login') await signInWithEmailAndPassword(auth, email, pass);
      else {
        const res = await createUserWithEmailAndPassword(auth, email, pass);
        await set(ref(db, `users/${res.user.uid}`), { name: email.split('@')[0], username: email.split('@')[0].toLowerCase(), bio: 'Real Only • No Filters', hue: Math.floor(Math.random() * 360), photo: '', createdAt: new Date().toISOString() });
      }
    } catch (e) { window.alert(e.message); }
  };

  if (loading) return <div className="app splash"><div className="logo-premium">RAWLY</div><p className="splash-sub">Loading...</p></div>;
  if (!user) return (
    <div className="app login">
      <div className="center"><div className="logo-premium" style={{ fontSize: 48 }}>RAWLY</div><div className="logo-letters">REAL • ONLY • YOU</div><p className="tagline" style={{ marginTop: 16 }}>No Filters. Only Real.</p></div>
      <div className="login-card" style={{ marginTop: 24 }}>
        <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input placeholder="Password" type="password" value={pass} onChange={(e) => setPass(e.target.value)} style={{ marginTop: 10 }} />
        <button className="pill large" style={{ width: '100%', marginTop: 14 }} onClick={doAuth}>{authMode === 'login' ? 'Login' : 'Create Account'}</button>
        <button className="login-outline" onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}>{authMode === 'login' ? 'New? Create Account' : 'Have Account? Login'}</button>
      </div>
    </div>
  );

  return (
    <div className="app">
      <div className="topbar">
        <div className="logo-premium">RAWLY</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="iconbtn" onClick={() => setShowSettings(true)}>⚙️</button>
          <button className="iconbtn" onClick={() => signOut(auth)}>↪</button>
        </div>
      </div>

      {tab === 'home' && <HomeTab user={user} profile={profile} posts={posts} stories={stories} U={U} db={db} showToast={showToast} setTab={setTab} onOpenMenu={setMenuPost} savedIds={savedIds} onToggleSave={onToggleSave} setCaptureMode={setCaptureMode} />}
      {tab === 'discover' && <DiscoverTab posts={posts} U={U} user={user} profile={profile} db={db} showToast={showToast} setTab={setTab} savedIds={savedIds} onToggleSave={onToggleSave} />}
      {tab === 'capture' && <CaptureTab setTab={setTab} showToast={showToast} db={db} user={user} profile={profile} startMode={captureMode} onModeUsed={() => setCaptureMode(null)} allUsers={allUsers} />}
      {tab === 'clips' && <ClipsTab user={user} profile={profile} posts={posts} U={U} db={db} showToast={showToast} setTab={setTab} />}
      {tab === 'chat' && <ChatTab user={user} profile={profile} allUsers={allUsers} friends={friends} db={db} />}
      {tab === 'friends' && <FriendsTab user={user} profile={profile} allUsers={allUsers} showToast={showToast} db={db} setTab={setTab} />}
      {tab === 'profile' && <ProfileTab user={user} profile={profile} friends={friends} posts={posts} stories={stories} showToast={showToast} db={db} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={onExport} exportState={exportState} onOpenSettings={() => setShowSettings(true)} savedIds={savedIds} onToggleSave={onToggleSave} />}

      <div className="bnav">
        <button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}><span className="bnav-ico">🏠</span>Home</button>
        <button className={tab === 'discover' ? 'on' : ''} onClick={() => setTab('discover')}><span className="bnav-ico">🔍</span>Discover</button>
        <button className={tab === 'capture' ? 'on' : ''} onClick={() => setTab('capture')}><span className="bnav-ico">📸</span>Capture</button>
        <button className={tab === 'clips' ? 'on' : ''} onClick={() => setTab('clips')}><span className="bnav-ico">🎬</span>Clips</button>
        <button className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}><span className="bnav-ico">💬</span>Chat</button>
        <button className={tab === 'friends' ? 'on' : ''} onClick={() => setTab('friends')}><span className="bnav-ico">👥</span>Friends</button>
        <button className={tab === 'profile' ? 'on' : ''} onClick={() => setTab('profile')}><span className="bnav-ico">👤</span>Profile</button>
      </div>

      {toast && <div className="toast"><b>✅</b><div><b>{toast.t}</b><div className="small">{toast.s}</div></div></div>}
      {showSettings && <SettingsSheet onClose={() => setShowSettings(false)} user={user} profile={profile} db={db} showToast={showToast} />}
      {recapView && <RecapViewer recapView={recapView} onClose={() => setRecapView(null)} getRecapFor={getRecapFor} posts={posts} stories={stories} user={user} profile={profile} db={db} onExport={onExport} exportState={exportState} />}
      {menuPost && (
        <div className="backdrop" onClick={() => setMenuPost(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="handle" />
            <button className="pill" style={{ width: '100%', background: '#1A1A1A', color: '#fff' }} onClick={() => { onToggleSave(menuPost.id); setMenuPost(null); }}>{savedIds.includes(menuPost.id) ? 'Unsave' : 'Save Post'}</button>
            <button className="pill" style={{ width: '100%', marginTop: 8, background: '#1A1A1A', color: '#ff3b30' }} onClick={() => { setMenuPost(null); }}>Report</button>
            <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => setMenuPost(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

function HomeTab({ user, profile, posts, stories, U, db, showToast, setTab, onOpenMenu, savedIds, onToggleSave, setCaptureMode }) {
  const [storyView, setStoryView] = useState(null);
  const [showAllStories, setShowAllStories] = useState(false);
  const visibleStories = showAllStories ? stories : stories.slice(0, 10);
  return (
    <div>
      <div style={{ display: 'flex', gap: 10, margin: '10px 0' }}>
        <button className="pill" style={{ flex: 1, background: '#fff', color: '#111' }} onClick={() => { setCaptureMode('photo'); setTab('capture'); }}>📸 Take RAWLY</button>
        <button className="pill" style={{ flex: 1, background: '#1A1A1A', color: '#fff' }} onClick={() => { setCaptureMode('story'); setTab('capture'); }}>✨ Story</button>
      </div>

      <div className="section-caption">Stories — 24h</div>
      <div className="stories">
        <div className="story-item" onClick={() => { setCaptureMode('story'); setTab('capture'); }}>
          <div className="ring" style={{ background: '#333' }}>
            <div className="av">{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'Y')[0]}<span className="story-plus">+</span></div>
          </div>
          Your Story
        </div>
        {visibleStories.map((s) => {
          const u = U(s.userId);
          return (
            <div key={s.id} className="story-item" onClick={() => setStoryView(s)}>
              <div className="ring"><div className="av">{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div></div>
              {u.username}
            </div>
          );
        })}
      </div>
      {stories.length > 10 && <button className="pill" style={{ width: '100%', background: '#1A1A1A', color: '#fff', marginBottom: 12 }} onClick={() => setShowAllStories(!showAllStories)}>{showAllStories ? 'Show Less' : `Show All ${stories.length} Stories`}</button>}

      <div className="section-caption">Today — Real Moments</div>
      {posts.length === 0 ? (
        <div className="center" style={{ padding: 30 }}>
          <div style={{ fontSize: 60 }}>📸</div>
          <h2 style={{ marginTop: 12 }}>No Posts Yet</h2>
          <p className="small">First RAWLY — Nuvve Teesko! Live Camera tho</p>
          <button className="pill large" style={{ width: '100%', marginTop: 16 }} onClick={() => setTab('capture')}>Take First RAWLY</button>
        </div>
      ) : (
        posts.map((p) => (
          <PostCard key={p.id} p={p} user={user} profile={profile} U={U} db={db} showToast={showToast} posts={posts} onOpenMenu={() => onOpenMenu(p)} savedIds={savedIds} onToggleSave={onToggleSave} />
        ))
      )}

      {storyView && <StoryViewer story={storyView} stories={stories} U={U} user={user} profile={profile} db={db} showToast={showToast} onClose={() => setStoryView(null)} />}
    </div>
  );
}

function StoryViewer({ story, stories, U, user, profile, db, showToast, onClose }) {
  const [idx, setIdx] = useState(stories.findIndex((s) => s.id === story.id));
  const [showShare, setShowShare] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const cur = stories[idx] || story;
  const u = U(cur.userId);
  useEffect(() => {
    const t = setTimeout(() => { if (idx + 1 >= stories.length) onClose(); else setIdx(idx + 1); }, 5000);
    return () => clearTimeout(t);
  }, [idx, stories.length, onClose]);
  if (!cur) return null;
  return (
    <div className="story-viewer">
      <div className="progress">{stories.map((_, i) => (<i key={i}><b style={{ width: i < idx ? '100%' : i === idx ? '30%' : '0%' }} /></i>))}</div>
      <div className="row-between" style={{ padding: '6px 10px' }}>
        <div className="row">
          <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
          <b style={{ color: '#fff' }}>{u.username}</b>
          <span className="small">{timeAgo(cur.createdAt)} ago</span>
        </div>
        <button className="iconbtn" onClick={onClose}>X</button>
      </div>
      <div style={{ flex: 1, position: 'relative', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }} onClick={() => { if (idx + 1 >= stories.length) onClose(); else setIdx(idx + 1); }}>
        {isVidUrl(cur.media) ? <video src={cur.media} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={cur.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
        {cur.frontMedia && <div className="bereal-pip">{isVidUrl(cur.frontMedia) ? <video src={cur.frontMedia} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={cur.frontMedia} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>}
        {cur.caption && <div style={{ position: 'absolute', left: 12, right: 12, bottom: 16, color: '#fff', fontWeight: 600, textShadow: '0 1px 6px #000' }}>{cur.caption}</div>}
      </div>
      <div style={{ padding: 12, display: 'flex', gap: 8, background: '#000' }}>
        <input placeholder="Reply to story..." onKeyDown={(e) => { if (e.key === 'Enter' && e.target.value.trim()) { showToast('Reply Sent', ''); e.target.value = ''; } }} />
        <button className="pill" onClick={() => setShowShare(true)}>↗</button>
        <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ReactionBar postId={cur.id} user={user} db={db} side="right" isStory={true} storyId={cur.id} />
        </div>
      </div>
      {showShare && <ShareSheet item={cur} type="story" user={user} profile={profile} db={db} onClose={() => setShowShare(false)} showToast={showToast} />}
    </div>
  );
}

function UserProfileSheet({ userId, U, posts, onClose, user, profile, showToast }) {
  const u = U(userId);
  const userPosts = posts.filter((p) => p.userId === userId);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="handle" />
        <div className="center">
          <div className="av lg" style={{ background: `hsl(${u.hue} 55% 42%)`, margin: '0 auto' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
          <h2 style={{ marginTop: 10 }}>{u.name}</h2>
          <p className="small">@{u.username} • {userPosts.length} posts</p>
        </div>
        <div className="grid3" style={{ marginTop: 14 }}>
          {userPosts.slice(0, 9).map((p) => (
            <div key={p.id} className="cell"><DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /></div>
          ))}
        </div>
        <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

function SettingsSheet({ onClose, user, profile, db, showToast }) {
  const [notif, setNotif] = useState(true);
  const [dark, setDark] = useState(true);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><b style={{ fontSize: 20 }}>Settings</b><button className="iconbtn" onClick={onClose}>X</button></div>
        <div className="set-list" style={{ marginTop: 14 }}>
          <div className="set-row"><span>🔔</span><div style={{ flex: 1 }}><b>Notifications</b><div className="small">RAWLY Time alerts</div></div><button className={`toggle ${notif ? 'on' : ''}`} onClick={() => setNotif(!notif)} /></div>
          <div className="set-row"><span>🌙</span><div style={{ flex: 1 }}><b>Dark Mode</b><div className="small">Always Dark — BeReal Style</div></div><button className={`toggle ${dark ? 'on' : ''}`} onClick={() => setDark(!dark)} /></div>
          <div className="set-row" onClick={() => showToast('Account', profile?.username || '')}><span>👤</span><div style={{ flex: 1 }}><b>Account</b><div className="small">@{profile?.username}</div></div><span>›</span></div>
          <div className="set-row" onClick={async () => { await signOut(auth); onClose(); }}><span>🚪</span><div style={{ flex: 1 }}><b style={{ color: '#ff3b30' }}>Logout</b></div><span>›</span></div>
        </div>
        <p className="small center" style={{ marginTop: 12 }}>RAWLY • Real Only • v1.0</p>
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
            <div className="row-between"><b>@{U(viewPost.userId).username}</b><button className="iconbtn" onClick={() => setViewPost(null)}>X</button></div>
            <div style={{ marginTop: 12 }}>
              <PostCard p={viewPost} user={user} profile={profile} U={U} db={db} showToast={showToast} posts={posts} onOpenMenu={() => {}} savedIds={savedIds} onToggleSave={onToggleSave} />
            </div>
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
    if (!user?.uid) return;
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
  }, [db, user?.uid]);
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); showToast('Link Copied', ''); }
    catch (e) { window.alert(link); }
  };
  const shareToChat = async (chat) => {
    const msgText = type === 'story' ? `Story chudu: ${item.caption || ''} ${link}` : `Post chudu: ${item.caption || ''} ${link}`;
    await push(ref(db, `chats/${chat.id}/messages`), { senderId: user.uid, senderName: profile?.name || 'User', text: msgText, createdAt: new Date().toISOString(), isShare: true, sharedItem: { id: item.id, type: type, media: item.media, caption: item.caption || '' } });
    await update(ref(db, `chats/${chat.id}`), { lastMessage: 'Shared a ' + type, lastAt: new Date().toISOString() });
    setSentTo((prev) => [...prev, chat.id]);
    showToast('Sent to Chat!', 'Message lo link vellindi');
  };
  const shareToStory = async () => {
    try {
      await push(ref(db, 'stories'), { userId: user.uid, username: profile?.username || 'you', media: item.media, frontMedia: item.frontMedia || '', caption: 'Shared: ' + (item.caption || ''), type: 'STORY', hue: 20, createdAt: new Date().toISOString(), sharedFrom: item.id });
      showToast('Shared to Your Story!', '24h untundi'); onClose();
    } catch (e) { window.alert(e.message); }
  };
  const nativeShare = async () => {
    if (navigator.share) { try { await navigator.share({ title: 'RAWLY', text: item.caption || 'Check this RAWLY!', url: link }); } catch (e) {} }
    else copyLink();
  };
  const filteredChats = chats.filter((c) => (c.otherId || '').toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '92vh' }}>
        <div className="handle" />
        <div className="row-between"><b style={{ fontSize: 20 }}>Share</b><button className="iconbtn" onClick={onClose}>X</button></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginTop: 16, textAlign: 'center' }}>
          <div onClick={() => setShowChatPicker(true)}><div style={{ width: 58, height: 58, borderRadius: '50%', background: '#1A1A1A', border: '1px solid #222', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>💬</div><div className="small" style={{ marginTop: 6 }}>Chat</div></div>
          <div onClick={shareToStory}><div style={{ width: 58, height: 58, borderRadius: '50%', background: '#1A1A1A', border: '1px solid #222', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>✨</div><div className="small" style={{ marginTop: 6 }}>Story</div></div>
          <div onClick={copyLink}><div style={{ width: 58, height: 58, borderRadius: '50%', background: '#1A1A1A', border: '1px solid #222', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>{copied ? '✅' : '🔗'}</div><div className="small" style={{ marginTop: 6 }}>{copied ? 'Copied!' : 'Copy Link'}</div></div>
          <div onClick={nativeShare}><div style={{ width: 58, height: 58, borderRadius: '50%', background: '#1A1A1A', border: '1px solid #222', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>⋯</div><div className="small" style={{ marginTop: 6 }}>More</div></div>
        </div>
        {!showChatPicker ? (
          <div style={{ marginTop: 16 }}><input placeholder="Search chats..." value={search} onChange={(e) => setSearch(e.target.value)} onClick={() => setShowChatPicker(true)} readOnly /><p className="small center" style={{ marginTop: 10 }}>Chat lo pampali ante - Chat icon click chey</p></div>
        ) : (
          <div style={{ marginTop: 16 }}>
            <input placeholder="Search chats..." value={search} onChange={(e) => setSearch(e.target.value)} autoFocus />
            <div style={{ maxHeight: 260, overflowY: 'auto', marginTop: 10 }}>
              {filteredChats.length === 0 ? <p className="small center" style={{ padding: 16 }}>Chats levu - Mundhu Chat lo friend tho matladu.</p> : filteredChats.map((c) => (
                <div key={c.id} className="card row-between" style={{ marginBottom: 8 }}>
                  <div className="row"><div className="av sm" style={{ background: 'hsl(200 55% 42%)' }}>{(c.otherId || 'U')[0].toUpperCase()}</div><div><b>{(c.otherId || '').slice(0, 12)}...</b><div className="small">{c.lastMessage || 'No messages'}</div></div></div>
                  <button className="pill" style={{ background: sentTo.includes(c.id) ? '#1A1A1A' : '#fff', color: sentTo.includes(c.id) ? '#999' : '#111' }} onClick={() => shareToChat(c)}>{sentTo.includes(c.id) ? 'Sent' : 'Send'}</button>
                </div>
              ))}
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
  const otherUser = (id) => allUsers.find((u) => u.id === id) || { name: id?.slice(0, 8) || 'User', username: 'user', hue: 200, photo: '' };
  if (activeChat) {
    const ou = otherUser(activeChat.otherId);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 150px)' }}>
        <div className="row-between" style={{ padding: '10px 0', borderBottom: '1px solid #222' }}>
          <div className="row"><button className="iconbtn" onClick={() => setActiveChat(null)}>‹</button><div className="av sm" style={{ background: `hsl(${ou.hue} 55% 42%)` }}>{ou.photo ? <img src={ou.photo} alt="" /> : (ou.name || 'U')[0]}</div><div><b>{ou.name}</b><div className="small">@{ou.username} - Online</div></div></div>
          <button className="iconbtn">📞</button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {messages.length === 0 ? <p className="small center" style={{ marginTop: 40 }}>Say Hi!<br />First message pampu.</p> : messages.map((m) => {
            const mine = m.senderId === user.uid;
            return (
              <div key={m.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '78%', background: mine ? '#fff' : '#1A1A1A', color: mine ? '#111' : '#fff', padding: '10px 14px', borderRadius: mine ? '18px 18px 4px 18px' : '18px 18px 18px 4px' }}>
                {m.sharedItem ? <div><div style={{ fontSize: 13, opacity: 0.9 }}>Shared {m.sharedItem.type}</div>{m.sharedItem.media && <img src={m.sharedItem.media} alt="" style={{ width: 160, height: 200, objectFit: 'cover', borderRadius: 12, marginTop: 6 }} />}<div style={{ fontSize: 14, marginTop: 4 }}>{m.sharedItem.caption}</div></div> : m.text}
                <div className="small" style={{ textAlign: 'right', marginTop: 4, opacity: 0.7, color: mine ? '#777' : '#999' }}>{timeAgo(m.createdAt)}</div>
              </div>
            );
          })}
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
              <div className="row"><div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">@{u.username}</div></div></div>
              <button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => startChat(u)}>Chat</button>
            </div>
          ))}
        </div>
      )}
      <div style={{ marginTop: 12 }}>
        {chats.length === 0 ? <p className="small center" style={{ padding: 30 }}>No chats yet.<br />+ New click chesi friend tho matladu.</p> : chats.filter((c) => (otherUser(c.otherId).name || '').toLowerCase().includes(search.toLowerCase())).map((c) => {
          const ou = otherUser(c.otherId);
          return (
            <div key={c.id} className="card row-between" style={{ marginBottom: 8 }} onClick={() => setActiveChat(c)}>
              <div className="row"><div className="av" style={{ background: `hsl(${ou.hue} 55% 42%)` }}>{ou.photo ? <img src={ou.photo} alt="" /> : (ou.name || 'U')[0]}</div><div><b>{ou.name}</b><div className="small">{c.lastMessage || 'Start chatting...'}</div></div></div>
              <span className="small">{c.lastAt ? timeAgo(c.lastAt) : ''}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ===== RealMoji Camera — Face Selfie — BeReal Style =====
function RealMojiCamera({ emoji, onClose, onDone }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  useEffect(() => {
    let s = null;
    (async () => {
      try {
        s = await getFrontCameraStream();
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
      <p style={{ textAlign: 'center', color: '#ccc', fontSize: 15, lineHeight: 1.4, marginTop: 14, padding: '0 20px' }}>It&apos;s simple, just capture your own representation of the following emoji with a picture</p>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 'min(78vw, 340px)', aspectRatio: '1/1', borderRadius: '50%', overflow: 'hidden', border: '4px solid #fff', boxShadow: '0 0 0 2px rgba(255,255,255,.15)', background: '#111' }}>
          <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <button onClick={capture} style={{ width: 78, height: 78, borderRadius: '50%', border: '4px solid #fff', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: 38 }}>{emoji}</span></button>
      </div>
      <canvas ref={canvasRef} hidden />
    </div>
  );
}

// ===== ReactionBar — RIGHT SIDE TOP — Paina Reaction =====
function ReactionBar({ postId, user, db, side, isStory, storyId, U }) {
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
  const doEmoji = async (e) => { await set(ref(db, `${basePath}/reactions/${user.uid}`), e); setShowPicker(false); };
  const doRealmoji = (emoji) => { setSelectedEmoji(emoji); setRealmojiEmoji(emoji); setShowPicker(false); };
  const saveRealmoji = async (image) => {
    await set(ref(db, `${basePath}/realmojis/${user.uid}`), { emoji: realmojiEmoji || selectedEmoji, image, createdAt: new Date().toISOString(), username: user?.displayName || '' });
    setRealmojiEmoji(null);
  };
  const totalCount = Object.keys(realmojis).length + Object.keys(reactions).length;
  return (
    <div style={{ position: 'relative' }}>
      <button className="act" onClick={() => { setShowPicker(!showPicker); setShowAll(false); }} style={{ fontSize: myRealmoji ? 0 : 24, background: 'none', border: 'none', color: '#111', lineHeight: 1, padding: 0 }}>
        {myRealmoji ? <img src={myRealmoji.image} alt="" style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', border: '2px solid #fff' }} /> : (myReaction || '😊')}
      </button>
      {showPicker && (
        <div style={{ position: 'absolute', bottom: 44, right: 0, background: '#111', borderRadius: 16, padding: 10, zIndex: 30, width: 260, border: '1px solid #222' }}>
          <div className="row-between"><b style={{ fontSize: 14 }}>Real Reaction</b><button onClick={() => setShowPicker(false)} style={{ background: 'none', border: 'none', color: '#fff' }}>X</button></div>
          <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
            {EMOJIS.map(e => (<button key={e} onClick={() => { setSelectedEmoji(e); doEmoji(e); }} style={{ fontSize: 24, background: myReaction === e || selectedEmoji === e ? '#1A1A1A' : 'transparent', border: selectedEmoji === e ? '2px solid #fff' : 'none', borderRadius: 10, width: 40, height: 40 }}>{e}</button>))}
          </div>
          <p className="small" style={{ marginTop: 8 }}>Selected: <b style={{ color: '#fff', fontSize: 16 }}>{selectedEmoji}</b> — Ee emoji tho nee face selfie vastundi</p>
          <button className="pill" style={{ width: '100%', marginTop: 8, background: '#fff', color: '#111' }} onClick={() => doRealmoji(selectedEmoji)}>{selectedEmoji} RealMoji — Face Selfie Teesko</button>
          <button className="pill" style={{ width: '100%', marginTop: 6, background: '#1A1A1A', color: '#fff' }} onClick={() => { setShowPicker(false); setShowAll(true); }}>See All Reactions ({totalCount}) →</button>
        </div>
      )}
      {showAll && (
        <div className="backdrop" onClick={() => setShowAll(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="handle" />
            <div className="row-between"><b style={{ fontSize: 18 }}>All Reactions — {totalCount}</b><button className="iconbtn" onClick={() => setShowAll(false)}>X</button></div>
            {Object.entries(realmojis).length === 0 && Object.entries(reactions).length === 0 && <p className="small" style={{ marginTop: 12 }}>Inka reactions levu.</p>}
            {Object.entries(realmojis).map(([uid, r]) => (
              <div key={uid} className="card row" style={{ marginTop: 8 }}>
                <div style={{ position: 'relative' }}>
                  <img src={r.image} alt="" style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }} />
                  <span style={{ position: 'absolute', bottom: -2, right: -2, fontSize: 14, background: '#fff', borderRadius: '50%', width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{r.emoji}</span>
                </div>
                <div><b>{uid === user?.uid ? 'You' : (U ? U(uid).username : 'Friend')}</b><div className="small">{r.emoji} • RealMoji — Face Selfie</div></div>
              </div>
            ))}
            {Object.entries(reactions).map(([uid, e]) => (
              <div key={uid} className="card row" style={{ marginTop: 8 }}><span style={{ fontSize: 26 }}>{e}</span><b>{uid === user?.uid ? 'You' : (U ? U(uid).username : 'Friend')}</b></div>
            ))}
          </div>
        </div>
      )}
      {realmojiEmoji && <RealMojiCamera emoji={realmojiEmoji} onClose={() => setRealmojiEmoji(null)} onDone={saveRealmoji} />}
    </div>
  );
}

function PostCommentsPreview({ postId, db }) {
  const [list, setList] = useState([]);
  useEffect(() => {
    return onValue(ref(db, `posts/${postId}/comments`), (s) => {
      const v = s.val() || {};
      const arr = Object.entries(v).map(([id, c]) => ({ id, ...c }));
      arr.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      setList(arr.slice(0, 3));
    });
  }, [postId, db]);
  if (list.length === 0) return null;
  return (
    <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {list.map((c) => (
        <div key={c.id} style={{ fontSize: 15, lineHeight: 1.35 }}><b style={{ color: '#fff' }}>{c.username || 'user'}</b><span style={{ color: '#fff', marginLeft: 8 }}>{c.text}</span></div>
      ))}
    </div>
  );
}

// ===== PostCard — EXACT BeReal =====
function PostCard({ p, user, profile, U, db, showToast, posts, onOpenMenu, savedIds, onToggleSave }) {
  const [showComments, setShowComments] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showUser, setShowUser] = useState(false);
  const [showAllReactions, setShowAllReactions] = useState(false);
  const u = U(p.userId);
  return (
    <div className="post-bereal">
      <div className="row" style={{ padding: '4px 2px 10px' }}>
        <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)`, width: 40, height: 40 }} onClick={() => setShowUser(true)}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
        <div style={{ flex: 1, lineHeight: 1.2 }} onClick={() => setShowUser(true)}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><b style={{ fontSize: 16, color: '#fff' }}>{u.username}</b>{p.isLate && <span style={{ background: '#ff3b30', color: '#fff', fontSize: 10, padding: '2px 6px', borderRadius: 99 }}>Late</span>}</div>
          <div style={{ fontSize: 13, color: '#888' }}>{formatBeRealDate(p.createdAt)}</div>
        </div>
        <button onClick={() => onOpenMenu()} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 22, letterSpacing: 2, padding: '0 4px' }}>•••</button>
      </div>

      <div className="media-bereal">
        <DualMedia p={p} />
        {/* LEFT SIDE — Real Reactions — Vere vallu pettina photos + counting */}
        <RealMojiLeftStack postId={p.id} db={db} onClick={() => setShowAllReactions(true)} />
        {/* RIGHT SIDE — Paina Reaction → Kindha Comments → Kindha Share */}
        <div style={{ position: 'absolute', right: 12, bottom: 12, display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center', zIndex: 10 }}>
          <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,.4)' }}>
            <ReactionBar postId={p.id} user={user} db={db} side="right" U={U} />
          </div>
          <button onClick={() => setShowComments(!showComments)} style={{ background: 'none', border: 'none', position: 'relative', padding: 0, lineHeight: 1 }}>
            <span style={{ fontSize: 26, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,.8))' }}>💬</span>
            <span style={{ position: 'absolute', top: -8, right: -10, background: '#fff', color: '#111', fontSize: 11, fontWeight: 800, padding: '2px 5px', borderRadius: 7, boxShadow: '0 1px 4px rgba(0,0,0,.5)' }}><CommentsCount postId={p.id} db={db} />+</span>
          </button>
          <button onClick={() => setShowShare(true)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 28, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,.8))', padding: 0, lineHeight: 1 }}>➤</button>
        </div>
      </div>

      {p.caption && <div style={{ marginTop: 12, fontSize: 15, lineHeight: 1.35 }}><b style={{ color: '#fff' }}>{u.username}</b><span style={{ color: '#fff', marginLeft: 8 }}>{p.caption}</span></div>}
      <button onClick={() => setShowComments(!showComments)} style={{ background: 'none', border: 'none', color: '#888', fontSize: 15, display: 'flex', gap: 8, alignItems: 'center', marginTop: 12, padding: 0 }}><span style={{ fontSize: 16 }}>💬</span> View all <CommentsCount postId={p.id} db={db} /> comments</button>
      <PostCommentsPreview postId={p.id} db={db} />
      {showComments && <div style={{ padding: '12px 2px 4px' }}><NestedComments postId={p.id} user={user} profile={profile} db={db} /></div>}
      {showShare && <ShareSheet item={p} type="photo" user={user} profile={profile} db={db} onClose={() => setShowShare(false)} showToast={showToast} />}
      {showUser && <UserProfileSheet userId={p.userId} U={U} posts={posts} onClose={() => setShowUser(false)} user={user} profile={profile} showToast={showToast} />}
      {showAllReactions && <AllReactionsSheet postId={p.id} db={db} user={user} U={U} onClose={() => setShowAllReactions(false)} />}
    </div>
  );
}

// ===== All Reactions Sheet — Left stack click chesthe — anni RealMoji photos list =====
function AllReactionsSheet({ postId, db, user, U, onClose }) {
  const [list, setList] = useState([]);
  useEffect(() => {
    return onValue(ref(db, `posts/${postId}/realmojis`), (s) => {
      const v = s.val() || {};
      setList(Object.entries(v).map(([uid, r]) => ({ uid, ...r })));
    });
  }, [postId, db]);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><b style={{ fontSize: 18 }}>Real Reactions — {list.length}</b><button className="iconbtn" onClick={onClose}>X</button></div>
        {list.length === 0 ? <p className="small" style={{ marginTop: 12 }}>Inka reactions levu.</p> : list.map((r) => (
          <div key={r.uid} className="card row" style={{ marginTop: 8 }}>
            <div style={{ position: 'relative' }}>
              <img src={r.image} alt="" style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover' }} />
              <span style={{ position: 'absolute', bottom: -2, right: -2, fontSize: 14, background: '#fff', borderRadius: '50%', width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{r.emoji}</span>
            </div>
            <div><b>{r.uid === user?.uid ? 'You' : (U ? U(r.uid).username : 'Friend')}</b><div className="small">{r.emoji} • RealMoji</div></div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ===== ClipsTab — Same Post Style =====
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
      children.forEach(c => { const r = c.getBoundingClientRect(); const dist = Math.abs(r.top); if (dist < bestDist) { bestDist = dist; best = c.dataset.id; } });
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
      <div className="row-between" style={{ padding: '12px 0' }}><b style={{ fontSize: 24 }}>Clips</b><button className="pill" onClick={() => { setTab('capture'); }}>+ New Clip</button></div>
      <div ref={listRef} className="clips-scroll">
        {clips.map((clip, i) => {
          const u = U(clip.userId);
          const isActive = activeId === clip.id;
          const front = clip.frontMedia || clip.frontImage || '';
          return (
            <div key={clip.id} data-id={clip.id} className="clip-item">
              <div style={{ position: 'absolute', inset: 0 }}>
                {isVidUrl(clip.media) ? <video src={clip.media} autoPlay={isActive} loop playsInline muted={!isActive} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <DualMedia p={clip} style={{ width: '100%', height: '100%', borderRadius: 0 }} />}
                {isVidUrl(clip.media) && front && (isVidUrl(front) ? <video src={front} autoPlay loop playsInline muted className="dual-front" /> : <img src={front} alt="" className="dual-front" />)}
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,.65) 0%, transparent 30%, transparent 70%, rgba(0,0,0,.35) 100%)', pointerEvents: 'none' }} />
              </div>
              <RealMojiLeftStack postId={clip.id} db={db} onClick={() => {}} />
              <div style={{ position: 'absolute', top: 14, left: 12, right: 12, display: 'flex', alignItems: 'center', gap: 10, zIndex: 10 }}>
                <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)`, width: 40, height: 40 }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
                <div style={{ flex: 1, lineHeight: 1.1 }}><b style={{ textShadow: '0 1px 6px #000', color: '#fff', fontSize: 16 }}>{u.username}</b><div className="small" style={{ color: '#ddd' }}>{formatBeRealDate(clip.createdAt)}</div></div>
                <span style={{ background: 'rgba(0,0,0,.5)', padding: '4px 10px', borderRadius: 99, fontSize: 12, color: '#fff' }}>{i + 1}/{clips.length}</span>
              </div>
              {clip.caption && <p style={{ position: 'absolute', top: 60, left: 12, right: 12, zIndex: 10, fontSize: 20, fontWeight: 700, color: '#fff', textShadow: '0 1px 6px #000', lineHeight: 1.25 }}>{clip.caption}</p>}
              {clip.musicName && <p className="small" style={{ position: 'absolute', left: 12, bottom: 18, zIndex: 10, color: '#fff', textShadow: '0 1px 4px #000' }}>🎵 {clip.musicName}</p>}
              <div style={{ position: 'absolute', right: 12, bottom: 18, display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center', zIndex: 10 }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,.4)' }}><ReactionBar postId={clip.id} user={user} db={db} side="right" U={U} /></div>
                <button onClick={() => setShowComments(showComments === clip.id ? null : clip.id)} style={{ background: 'none', border: 'none', padding: 0, lineHeight: 1 }}><span style={{ fontSize: 26, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,.8))' }}>💬</span></button>
                <button onClick={() => setShowShare(clip)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 28, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,.8))', padding: 0, lineHeight: 1 }}>➤</button>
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

function CaptureTab({ setTab, showToast, db, user, profile, startMode, onModeUsed, allUsers }) {
  const [mode, setMode] = useState(startMode || 'photo');
  const [step, setStep] = useState('choose');
  const [frontImage, setFrontImage] = useState('');
  const [backImage, setBackImage] = useState('');
  const [dualMode, setDualMode] = useState(true);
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
      showToast('Live Camera On', 'Front + Back Dual Ready — Real Time Only');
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
      recTimerRef.current = setInterval(() => setElapsed(e => { if (e + 1 >= 15) { stopRecording(); return e; } return e + 1; }), 1000);
    } else clearInterval(recTimerRef.current);
    return () => clearInterval(recTimerRef.current);
  }, [recording]);
  useEffect(() => {
    if (timer > 0) {
      timerRef.current = setTimeout(() => { if (timer === 1) { capturePhoto(); setTimer(0); } else setTimer(timer - 1); }, 1000);
    }
    return () => clearTimeout(timerRef.current);
  }, [timer]);

  const capturePhoto = async () => {
    if (!isLive) { showToast('Camera On chey', 'Mundhu Live Camera start chey'); return; }
    const fC = frontCanvasRef.current, bC = backCanvasRef.current;
    let fData = '', bData = '';
    if (fC && frontVideoRef.current) {
      const fv = frontVideoRef.current;
      fC.width = fv.videoWidth || 480; fC.height = fv.videoHeight || 640;
      const ctx = fC.getContext('2d'); ctx.drawImage(fv, 0, 0, fC.width, fC.height);
      addWatermark(fC);
      fData = fC.toDataURL('image/jpeg', 0.7);
      setFrontImage(fData);
    }
    if (bC && backVideoRef.current && backStream) {
      const bv = backVideoRef.current;
      bC.width = bv.videoWidth || 480; bC.height = bv.videoHeight || 640;
      const ctx = bC.getContext('2d'); ctx.drawImage(bv, 0, 0, bC.width, bC.height);
      addWatermark(bC);
      bData = bC.toDataURL('image/jpeg', 0.7);
      setBackImage(bData);
    }
    if (!bData && fData) setBackImage(fData);
    stopStreams();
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
  const doSend = async () => {
    if (!backImage && !frontImage) { showToast('Photo ledu', 'Mundhu Live Camera tho capture chey'); return; }
    try {
      const payload = {
        userId: safeUid(user), username: safeName(profile), caption: caption || '',
        media: backImage || frontImage, frontMedia: frontImage || '',
        type: mode === 'reel' ? 'REEL' : mode === 'story' ? 'STORY' : 'REAL',
        hue: Math.floor(Math.random() * 360), createdAt: new Date().toISOString(),
        musicName: selectedMusic?.name || '', isLate: new Date().getHours() >= 22, isRealTime: true
      };
      if (mode === 'story') await push(ref(db, 'stories'), payload);
      else await push(ref(db, 'posts'), payload);
      showToast(mode === 'story' ? 'Story Posted! 🎉' : 'RAWLY Posted! 🎉', caption ? caption.slice(0, 30) : '');
      setStep('choose'); setFrontImage(''); setBackImage(''); setCaption('');
      setTab('home');
    } catch (e) { window.alert('Post Fail: ' + e.message); }
  };

  if (step === 'choose') return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}><b style={{ fontSize: 24 }}>Capture</b><span className="small">Real Time Only • No Gallery</span></div>
      <div className="seg">
        <button className={mode === 'photo' ? 'on photo' : ''} onClick={() => setMode('photo')}>📸 Photo</button>
        <button className={mode === 'reel' ? 'on reel' : ''} onClick={() => setMode('reel')}>🎬 Reel</button>
        <button className={mode === 'story' ? 'on story' : ''} onClick={() => setMode('story')}>✨ Story</button>
      </div>
      <div className="capture-choose" onClick={() => { setStep('camera'); startLive(); }} style={{ border: '1px solid #222' }}>
        <span className="capture-choose-icon">🎥</span>
        <div style={{ flex: 1 }}><b>Open Live Camera — {mode === 'photo' ? 'Photo' : mode === 'reel' ? 'Reel (15s)' : 'Story'}</b><div className="small">Front + Back Dual • Real Time • No Filters</div></div>
        <span>›</span>
      </div>
      <div className="card" style={{ background: '#1A1A1A', border: '1px solid #222' }}>
        <b>⚡ Real Time Rule</b>
        <p className="small" style={{ marginTop: 6 }}>Photos, Clips, Stories — anni Live Camera tho matrame vastayi. Gallery nunchi upload cheyalemu — Fake undadu, Only Real untundi.</p>
      </div>
      <div className="card" style={{ marginTop: 10 }}>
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
        <b style={{ fontSize: 18 }}>{mode === 'photo' ? '📸 Photo — Live' : mode === 'reel' ? '🎬 Reel — Live' : '✨ Story — Live'}</b>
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
              <div style={{ position: 'absolute', top: 12, left: 12, width: '28%', aspectRatio: '3/4', borderRadius: 10, overflow: 'hidden', border: '2px solid #000', boxShadow: '0 4px 16px rgba(0,0,0,.5)', zIndex: 5 }}>
                <video ref={frontVideoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            )}
          </>
        ) : (
          <div className="sim" onClick={startLive}>📷<br />Tap to Start Camera<br /><span className="viewfinder-caption">Real Time Only — No Gallery</span></div>
        )}
        {timer > 0 && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 90, fontWeight: 900, background: 'rgba(0,0,0,.4)', zIndex: 10, color: '#fff' }}>{timer}</div>}
        {recording && <div style={{ position: 'absolute', top: 12, right: 12, zIndex: 10 }}><span className="rec-timer">● REC {elapsed}s / 15s</span></div>}
        <canvas ref={frontCanvasRef} hidden /><canvas ref={backCanvasRef} hidden />
      </div>
      <div className="zoom-row">{[0.5, 1, 2].map(z => <button key={z} className={zoom === z ? 'on' : ''} onClick={() => handleZoom(z)}>{z}x</button>)}</div>
      <div className="camera-bottom">
        <button className="camera-thumb" onClick={() => setDualMode(!dualMode)}>🔄</button>
        <button className={`shutter ${mode} ${recording ? 'stop' : ''}`} onClick={handleShutter}><div /></button>
        <button className="camera-thumb" onClick={() => { if (!isLive) startLive(); else stopStreams(); }}>{isLive ? '⏹' : '▶'}</button>
      </div>
      <div className="seg camera-seg">
        <button className={mode === 'photo' ? 'on photo' : ''} onClick={() => setMode('photo')}>Photo</button>
        <button className={mode === 'reel' ? 'on reel' : ''} onClick={() => setMode('reel')}>Reel</button>
        <button className={mode === 'story' ? 'on story' : ''} onClick={() => setMode('story')}>Story</button>
      </div>
      <p className="small center">Timer: <b style={{ color: '#fff' }} onClick={() => setTimer(3)}>3s</b> • Dual: {dualMode ? 'ON' : 'OFF'} • Zoom: {zoom}x • Real Time Only</p>
    </div>
  );

  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <button className="iconbtn" onClick={() => setStep('camera')}>‹</button>
        <b style={{ fontSize: 18 }}>Send RAWLY — Live Capture</b>
        <span style={{ width: 38 }} />
      </div>
      <div style={{ position: 'relative', width: '100%', aspectRatio: '3/4', borderRadius: 18, overflow: 'hidden', background: '#111' }}>
        {backImage ? (isVidUrl(backImage) ? <video src={backImage} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={backImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />) : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>📸</div>}
        {frontImage && <div style={{ position: 'absolute', top: 12, left: 12, width: '28%', aspectRatio: '3/4', borderRadius: 10, overflow: 'hidden', border: '2px solid #000', boxShadow: '0 4px 16px rgba(0,0,0,.5)' }}>{isVidUrl(frontImage) ? <video src={frontImage} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={frontImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>}
        {caption && <div style={{ position: 'absolute', left: 12, right: 12, bottom: 12, color: '#fff', textShadow: '0 1px 6px #000', fontWeight: 600 }}>{caption}</div>}
      </div>
      <input placeholder="Add a caption... #rawly" value={caption} onChange={e => setCaption(e.target.value)} style={{ marginTop: 12 }} />
      <div className="seg" style={{ marginTop: 12 }}>
        <button className={mode === 'photo' ? 'on photo' : ''} onClick={() => setMode('photo')}>📸 Photo</button>
        <button className={mode === 'reel' ? 'on reel' : ''} onClick={() => setMode('reel')}>🎬 Reel</button>
        <button className={mode === 'story' ? 'on story' : ''} onClick={() => setMode('story')}>✨ Story</button>
      </div>
      <div className="row-between" style={{ marginTop: 4 }}>
        <span className="small">Audience</span>
        <div style={{ display: 'flex', gap: 6 }}>{['Everyone', 'Friends'].map(a => <button key={a} className={`chip ${audience === a ? 'on' : ''}`} onClick={() => setAudience(a)}>{a}</button>)}</div>
      </div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}><input type="checkbox" checked={recapMode} onChange={e => setRecapMode(e.target.checked)} style={{ width: 20 }} /> <span style={{ fontSize: 14 }}>Add to Today&apos;s Recap</span></label>
      <button className="pill large" style={{ width: '100%', background: '#fff', color: '#111', padding: 15, marginTop: 14 }} onClick={doSend}>Send RAWLY →</button>
      <button className="pill" style={{ width: '100%', marginTop: 8, background: '#1A1A1A', color: '#fff' }} onClick={() => { setFrontImage(''); setBackImage(''); setStep('camera'); startLive(); }}>🔄 Retake — Live Camera</button>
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
    if (sent.includes(to.id)) return;
    await push(ref(db, 'friend_requests'), { fromId: user.uid, fromName: profile?.name || 'User', toId: to.id, status: 'pending', createdAt: new Date().toISOString() });
    showToast('Request Sent', `To @${to.username}`);
  };
  const acceptReq = async (r) => { await update(ref(db, `friend_requests/${r.id}`), { status: 'accepted' }); showToast('Accepted!', `@${r.fromName} — Friend ayyadu`); };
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
              <div className="row"><div className="av sm" style={{ background: 'hsl(200 55% 42%)' }}>{(r.fromName || 'U')[0]}</div><div><b>{r.fromName}</b><div className="small">{timeAgo(r.createdAt)} ago</div></div></div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => acceptReq(r)}>Accept</button>
                <button className="pill" style={{ background: '#1A1A1A', color: '#fff' }} onClick={() => rejectReq(r)}>X</button>
              </div>
            </div>
          ))}
        </>
      )}
      <p style={{ margin: '16px 0 8px' }}><b>Discover People</b></p>
      {others.length === 0 ? <p className="small">Evaru leru — Friends ni invite chey.</p> : others.map(u => (
        <div key={u.id} className="card row-between" style={{ marginBottom: 8 }}>
          <div className="row"><div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">@{u.username}</div></div></div>
          <button className="pill" style={{ background: sent.includes(u.id) ? '#1A1A1A' : '#fff', color: sent.includes(u.id) ? '#999' : '#111' }} onClick={() => !sent.includes(u.id) && sendReq(u)}>{sent.includes(u.id) ? 'Requested' : 'Add Friend'}</button>
        </div>
      ))}
      <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={() => setTab('chat')}>Go to Chat →</button>
    </div>
  );
}

function ProfileTab({ user, profile, friends, posts, stories, showToast, db, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, exportState, onOpenSettings, savedIds, onToggleSave }) {
  const [tab2, setTab2] = useState('photos');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile?.name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [showFriends, setShowFriends] = useState(false);
  const [showRecaps, setShowRecaps] = useState(false);
  const [viewPost, setViewPost] = useState(null);
  const [yearlyView, setYearlyView] = useState(null);
  useEffect(() => { setName(profile?.name || ''); setBio(profile?.bio || ''); }, [profile]);
  const myPosts = posts.filter(p => p.userId === user.uid);
  const photos = myPosts.filter(p => p.type === 'REAL' || p.type === 'photo');
  const clips = myPosts.filter(p => p.type === 'REEL' || p.type === 'reel' || p.type === 'CLIP');
  const myStories = stories.filter(s => s.userId === user.uid);
  const recapDates = getAllRecapDates(user.uid);
  const savedPosts = posts.filter(p => (savedIds || []).includes(p.id));
  const saveProfile = async () => {
    try { await update(ref(db, `users/${user.uid}`), { name, bio }); showToast('Profile Updated', 'Saved!'); setEditing(false); }
    catch (e) { window.alert(e.message); }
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
        <div className="av lg" style={{ background: 'hsl(20 55% 42%)', margin: '0 auto' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'A')[0]}</div>
        {editing ? (
          <div style={{ marginTop: 12 }}>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Name" />
            <input value={bio} onChange={e => setBio(e.target.value)} placeholder="Bio" style={{ marginTop: 8 }} />
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button className="pill" style={{ flex: 1, background: '#fff', color: '#111' }} onClick={saveProfile}>Save</button>
              <button className="pill" style={{ flex: 1, background: '#1A1A1A', color: '#fff' }} onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <>
            <h2 style={{ marginTop: 12 }}>{profile?.name}</h2>
            <p className="small">@{profile?.username} • {profile?.bio}</p>
            <button className="pill" style={{ marginTop: 10, background: '#1A1A1A', color: '#fff' }} onClick={() => setEditing(true)}>✏️ Edit Profile</button>
          </>
        )}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 28, margin: '16px 0' }}>
          <div onClick={() => setTab2('photos')}><div className="stat-num">{photos.length}</div><div className="stat-label">Photos</div></div>
          <div onClick={() => setTab2('clips')}><div className="stat-num">{clips.length}</div><div className="stat-label">Clips</div></div>
          <div onClick={() => setShowFriends(true)}><div className="stat-num">{friends.length}</div><div className="stat-label">Friends</div></div>
        </div>
      </div>

      {/* DAILY RECAP */}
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
            {exportState.url && <a href={exportState.url} download="rawly-recap.webm" style={{ color: '#fff', fontSize: 14 }}>⬇ Download Recap Video</a>}
          </div>
        )}
      </div>

      {/* YEARLY RECAP — Photos + Clips + Stories */}
      <div className="card" style={{ marginBottom: 12 }}>
        <div className="row-between"><b>📅 Yearly Recap</b><span className="small">Photos + Clips + Stories</span></div>
        {getAllYears(posts, stories, user.uid).length === 0 ? (
          <p className="small" style={{ marginTop: 8 }}>Inka emi levu — Photo / Clip / Story teesko.</p>
        ) : (
          getAllYears(posts, stories, user.uid).map((yr) => {
            const s = getYearlyStats(posts, stories, user.uid, yr);
            return (
              <div key={yr} className="row-between" style={{ padding: '12px 0', borderBottom: '1px solid #222' }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <div style={{ width: 48, height: 48, borderRadius: 12, background: '#1A1A1A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>📅</div>
                  <div><b style={{ fontSize: 16 }}>{yr} Recap</b><div className="small">{s.total} moments • 📸 {s.photos} • 🎬 {s.clips} • ✨ {s.stories}</div></div>
                </div>
                <button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => setYearlyView(yr)}>▶ Play</button>
              </div>
            );
          })
        )}
      </div>

      <div className="seg2">
        <button className={tab2 === 'photos' ? 'on' : ''} onClick={() => setTab2('photos')}>📸 Photos</button>
        <button className={tab2 === 'clips' ? 'on' : ''} onClick={() => setTab2('clips')}>🎬 Clips</button>
        <button className={tab2 === 'saved' ? 'on' : ''} onClick={() => setTab2('saved')}>🔖 Saved ({savedPosts.length})</button>
      </div>

      {tab2 === 'photos' && (photos.length === 0 ? <p className="small center" style={{ padding: 20 }}>No photos yet — Live Camera nunchi teesko.</p> : <div className="grid3">{photos.map(p => (
        <div key={p.id} className="cell" onClick={() => setViewPost(p)}><DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /><RealCountBadge postId={p.id} db={db} /></div>
      ))}</div>)}
      {tab2 === 'clips' && (clips.length === 0 ? <p className="small center" style={{ padding: 20 }}>No clips yet.</p> : <div className="grid3">{clips.map(p => (
        <div key={p.id} className="cell tall" onClick={() => setViewPost(p)}><DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /><span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>▶</span><RealCountBadge postId={p.id} db={db} /></div>
      ))}</div>)}
      {tab2 === 'saved' && (savedPosts.length === 0 ? <p className="small center" style={{ padding: 20 }}>No saved posts — Post lo 🔖 Save click chey.</p> : <div className="grid3">{savedPosts.map(p => (
        <div key={p.id} className="cell" onClick={() => setViewPost(p)}><DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} /><RealCountBadge postId={p.id} db={db} /></div>
      ))}</div>)}

      <p className="small center" style={{ marginTop: 16 }}>My Stories — {myStories.length} • Active 24h • Real Time Only</p>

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
      {viewPost && (
        <div className="backdrop" onClick={() => setViewPost(null)}>
          <div className="sheet" onClick={e => e.stopPropagation()} style={{ maxHeight: '92vh' }}>
            <div className="handle" />
            <div className="row-between"><b>@{profile?.username} — Post</b><button className="iconbtn" onClick={() => setViewPost(null)}>X</button></div>
            <div style={{ marginTop: 12 }}>
              <PostCard p={viewPost} user={user} profile={profile} U={(id) => ({ name: profile?.name, username: profile?.username, hue: 20, photo: profile?.photo })} db={db} showToast={showToast} posts={posts} onOpenMenu={() => {}} savedIds={savedIds} onToggleSave={onToggleSave} />
            </div>
            <p className="small center" style={{ marginTop: 8 }}>😊 Reaction button click chey — evaru react chesaro full list vasthundi</p>
          </div>
        </div>
      )}
      {yearlyView && <YearlyRecapViewer year={yearlyView} uid={user.uid} posts={posts} stories={stories} profile={profile} onClose={() => setYearlyView(null)} onExport={onExport} exportState={exportState} />}
    </div>
  );
}

async function exportRecapVideo(moments, opts, onProgress) {
  const canvas = document.createElement('canvas');
  canvas.width = 720; canvas.height = 1280;
  const ctx = canvas.getContext('2d');
  const stream = canvas.captureStream(30);
  let rec;
  try { rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' }); }
  catch (e) { rec = new MediaRecorder(stream); }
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
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 720, 1280);
      if (img) ctx.drawImage(img, 0, 0, 720, 1280);
      else { ctx.fillStyle = '#111'; ctx.fillRect(0, 0, 720, 1280); ctx.fillStyle = '#fff'; ctx.font = '60px Arial'; ctx.fillText('📸', 320, 640); }
      if (front) {
        const pw = 202, ph = 269, px = 24, py = 24;
        ctx.save();
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.roundRect(px - 3, py - 3, pw + 6, ph + 6, 18); ctx.fill();
        ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 16); ctx.clip(); ctx.drawImage(front, px, py, pw, ph);
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 1080, 720, 200);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 34px Arial'; ctx.fillText(opts.title || 'My RAWLY Day', 36, 1140);
      ctx.font = '26px Arial'; ctx.fillText((m.caption || '').slice(0, 40), 36, 1185);
      ctx.font = '22px Arial'; ctx.fillText(`${i + 1}/${moments.length}`, 36, 1230);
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
        <div className="row"><div className="av sm" style={{ background: 'hsl(20 55% 42%)' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'U')[0]}</div><b style={{ color: '#fff' }}>{profile?.name} — Recap</b><span className="small">{recapView.dateKey}</span></div>
        <button className="iconbtn" onClick={onClose}>X</button>
      </div>
      <div style={{ flex: 1, background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }} onClick={() => { if (idx + 1 >= moments.length) onClose(); else setIdx(idx + 1); }}>
        {m && (isImgUrl(m.media) ? <img src={m.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : isVidUrl(m.media) ? <video src={m.media} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ fontSize: 60 }}>📸</span>)}
        {m?.frontMedia && <div className="bereal-pip">{isVidUrl(m.frontMedia) ? <video src={m.frontMedia} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={m.frontMedia} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>}
        <div style={{ position: 'absolute', left: 12, bottom: 16, right: 12 }}><b style={{ textShadow: '0 1px 6px #000', color: '#fff' }}>{m?.caption || ''}</b><div className="small" style={{ color: '#ddd' }}>{idx + 1}/{moments.length} • {m?.type}</div></div>
      </div>
      <div style={{ padding: 12, display: 'flex', gap: 8, background: '#000' }}>
        <button className="pill" style={{ flex: 1, background: '#fff', color: '#111' }} onClick={() => onExport(moments)} disabled={exportState.exporting}>{exportState.exporting ? `Exporting ${exportState.progress}%...` : '⬇ Export as Video'}</button>
        <button className="pill" style={{ flex: 1, background: '#1A1A1A', color: '#fff' }} onClick={onClose}>Close</button>
      </div>
      {exportState.url && <div style={{ padding: '0 12px 12px', textAlign: 'center', background: '#000' }}><a href={exportState.url} download="rawly-recap.webm" style={{ color: '#fff', fontWeight: 700 }}>⬇ Download Video</a></div>}
    </div>
  );
}

// ===== YEARLY RECAP VIEWER — Photos + Clips + Stories — Year motham =====
function YearlyRecapViewer({ year, uid, posts, stories, profile, onClose, onExport, exportState }) {
  const [idx, setIdx] = useState(0);
  const moments = getYearlyMoments(posts, stories, uid, year);
  const m = moments[idx];
  const stats = getYearlyStats(posts, stories, uid, year);
  useEffect(() => {
    if (!moments.length) return;
    const t = setTimeout(() => { if (idx + 1 >= moments.length) onClose(); else setIdx(idx + 1); }, 3000);
    return () => clearTimeout(t);
  }, [idx, moments.length, onClose]);
  if (!moments.length) return (
    <div className="backdrop" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}><div className="handle" /><p className="small center" style={{ padding: 20 }}>{year} lo emi levu.</p><button className="pill" style={{ width: '100%' }} onClick={onClose}>Close</button></div></div>
  );
  return (
    <div className="story-viewer">
      <div className="progress">{moments.map((_, i) => (<i key={i}><b style={{ width: i < idx ? '100%' : i === idx ? '30%' : '0%' }} /></i>))}</div>
      <div className="row-between" style={{ padding: '6px 10px' }}>
        <div className="row">
          <div className="av sm" style={{ background: 'hsl(20 55% 42%)' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'U')[0]}</div>
          <b style={{ color: '#fff' }}>{profile?.name} — {year} Recap</b>
          <span className="small">{stats.photos} 📸 • {stats.clips} 🎬 • {stats.stories} ✨</span>
        </div>
        <button className="iconbtn" onClick={onClose}>X</button>
      </div>
      <div style={{ flex: 1, background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }} onClick={() => { if (idx + 1 >= moments.length) onClose(); else setIdx(idx + 1); }}>
        {m && (isImgUrl(m.media) ? <img src={m.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : isVidUrl(m.media) ? <video src={m.media} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ fontSize: 60 }}>📸</span>)}
        {m?.frontMedia && <div className="bereal-pip">{isVidUrl(m.frontMedia) ? <video src={m.frontMedia} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={m.frontMedia} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>}
        <div style={{ position: 'absolute', left: 12, bottom: 16, right: 12 }}><b style={{ textShadow: '0 1px 6px #000', color: '#fff' }}>{m?.caption || ''}</b><div className="small" style={{ color: '#ddd' }}>{idx + 1}/{moments.length} • {m?.kind} • {formatBeRealDate(m?.createdAt)}</div></div>
      </div>
      <div style={{ padding: 12, display: 'flex', gap: 8, background: '#000' }}>
        <button className="pill" style={{ flex: 1, background: '#fff', color: '#111' }} onClick={() => onExport(moments)} disabled={exportState.exporting}>{exportState.exporting ? `Exporting ${exportState.progress}%...` : '⬇ Export Year Video'}</button>
        <button className="pill" style={{ flex: 1, background: '#1A1A1A', color: '#fff' }} onClick={onClose}>Close</button>
      </div>
      {exportState.url && <div style={{ padding: '0 12px 12px', textAlign: 'center', background: '#000' }}><a href={exportState.url} download="rawly-recap.webm" style={{ color: '#fff', fontWeight: 700 }}>⬇ Download Video</a></div>}
    </div>
  );
}
