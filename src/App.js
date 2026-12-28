// ============ PART 1 / 8 — App.js — BeReal Style — Imports + Helpers + App Shell ============

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { getDatabase, ref, onValue, push, set, get, update, remove } from 'firebase/database';
import './App.css';

const firebaseConfig = {
  apiKey: "AIzaSyDY1eR1d1M2cD3fWJkX5sG2X6X6X6X6X6X6X",
  authDomain: "cricklash-8ee13.firebaseapp.com",
  databaseURL: "https://cricklash-8ee13-default-rtdb.firebaseio.com",
  projectId: "cricklash-8ee13",
  storageBucket: "cricklash-8ee13.firebasestorage.app",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef1234567890"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
const googleProvider = new GoogleAuthProvider();

// ---------- Helpers ----------
const safeUid = (u) => u?.uid || u?.id || '';
const safeName = (p) => p?.name || p?.username || 'User';
const isImgUrl = (u) => typeof u === 'string' && (u.startsWith('data:image') || /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(u) || u.includes('images'));
const isVidUrl = (u) => typeof u === 'string' && (u.startsWith('data:video') || /\.(mp4|webm|mov)(\?|$)/i.test(u));
function timeAgo(ts) {
  if (!ts) return 'now';
  const d = new Date(ts); const diff = Date.now() - d.getTime();
  if (diff < 60000) return 'now';
  if (diff < 3600000) return Math.floor(diff / 60000) + 'm';
  if (diff < 86400000) return Math.floor(diff / 3600000) + 'h';
  return Math.floor(diff / 86400000) + 'd';
}
const dateKeyOf = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const formatRecapDate = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const today = new Date(); const isToday = dt.toDateString() === today.toDateString();
  const yest = new Date(today); yest.setDate(today.getDate() - 1);
  const isYest = dt.toDateString() === yest.toDateString();
  return { label: isToday ? 'Today' : isYest ? 'Yesterday' : dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), tag: isToday ? 'Today' : isYest ? 'Yesterday' : '' };
};

const MUSIC_CATEGORIES = ['All', 'Telugu', 'Hindi', 'English', 'Trending', 'Chill'];
const MUSIC_TRACKS = [
  { id: 'none', name: 'No Music', artist: '', cat: 'All', url: '' },
  { id: 't1', name: 'Telugu Beat', artist: 'Rawly', cat: 'Telugu', url: '' },
  { id: 'h1', name: 'Hindi Vibe', artist: 'Rawly', cat: 'Hindi', url: '' },
  { id: 'e1', name: 'Chill Vibes', artist: 'Rawly', cat: 'English', url: '' },
  { id: 'tr1', name: 'Trending Now', artist: 'Rawly', cat: 'Trending', url: '' },
  { id: 'c1', name: 'LoFi Chill', artist: 'Rawly', cat: 'Chill', url: '' },
];

// ---------- Shared Small Components — okkokati 1 sari matrame ----------
function DualMedia({ item, style }) {
  const front = item.frontMedia || item.frontPhoto || '';
  const main = item.media || item.photo || '';
  const isVid = isVidUrl(main);
  return (
    <div style={{ position: 'relative', width: '100%', overflow: 'hidden', background: '#000', ...style }}>
      {isVid ? <video src={main} muted loop playsInline autoPlay style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      : main ? <img src={main} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>📷</div>}
      {front && <div className="dual-front"><img src={front} alt="" /></div>}
    </div>
  );
}

function CommentsCount({ postId, db, collection = 'posts' }) {
  const [n, setN] = useState(0);
  useEffect(() => { if (!postId) return; return onValue(ref(db, `${collection}/${postId}/comments`), s => { const v = s.val() || {}; setN(Object.keys(v).length); }); }, [postId, db, collection]);
  return <span>{n}</span>;
}

// ============ APP ============
function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('home');
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [friends, setFriends] = useState([]);
  const [toast, setToast] = useState(null);
  const [captureMode, setCaptureMode] = useState(null);
  const [recapView, setRecapView] = useState(null);
  const [exportState, setExportState] = useState({ url: '', busy: false });
  const [showSettings, setShowSettings] = useState(false);
  const [menuPost, setMenuPost] = useState(null);
  const [pinnedIds, setPinnedIds] = useState([]);
  const [storyViewer, setStoryViewer] = useState(null);
  const [loginName, setLoginName] = useState('');
  const [loginUsername, setLoginUsername] = useState('');

  const showToast = useCallback((t, s) => { setToast({ t, s }); setTimeout(() => setToast(null), 2800); }, []);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u); setLoading(false);
      if (u) {
        const snap = await get(ref(db, `users/${u.uid}`));
        if (!snap.exists()) {
          await set(ref(db, `users/${u.uid}`), { name: u.displayName || loginName || 'Rawly User', username: (loginUsername || (u.email || 'user').split('@')[0]).toLowerCase().replace(/[^a-z0-9]/g, '') || 'user' + u.uid.slice(0, 4), photo: u.photoURL || '', bio: 'Catching the unfiltered bits.', createdAt: new Date().toISOString(), online: true });
        }
      }
    });
  }, [loginName, loginUsername]);

  useEffect(() => {
    if (!user) return;
    const off1 = onValue(ref(db, 'users'), s => { const v = s.val() || {}; setAllUsers(Object.entries(v).map(([id, u]) => ({ id, ...u }))); });
    const off2 = onValue(ref(db, 'posts'), s => { const v = s.val() || {}; const arr = Object.entries(v).map(([id, p]) => ({ id, ...p })); arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); setPosts(arr); });
    const off3 = onValue(ref(db, 'stories'), s => { const v = s.val() || {}; const arr = Object.entries(v).map(([id, st]) => ({ id, ...st })).filter(st => !st.expiresAt || st.expiresAt > Date.now()); arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); setStories(arr); });
    const off4 = onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {}; const all = Object.entries(v).map(([id, r]) => ({ id, ...r }));
      setFriends(all.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid)).map(r => r.fromId === user.uid ? r.toId : r.fromId));
    });
    const off5 = onValue(ref(db, `users/${user.uid}/profile/pinned`), s => setPinnedIds(Object.keys(s.val() || {})));
    const off6 = onValue(ref(db, `users/${user.uid}`), s => setProfile(s.val() || null));
    return () => { off1(); off2(); off3(); off4(); off5(); off6(); };
  }, [user]);

  const U = useCallback((id) => allUsers.find(u => u.id === id || u.uid === id) || { name: 'User', username: 'user', photo: '' }, [allUsers]);

  const getRecapFor = useCallback((uid, dateKey) => {
    const moments = posts.filter(p => p.userId === uid && dateKeyOf(p.createdAt) === dateKey);
    return { dateKey, moments };
  }, [posts]);
  const getAllRecapDates = useCallback((uid) => {
    const keys = [...new Set(posts.filter(p => p.userId === uid).map(p => dateKeyOf(p.createdAt)))];
    return keys.sort((a, b) => b.localeCompare(a));
  }, [posts]);

  const handleExportRecap = async (moments, dateKey) => {
    if (!moments?.length) { showToast('No moments', 'Ee roju post ledu'); return; }
    setExportState({ url: '', busy: true });
    try {
      const blob = await exportRecapVideo(moments, { title: 'My RAWLY Day — ' + formatRecapDate(dateKey).label });
      setExportState({ url: URL.createObjectURL(blob), busy: false });
      showToast('Recap Exported!', 'Video ready — download chesko');
    } catch (e) { setExportState({ url: '', busy: false }); showToast('Export failed', e.message); }
  };

  const handleGoogle = async () => { try { await signInWithPopup(auth, googleProvider); } catch (e) { showToast('Login failed', e.message); } };
  const handleGuest = async () => { try { await signInAnonymously(auth); } catch (e) { showToast('Guest login failed', e.message); } };

  if (loading) return <div className="app splash"><div className="splash-logo">RAWLY<span>.</span></div><div className="splash-sub">Be Real. Be Raw.</div></div>;
  if (!user) {
    return (
      <div className="app login">
        <div className="splash-logo big">RAWLY<span>.</span></div>
        <p className="tagline">Be Real.<br />Be Raw.<br />Be You.</p>
        <p className="small" style={{ marginTop: 12 }}>No filters. No followers count.<br />Just real moments, with real friends.</p>
        <input placeholder="Your Name (optional)" value={loginName} onChange={e => setLoginName(e.target.value)} style={{ marginTop: 24 }} />
        <input placeholder="Username (optional)" value={loginUsername} onChange={e => setLoginUsername(e.target.value)} />
        <button className="pill large" style={{ width: '100%', background: '#fff', color: '#111', padding: 15, marginTop: 14 }} onClick={handleGoogle}>Continue with Google</button>
        <button className="login-outline" onClick={handleGuest}>Continue as Guest</button>
        <p className="small" style={{ marginTop: 18 }}>By continuing, you agree to be real.</p>
        {toast && <div className="toast" onClick={() => setToast(null)}><b>{toast.t}</b><span className="small">{toast.s}</span></div>}
      </div>
    );
  }

  return (
    <div className="app fade-in">
      {toast && <div className="toast slide-down" onClick={() => setToast(null)}><span style={{ fontSize: 20 }}>⚡</span><div><b>{toast.t}</b><div className="small">{toast.s}</div></div></div>}

      {tab === 'home' && <HomeTab user={user} profile={profile} posts={posts} stories={stories} U={U} db={db} showToast={showToast} setTab={setTab} onOpenMenu={setMenuPost} pinnedIds={pinnedIds} onOpenStory={(st) => setStoryViewer(st)} onCapture={(m) => { setCaptureMode(m); setTab('capture'); }} />}
      {tab === 'clips' && <ClipsTab user={user} profile={profile} posts={posts} U={U} db={db} showToast={showToast} setTab={setTab} />}
      {tab === 'capture' && <CaptureTab setTab={setTab} showToast={showToast} db={db} user={user} profile={profile} startMode={captureMode} onModeUsed={() => setCaptureMode(null)} />}
      {tab === 'chat' && <ChatTab user={user} profile={profile} allUsers={allUsers} friends={friends} db={db} />}
      {tab === 'profile' && <ProfileTab user={user} profile={profile} friends={friends} posts={posts} stories={stories} showToast={showToast} db={db} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={handleExportRecap} exportState={exportState} onOpenSettings={() => setShowSettings(true)} allUsers={allUsers} pinnedIds={pinnedIds} />}
      {tab === 'friends' && <FriendsTab user={user} profile={profile} allUsers={allUsers} showToast={showToast} db={db} setTab={setTab} />}

      {menuPost && <PostMenuSheet post={menuPost} user={user} db={db} onClose={() => setMenuPost(null)} showToast={showToast} pinnedIds={pinnedIds} />}
      {storyViewer && <StoryViewer story={storyViewer} stories={stories} user={user} profile={profile} db={db} U={U} onClose={() => setStoryViewer(null)} showToast={showToast} />}
      {recapView && <RecapView recap={getRecapFor(recapView.userId, recapView.dateKey)} formatRecapDate={formatRecapDate} onClose={() => setRecapView(null)} onExport={handleExportRecap} />}
      {showSettings && <SettingsSheet user={user} profile={profile} db={db} onClose={() => setShowSettings(false)} showToast={showToast} />}

      <nav className="bnav-new">
        <button className={`bnav-item ${tab === 'home' ? 'on' : ''}`} onClick={() => setTab('home')}><span className="bnav-icon">🏠</span><span className="bnav-label">Home</span></button>
        <button className={`bnav-item ${tab === 'clips' ? 'on' : ''}`} onClick={() => setTab('clips')}><span className="bnav-icon">🎬</span><span className="bnav-label">Clips</span></button>
        <button className={`bnav-item capture-btn ${tab === 'capture' ? 'on' : ''}`} onClick={() => { setCaptureMode(null); setTab('capture'); }}><span className="bnav-icon">📷</span><span className="bnav-label">Capture</span></button>
        <button className={`bnav-item ${tab === 'chat' ? 'on' : ''}`} onClick={() => setTab('chat')}><span className="bnav-icon">💬</span><span className="bnav-label">Chat</span></button>
        <button className={`bnav-item ${tab === 'profile' ? 'on' : ''}`} onClick={() => setTab('profile')}><span className="bnav-icon">👤</span><span className="bnav-label">Profile</span></button>
      </nav>
    </div>
  );
}

// ============ PART 2 / 8 — HomeTab + StoryViewer + NestedComments + ShareSheet + UserProfileSheet ============

function NestedComments({ postId, user, profile, db, collection = 'posts' }) {
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  useEffect(() => {
    if (!postId) return;
    return onValue(ref(db, `${collection}/${postId}/comments`), s => {
      const v = s.val() || {};
      const arr = Object.entries(v).map(([id, c]) => ({ id, ...c }));
      arr.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      setComments(arr);
    });
  }, [postId, db, collection]);
  const sendComment = async () => {
    if (!text.trim()) return;
    await push(ref(db, `${collection}/${postId}/comments`), { userId: safeUid(user), userName: safeName(profile), userPhoto: profile?.photo || '', text: text.trim(), createdAt: new Date().toISOString(), likes: {} });
    setText('');
  };
  const sendReply = async (parentId) => {
    if (!replyText.trim()) return;
    await push(ref(db, `${collection}/${postId}/comments/${parentId}/replies`), { userId: safeUid(user), userName: safeName(profile), userPhoto: profile?.photo || '', text: replyText.trim(), createdAt: new Date().toISOString() });
    setReplyText(''); setReplyTo(null);
  };
  return (
    <div className="nested-wrap">
      {comments.map(c => (
        <div key={c.id} className="nested-item">
          <div className="row"><div className="av sm">{c.userPhoto ? <img src={c.userPhoto} alt="" /> : (c.userName || 'U')[0]}</div><div><b style={{ fontSize: 14 }}>{c.userName}</b><div className="small">{timeAgo(c.createdAt)}</div></div></div>
          <p style={{ margin: '6px 0 0 44px', fontSize: 14 }}>{c.text}</p>
          <button className="reply-btn" onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>Reply</button>
          {c.replies && Object.entries(c.replies).map(([rid, r]) => (<div key={rid} className="nested-reply"><b style={{ fontSize: 13 }}>{r.userName}</b><p style={{ fontSize: 14 }}>{r.text}</p></div>))}
          {replyTo === c.id && <div style={{ margin: '8px 0 0 38px', display: 'flex', gap: 6 }}><input value={replyText} onChange={e => setReplyText(e.target.value)} placeholder="Reply..." style={{ margin: 0 }} /><button className="pill" onClick={() => sendReply(c.id)}>Send</button></div>}
        </div>
      ))}
      <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
        <input value={text} onChange={e => setText(e.target.value)} placeholder="Add a comment..." style={{ margin: 0 }} />
        <button className="pill" style={{ background: '#FFC247', color: '#111' }} onClick={sendComment}>Post</button>
      </div>
    </div>
  );
}

function ShareSheet({ post, user, profile, db, onClose, showToast }) {
  const link = `https://www.cricklash.in/post/${post.id}`;
  const shareText = `${post.caption || 'Check this on RAWLY'} — by @${post.username || safeName(profile)}`;
  const copyLink = async () => { try { await navigator.clipboard.writeText(link); showToast('Link Copied!', 'Share chey'); } catch (e) { showToast('Link', link); } };
  const shareToChat = async () => {
    const snap = await get(ref(db, 'friend_requests'));
    const reqs = Object.entries(snap.val() || {}).map(([id, r]) => ({ id, ...r })).filter(r => r.status === 'accepted' && (r.fromId === safeUid(user) || r.toId === safeUid(user)));
    if (!reqs.length) { showToast('No friends yet', 'Friend add chesi share chey'); return; }
    const fid = reqs[0].fromId === safeUid(user) ? reqs[0].toId : reqs[0].fromId;
    const cid = [safeUid(user), fid].sort().join('_');
    await push(ref(db, `chats/${cid}/messages`), { from: safeUid(user), fromName: safeName(profile), text: shareText, type: 'shared', sharedType: post.type || 'post', sharedMedia: post.media || '', sharedFrontMedia: post.frontMedia || '', sharedCaption: post.caption || '', createdAt: new Date().toISOString() });
    await update(ref(db, `chats/${cid}`), { lastMessage: shareText, lastAt: new Date().toISOString(), users: cid.split('_') });
    showToast('Shared to Chat!', 'Friend ki pampincha'); onClose();
  };
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" /><h3>Share</h3>
        <p className="small" style={{ marginTop: 6 }}>{shareText}</p>
        <div className="share-row">
          <button className="share-btn wa" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(shareText + ' ' + link)}`, '_blank')}>WhatsApp</button>
          <button className="share-btn ig" onClick={copyLink}>Instagram</button>
          <button className="share-btn tg" onClick={() => window.open(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(shareText)}`, '_blank')}>Telegram</button>
          <button className="share-btn x" onClick={() => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(link)}`, '_blank')}>X</button>
          <button className="share-btn copy" onClick={copyLink}>Copy Link</button>
          <button className="share-btn more" onClick={shareToChat}>Chat ↗</button>
        </div>
        <div className="share-link">{link}</div>
        <button className="pill" style={{ width: '100%', background: '#1c1c1e', color: '#fff' }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

function UserProfileSheet({ userId, U, posts, onClose, user, profile, showToast }) {
  const u = U(userId);
  const userPosts = posts.filter(p => p.userId === userId);
  const [isFriend, setIsFriend] = useState(false);
  useEffect(() => {
    return onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      const all = Object.entries(v).map(([id, r]) => ({ id, ...r }));
      setIsFriend(all.some(r => r.status === 'accepted' && ((r.fromId === safeUid(user) && r.toId === userId) || (r.fromId === userId && r.toId === safeUid(user)))));
    });
  }, [userId, user]);
  const addFriend = async () => {
    await push(ref(db, 'friend_requests'), { fromId: safeUid(user), fromUsername: safeName(profile), fromPhoto: profile?.photo || '', toId: userId, toUsername: u.username || 'user', status: 'pending', createdAt: new Date().toISOString() });
    showToast('Request sent', `To ${u.name}`);
  };
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="row"><div className="av lg">{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b style={{ fontSize: 20 }}>{u.name}</b><div className="small">@{u.username}</div><p style={{ fontSize: 14, marginTop: 4 }}>{u.bio || 'Catching the unfiltered bits.'}</p></div></div>
        <div className="stats-row"><div><b>{userPosts.length}</b><span>Posts</span></div><div><b>{isFriend ? 'Friend' : 'Not Friend'}</b><span>Status</span></div></div>
        {safeUid(user) !== userId && !isFriend && <button className="pill" style={{ width: '100%', background: '#FFC247', color: '#111' }} onClick={addFriend}>+ Add Friend</button>}
        <div className="grid3" style={{ marginTop: 12 }}>{userPosts.slice(0, 9).map(p => (<div key={p.id} className="cell"><DualMedia item={p} style={{ width: '100%', height: '100%', aspectRatio: 'auto', borderRadius: 0 }} /></div>))}</div>
        <button className="pill" style={{ width: '100%', marginTop: 12, background: '#1c1c1e', color: '#fff' }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

function StoryViewer({ story, stories, user, profile, db, U, onClose, showToast }) {
  const [idx, setIdx] = useState(() => Math.max(0, stories.findIndex(s => s.id === story.id)));
  const [progress, setProgress] = useState(0);
  const cur = stories[idx] || story;
  const u = U(cur.userId);
  useEffect(() => { setProgress(0); const t = setInterval(() => { setProgress(p => { if (p >= 100) { clearInterval(t); return 100; } return p + 2; }); }, 100); return () => clearInterval(t); }, [idx, cur.id]);
  useEffect(() => { if (progress >= 100) { if (idx < stories.length - 1) setIdx(idx + 1); else onClose(); } }, [progress, idx, stories.length, onClose]);
  if (!cur) return null;
  return (
    <div className="story-viewer fade-in">
      <div className="progress">{stories.slice(0, 10).map((s, i) => (<i key={s.id}><b style={{ width: i < idx ? '100%' : i === idx ? progress + '%' : '0%' }} /></i>))}</div>
      <div className="topbar" style={{ background: 'transparent' }}>
        <div className="row"><div className="av sm">{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">{timeAgo(cur.createdAt)}</div></div></div>
        <button className="iconbtn" style={{ background: 'rgba(0,0,0,0.4)' }} onClick={onClose}>✕</button>
      </div>
      <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX - r.left < r.width / 2) setIdx(Math.max(0, idx - 1)); else if (idx < stories.length - 1) setIdx(idx + 1); else onClose(); }}>
        <DualMedia item={cur} style={{ width: '100%', height: '100%', aspectRatio: 'auto', borderRadius: 0 }} />
        <div style={{ position: 'absolute', bottom: 20, left: 14, right: 14, zIndex: 10, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <div><b>@{u.username}</b><p style={{ fontSize: 14, marginTop: 4, textShadow: '0 1px 4px #000' }}>{cur.caption}</p></div>
          <ReactionBar postId={cur.id} post={cur} user={user} profile={profile} db={db} collection="stories" />
        </div>
      </div>
      <div style={{ padding: '10px 14px' }}><NestedComments postId={cur.id} user={user} profile={profile} db={db} collection="stories" /></div>
    </div>
  );
}

function HomeTab({ user, profile, posts, stories, U, db, showToast, setTab, onOpenMenu, pinnedIds, onOpenStory, onCapture }) {
  const [feed, setFeed] = useState('Friends');
  const [myPostToday, setMyPostToday] = useState(false);
  useEffect(() => { setMyPostToday(posts.some(p => p.userId === safeUid(user) && dateKeyOf(p.createdAt) === dateKeyOf(new Date().toISOString()))); }, [posts, user]);
  const visiblePosts = feed === 'Friends' ? posts : posts;
  return (
    <div className="fade-in">
      <div className="topbar">
        <b className="bereal-logo">RAWLY<span>.</span></b>
        <div className="bereal-tabs"><button className={feed === 'Friends' ? 'on' : ''} onClick={() => setFeed('Friends')}>Friends</button><button className={feed === 'Discovery' ? 'on' : ''} onClick={() => setFeed('Discovery')}>Discovery</button></div>
        <button className="iconbtn" onClick={() => setTab('friends')}>👥</button>
      </div>

      <div className="stories">
        <div className="story-item" onClick={() => onCapture('story')}>
          <div style={{ position: 'relative' }}><div className="av" style={{ width: 68, height: 68, background: '#1c1c1e' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'U')[0]}</div><span className="story-plus">+</span></div>
          <span>You</span>
        </div>
        {stories.map(s => { const su = U(s.userId); return (<div key={s.id} className="story-item" onClick={() => onOpenStory(s)}><div className="ring"><div className="av" style={{ width: 62, height: 62 }}>{su.photo ? <img src={su.photo} alt="" /> : (su.name || 'U')[0]}</div></div><span>{su.username}</span></div>); })}
      </div>

      {!myPostToday && (
        <div className="card" style={{ margin: '4px 14px 12px', textAlign: 'center', background: '#FFC247', color: '#111', border: 'none' }}>
          <b style={{ fontSize: 17 }}>⚡ Time to BeReal!</b>
          <p style={{ fontSize: 14, marginTop: 4, color: '#111' }}>Nuvvu post cheste ne friends posts chudagalavu.</p>
          <button className="pill" style={{ marginTop: 10, background: '#111', color: '#fff' }} onClick={() => onCapture('photo')}>📷 Post Now</button>
        </div>
      )}

      <div className="chiprow">
        <button className="chip on">All</button>
        <button className="chip" onClick={() => setTab('clips')}>🎬 Clips</button>
        <button className="chip" onClick={() => setTab('friends')}>👥 Friends</button>
      </div>

      {visiblePosts.length === 0 ? (
        <div className="center" style={{ paddingTop: 40 }}><p style={{ fontSize: 40 }}>📷</p><h3 style={{ marginTop: 10 }}>No Posts Yet</h3><p className="small">First post nuvve chey — BeReal!</p><button className="pill" style={{ marginTop: 14, background: '#FFC247', color: '#111' }} onClick={() => onCapture('photo')}>Post Your RAWLY</button></div>
      ) : (
        visiblePosts.map(p => <PostCard key={p.id} p={p} user={user} profile={profile} U={U} db={db} showToast={showToast} posts={posts} onOpenMenu={() => onOpenMenu(p)} pinnedIds={pinnedIds} />)
      )}
    </div>
  );
}

// ============ PART 3 / 8 — CaptureTab — REAL Dual Camera — Photo / Clip / Story ============

function CaptureTab({ setTab, showToast, db, user, profile, startMode, onModeUsed }) {
  const [mode, setMode] = useState(startMode || null);
  const [captured, setCaptured] = useState(null);
  const [capturedFront, setCapturedFront] = useState(null);
  const [capturedType, setCapturedType] = useState('photo');
  const [caption, setCaption] = useState('');
  const [recSec, setRecSec] = useState(0);
  const [isRec, setIsRec] = useState(false);
  const [dual, setDual] = useState(true);
  const [facingMode, setFacingMode] = useState('environment');
  const [zoom, setZoom] = useState('1x');
  const [camOn, setCamOn] = useState(false);
  const [camError, setCamError] = useState('');
  const [selectedMusic, setSelectedMusic] = useState(MUSIC_TRACKS[0]);
  const [musicCat, setMusicCat] = useState('All');
  const [musicPlaying, setMusicPlaying] = useState(false);

  const musicRef = useRef(null);
  const backRef = useRef(null);
  const frontRef = useRef(null);
  const backStream = useRef(null);
  const frontStream = useRef(null);
  const timerRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const rafRef = useRef(null);

  const stopAll = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    [backStream, frontStream].forEach(r => { if (r.current) { r.current.getTracks().forEach(t => t.stop()); r.current = null; } });
    setCamOn(false);
  };

  useEffect(() => {
    if (startMode) { setMode(startMode); setCaptured(null); setCapturedFront(null); if (onModeUsed) onModeUsed(); }
  }, [startMode, onModeUsed]);

  useEffect(() => { if (mode) openCam(); return () => { stopAll(); if (timerRef.current) clearInterval(timerRef.current); }; // eslint-disable-next-line
  }, [mode]);
  useEffect(() => () => { stopAll(); if (timerRef.current) clearInterval(timerRef.current); }, []);

  const captureFrontSnapshot = () => {
    const fv = frontRef.current;
    if (!dual || !fv || !fv.videoWidth) return null;
    const c = document.createElement('canvas'); c.width = 360; c.height = 480;
    c.getContext('2d').drawImage(fv, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8);
  };

  const openCam = async (facing = facingMode, useDual = dual) => {
    setCamError('');
    try {
      stopAll(); setCaptured(null); setCapturedFront(null);
      if (!navigator.mediaDevices?.getUserMedia) { setCamError('Browser camera support ledhu — Chrome lo HTTPS lo open chey'); return; }
      const back = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 720 }, height: { ideal: 1280 } }, audio: mode === 'reel' ? true : false });
      backStream.current = back;
      if (backRef.current) { backRef.current.srcObject = back; await backRef.current.play().catch(() => {}); }
      setCamOn(true);
      if (useDual) {
        try {
          const front = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 360 }, height: { ideal: 480 } }, audio: false });
          frontStream.current = front;
          if (frontRef.current) { frontRef.current.srcObject = front; await frontRef.current.play().catch(() => {}); }
        } catch (e) {}
      }
    } catch (e) { setCamError('Camera permission ivvu — Address bar lo 🔒 > Camera > Allow kotti Reload chey'); showToast('Camera permission ivvu', 'Allow kotti malli try chey'); }
  };

  const switchCamera = async () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next); await openCam(next, dual);
    showToast(next === 'user' ? 'Front Camera ON' : 'Back Camera ON', 'User choice');
  };
  const toggleDual = async () => { const n = !dual; setDual(n); await openCam(facingMode, n); };
  const applyZoom = async (z) => {
    setZoom(z);
    const track = backStream.current?.getVideoTracks()[0];
    if (!track) return;
    try { const caps = track.getCapabilities?.(); if (caps?.zoom) { const val = z === '0.5' ? caps.zoom.min : z === '2' ? Math.min(2, caps.zoom.max) : 1; await track.applyConstraints({ advanced: [{ zoom: val }] }); } } catch (e) {}
  };

  const capturePhoto = () => {
    const bv = backRef.current;
    if (!bv || !camOn || bv.videoWidth === 0) { showToast('Mundhu Camera open avvanivvu', '1 sec wait chey'); return; }
    const out = document.createElement('canvas'); out.width = bv.videoWidth || 720; out.height = bv.videoHeight || 1280;
    out.getContext('2d').drawImage(bv, 0, 0, out.width, out.height);
    setCaptured(out.toDataURL('image/jpeg', 0.85));
    setCapturedFront(captureFrontSnapshot());
    setCapturedType('photo');
  };

  // DUAL VIDEO — Back + Front kalipi oka video ga — Canvas compositing
  const toggleReel = () => {
    if (!backStream.current) { showToast('Mundhu Camera open avvanivvu', ''); return; }
    if (!isRec) {
      const c = document.createElement('canvas'); c.width = 720; c.height = 1280;
      const ctx = c.getContext('2d');
      const draw = () => {
        if (!backRef.current) return;
        ctx.drawImage(backRef.current, 0, 0, c.width, c.height);
        if (dual && frontRef.current && frontRef.current.videoWidth > 0) {
          const fw = 220, fh = 293;
          ctx.save(); ctx.beginPath(); ctx.roundRect(20, 20, fw, fh, 16); ctx.clip();
          ctx.drawImage(frontRef.current, 20, 20, fw, fh); ctx.restore();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(20, 20, fw, fh, 16); ctx.stroke();
        }
        rafRef.current = requestAnimationFrame(draw);
      };
      draw();
      const canvasStream = c.captureStream(30);
      const audioTrack = backStream.current.getAudioTracks()[0];
      if (audioTrack) canvasStream.addTrack(audioTrack);
      chunksRef.current = [];
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : MediaRecorder.isTypeSupported('video/mp4') ? 'video/mp4' : '';
      const rec = new MediaRecorder(canvasStream, mime ? { mimeType: mime } : undefined);
      recorderRef.current = rec;
      rec.ondataavailable = e => { if (e.data.size) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        const blob = new Blob(chunksRef.current, { type: mime || 'video/webm' });
        const reader = new FileReader();
        reader.onload = () => { setCaptured(reader.result); setCapturedFront(null); setCapturedType('video'); };
        reader.readAsDataURL(blob);
      };
      rec.start(); setIsRec(true); setRecSec(0);
      timerRef.current = setInterval(() => { setRecSec(s => { if (s + 1 >= 15) { clearInterval(timerRef.current); rec.stop(); setIsRec(false); return 15; } return s + 1; }); }, 1000);
    } else { clearInterval(timerRef.current); recorderRef.current?.stop(); setIsRec(false); }
  };

  const shutter = () => { if (mode === 'reel') toggleReel(); else capturePhoto(); };

  const postNow = async () => {
    if (!captured) return;
    showToast('Posting...', 'Firebase ki velthundi');
    try {
      const base = { userId: safeUid(user), username: safeName(profile), photo: profile?.photo || '', sharedBy: safeName(profile), media: captured, frontMedia: capturedFront || '', caption: caption || 'My RAWLY moment', createdAt: new Date().toISOString(), capturedLive: true, music: selectedMusic.id, musicName: selectedMusic.name, musicUrl: selectedMusic.url, reactions: {}, likes: {} };
      if (mode === 'story') { await push(ref(db, 'stories'), { ...base, type: 'story', expiresAt: Date.now() + 24 * 60 * 60 * 1000 }); showToast('Story Posted!', 'Story lo chudu'); }
      else { const isVideo = capturedType === 'video' || mode === 'reel'; await push(ref(db, 'posts'), { ...base, type: isVideo ? 'REEL' : 'REAL' }); showToast('Posted!', 'Post lo chudu'); }
    } catch (e) { window.alert('Post Fail: ' + e.message); return; }
    stopAll(); setCaptured(null); setCapturedFront(null); setCaption(''); setTab('home');
  };

  if (!mode) {
    return (
      <div className="fade-in">
        <div className="topbar"><button className="iconbtn" onClick={() => setTab('home')}>✕</button><b>Capture</b><span style={{ width: 38 }} /></div>
        <h2 style={{ margin: '10px 14px 14px' }}>What are you doing now?</h2>
        <div className="capture-choose" onClick={() => setMode('photo')}><span className="capture-choose-icon">📷</span><div style={{ flex: 1 }}><b>RAWLY Photo</b><div className="small">Front + Back — Dual Camera</div></div><span>›</span></div>
        <div className="capture-choose" onClick={() => setMode('reel')}><span className="capture-choose-icon">🎬</span><div style={{ flex: 1 }}><b>RAWLY Clip</b><div className="small">15s Dual Video — Front + Back kalisi</div></div><span>›</span></div>
        <div className="capture-choose" onClick={() => setMode('story')}><span className="capture-choose-icon">○</span><div style={{ flex: 1 }}><b>RAWLY Story</b><div className="small">24h — Dual Photo</div></div><span>›</span></div>
        <p className="small center">BeReal rule: Mundhu nuvvu post cheste ne friends posts chudagalavu.</p>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div className="topbar">
        <button className="iconbtn" onClick={() => { stopAll(); setMode(null); }}>✕</button>
        {isRec ? <span className="rec-timer">● 00:{String(recSec).padStart(2, '0')}</span> : <span>⚡</span>}
        <span>🎵</span>
      </div>

      {captured ? (
        <div style={{ padding: '0 14px' }}>
          <div style={{ position: 'relative', width: '100%', borderRadius: 16, overflow: 'hidden', background: '#000' }}>
            {capturedType === 'video' ? <video controls src={captured} style={{ width: '100%', display: 'block' }} /> : <img src={captured} alt="" style={{ width: '100%', display: 'block' }} />}
            {capturedFront && <div className="dual-front"><img src={capturedFront} alt="" /></div>}
          </div>
          <div className="card" style={{ marginTop: 10 }}>
            <div className="row-between"><b>🎵 Music</b><span className="small">{selectedMusic.name}</span></div>
            <div style={{ display: 'flex', gap: 6, overflowX: 'auto', marginTop: 10, paddingBottom: 4 }}>
              {MUSIC_CATEGORIES.map(cat => <button key={cat} className="pill" style={{ whiteSpace: 'nowrap', background: musicCat === cat ? '#fff' : '#1a1a1a', color: musicCat === cat ? '#111' : '#fff' }} onClick={() => setMusicCat(cat)}>{cat}</button>)}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10, maxHeight: 180, overflowY: 'auto' }}>
              {MUSIC_TRACKS.filter(t => musicCat === 'All' || t.cat === musicCat).map(t => (
                <div key={t.id} className="row-between" style={{ background: selectedMusic.id === t.id ? 'rgba(255,255,255,0.12)' : '#1a1a1a', padding: '10px 12px', borderRadius: 12 }} onClick={() => { setSelectedMusic(t); if (musicRef.current) { musicRef.current.pause(); setMusicPlaying(false); } }}>
                  <div><b style={{ fontSize: 14 }}>{t.name}</b><div className="small">{t.artist} • {t.cat}</div></div><span>{selectedMusic.id === t.id ? '✓' : '▶'}</span>
                </div>
              ))}
            </div>
            {selectedMusic.url && <div className="row" style={{ marginTop: 10 }}><audio ref={musicRef} src={selectedMusic.url} loop /><button className="pill" style={{ flex: 1, background: '#1c1c1e', color: '#fff' }} onClick={() => { if (musicPlaying) { musicRef.current.pause(); setMusicPlaying(false); } else { musicRef.current.play().catch(() => {}); setMusicPlaying(true); } }}>{musicPlaying ? '⏸ Pause' : '▶ Play'}</button></div>}
          </div>
          <input placeholder="Caption — What are you doing?" value={caption} onChange={e => setCaption(e.target.value)} />
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button className="pill" style={{ flex: 1, background: '#1c1c1e', color: '#fff' }} onClick={() => { setCaptured(null); setCapturedFront(null); openCam(); }}>Retake</button>
            <button className="pill" style={{ flex: 1, background: '#FFC247', color: '#111' }} onClick={postNow}>Post {mode === 'reel' ? 'Clip' : mode === 'story' ? 'Story' : 'Photo'}</button>
          </div>
        </div>
      ) : (
        <>
          <div className="viewfinder" style={{ position: 'relative' }}>
            <video ref={backRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            {dual && <video ref={frontRef} autoPlay playsInline muted style={{ position: 'absolute', top: 14, left: 14, width: '28%', aspectRatio: '3/4', objectFit: 'cover', borderRadius: 16, border: '2px solid #fff', background: '#000', zIndex: 3 }} />}
            {!camOn && !camError && <div className="sim" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', background: '#111', zIndex: 2 }}>Camera Opening...<br /><span className="viewfinder-caption">Allow kotti chalu</span></div>}
            {camError && <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 20, textAlign: 'center', background: '#111', zIndex: 2 }}><p>📷 {camError}</p><button className="pill" style={{ marginTop: 12, background: '#fff', color: '#111' }} onClick={() => openCam()}>Try Again</button></div>}
            {camOn && <span style={{ position: 'absolute', top: 10, right: 10, background: dual ? '#3ddc84' : '#fff', color: '#111', padding: '4px 10px', borderRadius: 99, fontSize: 12, fontWeight: 800, zIndex: 3 }}>{facingMode === 'user' ? 'FRONT' : 'BACK'} {dual ? '+ DUAL' : ''}</span>}
            {isRec && <span style={{ position: 'absolute', top: 10, left: dual ? '32%' : 10, background: '#ff3b30', color: '#fff', padding: '4px 10px', borderRadius: 99, fontSize: 12, fontWeight: 800, zIndex: 3 }}>● REC {recSec}s</span>}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, padding: '0 14px' }}>
            <button className="pill" style={{ flex: 1, background: '#fff', color: '#111' }} onClick={() => openCam()}>Open Camera</button>
            <button className="pill" style={{ flex: 1, background: '#1c1c1e', color: '#fff' }} onClick={toggleDual}>{dual ? 'Dual: ON' : 'Dual: OFF'}</button>
          </div>
          <div className="zoom-row">{['0.5', '1x', '2'].map(z => <button key={z} className={zoom === z ? 'on' : ''} onClick={() => applyZoom(z)}>{z}</button>)}</div>
          <div className="camera-bottom">
            <div className="camera-thumb" onClick={switchCamera}>↻</div>
            <div className={`shutter ${mode} ${isRec ? 'stop' : ''}`} onClick={shutter}><div /></div>
            <div className="camera-thumb" onClick={switchCamera}>⇄</div>
          </div>
          <div className="seg camera-seg">{['photo', 'reel', 'story'].map(m => <button key={m} className={mode === m ? 'on ' + m : ''} onClick={() => { setMode(m); setCaptured(null); setCapturedFront(null); }}>{m === 'photo' ? 'Photo' : m === 'reel' ? 'Clip' : 'Story'}</button>)}</div>
          <div style={{ textAlign: 'center', marginTop: 6 }}><span className="viewfinder-caption">{isRec ? `Recording ${recSec}s / 15s — Tap to Stop` : mode === 'reel' ? 'Tap shutter — 15s Dual Video' : mode === 'story' ? 'Tap shutter — Dual Photo → Story' : 'Tap shutter — Dual Photo'}</span></div>
        </>
      )}
    </div>
  );
}

// ============ PART 4 / 8 — ChatTab — BeReal Style Chat ============

function ChatTab({ user, profile, allUsers, friends, db }) {
  const [view, setView] = useState('inbox');
  const [chatId, setChatId] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [search, setSearch] = useState('');
  const [reactId, setReactId] = useState(null);
  const [chats, setChats] = useState([]);
  const [chatFilter, setChatFilter] = useState('Primary');
  const [typingUsers, setTypingUsers] = useState({});
  const [pinned, setPinned] = useState([]);
  const [editId, setEditId] = useState(null);
  const [editText, setEditText] = useState('');
  const [forwardId, setForwardId] = useState(null);
  const [showMedia, setShowMedia] = useState(false);
  const [disappearing, setDisappearing] = useState(false);
  const bottomRef = useRef(null);
  const typingTimeout = useRef(null);

  const safeUsers = allUsers || [];
  const U2 = (id) => safeUsers.find(u => u.id === id) || safeUsers.find(u => u.uid === id) || { name: 'User', username: 'user', online: false, photo: '' };
  const chatUsers = (friends || []).map(fid => ({ cid: [user.uid, typeof fid === 'string' ? fid : fid.id].sort().join('_'), user: typeof fid === 'string' ? fid : fid.id }));

  useEffect(() => {
    if (!user) return;
    const off = onValue(ref(db, 'chats'), s => {
      const v = s.val() || {};
      const list = Object.entries(v).map(([id, c]) => ({ id, ...c })).filter(c => c.users && c.users.includes(user.uid));
      list.sort((a, b) => new Date(b.lastAt || b.createdAt || 0) - new Date(a.lastAt || a.createdAt || 0));
      setChats(list);
    });
    const off2 = onValue(ref(db, `users/${user.uid}/pinned`), (s) => setPinned(Object.keys(s.val() || {})));
    return () => { off(); off2(); };
  }, [user, db]);

  useEffect(() => {
    if (!chatId) return;
    return onValue(ref(db, `chats/${chatId}/messages`), s => {
      const v = s.val() || {};
      const arr = Object.entries(v).map(([id, m]) => ({ id, ...m }));
      arr.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      setMsgs(arr);
    });
  }, [chatId, db]);

  useEffect(() => {
    if (!chatId) return;
    return onValue(ref(db, `chats/${chatId}/typing`), (s) => setTypingUsers(s.val() || {}));
  }, [chatId, db]);

  useEffect(() => { if (bottomRef.current) bottomRef.current.scrollIntoView({ behavior: 'smooth' }); }, [msgs, typingUsers]);

  useEffect(() => {
    if (!chatId || !user) return;
    const upd0 = {}; upd0['unread_' + user.uid] = 0;
    update(ref(db, `chats/${chatId}`), upd0);
    msgs.forEach(m => { if (m.from !== user.uid && !m.seen) update(ref(db, `chats/${chatId}/messages/${m.id}`), { seen: true }); });
    // eslint-disable-next-line
  }, [chatId, user, db, msgs.length]);

  const onType = (val) => {
    setInput(val);
    if (!chatId) return;
    set(ref(db, `chats/${chatId}/typing/${user.uid}`), true);
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => { remove(ref(db, `chats/${chatId}/typing/${user.uid}`)); }, 1500);
  };

  const openChatWith = (fid) => { const cid = [user.uid, fid].sort().join('_'); setChatId(cid); setView('chat'); setSearch(''); };

  const send = async () => {
    if (!input.trim() || !chatId) return;
    const myText = input.trim();
    const otherId = chatId.split('_').find(id => id !== user.uid);
    remove(ref(db, `chats/${chatId}/typing/${user.uid}`));
    const newRef = await push(ref(db, `chats/${chatId}/messages`), { from: safeUid(user), fromName: profile?.name || 'User', fromPhoto: profile?.photo || '', text: myText, type: 'text', reply: replyTo?.text || null, createdAt: new Date().toISOString(), seen: false });
    if (disappearing) setTimeout(() => { remove(ref(db, `chats/${chatId}/messages/${newRef.key}`)); }, 60000);
    const snap = await get(ref(db, `chats/${chatId}/unread_${otherId}`));
    const upd = {}; upd.lastMessage = myText; upd.lastAt = new Date().toISOString(); upd['unread_' + otherId] = (snap.val() || 0) + 1; upd.users = chatId.split('_');
    await update(ref(db, `chats/${chatId}`), upd);
    setInput(''); setReplyTo(null);
  };

  const reactMsg = async (msgId, emoji) => { const upd = {}; upd[user.uid] = emoji; await update(ref(db, `chats/${chatId}/messages/${msgId}/reactions`), upd); setReactId(null); };
  const saveEdit = async () => { if (!editText.trim()) return; await update(ref(db, `chats/${chatId}/messages/${editId}`), { text: editText.trim(), edited: true }); setEditId(null); setEditText(''); };
  const deleteMsg = async (m, forEveryone) => { if (!window.confirm(forEveryone ? 'Delete for everyone?' : 'Delete for you?')) return; if (forEveryone) await remove(ref(db, `chats/${chatId}/messages/${m.id}`)); else await update(ref(db, `chats/${chatId}/messages/${m.id}`), { deletedFor: user.uid }); };
  const forwardMsg = async (fid, m) => {
    const cid = [user.uid, fid].sort().join('_');
    await push(ref(db, `chats/${cid}/messages`), { from: safeUid(user), fromName: profile?.name || 'User', text: m.text, type: m.type || 'text', sharedType: m.sharedType || null, sharedMedia: m.sharedMedia || '', sharedFrontMedia: m.sharedFrontMedia || '', sharedCaption: m.sharedCaption || '', forwarded: true, createdAt: new Date().toISOString() });
    await update(ref(db, `chats/${cid}`), { lastMessage: m.text || 'Shared', lastAt: new Date().toISOString(), users: cid.split('_') });
    setForwardId(null); alert('Forwarded!');
  };
  const togglePin = async (cid) => { if (pinned.includes(cid)) await remove(ref(db, `users/${user.uid}/pinned/${cid}`)); else await set(ref(db, `users/${user.uid}/pinned/${cid}`), true); };

  const q = search.trim().toLowerCase();
  const searchResults = q ? safeUsers.filter(u => (u.id || u.uid) !== user.uid && (((u.name || '').toLowerCase().includes(q)) || ((u.username || '').toLowerCase().includes(q)))) : [];
  const sharedMedia = msgs.filter((m) => m.type === 'shared' || m.sharedMedia);

  if (view === 'inbox' && !chatId) {
    const sorted = [...chats].sort((a, b) => (pinned.includes(b.id) ? 1 : 0) - (pinned.includes(a.id) ? 1 : 0));
    return (
      <div className="fade-in" style={{ minHeight: '100vh' }}>
        <div className="topbar"><b style={{ fontSize: 26, fontWeight: 900 }}>RAWLY<span style={{ color: '#FFC247' }}>.</span></b><div style={{ display: 'flex', gap: 10 }}><span style={{ fontSize: 22 }} onClick={() => setView('groups')}>✎</span><span style={{ fontSize: 22 }}>📹</span></div></div>
        <div style={{ background: '#1a1a1a', borderRadius: 99, padding: '12px 16px', display: 'flex', gap: 8, alignItems: 'center', margin: '0 14px 14px' }}>
          <span>🔍</span><input placeholder="Search messages or people" value={search} onChange={(e) => setSearch(e.target.value)} style={{ background: 'transparent', border: 'none', padding: 0, margin: 0, color: '#fff' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 14px' }}><b style={{ fontSize: 22 }}>Messages</b><span style={{ fontSize: 13, color: '#888' }} onClick={() => setView('settings')}>Chat Settings ›</span></div>
        {!q && (
          <div style={{ display: 'flex', gap: 14, overflowX: 'auto', padding: '14px', scrollbarWidth: 'none' }}>
            <div style={{ flexShrink: 0, width: 68, height: 68, borderRadius: 20, background: '#262626', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }} onClick={() => setView('groups')}>+</div>
            {safeUsers.filter((u) => (u.id || u.uid) !== user.uid).slice(0, 8).map((u) => { const uid = u.id || u.uid; return (<div key={uid} style={{ flexShrink: 0, width: 68, height: 68, borderRadius: 20, overflow: 'hidden', background: '#1c1c1e', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 800 }} onClick={() => openChatWith(uid)}>{u.photo ? <img src={u.photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (u.name || 'U')[0]}</div>); })}
          </div>
        )}
        {!q && (
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '0 14px 12px', scrollbarWidth: 'none' }}>
            {['Primary', 'Requests', 'General', 'Groups'].map((f) => (<button key={f} className="pill" style={{ whiteSpace: 'nowrap', background: chatFilter === f ? '#fff' : '#1a1a1a', color: chatFilter === f ? '#111' : '#fff', padding: '8px 14px' }} onClick={() => { if (f === 'Requests') setView('requests'); else if (f === 'Groups') setView('groups'); else setChatFilter(f); }}>{f}</button>))}
          </div>
        )}
        <div style={{ fontSize: 12, color: '#888', letterSpacing: 1, margin: '10px 14px' }}>YOUR FRIENDS</div>
        {q ? (<div style={{ padding: '0 14px' }}>{searchResults.length === 0 ? (<div className="center" style={{ paddingTop: 30 }}><p>No user found for &quot;{search}&quot;</p></div>) : (searchResults.map((u) => { const uid = u.id || u.uid; return (<div key={uid} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 6px' }} onClick={() => openChatWith(uid)}><div className="av" style={{ width: 56, height: 56 }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div style={{ flex: 1 }}><b>{u.name}</b><div className="small">Tap to Chat</div></div><span>›</span></div>); }))}</div>) : (
          <div style={{ padding: '0 14px' }}>
            {sorted.map((c) => { const otherId = (c.users || []).find((id) => id !== user.uid); const u = U2(otherId); const unread = c['unread_' + user.uid] || 0; const isTyping = typingUsers[otherId]; return (<div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 6px', borderBottom: '1px solid #1a1a1a' }} onClick={() => { setChatId(c.id); setView('chat'); }}><div style={{ position: 'relative' }}><div className="av" style={{ width: 56, height: 56, background: '#1c1c1e' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><span style={{ position: 'absolute', bottom: 2, right: 2, width: 12, height: 12, background: '#3ddc84', borderRadius: '50%', border: '2px solid #000' }} /></div><div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 17 }}>{u.name} {pinned.includes(c.id) ? '📌' : ''}</b><div className="small" style={{ fontSize: 14, color: isTyping ? '#3ddc84' : '#9a9a9a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{isTyping ? 'Typing...' : (c.lastMessage || 'Sent a photo')}</div></div><div style={{ textAlign: 'right' }}><div className="small" style={{ fontSize: 12 }}>{c.lastAt ? timeAgo(c.lastAt) : '2m'}</div>{unread > 0 && <span style={{ background: '#0095f6', color: '#fff', fontSize: 11, minWidth: 20, height: 20, borderRadius: 99, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '0 5px', marginTop: 4 }}>{unread}</span>}</div></div>); })}
            {chats.length === 0 && chatUsers.map(({ cid, user: fid }) => { const u = U2(fid); return (<div key={cid} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 6px', borderBottom: '1px solid #1a1a1a' }} onClick={() => { setChatId(cid); setView('chat'); }}><div className="av" style={{ width: 56, height: 56 }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div style={{ flex: 1 }}><b>{u.name}</b><div className="small">Active now</div></div><span>›</span></div>); })}
            {chats.length === 0 && chatUsers.length === 0 && (<div className="center" style={{ paddingTop: 30 }}><p>No chats yet</p><p className="small">Search lo peru type chesi chat chey</p></div>)}
          </div>
        )}
      </div>
    );
  }
  if (view === 'requests') {
    return (<div style={{ minHeight: '100vh', padding: 6 }}><div className="topbar"><button className="iconbtn" onClick={() => setView('inbox')}>‹</button><b>Message Requests</b><span style={{ width: 38 }} /></div><div className="center" style={{ paddingTop: 40 }}><p>No Requests yet</p><p className="small">Kotha vallu message chesthe — Ikkada vasthundi.</p></div></div>);
  }
  if (view === 'groups') {
    return (
      <div style={{ minHeight: '100vh', padding: 6 }}>
        <div className="topbar"><button className="iconbtn" onClick={() => setView('inbox')}>‹</button><b>Group Chats</b><span style={{ width: 38 }} /></div>
        <div className="card" style={{ textAlign: 'center' }}><p style={{ fontSize: 40 }}>👥</p><h3>Group Chats — Soon in V1</h3><p className="small">Create groups, share media, communicate with friends.</p><button className="pill" style={{ marginTop: 12, background: '#fff', color: '#111' }} onClick={() => alert('Group Create — V1.1 lo')}>+ Create Group</button></div>
        <div className="card" style={{ marginTop: 10 }}><b>📸 REAL Share</b><p className="small">Directly share your Moments, Clips and Drops inside chats.</p></div>
        <div className="card" style={{ marginTop: 10 }}><b>🖼️ Shared Memories</b><p className="small">Browse photos and videos shared between two friends in one place.</p></div>
        <div className="card" style={{ marginTop: 10 }}><b>🛡️ Privacy Controls</b><p className="small">Block, report, restrict, mute and control message requests.</p></div>
      </div>
    );
  }
  if (view === 'settings') {
    return (
      <div style={{ minHeight: '100vh', padding: 6 }}>
        <div className="topbar"><button className="iconbtn" onClick={() => setView('inbox')}>‹</button><b>Chat Settings</b><span style={{ width: 38 }} /></div>
        <div className="set-list">
          <div className="set-row"><b style={{ flex: 1 }}>Theme — Dark #000</b><span>✓</span></div>
          <div className="set-row" onClick={() => setDisappearing(!disappearing)}><b style={{ flex: 1 }}>Disappearing Messages {disappearing ? '(60s)' : '(Off)'}</b><button className={`toggle ${disappearing ? 'on' : ''}`} /></div>
          <div className="set-row"><b style={{ flex: 1 }}>Privacy — Block / Report / Mute / Requests</b><span>›</span></div>
          <div className="set-row"><b style={{ flex: 1 }}>Font — Inter / Rounded Corners</b><span>✓</span></div>
        </div>
      </div>
    );
  }

  const otherId = chatId ? chatId.split('_').find((id) => id !== user.uid) : null;
  const u = otherId ? U2(otherId) : { name: 'User', photo: '' };
  const isTypingOther = otherId ? typingUsers[otherId] : false;

  return (
    <div className="fade-in" style={{ minHeight: '100vh' }}>
      <div className="topbar" style={{ borderBottom: '1px solid #1a1a1a' }}>
        <button className="iconbtn" onClick={() => { setChatId(null); setView('inbox'); }}>‹</button>
        <div className="row" style={{ flex: 1 }} onClick={() => setShowMedia(!showMedia)}><div className="av sm" style={{ background: '#1c1c1e' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small" style={{ color: '#3ddc84' }}>{isTypingOther ? 'Typing...' : 'Active now'}</div></div></div>
        <span style={{ fontSize: 20 }}>📞</span><span style={{ fontSize: 20, marginLeft: 10 }}>📹</span><span style={{ fontSize: 20, marginLeft: 10 }} onClick={() => setView('settings')}>ⓘ</span>
      </div>

      {showMedia && (
        <div className="card" style={{ margin: 10 }}><div className="row-between"><b>Shared Media / Shared Memories</b><button className="iconbtn" onClick={() => setShowMedia(false)}>✕</button></div>
        {sharedMedia.length === 0 ? (<p className="small" style={{ marginTop: 8 }}>No shared media yet.</p>) : (sharedMedia.map((m) => (
          <div key={m.id} className="card" style={{ marginTop: 8 }}><div className="small">{m.sharedCaption || m.text}</div>{m.sharedMedia ? <DualMedia item={{ media: m.sharedMedia, frontMedia: m.sharedFrontMedia || '' }} style={{ aspectRatio: '16/9', marginTop: 6 }} /> : null}</div>
        )))}
        <button className="pill" style={{ width: '100%', marginTop: 10, background: '#1c1c1e', color: '#fff' }} onClick={() => togglePin(chatId)}>{pinned.includes(chatId) ? 'Unpin Chat 📌' : 'Pin Chat 📌'}</button></div>
      )}

      <div style={{ padding: '10px 14px', minHeight: '55vh' }}>
        <div className="center" style={{ color: '#888', fontSize: 12, margin: '10px 0' }}>TODAY {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
        {msgs.length === 0 ? (<div className="center" style={{ paddingTop: 20 }}><p>No messages yet.</p><p className="small">Say Hi to {u.name} 👋</p></div>) : (
          msgs.filter((m) => m.deletedFor !== user.uid).map((m) => {
            const isMe = m.from === user.uid; const fr = m.reactions ? Object.values(m.reactions)[0] : null;
            return (
              <div key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start', marginBottom: 12 }}>
                <div style={{ position: 'relative', maxWidth: '80%' }}>
                  <div style={{ background: isMe ? '#fff' : '#262626', color: isMe ? '#111' : '#fff', padding: '12px 16px', borderRadius: 20, borderBottomRightRadius: isMe ? 6 : 20, borderBottomLeftRadius: isMe ? 20 : 6, fontSize: 16, lineHeight: 1.4, cursor: 'pointer' }} onClick={() => setReplyTo(m)} onDoubleClick={() => setReactId(reactId === m.id ? null : m.id)}>
                    {m.forwarded && <div style={{ fontSize: 11, opacity: 0.6 }}>Forwarded</div>}
                    {m.reply && <div style={{ fontSize: 12, opacity: 0.6, marginBottom: 4, borderLeft: '2px solid #888', paddingLeft: 6 }}>Reply: {m.reply}</div>}
                    {m.type === 'shared' ? (<div><div style={{ fontSize: 12, opacity: 0.7 }}>Shared {m.sharedType} by {m.sharedBy}</div>{m.sharedMedia ? <DualMedia item={{ media: m.sharedMedia, frontMedia: m.sharedFrontMedia || '' }} style={{ aspectRatio: '16/9', marginTop: 6 }} /> : null}<div style={{ marginTop: 6 }}>{m.sharedCaption || ''}</div></div>) : (editId === m.id ? <input value={editText} onChange={(e) => setEditText(e.target.value)} style={{ background: '#eee', color: '#111', margin: 0 }} /> : m.text)}
                    {m.edited && <span style={{ fontSize: 11, opacity: 0.6 }}> (edited)</span>}
                  </div>
                  {fr && <span style={{ position: 'absolute', bottom: -8, right: 6, background: '#1a1a1a', borderRadius: 99, padding: '2px 5px', fontSize: 13 }}>{fr}</span>}
                </div>
                {reactId === m.id && (<div style={{ display: 'flex', gap: 6, background: '#1a1a1a', borderRadius: 99, padding: '6px 10px', marginTop: 6 }}>{['❤️', '😂', '🔥', '👍', '😮', '😢'].map((e) => (<span key={e} onClick={() => reactMsg(m.id, e)} style={{ fontSize: 22 }}>{e}</span>))}</div>)}
                <div style={{ display: 'flex', gap: 8, marginTop: 4, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="small" style={{ fontSize: 11 }}>{m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
                  {isMe && <span style={{ fontSize: 11, color: '#888' }}>{m.seen ? 'Seen' : 'Sent'}</span>}
                  <button onClick={() => setReplyTo(m)} style={{ background: 'none', border: 'none', color: '#888', fontSize: 11 }}>Reply</button>
                  {isMe && <button onClick={() => { setEditId(m.id); setEditText(m.text); }} style={{ background: 'none', border: 'none', color: '#888', fontSize: 11 }}>Edit</button>}
                  <button onClick={() => setForwardId(m.id)} style={{ background: 'none', border: 'none', color: '#888', fontSize: 11 }}>Forward</button>
                  <button onClick={() => deleteMsg(m, false)} style={{ background: 'none', border: 'none', color: '#888', fontSize: 11 }}>Delete</button>
                  {isMe && <button onClick={() => deleteMsg(m, true)} style={{ background: 'none', border: 'none', color: '#ff5a5a', fontSize: 11 }}>Delete for Everyone</button>}
                </div>
                {editId === m.id && <button className="pill" style={{ marginTop: 6, padding: '6px 12px' }} onClick={saveEdit}>Save Edit</button>}
              </div>
            );
          })
        )}
        {isTypingOther && <div className="small" style={{ color: '#3ddc84', marginLeft: 6 }}>Typing...</div>}
        <div ref={bottomRef} />
      </div>

      {forwardId && (<div className="backdrop" onClick={() => setForwardId(null)}><div className="sheet" onClick={(e) => e.stopPropagation()}><div className="handle" /><b>Forward to...</b>{chatUsers.map(({ user: fid }) => { const fu = U2(fid); return (<div key={fid} className="card row-between" style={{ marginTop: 8 }}><b>{fu.name}</b><button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => forwardMsg(fid, msgs.find((mm) => mm.id === forwardId))}>Send</button></div>); })}<button className="pill" style={{ width: '100%', marginTop: 10, background: '#1c1c1e', color: '#fff' }} onClick={() => setForwardId(null)}>Cancel</button></div></div>)}
      {replyTo && (<div className="quote" style={{ margin: '0 14px 6px' }}>Replying to: {replyTo.text} <button onClick={() => setReplyTo(null)}>✕</button></div>)}

      <div className="chat-input" style={{ position: 'sticky', bottom: 80, borderRadius: 99, padding: '6px 6px 6px 14px', display: 'flex', alignItems: 'center', gap: 6, border: '1px solid #262626', margin: '0 14px' }}>
        <span style={{ fontSize: 20 }}>📷</span>
        <input placeholder={'Message ' + u.name + '...'} value={input} onChange={(e) => onType(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} style={{ background: 'transparent', border: 'none', flex: 1, color: '#fff', margin: 0 }} />
        <span style={{ fontSize: 20 }}>🎤</span><span style={{ fontSize: 20 }}>🖼️</span><span style={{ fontSize: 20 }}>❤️</span>
        <button className="send" style={{ background: '#FFC247', color: '#111' }} onClick={send}>➤</button>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 16, padding: '8px 0', fontSize: 12, color: '#888' }}><span onClick={() => setView('inbox')}>Inbox</span><span onClick={() => setView('requests')}>Requests</span><span onClick={() => setView('groups')}>Groups</span><span onClick={() => setShowMedia(true)}>Shared Media</span><span onClick={() => setView('settings')}>Settings</span></div>
    </div>
);
}

// ============ PART 5 / 8 — FriendsTab + ClipsTab (Reels Scroll) ============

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
      const acc = all.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid));
      setFriends(acc.map(r => ({ id: r.fromId === user.uid ? r.toId : r.fromId, reqId: r.id })));
    });
  }, [user.uid, db]);
  const friendIds = friends.map(f => f.id);
  const U2 = (id) => allUsers.find(u => u.id === id) || { name: 'User', username: 'user', online: false, photo: '' };
  const sendReq = async (toUser) => {
    if (sending) return;
    setSending(toUser.id);
    try {
      await push(ref(db, 'friend_requests'), { fromId: safeUid(user), fromUsername: safeName(profile), fromPhoto: profile?.photo || '', toId: toUser.id, toUsername: toUser.username || 'user', status: 'pending', createdAt: new Date().toISOString() });
      showToast('Request sent', `To ${toUser.name}`);
    } finally { setSending(null); }
  };
  const suggested = (allUsers || []).filter(u => u.id !== user.uid && !friendIds.includes(u.id) && !reqIn.some(r => r.fromId === u.id) && !reqOut.some(r => r.toId === u.id));
  const matchQ = (u) => (u.name || '').toLowerCase().includes(q.toLowerCase()) || (u.username || '').toLowerCase().includes(q.toLowerCase());
  return (
    <div className="fade-in" style={{ padding: '0 14px' }}>
      <div className="topbar" style={{ padding: '12px 0' }}><button className="iconbtn" onClick={() => setTab('home')}>‹</button><b className="screen-title">Friends</b><span style={{ width: 38 }} /></div>
      <div className="seg2" style={{ padding: '0 0 12px' }}>{[['Friends', `Friends ${friends.length}`], ['Requests', `Requests ${reqIn.length}`], ['Find', 'Find']].map(([k, l]) => (<button key={k} className={seg === k ? 'on' : ''} onClick={() => setSeg(k)}>{l}</button>))}</div>
      <input placeholder="Search friends..." value={q} onChange={e => setQ(e.target.value)} style={{ marginBottom: 10 }} />
      {seg === 'Friends' && (<>{friends.length === 0 ? (<div className="center"><h3>No Friends Yet</h3><p className="small">Rawly friends ni Find lo Add chey — Fake list chupincham.</p><button className="pill large" style={{ width: '100%', background: '#fff', color: '#000', padding: 14, marginTop: 14 }} onClick={() => setSeg('Find')}>Find Rawly Friends</button></div>) : (friends.filter(f => matchQ(U2(f.id))).map(f => { const u = U2(f.id); return (<div key={f.id} className="card row-between"><div className="row"><div className="av" style={{ background: '#1c1c1e' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">@{u.username}</div></div></div><button className="pill" style={{ background: 'rgba(255,90,90,0.12)', color: '#ff5a5a' }} onClick={async () => { if (window.confirm(`Remove ${u.name}?`)) { if (f.reqId) await remove(ref(db, `friend_requests/${f.reqId}`)); } }}>Remove</button></div>); }))}</>)}
      {seg === 'Requests' && (<><div className="section-caption" style={{ margin: '10px 0 8px' }}>Received</div>{reqIn.length === 0 ? (<p className="small">No received requests</p>) : (reqIn.map(r => { const u = U2(r.fromId); return (<div key={r.id} className="card row-between"><div className="row"><div className="av" style={{ background: '#1c1c1e' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || r.fromUsername || 'U')[0]}</div><div><b>{u.name !== 'User' ? u.name : r.fromUsername}</b></div></div><div style={{ display: 'flex', gap: 6 }}><button className="pill" style={{ background: '#fff', color: '#111' }} onClick={async () => { await update(ref(db, `friend_requests/${r.id}`), { status: 'accepted' }); }}>Accept</button><button className="pill" style={{ background: '#1c1c1e', color: '#fff' }} onClick={async () => { await update(ref(db, `friend_requests/${r.id}`), { status: 'rejected' }); }}>Reject</button></div></div>); }))}<div className="section-caption" style={{ marginTop: 12 }}>Sent</div>{reqOut.length === 0 ? (<p className="small">No sent requests</p>) : (reqOut.map(r => (<div key={r.id} className="card row-between"><b>{r.toUsername}</b><button className="pill" style={{ background: '#1c1c1e', color: '#fff' }} onClick={async () => { await remove(ref(db, `friend_requests/${r.id}`)); }}>Cancel</button></div>)))}</>)}
      {seg === 'Find' && (<><div className="section-caption" style={{ margin: '10px 0 8px' }}>Rawly users — Firebase nunchi</div>{suggested.length === 0 ? (<p className="small center">No users yet. Friend account tho login chesi chudu.</p>) : (suggested.filter(matchQ).map(u => (<div key={u.id} className="card row-between"><div className="row"><div className="av" style={{ background: '#1c1c1e' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">@{u.username}</div></div></div><button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => sendReq(u)} disabled={sending === u.id}>{sending === u.id ? 'Sending...' : 'Add'}</button></div>)))}</>)}
    </div>
  );
}

function ClipsTab({ user, profile, posts, U, db, showToast, setTab }) {
  const clips = posts.filter(p => p.type === 'REEL' || isVidUrl(p.media));
  const [commentsOpenId, setCommentsOpenId] = useState(null);
  const [shareId, setShareId] = useState(null);
  const [muted, setMuted] = useState(true);
  const [activeId, setActiveId] = useState(null);
  const [pausedId, setPausedId] = useState(null);
  const videoRefs = useRef({});
  const containerRef = useRef(null);

  useEffect(() => {
    if (!clips.length) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        const id = entry.target.dataset.clipid;
        const video = videoRefs.current[id];
        if (!video) return;
        if (entry.isIntersecting && entry.intersectionRatio > 0.6) { setActiveId(id); setPausedId(null); video.play().catch(() => {}); }
        else video.pause();
      });
    }, { threshold: 0.6 });
    const els = containerRef.current?.querySelectorAll('[data-clipid]');
    els?.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [clips.length]);

  useEffect(() => { if (activeId && videoRefs.current[activeId]) videoRefs.current[activeId].muted = muted; }, [muted, activeId]);

  if (clips.length === 0) {
    return (
      <div className="center fade-in" style={{ minHeight: '70vh' }}>
        <div style={{ fontSize: 56 }}>🎬</div>
        <h3 style={{ marginTop: 10 }}>No Clips Yet</h3>
        <p className="small">First Clip nuvve post chey!</p>
        <button className="pill" style={{ marginTop: 14, background: '#FFC247', color: '#111' }} onClick={() => setTab('capture')}>Record Clip</button>
      </div>
    );
  }

  const togglePlay = (id) => {
    const v = videoRefs.current[id];
    if (!v) return;
    if (v.paused) { v.play(); setPausedId(null); } else { v.pause(); setPausedId(id); }
  };

  return (
    <div ref={containerRef} className="clips-scroll fade-in">
      <div className="clips-top"><b>Clips</b></div>
      {clips.map((cur) => {
        const u = U(cur.userId);
        const isVid = isVidUrl(cur.media);
        return (
          <div key={cur.id} data-clipid={cur.id} className="clip-full">
            {isVid ? (
              <>
                <video ref={el => { if (el) videoRefs.current[cur.id] = el; }} src={cur.media} loop playsInline muted={muted} controlsList="nodownload" disablePictureInPicture onContextMenu={e => e.preventDefault()} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} onClick={() => togglePlay(cur.id)} />
                {pausedId === cur.id && <div className="clip-pause-overlay" onClick={() => togglePlay(cur.id)}><span>▶</span></div>}
              </>
            ) : (
              <div style={{ width: '100%', height: '100%', background: '#000' }}><DualMedia item={cur} style={{ width: '100%', height: '100%', aspectRatio: 'auto', borderRadius: 0 }} /></div>
            )}
            <button className="iconbtn" style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(0,0,0,0.4)', zIndex: 5 }} onClick={() => setMuted(!muted)}>{muted ? '🔇' : '🔊'}</button>
            <div className="clip-actions">
              <div className="clip-act"><div className="clip-act-btn"><ReactionBar postId={cur.id} post={cur} user={user} profile={profile} db={db} side="right" collection="posts" /></div><span>React</span></div>
              <div className="clip-act"><button className="clip-act-btn" onClick={() => setCommentsOpenId(commentsOpenId === cur.id ? null : cur.id)}>💬</button><span><CommentsCount postId={cur.id} db={db} collection="posts" /></span></div>
              <div className="clip-act"><button className="clip-act-btn" onClick={() => setShareId(cur.id)}>↗</button><span>Share</span></div>
              <div className="clip-user-av" style={{ background: '#1c1c1e' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
            </div>
            <div className="clip-bottom">
              <div className="row"><b>@{u.username}</b><span className="small">{timeAgo(cur.createdAt)} ago</span></div>
              <p>{cur.caption}</p>
              {cur.musicName && <div className="small">🎵 {cur.musicName}</div>}
              {commentsOpenId === cur.id && <div className="card clip-comments"><NestedComments postId={cur.id} user={user} profile={profile} db={db} collection="posts" /></div>}
            </div>
            {shareId === cur.id && <ShareSheet post={cur} user={user} profile={profile} db={db} onClose={() => setShareId(null)} showToast={showToast} />}
          </div>
        );
      })}
    </div>
  );
}

// ============ PART 6 / 8 — ReactionBar + PostCard + ProfileTab ============

function ReactionBar({ postId, post, user, profile, db, side, openSignal, collection = 'posts' }) {
  const id = postId || post?.id;
  const [reactions, setReactions] = useState({});
  const [realmojis, setRealmojis] = useState({});
  const [show5, setShow5] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [showCam, setShowCam] = useState(false);
  const [pickEmoji, setPickEmoji] = useState('❤️');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const TOP5 = ['❤️', '😂', '🔥', '😮', '👍'];
  const ALL_EMOJIS = ['❤️', '👍', '😂', '😮', '😢', '🔥', '👏', '😍'];

  useEffect(() => {
    if (!id || !db) return;
    const off1 = onValue(ref(db, `${collection}/${id}/reactions`), s => setReactions(s.val() || {}));
    const off2 = onValue(ref(db, `${collection}/${id}/realmojis`), s => setRealmojis(s.val() || {}));
    return () => { off1(); off2(); };
  }, [id, db, collection]);

  useEffect(() => { if (openSignal > 0) setShowAll(true); }, [openSignal]);

  const list = Object.entries(realmojis);
  const myUid = safeUid(user);
  const myRealmoji = realmojis[myUid];
  const myReaction = reactions[myUid];
  const totalCount = Math.max(Object.keys(reactions).length, list.length);

  const reactNormal = async (emoji) => {
    if (!id || !user) return;
    if (myReaction === emoji) await remove(ref(db, `${collection}/${id}/reactions/${myUid}`));
    else {
      await set(ref(db, `${collection}/${id}/reactions/${myUid}`), emoji);
      await set(ref(db, `${collection}/${id}/reactionUsers/${myUid}`), { username: safeName(profile), photo: profile?.photo || '' });
    }
    setShow5(false); setShowPicker(false);
  };

  const openCam = async (emoji) => {
    setPickEmoji(emoji); setShow5(false); setShowPicker(false); setShowCam(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 360 }, height: { ideal: 360 } }, audio: false });
      streamRef.current = stream;
      setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = stream; }, 200);
    } catch (e) { alert('Camera Allow Chey — RealMoji Kosam'); setShowCam(false); }
  };
  const closeCam = () => { if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; } setShowCam(false); };
  const capture = async () => {
    if (!videoRef.current || !id) return;
    const c = document.createElement('canvas'); c.width = 220; c.height = 220;
    const ctx = c.getContext('2d');
    ctx.save(); ctx.beginPath(); ctx.arc(110, 110, 110, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(videoRef.current, 0, 0, 220, 220); ctx.restore();
    const img = c.toDataURL('image/jpeg', 0.75);
    await set(ref(db, `${collection}/${id}/realmojis/${myUid}`), { image: img, emoji: pickEmoji, userId: myUid, name: safeName(profile), photo: profile?.photo || '', createdAt: new Date().toISOString() });
    await set(ref(db, `${collection}/${id}/reactions/${myUid}`), pickEmoji);
    closeCam();
  };

  return (
    <div style={{ position: 'relative' }}>
      <div onClick={(e) => { e.stopPropagation(); setShow5(!show5); }} style={{ background: '#fff', width: 42, height: 42, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, cursor: 'pointer', border: myRealmoji ? '2px solid #FFC247' : 'none', overflow: 'hidden' }}>
        {myRealmoji ? <img src={myRealmoji.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (myReaction || '😊')}
      </div>
      {totalCount > 0 && <div onClick={(e) => { e.stopPropagation(); setShowAll(true); }} style={{ fontSize: 11, background: 'rgba(0,0,0,0.7)', color: '#fff', padding: '2px 6px', borderRadius: 99, textAlign: 'center', marginTop: 4, cursor: 'pointer' }}>{totalCount} ❤️</div>}

      {show5 && (
        <div onClick={e => e.stopPropagation()} style={{ position: 'absolute', right: 50, top: -10, background: '#1c1c1e', border: '1px solid #333', borderRadius: 99, padding: '8px 8px', display: 'flex', gap: 8, alignItems: 'center', zIndex: 30, boxShadow: '0 8px 20px rgba(0,0,0,0.6)', whiteSpace: 'nowrap' }}>
          {TOP5.map(em => (<span key={em} onClick={() => reactNormal(em)} style={{ fontSize: 28, cursor: 'pointer' }}>{em}</span>))}
          <span onClick={() => { setShow5(false); setShowPicker(true); }} style={{ width: 32, height: 32, borderRadius: '50%', background: '#333', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, cursor: 'pointer' }}>+</span>
        </div>
      )}

      {showPicker && (
        <div className="backdrop" onClick={() => setShowPicker(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()} style={{ textAlign: 'center' }}>
            <div className="handle" /><h3>All Reactions</h3>
            <p className="small">Emoji tap cheste Normal Reaction — 📸 Real tho RealMoji</p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap', marginTop: 16 }}>
              {ALL_EMOJIS.map(em => (
                <div key={em} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <span onClick={() => reactNormal(em)} style={{ fontSize: 42, cursor: 'pointer' }}>{em}</span>
                  <span onClick={() => openCam(em)} style={{ fontSize: 11, background: '#333', padding: '2px 6px', borderRadius: 99, cursor: 'pointer' }}>📸 Real</span>
                </div>
              ))}
            </div>
            <button className="pill" style={{ width: '100%', marginTop: 16, background: '#1c1c1e', color: '#fff' }} onClick={() => setShowPicker(false)}>Cancel</button>
          </div>
        </div>
      )}

      {showCam && (
        <div className="backdrop" onClick={closeCam}>
          <div className="sheet" onClick={e => e.stopPropagation()} style={{ textAlign: 'center' }}>
            <div className="handle" /><h3>{pickEmoji} — RealMoji</h3>
            <div style={{ width: 220, height: 220, borderRadius: '50%', overflow: 'hidden', margin: '16px auto', border: '3px solid #fff', background: '#111' }}><video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div>
            <div style={{ fontSize: 50 }}>{pickEmoji}</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}><button className="pill" style={{ flex: 1, background: '#1c1c1e', color: '#fff' }} onClick={closeCam}>Cancel</button><button className="pill" style={{ flex: 1, background: '#FFC247', color: '#111' }} onClick={capture}>📸 Capture</button></div>
          </div>
        </div>
      )}

      {showAll && (
        <div className="backdrop" onClick={() => setShowAll(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="handle" /><h3>Real Reactions — {list.length}</h3>
            {list.length === 0 && <p className="small" style={{ marginTop: 8 }}>Inka evaru RealMoji ivvaledu. First nuvve ivvu!</p>}
            {list.map(([uid, r]) => (
              <div key={uid} className="row" style={{ padding: '10px 0', borderBottom: '1px solid #1c1c1e' }}>
                <div style={{ position: 'relative', width: 52, height: 52 }}><img src={r.image} alt="" style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover' }} /><span style={{ position: 'absolute', bottom: -2, right: -2, background: '#111', borderRadius: '50%', width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>{r.emoji}</span></div>
                <div><b>{r.name || 'User'}</b><div className="small">{r.emoji} Reacted</div></div>
                {uid === myUid && <button className="pill" style={{ marginLeft: 'auto', background: '#1c1c1e', color: '#fff' }} onClick={async () => { await remove(ref(db, `${collection}/${id}/realmojis/${myUid}`)); await remove(ref(db, `${collection}/${id}/reactions/${myUid}`)); }}>Delete</button>}
              </div>
            ))}
            <button className="pill" style={{ width: '100%', marginTop: 12, background: '#FFC247', color: '#111' }} onClick={() => { setShowAll(false); setShowPicker(true); }}>+ Add Your Real Reaction</button>
          </div>
        </div>
      )}
    </div>
  );
}

function PostCard({ p, user, profile, U, db, showToast, posts, onOpenMenu, pinnedIds }) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [reactionOpen, setReactionOpen] = useState(0);
  const u = U(p.userId);
  return (
    <div className="post-card fade-in">
      <div className="post-head">
        <div className="av" style={{ background: '#1c1c1e', cursor: 'pointer' }} onClick={() => setProfileOpen(true)}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
        <div style={{ flex: 1, cursor: 'pointer' }} onClick={() => setProfileOpen(true)}><b>@{u.username}</b><div className="small">{timeAgo(p.createdAt)} {p.capturedLive ? '• 📷 Captured Live' : ''}{pinnedIds?.includes(p.id) ? ' 📌' : ''}</div></div>
        <span className="small" style={{ color: '#a1a1a1' }}>{p.type === 'REEL' ? '🎬' : '⚡'}</span>
        <button className="iconbtn" onClick={onOpenMenu}>•••</button>
      </div>
      <div className="post-media" style={{ position: 'relative' }}>
        <DualMedia item={p} style={{ aspectRatio: '4/5', borderRadius: 0 }} />
        <div style={{ position: 'absolute', right: 12, bottom: 12, display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center', zIndex: 6 }}>
          <ReactionBar postId={p.id} post={p} user={user} profile={profile} db={db} side="right" openSignal={reactionOpen} collection="posts" />
          <div onClick={(e) => { e.stopPropagation(); setCommentsOpen(!commentsOpen); }} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, cursor: 'pointer' }}>
            <span style={{ background: '#fff', width: 38, height: 34, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 900, color: '#000' }}><CommentsCount postId={p.id} db={db} collection="posts" />+</span>
            <span style={{ fontSize: 11, color: '#fff', textShadow: '0 1px 3px #000' }}>Comment</span>
          </div>
          <div onClick={(e) => { e.stopPropagation(); setShowShare(true); }} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, cursor: 'pointer' }}>
            <span style={{ fontSize: 28, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.8))' }}>➤</span>
            <span style={{ fontSize: 11, color: '#fff', textShadow: '0 1px 3px #000' }}>Share</span>
          </div>
        </div>
      </div>
      <div style={{ marginTop: 10 }}><p>{p.caption}</p></div>
      {commentsOpen && (<div style={{ marginTop: 8 }}><NestedComments postId={p.id} user={user} profile={profile} db={db} collection="posts" /></div>)}
      {showShare && (<ShareSheet post={p} user={user} profile={profile} db={db} onClose={() => setShowShare(false)} showToast={showToast} />)}
      {profileOpen && (<UserProfileSheet userId={p.userId} U={U} posts={posts} onClose={() => setProfileOpen(false)} user={user} profile={profile} showToast={showToast} />)}
    </div>
  );
}

function ProfileTab({ user, profile, friends, posts, stories, showToast, db, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, exportState, onOpenSettings, allUsers, pinnedIds }) {
  const [editMode, setEditMode] = useState(false);
  const [editName, setEditName] = useState(profile?.name || '');
  const [editUsername, setEditUsername] = useState(profile?.username || '');
  const [editBio, setEditBio] = useState(profile?.bio || '');
  const [seg, setSeg] = useState('Posts');
  const [showFollowers, setShowFollowers] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showRecapList, setShowRecapList] = useState(false);
  const [exportingDate, setExportingDate] = useState(null);

  const U2 = (id) => (allUsers || []).find(u => u.id === id || u.uid === id) || { name: 'User', username: 'user', photo: '' };
  const myPosts = posts.filter(p => p.userId === user.uid);
  const myStories = stories.filter(s => s.userId === user.uid);
  const pinnedPosts = myPosts.filter(p => (pinnedIds || []).includes(p.id));
  const recapDates = getAllRecapDates(user.uid);

  useEffect(() => { if (profile) { setEditName(profile.name || ''); setEditUsername(profile.username || ''); setEditBio(profile.bio || ''); } }, [profile]);

  const handleEditProfile = async () => {
    const newUsername = editUsername.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!newUsername) { showToast('Username empty', 'Valid username ivvu'); return; }
    if (newUsername !== profile.username) {
      const snap = await get(ref(db, 'users'));
      const users = snap.val() || {};
      const taken = Object.entries(users).some(([uid, u]) => uid !== user.uid && u.username === newUsername);
      if (taken) { showToast('Username taken', 'Inko username try chey'); return; }
    }
    try { await update(ref(db, `users/${user.uid}`), { name: editName, username: newUsername, bio: editBio }); setEditMode(false); showToast('Profile Updated!', 'Saved'); } catch (e) { window.alert('Save Fail: ' + e.message); }
  };

  const deletePost = async (p) => { if (!window.confirm('Delete this Post?')) return; await remove(ref(db, `posts/${p.id}`)); };

  if (showShare) {
    return <ShareSheet post={{ id: user.uid, caption: `${profile?.name} (@${safeName(profile)}) on RAWLY`, media: profile?.photo || '', type: 'profile' }} user={user} profile={profile} db={db} onClose={() => setShowShare(false)} showToast={showToast} />;
  }

  return (
    <div className="fade-in" style={{ padding: '0 14px' }}>
      <div className="profile-head" style={{ padding: '14px 0' }}>
        <div className="av lg" style={{ background: '#1c1c1e' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'U')[0]}</div>
        <div style={{ flex: 1 }}>
          <div className="row-between"><b style={{ fontSize: 22 }}>{profile?.name || 'User'}</b><button className="iconbtn" onClick={onOpenSettings}>⚙️</button></div>
          <div className="small">@{profile?.username || 'user'}</div>
          <p style={{ marginTop: 6, fontSize: 14 }}>{profile?.bio || 'Catching the unfiltered bits.'}</p>
        </div>
      </div>

      <div className="stats-row">
        <div><b>{myPosts.length}</b><span>Posts</span></div>
        <div onClick={() => setShowFollowers(true)} style={{ cursor: 'pointer' }}><b>{friends.length}</b><span>Friends</span></div>
        <div><b>{myStories.length}</b><span>Stories</span></div>
      </div>

      {showFollowers && (
        <div className="backdrop" onClick={() => setShowFollowers(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="handle" /><h3>Friends — {friends.length}</h3>
            {friends.length === 0 ? (<p className="small" style={{ marginTop: 10 }}>No friends yet.</p>) : (friends.map(fid => { const fidStr = typeof fid === 'string' ? fid : fid.id; const fu = U2(fidStr); return (<div key={fidStr} className="card row-between" style={{ marginTop: 8 }}><div className="row"><div className="av" style={{ background: '#1c1c1e' }}>{fu.photo ? <img src={fu.photo} alt="" /> : (fu.name || 'U')[0]}</div><div><b>{fu.name}</b><div className="small">@{fu.username}</div></div></div><span className="small">Friend</span></div>); }))}
            <button className="pill" style={{ width: '100%', marginTop: 10, background: '#1c1c1e', color: '#fff' }} onClick={() => setShowFollowers(false)}>Close</button>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="pill" style={{ flex: 1, background: '#fff', color: '#111' }} onClick={() => { setEditName(profile?.name || ''); setEditUsername(profile?.username || ''); setEditBio(profile?.bio || ''); setEditMode(true); }}>Edit Profile</button>
        <button className="pill" style={{ flex: 1, background: '#1c1c1e', color: '#fff' }} onClick={() => setShowRecapList(!showRecapList)}>Recap 📅</button>
        <button className="pill" style={{ flex: 1, background: '#FFC247', color: '#111' }} onClick={() => setShowShare(true)}>Share ↗</button>
        <button className="pill" style={{ flex: 1, background: '#1c1c1e', color: '#fff' }} onClick={() => { signOut(auth); }}>Log Out</button>
      </div>

      {editMode && (
        <div className="card" style={{ marginTop: 10 }}>
          <h3>Edit Profile</h3>
          <input placeholder="Name" value={editName} onChange={e => setEditName(e.target.value)} style={{ marginTop: 8 }} />
          <input placeholder="Username" value={editUsername} onChange={e => setEditUsername(e.target.value)} />
          <input placeholder="Bio" value={editBio} onChange={e => setEditBio(e.target.value)} />
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button className="pill" style={{ flex: 1, background: '#1c1c1e', color: '#fff' }} onClick={() => setEditMode(false)}>Cancel</button><button className="pill" style={{ flex: 1, background: '#FFC247', color: '#111' }} onClick={handleEditProfile}>Save</button></div>
        </div>
      )}

      {showRecapList && (
        <div className="card" style={{ marginTop: 10 }}>
          <h3>Your Recap 📅</h3>
          <p className="small">Daily Recap — Rawly data only ✨</p>
          {recapDates.length === 0 ? (<p className="small" style={{ marginTop: 8 }}>No Recap yet. Post chey.</p>) : (
            recapDates.map(d => {
              const r = getRecapFor(user.uid, d); const fmt = formatRecapDate(d);
              return (
                <div key={d} className="row-between" style={{ padding: '10px 0', borderBottom: '1px solid #1c1c1e' }}>
                  <div><b>{fmt.label} {fmt.tag ? `• ${fmt.tag}` : ''}</b><div className="small">{r.moments.length} Moments</div></div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => setRecapView({ userId: user.uid, dateKey: d })}>View</button>
                    <button className="pill" style={{ background: '#ff5a8a', color: '#fff' }} onClick={async () => { setExportingDate(d); try { await onExport(r.moments, d); } finally { setExportingDate(null); } }}>{exportingDate === d ? '...' : 'Export'}</button>
                  </div>
                </div>
              );
            })
          )}
          <button className="pill" style={{ width: '100%', marginTop: 10, background: '#1c1c1e', color: '#fff' }} onClick={() => setShowRecapList(false)}>Close</button>
        </div>
      )}

      {exportState?.url && (<div className="card" style={{ marginTop: 10 }}><h3>Exported Recap ✅</h3><video controls src={exportState.url} style={{ width: '100%', borderRadius: 12, marginTop: 8 }} /></div>)}

      <div className="seg2" style={{ marginTop: 14, padding: '0 0 12px' }}>{['Posts', 'Stories', 'Pinned'].map(s => (<button key={s} className={seg === s ? 'on' : ''} onClick={() => setSeg(s)}>{s}</button>))}</div>

      <div className="grid3">
        {seg === 'Posts' && myPosts.map(p => (
          <div key={p.id} className="cell" style={{ position: 'relative' }}>
            <DualMedia item={p} style={{ width: '100%', height: '100%', aspectRatio: 'auto', borderRadius: 0 }} />
            <button onClick={() => deletePost(p)} style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,0.6)', color: '#fff', border: 'none', borderRadius: '50%', width: 24, height: 24, zIndex: 2 }}>×</button>
          </div>
        ))}
        {seg === 'Stories' && myStories.map(s => (<div key={s.id} className="cell"><DualMedia item={s} style={{ width: '100%', height: '100%', aspectRatio: 'auto', borderRadius: 0 }} /></div>))}
        {seg === 'Pinned' && pinnedPosts.map(p => (<div key={p.id} className="cell"><DualMedia item={p} style={{ width: '100%', height: '100%', aspectRatio: 'auto', borderRadius: 0 }} /></div>))}
      </div>
      {(seg === 'Posts' && myPosts.length === 0) && (<div className="center"><p>No posts yet</p><p className="small">RAWLY moment create chey!</p></div>)}
      {(seg === 'Stories' && myStories.length === 0) && (<div className="center"><p>No Stories yet</p></div>)}
      {(seg === 'Pinned' && pinnedPosts.length === 0) && (<div className="center"><p>No Pinned Posts</p><p className="small">Post lo ••• → Pin to Profile chey</p></div>)}
    </div>
    );
    }

    // ============ PART 7 / 8 — HomeTab + StoryViewer + NestedComments + Share + Settings + Recap ============

function NestedComments({ postId, user, profile, db, collection = 'posts' }) {
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  useEffect(() => {
    if (!postId) return;
    return onValue(ref(db, `${collection}/${postId}/comments`), s => {
      const v = s.val() || {};
      const arr = Object.entries(v).map(([id, c]) => ({ id, ...c }));
      arr.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      setComments(arr);
    });
  }, [postId, db, collection]);
  const sendComment = async () => {
    if (!text.trim()) return;
    await push(ref(db, `${collection}/${postId}/comments`), { userId: safeUid(user), userName: safeName(profile), userPhoto: profile?.photo || '', text: text.trim(), createdAt: new Date().toISOString(), likes: {} });
    setText('');
  };
  const sendReply = async (parentId) => {
    if (!replyText.trim()) return;
    await push(ref(db, `${collection}/${postId}/comments/${parentId}/replies`), { userId: safeUid(user), userName: safeName(profile), userPhoto: profile?.photo || '', text: replyText.trim(), createdAt: new Date().toISOString() });
    setReplyText(''); setReplyTo(null);
  };
  return (
    <div className="nested-wrap">
      {comments.map(c => (
        <div key={c.id} className="nested-item">
          <div className="row"><div className="av sm">{c.userPhoto ? <img src={c.userPhoto} alt="" /> : (c.userName || 'U')[0]}</div><div><b style={{ fontSize: 14 }}>{c.userName}</b><div className="small">{timeAgo(c.createdAt)}</div></div></div>
          <p style={{ margin: '6px 0 0 44px', fontSize: 14 }}>{c.text}</p>
          <button className="reply-btn" onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>Reply</button>
          {c.replies && Object.entries(c.replies).map(([rid, r]) => (<div key={rid} className="nested-reply"><b style={{ fontSize: 13 }}>{r.userName}</b><p style={{ fontSize: 14 }}>{r.text}</p></div>))}
          {replyTo === c.id && <div style={{ margin: '8px 0 0 38px', display: 'flex', gap: 6 }}><input value={replyText} onChange={e => setReplyText(e.target.value)} placeholder="Reply..." style={{ margin: 0 }} /><button className="pill" onClick={() => sendReply(c.id)}>Send</button></div>}
        </div>
      ))}
      <div style={{ display: 'flex', gap: 6, marginTop: 10 }}><input value={text} onChange={e => setText(e.target.value)} placeholder="Add a comment..." style={{ margin: 0 }} /><button className="pill" style={{ background: '#FFC247', color: '#111' }} onClick={sendComment}>Post</button></div>
    </div>
  );
}

function ShareSheet({ post, user, profile, db, onClose, showToast }) {
  const link = `https://www.cricklash.in/post/${post.id}`;
  const text = `${post.caption || 'Check this on RAWLY'} — ${link}`;
  const shareToChat = async (fid) => {
    const cid = [user.uid, fid].sort().join('_');
    await push(ref(db, `chats/${cid}/messages`), { from: safeUid(user), fromName: safeName(profile), text: post.caption || 'Shared', type: 'shared', sharedType: post.type || 'post', sharedMedia: post.media || '', sharedFrontMedia: post.frontMedia || '', sharedCaption: post.caption || '', createdAt: new Date().toISOString() });
    await update(ref(db, `chats/${cid}`), { lastMessage: post.caption || 'Shared', lastAt: new Date().toISOString(), users: cid.split('_') });
    if (showToast) showToast('Shared to Chat!', 'Chat lo chudu');
    onClose();
  };
  const [friendsList, setFriendsList] = useState([]);
  useEffect(() => { return onValue(ref(db, 'friend_requests'), s => { const v = s.val() || {}; const all = Object.entries(v).map(([id, r]) => ({ id, ...r })); setFriendsList(all.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid)).map(r => r.fromId === user.uid ? r.toId : r.fromId)); }); }, [user.uid, db]);
  const copyLink = async () => { try { await navigator.clipboard.writeText(link); if (showToast) showToast('Link Copied!', ''); } catch (e) { window.prompt('Copy link', link); } };
  return (
    <div className="backdrop" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}>
      <div className="handle" /><h3>Share</h3>
      <div className="share-row">
        <button className="share-btn wa" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')}>WhatsApp</button>
        <button className="share-btn ig" onClick={copyLink}>Instagram</button>
        <button className="share-btn tg" onClick={() => window.open(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(post.caption || '')}`, '_blank')}>Telegram</button>
        <button className="share-btn x" onClick={() => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, '_blank')}>X</button>
        <button className="share-btn copy" onClick={copyLink}>Copy Link</button>
        <button className="share-btn more" onClick={async () => { try { await navigator.share({ title: 'RAWLY', text: post.caption || '', url: link }); } catch (e) { copyLink(); } }}>More...</button>
      </div>
      <div className="share-link">{link}</div>
      <b>Share to Chat</b>
      {friendsList.length === 0 ? <p className="small" style={{ marginTop: 6 }}>No friends yet.</p> : friendsList.map(fid => (<div key={fid} className="card row-between" style={{ marginTop: 8 }}><b>{fid.slice(0, 8)}</b><button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => shareToChat(fid)}>Send</button></div>))}
      <button className="pill" style={{ width: '100%', marginTop: 12, background: '#1c1c1e', color: '#fff' }} onClick={onClose}>Close</button>
    </div></div>
  );
}

function UserProfileSheet({ userId, U, posts, onClose, user, profile, showToast }) {
  const u = U(userId);
  const userPosts = (posts || []).filter(p => p.userId === userId);
  const [isFriend, setIsFriend] = useState(false);
  useEffect(() => { return onValue(ref(db, 'friend_requests'), s => { const v = s.val() || {}; const all = Object.values(v); setIsFriend(all.some(r => r.status === 'accepted' && ((r.fromId === user.uid && r.toId === userId) || (r.fromId === userId && r.toId === user.uid)))); }); }, [user.uid, userId]);
  const addFriend = async () => { await push(ref(db, 'friend_requests'), { fromId: safeUid(user), fromUsername: safeName(profile), fromPhoto: profile?.photo || '', toId: userId, toUsername: u.username, status: 'pending', createdAt: new Date().toISOString() }); if (showToast) showToast('Request sent', `To ${u.name}`); };
  return (
    <div className="backdrop" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}>
      <div className="handle" />
      <div className="row"><div className="av lg">{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b style={{ fontSize: 20 }}>{u.name}</b><div className="small">@{u.username}</div><div className="small">{u.bio || ''}</div></div></div>
      <div className="stats-row"><div><b>{userPosts.length}</b><span>Posts</span></div><div><b>{isFriend ? 'Friend' : 'Not Friend'}</b><span>Status</span></div></div>
      {userId !== user.uid && !isFriend && <button className="pill" style={{ width: '100%', background: '#FFC247', color: '#111', marginTop: 8 }} onClick={addFriend}>+ Add Friend</button>}
      <div className="grid3" style={{ marginTop: 12 }}>{userPosts.slice(0, 9).map(p => (<div key={p.id} className="cell"><DualMedia item={p} style={{ width: '100%', height: '100%', aspectRatio: 'auto', borderRadius: 0 }} /></div>))}</div>
      <button className="pill" style={{ width: '100%', marginTop: 12, background: '#1c1c1e', color: '#fff' }} onClick={onClose}>Close</button>
    </div></div>
  );
}

function PostMenuSheet({ post, user, db, onClose, showToast, pinnedIds }) {
  const isMine = post.userId === user.uid;
  const isPinned = (pinnedIds || []).includes(post.id);
  const togglePin = async () => { if (isPinned) await remove(ref(db, `users/${user.uid}/profile/pinned/${post.id}`)); else await set(ref(db, `users/${user.uid}/profile/pinned/${post.id}`), true); if (showToast) showToast(isPinned ? 'Unpinned' : 'Pinned to Profile', ''); onClose(); };
  const del = async () => { if (!window.confirm('Delete this post?')) return; await remove(ref(db, `posts/${post.id}`)); onClose(); };
  const report = async () => { await push(ref(db, 'reports'), { postId: post.id, by: user.uid, createdAt: new Date().toISOString() }); if (showToast) showToast('Reported', 'Team review chesthundi'); onClose(); };
  return (
    <div className="backdrop" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}>
      <div className="handle" /><h3>Post Options</h3>
      <div className="set-list" style={{ marginTop: 12 }}>
        <div className="set-row" onClick={togglePin}><b style={{ flex: 1 }}>{isPinned ? 'Unpin from Profile 📌' : 'Pin to Profile 📌'}</b><span>›</span></div>
        <div className="set-row" onClick={() => { navigator.clipboard?.writeText(`https://www.cricklash.in/post/${post.id}`); if (showToast) showToast('Link Copied', ''); onClose(); }}><b style={{ flex: 1 }}>Copy Link 🔗</b><span>›</span></div>
        {isMine && <div className="set-row" onClick={del}><b style={{ flex: 1, color: '#ff5a5a' }}>Delete Post 🗑️</b><span>›</span></div>}
        {!isMine && <div className="set-row" onClick={report}><b style={{ flex: 1 }}>Report 🚩</b><span>›</span></div>}
      </div>
      <button className="pill" style={{ width: '100%', marginTop: 12, background: '#1c1c1e', color: '#fff' }} onClick={onClose}>Close</button>
    </div></div>
  );
}

function SettingsSheet({ user, profile, db, onClose, showToast }) {
  const [notif, setNotif] = useState(true);
  const [dark, setDark] = useState(true);
  return (
    <div className="backdrop" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}>
      <div className="handle" /><h3>Settings</h3>
      <div className="set-list" style={{ marginTop: 12 }}>
        <div className="set-row"><b style={{ flex: 1 }}>Notifications</b><button className={`toggle ${notif ? 'on' : ''}`} onClick={() => setNotif(!notif)} /></div>
        <div className="set-row"><b style={{ flex: 1 }}>Dark Mode — BeReal Black</b><button className={`toggle ${dark ? 'on' : ''}`} onClick={() => setDark(!dark)} /></div>
        <div className="set-row" onClick={() => { if (showToast) showToast('Privacy', 'Block / Report — Post ••• lo undi'); }}><b style={{ flex: 1 }}>Privacy & Safety</b><span>›</span></div>
        <div className="set-row" onClick={() => { if (showToast) showToast('About', 'RAWLY — Be Real. Be Raw.'); }}><b style={{ flex: 1 }}>About RAWLY</b><span>›</span></div>
      </div>
      <button className="pill" style={{ width: '100%', marginTop: 12, background: '#ff5a5a', color: '#fff' }} onClick={async () => { await signOut(auth); onClose(); }}>Log Out</button>
      <button className="pill" style={{ width: '100%', marginTop: 8, background: '#1c1c1e', color: '#fff' }} onClick={onClose}>Close</button>
    </div></div>
  );
}

function RecapView({ recap, formatRecapDate, onClose, onExport }) {
  const fmt = formatRecapDate(recap.dateKey);
  const [idx, setIdx] = useState(0);
  const cur = recap.moments[idx];
  if (!cur) return (<div className="backdrop" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}><div className="handle" /><p>No moments</p><button className="pill" style={{ width: '100%', marginTop: 10, background: '#1c1c1e', color: '#fff' }} onClick={onClose}>Close</button></div></div>);
  return (
    <div className="story-viewer fade-in">
      <div className="progress">{recap.moments.map((_, i) => (<i key={i}><b style={{ width: i <= idx ? '100%' : '0%' }} /></i>))}</div>
      <div className="topbar" style={{ background: 'transparent' }}><button className="iconbtn" onClick={onClose}>✕</button><b>{fmt.label} Recap</b><span style={{ width: 38 }} /></div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }} onClick={() => setIdx((idx + 1) % recap.moments.length)}>
        <DualMedia item={cur} style={{ width: '100%', aspectRatio: '3/4' }} />
        <div style={{ position: 'absolute', bottom: 20, left: 14, right: 14 }}><b>RAWLY<span style={{ color: '#FFC247' }}>.</span></b><p>{cur.caption}</p><p className="small">{idx + 1} / {recap.moments.length} — Tap for next</p></div>
      </div>
      <div style={{ padding: '0 14px 16px', display: 'flex', gap: 8 }}><button className="pill" style={{ flex: 1, background: '#1c1c1e', color: '#fff' }} onClick={() => setIdx((idx - 1 + recap.moments.length) % recap.moments.length)}>‹ Prev</button><button className="pill" style={{ flex: 1, background: '#FFC247', color: '#111' }} onClick={() => onExport(recap.moments, recap.dateKey)}>Export Video</button><button className="pill" style={{ flex: 1, background: '#1c1c1e', color: '#fff' }} onClick={() => setIdx((idx + 1) % recap.moments.length)}>Next ›</button></div>
    </div>
  );
}

function StoryViewer({ story, stories, user, profile, db, U, onClose, showToast }) {
  const [idx, setIdx] = useState(() => Math.max(0, stories.findIndex(s => s.id === story.id)));
  const [progress, setProgress] = useState(0);
  const cur = stories[idx] || story;
  useEffect(() => {
    setProgress(0);
    const t = setInterval(() => { setProgress(p => { if (p >= 100) { clearInterval(t); if (idx < stories.length - 1) setIdx(idx + 1); else onClose(); return 100; } return p + 2; }); }, 100);
    return () => clearInterval(t);
  }, [idx, stories.length, onClose]);
  if (!cur) return null;
  const u = U(cur.userId);
  return (
    <div className="story-viewer fade-in">
      <div className="progress">{stories.map((_, i) => (<i key={i}><b style={{ width: i < idx ? '100%' : i === idx ? progress + '%' : '0%' }} /></i>))}</div>
      <div className="topbar" style={{ background: 'transparent' }}>
        <div className="row"><div className="av sm">{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>@{u.username}</b><div className="small">{timeAgo(cur.createdAt)}</div></div></div>
        <button className="iconbtn" onClick={onClose}>✕</button>
      </div>
      <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }} onClick={() => { if (idx < stories.length - 1) setIdx(idx + 1); else onClose(); }}>
        <DualMedia item={cur} style={{ width: '100%', height: '100%', aspectRatio: 'auto' }} />
      </div>
      <div style={{ position: 'absolute', bottom: 20, left: 14, right: 14, zIndex: 10, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div><b>@{u.username}</b><p style={{ marginTop: 4 }}>{cur.caption}</p><div className="small">{timeAgo(cur.createdAt)} • 📷 Captured Live</div></div>
        <ReactionBar postId={cur.id} post={cur} user={user} profile={profile} db={db} collection="stories" />
      </div>
      <div style={{ position: 'absolute', top: '50%', left: 8, transform: 'translateY(-50%)', zIndex: 10 }}><button className="iconbtn" onClick={(e) => { e.stopPropagation(); if (idx > 0) setIdx(idx - 1); }}>‹</button></div>
      <div style={{ position: 'absolute', top: '50%', right: 8, transform: 'translateY(-50%)', zIndex: 10 }}><button className="iconbtn" onClick={(e) => { e.stopPropagation(); if (idx < stories.length - 1) setIdx(idx + 1); else onClose(); }}>›</button></div>
    </div>
  );
}

function HomeTab({ user, profile, posts, stories, U, db, showToast, setTab, onOpenMenu, pinnedIds, onOpenStory, onCapture }) {
  const [feed, setFeed] = useState('Friends');
  const [search, setSearch] = useState('');
  const myPostToday = posts.some(p => p.userId === user.uid && dateKeyOf(p.createdAt) === dateKeyOf(new Date().toISOString()));
  const filtered = posts.filter(p => {
    if (feed === 'Friends') return true;
    if (feed === 'Discovery') return true;
    return true;
  }).filter(p => !search || (p.caption || '').toLowerCase().includes(search.toLowerCase()) || (U(p.userId).username || '').toLowerCase().includes(search.toLowerCase()));
  const myStories = stories.filter(s => s.userId === user.uid);
  const otherStories = stories.filter(s => s.userId !== user.uid);
  return (
    <div className="fade-in">
      <div className="topbar"><b className="bereal-logo">RAWLY<span>.</span></b><div className="bereal-tabs"><button className={feed === 'Friends' ? 'on' : ''} onClick={() => setFeed('Friends')}>Friends</button><button className={feed === 'Discovery' ? 'on' : ''} onClick={() => setFeed('Discovery')}>Discovery</button></div><button className="iconbtn" onClick={() => setTab('friends')}>👥</button></div>

      <div className="stories">
        <div className="story-item" onClick={() => onCapture('story')}>
          <div className="ring" style={{ background: '#333' }}><div className="av" style={{ position: 'relative' }}>{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'U')[0]}<span className="story-plus">+</span></div></div>
          <span>Your Story</span>
        </div>
        {otherStories.map(st => { const u = U(st.userId); return (<div key={st.id} className="story-item" onClick={() => onOpenStory(st)}><div className="ring"><div className="av">{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div></div><span>{u.username}</span></div>); })}
      </div>

      {!myPostToday && (
        <div className="card" style={{ margin: '0 14px 12px', background: '#FFC247', color: '#111', textAlign: 'center' }}>
          <b>⚡ Time to Be Real!</b><p style={{ fontSize: 13, marginTop: 4 }}>Post cheste ne friends posts chudagalavu.</p>
          <button className="pill" style={{ marginTop: 10, background: '#111', color: '#fff' }} onClick={() => onCapture('photo')}>📷 Post Now</button>
        </div>
      )}

      <div style={{ padding: '0 14px 10px', display: 'flex', gap: 8 }}><input placeholder="Search posts..." value={search} onChange={e => setSearch(e.target.value)} style={{ margin: 0 }} /><button className="pill" onClick={() => setTab('friends')}>Friends</button></div>

      <div className="chiprow">{['All', 'Photos', 'Clips'].map(f => (<button key={f} className="chip" onClick={() => { if (f === 'Clips') setTab('clips'); }}>{f}</button>))}</div>

      {filtered.length === 0 ? (
        <div className="center" style={{ paddingTop: 40 }}><div style={{ fontSize: 52 }}>📷</div><h3 style={{ marginTop: 10 }}>No Posts Yet</h3><p className="small">First RAWLY moment nuvve post chey!</p><button className="pill" style={{ marginTop: 14, background: '#FFC247', color: '#111' }} onClick={() => onCapture('photo')}>Post Your First RAWLY</button></div>
      ) : filtered.map(p => (<PostCard key={p.id} p={p} user={user} profile={profile} U={U} db={db} showToast={showToast} posts={posts} onOpenMenu={() => onOpenMenu(p)} pinnedIds={pinnedIds} />))}
    </div>
  );
}

async function exportRecapVideo(moments, opts, onProgress) {
  if (!moments || moments.length === 0) throw new Error('No moments');
  const { title = 'My RAWLY Day', durationPer = 3 } = opts || {};
  const c = document.createElement('canvas'); c.width = 720; c.height = 1280;
  const ctx = c.getContext('2d');
  const stream = c.captureStream(30);
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : MediaRecorder.isTypeSupported('video/mp4') ? 'video/mp4' : '';
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 4000000 } : { videoBitsPerSecond: 4000000 });
  const chunks = [];
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise(res => { rec.onstop = () => res(new Blob(chunks, { type: mime || 'video/webm' })); });
  const loadMedia = (m) => new Promise(res => {
    if (isImgUrl(m.media)) { const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null); img.src = m.media; }
    else if (isVidUrl(m.media)) { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.oncanplay = () => res(v); v.onerror = () => res(null); v.src = m.media; }
    else res(null);
  });
  const drawFrame = async (m, elapsed) => {
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, c.width, c.height);
    const media = await loadMedia(m);
    if (media) {
      if (media.tagName === 'VIDEO') { try { await media.play(); media.currentTime = elapsed % (media.duration || 1); } catch (e) {} }
      const mw = media.videoWidth || media.width || 720;
      const mh = media.videoHeight || media.height || 1280;
      const scale = Math.max(c.width / mw, c.height / mh);
      const w = mw * scale; const h = mh * scale;
      ctx.drawImage(media, (c.width - w) / 2, (c.height - h) / 2, w, h);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, c.height - 120, c.width, 120);
    ctx.fillStyle = '#FFC247'; ctx.font = 'bold 48px system-ui'; ctx.textAlign = 'left';
    ctx.fillText('RAWLY', 24, c.height - 70);
    ctx.fillStyle = '#fff'; ctx.font = '28px system-ui';
    ctx.fillText((m.caption || 'My RAWLY moment').slice(0, 32), 24, c.height - 30);
    ctx.fillStyle = '#ccc'; ctx.font = '20px system-ui';
    ctx.fillText(title, 24, 40);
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

// ============ PART 8 / 8 — App Root + Recap Export + CSS ============

// --- Recap Video Export ---
async function exportRecapVideo(moments, dateKey) {
  if (!moments || moments.length === 0) return null;
  const c = document.createElement('canvas'); c.width = 720; c.height = 1280;
  const ctx = c.getContext('2d');
  const stream = c.captureStream(30);
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : '';
  const chunks = [];
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise(res => { rec.onstop = () => { const blob = new Blob(chunks, { type: mime || 'video/webm' }); res(URL.createObjectURL(blob)); }; });
  rec.start();
  const loadImg = (src) => new Promise(r => { if (!src) return r(null); const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => r(im); im.onerror = () => r(null); im.src = src; });
  for (let i = 0; i < moments.length; i++) {
    const m = moments[i];
    const img = await loadImg(isVidUrl(m.media) ? '' : m.media);
    const start = Date.now();
    while (Date.now() - start < 1200) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 720, 1280);
      if (img) { const sc = Math.max(720 / img.width, 1280 / img.height); const w = img.width * sc, h = img.height * sc; ctx.drawImage(img, (720 - w) / 2, (1280 - h) / 2, w, h); }
      else { ctx.fillStyle = '#fff'; ctx.font = 'bold 40px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('RAWLY', 360, 600); }
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 1080, 720, 200);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 28px Inter, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText((m.caption || 'My RAWLY moment').slice(0, 32), 30, 1140);
      ctx.font = '20px Inter, sans-serif'; ctx.fillText('RAWLY • ' + dateKey, 30, 1180);
      await new Promise(r => setTimeout(r, 33));
    }
  }
  rec.stop();
  return await done;
}

// --- Main App ---
function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('home');
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [friends, setFriends] = useState([]);
  const [toast, setToast] = useState(null);
  const [captureMode, setCaptureMode] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [postMenu, setPostMenu] = useState(null);
  const [pinnedIds, setPinnedIds] = useState([]);
  const [recapView, setRecapView] = useState(null);
  const [exportState, setExportState] = useState({ url: null, loading: false });
  const [authMode, setAuthMode] = useState('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPass, setAuthPass] = useState('');
  const [authName, setAuthName] = useState('');
  const [authUsername, setAuthUsername] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const showToast = (title, sub) => { setToast({ title, sub }); setTimeout(() => setToast(null), 2600); };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u); setLoading(false);
      if (u) {
        const snap = await get(ref(db, `users/${u.uid}`));
        if (snap.exists()) setProfile({ id: u.uid, ...snap.val() });
        else {
          const name = u.displayName || u.email.split('@')[0];
          const username = name.toLowerCase().replace(/[^a-z0-9]/g, '') + Math.floor(Math.random() * 99);
          const p = { name, username, email: u.email, photo: u.photoURL || '', bio: 'Catching the unfiltered bits.', createdAt: new Date().toISOString() };
          await set(ref(db, `users/${u.uid}`), p); setProfile({ id: u.uid, ...p });
        }
      } else { setProfile(null); }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) return;
    const off1 = onValue(ref(db, 'posts'), s => { const v = s.val() || {}; const arr = Object.entries(v).map(([id, p]) => ({ id, ...p })); arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); setPosts(arr); });
    const off2 = onValue(ref(db, 'stories'), s => { const v = s.val() || {}; const arr = Object.entries(v).map(([id, p]) => ({ id, ...p })).filter(x => !x.expiresAt || x.expiresAt > Date.now()); arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); setStories(arr); });
    const off3 = onValue(ref(db, 'users'), s => { const v = s.val() || {}; setAllUsers(Object.entries(v).map(([id, u]) => ({ id, uid: id, ...u }))); });
    const off4 = onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {}; const all = Object.entries(v).map(([id, r]) => ({ id, ...r }));
      const acc = all.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid));
      setFriends(acc.map(r => r.fromId === user.uid ? r.toId : r.fromId));
    });
    const off5 = onValue(ref(db, `users/${user.uid}/pinnedPosts`), s => setPinnedIds(Object.keys(s.val() || {})));
    return () => { off1(); off2(); off3(); off4(); off5(); };
  }, [user]);

  const U = (id) => allUsers.find(u => u.id === id || u.uid === id) || { name: 'User', username: 'user', photo: '' };
  const getRecapFor = (uid, dateKey) => ({ moments: posts.filter(p => p.userId === uid && new Date(p.createdAt).toISOString().slice(0, 10) === dateKey), dateKey });
  const getAllRecapDates = (uid) => [...new Set(posts.filter(p => p.userId === uid).map(p => new Date(p.createdAt).toISOString().slice(0, 10)))].sort().reverse();
  const formatRecapDate = (d) => { const dt = new Date(d + 'T00:00:00'); const today = new Date().toISOString().slice(0, 10); const yest = new Date(Date.now() - 86400000).toISOString().slice(0, 10); return { label: d === today ? 'Today' : d === yest ? 'Yesterday' : dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }), tag: d === today ? 'Today' : '' }; };
  const handleExport = async (moments, dateKey) => { setExportState({ url: null, loading: true }); try { const url = await exportRecapVideo(moments, dateKey); setExportState({ url, loading: false }); if (url) showToast('Recap Exported!', 'Video ready — download chesko'); } catch (e) { setExportState({ url: null, loading: false }); showToast('Export failed', e.message); } };

  const doAuth = async () => {
    setAuthError(''); setAuthLoading(true);
    try {
      if (authMode === 'signup') {
        if (!authName.trim() || !authUsername.trim()) throw new Error('Name + Username ivvu');
        const uname = authUsername.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!uname) throw new Error('Valid username ivvu');
        const snap = await get(ref(db, 'users')); const users = snap.val() || {};
        if (Object.values(users).some(u => u.username === uname)) throw new Error('Username already taken');
        const cred = await createUserWithEmailAndPassword(auth, authEmail.trim(), authPass);
        await set(ref(db, `users/${cred.user.uid}`), { name: authName.trim(), username: uname, email: authEmail.trim(), photo: '', bio: 'Catching the unfiltered bits.', createdAt: new Date().toISOString() });
      } else { await signInWithEmailAndPassword(auth, authEmail.trim(), authPass); }
    } catch (e) { setAuthError(e.message.replace('Firebase: ', '')); } finally { setAuthLoading(false); }
  };

  if (loading) return <div className="center" style={{ minHeight: '100vh' }}><h1>RAWLY<span style={{ color: '#FFC247' }}>.</span></h1><p className="small">Loading...</p></div>;

  if (!user) {
    return (
      <div className="auth-wrap fade-in">
        <h1 style={{ fontSize: 52, fontWeight: 900, letterSpacing: -1 }}>RAWLY<span style={{ color: '#FFC247' }}>.</span></h1>
        <p style={{ color: '#aaa', marginTop: -8 }}>Real. Raw. Unfiltered.</p>
        <div className="card" style={{ marginTop: 20 }}>
          <div className="seg2">{['login', 'signup'].map(m => <button key={m} className={authMode === m ? 'on' : ''} onClick={() => { setAuthMode(m); setAuthError(''); }}>{m === 'login' ? 'Log In' : 'Sign Up'}</button>)}</div>
          {authMode === 'signup' && (<><input placeholder="Full Name" value={authName} onChange={e => setAuthName(e.target.value)} /><input placeholder="Username (lowercase, no spaces)" value={authUsername} onChange={e => setAuthUsername(e.target.value)} /></>)}
          <input placeholder="Email" type="email" value={authEmail} onChange={e => setAuthEmail(e.target.value)} />
          <input placeholder="Password (min 6)" type="password" value={authPass} onChange={e => setAuthPass(e.target.value)} />
          {authError && <p style={{ color: '#ff5a5a', fontSize: 13, marginTop: 8 }}>{authError}</p>}
          <button className="pill large" style={{ width: '100%', background: '#FFC247', color: '#111', marginTop: 12 }} onClick={doAuth} disabled={authLoading}>{authLoading ? 'Please wait...' : authMode === 'signup' ? 'Create Account' : 'Log In'}</button>
          <button className="pill large" style={{ width: '100%', background: '#1c1c1e', color: '#fff', marginTop: 8 }} onClick={async () => { try { await signInWithPopup(auth, new GoogleAuthProvider()); } catch (e) { setAuthError(e.message); } }}>Continue with Google</button>
        </div>
        <p className="small center" style={{ marginTop: 14 }}>BeReal style — Dual Camera • RealMoji • Recap • Chat</p>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <div className="app">
        {tab === 'home' && <HomeTab user={user} profile={profile} posts={posts} stories={stories} U={U} db={db} showToast={showToast} setTab={setTab} onOpenMenu={(p) => setPostMenu(p)} onOpenSettings={() => setSettingsOpen(true)} pinnedIds={pinnedIds} friends={friends} />}
        {tab === 'clips' && <ClipsTab user={user} profile={profile} posts={posts} U={U} db={db} showToast={showToast} setTab={setTab} />}
        {tab === 'capture' && <CaptureTab setTab={setTab} showToast={showToast} db={db} user={user} profile={profile} startMode={captureMode} onModeUsed={() => setCaptureMode(null)} />}
        {tab === 'chat' && <ChatTab user={user} profile={profile} allUsers={allUsers} friends={friends} db={db} />}
        {tab === 'friends' && <FriendsTab user={user} profile={profile} allUsers={allUsers} showToast={showToast} db={db} setTab={setTab} />}
        {tab === 'profile' && <ProfileTab user={user} profile={profile} friends={friends} posts={posts} stories={stories} showToast={showToast} db={db} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={handleExport} exportState={exportState} onOpenSettings={() => setSettingsOpen(true)} allUsers={allUsers} pinnedIds={pinnedIds} />}

        {tab !== 'capture' && (
          <nav className="bottomnav">
            <button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}>🏠<span>Home</span></button>
            <button className={tab === 'clips' ? 'on' : ''} onClick={() => setTab('clips')}>🎬<span>Clips</span></button>
            <button className="center-btn" onClick={() => setTab('capture')}>＋</button>
            <button className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}>💬<span>Chat</span></button>
            <button className={tab === 'profile' ? 'on' : ''} onClick={() => setTab('profile')}>👤<span>Profile</span></button>
          </nav>
        )}

        {postMenu && <PostMenuSheet post={postMenu} user={user} profile={profile} db={db} onClose={() => setPostMenu(null)} showToast={showToast} pinnedIds={pinnedIds} />}
        {settingsOpen && <SettingsSheet user={user} profile={profile} db={db} onClose={() => setSettingsOpen(false)} showToast={showToast} />}
        {recapView && <RecapView recap={getRecapFor(recapView.userId, recapView.dateKey)} formatRecapDate={formatRecapDate} onClose={() => setRecapView(null)} onExport={handleExport} exportState={exportState} U={U} />}
        {toast && <div className="toast"><b>{toast.title}</b><span>{toast.sub}</span></div>}
      </div>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
