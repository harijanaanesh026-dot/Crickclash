import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, push, set, update, remove } from 'firebase/database';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut } from 'firebase/auth';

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

// ---------- HELPERS - SAME ----------
const safeUid = (u) => u?.uid || 'anon';
const safeName = (p) => p?.username || p?.name || 'user';
const hue = (h) => `hsl(${h || 20} 55% 35%)`;
const fmtNum = (n) => {
  n = n || 0;
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace('.0','') + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1).replace('.0','') + 'K';
  return String(n);
};
const timeAgo = (t) => {
  if (!t) return 'now';
  const d = new Date(t).getTime();
  const diff = Date.now() - d;
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'now';
  if (m < 60) return m + 'm';
  const h = Math.floor(m / 60);
  if (h < 24) return h + 'h';
  return Math.floor(h / 24) + 'd';
};
const isImgUrl = (s) => typeof s === 'string' && (s.startsWith('data:image') || /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(s));
const isVidUrl = (s) => typeof s === 'string' && (s.startsWith('data:video') || /\.(mp4|webm|mov)(\?|$)/i.test(s) || s.startsWith('data:[STRIPPED]
const isDataUrl = (s) => typeof s === 'string' && s.startsWith('data:[STRIPPED]

const MUSIC_CATEGORIES = ['All','Telugu','Hindi','English','Trending'];
const MUSIC_TRACKS = [
  { id: 'm1', name: 'No Music', artist: '', cat: 'All', url: '' },
  { id: 'm2', name: 'Mass Beat', artist: 'RAWLY', cat: 'Telugu', url: '' },
  { id: 'm3', name: 'Chill Vibes', artist: 'RAWLY', cat: 'English', url: '' },
  { id: 'm4', name: 'Trending Now', artist: 'RAWLY', cat: 'Trending', url: '' },
];

// ---------- APP ----------
export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [tab, setTab] = useState('home');
  const [allUsers, setAllUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [postMenu, setPostMenu] = useState(null);
  const [hiddenPosts, setHiddenPosts] = useState([]);
  const [storyView, setStoryView] = useState(null);
  const [recapView, setRecapView] = useState(null);
  const [chatUser, setChatUser] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [captureMode, setCaptureMode] = useState(null);
  const [exportState, setExportState] = useState({ url: null, progress: 0 });

  const showToast = (title, sub='') => {
    setToast({ title, sub });
    setTimeout(() => setToast(null), 2500);
  };

  useEffect(() => onAuthStateChanged(auth, u => { setUser(u); setLoading(false); }), []);

  useEffect(() => {
    if (!user) return;
    return onValue(ref(db, `users/${user.uid}`), s => setProfile(s.val() || null));
  }, [user]);

  useEffect(() => {
    const off1 = onValue(ref(db, 'users'), s => {
      const v = s.val() || {};
      setAllUsers(Object.entries(v).map(([id, u]) => ({ id, ...u })));
    });
    const off2 = onValue(ref(db, 'posts'), s => {
      const v = s.val() || {};
      const arr = Object.entries(v).map(([id, p]) => ({ id, ...p }));
      arr.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
      setPosts(arr);
    });
    const off3 = onValue(ref(db, 'stories'), s => {
      const v = s.val() || {};
      const arr = Object.entries(v).map(([id, st]) => ({ id, ...st }));
      arr.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
      setStories(arr.filter(st => !st.expiresAt || st.expiresAt > Date.now()));
    });
    return () => { off1(); off2(); off3(); };
  }, []);

  const U = (id) => allUsers.find(u => u.id === id) || { name: 'User', username: 'user', hue: 100, photo: null };

  const getRecapFor = (uid, dateKey) => {
    const moments = [...posts, ...stories].filter(m => {
      if (m.userId !== uid) return false;
      const d = new Date(m.createdAt);
      const k = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      return k === dateKey;
    });
    return { moments };
  };
  const getAllRecapDates = (uid) => {
    const setK = new Set();
    [...posts, ...stories].forEach(m => {
      if (m.userId !== uid) return;
      const d = new Date(m.createdAt);
      setK.add(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`);
    });
    return [...setK].sort().reverse();
  };
  const formatRecapDate = (key) => {
    const [y,m,d] = key.split('-');
    const dt = new Date(y, m-1, d);
    const today = new Date();
    const isToday = dt.toDateString() === today.toDateString();
    const yest = new Date(); yest.setDate(yest.getDate()-1);
    const isYest = dt.toDateString() === yest.toDateString();
    return { label: dt.toLocaleDateString('en-IN',{ weekday:'short', day:'numeric', month:'short' }), tag: isToday ? 'Today' : isYest ? 'Yesterday' : '' };
  };

  const onExport = async (moments, key) => {
    if (!moments.length) { showToast('No moments', 'Post chesi try chey'); return; }
    showToast('Exporting...', 'Video ready avthundi');
    try {
      const blob = await exportRecapVideo(moments, { title: 'My RAWLY Day' }, (pct) => setExportState(s => ({ ...s, progress: pct })));
      const url = URL.createObjectURL(blob);
      setExportState({ url, progress: 100 });
      showToast('Recap Ready!', 'Video kindha vachindi');
    } catch(e) { showToast('Export Fail', e.message); }
  };

  const loginGoogle = async () => {
    try {
      const res = await signInWithPopup(auth, googleProvider);
      const u = res.user;
      await update(ref(db, `users/${u.uid}`), {
        name: u.displayName || 'User',
        username: (u.displayName || 'user').toLowerCase().replace(/[^a-z0-9]/g,'') + Math.floor(Math.random()*100),
        photo: u.photoURL || '',
        email: u.email || '',
        hue: Math.floor(Math.random()*360),
        online: true
      });
    } catch(e) { alert(e.message); }
  };

  if (loading) return <div className="app splash"><h1>RAWLY</h1><p className="small">Loading...</p></div>;

  if (!user) {
    return (
      <div className="app login">
        <div style={{ fontSize: 60 }}>⚡</div>
        <h1 style={{ fontSize: 48, letterSpacing: 2 }}>RAWLY</h1>
        <p className="tagline">Real. Raw. You.</p>
        <p className="small" style={{ marginTop: 10 }}>Moments • Clips • Drops - No Fake</p>
        <button className="pill large" style={{ width: '100%', background: '#fff', color: '#111', marginTop: 28, padding: 15 }} onClick={loginGoogle}>Continue with Google</button>
        <button className="login-outline" onClick={loginGoogle}>Create Account</button>
      </div>
    );
  }

  const visiblePosts = posts.filter(p => !hiddenPosts.includes(p.id));

  return (
    <div className="app">
      {toast && <div className="toast" onClick={() => setToast(null)}><span>⚡</span><div><b>{toast.title}</b><div className="small">{toast.sub}</div></div></div>}

      {tab === 'home' && <HomeTab user={user} profile={profile} posts={visiblePosts} stories={stories} U={U} db={db} showToast={showToast} setTab={setTab} setStoryView={setStoryView} setPostMenu={setPostMenu} setChatUser={setChatUser} setCaptureMode={setCaptureMode} />}
      {tab === 'friends' && <FriendsTab user={user} profile={profile} allUsers={allUsers} showToast={showToast} db={db} setTab={setTab} />}
      {tab === 'capture' && <CaptureTab setTab={setTab} showToast={showToast} db={db} user={user} profile={profile} startMode={captureMode} onModeUsed={() => setCaptureMode(null)} />}
      {tab === 'clips' && <ClipsTab user={user} profile={profile} posts={visiblePosts} U={U} db={db} showToast={showToast} setTab={setTab} />}
      {tab === 'profile' && <ProfileTab user={user} profile={profile} friends={[]} posts={posts} stories={stories} showToast={showToast} db={db} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={onExport} exportState={exportState} onOpenSettings={() => setSettingsOpen(true)} />}

      {storyView && <StoryViewer stories={stories} startId={storyView} onClose={() => setStoryView(null)} U={U} db={db} user={user} showToast={showToast} />}
      {recapView && <RecapViewer recap={getRecapFor(recapView.userId, recapView.dateKey)} label={formatRecapDate(recapView.dateKey).label} onClose={() => setRecapView(null)} onExport={onExport} />}
      {chatUser && <ChatDetail otherUser={chatUser} user={user} profile={profile} db={db} onClose={() => setChatUser(null)} U={U} />}
      {settingsOpen && <SettingsSheet user={user} profile={profile} db={db} onClose={() => setSettingsOpen(false)} showToast={showToast} />}

      {postMenu && (
        <PostMenuSheet post={postMenu} user={user} db={db} onClose={() => setPostMenu(null)} showToast={showToast}
          onHide={(id) => { setHiddenPosts(prev => [...prev, id]); setPostMenu(null); }}
          onDelete={async (id) => { await remove(ref(db, `posts/${id}`)); setPostMenu(null); }}
          onEdit={(post) => { setPostMenu(null); window.dispatchEvent(new CustomEvent('rawly-edit-post', { detail: post.id })); }}
        />
      )}

      <nav className="bnav">
        <button className={tab==='home'?'on':''} onClick={() => setTab('home')}>🏠<span>Home</span></button>
        <button className={tab==='friends'?'on':''} onClick={() => setTab('friends')}>👥<span>Friends</span></button>
        <button onClick={() => { setCaptureMode(null); setTab('capture'); }} style={{ background:'#ffc247', color:'#111', width:52, height:52, borderRadius:'50%', fontSize:26, marginTop:-22, border:'3px solid #000' }}>+</button>
        <button className={tab==='clips'?'on':''} onClick={() => setTab('clips')}>🎬<span>Clips</span></button>
        <button className={tab==='profile'?'on':''} onClick={() => setTab('profile')}>👤<span>Profile</span></button>
      </nav>
    </div>
  );
}


// ---------- HOME ----------
function HomeTab({ user, profile, posts, stories, U, db, showToast, setTab, setStoryView, setPostMenu, setChatUser, setCaptureMode }) {
  const [chip, setChip] = useState('All');
  const filtered = posts.filter(p => {
    if (chip === 'All') return true;
    if (chip === 'Moments') return p.type === 'REAL' || p.type === 'photo';
    if (chip === 'Clips') return p.type === 'REEL' || p.type === 'reel';
    return true;
  });
  const myDrop = stories.find(s => s.userId === user.uid);
  return (
    <>
      <div className="topbar">
        <div className="logo-premium">RAWLY<span>⚡</span></div>
        <div style={{ display:'flex', gap:8 }}>
          <button className="iconbtn" onClick={() => setTab('friends')}>💬</button>
          <button className="iconbtn" onClick={() => setTab('profile')}>👤</button>
        </div>
      </div>

      <div className="stories">
        <div className="story-item" onClick={() => { setCaptureMode('story'); setTab('capture'); }}>
          <div className="ring">
            <div className="av">
              {profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name||'U')[0]}
              <span className="story-plus">+</span>
            </div>
          </div>
          <span>Your Drop</span>
        </div>

        {stories.map(s => {
          const u = U(s.userId);
          return (
            <div key={s.id} className="story-item" onClick={() => setStoryView(s.id)}>
              <div className="ring">
                <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>
                  {u.photo ? <img src={u.photo} alt="" /> : (u.name||'U')[0]}
                </div>
              </div>
              <span>{u.username}</span>
            </div>
          );
        })}
      </div>

      <div className="chiprow">
        {['All','Moments','Clips'].map(c => (
          <button key={c} className={chip===c?'chip on':'chip'} onClick={() => setChip(c)}>{c}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="center">
          <h3>No posts yet</h3>
          <p className="small">First Moment / Clip post chey - Fake posts levu.</p>
          <button className="pill large" style={{ width:'100%', background:'linear-gradient(90deg,#ffc247,#ff5a8a)', color:'#fff', marginTop:14 }} onClick={() => setTab('capture')}>Create Moment</button>
        </div>
      ) : filtered.map(p => (
        <PostCard key={p.id} p={p} user={user} profile={profile} U={U} db={db} showToast={showToast} posts={posts} onOpenMenu={() => setPostMenu(p)} />
      ))}
    </>
  );
}

// ---------- COMMENTS ----------
function NestedComments({ postId, user, profile, db }) {
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);

  useEffect(() => onValue(ref(db, `posts/${postId}/comments`), s => {
    const v = s.val() || {};
    setComments(Object.entries(v).map(([id,c]) => ({ id, ...c })).sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt)));
  }), [postId, db]);

  const send = async () => {
    if(!text.trim()) return;
    await push(ref(db, `posts/${postId}/comments`), {
      userId: safeUid(user),
      username: safeName(profile),
      text: text.trim(),
      createdAt: new Date().toISOString(),
      replyTo: replyTo || null
    });
    setText('');
    setReplyTo(null);
  };

  return (
    <div className="nested-wrap">
      {comments.filter(c=>!c.replyTo).map(c => (
        <div key={c.id} className="nested-item">
          <b>@{c.username}</b> <span>{c.text}</span>
          <div>
            <button className="reply-btn" style={{ marginLeft:0 }} onClick={() => setReplyTo(c.id)}>Reply</button>
          </div>
          {comments.filter(r=>r.replyTo===c.id).map(r => (
            <div key={r.id} className="nested-reply">
              <b>@{r.username}</b> <span>{r.text}</span>
            </div>
          ))}
        </div>
      ))}
      <div style={{ display:'flex', gap:8, marginTop:10 }}>
        <input value={text} onChange={e=>setText(e.target.value)} placeholder={replyTo?'Reply...':'Add a comment...'} style={{ marginTop:0 }} />
        <button className="pill" style={{ background:'#ffc247', color:'#111' }} onClick={send}>Post</button>
      </div>
      {replyTo && <button className="pill" style={{ marginTop:6 }} onClick={() => setReplyTo(null)}>Cancel Reply</button>}
    </div>
  );
}

function UserProfileSheet({ userId, U, posts, onClose, user, profile, showToast }) {
  const u = U(userId);
  const my = posts.filter(p=>p.userId===userId);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e=>e.stopPropagation()}>
        <div className="handle" />
        <div className="center">
          <div className="av lg" style={{ background:`hsl(${u.hue} 55% 42%)`, margin:'0 auto' }}>
            {u.photo ? <img src={u.photo} alt="" /> : (u.name||'U')[0]}
          </div>
          <h2 style={{ marginTop:10 }}>{u.name}</h2>
          <p className="small">@{u.username} • {my.length} posts</p>
          <button className="pill" style={{ marginTop:12, background:'#ffc247', color:'#111' }} onClick={() => showToast('Chat','Friends lo nunchi chat chey')}>Message</button>
        </div>
        <button className="pill" style={{ width:'100%', marginTop:12 }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

// ---------- DROPS VIEWER - MUNDU StoryViewer ----------
function StoryViewer({ stories, startId, onClose, U, db, user, showToast }) {
  const [idx, setIdx] = useState(() => Math.max(0, stories.findIndex(s=>s.id===startId)));
  const cur = stories[idx];
  if(!cur) return null;
  const u = U(cur.userId);
  return (
    <div className="story-viewer">
      <div className="progress">
        {stories.map((s,i) => (
          <i key={s.id}><b style={{ width: i<idx?'100%':i===idx?'50%':'0%' }} /></i>
        ))}
      </div>

      <div style={{ display:'flex', justifyContent:'space-between', padding:'0 12px' }}>
        <div className="row">
          <div className="av sm" style={{ background:`hsl(${u.hue} 55% 42%)` }}>{(u.name||'U')[0]}</div>
          <b>@{u.username}</b>
          <span className="small">{timeAgo(cur.createdAt)} ago</span>
        </div>
        <button className="iconbtn" onClick={onClose}>X</button>
      </div>

      <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', overflow:'hidden', position:'relative' }} onClick={() => { if(idx < stories.length-1) setIdx(idx+1); else onClose(); }}>
        {isVidUrl(cur.media) ? (
          <video src={cur.media} autoPlay controls style={{ width:'100%', maxHeight:'100%', objectFit:'contain' }} />
        ) : (
          <img src={cur.media} alt="" style={{ width:'100%', maxHeight:'100%', objectFit:'contain' }} />
        )}
      </div>

      <div style={{ padding:12 }}>
        <p>{cur.caption}</p>
        <div style={{ display:'flex', gap:8, marginTop:10 }}>
          <button className="pill" style={{ flex:1 }} onClick={() => setIdx(Math.max(0,idx-1))}>Prev</button>
          <button className="pill" style={{ flex:1, background:'#fff', color:'#111' }} onClick={() => { if(idx < stories.length-1) setIdx(idx+1); else onClose(); }}>Next</button>
          {cur.userId===user.uid && (
            <button className="pill" style={{ background:'rgba(255,90,90,0.15)', color:'#ff5a5a' }} onClick={async () => { await remove(ref(db,`stories/${cur.id}`)); showToast('Drop Deleted',''); onClose(); }}>Del</button>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- RECAP VIEWER ----------
function RecapViewer({ recap, label, onClose, onExport }) {
  const [idx, setIdx] = useState(0);
  const cur = recap.moments[idx];
  if(!cur) return null;
  return (
    <div className="story-viewer">
      <div style={{ display:'flex', justifyContent:'space-between', padding:12 }}>
        <b>Recap - {label}</b>
        <button className="iconbtn" onClick={onClose}>X</button>
      </div>
      <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center' }}>
        {isVidUrl(cur.media) ? <video src={cur.media} autoPlay controls style={{ width:'100%' }} /> : <img src={cur.media} alt="" style={{ width:'100%' }} />}
      </div>
      <div style={{ padding:12 }}>
        <p>{cur.caption}</p>
        <div style={{ display:'flex', gap:8, marginTop:10 }}>
          <button className="pill" style={{ flex:1 }} onClick={() => setIdx(Math.max(0,idx-1))}>Prev</button>
          <button className="pill" style={{ flex:1, background:'#fff', color:'#111' }} onClick={() => setIdx(Math.min(recap.moments.length-1,idx+1))}>Next</button>
          <button className="pill" style={{ flex:1, background:'#ff5a8a', color:'#fff' }} onClick={() => onExport(recap.moments, label)}>Export</button>
        </div>
      </div>
    </div>
  );
}

// ---------- CHAT ----------
function ChatDetail({ otherUser, user, db, onClose, U }) {
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const chatId = [user.uid, otherUser.id].sort().join('_');

  useEffect(() => onValue(ref(db, `chats/${chatId}/messages`), s => {
    const v = s.val() || {};
    setMsgs(Object.entries(v).map(([id,m]) => ({ id, ...m })).sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt)));
  }), [chatId, db]);

  const send = async () => {
    if(!text.trim()) return;
    await push(ref(db, `chats/${chatId}/messages`), { fromId: user.uid, text: text.trim(), createdAt: new Date().toISOString() });
    setText('');
  };

  const o = U(otherUser.id);
  return (
    <div className="story-viewer">
      <div className="topbar">
        <button className="iconbtn" onClick={onClose}>‹</button>
        <b>@{o.username}</b>
        <span style={{ width:38 }} />
      </div>
      <div style={{ flex:1, overflowY:'auto', padding:'10px 0' }}>
        {msgs.map(m => <div key={m.id} className={`bubble ${m.fromId===user.uid?'me':'them'}`}>{m.text}</div>)}
      </div>
      <div className="chat-input">
        <input value={text} onChange={e=>setText(e.target.value)} placeholder="Message..." />
        <button className="send" onClick={send}>➤</button>
      </div>
    </div>
  );
}

// ---------- SETTINGS ----------
function SettingsSheet({ user, profile, db, onClose, showToast }) {
  const [isPublic, setIsPublic] = useState(profile?.isPublic !== false);

  useEffect(() => {
    if(typeof profile?.isPublic==='boolean') setIsPublic(profile.isPublic);
  }, [profile]);

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e=>e.stopPropagation()}>
        <div className="handle" />
        <h2>Settings</h2>
        <div className="set-list" style={{ marginTop:12 }}>
          <div className="set-row">
            <span>🔒</span>
            <b style={{ flex:1 }}>Private Account</b>
            <button className={`toggle ${!isPublic?'on':''}`} onClick={async () => { const v=!isPublic; setIsPublic(v); await update(ref(db,`users/${user.uid}`), { isPublic: !v }); }} />
          </div>
          <div className="set-row" onClick={() => showToast('Saved','Saved posts Profile lo chudu')}>
            <span>🔖</span><b style={{ flex:1 }}>Saved</b><span>›</span>
          </div>
          <div className="set-row" onClick={() => { signOut(auth); onClose(); }}>
            <span>🚪</span><b style={{ flex:1, color:'#ff5a5a' }}>Logout</b>
          </div>
        </div>
        <button className="pill" style={{ width:'100%', marginTop:12 }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

// ---------- CAPTURE ----------
function CaptureTab({ setTab, showToast, db, user, profile, startMode, onModeUsed }) {
  const [mode, setMode] = useState(startMode || null);
  const [captured, setCaptured] = useState(null);
  const [capturedType, setCapturedType] = useState('photo');
  const [caption, setCaption] = useState('');
  const [recSec, setRecSec] = useState(0);
  const [isRec, setIsRec] = useState(false);
  const [dual, setDual] = useState(false);
  const [facingMode, setFacingMode] = useState('environment');
  const [selectedMusic, setSelectedMusic] = useState(MUSIC_TRACKS[0]);
  const [musicCat, setMusicCat] = useState('All');

  const backRef = useRef(null);
  const frontRef = useRef(null);
  const canvasRef = useRef(null);
  const backStream = useRef(null);
  const frontStream = useRef(null);
  const timerRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const drawRef = useRef(null);

  const color = mode==='photo' ? '#ffc247' : mode==='reel' ? '#ff5a8a' : '#3ad1ff';

  useEffect(() => {
    if (startMode) { setMode(startMode); setCaptured(null); if (onModeUsed) onModeUsed(); }
  }, [startMode, onModeUsed]);

  useEffect(() => () => {
    stopAll();
    if(timerRef.current) clearInterval(timerRef.current);
    if(drawRef.current) cancelAnimationFrame(drawRef.current);
  }, []);

  const stopAll = () => {
    [backStream, frontStream].forEach(r => {
      if(r.current){ r.current.getTracks().forEach(t=>t.stop()); r.current=null; }
    });
  };

  const drawDual = () => {
    const c = canvasRef.current;
    const bv = backRef.current;
    const fv = frontRef.current;
    if(!c || !bv) return;
    const ctx = c.getContext('2d');
    if(bv.videoWidth) ctx.drawImage(bv, 0, 0, c.width, c.height);
    if(dual && fv && fv.videoWidth>0 && frontStream.current?.getVideoTracks()[0]?.enabled){
      const w = c.width*0.28;
      const h = (w*4)/3;
      ctx.save();
      ctx.beginPath();
      if(ctx.roundRect) ctx.roundRect(14,14,w,h,16);
      ctx.clip();
      ctx.drawImage(fv,14,14,w,h);
      ctx.restore();
    }
    drawRef.current = requestAnimationFrame(drawDual);
  };

  const openCam = async () => {
    try {
      stopAll();
      setCaptured(null);
      const back = await navigator.mediaDevices.getUserMedia({ video:{ facingMode, width:{ ideal:720 }, height:{ ideal:1280 } }, audio: mode==='reel' });
      backStream.current = back;
      if(backRef.current) backRef.current.srcObject = back;
      if(dual){
        try{
          const front = await navigator.mediaDevices.getUserMedia({ video:{ facingMode:'user', width:{ ideal:360 }, height:{ ideal:480 } }, audio:false });
          frontStream.current=front;
          if(frontRef.current) frontRef.current.srcObject=front;
        }catch(e){ setDual(false); }
      }
      setTimeout(()=>drawDual(),300);
    } catch(e){
      showToast('Camera permission ivvu','Allow kotti malli try chey');
    }
  };

  const switchCamera = async () => {
    const next = facingMode==='environment' ? 'user' : 'environment';
    setFacingMode(next);
    stopAll();
    setTimeout(async () => {
      try{
        const s = await navigator.mediaDevices.getUserMedia({ video:{ facingMode: next, width:{ ideal:720 }, height:{ ideal:1280 } }, audio: mode==='reel' });
        backStream.current=s;
        if(backRef.current) backRef.current.srcObject=s;
        setTimeout(()=>drawDual(),300);
      }catch(e){ showToast('Camera permission ivvu',''); }
    },300);
  };

  const capturePhoto = () => {
    if(!backRef.current || !backStream.current){ showToast('Mundhu Open Camera kotti',''); return; }
    const c = canvasRef.current;
    const out = document.createElement('canvas');
    out.width=c.width; out.height=c.height;
    out.getContext('2d').drawImage(c,0,0);
    setCaptured(out.toDataURL('image/jpeg',0.8));
    setCapturedType('photo');
  };

  const toggleReel = () => {
    if(!backStream.current){ showToast('Mundhu Open Camera kotti',''); return; }
    if(!isRec){
      chunksRef.current=[];
      const cs = canvasRef.current.captureStream(30);
      const at = backStream.current.getAudioTracks()[0];
      if(at) cs.addTrack(at);
      const rec = new MediaRecorder(cs, MediaRecorder.isTypeSupported('video/webm') ? { mimeType:'video/webm' } : undefined);
      recorderRef.current=rec;
      rec.ondataavailable=e=>{ if(e.data.size) chunksRef.current.push(e.data); };
      rec.onstop=()=>{
        const blob=new Blob(chunksRef.current,{type:'video/webm'});
        const r=new FileReader();
        r.onload=()=>{ setCaptured(r.result); setCapturedType('video'); };
        r.readAsDataURL(blob);
      };
      rec.start();
      setIsRec(true);
      setRecSec(0);
      timerRef.current=setInterval(()=>{
        setRecSec(s=>{
          if(s+1>=15){ clearInterval(timerRef.current); rec.stop(); setIsRec(false); return 15; }
          return s+1;
        });
      },1000);
    } else {
      clearInterval(timerRef.current);
      recorderRef.current?.stop();
      setIsRec(false);
    }
  };

  const postNow = async () => {
    if(!captured) return;
    showToast('Posting...','Firebase ki velthundi');
    try{
      if(mode==='story'){
        await push(ref(db,'stories'), {
          userId: safeUid(user),
          username: safeName(profile),
          type:'story',
          media: captured,
          caption: caption||'My RAWLY moment',
          hue:20,
          createdAt: new Date().toISOString(),
          expiresAt: Date.now()+24*60*60*1000,
          capturedLive:true,
          music: selectedMusic.id
        });
        showToast('Drop Posted!','Drops lo chudu');
      } else {
        const isVideo = capturedType==='video' || mode==='reel';
        await push(ref(db,'posts'), {
          userId: safeUid(user),
          username: safeName(profile),
          type: isVideo?'REEL':'REAL',
          media: captured,
          caption: caption||'My RAWLY moment',
          createdAt: new Date().toISOString(),
          likes:{},
          hue:20,
          capturedLive:true,
          music: selectedMusic.id
        });
        showToast('Posted!','Moments lo chudu');
      }
    }catch(e){ alert('Post Fail: '+e.message); return; }
    stopAll();
    setCaptured(null);
    setCaption('');
    setTab('home');
  };

  if(!mode) return (
    <>
      <div className="topbar"><button className="iconbtn" onClick={() => setTab('home')}>X</button><span>⚡</span></div>
      <h2 style={{ margin:'10px 0 14px' }}>Choose what to capture</h2>
      <div className="capture-choose" onClick={() => setMode('photo')}>
        <span className="capture-choose-icon">📷</span>
        <div><b>RAWLY Moment</b><div className="small">Share a moment</div></div>
        <span>›</span>
      </div>
      <div className="capture-choose" onClick={() => setMode('reel')}>
        <span className="capture-choose-icon">🎬</span>
        <div><b>RAWLY Clip</b><div className="small">Record a video</div></div>
        <span>›</span>
      </div>
      <div className="capture-choose" onClick={() => setMode('story')}>
        <span className="capture-choose-icon">○</span>
        <div><b>RAWLY Drop</b><div className="small">Share for 24h</div></div>
        <span>›</span>
      </div>
    </>
  );

  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={() => setMode(null)}>X</button>
        {isRec ? <span className="rec-timer">00:{String(recSec).padStart(2,'0')}</span> : <span>⚡</span>}
        <span>🎵</span>
      </div>

      {captured ? (
        <>
          {capturedType==='video' ? (
            <video controls src={captured} style={{ width:'100%', borderRadius:16, background:'#000' }} />
          ) : (
            <img src={captured} alt="rawly" style={{ width:'100%', borderRadius:16 }} />
          )}

          <div className="card" style={{ marginTop:10 }}>
            <div className="row-between"><b>🎵 Music</b><span className="small">{selectedMusic.name}</span></div>
            <div style={{ display:'flex', gap:6, overflowX:'auto', marginTop:10 }}>
              {MUSIC_CATEGORIES.map(cat => (
                <button key={cat} className="pill" style={{ whiteSpace:'nowrap', background: musicCat===cat?'#fff':'#1a1a1a', color: musicCat===cat?'#111':'#fff' }} onClick={() => setMusicCat(cat)}>{cat}</button>
              ))}
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:6, marginTop:10 }}>
              {MUSIC_TRACKS.filter(t=>musicCat==='All'||t.cat===musicCat).map(t => (
                <div key={t.id} className="row-between" style={{ background: selectedMusic.id===t.id?'rgba(255,194,71,0.15)':'#1a1a1a', padding:'10px 12px', borderRadius:12 }} onClick={() => setSelectedMusic(t)}>
                  <div><b style={{ fontSize:14 }}>{t.name}</b><div className="small">{t.artist} • {t.cat}</div></div>
                  <span>{selectedMusic.id===t.id?'✓':'▶'}</span>
                </div>
              ))}
            </div>
          </div>

          <input placeholder="Caption - Ex: My Fan Moment" value={caption} onChange={e=>setCaption(e.target.value)} />
          <div style={{ display:'flex', gap:8 }}>
            <button className="pill" style={{ flex:1 }} onClick={() => setCaptured(null)}>Retake</button>
            <button className="pill" style={{ flex:1, background:color, color:'#111' }} onClick={postNow}>Post {mode==='reel'?'Clip':mode==='story'?'Drop':'Moment'}</button>
          </div>
        </>
      ) : (
        <>
          <div className="viewfinder" style={{ position:'relative' }}>
            <canvas ref={canvasRef} width={720} height={1280} style={{ width:'100%', height:'100%', objectFit:'cover', display: backStream.current?'block':'none' }} />
            <video ref={backRef} autoPlay playsInline muted style={{ display:'none' }} />
            <video ref={frontRef} autoPlay playsInline muted style={{ display:'none' }} />
            {!backStream.current && <div className="sim">Tap Open Camera<br /><span className="viewfinder-caption">Allow kotti chalu</span></div>}
          </div>

          <div style={{ display:'flex', gap:8, marginTop:10 }}>
            <button className="pill" style={{ flex:1, background:'linear-gradient(90deg,#ffc247,#ff5a8a)', color:'#fff' }} onClick={openCam}>Open Camera</button>
            <button className="pill" style={{ flex:1 }} onClick={() => setDual(!dual)}>{dual?'Dual: ON':'Dual: OFF'}</button>
          </div>

          <div className="camera-bottom">
            <div className="camera-thumb" onClick={switchCamera}>↻</div>
            <div className={`shutter ${mode} ${isRec?'stop':''}`} onClick={() => mode==='reel' ? toggleReel() : capturePhoto()}><div /></div>
            <div className="camera-thumb" onClick={switchCamera}>⇄</div>
          </div>

          <div className="seg camera-seg">
            {['photo','reel','story'].map(m => (
              <button key={m} className={mode===m?'on '+m:''} onClick={() => { setMode(m); setCaptured(null); }}>{m==='photo'?'Moment':m==='reel'?'Clip':'Drop'}</button>
            ))}
          </div>

          <div style={{ textAlign:'center', marginTop:6 }}>
            <span className="viewfinder-caption">{isRec ? `Recording ${recSec}s / 15s - Tap to Stop` : mode==='reel' ? 'Tap shutter - 15s Video' : 'Tap shutter - Moment'}</span>
          </div>
        </>
      )}
    </>
  );
}

// ---------- FRIENDS ----------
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

      setReqIn(all.filter(r => r.toId === user.uid && r.status === 'pending'));
      setReqOut(all.filter(r => r.fromId === user.uid && r.status === 'pending'));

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
                Rawly friends ni Find lo Add chey - Fake list chupincham.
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
                Find Rawly Friends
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
            Rawly users - Firebase nunchi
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


// ---------- PROFILE ----------
function ProfileTab({ user, profile, posts, stories, showToast, db, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, exportState, onOpenSettings }) {
  const [seg, setSeg] = useState('Moments');
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState(profile?.name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [isPublic, setIsPublic] = useState(true);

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
  const myMoments = myPosts.filter(p => p.type === 'REAL' || p.type === 'photo');
  const myReels = myPosts.filter(p => p.type === 'REEL' || p.type === 'reel');
  const myDrops = stories.filter(s => s.userId === user.uid);

  const saveProfile = async () => {
    if (!name.trim()) return;
    await update(ref(db, `users/${user.uid}`), {
      name: name.trim(),
      bio: bio.trim()
    });
    setEdit(false);
    showToast('Saved', 'Profile updated');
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
                  {myPosts.length}
                </div>
                <div className="stat-label">
                  Posts
                </div>
              </div>
              <div>
                <div className="stat-num">
                  {myMoments.length}
                </div>
                <div className="stat-label">
                  Moments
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
        {['Moments', 'Clips', 'Drops archive', 'Recaps'].map(s => (
          <button
            key={s}
            className={seg === s ? 'on' : ''}
            onClick={() => setSeg(s)}
          >
            {s}
          </button>
        ))}
      </div>

      {seg === 'Moments' && (
        <>
          {myMoments.length === 0 ? (
            <p className="small center">
              No moments yet. Capture lo Moment theesi Post chey - Rawly moment vasthundi.
            </p>
          ) : (
            <div className="grid3">
              {myMoments.map(p => (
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
                        alt="rawly"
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
                    onClick={async () => {
                      if (window.confirm('Delete this Moment?')) {
                        await remove(ref(db, `posts/${p.id}`));
                      }
                    }}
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
                    onClick={async () => {
                      if (window.confirm('Delete this Clip?')) {
                        await remove(ref(db, `posts/${p.id}`));
                      }
                    }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {seg === 'Drops archive' && (
        <>
          {myDrops.length === 0 ? (
            <p className="small center">
              No drops yet.
            </p>
          ) : (
            myDrops.map(s => (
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
                      Drop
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
                  onClick={async () => {
                    if (window.confirm('Delete this Drop?')) {
                      await remove(ref(db, `stories/${s.id}`));
                    }
                  }}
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
              Recap Video - Rawly Moments Only
            </b>
            <p className="small" style={{ marginTop: 6 }}>
              Nee rawly posts + drops nunchi matrame video vasthundi. Fake moments levu.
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

function ProfileRecapSingle({ user, profile, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, showToast, db }) {
  const [openDate, setOpenDate] = useState(null);
  const [exportingDate, setExportingDate] = useState(null);
  const dates = getAllRecapDates(user.uid);

  return (
    <div style={{ marginTop: 14 }}>
      <b>
        Day-by-day Recap
      </b>
      <p className="small" style={{ marginTop: 4 }}>
        Nee rawly moments - Day wise - Tap to view / Export
      </p>

      {dates.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', marginTop: 12 }}>
          <p>
            No moments yet
          </p>
          <p className="small">
            Moment / Clip / Drop post chesi - Recap vasthundi.
          </p>
        </div>
      ) : (
        dates.map(key => {
          const recap = getRecapFor(user.uid, key);
          const { label, tag } = formatRecapDate(key);
          const isOpen = openDate === key;

          return (
            <div key={key} className="card" style={{ marginTop: 10 }}>
              <div
                className="row-between"
                onClick={() => setOpenDate(isOpen ? null : key)}
                style={{ cursor: 'pointer' }}
              >
                <div>
                  <b>
                    {label}
                  </b>
                  <div className="small">
                    {recap.moments.length} Rawly Moments{' '}
                    {tag ? `• ${tag}` : ''}
                  </div>
                </div>
                <span>
                  {isOpen ? '▲' : '▼'}
                </span>
              </div>

              {isOpen && (
                <div style={{ marginTop: 12 }}>
                  <div
                    style={{
                      display: 'flex',
                      gap: 6,
                      flexWrap: 'wrap'
                    }}
                  >
                    {recap.moments.map(m => (
                      <div
                        key={m.id}
                        style={{
                          width: 64,
                          height: 64,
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

                  <div
                    style={{
                      display: 'flex',
                      gap: 8,
                      marginTop: 12
                    }}
                  >
                    <button
                      className="pill"
                      style={{
                        flex: 1,
                        background: '#fff',
                        color: '#111'
                      }}
                      onClick={() =>
                        setRecapView({ userId: user.uid, dateKey: key })
                      }
                    >
                      View
                    </button>
                    <button
                      className="pill"
                      style={{
                        flex: 1,
                        background: '#ff5a8a',
                        color: '#fff'
                      }}
                      onClick={async () => {
                        setExportingDate(key);
                        try {
                          await onExport(recap.moments, key);
                        } finally {
                          setExportingDate(null);
                        }
                      }}
                    >
                      {exportingDate === key ? 'Exporting...' : 'Export'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}


// ---------- POST CARD - LIKE / COMMENT / SEND / SAVE / REPOST / VIEWS ----------
function PostCard({ p, user, profile, U, db, showToast, posts, onOpenMenu }) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [muted, setMuted] = useState(true);
  const [saved, setSaved] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [commentsCount, setCommentsCount] = useState(0);
  const [editing, setEditing] = useState(false);
  const [editCaption, setEditCaption] = useState(p.caption || '');

  const likes = p.likes || {};
  const likeCount = Object.keys(likes).length;
  const liked = likes[user.uid];
  const views = p.views || 0;
  const sends = p.shares || 0;
  const reposts = p.reposts || 0;

  // Comments count - live
  useEffect(() => {
    return onValue(ref(db, `posts/${p.id}/comments`), s => {
      setCommentsCount(Object.keys(s.val() || {}).length);
    });
  }, [p.id, db]);

  // Saved check + Saved count - live
  useEffect(() => {
    if (!user?.uid) return;
    const off1 = onValue(ref(db, `users/${user.uid}/saved/${p.id}`), s => setSaved(!!s.val()));
    const off2 = onValue(ref(db, `posts/${p.id}/saves`), s => setSavedCount(Object.keys(s.val() || {}).length));
    return () => { off1(); off2(); };
  }, [p.id, user?.uid, db]);

  // Views - post kanipinchagane okasari +1
  useEffect(() => {
    const key = `viewed_${p.id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    update(ref(db, `posts/${p.id}`), { views: (p.views || 0) + 1 }).catch(() => {});
  }, [p.id, db]);

  // Edit from ••• menu
  useEffect(() => {
    const handler = (e) => {
      if (e.detail === p.id) {
        setEditing(true);
        setEditCaption(p.caption || '');
      }
    };
    window.addEventListener('rawly-edit-post', handler);
    return () => window.removeEventListener('rawly-edit-post', handler);
  }, [p.id, p.caption]);

  const toggleLike = async () => {
    await update(ref(db, `posts/${p.id}/likes`), {
      [user.uid]: !liked ? true : null
    });
  };

  const toggleSave = async () => {
    if (saved) {
      await remove(ref(db, `users/${user.uid}/saved/${p.id}`));
      await update(ref(db, `posts/${p.id}/saves`), { [user.uid]: null });
      showToast('Removed from Saved', '');
    } else {
      await set(ref(db, `users/${user.uid}/saved/${p.id}`), {
        postId: p.id,
        savedAt: new Date().toISOString()
      });
      await update(ref(db, `posts/${p.id}/saves`), { [user.uid]: true });
      showToast('Saved!', 'Saved lo chudu');
    }
  };

  const doSend = async () => {
    const link = window.location.origin + '/post/' + p.id;
    await update(ref(db, `posts/${p.id}`), { shares: sends + 1 }).catch(() => {});
    try {
      if (navigator.share) {
        await navigator.share({ title: 'RAWLY', text: p.caption || 'Check this RAWLY post', url: link });
      } else {
        await navigator.clipboard.writeText(link);
        showToast('Link Copied', '');
      }
    } catch (e) {
      try { await navigator.clipboard.writeText(link); showToast('Link Copied', ''); } catch (err) {}
    }
  };

  const doRepost = async () => {
    if (!window.confirm('Ee post ni nee profile lo Repost cheyala?')) return;
    await push(ref(db, 'posts'), {
      userId: safeUid(user),
      username: safeName(profile),
      type: p.type || 'REAL',
      media: p.media,
      caption: p.caption || '',
      createdAt: new Date().toISOString(),
      likes: {},
      hue: p.hue || 20,
      capturedLive: false,
      repostedFrom: p.id,
      repostedBy: safeName(profile),
      originalUser: U(p.userId)?.username || 'user'
    });
    await update(ref(db, `posts/${p.id}`), { reposts: reposts + 1 });
    showToast('Reposted!', 'Nee profile lo vachindi');
  };

  const saveEdit = async () => {
    if (!editCaption.trim()) return;
    await update(ref(db, `posts/${p.id}`), { caption: editCaption.trim() });
    setEditing(false);
    showToast('Post Updated!', '');
  };

  const u = U(p.userId);
  const isVideo = isVidUrl(p.media);

  return (
    <article className="post">
      <div className="post-head">
        <div className="row" style={{ flex: 1, cursor: 'pointer' }} onClick={() => setProfileOpen(true)}>
          <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>
            {u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}
          </div>
          <div>
            <b>{u.username}</b>
            <div className="small">{timeAgo(p.createdAt)} ago {p.repostedFrom ? '• Reposted' : ''}</div>
          </div>
        </div>
        <button className="iconbtn" onClick={onOpenMenu}>...</button>
      </div>

      <div className="media" style={{ background: hue(p.hue || 20) }}>
        {isVideo ? (
          <video src={p.media} controls playsInline muted={muted} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} onClick={() => setMuted(!muted)} />
        ) : isImgUrl(p.media) ? (
          <img src={p.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <div style={{ width: '100%', height: '100%', background: hue(p.hue || 20) }} />
        )}
        <div className="media-cap">{p.caption}</div>
      </div>

      {editing && p.userId === user.uid && (
        <div className="card" style={{ margin: '10px 14px 0' }}>
          <b>Edit Caption</b>
          <input value={editCaption} onChange={e => setEditCaption(e.target.value)} placeholder="Caption..." />
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button className="pill" style={{ flex: 1, background: '#ffc247', color: '#111' }} onClick={saveEdit}>Save</button>
            <button className="pill" style={{ flex: 1 }} onClick={() => { setEditing(false); setEditCaption(p.caption || ''); }}>Cancel</button>
          </div>
        </div>
      )}

      {/* ACTIONS - ANNI COUNTS THO */}
      <div className="post-actions-row">
        <button className="post-act" onClick={toggleLike}>
          <span style={{ fontSize: 26, color: liked ? '#ff3b30' : '#fff', lineHeight: 1 }}>{liked ? '♥' : '♡'}</span>
          <b>{fmtNum(likeCount)}</b>
          <span className="act-label">Like</span>
        </button>
        <button className="post-act" onClick={() => setCommentsOpen(!commentsOpen)}>
          <span style={{ fontSize: 24, lineHeight: 1 }}>💬</span>
          <b>{fmtNum(commentsCount)}</b>
          <span className="act-label">Comment</span>
        </button>
        <button className="post-act" onClick={doSend}>
          <span style={{ fontSize: 24, lineHeight: 1 }}>✈️</span>
          <b>{fmtNum(sends)}</b>
          <span className="act-label">Send</span>
        </button>
        <button className="post-act" onClick={toggleSave}>
          <span style={{ fontSize: 24, lineHeight: 1 }}>{saved ? '🔖' : '📑'}</span>
          <b>{fmtNum(savedCount)}</b>
          <span className="act-label">Save</span>
        </button>
        <button className="post-act" onClick={doRepost}>
          <span style={{ fontSize: 24, lineHeight: 1 }}>🔄</span>
          <b>{fmtNum(reposts)}</b>
          <span className="act-label">Repost</span>
        </button>
        <div className="post-act" style={{ cursor: 'default' }}>
          <span style={{ fontSize: 24, lineHeight: 1 }}>👁️</span>
          <b>{fmtNum(views)}</b>
          <span className="act-label">Views</span>
        </div>
      </div>

      {p.repostedFrom && (
        <div className="small" style={{ padding: '0 14px' }}>Reposted from @{p.originalUser}</div>
      )}

      {commentsOpen && (
        <div style={{ padding: '0 12px 14px' }}>
          <NestedComments postId={p.id} user={user} profile={profile} db={db} />
        </div>
      )}

      {profileOpen && (
        <UserProfileSheet userId={p.userId} U={U} posts={posts} onClose={() => setProfileOpen(false)} user={user} profile={profile} showToast={showToast} />
      )}
    </article>
  );
}

// ---------- POST MENU - OWNER: EDIT/DELETE, OTHERS: ONLY REPORT ----------
function PostMenuSheet({ post, user, db, onClose, showToast, onHide, onDelete, onEdit }) {
  const [saved, setSaved] = useState(false);
  const isOwner = post.userId === user?.uid;

  useEffect(() => {
    if (!user?.uid) return;
    return onValue(ref(db, `users/${user.uid}/saved/${post.id}`), s => setSaved(!!s.val()));
  }, [post.id, user?.uid, db]);

  const toggleSave = async () => {
    if (saved) {
      await remove(ref(db, `users/${user.uid}/saved/${post.id}`));
      showToast('Removed from Saved', '');
    } else {
      await set(ref(db, `users/${user.uid}/saved/${post.id}`), { postId: post.id, savedAt: new Date().toISOString() });
      showToast('Saved!', '');
    }
    onClose();
  };

  // VERE VALLA POST AITHE - ONLY REPORT + SAVE + HIDE
  if (!isOwner) {
    return (
      <div className="backdrop" onClick={onClose}>
        <div className="sheet" onClick={e => e.stopPropagation()}>
          <div className="handle" />
          <div className="set-list">
            <div className="set-row" onClick={() => { showToast('Reported', 'Team review chesthundi'); onClose(); }}>
              <span>🚩</span><b style={{ flex: 1 }}>Report</b>
            </div>
            <div className="set-row" onClick={toggleSave}>
              <span>🔖</span><b style={{ flex: 1 }}>{saved ? 'Unsave' : 'Save'}</b>
            </div>
            <div className="set-row" onClick={() => onHide(post.id)}>
              <span>👁️</span><b style={{ flex: 1 }}>Hide Post</b>
            </div>
          </div>
          <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={onClose}>Cancel</button>
        </div>
      </div>
    );
  }

  // NEE POST AITHE - EDIT + DELETE + ANNI
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="set-list">
          <div className="set-row" onClick={() => onEdit(post)}>
            <span>✏️</span><b style={{ flex: 1 }}>Edit</b>
          </div>
          <div className="set-row" onClick={toggleSave}>
            <span>🔖</span><b style={{ flex: 1 }}>{saved ? 'Unsave' : 'Save'}</b>
          </div>
          <div className="set-row" onClick={async () => { try { await navigator.clipboard.writeText(window.location.origin + '/post/' + post.id); showToast('Link Copied', ''); } catch (e) {} onClose(); }}>
            <span>🔗</span><b style={{ flex: 1 }}>Copy Link</b>
          </div>
          <div className="set-row" onClick={() => onHide(post.id)}>
            <span>👁️</span><b style={{ flex: 1 }}>Hide Post</b>
          </div>
          <div className="set-row" onClick={() => { if (window.confirm('Delete this post?')) onDelete(post.id); }}>
            <span>🗑️</span><b style={{ flex: 1, color: '#ff3b30' }}>Delete</b>
          </div>
        </div>
        <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

// ---------- CLIPS - SCREENSHOT LAGA VERTICAL PILL ----------
function ClipsTab({ user, profile, posts, U, db, showToast, setTab }) {
  const clips = posts.filter(p => p.type === 'REEL' || p.type === 'reel');
  const [i, setI] = useState(0);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [muted, setMuted] = useState(true);
  const [commentsCount, setCommentsCount] = useState(0);
  const [saved, setSaved] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const cur = clips[i];

  useEffect(() => {
    if (!cur) return;
    return onValue(ref(db, `posts/${cur.id}/comments`), s => setCommentsCount(Object.keys(s.val() || {}).length));
  }, [cur?.id, db]);

  useEffect(() => {
    if (!cur || !user?.uid) return;
    const o1 = onValue(ref(db, `users/${user.uid}/saved/${cur.id}`), s => setSaved(!!s.val()));
    const o2 = onValue(ref(db, `posts/${cur.id}/saves`), s => setSavedCount(Object.keys(s.val() || {}).length));
    return () => { o1(); o2(); };
  }, [cur?.id, user?.uid, db]);

  useEffect(() => {
    if (!cur) return;
    const k = `viewed_${cur.id}`;
    if (sessionStorage.getItem(k)) return;
    sessionStorage.setItem(k, '1');
    update(ref(db, `posts/${cur.id}`), { views: (cur.views || 0) + 1 }).catch(() => {});
  }, [cur?.id, db]);

  if (clips.length === 0) {
    return (
      <>
        <div className="topbar"><b className="screen-title">Clips</b></div>
        <div className="center" style={{ paddingTop: 40 }}>
          <div style={{ fontSize: 56 }}>🎬</div>
          <h2 style={{ marginTop: 10 }}>No clips yet</h2>
          <p className="small">Capture lo Clip record chesi Post chey.</p>
          <button className="pill large" style={{ width: '100%', background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff', padding: 14, marginTop: 14 }} onClick={() => setTab('capture')}>Record First Clip</button>
        </div>
      </>
    );
  }

  if (!cur) return <div className="center"><p>No more clips</p></div>;

  const u = U(cur.userId);
  const likes = cur.likes || {};
  const likeCount = Object.keys(likes).length;
  const liked = likes[user.uid];
  const isVid = isVidUrl(cur.media);

  const toggleLike = async () => {
    await update(ref(db, `posts/${cur.id}/likes`), { [user.uid]: !liked ? true : null });
  };

  const toggleSave = async () => {
    if (saved) {
      await remove(ref(db, `users/${user.uid}/saved/${cur.id}`));
      await update(ref(db, `posts/${cur.id}/saves`), { [user.uid]: null });
      showToast('Removed from Saved', '');
    } else {
      await set(ref(db, `users/${user.uid}/saved/${cur.id}`), { postId: cur.id, savedAt: new Date().toISOString() });
      await update(ref(db, `posts/${cur.id}/saves`), { [user.uid]: true });
      showToast('Saved!', '');
    }
  };

  const doRepost = async () => {
    if (!window.confirm('Ee clip ni nee profile lo Repost cheyala?')) return;
    await push(ref(db, 'posts'), {
      userId: safeUid(user),
      username: safeName(profile),
      type: 'REEL',
      media: cur.media,
      caption: cur.caption || '',
      createdAt: new Date().toISOString(),
      likes: {},
      hue: cur.hue || 210,
      capturedLive: false,
      repostedFrom: cur.id,
      repostedBy: safeName(profile),
      originalUser: u.username
    });
    await update(ref(db, `posts/${cur.id}`), { reposts: (cur.reposts || 0) + 1 });
    showToast('Reposted!', 'Nee profile lo vachindi');
  };

  const doSend = async () => {
    const link = window.location.origin + '/post/' + cur.id;
    await update(ref(db, `posts/${cur.id}`), { shares: (cur.shares || 0) + 1 }).catch(() => {});
    try {
      if (navigator.share) await navigator.share({ title: 'RAWLY', text: cur.caption || '', url: link });
      else { await navigator.clipboard.writeText(link); showToast('Link Copied', ''); }
    } catch (e) {}
  };

  return (
    <div className="clips-wrap">
      <div className="clips-top" style={{ display: 'flex', justifyContent: 'space-between', padding: 12 }}>
        <button className="iconbtn">📷</button>
        <b>Clips</b>
        <span style={{ width: 38 }} />
      </div>

      <div className="clip-card" style={{ background: hue(cur.hue || 210) }}>
        {isVid ? (
          <video src={cur.media} controls autoPlay muted={muted} loop playsInline style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} onClick={() => setMuted(!muted)} />
        ) : (
          <div style={{ width: '100%', height: '100%', background: hue(cur.hue || 210) }} />
        )}

        {/* RIGHT SIDE - SCREENSHOT LAGA VERTICAL PILL */}
        <div className="clip-side-pill">
          <button className="side-item" onClick={toggleLike}>
            <span style={{ fontSize: 26, color: liked ? '#ff3b30' : '#fff' }}>{liked ? '♥' : '♡'}</span>
            <b>{fmtNum(likeCount)}</b>
            <span className="side-label">Like</span>
          </button>
          <button className="side-item" onClick={() => setCommentsOpen(!commentsOpen)}>
            <span style={{ fontSize: 24 }}>💬</span>
            <b>{fmtNum(commentsCount)}</b>
            <span className="side-label">Comment</span>
          </button>
          <button className="side-item" onClick={doSend}>
            <span style={{ fontSize: 24 }}>✈️</span>
            <b>{fmtNum(cur.shares || 0)}</b>
            <span className="side-label">Send</span>
          </button>
          <button className="side-item" onClick={toggleSave}>
            <span style={{ fontSize: 24 }}>🔖</span>
            <b>{fmtNum(savedCount)}</b>
            <span className="side-label">Save</span>
          </button>
          <button className="side-item" onClick={doRepost}>
            <span style={{ fontSize: 24 }}>🔄</span>
            <b>{fmtNum(cur.reposts || 0)}</b>
            <span className="side-label">Repost</span>
          </button>
          <div className="side-item" style={{ cursor: 'default' }}>
            <span style={{ fontSize: 24 }}>👁️</span>
            <b>{fmtNum(cur.views || 0)}</b>
            <span className="side-label">Views</span>
          </div>
        </div>

        <div className="clip-meta">
          <div className="row">
            <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}</div>
            <b>@{u.username}</b>
            <span className="small">{timeAgo(cur.createdAt)} ago</span>
          </div>
          <p style={{ marginTop: 8 }}>{cur.caption}</p>
          {cur.repostedFrom && <p className="small">Reposted from @{cur.originalUser}</p>}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <button className="pill" style={{ flex: 1 }} onClick={() => { setI(Math.max(0, i - 1)); setCommentsOpen(false); }} disabled={i === 0}>Prev</button>
        <button className="pill" style={{ flex: 1, background: '#fff', color: '#111' }} onClick={() => { setI(Math.min(clips.length - 1, i + 1)); setCommentsOpen(false); }} disabled={i >= clips.length - 1}>Next Clip</button>
      </div>

      {commentsOpen && (
        <div className="card" style={{ marginTop: 10 }}>
          <NestedComments postId={cur.id} user={user} profile={profile} db={db} />
        </div>
      )}
    </div>
  );
}

async function exportRecapVideo(moments, opts, onProgress) {
  const { durationPer = 3, title = 'My RAWLY Day' } = opts || {};

  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 1280;
  const ctx = c.getContext('2d');

  const stream = c.captureStream(30);
  const rec = new MediaRecorder(stream, {
    mimeType: 'video/webm',
    videoBitsPerSecond: 4000000
  });

  const chunks = [];
  rec.ondataavailable = e => {
    if (e.data.size) chunks.push(e.data);
  };

  const done = new Promise(res => {
    rec.onstop = () => res(new Blob(chunks, { type: 'video/webm' }));
  });

  const loadMedia = (m) => new Promise(res => {
    if (isImgUrl(m.media)) {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = () => res(null);
      img.src = m.media;
    } else if (isVidUrl(m.media)) {
      const v = document.createElement('video');
      v.muted = true;
      v.playsInline = true;
      v.oncanplay = () => res(v);
      v.onerror = () => res(null);
      v.src = m.media;
    } else {
      res(null);
    }
  });

  const drawFrame = async (m, elapsed) => {
    ctx.fillStyle = `hsl(${m.hue || 20} 45% 17%)`;
    ctx.fillRect(0, 0, c.width, c.height);

    const media = await loadMedia(m);

    if (media) {
      if (media.tagName === 'VIDEO') {
        try {
          await media.play();
          media.currentTime = elapsed % (media.duration || 1);
        } catch (e) {}
      }

      const mw = media.videoWidth || media.width || 720;
      const mh = media.videoHeight || media.height || 1280;
      const scale = Math.max(c.width / mw, c.height / mh);
      const w = mw * scale;
      const h = mh * scale;
      const x = (c.width - w) / 2;
      const y = (c.height - h) / 2;

      ctx.drawImage(media, x, y, w, h);
    }

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, c.height - 200, c.width, 200);

    ctx.fillStyle = '#ffc247';
    ctx.font = 'bold 48px system-ui';
    ctx.textAlign = 'left';
    ctx.fillText('RAWLY', 40, c.height - 130);

    ctx.fillStyle = '#fff';
    ctx.font = '28px system-ui';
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


