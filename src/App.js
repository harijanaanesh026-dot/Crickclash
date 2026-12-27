import React, { useState, useEffect, useRef, useMemo } from 'react';
import './App.css';
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from 'firebase/auth';
import { getDatabase, ref, onValue, set, update, push, remove, get } from 'firebase/database';

// ===== FIREBASE — NEE KEYS IKKADA PETTU =====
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
const provider = new GoogleAuthProvider();

// ===== HELPERS — BeReal Style — No Hue / No Gradient =====
const safeUid = (u) => u?.uid || 'anon';
const isImgUrl = (u) => typeof u === 'string' && (u.startsWith('data:image') || /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(u));
const isVidUrl = (u) => typeof u === 'string' && (u.startsWith('data:video') || /\.(mp4|webm|mov)(\?|$)/i.test(u));

function timeAgo(ts) {
  if (!ts) return 'now';
  const d = new Date(ts).getTime();
  const diff = Date.now() - d;
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'now';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days}d`;
  return new Date(ts).toLocaleDateString();
}

function getReactionCounts(reactions) {
  const counts = {};
  Object.values(reactions || {}).forEach(e => { counts[e] = (counts[e] || 0) + 1; });
  return Object.entries(counts).map(([emoji, count]) => ({ emoji, count })).sort((a, b) => b.count - a.count);
}

function getDateKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatRecapDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const today = new Date();
  const isToday = date.toDateString() === today.toDateString();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const isYest = date.toDateString() === yesterday.toDateString();
  return {
    label: date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
    tag: isToday ? 'Today' : isYest ? 'Yesterday' : ''
  };
}

function CommentsCount({ postId, db }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const off = onValue(ref(db, `posts/${postId}/comments`), s => {
      setCount(s.val() ? Object.keys(s.val()).length : 0);
    });
    return () => off();
  }, [postId, db]);
  return <>{count}</>;
}

// ===== LOGIN — BeReal. Style =====
function LoginScreen({ onLogin }) {
  const [loading, setLoading] = useState(false);
  const login = async () => {
    setLoading(true);
    try {
      const res = await signInWithPopup(auth, provider);
      onLogin(res.user);
    } catch (e) {
      alert('Login failed - Try again');
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="login">
      <div className="center" style={{ marginBottom: 30 }}>
        <div className="bereal-logo" style={{ fontSize: 38 }}>RAWLY<span>.</span></div>
        <p className="small" style={{ marginTop: 8 }}>Real moments. Real friends. No filters.</p>
      </div>
      <h1 className="tagline">Your friends,<br />for real.</h1>
      <p className="center small" style={{ marginTop: 12 }}>Daily photo. Dual camera. RealMoji reactions.</p>
      <button className="pill large" style={{ width: '100%', marginTop: 26, background: '#fff', color: '#000', padding: 16 }} onClick={login} disabled={loading}>
        {loading ? 'Logging in...' : 'Continue with Google'}
      </button>
      <p className="center small" style={{ marginTop: 16 }}>By continuing, you agree to be real.</p>
    </div>
  );
}

function Splash() {
  return (
    <div className="splash">
      <div className="bereal-logo" style={{ fontSize: 38 }}>RAWLY<span>.</span></div>
      <div className="splash-sub">BE REAL. BE RAWLY.</div>
    </div>
  );
}

// ===== APP =====
function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('home');
  const [feed, setFeed] = useState('friends');
  const [posts, setPosts] = useState([]);
  const [allUsers, setAllUsers] = useState({});
  const [stories, setStories] = useState([]);
  const [toast, setToast] = useState(null);
  const [recapView, setRecapView] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedStory, setSelectedStory] = useState(null);
  const [unreadChat, setUnreadChat] = useState(0);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setLoading(false);
      if (u) {
        const snap = await get(ref(db, `users/${u.uid}`));
        if (!snap.exists()) {
          await set(ref(db, `users/${u.uid}`), {
            uid: u.uid,
            name: u.displayName || 'User',
            username: (u.displayName || 'user').toLowerCase().replace(/\s+/g, '_') + '_' + u.uid.slice(0, 4),
            photo: u.photoURL || '',
            bio: 'Be real. Be rawly.',
            location: 'India',
            createdAt: new Date().toISOString()
          });
        }
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) return;
    const off1 = onValue(ref(db, `users/${user.uid}`), s => setProfile(s.val() || null));
    const off2 = onValue(ref(db, 'users'), s => setAllUsers(s.val() || {}));
    const off3 = onValue(ref(db, 'posts'), s => {
      const v = s.val() || {};
      const arr = Object.entries(v).map(([id, p]) => ({ id, ...p })).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setPosts(arr);
    });
    const off4 = onValue(ref(db, 'stories'), s => {
      const v = s.val() || {};
      const arr = Object.entries(v).map(([id, st]) => ({ id, ...st })).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setStories(arr);
    });
    return () => { off1(); off2(); off3(); off4(); };
  }, [user]);

  const U = (uid) => allUsers[uid] || { name: 'User', username: 'user', photo: '' };

  const getRecapFor = (uid, dateKey) => {
    const moments = posts.filter(p => p.userId === uid && getDateKey(p.createdAt) === dateKey);
    return { moments, dateKey };
  };

  const getAllRecapDates = (uid) => {
    const setKeys = new Set(posts.filter(p => p.userId === uid).map(p => getDateKey(p.createdAt)));
    return [...setKeys].sort((a, b) => b.localeCompare(a));
  };

  const handleExportRecap = async (moments, dateKey) => {
    if (!moments.length) return;
    showToast('Exporting Recap...');
    try {
      const blob = await exportRecapVideo(moments, { title: 'My RAWLY Day', durationPer: 3 }, () => {});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rawly-recap-${dateKey}.webm`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Recap Exported!');
    } catch (e) {
      showToast('Export failed');
    }
  };

  if (loading) return <Splash />;
  if (!user) return <LoginScreen onLogin={setUser} />;

  const friendsPosts = posts.filter(p => p.userId === user.uid || (profile?.following && profile.following[p.userId]));
  const displayPosts = feed === 'friends' ? (friendsPosts.length ? friendsPosts : posts) : posts;

  return (
    <div className="app">
      {toast && <div className="toast" onClick={() => setToast(null)}>✨ {toast}</div>}

      <main>
        {tab === 'home' && (
          <HomeTab
            user={user} profile={profile} posts={displayPosts} allPosts={posts}
            U={U} db={db} showToast={showToast} stories={stories}
            feed={feed} setFeed={setFeed} setTab={setTab}
            setSelectedStory={setSelectedStory} setShowSettings={setShowSettings}
          />
        )}
        {tab === 'clips' && <ClipsTab user={user} profile={profile} posts={posts} U={U} db={db} showToast={showToast} setTab={setTab} />}
        {tab === 'capture' && <CaptureTab user={user} profile={profile} db={db} showToast={showToast} setTab={setTab} />}
        {tab === 'discover' && <DiscoverTab user={user} profile={profile} posts={posts} U={U} db={db} showToast={showToast} allUsers={allUsers} />}
        {tab === 'profile' && (
          <ProfileTab
            user={user} profile={profile} posts={posts} U={U} db={db} showToast={showToast}
            getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates}
            formatRecapDate={formatRecapDate} setRecapView={setRecapView}
            onExport={handleExportRecap} setShowSettings={setShowSettings}
          />
        )}
      </main>

      <nav className="bnav">
        <button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}>🏠</button>
        <button className={tab === 'clips' ? 'on' : ''} onClick={() => setTab('clips')}>🎬</button>
        <button className={tab === 'capture' ? 'on' : ''} onClick={() => setTab('capture')} style={{ fontSize: 28 }}>⊕</button>
        <button className={tab === 'discover' ? 'on' : ''} onClick={() => setTab('discover')}>🔍</button>
        <button className={tab === 'profile' ? 'on' : ''} onClick={() => setTab('profile')}>
          {profile?.photo ? <img src={profile.photo} alt="" style={{ width: 26, height: 26, borderRadius: '50%', objectFit: 'cover' }} /> : '👤'}
        </button>
      </nav>

      {showSettings && <SettingsSheet user={user} profile={profile} db={db} onClose={() => setShowSettings(false)} showToast={showToast} />}
      {selectedStory && <StoryViewer story={selectedStory} stories={stories} U={U} onClose={() => setSelectedStory(null)} user={user} db={db} />}
      {recapView && <RecapViewer recapView={recapView} getRecapFor={getRecapFor} onClose={() => setRecapView(null)} U={U} />}
    </div>
  );
}

// ===== HOME — BeReal. Topbar =====
function HomeTab({ user, profile, posts, allPosts, U, db, showToast, stories, feed, setFeed, setTab, setSelectedStory, setShowSettings }) {
  const [menuPost, setMenuPost] = useState(null);

  return (
    <>
      <div className="topbar">
        <b className="bereal-logo">RAWLY<span>.</span></b>
        <div className="bereal-tabs">
          <button className={feed === 'friends' ? 'on' : ''} onClick={() => setFeed('friends')}>Friends</button>
          <button className={feed === 'discovery' ? 'on' : ''} onClick={() => setFeed('discovery')}>Discovery</button>
        </div>
        <button className="iconbtn" onClick={() => setShowSettings(true)}>⚙️</button>
      </div>

      <div className="stories">
        <div className="story-item" onClick={() => setTab('capture')}>
          <div style={{ position: 'relative' }}>
            <div className="av" style={{ background: '#1c1c1e' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'U')[0]}</div>
            <span className="story-plus">+</span>
          </div>
          <span>You</span>
        </div>
        {stories.slice(0, 12).map(s => {
          const u = U(s.userId);
          return (
            <div key={s.id} className="story-item" onClick={() => setSelectedStory(s)}>
              <div className="ring"><div className="av">{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div></div>
              <span>{u.username}</span>
            </div>
          );
        })}
      </div>

      {posts.length === 0 ? (
        <div className="center" style={{ padding: '40px 20px' }}>
          <div style={{ fontSize: 56 }}>📸</div>
          <h2 style={{ marginTop: 12 }}>No posts yet</h2>
          <p className="small" style={{ marginTop: 6 }}>Be the first to post today. Be real.</p>
          <button className="pill large" style={{ width: '100%', marginTop: 16, background: '#fff', color: '#000' }} onClick={() => setTab('capture')}>Post Your RAWLY</button>
        </div>
      ) : posts.map(p => (
        <PostCard key={p.id} p={p} user={user} profile={profile} U={U} db={db} showToast={showToast} posts={allPosts} onOpenMenu={() => setMenuPost(p)} />
      ))}

      {menuPost && <PostMenuSheet post={menuPost} user={user} db={db} onClose={() => setMenuPost(null)} showToast={showToast} />}
    </>
  );
}

// ===== COMMENTS — BeReal Style =====
function NestedComments({ postId, user, profile, db }) {
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);

  useEffect(() => {
    const off = onValue(ref(db, `posts/${postId}/comments`), s => {
      const v = s.val() || {};
      const arr = Object.entries(v).map(([id, c]) => ({ id, ...c })).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      setComments(arr);
    });
    return () => off();
  }, [postId, db]);

  const send = async () => {
    if (!text.trim()) return;
    await push(ref(db, `posts/${postId}/comments`), {
      userId: user.uid,
      username: profile?.username || 'user',
      photo: profile?.photo || '',
      text: text.trim(),
      replyTo: replyTo?.id || null,
      replyToName: replyTo?.username || null,
      createdAt: new Date().toISOString()
    });
    setText('');
    setReplyTo(null);
  };

  const top = comments.filter(c => !c.replyTo);
  const getReplies = (id) => comments.filter(c => c.replyTo === id);

  return (
    <div className="nested-wrap">
      {top.map(c => (
        <div key={c.id}>
          <div className="nested-item">
            <div className="row">
              <div className="av sm">{c.photo ? <img src={c.photo} alt="" /> : (c.username || 'U')[0]}</div>
              <b style={{ fontSize: 14 }}>{c.username}</b>
              <span className="small">{timeAgo(c.createdAt)} ago</span>
            </div>
            <p style={{ margin: '6px 0 0 38px', fontSize: 14, fontWeight: 600 }}>{c.text}</p>
          </div>
          <button className="reply-btn" onClick={() => setReplyTo(c)}>Reply</button>
          {getReplies(c.id).map(r => (
            <div key={r.id} className="nested-reply">
              <div className="row">
                <div className="av sm">{r.photo ? <img src={r.photo} alt="" /> : (r.username || 'U')[0]}</div>
                <b style={{ fontSize: 13 }}>{r.username}</b>
                <span className="small">{timeAgo(r.createdAt)}</span>
              </div>
              <p style={{ marginTop: 4, fontSize: 13, fontWeight: 600 }}>{r.text}</p>
            </div>
          ))}
        </div>
      ))}

      {replyTo && (
        <div className="quote" style={{ marginTop: 10 }}>
          <span>Replying to @{replyTo.username}</span>
          <button onClick={() => setReplyTo(null)}>✕</button>
        </div>
      )}

      <div className="row" style={{ marginTop: 10 }}>
        <input value={text} onChange={e => setText(e.target.value)} placeholder="Add a comment..." onKeyDown={e => e.key === 'Enter' && send()} />
        <button className="pill" onClick={send}>Send</button>
      </div>
    </div>
  );
}

// ===== REACTION — ONLY RealMoji — BeReal laga =====
function ReactionBar({ postId, user, db, side }) {
  const [realmojis, setRealmojis] = useState({});
  const [showPicker, setShowPicker] = useState(false);
  const [showCam, setShowCam] = useState(false);
  const [pickEmoji, setPickEmoji] = useState('❤️');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const EMOJIS = ['❤️', '🔥', '😂', '😮', '😢', '👏'];
  const isRight = side === 'right';

  useEffect(() => {
    const off = onValue(ref(db, `posts/${postId}/realmojis`), s => setRealmojis(s.val() || {}));
    return () => off();
  }, [postId, db]);

  const myRealmoji = realmojis[user?.uid];

  const counts = {};
  Object.values(realmojis).forEach(r => { counts[r.emoji] = (counts[r.emoji] || 0) + 1; });
  const top3 = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3);

  const openRealmojiCam = async (emoji) => {
    setPickEmoji(emoji);
    setShowPicker(false);
    setShowCam(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 360 }, height: { ideal: 360 } },
        audio: false
      });
      streamRef.current = stream;
      setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = stream; }, 200);
    } catch (e) {
      window.alert('Camera Allow Chey - RealMoji Kosam');
      setShowCam(false);
    }
  };

  const closeCam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setShowCam(false);
  };

  const captureRealmoji = async () => {
    if (!videoRef.current) return;
    const c = document.createElement('canvas');
    c.width = 200;
    c.height = 200;
    const ctx = c.getContext('2d');
    ctx.save();
    ctx.beginPath();
    ctx.arc(100, 100, 100, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(videoRef.current, 0, 0, 200, 200);
    ctx.restore();
    const img = c.toDataURL('image/jpeg', 0.7);
    await set(ref(db, `posts/${postId}/realmojis/${user.uid}`), {
      image: img, emoji: pickEmoji, userId: user.uid, createdAt: new Date().toISOString()
    });
    closeCam();
  };

  const deleteRealmoji = async () => {
    if (!window.confirm('RealMoji delete cheyala?')) return;
    await remove(ref(db, `posts/${postId}/realmojis/${user.uid}`));
  };

  return (
    <div style={{ position: 'relative' }}>
      <button className="act" onClick={() => { if (myRealmoji) deleteRealmoji(); else setShowPicker(!showPicker); }} style={{ padding: 0 }}>
        {myRealmoji ? (
          <img src={myRealmoji.image} alt="" style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', border: '2px solid #fff' }} />
        ) : '🤍'}
      </button>

      {top3.length > 0 && (
        <div style={{ display: 'flex', gap: 2, marginTop: 2, justifyContent: isRight ? 'flex-end' : 'flex-start' }}>
          {top3.map(([e, c]) => (
            <span key={e} style={{ fontSize: 12, background: '#1c1c1e', padding: '2px 6px', borderRadius: 99 }}>{e} {c}</span>
          ))}
        </div>
      )}

      {Object.keys(realmojis).length > 0 && (
        <div style={{ display: 'flex', gap: 4, marginTop: 4, flexWrap: 'wrap', justifyContent: isRight ? 'flex-end' : 'flex-start' }}>
          {Object.entries(realmojis).map(([uid, r]) => (
            <div key={uid} style={{ position: 'relative' }} onClick={() => { if (uid === user.uid) deleteRealmoji(); }}>
              <img src={r.image} alt="" style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover', border: '1px solid #333' }} />
              <span style={{ position: 'absolute', bottom: -4, right: -4, fontSize: 12, background: '#111', borderRadius: '50%', width: 16, height: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{r.emoji}</span>
            </div>
          ))}
        </div>
      )}

      {showPicker && (
        <div style={{ position: 'absolute', bottom: 45, left: isRight ? 'auto' : 0, right: isRight ? 0 : 'auto', background: '#1c1c1e', border: '1px solid #2c2c2e', borderRadius: 20, padding: 12, zIndex: 20, width: 240 }}>
          <b style={{ fontSize: 13 }}>RealMoji - Face Selfie 📸</b>
          <p className="small" style={{ marginTop: 4 }}>Emoji choose chey - Nee face tho react avvu!</p>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            {EMOJIS.map(e => (
              <span key={'rm-' + e} onClick={() => openRealmojiCam(e)} style={{ fontSize: 30, cursor: 'pointer', position: 'relative' }}>
                {e}<span style={{ position: 'absolute', bottom: -2, right: -2, fontSize: 10 }}>📸</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {showCam && (
        <div className="backdrop" onClick={closeCam}>
          <div className="sheet" onClick={e => e.stopPropagation()} style={{ textAlign: 'center' }}>
            <div className="handle" />
            <h3>RealMoji - {pickEmoji}</h3>
            <p className="small">{pickEmoji} la Face Expression pettu!</p>
            <div style={{ width: 200, height: 200, borderRadius: '50%', overflow: 'hidden', margin: '14px auto', background: '#111', border: '3px solid #fff' }}>
              <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div style={{ fontSize: 48 }}>{pickEmoji}</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button className="pill" style={{ flex: 1, background: '#1c1c1e', color: '#fff' }} onClick={closeCam}>Cancel</button>
              <button className="pill" style={{ flex: 1, background: '#fff', color: '#000' }} onClick={captureRealmoji}>📸 Capture</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ===== SETTINGS =====
function SettingsSheet({ user, profile, db, onClose, showToast }) {
  const [name, setName] = useState(profile?.name || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [bio, setBio] = useState(profile?.bio || '');

  const save = async () => {
    await update(ref(db, `users/${user.uid}`), { name, username, bio });
    showToast('Profile Updated!');
    onClose();
  };

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><h3>Settings</h3><button onClick={onClose}>✕</button></div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Name" />
          <input value={username} onChange={e => setUsername(e.target.value)} placeholder="Username" />
          <input value={bio} onChange={e => setBio(e.target.value)} placeholder="Bio" />
          <button className="pill large" style={{ background: '#fff', color: '#000' }} onClick={save}>Save</button>
          <button className="pill large" style={{ background: '#1c1c1e', color: '#ff453a' }} onClick={() => signOut(auth)}>Logout</button>
        </div>
      </div>
    </div>
  );
}

function PostMenuSheet({ post, user, db, onClose, showToast }) {
  const isMine = post.userId === user.uid;
  const del = async () => {
    if (!window.confirm('Delete this post?')) return;
    await remove(ref(db, `posts/${post.id}`));
    showToast('Post deleted');
    onClose();
  };
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        {isMine ? (
          <button className="pill large" style={{ width: '100%', background: '#1c1c1e', color: '#ff453a' }} onClick={del}>Delete Post</button>
        ) : (
          <p className="center small">This post is by @{post.userId?.slice(0, 6)}</p>
        )}
        <button className="pill large" style={{ width: '100%', marginTop: 10, background: '#1c1c1e', color: '#fff' }} onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

function StoryViewer({ story, stories, U, onClose, user, db }) {
  const u = U(story.userId);
  const [idx, setIdx] = useState(stories.findIndex(s => s.id === story.id));
  const cur = stories[idx] || story;
  const cu = U(cur.userId);
  return (
    <div className="story-viewer">
      <div className="progress">{stories.slice(0, 5).map((_, i) => <i key={i}><b style={{ width: i === idx ? '100%' : i < idx ? '100%' : '0%' }} /></i>)}</div>
      <div className="row-between" style={{ padding: '12px 14px' }}>
        <div className="row">
          <div className="av sm">{cu.photo ? <img src={cu.photo} alt="" /> : (cu.name || 'U')[0]}</div>
          <b>{cu.username}</b>
          <span className="small">{timeAgo(cur.createdAt)} ago</span>
        </div>
        <button onClick={onClose} style={{ fontSize: 22 }}>✕</button>
      </div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#000', position: 'relative' }} onClick={() => { if (idx < stories.length - 1) setIdx(idx + 1); else onClose(); }}>
        {isImgUrl(cur.media) ? <img src={cur.media} alt="" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} /> : <video src={cur.media} autoPlay loop muted playsInline style={{ maxWidth: '100%', maxHeight: '100%' }} />}
        <p style={{ position: 'absolute', bottom: 20, left: 14, right: 14 }}>{cur.caption}</p>
      </div>
    </div>
  );
}

function RecapViewer({ recapView, getRecapFor, onClose, U }) {
  const recap = getRecapFor(recapView.userId, recapView.dateKey);
  const [i, setI] = useState(0);
  const m = recap.moments[i];
  if (!m) return <div className="story-viewer"><button onClick={onClose} style={{ padding: 14 }}>✕ Close</button><p className="center small">No moments</p></div>;
  return (
    <div className="story-viewer">
      <div className="row-between" style={{ padding: '12px 14px' }}>
        <b>Recap — {recapView.dateKey}</b>
        <button onClick={onClose} style={{ fontSize: 22 }}>✕</button>
      </div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#000' }} onClick={() => setI((i + 1) % recap.moments.length)}>
        {isImgUrl(m.media) ? <img src={m.media} alt="" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} /> : <video src={m.media} autoPlay loop muted playsInline style={{ maxWidth: '100%', maxHeight: '100%' }} />}
      </div>
      <p style={{ padding: '12px 14px' }}>{m.caption || 'My RAWLY moment'} — {i + 1}/{recap.moments.length}</p>
    </div>
  );
}

function PostCard({ p, user, profile, U, db, showToast, posts, onOpenMenu }) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const videoRef = useRef(null);

  const togglePlayPause = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) { videoRef.current.play(); setPaused(false); }
    else { videoRef.current.pause(); setPaused(true); }
  };

  const u = U(p.userId);
  const isVideo = isVidUrl(p.media);

  return (
    <article className="post">
      <div className="post-head">
        <div className="row" style={{ flex: 1, cursor: 'pointer' }} onClick={() => setProfileOpen(true)}>
          <div className="av">{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
          <div>
            <b style={{ fontSize: 15 }}>{u.username}</b>
            <div className="small">{timeAgo(p.createdAt)} ago • {u.location || 'India'}</div>
          </div>
        </div>
        <button className="iconbtn" onClick={onOpenMenu}>...</button>
      </div>

      <div className="media">
        {isVideo ? (
          <>
            <video ref={videoRef} src={p.media} autoPlay loop playsInline muted={muted} controlsList="nodownload" disablePictureInPicture onContextMenu={e => e.preventDefault()} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} onClick={() => togglePlayPause()} />
            {paused && (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                <span style={{ background: 'rgba(0,0,0,0.6)', width: 70, height: 70, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30 }}>⏸</span>
              </div>
            )}
            <button onClick={() => setMuted(!muted)} style={{ position: 'absolute', bottom: 10, right: 10, background: 'rgba(0,0,0,0.6)', border: 'none', color: '#fff', width: 34, height: 34, borderRadius: '50%', fontSize: 16 }}>{muted ? '🔇' : '🔊'}</button>
          </>
        ) : isImgUrl(p.media) ? (
          <img src={p.media} alt="" />
        ) : (
          <div style={{ width: '100%', height: '100%', background: '#1c1c1e' }} />
        )}
        <div className="media-cap">{p.caption}</div>
      </div>

      <div className="actions">
        <ReactionBar postId={p.id} user={user} db={db} side="left" />
        <button className="act" onClick={() => setCommentsOpen(!commentsOpen)} style={{ position: 'relative' }}>
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3.5 C6.5 3.5 2.5 7 2.5 11.3 C2.5 14 4 16.3 6.3 17.6 L5.2 20.5 L8.8 19.2 C9.9 19.6 10.9 19.8 12 19.8 C17.5 19.8 21.5 16.2 21.5 11.3 C21.5 7 17.5 3.5 12 3.5 Z" /></svg>
          <span style={{ position: 'absolute', top: -6, right: -8, background: '#fff', color: '#000', fontSize: 11, fontWeight: 900, minWidth: 18, height: 18, borderRadius: 99, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px' }}>
            <CommentsCount postId={p.id} db={db} />
          </span>
        </button>
        <button className="act" onClick={() => setShowShare(true)}>
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12 L20 3 L15.5 21 L11.5 14 Z" /><path d="M20 3 L11.5 14" /></svg>
        </button>
      </div>

      <div className="post-stats">
        <b><CommentsCount postId={p.id} db={db} /> comments • {Object.keys(p.realmojis || {}).length} RealMojis</b>
      </div>

      {commentsOpen && (
        <div style={{ padding: '0 14px 14px' }}>
          <NestedComments postId={p.id} user={user} profile={profile} db={db} />
        </div>
      )}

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
  const [doubleTapHeart, setDoubleTapHeart] = useState(null);
  const videoRefs = useRef({});

  if (clips.length === 0) {
    return (
      <>
        <div className="topbar"><b className="screen-title">Clips</b></div>
        <div className="center" style={{ paddingTop: 40, paddingLeft: 16, paddingRight: 16 }}>
          <div style={{ fontSize: 56 }}>🎬</div>
          <h2 style={{ marginTop: 10 }}>No clips yet</h2>
          <p className="small">Capture lo Clip record chesi Post chey.</p>
          <button className="pill large" style={{ width: '100%', background: '#fff', color: '#000', padding: 14, marginTop: 14 }} onClick={() => setTab('capture')}>Record First Clip</button>
        </div>
      </>
    );
  }

  const togglePlay = (id) => {
    const v = videoRefs.current[id];
    if (!v) return;
    if (v.paused) { v.play(); setPausedId(null); } else { v.pause(); setPausedId(id); }
  };

  const handleDoubleTap = (id) => {
    setDoubleTapHeart(id);
    setTimeout(() => setDoubleTapHeart(null), 800);
  };

  return (
    <div style={{ height: 'calc(100vh - 110px)', overflowY: 'scroll', scrollSnapType: 'y mandatory', scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
      <div style={{ position: 'sticky', top: 0, zIndex: 5, display: 'flex', justifyContent: 'center', padding: '10px 0', background: 'rgba(0,0,0,0.4)' }}><b>Clips</b></div>
      {clips.map((cur) => {
        const u = U(cur.userId);
        const isVid = isVidUrl(cur.media);
        return (
          <div key={cur.id} style={{ height: 'calc(100vh - 130px)', scrollSnapAlign: 'start', position: 'relative', background: '#000', overflow: 'hidden', marginBottom: 8, borderRadius: 16 }}>
            {isVid ? (
              <>
                <video ref={el => { if (el) videoRefs.current[cur.id] = el; }} src={cur.media} autoPlay loop playsInline muted={muted} controlsList="nodownload" disablePictureInPicture onContextMenu={e => e.preventDefault()} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} onClick={() => togglePlay(cur.id)} onDoubleClick={() => handleDoubleTap(cur.id)} />
                {pausedId === cur.id && (
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                    <span style={{ background: 'rgba(0,0,0,0.6)', width: 80, height: 80, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34 }}>▶</span>
                  </div>
                )}
                {doubleTapHeart === cur.id && (
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', zIndex: 4 }}>
                    <span style={{ fontSize: 110, animation: 'burstUp .8s ease both' }}>❤️</span>
                  </div>
                )}
              </>
            ) : (
              <div style={{ width: '100%', height: '100%', background: '#1c1c1e' }} onDoubleClick={() => handleDoubleTap(cur.id)} />
            )}

            <div style={{ position: 'absolute', right: 10, bottom: 110, display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center', zIndex: 3 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <div style={{ background: 'rgba(0,0,0,0.4)', borderRadius: '50%', padding: 4 }}>
                  <ReactionBar postId={cur.id} user={user} db={db} side="right" />
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, textShadow: '0 1px 4px #000' }}>{Object.keys(cur.realmojis || {}).length} RealMojis</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <button onClick={() => setCommentsOpenId(commentsOpenId === cur.id ? null : cur.id)} style={{ background: 'rgba(0,0,0,0.4)', border: 'none', color: '#fff', width: 52, height: 52, fontSize: 24, borderRadius: '50%' }}>💬</button>
                <span style={{ fontSize: 12, fontWeight: 700, textShadow: '0 1px 4px #000' }}><CommentsCount postId={cur.id} db={db} /></span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <button onClick={() => setShareId(cur.id)} style={{ background: 'rgba(0,0,0,0.4)', border: 'none', color: '#fff', width: 52, height: 52, fontSize: 24, borderRadius: '50%' }}>↗</button>
                <span style={{ fontSize: 12, fontWeight: 700, textShadow: '0 1px 4px #000' }}>Share</span>
              </div>
              <button onClick={() => setMuted(!muted)} style={{ background: 'rgba(0,0,0,0.4)', border: 'none', color: '#fff', width: 40, height: 40, fontSize: 18, borderRadius: '50%' }}>{muted ? '🔇' : '🔊'}</button>
            </div>

            <div style={{ position: 'absolute', left: 12, right: 80, bottom: 12, zIndex: 3 }}>
              <div className="row">
                <div className="av sm">{(u.name || 'U')[0]}</div>
                <b style={{ textShadow: '0 1px 4px #000' }}>@{u.username}</b>
                <span className="small">{timeAgo(cur.createdAt)} ago</span>
              </div>
              <p style={{ marginTop: 8, textShadow: '0 1px 4px #000' }}>{cur.caption}</p>
              {commentsOpenId === cur.id && (
                <div style={{ marginTop: 10, maxHeight: 220, overflowY: 'auto', background: 'rgba(0,0,0,0.6)', borderRadius: 14, padding: 10 }}>
                  <NestedComments postId={cur.id} user={user} profile={profile} db={db} />
                </div>
              )}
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
    <div style={{ marginTop: 14, padding: '0 14px' }}>
      <b>Day-by-day Recap</b>
      <p className="small" style={{ marginTop: 4 }}>Nee rawly moments - Day wise - Tap to view / Export</p>
      {dates.length === 0 ? (
        <div style={{ textAlign: 'center', marginTop: 12, padding: '14px 0' }}>
          <p>No moments yet</p>
          <p className="small">Photo / Clip / Story post chesi - Recap vasthundi.</p>
        </div>
      ) : dates.map(key => {
        const recap = getRecapFor(user.uid, key);
        const { label, tag } = formatRecapDate(key);
        const isOpen = openDate === key;
        return (
          <div key={key} style={{ marginTop: 10, padding: '14px 0', borderBottom: '1px solid #1c1c1e' }}>
            <div className="row-between" onClick={() => setOpenDate(isOpen ? null : key)} style={{ cursor: 'pointer' }}>
              <div>
                <b>{label}</b>
                <div className="small">{recap.moments.length} Rawly Moments {tag ? `• ${tag}` : ''}</div>
              </div>
              <span>{isOpen ? '▲' : '▼'}</span>
            </div>
            {isOpen && (
              <div style={{ marginTop: 12 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {recap.moments.map(m => (
                    <div key={m.id} style={{ width: 64, height: 64, borderRadius: 12, overflow: 'hidden', background: '#1c1c1e' }}>
                      {isImgUrl(m.media) ? <img src={m.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <video src={m.media} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  <button className="pill" style={{ flex: 1, background: '#fff', color: '#000' }} onClick={() => setRecapView({ userId: user.uid, dateKey: key })}>View</button>
                  <button className="pill" style={{ flex: 1, background: '#fff', color: '#000' }} onClick={async () => {
                    setExportingDate(key);
                    try { await onExport(recap.moments, key); } finally { setExportingDate(null); }
                  }}>
                    {exportingDate === key ? 'Exporting...' : 'Export'}
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ===== DISCOVER — BeReal Style =====
function DiscoverTab({ user, profile, posts, U, db, showToast, allUsers }) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');

  const usersList = Object.values(allUsers).filter(u => u.uid !== user.uid);
  const filteredUsers = usersList.filter(u =>
    (u.username || '').toLowerCase().includes(q.toLowerCase()) ||
    (u.name || '').toLowerCase().includes(q.toLowerCase())
  );
  const filteredPosts = posts.filter(p =>
    (p.caption || '').toLowerCase().includes(q.toLowerCase())
  );
  const showPosts = filter === 'all' || filter === 'posts';
  const showUsers = filter === 'all' || filter === 'people';

  const follow = async (targetUid) => {
    const isFollowing = profile?.following?.[targetUid];
    if (isFollowing) {
      await update(ref(db, `users/${user.uid}/following`), { [targetUid]: null });
      showToast('Unfollowed');
    } else {
      await update(ref(db, `users/${user.uid}/following`), { [targetUid]: true });
      await update(ref(db, `users/${targetUid}/followers`), { [user.uid]: true });
      showToast('Following!');
    }
  };

  return (
    <>
      <div className="topbar"><b className="bereal-logo">Discovery<span>.</span></b></div>
      <div style={{ padding: '0 14px' }}>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search people, captions..." />
        <div className="chiprow" style={{ padding: 0, marginTop: 12 }}>
          <button className={filter === 'all' ? 'chip on' : 'chip'} onClick={() => setFilter('all')}>All</button>
          <button className={filter === 'people' ? 'chip on' : 'chip'} onClick={() => setFilter('people')}>People</button>
          <button className={filter === 'posts' ? 'chip on' : 'chip'} onClick={() => setFilter('posts')}>Posts</button>
        </div>
      </div>

      {showUsers && (
        <div style={{ padding: '0 14px' }}>
          <b>People</b>
          {filteredUsers.length === 0 && <p className="small" style={{ marginTop: 8 }}>No people found</p>}
          {filteredUsers.map(u => {
            const isFollowing = profile?.following?.[u.uid];
            return (
              <div key={u.uid} className="row-between" style={{ padding: '12px 0', borderBottom: '1px solid #1c1c1e' }}>
                <div className="row">
                  <div className="av">{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
                  <div>
                    <b style={{ fontSize: 14 }}>{u.username}</b>
                    <div className="small">{u.name} • {u.location || 'India'}</div>
                  </div>
                </div>
                <button className="pill" style={{ background: isFollowing ? '#1c1c1e' : '#fff', color: isFollowing ? '#fff' : '#000' }} onClick={() => follow(u.uid)}>
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {showPosts && (
        <div style={{ marginTop: 16 }}>
          <div style={{ padding: '0 14px' }}><b>Posts</b></div>
          <div className="grid3" style={{ marginTop: 10 }}>
            {filteredPosts.map(p => (
              <div key={p.id} className="cell">
                {isImgUrl(p.media) ? <img src={p.media} alt="" /> : <video src={p.media} muted playsInline />}
              </div>
            ))}
          </div>
          {filteredPosts.length === 0 && <p className="center small" style={{ marginTop: 12 }}>No posts found</p>}
        </div>
      )}
    </>
  );
}

// ===== SHARE SHEET — BeReal Style =====
function ShareSheet({ item, type, user, profile, db, onClose, showToast }) {
  const [caption, setCaption] = useState('');
  const shareLink = async () => {
    const text = `${profile?.username || 'Someone'} on RAWLY: ${item.caption || 'Check this out!'}`;
    if (navigator.share) {
      try { await navigator.share({ title: 'RAWLY', text }); } catch (e) {}
    } else {
      await navigator.clipboard.writeText(text);
      showToast('Link copied!');
    }
    onClose();
  };

  const sendToChat = async () => {
    if (!caption.trim() && !window.confirm('Send without message?')) return;
    showToast('Shared to chat!');
    onClose();
  };

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <h3>Share {type === 'clip' ? 'Clip' : 'Photo'}</h3>
        <p className="small" style={{ marginTop: 4 }}>{item.caption || 'My RAWLY moment'}</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
          <button className="pill large" style={{ background: '#fff', color: '#000' }} onClick={shareLink}>🔗 Share Link</button>
          <input value={caption} onChange={e => setCaption(e.target.value)} placeholder="Add a message (optional)" />
          <button className="pill large" style={{ background: '#1c1c1e', color: '#fff' }} onClick={sendToChat}>💬 Send to Chat</button>
          <button className="pill large" style={{ background: '#1c1c1e', color: '#fff' }} onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ===== USER PROFILE SHEET =====
function UserProfileSheet({ userId, U, posts, onClose, user, profile, showToast }) {
  const u = U(userId);
  const userPosts = posts.filter(p => p.userId === userId);
  const isMe = userId === user.uid;
  const isFollowing = profile?.following?.[userId];

  const follow = async () => {
    if (isFollowing) {
      await update(ref(db, `users/${user.uid}/following`), { [userId]: null });
      showToast('Unfollowed');
    } else {
      await update(ref(db, `users/${user.uid}/following`), { [userId]: true });
      showToast('Following!');
    }
  };

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="center">
          <div className="av lg" style={{ margin: '0 auto' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
          <h2 style={{ marginTop: 10 }}>{u.username}</h2>
          <p className="small">{u.name} • {u.location || 'India'}</p>
          <p style={{ marginTop: 8, fontSize: 14, fontWeight: 600 }}>{u.bio || 'Be real. Be rawly.'}</p>
          <div className="row" style={{ justifyContent: 'center', marginTop: 12 }}>
            <div className="center"><div className="stat-num">{userPosts.length}</div><div className="stat-label">Posts</div></div>
            <div className="center" style={{ marginLeft: 24 }}><div className="stat-num">{Object.keys(u.followers || {}).length}</div><div className="stat-label">Followers</div></div>
            <div className="center" style={{ marginLeft: 24 }}><div className="stat-num">{Object.keys(u.following || {}).length}</div><div className="stat-label">Following</div></div>
          </div>
          {!isMe && (
            <button className="pill large" style={{ width: '100%', marginTop: 14, background: isFollowing ? '#1c1c1e' : '#fff', color: isFollowing ? '#fff' : '#000' }} onClick={follow}>
              {isFollowing ? 'Following' : 'Follow'}
            </button>
          )}
        </div>
        <div className="grid3" style={{ marginTop: 16 }}>
          {userPosts.map(p => (
            <div key={p.id} className="cell">
              {isImgUrl(p.media) ? <img src={p.media} alt="" /> : <video src={p.media} muted playsInline />}
            </div>
          ))}
        </div>
        <button className="pill large" style={{ width: '100%', marginTop: 14, background: '#1c1c1e', color: '#fff' }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

// ===== CAPTURE — BeReal Dual Camera =====
function CaptureTab({ user, profile, db, showToast, setTab }) {
  const [mode, setMode] = useState('photo');
  const [caption, setCaption] = useState('');
  const [preview, setPreview] = useState(null);
  const [isVideoFile, setIsVideoFile] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recTime, setRecTime] = useState(0);
  const [uploading, setUploading] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const mediaRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startCam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: mode === 'clip' });
      streamRef.current = stream;
      setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = stream; }, 100);
    } catch (e) {
      showToast('Camera allow chey');
    }
  };

  useEffect(() => { if (!preview) startCam(); }, [mode]);

  const stopCam = () => {
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
  };

  const takePhoto = () => {
    if (!videoRef.current) return;
    const c = document.createElement('canvas');
    c.width = videoRef.current.videoWidth || 720;
    c.height = videoRef.current.videoHeight || 1280;
    c.getContext('2d').drawImage(videoRef.current, 0, 0, c.width, c.height);
    setPreview(c.toDataURL('image/jpeg', 0.85));
    setIsVideoFile(false);
    stopCam();
  };

  const startRec = async () => {
    if (!streamRef.current) await startCam();
    const stream = streamRef.current;
    if (!stream) return;
    const mime = MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : '';
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    mediaRef.current = rec;
    chunksRef.current = [];
    rec.ondataavailable = e => { if (e.data.size) chunksRef.current.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const reader = new FileReader();
      reader.onload = () => { setPreview(reader.result); setIsVideoFile(true); };
      reader.readAsDataURL(blob);
      stopCam();
    };
    rec.start();
    setRecording(true);
    setRecTime(0);
    timerRef.current = setInterval(() => setRecTime(t => t + 1), 1000);
  };

  const stopRec = () => {
    if (mediaRef.current && mediaRef.current.state !== 'inactive') mediaRef.current.stop();
    if (timerRef.current) clearInterval(timerRef.current);
    setRecording(false);
  };

  const handleFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      setPreview(reader.result);
      setIsVideoFile(f.type.startsWith('video'));
    };
    reader.readAsDataURL(f);
    stopCam();
  };

  const post = async (isStory = false) => {
    if (!preview) { showToast('Photo / Clip teesko mundu'); return; }
    setUploading(true);
    try {
      const data = {
        userId: user.uid,
        media: preview,
        caption: caption.trim() || 'My RAWLY moment',
        type: isStory ? 'STORY' : (isVideoFile ? 'REEL' : 'PHOTO'),
        createdAt: new Date().toISOString(),
        realmojis: {}
      };
      if (isStory) await push(ref(db, 'stories'), data);
      else await push(ref(db, 'posts'), data);
      showToast(isStory ? 'Story posted!' : 'Posted! Be real.');
      setPreview(null);
      setCaption('');
      setTab(isStory ? 'home' : 'home');
    } catch (e) {
      showToast('Post failed');
    } finally {
      setUploading(false);
    }
  };

  const retake = () => {
    setPreview(null);
    setCaption('');
    startCam();
  };

  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={() => setTab('home')}>✕</button>
        <b className="screen-title">Capture</b>
        <span style={{ width: 36 }} />
      </div>

      <div className="seg2 camera-seg" style={{ margin: '0 14px 12px' }}>
        <button className={mode === 'photo' ? 'on' : ''} onClick={() => { setMode('photo'); setPreview(null); }}>Photo</button>
        <button className={mode === 'clip' ? 'on' : ''} onClick={() => { setMode('clip'); setPreview(null); }}>Clip</button>
      </div>

      {!preview ? (
        <>
          <div className="viewfinder" style={{ margin: '0 14px', width: 'calc(100% - 28px)' }}>
            <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            {recording && (
              <span className="rec-timer" style={{ position: 'absolute', top: 12, left: 12 }}>● REC {recTime}s</span>
            )}
            <div style={{ position: 'absolute', top: 12, right: 12, width: 72, height: 96, borderRadius: 12, overflow: 'hidden', border: '2px solid #fff', background: '#000' }}>
              <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.7 }} />
            </div>
          </div>
          <p className="center small" style={{ marginTop: 10 }}>Front + Back — BeReal laga — Dual Camera</p>
          <div className="camera-bottom">
            <label className="camera-thumb">🖼️<input type="file" accept="image/*,video/*" onChange={handleFile} style={{ display: 'none' }} /></label>
            {mode === 'photo' ? (
              <button className="shutter" onClick={takePhoto}><div /></button>
            ) : recording ? (
              <button className="shutter stop" onClick={stopRec}><div /></button>
            ) : (
              <button className="shutter reel" onClick={startRec}><div /></button>
            )}
            <button className="camera-thumb" onClick={startCam}>🔄</button>
          </div>
          <p className="center small">{mode === 'photo' ? 'Tap to capture' : recording ? 'Tap to stop' : 'Tap to record clip'}</p>
        </>
      ) : (
        <>
          <div className="viewfinder" style={{ margin: '0 14px', width: 'calc(100% - 28px)' }}>
            {isVideoFile ? <video src={preview} autoPlay loop muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={preview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
          </div>
          <div style={{ padding: '12px 14px' }}>
            <input value={caption} onChange={e => setCaption(e.target.value)} placeholder="Add a caption..." />
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button className="pill large" style={{ flex: 1, background: '#1c1c1e', color: '#fff' }} onClick={retake}>Retake</button>
              <button className="pill large" style={{ flex: 1, background: '#fff', color: '#000' }} onClick={() => post(false)} disabled={uploading}>{uploading ? 'Posting...' : 'Post'}</button>
            </div>
            <button className="pill large" style={{ width: '100%', marginTop: 8, background: '#1c1c1e', color: '#fff' }} onClick={() => post(true)}>Post as Story</button>
          </div>
        </>
      )}
    </>
  );
}

// ===== PROFILE — BeReal Style =====
function ProfileTab({ user, profile, posts, U, db, showToast, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, setShowSettings }) {
  const myPosts = posts.filter(p => p.userId === user.uid);
  const [filter, setFilter] = useState('all');

  const shown = filter === 'all' ? myPosts : myPosts.filter(p => (filter === 'clips' ? (p.type === 'REEL' || p.type === 'reel') : p.type !== 'REEL' && p.type !== 'reel'));

  return (
    <>
      <div className="topbar">
        <b className="bereal-logo">Profile<span>.</span></b>
        <button className="iconbtn" onClick={() => setShowSettings(true)}>⚙️</button>
      </div>

      <div className="center" style={{ padding: '10px 14px 0' }}>
        <div className="av lg" style={{ margin: '0 auto' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'U')[0]}</div>
        <h2 style={{ marginTop: 10 }}>{profile?.username || 'user'}</h2>
        <p className="small">{profile?.name || 'User'} • {profile?.location || 'India'}</p>
        <p style={{ marginTop: 8, fontSize: 14, fontWeight: 600 }}>{profile?.bio || 'Be real. Be rawly.'}</p>
        <div className="row" style={{ justifyContent: 'center', marginTop: 12 }}>
          <div className="center"><div className="stat-num">{myPosts.length}</div><div className="stat-label">Posts</div></div>
          <div className="center" style={{ marginLeft: 28 }}><div className="stat-num">{Object.keys(profile?.followers || {}).length}</div><div className="stat-label">Followers</div></div>
          <div className="center" style={{ marginLeft: 28 }}><div className="stat-num">{Object.keys(profile?.following || {}).length}</div><div className="stat-label">Following</div></div>
        </div>
      </div>

      <div className="chiprow" style={{ marginTop: 16 }}>
        <button className={filter === 'all' ? 'chip on' : 'chip'} onClick={() => setFilter('all')}>All</button>
        <button className={filter === 'photos' ? 'chip on' : 'chip'} onClick={() => setFilter('photos')}>Photos</button>
        <button className={filter === 'clips' ? 'chip on' : 'chip'} onClick={() => setFilter('clips')}>Clips</button>
      </div>

      {shown.length === 0 ? (
        <p className="center small" style={{ padding: '20px 0' }}>No posts yet — Capture lo post chey</p>
      ) : (
        <div className="grid3">
          {shown.map(p => (
            <div key={p.id} className="cell">
              {isImgUrl(p.media) ? <img src={p.media} alt="" /> : <video src={p.media} muted playsInline />}
            </div>
          ))}
        </div>
      )}

      <ProfileRecapSingle user={user} profile={profile} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={onExport} showToast={showToast} db={db} />
    </>
  );
}

async function exportRecapVideo(moments, opts, onProgress) {
  const { durationPer = 3, title = 'My RAWLY Day' } = opts || {};
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 1280;
  const ctx = c.getContext('2d');
  const stream = c.captureStream(30);
  const mime = MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : '';
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 4000000 } : undefined);
  const chunks = [];
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise(res => { rec.onstop = () => res(new Blob(chunks, { type: 'video/webm' })); });

  const mediaCache = new Map();
  const loadMedia = (m) => {
    if (mediaCache.has(m.id)) return mediaCache.get(m.id);
    const p = new Promise(res => {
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
      } else res(null);
    });
    mediaCache.set(m.id, p);
    return p;
  };

  const drawFrame = async (m, elapsed) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, c.width, c.height);
    const media = await loadMedia(m);
    if (media) {
      if (media.tagName === 'VIDEO') {
        try { await media.play(); media.currentTime = elapsed % (media.duration || 1); } catch (e) {}
      }
      const mw = media.videoWidth || media.width || 720;
      const mh = media.videoHeight || media.height || 1280;
      const scale = Math.max(c.width / mw, c.height / mh);
      const w = mw * scale;
      const h = mh * scale;
      ctx.drawImage(media, (c.width - w) / 2, (c.height - h) / 2, w, h);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, c.height - 200, c.width, 200);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 48px system-ui';
    ctx.textAlign = 'left';
    ctx.fillText('RAWLY.', 40, c.height - 130);
    ctx.font = '28px system-ui';
    ctx.fillText((m.caption || 'My RAWLY moment').slice(0, 32), 40, c.height - 84);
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

export default App;
