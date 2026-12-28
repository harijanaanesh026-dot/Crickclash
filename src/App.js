// ============ PART 1 / 8 — App.js ============
import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, push, set, update, remove, get } from 'firebase/database';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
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

const MUSIC_CATEGORIES = ['All', 'Telugu', 'Hindi', 'English', 'Trending', 'Chill'];
const MUSIC_TRACKS = [
  { id: 'none', name: 'No Music', artist: '', cat: 'All', url: '' },
  { id: 'm1', name: 'Chuttamalle', artist: 'Devara', cat: 'Telugu', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 'm2', name: 'Fear Song', artist: 'Devara', cat: 'Telugu', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 'm3', name: 'Aradhya', artist: 'Kushi', cat: 'Telugu', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
  { id: 'm4', name: 'Tum Se Hi', artist: 'Jab We Met', cat: 'Hindi', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
  { id: 'm5', name: 'Kesariya', artist: 'Brahmastra', cat: 'Hindi', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3' },
  { id: 'm6', name: 'Calm Down', artist: 'Rema', cat: 'English', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3' },
  { id: 'm7', name: 'Trending Beat', artist: 'Rawly', cat: 'Trending', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3' },
  { id: 'm8', name: 'Chill Vibes', artist: 'Rawly', cat: 'Chill', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3' },
];

// ---------- HELPERS — anni parts ki kavali ----------
const safeUid = (u) => u?.uid || u?.id || 'unknown';
const safeName = (p) => p?.username || p?.name || 'user';
const isImgUrl = (url) => typeof url === 'string' && (url.startsWith('data:image') || /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(url));
const isVidUrl = (url) => typeof url === 'string' && (url.startsWith('data:video') || /\.(mp4|webm|mov)(\?|$)/i.test(url));
const isDataUrl = (url) => typeof url === 'string' && url.startsWith('data:');
const hue = (h) => `hsl(${h || 20} 55% 42%)`;

function timeAgo(ts) {
  if (!ts) return 'now';
  const diff = Date.now() - new Date(ts).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'now';
  if (m < 60) return m + 'm';
  const h = Math.floor(m / 60);
  if (h < 24) return h + 'h';
  return Math.floor(h / 24) + 'd';
}

// WISH: Share — Google user peru + uid tho link
const getShareLink = (target, user, profile) => {
  const base = window.location.origin + window.location.pathname;
  const id = target?.id || 'home';
  const by = safeName(profile);
  const type = target?.type || 'post';
  return `${base}?post=${id}&type=${type}&sharedBy=${by}&uid=${safeUid(user)}`;
};
const shareToSocial = (platform, link, text) => {
  const t = encodeURIComponent(text || 'Check this on RAWLY');
  const u = encodeURIComponent(link);
  if (platform === 'whatsapp') return `https://wa.me/?text=${t}%20${u}`;
  if (platform === 'telegram') return `https://t.me/share/url?url=${u}&text=${t}`;
  if (platform === 'twitter') return `https://twitter.com/intent/tweet?text=${t}&url=${u}`;
  if (platform === 'instagram') return null; // Instagram ki direct share link ledhu — Copy Link + More use avthundi
  return link;
};

function DualMedia({ item, videoRef, muted, style }) {
  if (!item) return null;
  const media = item.media || '';
  const front = item.frontMedia || '';
  const isV = isVidUrl(media);
  const isFv = isVidUrl(front);
  return (
    <div className="media" style={style}>
      {isV ? (
        <video ref={videoRef} src={media} autoPlay loop playsInline muted={muted !== false} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : media ? (
        <img src={media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <div style={{ width: '100%', height: '100%', background: '#1c1c1e', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>No Media</div>
      )}
      {front && (
        <div className="dual-front">
          {isFv ? <video src={front} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={front} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
        </div>
      )}
    </div>
  );
}

// WISH: CommentsCount — posts + stories rendu
function CommentsCount({ postId, db, collection = 'posts' }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    // comments anni `comments/{postId}` lo ne untayi — collection tho సంబంధం లేదు
    return onValue(ref(db, `comments/${postId}`), s => {
      const v = s.val() || {};
      let c = 0;
      Object.values(v).forEach(cm => { c += 1 + (cm.replies ? Object.keys(cm.replies).length : 0); });
      setCount(c);
    });
  }, [postId, db]);
  return <span>{count}</span>;
}

// WISH: NestedComments — Comment Like + Reply + Delete
function NestedComments({ postId, user, profile, db, collection = 'posts' }) {
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    return onValue(ref(db, `comments/${postId}`), s => {
      const v = s.val() || {};
      const arr = Object.entries(v).map(([id, c]) => ({ id, ...c }));
      arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setComments(arr);
    });
  }, [postId, db]);

  const addComment = async () => {
    if (!text.trim()) return;
    await push(ref(db, `comments/${postId}`), {
      userId: safeUid(user), username: safeName(profile), photo: profile?.photo || '',
      text: text.trim(), createdAt: new Date().toISOString(), likes: {}
    });
    setText('');
  };
  const addReply = async (cid) => {
    if (!replyText.trim()) return;
    await push(ref(db, `comments/${postId}/${cid}/replies`), {
      userId: safeUid(user), username: safeName(profile), photo: profile?.photo || '',
      text: replyText.trim(), createdAt: new Date().toISOString()
    });
    setReplyText(''); setReplyTo(null);
  };
  const likeComment = async (c) => {
    const likes = c.likes || {};
    if (likes[safeUid(user)]) await remove(ref(db, `comments/${postId}/${c.id}/likes/${safeUid(user)}`));
    else await set(ref(db, `comments/${postId}/${c.id}/likes/${safeUid(user)}`), true);
  };
  const deleteComment = async (c) => {
    if (window.confirm('Delete comment?')) await remove(ref(db, `comments/${postId}/${c.id}`));
  };

  return (
    <div className="nested-wrap">
      <div style={{ display: 'flex', gap: 8 }}>
        <input placeholder="Add a comment..." value={text} onChange={e => setText(e.target.value)} style={{ marginTop: 0 }} onKeyDown={e => e.key === 'Enter' && addComment()} />
        <button className="pill" onClick={addComment}>Post</button>
      </div>
      {comments.length === 0 && <p className="small" style={{ marginTop: 10 }}>No comments yet — first nuvve chey!</p>}
      {comments.map(c => {
        const likeCount = c.likes ? Object.keys(c.likes).length : 0;
        const liked = c.likes && c.likes[safeUid(user)];
        return (
          <div key={c.id} className="nested-item">
            <div className="row">
              <div className="av sm" style={{ background: '#1c1c1e' }}>{c.photo ? <img src={c.photo} alt="" /> : (c.username || 'U')[0]}</div>
              <b style={{ fontSize: 14 }}>@{c.username}</b>
              <span className="small">{timeAgo(c.createdAt)}</span>
              {c.userId === safeUid(user) && <button className="comment-like" onClick={() => deleteComment(c)} style={{ marginLeft: 'auto' }}>🗑️</button>}
            </div>
            <p style={{ fontSize: 14, marginTop: 4, marginLeft: 44 }}>{c.text}</p>
            <div style={{ display: 'flex', gap: 12, marginLeft: 44, marginTop: 4 }}>
              <button className={`comment-like ${liked ? 'liked' : ''}`} onClick={() => likeComment(c)}>❤️ {likeCount}</button>
              <button className="reply-btn" style={{ margin: 0 }} onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>Reply</button>
            </div>
            {replyTo === c.id && (
              <div style={{ display: 'flex', gap: 6, marginTop: 6, marginLeft: 44 }}>
                <input placeholder="Reply..." value={replyText} onChange={e => setReplyText(e.target.value)} style={{ marginTop: 0 }} onKeyDown={e => e.key === 'Enter' && addReply(c.id)} />
                <button className="pill" onClick={() => addReply(c.id)}>Send</button>
              </div>
            )}
            {c.replies && Object.entries(c.replies).map(([rid, r]) => (
              <div key={rid} className="nested-reply"><b style={{ fontSize: 13 }}>@{r.username}</b><p style={{ fontSize: 13 }}>{r.text}</p></div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function UserProfileSheet({ userId, U, posts, onClose, user, profile, showToast }) {
  const u = U(userId);
  const myPosts = posts.filter(p => p.userId === userId);
  const [showShare, setShowShare] = useState(false);
  if (showShare) return <ShareSheet post={{ id: userId, caption: `${u.name} (@${u.username}) on RAWLY`, media: u.photo || '', type: 'profile' }} user={user} profile={profile} db={db} onClose={() => setShowShare(false)} showToast={showToast} />;
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="center">
          <div className="av lg" style={{ background: '#1c1c1e', margin: '0 auto' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
          <h2 style={{ marginTop: 10 }}>{u.name}</h2>
          <p className="small">@{u.username}</p>
          <p style={{ marginTop: 8 }}>{u.bio || 'Catching the unfiltered bits.'}</p>
          <p className="small" style={{ marginTop: 8 }}>{myPosts.length} Posts</p>
          <button className="pill" style={{ marginTop: 12, background: '#ffc247', color: '#111' }} onClick={() => setShowShare(true)}>Share Profile ↗</button>
        </div>
        <div className="grid3" style={{ marginTop: 12 }}>
          {myPosts.slice(0, 9).map(p => (
            <div key={p.id} className="cell"><DualMedia item={p} style={{ width: '100%', height: '100%', aspectRatio: 'auto', borderRadius: 0 }} /></div>
          ))}
        </div>
        <button className="pill" style={{ width: '100%', marginTop: 14, background: '#1c1c1e', color: '#fff' }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

// ---------- App — Start ----------
function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('home');
  const [toast, setToast] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [captureMode, setCaptureMode] = useState(null);
  const [storyView, setStoryView] = useState(null);
  const [recapView, setRecapView] = useState(null);
  const [exportState, setExportState] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [showBeRealTime, setShowBeRealTime] = useState(false);
  const [postMenu, setPostMenu] = useState(null);
  const [pinnedIds, setPinnedIds] = useState([]);

  const showToast = (title, sub) => {
    setToast({ title, sub });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const snap = await get(ref(db, `users/${u.uid}`));
        if (!snap.exists()) {
          const username = (u.displayName || 'user').toLowerCase().replace(/[^a-z0-9]/g, '') + Math.floor(Math.random() * 99);
          await set(ref(db, `users/${u.uid}`), { name: u.displayName || 'User', username, email: u.email || '', photo: u.photoURL || '', bio: 'Catching the unfiltered bits.', createdAt: new Date().toISOString(), isPublic: true });
        }
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) return;
    return onValue(ref(db, `users/${user.uid}`), s => setProfile(s.val()));
  }, [user]);

  useEffect(() => { return onValue(ref(db, 'users'), s => { const v = s.val() || {}; setAllUsers(Object.entries(v).map(([id, u]) => ({ id, uid: id, ...u }))); }); }, []);
  useEffect(() => { return onValue(ref(db, 'posts'), s => { const v = s.val() || {}; const arr = Object.entries(v).map(([id, p]) => ({ id, ...p })); arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); setPosts(arr); }); }, []);
  useEffect(() => { return onValue(ref(db, 'stories'), s => { const v = s.val() || {}; const arr = Object.entries(v).map(([id, st]) => ({ id, ...st })).filter(st => !st.expiresAt || st.expiresAt > Date.now()); arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); setStories(arr); }); }, []);
  useEffect(() => {
    if (!user) return;
    return onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      const all = Object.entries(v).map(([id, r]) => ({ id, ...r }));
      const acc = all.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid));
      setFriends(acc.map(r => (r.fromId === user.uid ? r.toId : r.fromId)));
    });
  }, [user]);
  useEffect(() => {
    if (!user) return;
    return onValue(ref(db, `users/${user.uid}/pinned`), s => setPinnedIds(Object.keys(s.val() || {})));
  }, [user]);

  const U = (id) => allUsers.find(u => u.id === id || u.uid === id) || { name: 'User', username: 'user', photo: '' };
  const getRecapFor = (uid, dateKey) => {
    const moments = [...posts, ...stories].filter(m => m.userId === uid && m.createdAt && m.createdAt.startsWith(dateKey));
    moments.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    return { dateKey, moments };
  };
  const getAllRecapDates = (uid) => {
    const setD = new Set();
    [...posts, ...stories].forEach(m => { if (m.userId === uid && m.createdAt) setD.add(m.createdAt.slice(0, 10)); });
    return [...setD].sort().reverse();
  };
  const formatRecapDate = (key) => {
    const d = new Date(key + 'T00:00:00');
    const today = new Date(); const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const y = new Date(); y.setDate(y.getDate() - 1);
    const yKey = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
    return { label: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }), tag: key === todayKey ? 'Today' : key === yKey ? 'Yesterday' : '' };
  };
  const handleExportRecap = async (moments, dateKey) => {
    if (!moments?.length) { showToast('No moments', 'Post chesi try chey'); return; }
    setExporting(true);
    try {
      const blob = await exportRecapVideo(moments, { title: 'My RAWLY Day - ' + dateKey }, () => {});
      const url = URL.createObjectURL(blob);
      setExportState({ url, dateKey });
      showToast('Recap Ready!', 'Video kindha undhi - Download chesko');
    } catch (e) { window.alert('Export Fail: ' + e.message); } finally { setExporting(false); }
  };
  // ... Part 2 lo continue — App return + BottomNav + HomeTab + Settings + StoryViewer

  // ============ PART 2 / 8 — App Return + BottomNav + Home + Story ============

function BottomNav({ tab, setTab, setCaptureMode }) {
  const tabs = [
    { id: 'home', label: 'Home', icon: '⌂' },
    { id: 'clips', label: 'Clips', icon: '▶' },
    { id: 'capture', label: 'Capture', icon: '◎' },
    { id: 'chat', label: 'Chat', icon: '💬' },
    { id: 'profile', label: 'Profile', icon: '○' },
  ];
  return (
    <div className="bnav-new">
      {tabs.map(t => (
        <button key={t.id} className={tab === t.id ? 'bnav-item on' : 'bnav-item'}
          onClick={() => { setTab(t.id); if (t.id === 'capture') setCaptureMode(null); }}>
          <span className="bnav-icon" style={{ fontSize: t.id === 'capture' ? 26 : 22 }}>{t.icon}</span>
          <span className="bnav-label">{t.label}</span>
        </button>
      ))}
    </div>
  );
}

// App() — Part 1 lo start ayyindi, ikkada continue — App() lopala ee return ni pettu
// NOTE: Part 1 lo App() lo state + useEffect lu unnai, ikkada return part matrame

function AppReturn({ loading, user, tab, setTab, toast, setToast, showToast, posts, stories, profile, db, U, setCaptureMode, captureMode, setShowNotif, setStoryView, setRecapView, setPostMenu, postMenu, showSettings, setShowSettings, showNotif, storyView, recapView, exportState, exporting, showBeRealTime, setShowBeRealTime, friends, allUsers, getRecapFor, getAllRecapDates, formatRecapDate, handleExportRecap, pinnedIds }) {
  if (loading) {
    return (
      <div className="app splash">
        <div style={{ fontSize: 64 }}>⚡</div>
        <div className="logo-letters">RAWLY.</div>
        <p className="splash-sub">Loading your real moments...</p>
      </div>
    );
  }
  if (!user) {
    return (
      <div className="app">
        <div className="login">
          <div style={{ fontSize: 64 }}>⚡</div>
          <div className="tagline" style={{ marginTop: 20 }}>RAWLY.</div>
          <p style={{ marginTop: 10, color: '#a1a1a1', lineHeight: 1.5 }}>BeReal la — Real Moments.<br />No Filters. No Fake.</p>
          <button className="pill large" style={{ width: '100%', marginTop: 26 }} onClick={async () => { try { await signInWithPopup(auth, googleProvider); } catch (e) { window.alert('Login Fail: ' + e.message); } }}>Continue with Google</button>
          <p className="small" style={{ marginTop: 16 }}>Login ayyaka nee moments anni Firebase lo save avthayi.</p>
        </div>
      </div>
    );
  }
  return (
    <div className="app">
      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          <span style={{ fontSize: 22 }}>⚡</span>
          <div><b>{toast.title}</b><div className="small">{toast.sub}</div></div>
        </div>
      )}

      {tab === 'home' && <HomeTab posts={posts} stories={stories} U={U} user={user} profile={profile} db={db} showToast={showToast} setTab={setTab} setCaptureMode={setCaptureMode} setStoryView={setStoryView} setShowNotif={setShowNotif} onOpenMenu={(p) => setPostMenu(p)} pinnedIds={pinnedIds} setRecapView={setRecapView} />}
      {tab === 'clips' && <ClipsTab user={user} profile={profile} posts={posts} U={U} db={db} showToast={showToast} setTab={setTab} />}
      {tab === 'capture' && <CaptureTab setTab={setTab} showToast={showToast} db={db} user={user} profile={profile} startMode={captureMode} onModeUsed={() => setCaptureMode(null)} />}
      {tab === 'chat' && <ChatTab user={user} profile={profile} allUsers={allUsers} friends={friends} db={db} />}
      {tab === 'profile' && <ProfileTab user={user} profile={profile} friends={friends} posts={posts} stories={stories} showToast={showToast} db={db} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={handleExportRecap} exportState={exportState} onOpenSettings={() => setShowSettings(true)} allUsers={allUsers} pinnedIds={pinnedIds} />}
      {tab === 'discover' && <DiscoverTab posts={posts} U={U} user={user} profile={profile} db={db} showToast={showToast} setTab={setTab} />}
      {tab === 'friends' && <FriendsTab user={user} profile={profile} allUsers={allUsers} showToast={showToast} db={db} setTab={setTab} />}

      <BottomNav tab={tab} setTab={setTab} setCaptureMode={setCaptureMode} />

      {showSettings && <SettingsSheet user={user} profile={profile} db={db} onClose={() => setShowSettings(false)} showToast={showToast} setTab={setTab} />}
      {showNotif && <NotificationSheet user={user} db={db} allUsers={allUsers} onClose={() => setShowNotif(false)} />}
      {storyView && <StoryViewer story={storyView} stories={stories} U={U} onClose={() => setStoryView(null)} user={user} profile={profile} db={db} showToast={showToast} />}
      {recapView && <RecapViewer recapView={recapView} onClose={() => setRecapView(null)} getRecapFor={getRecapFor} posts={posts} stories={stories} user={user} profile={profile} db={db} onExport={handleExportRecap} exportState={exportState} />}
      {postMenu && (
        <div className="backdrop" onClick={() => setPostMenu(null)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="handle" />
            <h3>Post Options</h3>
            <div className="set-list" style={{ marginTop: 12 }}>
              <div className="set-row" onClick={async () => { const isPinned = pinnedIds.includes(postMenu.id); if (isPinned) await remove(ref(db, `users/${user.uid}/pinned/${postMenu.id}`)); else await set(ref(db, `users/${user.uid}/pinned/${postMenu.id}`), true); setPostMenu(null); }}><b style={{ flex: 1 }}>{pinnedIds.includes(postMenu.id) ? 'Unpin Post 📌' : 'Pin to Profile 📌'}</b><span>›</span></div>
              {postMenu.userId === user.uid && <div className="set-row" onClick={async () => { if (window.confirm('Delete this Post?')) { await remove(ref(db, `posts/${postMenu.id}`)); } setPostMenu(null); }}><b style={{ flex: 1, color: '#ff5a5a' }}>Delete Post</b><span>›</span></div>}
              <div className="set-row" onClick={() => { setPostMenu(null); showToast('Reported', 'Team review chesthundi'); }}><b style={{ flex: 1 }}>Report</b><span>›</span></div>
            </div>
            <button className="pill" style={{ width: '100%', marginTop: 12, background: '#1c1c1e', color: '#fff' }} onClick={() => setPostMenu(null)}>Cancel</button>
          </div>
        </div>
      )}
      {showBeRealTime && (
        <div className="backdrop" onClick={() => setShowBeRealTime(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()} style={{ textAlign: 'center' }}>
            <div className="handle" />
            <div style={{ fontSize: 48 }}>⚡</div>
            <h2 style={{ marginTop: 8 }}>Time to be RAWLY!</h2>
            <p className="small" style={{ marginTop: 6 }}>2 min lo nee real moment capture chey!</p>
            <button className="pill large" style={{ width: '100%', marginTop: 14 }} onClick={() => { setShowBeRealTime(false); setTab('capture'); }}>Open Camera →</button>
          </div>
        </div>
      )}
      {exporting && <div className="toast"><b>Exporting Recap...</b><div className="small">Konchem wait chey</div></div>}
    </div>
  );
}

function HomeTab({ posts, stories, U, user, profile, db, showToast, setTab, setCaptureMode, setStoryView, setShowNotif, onOpenMenu, pinnedIds, setRecapView }) {
  const [seg, setSeg] = useState('My Friends');
  const [notifCount] = useState(2);
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const myTodayPosts = posts.filter(p => p.userId === user.uid && p.createdAt?.startsWith(todayKey));
  const myTodayStories = stories.filter(s => s.userId === user.uid && s.createdAt?.startsWith(todayKey));
  const myTodayCount = myTodayPosts.length + myTodayStories.length;
  const feed = [...posts].sort((a, b) => {
    const ap = pinnedIds.includes(a.id) ? 1 : 0; const bp = pinnedIds.includes(b.id) ? 1 : 0;
    if (ap !== bp) return bp - ap;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });
  return (
    <>
      <div className="topbar">
        <div className="bereal-logo">RAWLY<span>.</span></div>
        <div className="bereal-tabs">
          <button className={seg === 'My Friends' ? 'on' : ''} onClick={() => setSeg('My Friends')}>My Friends</button>
          <button className={seg === 'Discovery' ? 'on' : ''} onClick={() => { setSeg('Discovery'); setTab('discover'); }}>Discovery</button>
        </div>
        <button className="iconbtn" style={{ position: 'relative' }} onClick={() => setShowNotif(true)}>🔔{notifCount > 0 && <span style={{ position: 'absolute', top: 4, right: 4, background: '#ff3b30', color: '#fff', fontSize: 10, minWidth: 16, height: 16, borderRadius: 99, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{notifCount}</span>}</button>
      </div>
      <div className="stories">
        <div className="story-item" onClick={() => { setCaptureMode('story'); setTab('capture'); }}>
          <div className="ring"><div className="av">{profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'U')[0]}<span className="story-plus">+</span></div></div>
          <span>Your Story</span>
        </div>
        {stories.map(s => {
          const u = U(s.userId);
          return (
            <div key={s.id} className="story-item" onClick={() => setStoryView(s)}>
              <div className="ring"><div className="av">{s.media ? <img src={s.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (u.name || 'U')[0]}</div></div>
              <span>{u.username}</span>
            </div>
          );
        })}
      </div>
      {myTodayCount === 0 ? (
        <div className="card" style={{ margin: '6px 14px 14px', textAlign: 'center' }}>
          <div style={{ fontSize: 36 }}>⚡</div>
          <b>Time to be RAWLY!</b>
          <p className="small" style={{ marginTop: 6 }}>Inka today post cheyaledhu. Dual camera tho capture chey.</p>
          <button className="pill large" style={{ width: '100%', marginTop: 12 }} onClick={() => { setCaptureMode(null); setTab('capture'); }}>Post Your RAWLY →</button>
        </div>
      ) : (
        <div className="card" style={{ margin: '6px 14px 14px', textAlign: 'center' }}>
          <b>Today — {myTodayCount} RAWLY moment{myTodayCount > 1 ? 's' : ''} ✅</b>
          <p className="small" style={{ marginTop: 4 }}>Nee today moments anni save ayyayi.</p>
        </div>
      )}
      <div className="chiprow">
        <button className="chip on">All</button>
        <button className="chip" onClick={() => setTab('friends')}>Friends</button>
        <button className="chip" onClick={() => setTab('discover')}>Discover</button>
      </div>
      {feed.length === 0 ? (
        <div className="center" style={{ paddingTop: 30 }}>
          <div style={{ fontSize: 52 }}>📸</div>
          <h3 style={{ marginTop: 10 }}>No posts yet</h3>
          <p className="small">First RAWLY moment nuvve create chey!</p>
          <button className="pill large" style={{ width: '100%', marginTop: 14 }} onClick={() => setTab('capture')}>Capture First Moment</button>
        </div>
      ) : (
        feed.map(p => <PostCard key={p.id} p={p} user={user} profile={profile} U={U} db={db} showToast={showToast} posts={posts} onOpenMenu={() => onOpenMenu(p)} pinnedIds={pinnedIds} />)
      )}
    </>
  );
}

function SettingsSheet({ user, profile, db, onClose, showToast, setTab }) {
  const [notif, setNotif] = useState(true);
  const [dark, setDark] = useState(true);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <h3>Settings</h3>
        <div className="set-list" style={{ marginTop: 12 }}>
          <div className="set-row" onClick={() => setNotif(!notif)}><b style={{ flex: 1 }}>Notifications</b><button className={`toggle ${notif ? 'on' : ''}`} /></div>
          <div className="set-row" onClick={() => setDark(!dark)}><b style={{ flex: 1 }}>Dark Mode</b><button className={`toggle ${dark ? 'on' : ''}`} /></div>
          <div className="set-row" onClick={() => { onClose(); setTab('friends'); }}><b style={{ flex: 1 }}>Friends</b><span>›</span></div>
          <div className="set-row" onClick={() => { onClose(); setTab('discover'); }}><b style={{ flex: 1 }}>Discover</b><span>›</span></div>
          <div className="set-row" onClick={() => { showToast('Logged Out', 'Malli login chey'); signOut(auth); onClose(); }}><b style={{ flex: 1, color: '#ff5a5a' }}>Log Out</b><span>›</span></div>
        </div>
        <p className="small center" style={{ marginTop: 12 }}>RAWLY. v1.0 • Made for Real Moments</p>
        <button className="pill" style={{ width: '100%', marginTop: 12, background: '#1c1c1e', color: '#fff' }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

function NotificationSheet({ user, db, allUsers, onClose }) {
  const [notifs, setNotifs] = useState([]);
  useEffect(() => {
    return onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      const all = Object.entries(v).map(([id, r]) => ({ id, ...r }));
      setNotifs(all.filter(r => r.toId === user.uid).slice(0, 10));
    });
  }, [user.uid, db]);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <h3>Notifications</h3>
        {notifs.length === 0 ? <p className="small" style={{ marginTop: 10 }}>No notifications yet. Friend request vasthe ikkada vasthundi.</p> : notifs.map(n => (
          <div key={n.id} className="card row-between" style={{ marginTop: 8 }}><b>{n.fromUsername} sent friend request</b><span className="small">{timeAgo(n.createdAt)}</span></div>
        ))}
        <button className="pill" style={{ width: '100%', marginTop: 12, background: '#1c1c1e', color: '#fff' }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

function StoryViewer({ story, stories, U, onClose, user, profile, db, showToast }) {
  const [idx, setIdx] = useState(Math.max(0, stories.findIndex(s => s.id === story.id)));
  const cur = stories[idx] || story;
  const u = U(cur.userId);
  const [progress, setProgress] = useState(0);
  const [reply, setReply] = useState('');
  useEffect(() => { setProgress(0); const t = setInterval(() => { setProgress(p => { if (p >= 100) { clearInterval(t); return 100; } return p + 2; }); }, 100); return () => clearInterval(t); }, [idx]);
  useEffect(() => { if (progress >= 100) { if (idx < stories.length - 1) setIdx(idx + 1); else onClose(); } }, [progress, idx, stories.length, onClose]);
  const sendStoryReply = async () => {
    if (!reply.trim()) return;
    const chatId = [safeUid(user), cur.userId].sort().join('_');
    await push(ref(db, `chats/${chatId}/messages`), { from: safeUid(user), fromName: safeName(profile), text: reply.trim(), type: 'shared', sharedType: 'story', sharedId: cur.id, sharedMedia: cur.media || '', sharedFrontMedia: cur.frontMedia || '', sharedCaption: cur.caption || '', sharedBy: safeName(profile), createdAt: new Date().toISOString() });
    setReply(''); showToast('Reply Sent', 'Chat lo pampincha');
  };
  return (
    <div className="story-viewer">
      <div className="progress">{stories.map((_, i) => <i key={i}><b style={{ width: i < idx ? '100%' : i === idx ? progress + '%' : '0%' }} /></i>)}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 12px' }}>
        <div className="av sm">{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
        <b style={{ flex: 1 }}>{u.username} • {timeAgo(cur.createdAt)}</b>
        <button className="iconbtn" onClick={onClose}>X</button>
      </div>
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', background: '#000' }} onClick={(e) => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON') return; if (e.clientX < window.innerWidth / 2) setIdx(Math.max(0, idx - 1)); else setIdx(Math.min(stories.length - 1, idx + 1)); }}>
        {isVidUrl(cur.media) ? <video src={cur.media} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={cur.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
        {cur.frontMedia && <div style={{ position: 'absolute', top: 10, left: 10, width: 92, height: 122, borderRadius: 12, overflow: 'hidden', border: '2px solid #fff' }}><img src={cur.frontMedia} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div>}
        <div style={{ position: 'absolute', bottom: 16, left: 12, right: 12, zIndex: 5 }}><p>{cur.caption}</p></div>
      </div>
      <div style={{ padding: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
        <ReactionBar postId={cur.id} post={cur} user={user} profile={profile} db={db} side="left" collection="stories" />
        <input placeholder={`Reply to ${u.username}...`} value={reply} onChange={e => setReply(e.target.value)} style={{ marginTop: 0, flex: 1 }} onKeyDown={e => e.key === 'Enter' && sendStoryReply()} />
        <button className="pill" onClick={sendStoryReply}>Send</button>
      </div>
    </div>
  );
}

  // ============ PART 3 / 8 — Discover + Recap + ShareSheet (FULL) ============

function DiscoverTab({ posts, U, user, profile, db, showToast, setTab }) {
  const [seg, setSeg] = useState('For You');
  const [q, setQ] = useState('');
  const [selectedPost, setSelectedPost] = useState(null);
  const [showShare, setShowShare] = useState(false);

  const list = [...posts]
    .filter(p => (p.caption || '').toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (showShare && selectedPost) {
    return <ShareSheet post={selectedPost} user={user} profile={profile} db={db} onClose={() => setShowShare(false)} showToast={showToast} />;
  }

  return (
    <>
      <div className="topbar">
        <b className="screen-title">Discover</b>
        <button className="iconbtn">🔍</button>
      </div>
      <div className="seg2">
        {['For You', 'Trending', 'Following'].map(s => (
          <button key={s} className={seg === s ? 'on' : ''} onClick={() => setSeg(s)}>{s}</button>
        ))}
      </div>
      <input placeholder="Search..." value={q} onChange={e => setQ(e.target.value)} style={{ marginBottom: 12 }} />
      {list.length === 0 ? (
        <div className="center"><p>No posts yet.</p><p className="small">Rawly posts vasthe - Ikkada kanipisthayi.</p></div>
      ) : (
        <div className="grid3">
          {list.map(p => (
            <div key={p.id} className="cell" style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setSelectedPost(p)}>
              <DualMedia item={p} style={{ width: '100%', height: '100%', aspectRatio: 'auto', borderRadius: 0 }} />
            </div>
          ))}
        </div>
      )}

      {selectedPost && !showShare && (
        <div className="backdrop" onClick={() => setSelectedPost(null)}>
          <div className="sheet" onClick={e => e.stopPropagation()} style={{ maxHeight: '90vh' }}>
            <div className="handle" />
            <PostCard p={selectedPost} user={user} profile={profile} U={U} db={db} showToast={showToast} posts={posts} onOpenMenu={() => {}} />
            <button className="pill" style={{ width: '100%', background: '#ffc247', color: '#111', marginTop: 8 }} onClick={() => setShowShare(true)}>Share ↗ — WhatsApp / Instagram / X / Telegram</button>
            <button className="pill" style={{ width: '100%', marginTop: 8, background: '#1c1c1e', color: '#fff' }} onClick={() => setSelectedPost(null)}>Close</button>
          </div>
        </div>
      )}

      <div className="card" style={{ marginTop: 12, textAlign: 'center' }}>
        <b>Your RAWLY moments from this week ✨</b>
        <p className="small" style={{ marginTop: 6 }}>Rawly posts count: {posts.filter(p => p.userId === user.uid).length}</p>
        <button className="pill large" style={{ width: '100%', background: '#fff', color: '#111', marginTop: 12 }} onClick={() => setTab('profile')}>View Recap →</button>
      </div>
    </>
  );
}

function RecapViewer({ recapView, onClose, getRecapFor, posts, stories, user, profile, db, onExport, exportState }) {
  const recap = getRecapFor(recapView.userId || user.uid, recapView.dateKey);
  const [showShare, setShowShare] = useState(false);
  if (showShare) {
    return <ShareSheet post={{ id: recapView.dateKey, caption: `My RAWLY Recap — ${recapView.dateKey} — ${recap.moments.length} moments`, media: recap.moments[0]?.media || '', frontMedia: recap.moments[0]?.frontMedia || '', type: 'recap' }} user={user} profile={profile} db={db} onClose={() => setShowShare(false)} showToast={() => {}} />;
  }
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <h3>Recap - {recapView.dateKey}</h3>
        <div className="card" style={{ textAlign: 'center' }}>
          <p className="small">Your RAWLY moments - Rawly data only ✨</p>
          <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
            {recap.moments.slice(0, 4).map(m => (
              <div key={m.id} style={{ flex: 1, aspectRatio: '1/1', borderRadius: 12, overflow: 'hidden', background: '#1c1c1e', position: 'relative' }}>
                <DualMedia item={m} style={{ width: '100%', height: '100%', aspectRatio: 'auto', borderRadius: 0 }} />
              </div>
            ))}
          </div>
          <p style={{ marginTop: 10 }}>{recap.moments.length} Rawly Moments</p>
          <button className="pill large" style={{ width: '100%', background: '#fff', color: '#111', marginTop: 10 }} onClick={() => onExport(recap.moments, recapView.dateKey)}>View Recap →</button>
          <button className="pill large" style={{ width: '100%', background: '#ffc247', color: '#111', marginTop: 8 }} onClick={() => setShowShare(true)}>Share Recap ↗</button>
          {exportState?.url && <video controls src={exportState.url} style={{ width: '100%', borderRadius: 12, marginTop: 10 }} />}
        </div>
        <button className="pill" style={{ width: '100%', marginTop: 10, background: '#1c1c1e', color: '#fff' }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

// ---------- ShareSheet — FINAL — anni chotla ide ----------
function ShareSheet({ post, item, type, user, profile, db, onClose, showToast }) {
  const target = post || item || {};
  const shareType = target.type || type || 'post';
  const [friends, setFriends] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [sendingTo, setSendingTo] = useState(null);
  const [searchF, setSearchF] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!db || !user?.uid) return;
    const off1 = onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      const all = Object.entries(v).map(([id, r]) => ({ id, ...r }));
      const acc = all.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid));
      setFriends(acc.map(r => (r.fromId === user.uid ? r.toId : r.fromId)));
    });
    const off2 = onValue(ref(db, 'users'), s => {
      const v = s.val() || {};
      setAllUsers(Object.entries(v).map(([id, u]) => ({ id, ...u })));
    });
    return () => { off1(); off2(); };
  }, [user?.uid, db]);

  const U2 = (id) => allUsers.find(u => u.id === id) || { name: 'Friend', username: 'user', photo: '' };
  const link = getShareLink(target, user, profile);
  const shareText = `${safeName(profile)} shared a RAWLY ${shareType}: "${target.caption || 'Check this out!'}"`;

  const shareToFriend = async (fid) => {
    if (sendingTo || !db) return;
    setSendingTo(fid);
    const chatId = [user.uid, fid].sort().join('_');
    try {
      await push(ref(db, `chats/${chatId}/messages`), {
        from: safeUid(user), fromName: safeName(profile), type: 'shared',
        sharedType: shareType, sharedId: target.id, sharedMedia: target.media || '',
        sharedFrontMedia: target.frontMedia || '', sharedCaption: target.caption || '',
        sharedBy: safeName(profile), sharedByPhoto: profile?.photo || '',
        text: `Shared a ${shareType}`, createdAt: new Date().toISOString()
      });
      if (showToast) showToast('Shared!', 'Friend ki pampincha');
      onClose();
    } catch (e) { window.alert('Share Fail: ' + e.message); }
    finally { setSendingTo(null); }
  };

  const openSocial = (platform) => {
    const url = shareToSocial(platform, link, shareText);
    if (platform === 'copy') {
      navigator.clipboard.writeText(link).then(() => { setCopied(true); if (showToast) showToast('Link Copied', link); });
      return;
    }
    if (platform === 'more') {
      if (navigator.share) navigator.share({ title: 'RAWLY', text: shareText, url: link }).catch(() => {});
      else navigator.clipboard.writeText(link);
      return;
    }
    if (url) window.open(url, '_blank', 'noopener');
  };

  const list = friends.map(id => U2(id)).filter(u => (u.name || '').toLowerCase().includes(searchF.toLowerCase()) || (u.username || '').toLowerCase().includes(searchF.toLowerCase()));

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <h3>Share — {shareType}</h3>
        <p className="small" style={{ marginTop: 4 }}>Shared by <b>@{safeName(profile)}</b>{profile?.photo ? ' • Google user' : ''}</p>
        <div style={{ marginTop: 10, borderRadius: 14, overflow: 'hidden' }}><DualMedia item={target} style={{ aspectRatio: '16/9' }} /></div>

        <div className="share-row">
          <button className="share-btn wa" onClick={() => openSocial('whatsapp')}>WhatsApp</button>
          <button className="share-btn ig" onClick={() => openSocial('instagram')}>Instagram</button>
          <button className="share-btn x" onClick={() => openSocial('twitter')}>X / Twitter</button>
          <button className="share-btn tg" onClick={() => openSocial('telegram')}>Telegram</button>
          <button className="share-btn copy" onClick={() => openSocial('copy')}>{copied ? 'Copied ✓' : 'Copy Link'}</button>
          <button className="share-btn more" onClick={() => openSocial('more')}>More...</button>
        </div>
        <p className="share-link">{link}</p>

        <h4 style={{ marginTop: 10 }}>Share to Friend — Chat lo</h4>
        <input placeholder="Search friend..." value={searchF} onChange={e => setSearchF(e.target.value)} style={{ marginTop: 8 }} />
        {friends.length === 0 ? (
          <div className="center"><p>No friends yet.</p></div>
        ) : (
          list.map(u => (
            <div key={u.id} className="card row-between" style={{ marginTop: 10 }}>
              <div className="row"><div className="av" style={{ background: '#1c1c1e' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">@{u.username}</div></div></div>
              <button className="pill" style={{ background: '#ffc247', color: '#111' }} onClick={() => shareToFriend(u.id)} disabled={sendingTo === u.id}>{sendingTo === u.id ? 'Sending...' : 'Send'}</button>
            </div>
          ))
        )}
        <button className="pill" style={{ width: '100%', marginTop: 12, background: '#1c1c1e', color: '#fff' }} onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

  // ============ PART 4 / 8 — ChatTab ============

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
    msgs.forEach(m => {
      if (m.from !== user.uid && !m.seen) update(ref(db, `chats/${chatId}/messages/${m.id}`), { seen: true });
    });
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
      <div style={{ background: '#0B0B0B', minHeight: '100vh', fontFamily: 'Inter, system-ui' }}>
        <div className="topbar" style={{ padding: '12px 6px', background: '#0B0B0B' }}>
          <b style={{ fontSize: 28, fontWeight: 900 }}>RAWLY.</b>
          <div style={{ display: 'flex', gap: 10 }}><span style={{ fontSize: 22 }} onClick={() => setView('groups')}>✎</span><span style={{ fontSize: 22 }}>📹</span></div>
        </div>
        <div style={{ background: '#1a1a1a', borderRadius: 99, padding: '12px 16px', display: 'flex', gap: 8, alignItems: 'center', marginBottom: 14 }}>
          <span>🔍</span><input placeholder="Search messages or people" value={search} onChange={(e) => setSearch(e.target.value)} style={{ background: 'transparent', border: 'none', padding: 0, color: '#fff' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><b style={{ fontSize: 22 }}>Messages</b><span style={{ fontSize: 13, color: '#888' }} onClick={() => setView('settings')}>Chat Settings ›</span></div>
        {!q && (
          <div style={{ display: 'flex', gap: 14, overflowX: 'auto', padding: '14px 0', scrollbarWidth: 'none' }}>
            <div style={{ flexShrink: 0, width: 72, height: 72, borderRadius: 20, background: '#262626', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }} onClick={() => setView('groups')}>+</div>
            {safeUsers.filter((u) => (u.id || u.uid) !== user.uid).slice(0, 8).map((u) => { const uid = u.id || u.uid; return (<div key={uid} style={{ flexShrink: 0, width: 72, height: 72, borderRadius: 20, overflow: 'hidden', background: '#1c1c1e', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 800 }} onClick={() => openChatWith(uid)}>{u.photo ? <img src={u.photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (u.name || 'U')[0]}</div>); })}
          </div>
        )}
        {!q && (
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 12, scrollbarWidth: 'none' }}>
            {['Primary', 'Requests', 'General', 'Groups'].map((f) => (<button key={f} className="pill" style={{ whiteSpace: 'nowrap', background: chatFilter === f ? '#fff' : '#1a1a1a', color: chatFilter === f ? '#111' : '#fff', padding: '8px 14px' }} onClick={() => { if (f === 'Requests') setView('requests'); else if (f === 'Groups') setView('groups'); else setChatFilter(f); }}>{f}</button>))}
          </div>
        )}
        <div style={{ fontSize: 12, color: '#888', letterSpacing: 1, margin: '10px 0' }}>YOUR FRIENDS</div>
        {q ? (<div>{searchResults.length === 0 ? (<div className="center" style={{ paddingTop: 30 }}><p>No user found for &quot;{search}&quot;</p></div>) : (searchResults.map((u) => { const uid = u.id || u.uid; return (<div key={uid} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 6px' }} onClick={() => openChatWith(uid)}><div className="av" style={{ width: 56, height: 56 }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div style={{ flex: 1 }}><b>{u.name}</b><div className="small">Tap to Chat</div></div><span>›</span></div>); }))}</div>) : (
          <div>
            {sorted.map((c) => { const otherId = (c.users || []).find((id) => id !== user.uid); const u = U2(otherId); const unread = c['unread_' + user.uid] || 0; const isTyping = typingUsers[otherId]; return (<div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 6px', borderBottom: '1px solid #1a1a1a' }} onClick={() => { setChatId(c.id); setView('chat'); }}><div style={{ position: 'relative' }}><div className="av" style={{ width: 56, height: 56, background: '#1c1c1e' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><span style={{ position: 'absolute', bottom: 2, right: 2, width: 12, height: 12, background: '#3ddc84', borderRadius: '50%', border: '2px solid #0B0B0B' }} /></div><div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 17 }}>{u.name} {pinned.includes(c.id) ? '📌' : ''}</b><div className="small" style={{ fontSize: 14, color: isTyping ? '#3ddc84' : '#9a9a9a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{isTyping ? 'Typing...' : (c.lastMessage || 'Sent a photo')}</div></div><div style={{ textAlign: 'right' }}><div className="small" style={{ fontSize: 12 }}>{c.lastAt ? timeAgo(c.lastAt) : '2m'}</div>{unread > 0 && <span style={{ background: '#0095f6', color: '#fff', fontSize: 11, minWidth: 20, height: 20, borderRadius: 99, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '0 5px', marginTop: 4 }}>{unread}</span>}</div></div>); })}
            {chats.length === 0 && chatUsers.map(({ cid, user: fid }) => { const u = U2(fid); return (<div key={cid} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 6px', borderBottom: '1px solid #1a1a1a' }} onClick={() => { setChatId(cid); setView('chat'); }}><div className="av" style={{ width: 56, height: 56 }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div style={{ flex: 1 }}><b>{u.name}</b><div className="small">Active now</div></div><span>›</span></div>); })}
            {chats.length === 0 && chatUsers.length === 0 && (<div className="center" style={{ paddingTop: 30 }}><p>No chats yet</p><p className="small">Search lo peru type chesi chat chey</p></div>)}
          </div>
        )}
      </div>
    );
  }
  if (view === 'requests') {
    return (<div style={{ background: '#0B0B0B', minHeight: '100vh', padding: 6 }}><div className="topbar"><button className="iconbtn" onClick={() => setView('inbox')}>‹</button><b>Message Requests</b><span style={{ width: 38 }} /></div><div className="center" style={{ paddingTop: 40 }}><p>No Requests yet</p><p className="small">Kotha vallu message chesthe - Ikkada vasthundi.</p></div></div>);
  }
  if (view === 'groups') {
    return (
      <div style={{ background: '#0B0B0B', minHeight: '100vh', padding: 6 }}>
        <div className="topbar"><button className="iconbtn" onClick={() => setView('inbox')}>‹</button><b>Group Chats</b><span style={{ width: 38 }} /></div>
        <div className="card" style={{ textAlign: 'center' }}><p style={{ fontSize: 40 }}>👥</p><h3>Group Chats - Soon in V1</h3><p className="small">Create groups, share media, communicate with friends.</p><button className="pill" style={{ marginTop: 12, background: '#fff', color: '#111' }} onClick={() => alert('Group Create - V1.1 lo')}>+ Create Group</button></div>
        <div className="card" style={{ marginTop: 10 }}><b>🔥 Daily Connection</b><p className="small">Optional daily conversation activity - No public scores.</p></div>
        <div className="card" style={{ marginTop: 10 }}><b>📸 REAL Share</b><p className="small">Directly share your Moments, Clips and Drops inside chats.</p></div>
        <div className="card" style={{ marginTop: 10 }}><b>🖼️ Shared Memories</b><p className="small">Browse photos and videos shared between two friends in one place.</p></div>
        <div className="card" style={{ marginTop: 10 }}><b>🛡️ Privacy Controls</b><p className="small">Block, report, restrict, mute and control message requests.</p></div>
      </div>
    );
  }
  if (view === 'settings') {
    return (
      <div style={{ background: '#0B0B0B', minHeight: '100vh', padding: 6 }}>
        <div className="topbar"><button className="iconbtn" onClick={() => setView('inbox')}>‹</button><b>Chat Settings</b><span style={{ width: 38 }} /></div>
        <div className="set-list">
          <div className="set-row"><b style={{ flex: 1 }}>Theme - Dark #0B0B0B</b><span>✓</span></div>
          <div className="set-row" onClick={() => setDisappearing(!disappearing)}><b style={{ flex: 1 }}>Disappearing Messages {disappearing ? '(60s)' : '(Off)'}</b><button className={`toggle ${disappearing ? 'on' : ''}`} /></div>
          <div className="set-row"><b style={{ flex: 1 }}>Privacy - Block / Report / Mute / Requests</b><span>›</span></div>
          <div className="set-row"><b style={{ flex: 1 }}>Font - Inter / Rounded Corners</b><span>✓</span></div>
        </div>
        <div className="card" style={{ marginTop: 12 }}><b>REAL Share</b><p className="small">Moments, Clips, Drops - Direct ga chat lo share chey.</p></div>
      </div>
    );
  }

  const otherId = chatId ? chatId.split('_').find((id) => id !== user.uid) : null;
  const u = otherId ? U2(otherId) : { name: 'User', photo: '' };
  const isTypingOther = otherId ? typingUsers[otherId] : false;

  return (
    <div style={{ background: '#0B0B0B', minHeight: '100vh', fontFamily: 'Inter, system-ui' }}>
      <div className="topbar" style={{ background: '#0B0B0B', borderBottom: '1px solid #1a1a1a' }}>
        <button className="iconbtn" onClick={() => { setChatId(null); setView('inbox'); }}>‹</button>
        <div className="row" style={{ flex: 1 }} onClick={() => setShowMedia(!showMedia)}><div className="av sm" style={{ background: '#1c1c1e' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small" style={{ color: '#3ddc84' }}>{isTypingOther ? 'Typing...' : 'Active now'}</div></div></div>
        <span style={{ fontSize: 20 }}>📞</span><span style={{ fontSize: 20, marginLeft: 10 }}>📹</span><span style={{ fontSize: 20, marginLeft: 10 }} onClick={() => setView('settings')}>ⓘ</span>
      </div>

      {showMedia && (
        <div className="card"><div className="row-between"><b>Shared Media / Shared Memories</b><button className="iconbtn" onClick={() => setShowMedia(false)}>X</button></div>
        {sharedMedia.length === 0 ? (<p className="small" style={{ marginTop: 8 }}>No shared media yet.</p>) : (sharedMedia.map((m) => (
          <div key={m.id} className="card" style={{ marginTop: 8 }}>
            <div className="small">{m.sharedCaption || m.text}</div>
            {m.sharedMedia ? <DualMedia item={{ media: m.sharedMedia, frontMedia: m.sharedFrontMedia || '' }} style={{ aspectRatio: '16/9', marginTop: 6 }} /> : null}
          </div>
        )))}
        <button className="pill" style={{ width: '100%', marginTop: 10, background: '#1c1c1e', color: '#fff' }} onClick={() => togglePin(chatId)}>{pinned.includes(chatId) ? 'Unpin Chat 📌' : 'Pin Chat 📌'}</button></div>
      )}

      <div style={{ padding: '10px 6px', minHeight: '55vh' }}>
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
                    {m.type === 'shared' ? (<div><div style={{ fontSize: 12, opacity: 0.7 }}>Shared {m.sharedType} by {m.sharedBy}</div>{m.sharedMedia ? <DualMedia item={{ media: m.sharedMedia, frontMedia: m.sharedFrontMedia || '' }} style={{ aspectRatio: '16/9', marginTop: 6 }} /> : null}<div style={{ marginTop: 6 }}>{m.sharedCaption || ''}</div></div>) : (editId === m.id ? <input value={editText} onChange={(e) => setEditText(e.target.value)} style={{ background: '#eee', color: '#111' }} /> : m.text)}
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
      {replyTo && (<div className="quote" style={{ margin: '0 6px 6px' }}>Replying to: {replyTo.text} <button onClick={() => setReplyTo(null)}>X</button></div>)}

      <div className="chat-input" style={{ position: 'sticky', bottom: 0, background: '#0B0B0B', borderRadius: 99, padding: '6px 6px 6px 14px', display: 'flex', alignItems: 'center', gap: 6, border: '1px solid #262626' }}>
        <span style={{ fontSize: 20 }}>📷</span>
        <input placeholder={'Message ' + u.name + '...'} value={input} onChange={(e) => onType(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} style={{ background: 'transparent', border: 'none', flex: 1, color: '#fff' }} />
        <span style={{ fontSize: 20 }}>🎤</span><span style={{ fontSize: 20 }}>🖼️</span><span style={{ fontSize: 20 }}>❤️</span>
        <button className="send" style={{ background: '#fff', color: '#111' }} onClick={send}>➤</button>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 16, padding: '8px 0', fontSize: 12, color: '#888' }}><span onClick={() => setView('inbox')}>Inbox</span><span onClick={() => setView('requests')}>Requests</span><span onClick={() => setView('groups')}>Groups</span><span onClick={() => setShowMedia(true)}>Shared Media</span><span onClick={() => setView('settings')}>Settings</span></div>
    </div>
        );
        }

      // ============ PART 5 / 8 — CaptureTab REAL CAMERA + FriendsTab ============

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
  const [selectedMusic, setSelectedMusic] = useState(MUSIC_TRACKS[MUSIC_TRACKS.length - 1]);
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
  const color = '#fff';

  const stopAll = () => {
    [backStream, frontStream].forEach(r => {
      if (r.current) { r.current.getTracks().forEach(t => t.stop()); r.current = null; }
    });
    setCamOn(false);
  };

  useEffect(() => {
    if (startMode) { setMode(startMode); setCaptured(null); setCapturedFront(null); if (onModeUsed) onModeUsed(); }
  }, [startMode, onModeUsed]);

  useEffect(() => {
    if (mode) openCam();
    return () => { stopAll(); if (timerRef.current) clearInterval(timerRef.current); };
    // eslint-disable-next-line
  }, [mode]);

  useEffect(() => { return () => { stopAll(); if (timerRef.current) clearInterval(timerRef.current); }; }, []);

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
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCamError('Browser camera support ledhu — Chrome lo HTTPS lo open chey');
        return;
      }
      const back = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 720 }, height: { ideal: 1280 } },
        audio: mode === 'reel' ? true : false
      });
      backStream.current = back;
      if (backRef.current) {
        backRef.current.srcObject = back;
        await backRef.current.play().catch(() => {});
      }
      setCamOn(true);
      if (useDual) {
        try {
          const front = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user', width: { ideal: 360 }, height: { ideal: 480 } },
            audio: false
          });
          frontStream.current = front;
          if (frontRef.current) {
            frontRef.current.srcObject = front;
            await frontRef.current.play().catch(() => {});
          }
        } catch (e) {}
      }
    } catch (e) {
      setCamError('Camera permission ivvu — Address bar lo 🔒 > Camera > Allow kotti Reload chey');
      showToast('Camera permission ivvu', 'Allow kotti malli try chey');
    }
  };

  const switchCamera = async () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    await openCam(next, dual);
    showToast(next === 'user' ? 'Front Camera ON' : 'Back Camera ON', 'User choice');
  };

  const toggleDual = async () => {
    const nextDual = !dual;
    setDual(nextDual);
    await openCam(facingMode, nextDual);
  };

  const applyZoom = async (z) => {
    setZoom(z);
    const track = backStream.current?.getVideoTracks()[0];
    if (!track) return;
    try {
      const caps = track.getCapabilities?.();
      if (caps?.zoom) {
        const val = z === '0.5' ? caps.zoom.min : z === '2' ? Math.min(2, caps.zoom.max) : 1;
        await track.applyConstraints({ advanced: [{ zoom: val }] });
      }
    } catch (e) {}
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

  const toggleReel = () => {
    if (!backStream.current) { showToast('Mundhu Camera open avvanivvu', ''); return; }
    if (!isRec) {
      chunksRef.current = [];
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm') ? 'video/webm'
        : MediaRecorder.isTypeSupported('video/mp4') ? 'video/mp4' : '';
      const rec = new MediaRecorder(backStream.current, mime ? { mimeType: mime } : undefined);
      recorderRef.current = rec;
      rec.ondataavailable = e => { if (e.data.size) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mime || 'video/webm' });
        const reader = new FileReader();
        reader.onload = () => { setCaptured(reader.result); setCapturedFront(captureFrontSnapshot()); setCapturedType('video'); };
        reader.readAsDataURL(blob);
      };
      rec.start(); setIsRec(true); setRecSec(0);
      timerRef.current = setInterval(() => {
        setRecSec(s => { if (s + 1 >= 15) { clearInterval(timerRef.current); rec.stop(); setIsRec(false); return 15; } return s + 1; });
      }, 1000);
    } else { clearInterval(timerRef.current); recorderRef.current?.stop(); setIsRec(false); }
  };

  const shutter = () => { if (mode === 'reel') toggleReel(); else capturePhoto(); };

  const postNow = async () => {
    if (!captured) return;
    const safeCaption = caption || 'My RAWLY moment';
    showToast('Posting...', 'Firebase ki velthundi');
    try {
      const base = {
        userId: safeUid(user), username: safeName(profile), photo: profile?.photo || '',
        sharedBy: safeName(profile), media: captured, frontMedia: capturedFront || '',
        caption: safeCaption, createdAt: new Date().toISOString(),
        capturedLive: true, music: selectedMusic.id, musicName: selectedMusic.name, musicUrl: selectedMusic.url,
        reactions: {}, likes: {}
      };
      if (mode === 'story') {
        await push(ref(db, 'stories'), { ...base, type: 'story', expiresAt: Date.now() + 24 * 60 * 60 * 1000 });
        showToast('Story Posted!', 'Story lo chudu');
      } else {
        const isVideo = capturedType === 'video' || mode === 'reel';
        await push(ref(db, 'posts'), { ...base, type: isVideo ? 'REEL' : 'REAL' });
        showToast('Posted!', 'Post lo chudu');
      }
    } catch (e) { window.alert('Post Fail: ' + e.message); return; }
    stopAll(); setCaptured(null); setCapturedFront(null); setCaption(''); setTab('home');
  };

  if (!mode) {
    return (
      <>
        <div className="topbar"><button className="iconbtn" onClick={() => setTab('home')}>X</button><span>⚡</span></div>
        <h2 style={{ margin: '10px 0 14px' }}>Choose what to capture</h2>
        <div className="capture-choose" onClick={() => setMode('photo')}><span className="capture-choose-icon">📷</span><div><b>RAWLY Photo</b><div className="small">Share a moment — Dual Camera</div></div><span>›</span></div>
        <div className="capture-choose" onClick={() => setMode('reel')}><span className="capture-choose-icon">🎬</span><div><b>RAWLY Clip</b><div className="small">Record a video — Dual — Clips lo vasthundi</div></div><span>›</span></div>
        <div className="capture-choose" onClick={() => setMode('story')}><span className="capture-choose-icon">○</span><div><b>RAWLY Story</b><div className="small">Share for 24h — Dual — Stories lo vasthundi</div></div><span>›</span></div>
      </>
    );
  }

  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={() => { stopAll(); setMode(null); }}>X</button>
        {isRec ? (<span className="rec-timer">00:{String(recSec).padStart(2, '0')}</span>) : (<span>⚡</span>)}
        <span>🎵</span>
      </div>

      {captured ? (
        <>
          <div style={{ position: 'relative', width: '100%', borderRadius: 16, overflow: 'hidden', background: '#000' }}>
            {capturedType === 'video' ? (<video controls src={captured} style={{ width: '100%', display: 'block' }} />) : (<img src={captured} alt="rawly" style={{ width: '100%', display: 'block' }} />)}
            {capturedFront && (<div style={{ position: 'absolute', top: 10, left: 10, width: 92, height: 122, borderRadius: 12, overflow: 'hidden', border: '2px solid #fff', background: '#000' }}><img src={capturedFront} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div>)}
          </div>
          <div className="card" style={{ marginTop: 10 }}>
            <div className="row-between"><b>🎵 Music - All Types</b><span className="small">{selectedMusic.name}</span></div>
            <div style={{ display: 'flex', gap: 6, overflowX: 'auto', marginTop: 10, paddingBottom: 4 }}>
              {MUSIC_CATEGORIES.map(cat => (<button key={cat} className="pill" style={{ whiteSpace: 'nowrap', background: musicCat === cat ? '#fff' : '#1a1a1a', color: musicCat === cat ? '#111' : '#fff' }} onClick={() => setMusicCat(cat)}>{cat}</button>))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10, maxHeight: 180, overflowY: 'auto' }}>
              {MUSIC_TRACKS.filter(t => musicCat === 'All' || t.cat === musicCat).map(t => (
                <div key={t.id} className="row-between" style={{ background: selectedMusic.id === t.id ? 'rgba(255,255,255,0.12)' : '#1a1a1a', padding: '10px 12px', borderRadius: 12 }} onClick={() => { setSelectedMusic(t); if (musicRef.current) { musicRef.current.pause(); setMusicPlaying(false); } if (t.url && musicRef.current) { musicRef.current.src = t.url; musicRef.current.play().catch(() => {}); setMusicPlaying(true); } }}>
                  <div><b style={{ fontSize: 14 }}>{t.name}</b><div className="small">{t.artist} • {t.cat}</div></div><span>{selectedMusic.id === t.id ? '✓' : '▶'}</span>
                </div>
              ))}
            </div>
            {selectedMusic.url && (<div className="row" style={{ marginTop: 10 }}><audio ref={musicRef} src={selectedMusic.url} loop /><button className="pill" style={{ flex: 1, background: '#1c1c1e', color: '#fff' }} onClick={() => { if (musicPlaying) { musicRef.current.pause(); setMusicPlaying(false); } else { musicRef.current.play().catch(() => {}); setMusicPlaying(true); } }}>{musicPlaying ? '⏸ Pause Preview' : '▶ Play Preview'}</button></div>)}
          </div>
          <input placeholder="Caption - Ex: My Fan Moment" value={caption} onChange={e => setCaption(e.target.value)} />
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="pill" style={{ flex: 1, background: '#1c1c1e', color: '#fff' }} onClick={() => { setCaptured(null); setCapturedFront(null); openCam(); }}>Retake</button>
            <button className="pill" style={{ flex: 1, background: color, color: '#111' }} onClick={postNow}>Post {mode === 'reel' ? 'Clip' : mode === 'story' ? 'Story' : 'Photo'}</button>
          </div>
        </>
      ) : (
        <>
          <div className="viewfinder" style={{ position: 'relative', background: '#000', overflow: 'hidden' }}>
            <video ref={backRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            {dual && (
              <video ref={frontRef} autoPlay playsInline muted style={{ position: 'absolute', top: 14, left: 14, width: '28%', aspectRatio: '3/4', objectFit: 'cover', borderRadius: 16, border: '2px solid #fff', background: '#000' }} />
            )}
            {!camOn && !camError && (<div className="sim" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', background: '#111', zIndex: 2 }}>Camera Opening...<br /><span className="viewfinder-caption">Allow kotti chalu</span></div>)}
            {camError && (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 20, textAlign: 'center', background: '#111', zIndex: 2 }}>
                <p>📷 {camError}</p>
                <button className="pill" style={{ marginTop: 12, background: '#fff', color: '#111' }} onClick={() => openCam()}>Try Again</button>
              </div>
            )}
            {camOn && (<span style={{ position: 'absolute', top: 10, right: 10, background: dual ? '#3ddc84' : '#fff', color: '#111', padding: '4px 10px', borderRadius: 99, fontSize: 12, fontWeight: 800, zIndex: 3 }}>{facingMode === 'user' ? 'FRONT' : 'BACK'} {dual ? '+ DUAL' : ''}</span>)}
            {isRec && <span style={{ position: 'absolute', top: 10, left: dual ? '32%' : 10, background: '#ff3b30', color: '#fff', padding: '4px 10px', borderRadius: 99, fontSize: 12, fontWeight: 800, zIndex: 3 }}>● REC {recSec}s</span>}
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button className="pill" style={{ flex: 1, background: '#fff', color: '#111' }} onClick={() => openCam()}>Open Camera</button>
            <button className="pill" style={{ flex: 1, background: '#1c1c1e', color: '#fff' }} onClick={toggleDual}>{dual ? 'Dual: ON' : 'Dual: OFF'}</button>
          </div>
          <div className="zoom-row">{['0.5', '1x', '2'].map(z => (<button key={z} className={zoom === z ? 'on' : ''} onClick={() => applyZoom(z)}>{z}</button>))}</div>
          <div className="camera-bottom">
            <div className="camera-thumb" onClick={switchCamera}>↻</div>
            <div className={`shutter ${mode} ${isRec ? 'stop' : ''}`} onClick={shutter}><div /></div>
            <div className="camera-thumb" onClick={switchCamera}>⇄</div>
          </div>
          <div className="seg camera-seg">{['photo', 'reel', 'story'].map(m => (<button key={m} className={mode === m ? 'on ' + m : ''} onClick={() => { setMode(m); setCaptured(null); setCapturedFront(null); }}>{m === 'photo' ? 'Photo' : m === 'reel' ? 'Clip' : 'Story'}</button>))}</div>
          <div style={{ textAlign: 'center', marginTop: 6 }}><span className="viewfinder-caption">{isRec ? `Recording ${recSec}s / 15s - Tap to Stop` : mode === 'reel' ? 'Tap shutter - 15s Video → Clips lo vasthundi' : mode === 'story' ? 'Tap shutter - Photo → Story lo vasthundi' : 'Tap shutter - Photo'}</span></div>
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
    <>
      <div className="topbar"><button className="iconbtn" onClick={() => setTab('home')}>‹</button><b className="screen-title">Friends</b><span style={{ width: 38 }} /></div>
      <div className="seg2">{[['Friends', `Friends ${friends.length}`], ['Requests', `Requests ${reqIn.length}`], ['Find', 'Find']].map(([k, l]) => (<button key={k} className={seg === k ? 'on' : ''} onClick={() => setSeg(k)}>{l}</button>))}</div>
      <input placeholder="Search friends..." value={q} onChange={e => setQ(e.target.value)} style={{ marginBottom: 10 }} />
      {seg === 'Friends' && (<>{friends.length === 0 ? (<div className="center"><h3>No Friends Yet</h3><p className="small">Rawly friends ni Find lo Add chey - Fake list chupincham.</p><button className="pill large" style={{ width: '100%', background: '#fff', color: '#000', padding: 14, marginTop: 14 }} onClick={() => setSeg('Find')}>Find Rawly Friends</button></div>) : (friends.filter(f => matchQ(U2(f.id))).map(f => { const u = U2(f.id); return (<div key={f.id} className="card row-between"><div className="row"><div className="av" style={{ background: '#1c1c1e' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">@{u.username}</div></div></div><button className="pill" style={{ background: 'rgba(255,90,90,0.12)', color: '#ff5a5a' }} onClick={async () => { if (window.confirm(`Remove ${u.name}?`)) { if (f.reqId) await remove(ref(db, `friend_requests/${f.reqId}`)); } }}>Remove</button></div>); }))}</>)}
      {seg === 'Requests' && (<><div className="section-caption">Received</div>{reqIn.length === 0 ? (<p className="small">No received requests</p>) : (reqIn.map(r => { const u = U2(r.fromId); return (<div key={r.id} className="card row-between"><div className="row"><div className="av" style={{ background: '#1c1c1e' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || r.fromUsername || 'U')[0]}</div><div><b>{u.name !== 'User' ? u.name : r.fromUsername}</b></div></div><div style={{ display: 'flex', gap: 6 }}><button className="pill" style={{ background: '#fff', color: '#111' }} onClick={async () => { await update(ref(db, `friend_requests/${r.id}`), { status: 'accepted' }); }}>Accept</button><button className="pill" style={{ background: '#1c1c1e', color: '#fff' }} onClick={async () => { await update(ref(db, `friend_requests/${r.id}`), { status: 'rejected' }); }}>Reject</button></div></div>); }))}<div className="section-caption" style={{ marginTop: 12 }}>Sent</div>{reqOut.length === 0 ? (<p className="small">No sent requests</p>) : (reqOut.map(r => (<div key={r.id} className="card row-between"><b>{r.toUsername}</b><button className="pill" style={{ background: '#1c1c1e', color: '#fff' }} onClick={async () => { await remove(ref(db, `friend_requests/${r.id}`)); }}>Cancel</button></div>)))}</>)}
        {seg === 'Find' && (<><div className="section-caption">Rawly users - Firebase nunchi</div>{suggested.length === 0 ? (<p className="small center">No users yet. Friend account tho login chesi chudu.</p>) : (suggested.filter(matchQ).map(u => (<div key={u.id} className="card row-between"><div className="row"><div className="av" style={{ background: '#1c1c1e' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div><div><b>{u.name}</b><div className="small">@{u.username}</div></div></div><button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => sendReq(u)} disabled={sending === u.id}>{sending === u.id ? 'Sending...' : 'Add'}</button></div>)))}</>)}
    </>
  );
}

// ============ PART 6 / 8 — ReactionBar + PostCard + Clips (Instagram Scroll) ============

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
    if (myReaction === emoji) {
      await remove(ref(db, `${collection}/${id}/reactions/${myUid}`));
    } else {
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
    } catch (e) { alert('Camera Allow Chey - RealMoji Kosam'); setShowCam(false); }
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
      <div onClick={(e) => { e.stopPropagation(); setShow5(!show5); }} style={{ background: '#fff', width: 42, height: 42, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, cursor: 'pointer', border: myRealmoji ? '2px solid #1DA1F2' : 'none', overflow: 'hidden' }}>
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
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}><button className="pill" style={{ flex: 1, background: '#1c1c1e', color: '#fff' }} onClick={closeCam}>Cancel</button><button className="pill" style={{ flex: 1, background: '#fff', color: '#000' }} onClick={capture}>📸 Capture</button></div>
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
            <button className="pill" style={{ width: '100%', marginTop: 12, background: '#fff', color: '#000' }} onClick={() => { setShowAll(false); setShowPicker(true); }}>+ Add Your Real Reaction</button>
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
    <div className="post-card">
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
        if (entry.isIntersecting && entry.intersectionRatio > 0.6) {
          setActiveId(id); setPausedId(null);
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      });
    }, { threshold: 0.6 });
    const els = containerRef.current?.querySelectorAll('[data-clipid]');
    els?.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [clips.length]);

  useEffect(() => {
    if (activeId && videoRefs.current[activeId]) videoRefs.current[activeId].muted = muted;
  }, [muted, activeId]);

  if (clips.length === 0) {
    return (
      <div className="center" style={{ minHeight: '70vh' }}>
        <div style={{ fontSize: 56 }}>🎬</div>
        <h3 style={{ marginTop: 10 }}>No Clips Yet</h3>
        <p className="small">First Clip nuvve post chey!</p>
        <button className="pill" style={{ marginTop: 14, background: '#fff', color: '#111' }} onClick={() => setTab('capture')}>Record Clip</button>
      </div>
    );
  }

  const togglePlay = (id) => {
    const v = videoRefs.current[id];
    if (!v) return;
    if (v.paused) { v.play(); setPausedId(null); } else { v.pause(); setPausedId(id); }
  };

  return (
    <div ref={containerRef} className="clips-scroll">
      <div className="clips-top"><b>Clips</b></div>
      {clips.map((cur) => {
        const u = U(cur.userId);
        const isVid = isVidUrl(cur.media);
        return (
          <div key={cur.id} data-clipid={cur.id} className="clip-full">
            {isVid ? (
              <>
                <video
                  ref={el => { if (el) videoRefs.current[cur.id] = el; }}
                  src={cur.media} loop playsInline muted={muted}
                  controlsList="nodownload" disablePictureInPicture
                  onContextMenu={e => e.preventDefault()}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  onClick={() => togglePlay(cur.id)}
                />
                {pausedId === cur.id && (
                  <div className="clip-pause-overlay" onClick={() => togglePlay(cur.id)}><span>▶</span></div>
                )}
              </>
            ) : (
              <div style={{ width: '100%', height: '100%', background: '#000' }}>
                <DualMedia item={cur} style={{ width: '100%', height: '100%', aspectRatio: 'auto', borderRadius: 0 }} />
              </div>
            )}

            <button className="iconbtn" style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(0,0,0,0.4)', zIndex: 5 }} onClick={() => setMuted(!muted)}>{muted ? '🔇' : '🔊'}</button>

            <div className="clip-actions">
              <div className="clip-act">
                <div className="clip-act-btn"><ReactionBar postId={cur.id} post={cur} user={user} profile={profile} db={db} side="right" collection="posts" /></div>
                <span>React</span>
              </div>
              <div className="clip-act">
                <button className="clip-act-btn" onClick={() => setCommentsOpenId(commentsOpenId === cur.id ? null : cur.id)}>💬</button>
                <span><CommentsCount postId={cur.id} db={db} collection="posts" /></span>
              </div>
              <div className="clip-act">
                <button className="clip-act-btn" onClick={() => setShareId(cur.id)}>↗</button>
                <span>Share</span>
              </div>
              <div className="clip-user-av" style={{ background: '#1c1c1e' }}>{u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}</div>
            </div>

            <div className="clip-bottom">
              <div className="row"><b>@{u.username}</b><span className="small">{timeAgo(cur.createdAt)} ago</span></div>
              <p>{cur.caption}</p>
              {cur.musicName && <div className="small">🎵 {cur.musicName}</div>}
              {commentsOpenId === cur.id && (
                <div className="card clip-comments"><NestedComments postId={cur.id} user={user} profile={profile} db={db} collection="posts" /></div>
              )}
            </div>

            {shareId === cur.id && <ShareSheet post={cur} user={user} profile={profile} db={db} onClose={() => setShareId(null)} showToast={showToast} />}
          </div>
        );
      })}
    </div>
  );
}

// ============ PART 7 / 8 — ProfileTab + exportRecapVideo ============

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

  useEffect(() => {
    if (profile) { setEditName(profile.name || ''); setEditUsername(profile.username || ''); setEditBio(profile.bio || ''); }
  }, [profile]);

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

  const deletePost = async (p) => {
    if (!window.confirm('Delete this Post?')) return;
    await remove(ref(db, `posts/${p.id}`));
  };

  if (showShare) {
    return <ShareSheet post={{ id: user.uid, caption: `${profile?.name} (@${safeName(profile)}) on RAWLY`, media: profile?.photo || '', type: 'profile' }} user={user} profile={profile} db={db} onClose={() => setShowShare(false)} showToast={showToast} />;
  }

  return (
    <>
      <div className="profile-head">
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
            <div className="handle" />
            <h3>Friends - {friends.length}</h3>
            {friends.length === 0 ? (<p className="small" style={{ marginTop: 10 }}>No friends yet.</p>) : (friends.map(fid => {
              const fidStr = typeof fid === 'string' ? fid : fid.id;
              const fu = U2(fidStr);
              return (
                <div key={fidStr} className="card row-between" style={{ marginTop: 8 }}>
                  <div className="row"><div className="av" style={{ background: '#1c1c1e' }}>{fu.photo ? <img src={fu.photo} alt="" /> : (fu.name || 'U')[0]}</div><div><b>{fu.name}</b><div className="small">@{fu.username}</div></div></div>
                  <span className="small">Friend</span>
                </div>
              );
            }))}
            <button className="pill" style={{ width: '100%', marginTop: 10, background: '#1c1c1e', color: '#fff' }} onClick={() => setShowFollowers(false)}>Close</button>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="pill" style={{ flex: 1, background: '#fff', color: '#111' }} onClick={() => { setEditName(profile?.name || ''); setEditUsername(profile?.username || ''); setEditBio(profile?.bio || ''); setEditMode(true); }}>Edit Profile</button>
        <button className="pill" style={{ flex: 1, background: '#1c1c1e', color: '#fff' }} onClick={() => setShowRecapList(!showRecapList)}>Recap 📅</button>
        <button className="pill" style={{ flex: 1, background: '#ffc247', color: '#111' }} onClick={() => setShowShare(true)}>Share ↗</button>
        <button className="pill" style={{ flex: 1, background: '#1c1c1e', color: '#fff' }} onClick={() => { signOut(auth); }}>Log Out</button>
      </div>

      {editMode && (
        <div className="card" style={{ marginTop: 10 }}>
          <h3>Edit Profile</h3>
          <input placeholder="Name" value={editName} onChange={e => setEditName(e.target.value)} style={{ marginTop: 8 }} />
          <input placeholder="Username" value={editUsername} onChange={e => setEditUsername(e.target.value)} />
          <input placeholder="Bio" value={editBio} onChange={e => setEditBio(e.target.value)} />
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button className="pill" style={{ flex: 1, background: '#1c1c1e', color: '#fff' }} onClick={() => setEditMode(false)}>Cancel</button><button className="pill" style={{ flex: 1, background: '#fff', color: '#000' }} onClick={handleEditProfile}>Save</button></div>
        </div>
      )}

      {showRecapList && (
        <div className="card" style={{ marginTop: 10 }}>
          <h3>Your Recap 📅</h3>
          <p className="small">Daily Recap - Rawly data only ✨</p>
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

      <div className="seg2" style={{ marginTop: 14 }}>{['Posts', 'Stories', 'Pinned'].map(s => (<button key={s} className={seg === s ? 'on' : ''} onClick={() => setSeg(s)}>{s}</button>))}</div>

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
    </>
  );
}

async function exportRecapVideo(moments, opts, onProgress) {
  if (!moments || moments.length === 0) throw new Error('No moments');
  const { title = 'My RAWLY Day', durationPer = 3 } = opts || {};
  const c = document.createElement('canvas'); c.width = 720; c.height = 1280;
  const ctx = c.getContext('2d');
  const stream = c.captureStream(30);

  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9'
    : MediaRecorder.isTypeSupported('video/webm') ? 'video/webm'
    : MediaRecorder.isTypeSupported('video/mp4') ? 'video/mp4' : '';
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 4000000 } : { videoBitsPerSecond: 4000000 });
  const chunks = [];
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise(res => { rec.onstop = () => res(new Blob(chunks, { type: mime || 'video/webm' })); });

  const loadMedia = (m) => new Promise(res => {
    if (isImgUrl(m.media)) {
      const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null); img.src = m.media;
    } else if (isVidUrl(m.media)) {
      const v = document.createElement('video'); v.muted = true; v.playsInline = true;
      v.oncanplay = () => res(v); v.onerror = () => res(null); v.src = m.media;
    } else res(null);
  });

  const drawFrame = async (m, elapsed) => {
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, c.width, c.height);
    const media = await loadMedia(m);
    if (media) {
      if (media.tagName === 'VIDEO') {
        try { await media.play(); media.currentTime = elapsed % (media.duration || 1); } catch (e) {}
      }
      const mw = media.videoWidth || media.width || 720;
      const mh = media.videoHeight || media.height || 1280;
      const scale = Math.max(c.width / mw, c.height / mh);
      const w = mw * scale; const h = mh * scale;
      ctx.drawImage(media, (c.width - w) / 2, (c.height - h) / 2, w, h);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, c.height - 120, c.width, 120);
    ctx.fillStyle = '#ffc247'; ctx.font = 'bold 48px system-ui'; ctx.textAlign = 'left';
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

export default App;
