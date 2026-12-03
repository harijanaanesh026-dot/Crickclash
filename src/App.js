import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, push, set, onValue, remove, update, get } from 'firebase/database';
import { getAuth, signInAnonymously, onAuthStateChanged, signOut } from 'firebase/auth';

// 👉 NEE FIREBASE CONFIG IKKADA PASTE CHEY - Console > Project Settings > Web App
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

const INTERESTS = ["Coding", "Sports", "Music", "Movies", "Gaming", "Design", "Running", "Food", "Startups", "Photography"];
const CATS = ["All", "College", "City", "Locality", "Coding", "Cricket", "Sports", "Music"];

function compressImageReal(file) {
  return new Promise((res) => {
    const r = new FileReader();
    r.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        let w = img.width, h = img.height;
        if (w > 800) { h = h * (800 / w); w = 800; }
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        res(c.toDataURL('image/jpeg', 0.6));
      };
      img.src = e.target.result;
    };
    r.readAsDataURL(file);
  });
}
function buildCommentTree(comments) {
  const map = {}; const roots = [];
  Object.values(comments || {}).forEach((c) => { map[c.id] = { ...c, children: [] }; });
  Object.values(comments || {}).forEach((c) => { if (c.parentId && map[c.parentId]) map[c.parentId].children.push(map[c.id]); else roots.push(map[c.id]); });
  return roots;
}

export default function App() {
  const [theme, setTheme] = useState('light');
  const [tab, setTab] = useState('today');
  const [discoverSearch, setDiscoverSearch] = useState('');
  const [discoverCat, setDiscoverCat] = useState('All');
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [showWelcome, setShowWelcome] = useState(true);
  const [authMode, setAuthMode] = useState('signup');
  const [loginForm, setLoginForm] = useState({ handle: '', password: '' });
  const [signupForm, setSignupForm] = useState({ name: '', handle: '', password: '', igHandle: '', area: '', bio: '' });

  const [todayItems, setTodayItems] = useState([]);
  const [communities, setCommunities] = useState([]);
  const [joinedComms, setJoinedComms] = useState(new Set());
  const [joinedToday, setJoinedToday] = useState(new Set());
  const [commentsData, setCommentsData] = useState({});
  const [dms, setDms] = useState({});

  const [showCreate, setShowCreate] = useState(false);
  const [createText, setCreateText] = useState('');
  const [photoPrev, setPhotoPrev] = useState(null);
  const [toast, setToast] = useState('');
  const [showComments, setShowComments] = useState(null);
  const [commentInputs, setCommentInputs] = useState({});
  const [replyTo, setReplyTo] = useState(null);
  const [showDM, setShowDM] = useState(false);
  const [activeDMUser, setActiveDMUser] = useState(null);
  const [dmInput, setDmInput] = useState('');
  const [newCommName, setNewCommName] = useState('');
  const [newCommCat, setNewCommCat] = useState('Locality');
  const [showNewComm, setShowNewComm] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', handle: '', area: '', bio: '', igHandle: '' });
  const [showActivity, setShowActivity] = useState(false);

  const fileRef = useRef(null);
  const avatarRef = useRef(null);
  const showToast = (m) => { setToast(m); setTimeout(() => setToast(''), 2500); };

  // Firebase Auth Listener - Real
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setFirebaseUser(user);
        const userRef = ref(db, `users/${user.uid}`);
        const snap = await get(userRef);
        if (snap.exists()) {
          setProfile(snap.val());
          setShowWelcome(false);
        } else {
          setShowWelcome(true);
        }
      } else {
        setFirebaseUser(null);
        setProfile(null);
        setShowWelcome(true);
        signInAnonymously(auth).catch(() => showToast('Auth error real'));
      }
    });
    return () => unsub();
  }, [theme]);

  // Realtime Listeners - Posts, Communities - Real DB Singapore
  useEffect(() => {
    const postsRef = ref(db, 'posts');
    const unsubPosts = onValue(postsRef, (snap) => {
      const val = snap.val() || {};
      const arr = Object.entries(val).map(([id, data]) => ({ id, ...data })).sort((a, b) => b.created - a.created);
      setTodayItems(arr);
    });
    const commsRef = ref(db, 'communities');
    const unsubComms = onValue(commsRef, (snap) => {
      const val = snap.val() || {};
      const arr = Object.entries(val).map(([id, data]) => ({ id, ...data }));
      if (arr.length === 0) {
        // Seed real communities first time
        const seed = [
          { name: 'Kurnool Coders Real', cat: 'Coding', members: 12, gradient: 'linear-gradient(135deg,#3d3dff,#7a5cff)', area: 'Kurnool', trending: true, real: true, created: Date.now() },
          { name: 'Kurnool Cricket Real', cat: 'Cricket', members: 28, gradient: 'linear-gradient(135deg,#e0457b,#ff7a59)', area: 'Kurnool', trending: true, real: true, created: Date.now() - 1000 }
        ];
        seed.forEach(s => push(commsRef, s));
      } else setCommunities(arr);
    });
    return () => { unsubPosts(); unsubComms(); };
  }, []);

  const totalToday = todayItems.length;
  const doneToday = joinedToday.size;
  const progress = totalToday ? Math.round((doneToday / totalToday) * 100) : 0;

  // Real Signup with Firebase
  const handleRealSignup = async () => {
    const { name, handle, password, igHandle, area, bio } = signupForm;
    if (!name.trim() || !handle.trim() || !password.trim()) { showToast('Add name, username, password real'); return; }
    if (!firebaseUser) { showToast('Wait auth real...'); return; }
    try {
      const userData = { uid: firebaseUser.uid, name: name.trim(), handle: handle.trim().toLowerCase(), password: password.trim(), igHandle: igHandle.trim(), area: area.trim(), bio: bio.trim(), photo: null, verified: !!igHandle.trim(), real: true, referral: `crickclash.in/join/${handle.trim().toLowerCase()}`, created: Date.now() };
      await set(ref(db, `users/${firebaseUser.uid}`), userData);
      setProfile(userData); setShowWelcome(false); showToast(`Welcome @${userData.handle} Real ✓ Singapore DB`);
    } catch (e) { showToast('Signup error real: ' + e.message); }
  };
  const handleRealLogin = async () => {
    const { handle, password } = loginForm;
    if (!handle.trim() || !password.trim()) { showToast('Add username + password'); return; }
    try {
      const usersRef = ref(db, 'users');
      const snap = await get(usersRef);
      const users = snap.val() || {};
      const found = Object.values(users).find(u => u.handle === handle.toLowerCase() && u.password === password);
      if (!found) { showToast('Wrong username/password real'); return; }
      // Switch to that user (simple demo - in prod use custom auth)
      setProfile(found); setShowWelcome(false); showToast(`Welcome back @${found.handle} Real ✓`);
    } catch (e) { showToast('Login error: ' + e.message); }
  };
  const handleLogoutReal = async () => {
    if (!window.confirm('Logout real?')) return;
    await signOut(auth); setProfile(null); setShowWelcome(true); await signInAnonymously(auth);
  };

  const handleAvatar = async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f || !firebaseUser) return;
    const c = await compressImageReal(f);
    const updated = { ...profile, photo: c };
    await update(ref(db, `users/${firebaseUser.uid}`), { photo: c });
    setProfile(updated); showToast('Photo real ✓ Singapore');
  };
  const handlePhoto = async (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; const c = await compressImageReal(f); setPhotoPrev(c); };

  const publishReal = async () => {
    if (!createText.trim() && !photoPrev) { showToast('Add text or photo'); return; }
    if (!firebaseUser || !profile) { showToast('Login real first'); return; }
    const post = { title: createText.slice(0, 80), text: createText.slice(0, 500), photo: photoPrev, author: profile.name, handle: profile.handle, authorId: firebaseUser.uid, area: profile.area, verified: profile.verified, real: true, created: Date.now() };
    await push(ref(db, 'posts'), post);
    setCreateText(''); setPhotoPrev(null); setShowCreate(false); showToast('Published real ✓ Singapore DB');
  };
  const deletePostReal = async (id) => {
    if (!window.confirm('Delete post real?')) return;
    await remove(ref(db, `posts/${id}`)); showToast('Deleted real ✓');
  };
  const addCommentReal = async (postId) => {
    const txt = (commentInputs[postId] || '').trim(); if (!txt) return;
    const parentId = replyTo && replyTo.postId === postId ? replyTo.commentId : null;
    const comment = { id: Date.now().toString(), text: txt.slice(0, 300), author: profile.name, authorId: firebaseUser.uid, time: 'now', parentId, real: true, created: Date.now() };
    await push(ref(db, `posts/${postId}/comments`), comment);
    setCommentInputs((p) => ({ ...p, [postId]: '' })); setReplyTo(null); showToast('Comment real ✓');
  };
  const deleteCommentReal = async (postId, commentId) => {
    if (!window.confirm('Delete comment?')) return;
    const commRef = ref(db, `posts/${postId}/comments`);
    const snap = await get(commRef);
    const val = snap.val() || {};
    for (const [key, c] of Object.entries(val)) { if (c.id === commentId || c.parentId === commentId) await remove(ref(db, `posts/${postId}/comments/${key}`)); }
    showToast('Deleted real ✓');
  };
  const startReply = (postId, comment) => { setReplyTo({ postId, commentId: comment.id, author: comment.author }); };
  const toggleJoinToday = (id) => { const s = new Set(joinedToday); if (s.has(id)) s.delete(id); else s.add(id); setJoinedToday(s); };
  const toggleJoinComm = (id) => { const s = new Set(joinedComms); if (s.has(id)) s.delete(id); else s.add(id); setJoinedComms(s); };
  const createCommunityReal = async () => {
    if (!newCommName.trim()) { showToast('Add name real'); return; }
    const grads = ['linear-gradient(135deg,#3d3dff,#7a5cff)', 'linear-gradient(135deg,#0fa968,#16c4b5)', 'linear-gradient(135deg,#e0457b,#ff7a59)'];
    const c = { name: newCommName.trim(), cat: newCommCat, members: 1, gradient: grads[communities.length % grads.length], area: profile?.area || 'Kurnool', real: true, trending: false, created: Date.now() };
    await push(ref(db, 'communities'), c); setNewCommName(''); setShowNewComm(false); showToast('Community real ✓ Singapore');
  };
  const sendDM = async () => {
    if (!dmInput.trim() || !activeDMUser) return;
    const msg = { id: Date.now().toString(), text: dmInput.slice(0, 500), from: firebaseUser.uid, to: activeDMUser.id, real: true, created: Date.now() };
    await push(ref(db, `dms/${activeDMUser.id}`), msg); setDmInput('');
  };
  const openEditProfile = () => { setEditForm({ name: profile.name || '', handle: profile.handle || '', area: profile.area || '', bio: profile.bio || '', igHandle: profile.igHandle || '' }); setShowEditProfile(true); };
  const saveEditProfile = async () => {
    if (!editForm.name.trim()) { showToast('Add name'); return; }
    const updated = { ...profile, name: editForm.name.trim(), handle: editForm.handle.trim().toLowerCase(), area: editForm.area.trim(), bio: editForm.bio.trim(), igHandle: editForm.igHandle.trim(), verified: !!editForm.igHandle.trim() };
    await update(ref(db, `users/${firebaseUser.uid}`), updated); setProfile(updated); setShowEditProfile(false); showToast('Profile real ✓ Singapore');
  };

  const filteredComms = communities.filter(c => { const byCat = filter === 'All' || c.cat === filter; const bySearch = !search || c.name.toLowerCase().includes(search.toLowerCase()); return byCat && bySearch; });
  const discoverFiltered = communities.filter(c => { const byCat = discoverCat === 'All' || c.cat === discoverCat; const bySearch = !discoverSearch || c.name.toLowerCase().includes(discoverSearch.toLowerCase()); return byCat && bySearch; });
  const trendingComms = communities.filter(c => c.trending);

  const renderComments = (comments, postId, level = 0) => {
    return comments.map((c) => (
      <div key={c.id} style={{ marginLeft: level * 12, borderLeft: level > 0 ? '2px solid var(--border)' : 'none', paddingLeft: level > 0 ? 8 : 0, marginTop: 8 }}>
        <div style={{ display: 'flex', gap: 6 }}>
          <div style={{ width: 22, height: 22, borderRadius: 8, background: 'var(--chip)', display: 'grid', placeItems: 'center', fontSize: 11 }}>{c.author[0]}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12 }}><b>{c.author}</b> {c.parentId && <span style={{ color: 'var(--accent)' }}>↳ reply</span>}</div>
            <div style={{ fontSize: 13 }}>{c.text}</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <button className="chip" style={{ padding: '2px 8px', fontSize: 11, minHeight: 24 }} onClick={() => startReply(postId, c)}>Reply</button>
              {c.authorId === firebaseUser?.uid && <button className="chip" style={{ padding: '2px 8px', fontSize: 11, minHeight: 24, background: 'rgba(255,0,0,.1)' }} onClick={() => deleteCommentReal(postId, c.id)}>Delete</button>}
            </div>
          </div>
        </div>
        {c.children && c.children.length > 0 && <div>{renderComments(c.children, postId, level + 1)}</div>}
      </div>
    ));
  };

    return (
    <div className="gather-app">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;800&family=DM+Sans:wght@400;500;700&display=swap');
        :root{ --bg:#f4f5fa; --card:#ffffff; --text:#0f1230; --muted:#656a8a; --accent:#3d3dff; --on-accent:#ffffff; --border:#e3e5f0; --chip:#e9eaf6; --header:rgba(244,245,250,.88); --success:#14a05a; }
        *{box-sizing:border-box} .gather-app{max-width:560px;margin:0 auto;min-height:100vh;background:var(--bg);color:var(--text);font-family:'DM Sans',system-ui;padding-bottom:90px;position:relative}
        .header{position:sticky;top:0;z-index:20;display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:var(--header);backdrop-filter:blur(16px);border-bottom:1px solid var(--border)}
        .logo{display:flex;align-items:center;gap:8px;font-weight:800;font-family:'Bricolage Grotesque'} .logo-mark{width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#3d3dff,#ff6a4d);display:grid;place-items:center;color:#fff}
        .page{padding:16px} .card{background:var(--card);border:1px solid var(--border);border-radius:20px;padding:14px;margin-bottom:12px}
        .btn{border:0;border-radius:14px;padding:10px 16px;font-weight:600;cursor:pointer;min-height:44px} .btn.primary{background:var(--accent);color:var(--on-accent)} .btn.ghost{background:var(--chip);color:var(--text)} .btn.done{background:var(--success);color:#fff}
        .chip{border:1px solid var(--border);background:var(--chip);border-radius:20px;padding:8px 14px;font-size:13px;cursor:pointer;min-height:36px} .chip.active{background:var(--text);color:var(--bg)}
        .tile{width:150px;min-width:150px;border-radius:18px;padding:14px;color:#fff} .bottom-nav{position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:560px;display:flex;justify-content:space-around;align-items:center;background:var(--header);backdrop-filter:blur(16px);border-top:1px solid var(--border);padding:8px;z-index:30}
        .nav{border:0;background:transparent;display:flex;flex-direction:column;align-items:center;color:var(--muted);font-size:10px;min-width:44px;min-height:44px;cursor:pointer} .nav.active{color:var(--text);font-weight:700} .nav.create{width:52px;height:52px;border-radius:18px;background:linear-gradient(135deg,#3d3dff,#ff6a4d);color:#fff;font-size:26px;margin-top:-18px}
        .hero-num{font-family:'Bricolage Grotesque';font-size:76px;font-weight:800;line-height:.9} .progress{height:8px;background:var(--chip);border-radius:20px;overflow:hidden;margin-top:10px} .progress-bar{height:100%;background:linear-gradient(90deg,#3d3dff,#ff6a4d)}
        .sheet-bg{position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:40;display:grid;align-items:end} .sheet{background:var(--card);border-radius:24px 24px 0 0;padding:16px;max-height:88vh;overflow:auto}
        .toast{position:fixed;bottom:90px;left:50%;transform:translateX(-50%);background:var(--text);color:var(--bg);padding:10px 16px;border-radius:20px;font-size:13px;z-index:50}
        .input{width:100%;border:1px solid var(--border);background:var(--card);border-radius:14px;padding:12px;color:var(--text)} .photo{width:100%;border-radius:14px;margin-top:10px;max-height:320px;object-fit:cover}
        .welcome{position:fixed;inset:0;z-index:100;background:var(--bg);display:grid;place-items:center;padding:24px}
        .dm-bubble{max-width:75%;padding:10px 12px;border-radius:16px;font-size:13px;margin-bottom:6px} .dm-me{background:var(--accent);color:var(--on-accent);margin-left:auto} .dm-them{background:var(--chip);color:var(--text)}
      `}</style>

      <div className="header">
        <div className="logo"><div className="logo-mark">G</div>Gather.<span style={{ fontSize: 11, color: 'var(--muted)', marginLeft: 6 }}>{profile ? '@' + profile.handle + (profile.verified ? ' ✓' : '') : 'Real'} • SG</span></div>
        <div style={{ display: 'flex', gap: 6 }}><button className="chip" onClick={() => setShowDM(true)}>💬 DM</button><button className="chip" onClick={() => setShowActivity(true)}>🔔</button></div>
      </div>

      {showWelcome && (
        <div className="welcome">
          <div style={{ width: 360, maxWidth: '92vw', textAlign: 'left' }}>
            <div style={{ textAlign: 'center' }}><div className="logo-mark" style={{ width: 64, height: 64, margin: '0 auto', fontSize: 28 }}>G</div><div style={{ fontSize: 44, fontWeight: 800, fontFamily: 'Bricolage Grotesque', marginTop: 12 }}>Gather.</div><div style={{ color: 'var(--accent)', fontWeight: 600 }}>Firebase Real • Singapore DB</div></div>
            <div style={{ display: 'flex', gap: 8, marginTop: 18 }}><button className={authMode === 'login' ? 'chip active' : 'chip'} style={{ flex: 1 }} onClick={() => setAuthMode('login')}>Login Real</button><button className={authMode === 'signup' ? 'chip active' : 'chip'} style={{ flex: 1 }} onClick={() => setAuthMode('signup')}>Signup Real</button></div>
            {authMode === 'login' ? (
              <div style={{ marginTop: 16 }}>
                <input className="input" placeholder="@username e.g. anesh_real" value={loginForm.handle} onChange={(e) => setLoginForm({ ...loginForm, handle: e.target.value })} style={{ marginTop: 8 }} />
                <input className="input" type="password" placeholder="Password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} style={{ marginTop: 8 }} />
                <button className="btn primary" style={{ width: '100%', marginTop: 12 }} onClick={handleRealLogin}>Login Real ✓ Firebase</button>
              </div>
            ) : (
              <div style={{ marginTop: 16 }}>
                <input className="input" placeholder="Full Name real" value={signupForm.name} onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })} style={{ marginTop: 8 }} />
                <input className="input" placeholder="@username unique" value={signupForm.handle} onChange={(e) => setSignupForm({ ...signupForm, handle: e.target.value })} style={{ marginTop: 8 }} />
                <input className="input" type="password" placeholder="Password real" value={signupForm.password} onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })} style={{ marginTop: 8 }} />
                <input className="input" placeholder="IG handle optional @anesh_ig Verified" value={signupForm.igHandle} onChange={(e) => setSignupForm({ ...signupForm, igHandle: e.target.value })} style={{ marginTop: 8 }} />
                <input className="input" placeholder="Area e.g. Kurnool" value={signupForm.area} onChange={(e) => setSignupForm({ ...signupForm, area: e.target.value })} style={{ marginTop: 8 }} />
                <button className="btn primary" style={{ width: '100%', marginTop: 12 }} onClick={handleRealSignup}>Create Real Account ✓ Firebase SG</button>
                <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 8, textAlign: 'center' }}>No Instagram password - Only handle - Safe - Singapore DB - Real</div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'today' && (
        <div className="page">
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>{new Date().toLocaleDateString()} • @{profile?.handle} • Firebase SG Real</div>
          <div className="card" style={{ marginTop: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><div className="hero-num">{doneToday}/{totalToday}</div><div style={{ fontSize: 12, color: 'var(--muted)' }}>joined real</div></div><div className="progress"><div className="progress-bar" style={{ width: progress + '%' }} /></div></div>
          {todayItems.length === 0 ? <div className="card" style={{ textAlign: 'center' }}><div>🏜️ Nothing yet - Real - Firebase - First post create chey</div><button className="btn primary" style={{ width: '100%', marginTop: 10 }} onClick={() => setShowCreate(true)}>Create First Real Post</button></div> : todayItems.map((item) => {
            const comms = item.comments || {}; const tree = buildCommentTree(comms);
            return (
              <div key={item.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><div style={{ display: 'flex', gap: 10 }}><div style={{ width: 36, height: 36, borderRadius: 12, background: 'linear-gradient(135deg,#3d3dff,#ff6a4d)', color: '#fff', display: 'grid', placeItems: 'center' }}>{item.author[0]}</div><div><div style={{ fontWeight: 700 }}>{item.title} {item.verified && '✓'}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>@{item.handle} • {item.area}</div></div></div><button className="chip" onClick={() => deletePostReal(item.id)}>⋯</button></div>
                <div style={{ marginTop: 10 }}>{item.text}</div>{item.photo && <img src={item.photo} className="photo" alt="real" />}
                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}><button className={joinedToday.has(item.id) ? 'btn done' : 'btn ghost'} onClick={() => toggleJoinToday(item.id)}>{joinedToday.has(item.id) ? '✓ Done' : 'Join Real'}</button><button className="chip" onClick={() => setShowComments(showComments === item.id ? null : item.id)}>💬 {Object.keys(comms).length}</button><button className="chip" style={{ marginLeft: 'auto', background: 'rgba(255,0,0,.08)' }} onClick={() => deletePostReal(item.id)}>Delete</button></div>
                {showComments === item.id && (<div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 10 }}>{tree.length === 0 ? <div style={{ fontSize: 12, color: 'var(--muted)' }}>No comments</div> : renderComments(tree, item.id)}<div style={{ display: 'flex', gap: 6, marginTop: 10 }}><input className="input" placeholder="Add comment real…" value={commentInputs[item.id] || ''} onChange={(e) => setCommentInputs((p) => ({ ...p, [item.id]: e.target.value }))} /><button className="btn primary" onClick={() => addCommentReal(item.id)}>Send</button></div></div>)}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'discover' && (
        <div className="page">
          <div style={{ fontWeight: 800, fontSize: 20 }}>Discover Real - Firebase SG</div>
          <input className="input" placeholder="Search communities real…" value={discoverSearch} onChange={(e) => setDiscoverSearch(e.target.value)} style={{ marginTop: 12 }} />
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginTop: 12 }}>{CATS.map((c) => (<button key={c} className={discoverCat === c ? 'chip active' : 'chip'} onClick={() => setDiscoverCat(c)}>{c}</button>))}</div>
          {trendingComms.length > 0 && <><div style={{ fontWeight: 700, marginTop: 16 }}>🔥 Trending Real</div><div style={{ display: 'flex', gap: 10, overflowX: 'auto', marginTop: 8 }}>{trendingComms.map((c) => (<div key={c.id} className="tile" style={{ background: c.gradient }}><div className="tile-name">{c.name}</div><div style={{ fontSize: 11 }}>{c.area}</div></div>))}</div></>}
          <div style={{ fontWeight: 700, marginTop: 16 }}>Explore Real {discoverFiltered.length}</div>
          {discoverFiltered.map((c) => (<div key={c.id} className="card" style={{ display: 'flex', gap: 10, alignItems: 'center' }}><div style={{ width: 44, height: 44, borderRadius: 12, background: c.gradient }} /><div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{c.name}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.area} • {c.members} real</div></div><button className={joinedComms.has(c.id) ? 'btn done' : 'btn primary'} onClick={() => toggleJoinComm(c.id)}>{joinedComms.has(c.id) ? 'Joined' : 'Join'}</button></div>))}
        </div>
      )}

              {tab === 'communities' && (
        <div className="page">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><div style={{ fontWeight: 800, fontSize: 18 }}>Communities Real</div><button className="btn primary" style={{ padding: '8px 14px', fontSize: 13 }} onClick={() => setShowNewComm(true)}>+ Create</button></div>
          <div style={{ fontWeight: 700, marginTop: 16 }}>All Real {filteredComms.length} - Firebase SG</div>
          {filteredComms.map((c) => (<div key={c.id} className="card" style={{ display: 'flex', gap: 10, alignItems: 'center' }}><div style={{ width: 44, height: 44, borderRadius: 12, background: c.gradient }} /><div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{c.name}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.area} • Real</div></div><button className={joinedComms.has(c.id) ? 'btn done' : 'btn primary'} onClick={() => toggleJoinComm(c.id)}>{joinedComms.has(c.id) ? 'Joined' : 'Join'}</button></div>))}
        </div>
      )}

      {tab === 'profile' && profile && (
        <div className="page">
          <div className="card" style={{ background: 'linear-gradient(135deg,#3d3dff,#ff6a4d)', color: '#fff', border: 0, textAlign: 'center' }}>
            <button onClick={() => avatarRef.current && avatarRef.current.click()} style={{ width: 72, height: 72, borderRadius: 20, border: '3px solid rgba(255,255,255,.5)', background: profile.photo ? `url(${profile.photo}) center/cover` : 'rgba(255,255,255,.2)', fontSize: 32, color: '#fff' }}>{!profile.photo && profile.name[0]}</button>
            <input ref={avatarRef} type="file" accept="image/*" hidden onChange={handleAvatar} />
            <div style={{ fontWeight: 800, fontSize: 20, marginTop: 10 }}>{profile.name} {profile.verified && '✓ Verified'}</div>
            <div style={{ opacity: .9, fontSize: 13 }}>@{profile.handle} {profile.igHandle && `• IG: ${profile.igHandle}`} • {profile.area}</div>
            <div style={{ opacity: .85, fontSize: 12, marginTop: 6 }}>{profile.bio}</div>
            <div style={{ opacity: .8, fontSize: 10, marginTop: 8, background: 'rgba(255,255,255,.2)', padding: '6px 10px', borderRadius: 10, display: 'inline-block' }}>🔗 {profile.referral} - Firebase SG</div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 12 }}><button className="btn ghost" style={{ background: 'rgba(255,255,255,.2)', color: '#fff' }} onClick={openEditProfile}>✏️ Edit</button><button className="btn ghost" style={{ background: 'rgba(0,0,0,.2)', color: '#fff' }} onClick={handleLogoutReal}>Logout</button></div>
          </div>
          <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--muted)', marginTop: 16 }}>© 2026 Production By ANESH – Firebase Real Only – Singapore DB – {profile.uid.slice(0, 8)}</div>
        </div>
      )}

      <div className="bottom-nav">
        <button className={tab === 'today' ? 'nav active' : 'nav'} onClick={() => setTab('today')}><span style={{ fontSize: 20 }}>☀️</span><span>Today</span></button>
        <button className={tab === 'discover' ? 'nav active' : 'nav'} onClick={() => setTab('discover')}><span style={{ fontSize: 20 }}>🧭</span><span>Discover</span></button>
        <button className="nav create" onClick={() => setShowCreate(true)}>+</button>
        <button className={tab === 'communities' ? 'nav active' : 'nav'} onClick={() => setTab('communities')}><span style={{ fontSize: 20 }}>👥</span><span>Communities</span></button>
        <button className={tab === 'profile' ? 'nav active' : 'nav'} onClick={() => setTab('profile')}><span style={{ fontSize: 20 }}>🙂</span><span>Profile</span></button>
      </div>

      {showCreate && (
        <div className="sheet-bg" onClick={() => setShowCreate(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}><span>Create Real - Firebase SG</span><button className="chip" onClick={() => setShowCreate(false)}>✕</button></div>
            <textarea className="input" placeholder="Write something real…" value={createText} onChange={(e) => setCreateText(e.target.value)} style={{ marginTop: 12, minHeight: 90 }} />
            <button className="btn ghost" style={{ width: '100%', marginTop: 10, border: '1px dashed var(--border)' }} onClick={() => fileRef.current && fileRef.current.click()}>📷 Add Photo Real</button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={handlePhoto} />
            {photoPrev && <img src={photoPrev} className="photo" alt="real" />}
            <button className="btn primary" style={{ width: '100%', marginTop: 12 }} onClick={publishReal}>Publish Real ✓ Firebase SG</button>
          </div>
        </div>
      )}

      {showDM && (
        <div className="sheet-bg" onClick={() => setShowDM(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ height: '85vh', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}><span>💬 DM Real - Firebase</span><button className="chip" onClick={() => setShowDM(false)}>✕</button></div>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)', fontSize: 13 }}>DM coming soon - Firebase real - Users list from Realtime DB</div>
          </div>
        </div>
      )}

      {showEditProfile && (
        <div className="sheet-bg" onClick={() => setShowEditProfile(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontWeight: 700, fontSize: 18 }}>Edit Profile Real - Firebase SG</div>
            <input className="input" placeholder="Name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} style={{ marginTop: 12 }} />
            <input className="input" placeholder="@handle" value={editForm.handle} onChange={(e) => setEditForm({ ...editForm, handle: e.target.value })} style={{ marginTop: 8 }} />
            <input className="input" placeholder="IG handle @anesh_ig" value={editForm.igHandle} onChange={(e) => setEditForm({ ...editForm, igHandle: e.target.value })} style={{ marginTop: 8 }} />
            <input className="input" placeholder="Area" value={editForm.area} onChange={(e) => setEditForm({ ...editForm, area: e.target.value })} style={{ marginTop: 8 }} />
            <textarea className="input" placeholder="Bio" value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} style={{ marginTop: 8, minHeight: 60 }} />
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}><button className="btn ghost" style={{ flex: 1 }} onClick={() => setShowEditProfile(false)}>Cancel</button><button className="btn primary" style={{ flex: 1 }} onClick={saveEditProfile}>Save Real ✓ SG</button></div>
          </div>
        </div>
      )}

      {showNewComm && (
        <div className="sheet-bg" onClick={() => setShowNewComm(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontWeight: 700 }}>+ Create Real Community - Firebase SG</div>
            <input className="input" placeholder="Community name real" value={newCommName} onChange={(e) => setNewCommName(e.target.value)} style={{ marginTop: 12 }} />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>{CATS.slice(1).map((c) => (<button key={c} className={newCommCat === c ? 'chip active' : 'chip'} onClick={() => setNewCommCat(c)}>{c}</button>))}</div>
            <button className="btn primary" style={{ width: '100%', marginTop: 12 }} onClick={createCommunityReal}>Create Real ✓ Firebase</button>
          </div>
        </div>
      )}

      {showActivity && (
        <div className="sheet-bg" onClick={() => setShowActivity(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontWeight: 700 }}>Activity Real - Firebase SG - @{profile?.handle}</div>
            <div style={{ marginTop: 10, fontSize: 13, color: 'var(--muted)' }}>Singapore DB connected - Real posts {todayItems.length} - Communities {communities.length}</div>
            <button className="btn ghost" style={{ width: '100%', marginTop: 12 }} onClick={() => setShowActivity(false)}>Close</button>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
            }
