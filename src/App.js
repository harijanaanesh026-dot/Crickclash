import React, { useState, useEffect, useRef } from 'react';
import './App.css';

const INTERESTS = ["Coding", "Sports", "Music", "Movies", "Gaming", "Design", "Running", "Food", "Startups", "Photography"];
const CATS = ["All", "College", "City", "Locality", "Coding", "Cricket", "Sports", "Music"];

const DEFAULT_REAL_USER = { id: 'guest', name: "Guest", handle: "guest", area: "", bio: "", photo: null, igHandle: "", verified: false, real: false };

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
function loadReal(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } }
function saveReal(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }

function buildCommentTree(comments) {
  const map = {}; const roots = [];
  comments.forEach((c) => { map[c.id] = { ...c, children: [] }; });
  comments.forEach((c) => { if (c.parentId && map[c.parentId]) map[c.parentId].children.push(map[c.id]); else roots.push(map[c.id]); });
  return roots;
}

const AUTH_KEY = 'gather_real_auth_users';
const SESSION_KEY = 'gather_real_session';

export default function App() {
  const [theme, setTheme] = useState(() => loadReal('gather_real_theme', 'light'));
  const [tab, setTab] = useState('today');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [discoverSearch, setDiscoverSearch] = useState('');
  const [discoverCat, setDiscoverCat] = useState('All');
  const [showWelcome, setShowWelcome] = useState(() => !localStorage.getItem(SESSION_KEY));
  const [authMode, setAuthMode] = useState('login'); // login or signup
  const [step, setStep] = useState(1);
  const [selectedInterests, setSelectedInterests] = useState([]);
  const [loginForm, setLoginForm] = useState({ handle: '', password: '' });
  const [signupForm, setSignupForm] = useState({ name: '', handle: '', password: '', igHandle: '', area: '', bio: '' });

  const [todayItems, setTodayItems] = useState(() => loadReal('gather_real_today', []));
  const [communities, setCommunities] = useState(() => loadReal('gather_real_comms', [
    { id: 1, name: 'Kurnool Coders Real', cat: 'Coding', members: 12, gradient: 'linear-gradient(135deg,#3d3dff,#7a5cff)', area: 'Kurnool', desc: 'Real coders only', real: true, trending: true },
    { id: 2, name: 'Kurnool Cricket Real', cat: 'Cricket', members: 28, gradient: 'linear-gradient(135deg,#e0457b,#ff7a59)', area: 'Kurnool', desc: 'Real cricket', real: true, trending: true },
    { id: 3, name: 'City Runners Real', cat: 'Sports', members: 8, gradient: 'linear-gradient(135deg,#0fa968,#16c4b5)', area: 'City', desc: 'Real runners', real: true, trending: false }
  ]));
  const [joinedComms, setJoinedComms] = useState(() => new Set(loadReal('gather_real_joined_comms', [])));
  const [joinedToday, setJoinedToday] = useState(() => new Set(loadReal('gather_real_joined_today', [])));
  const [pollVotes, setPollVotes] = useState(() => loadReal('gather_real_votes', {}));
  const [mySpace, setMySpace] = useState(() => loadReal('gather_real_myspace', []));
  const [profile, setProfile] = useState(() => loadReal(SESSION_KEY, DEFAULT_REAL_USER));
  const [commentsData, setCommentsData] = useState(() => loadReal('gather_real_comments', {}));
  const [commPosts, setCommPosts] = useState(() => loadReal('gather_real_comm_posts', {}));
  const [dms, setDms] = useState(() => loadReal('gather_real_dms', {}));
  const [dmUsers, setDmUsers] = useState(() => loadReal('gather_real_dm_users', [{ id: 'friend1', name: 'Kurnool Coder', handle: 'kcoder', area: 'Kurnool', photo: null }]));

  const [showCreate, setShowCreate] = useState(false);
  const [createText, setCreateText] = useState('');
  const [photoPrev, setPhotoPrev] = useState(null);
  const [toast, setToast] = useState('');
  const [showComments, setShowComments] = useState(null);
  const [commentInputs, setCommentInputs] = useState({});
  const [replyTo, setReplyTo] = useState(null);
  const [showActivity, setShowActivity] = useState(false);
  const [showDM, setShowDM] = useState(false);
  const [activeDMUser, setActiveDMUser] = useState(null);
  const [dmInput, setDmInput] = useState('');
  const [newCommName, setNewCommName] = useState('');
  const [newCommCat, setNewCommCat] = useState('Locality');
  const [showNewComm, setShowNewComm] = useState(false);
  const [areaInput, setAreaInput] = useState(() => loadReal('gather_real_area', ''));
  const [bioInput, setBioInput] = useState(() => loadReal('gather_real_bio', ''));
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', handle: '', area: '', bio: '', igHandle: '' });

  const fileRef = useRef(null);
  const avatarRef = useRef(null);
  const showToast = (m) => { setToast(m); setTimeout(() => setToast(''), 2500); };

  useEffect(() => { document.documentElement.setAttribute('data-theme', theme); saveReal('gather_real_theme', theme); }, [theme]);
  useEffect(() => { saveReal('gather_real_today', todayItems); }, [todayItems]);
  useEffect(() => { saveReal('gather_real_comms', communities); }, [communities]);
  useEffect(() => { saveReal('gather_real_joined_comms', [...joinedComms]); }, [joinedComms]);
  useEffect(() => { saveReal('gather_real_joined_today', [...joinedToday]); }, [joinedToday]);
  useEffect(() => { saveReal('gather_real_votes', pollVotes); }, [pollVotes]);
  useEffect(() => { saveReal('gather_real_myspace', mySpace); }, [mySpace]);
  useEffect(() => { saveReal(SESSION_KEY, profile); }, [profile]);
  useEffect(() => { saveReal('gather_real_comments', commentsData); }, [commentsData]);
  useEffect(() => { saveReal('gather_real_dms', dms); }, [dms]);

  const totalToday = todayItems.length;
  const doneToday = joinedToday.size + Object.keys(pollVotes).length;
  const progress = totalToday ? Math.round((doneToday / totalToday) * 100) : 0;

  // REAL AUTH - Unique
  const handleRealSignup = () => {
    const { name, handle, password, igHandle, area, bio } = signupForm;
    if (!name.trim() || !handle.trim() || !password.trim()) { showToast('Add name, username, password real'); return; }
    if (handle.includes(' ')) { showToast('Username lo space vaddu real'); return; }
    const users = loadReal(AUTH_KEY, []);
    if (users.find(u => u.handle.toLowerCase() === handle.toLowerCase())) { showToast('Username taken real - Vere username try chey'); return; }
    const newUser = { id: Date.now().toString(), name: name.trim(), handle: handle.trim().toLowerCase(), password: password.trim(), igHandle: igHandle.trim(), area: area.trim(), bio: bio.trim(), photo: null, verified: !!igHandle.trim(), real: true, joined: new Date().toISOString(), referral: `crickclash.in/join/${handle.trim().toLowerCase()}` };
    users.push(newUser); saveReal(AUTH_KEY, users); saveReal(SESSION_KEY, newUser); setProfile(newUser); setAreaInput(area); setBioInput(bio); setShowWelcome(false); localStorage.setItem('gather_real_done', 'true'); showToast(`Welcome @${newUser.handle} Real ✓ Verified ${newUser.verified ? '✓' : ''}`);
  };
  const handleRealLogin = () => {
    const { handle, password } = loginForm;
    if (!handle.trim() || !password.trim()) { showToast('Add username + password real'); return; }
    const users = loadReal(AUTH_KEY, []);
    const user = users.find(u => u.handle.toLowerCase() === handle.toLowerCase() && u.password === password);
    if (!user) { showToast('Wrong username or password real - Try signup'); return; }
    saveReal(SESSION_KEY, user); setProfile(user); setShowWelcome(false); localStorage.setItem('gather_real_done', 'true'); showToast(`Welcome back @${user.handle} Real ✓`);
  };
  const handleLogoutReal = () => {
    if (!window.confirm('Logout real?')) return;
    localStorage.removeItem(SESSION_KEY); localStorage.removeItem('gather_real_done'); setProfile(DEFAULT_REAL_USER); setShowWelcome(true); setAuthMode('login'); showToast('Logged out real');
  };

  const handleAvatar = async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const c = await compressImageReal(f);
    const updated = { ...profile, photo: c };
    setProfile(updated);
    const users = loadReal(AUTH_KEY, []); const idx = users.findIndex(u => u.id === profile.id); if (idx !== -1) { users[idx] = { ...users[idx], photo: c }; saveReal(AUTH_KEY, users); }
    showToast('Photo real ✓');
  };
  const handlePhoto = async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return; const c = await compressImageReal(f); setPhotoPrev(c);
  };

  const addCommentReal = (postId) => {
    const txt = (commentInputs[postId] || '').trim(); if (!txt) return;
    const parentId = replyTo && replyTo.postId === postId ? replyTo.commentId : null;
    const newComment = { id: Date.now(), text: txt.slice(0, 300), author: profile.name || 'ANESH', authorId: profile.id, time: 'now', parentId: parentId, real: true };
    setCommentsData((prev) => ({ ...prev, [postId]: [...(prev[postId] || []), newComment] }));
    setCommentInputs((p) => ({ ...p, [postId]: '' })); setReplyTo(null); showToast(parentId ? 'Reply real ✓' : 'Comment real ✓');
  };
  const deleteCommentReal = (postId, commentId) => {
    if (!window.confirm('Delete comment + replies?')) return;
    const all = commentsData[postId] || []; const toDelete = new Set([commentId]); let changed = true;
    while (changed) { changed = false; all.forEach((c) => { if (c.parentId && toDelete.has(c.parentId) && !toDelete.has(c.id)) { toDelete.add(c.id); changed = true; } }); }
    setCommentsData((prev) => ({ ...prev, [postId]: (prev[postId] || []).filter((c) => !toDelete.has(c.id)) })); showToast('Deleted real ✓');
  };
  const startReply = (postId, comment) => { setReplyTo({ postId, commentId: comment.id, author: comment.author }); };
  const toggleJoinToday = (id) => { const s = new Set(joinedToday); if (s.has(id)) s.delete(id); else s.add(id); setJoinedToday(s); };
  const toggleJoinComm = (id) => { const s = new Set(joinedComms); if (s.has(id)) s.delete(id); else s.add(id); setJoinedComms(s); showToast(s.has(id) ? 'Joined real ✓' : 'Left'); };
  const createCommunityReal = () => {
    if (!newCommName.trim()) { showToast('Add name real'); return; }
    const grads = ['linear-gradient(135deg,#3d3dff,#7a5cff)', 'linear-gradient(135deg,#0fa968,#16c4b5)', 'linear-gradient(135deg,#e0457b,#ff7a59)'];
    const c = { id: Date.now(), name: newCommName.trim(), cat: newCommCat, members: 1, gradient: grads[communities.length % grads.length], area: areaInput || 'Kurnool', desc: 'Real community', real: true, trending: false };
    setCommunities([c, ...communities]); setJoinedComms((s) => new Set([...s, c.id])); setNewCommName(''); setShowNewComm(false); showToast('Community real ✓');
  };
  const publishReal = () => {
    if (!createText.trim() && !photoPrev) { showToast('Add text or photo'); return; }
    const post = { id: Date.now(), title: createText.slice(0, 80), text: createText.slice(0, 500), photo: photoPrev, author: profile.name, handle: profile.handle, time: 'now', real: true, area: profile.area || areaInput, verified: profile.verified };
    setTodayItems((t) => [post, ...t]); setMySpace((m) => [post, ...m]); setCreateText(''); setPhotoPrev(null); setShowCreate(false); showToast('Published real ✓');
  };
  const deletePostReal = (id, from) => {
    if (!window.confirm('Delete post?')) return;
    if (from === 'today') setTodayItems((t) => t.filter((p) => p.id !== id)); else setMySpace((m) => m.filter((p) => p.id !== id)); showToast('Deleted real ✓');
  };
  const sendDM = () => {
    if (!dmInput.trim() || !activeDMUser) return;
    const msg = { id: Date.now(), text: dmInput.slice(0, 500), from: 'me', to: activeDMUser.id, time: 'now', real: true };
    setDms((prev) => ({ ...prev, [activeDMUser.id]: [...(prev[activeDMUser.id] || []), msg] })); setDmInput('');
    setTimeout(() => { const reply = { id: Date.now() + 1, text: 'Got it real ✓', from: activeDMUser.id, to: 'me', time: 'now', real: true }; setDms((prev) => ({ ...prev, [activeDMUser.id]: [...(prev[activeDMUser.id] || []), reply] })); }, 800);
  };
  const openEditProfile = () => { setEditForm({ name: profile.name || '', handle: profile.handle || '', area: profile.area || areaInput || '', bio: profile.bio || bioInput || '', igHandle: profile.igHandle || '' }); setShowEditProfile(true); };
  const saveEditProfile = () => {
    if (!editForm.name.trim()) { showToast('Add name real'); return; }
    const updated = { ...profile, name: editForm.name.trim(), handle: editForm.handle.trim().toLowerCase() || profile.handle, area: editForm.area.trim(), bio: editForm.bio.trim(), igHandle: editForm.igHandle.trim(), verified: !!editForm.igHandle.trim() };
    setProfile(updated); setAreaInput(editForm.area.trim()); setBioInput(editForm.bio.trim());
    const users = loadReal(AUTH_KEY, []); const idx = users.findIndex(u => u.id === profile.id); if (idx !== -1) { users[idx] = updated; saveReal(AUTH_KEY, users); }
    setShowEditProfile(false); showToast('Profile updated real ✓' + (updated.verified ? ' Verified ✓' : ''));
  };

  const filteredComms = communities.filter((c) => {
    const byCat = filter === 'All' || c.cat === filter;
    const bySearch = !search || c.name.toLowerCase().includes(search.toLowerCase());
    return byCat && bySearch;
  });
  const discoverFiltered = communities.filter((c) => {
    const byCat = discoverCat === 'All' || c.cat === discoverCat;
    const bySearch = !discoverSearch || c.name.toLowerCase().includes(discoverSearch.toLowerCase()) || c.area.toLowerCase().includes(discoverSearch.toLowerCase());
    return byCat && bySearch;
  });
  const trendingComms = communities.filter(c => c.trending);

  const renderComments = (comments, postId, level = 0) => {
    return comments.map((c) => (
      <div key={c.id} style={{ marginLeft: level * 12, borderLeft: level > 0 ? '2px solid var(--border)' : 'none', paddingLeft: level > 0 ? 8 : 0, marginTop: 8 }}>
        <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
          <div style={{ width: 22, height: 22, borderRadius: 8, background: 'var(--chip)', display: 'grid', placeItems: 'center', fontSize: 11 }}>{c.author[0]}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12 }}><b>{c.author}</b> <span style={{ color: 'var(--muted)' }}>{c.time}</span> {c.parentId && <span style={{ color: 'var(--accent)', fontSize: 11 }}>↳ reply</span>}</div>
            <div style={{ fontSize: 13, marginTop: 2 }}>{c.text}</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <button className="chip" style={{ padding: '2px 8px', fontSize: 11, minHeight: 24 }} onClick={() => startReply(postId, c)}>Reply</button>
              {c.authorId === profile.id && <button className="chip" style={{ padding: '2px 8px', fontSize: 11, minHeight: 24, background: 'rgba(255,0,0,.1)' }} onClick={() => deleteCommentReal(postId, c.id)}>Delete</button>}
            </div>
          </div>
        </div>
        {c.children && c.children.length > 0 && <div style={{ marginTop: 4 }}>{renderComments(c.children, postId, level + 1)}</div>}
      </div>
    ));
  };

  return (
    <div className="gather-app">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;800&family=DM+Sans:wght@400;500;700&display=swap');
        :root{ --bg:#f4f5fa; --card:#ffffff; --text:#0f1230; --muted:#656a8a; --accent:#3d3dff; --on-accent:#ffffff; --coral:#ff6a4d; --border:#e3e5f0; --chip:#e9eaf6; --header:rgba(244,245,250,.88); --success:#14a05a; }
        [data-theme="dark"]{ --bg:#0d0f20; --card:#171a34; --text:#eef0ff; --muted:#9a9fc4; --accent:#8c8cff; --on-accent:#0d0f20; --coral:#ff8566; --border:#262a4d; --chip:#20244a; --header:rgba(13,15,32,.88); --success:#4ade80; }
        *{box-sizing:border-box} .gather-app{max-width:560px;margin:0 auto;min-height:100vh;background:var(--bg);color:var(--text);font-family:'DM Sans',system-ui;position:relative;padding-bottom:90px}
        .header{position:sticky;top:0;z-index:20;display:flex;justify-content:space-between;align-items:center;padding:12px 16px;backdrop-filter:blur(16px);background:var(--header);border-bottom:1px solid var(--border)}
        .logo{display:flex;align-items:center;gap:8px;font-family:'Bricolage Grotesque';font-weight:800} .logo-mark{width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#3d3dff,#ff6a4d);display:grid;place-items:center;color:#fff}
        .page{padding:16px} .card{background:var(--card);border:1px solid var(--border);border-radius:20px;padding:14px;margin-bottom:12px}
        .btn{border:0;border-radius:14px;padding:10px 16px;font-weight:600;cursor:pointer;min-height:44px} .btn.primary{background:var(--accent);color:var(--on-accent)} .btn.ghost{background:var(--chip);color:var(--text)} .btn.done{background:var(--success);color:#fff}
        .chip{border:1px solid var(--border);background:var(--chip);border-radius:20px;padding:8px 14px;font-size:13px;cursor:pointer;min-height:36px} .chip.active{background:var(--text);color:var(--bg)}
        .tile{width:150px;min-width:150px;border-radius:18px;padding:14px;color:#fff;cursor:pointer} .tile-name{font-weight:700;margin-top:32px}
        .bottom-nav{position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:560px;display:flex;justify-content:space-around;align-items:center;background:var(--header);backdrop-filter:blur(16px);border-top:1px solid var(--border);padding:8px;z-index:30}
        .nav{border:0;background:transparent;display:flex;flex-direction:column;align-items:center;color:var(--muted);font-size:10px;min-width:44px;min-height:44px;cursor:pointer} .nav.active{color:var(--text);font-weight:700} .nav.create{width:52px;height:52px;border-radius:18px;background:linear-gradient(135deg,#3d3dff,#ff6a4d);color:#fff;font-size:26px;margin-top:-18px;box-shadow:0 8px 20px rgba(61,61,255,.3)}
        .hero-num{font-family:'Bricolage Grotesque';font-size:76px;font-weight:800;line-height:.9} .progress{height:8px;background:var(--chip);border-radius:20px;overflow:hidden;margin-top:10px} .progress-bar{height:100%;background:linear-gradient(90deg,#3d3dff,#ff6a4d)}
        .sheet-bg{position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:40;display:grid;align-items:end} .sheet{background:var(--card);border-radius:24px 24px 0 0;padding:16px;max-height:88vh;overflow:auto}
        .toast{position:fixed;bottom:90px;left:50%;transform:translateX(-50%);background:var(--text);color:var(--bg);padding:10px 16px;border-radius:20px;font-size:13px;z-index:50}
        .input{width:100%;border:1px solid var(--border);background:var(--card);border-radius:14px;padding:12px;color:var(--text)} .photo{width:100%;border-radius:14px;margin-top:10px;max-height:320px;object-fit:cover}
        .welcome{position:fixed;inset:0;z-index:100;background:radial-gradient(600px 400px at 20% 10%, rgba(61,61,255,.12), transparent), radial-gradient(500px 300px at 90% 80%, rgba(255,106,77,.12), transparent), var(--bg);display:grid;place-items:center;padding:24px;text-align:center}
        .dm-bubble{max-width:75%;padding:10px 12px;border-radius:16px;font-size:13px;margin-bottom:6px} .dm-me{background:var(--accent);color:var(--on-accent);margin-left:auto;border-bottom-right-radius:4px} .dm-them{background:var(--chip);color:var(--text);border-bottom-left-radius:4px}
        .auth-input{width:100%;border:1px solid var(--border);background:var(--card);border-radius:12px;padding:12px;margin-top:8px;color:var(--text)}
      `}</style>

      <div className="header">
        <div className="logo"><div className="logo-mark">G</div>Gather.<span style={{ fontWeight: 400, fontSize: 11, color: 'var(--muted)', marginLeft: 6 }}>{profile.real ? '@' + profile.handle : 'Real'} {profile.verified && '✓'}</span></div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="chip" onClick={() => setShowDM(true)}>💬 DM</button>
          <button className="chip" onClick={() => setShowActivity(true)}>🔔</button>
        </div>
      </div>

      {showWelcome && (
        <div className="welcome">
          <div style={{ width: 360, maxWidth: '92vw', textAlign: 'left' }}>
            <div style={{ textAlign: 'center' }}>
              <div className="logo-mark" style={{ width: 64, height: 64, borderRadius: 18, margin: '0 auto', fontSize: 28 }}>G</div>
              <div style={{ fontFamily: 'Bricolage Grotesque', fontSize: 44, fontWeight: 800, marginTop: 12 }}>Gather.</div>
              <div style={{ color: 'var(--accent)', fontWeight: 600 }}>Show up, don’t scroll. Real Only.</div>
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
              <button className={authMode === 'login' ? 'chip active' : 'chip'} style={{ flex: 1 }} onClick={() => setAuthMode('login')}>Login Real</button>
              <button className={authMode === 'signup' ? 'chip active' : 'chip'} style={{ flex: 1 }} onClick={() => setAuthMode('signup')}>Signup Real</button>
            </div>

            {authMode === 'login' ? (
              <div style={{ marginTop: 16 }}>
                <div style={{ fontWeight: 700, fontSize: 18 }}>Login Real - Unique Username</div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>Instagram password kadu - Mana app password only - Safe real</div>
                <input className="auth-input" placeholder="@username unique - e.g. anesh_real" value={loginForm.handle} onChange={(e) => setLoginForm({ ...loginForm, handle: e.target.value })} />
                <input className="auth-input" type="password" placeholder="Password real - Mana app ke" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} />
                <button className="btn primary" style={{ width: '100%', marginTop: 14, padding: 14 }} onClick={handleRealLogin}>Login Real ✓</button>
                <div style={{ fontSize: 11, color: 'var(--muted)', textAlign: 'center', marginTop: 10 }}>No account? Signup meedha click chey - Early @username free - Attraction real</div>
              </div>
            ) : (
              <div style={{ marginTop: 16 }}>
                <div style={{ fontWeight: 700, fontSize: 18 }}>Signup Real - Unique + Instagram Link</div>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4, background: 'var(--chip)', padding: 8, borderRadius: 10 }}>🔥 Attraction: @username unique - First 100 ki special - Instagram handle link cheste Verified ✓ badge - Users attraction real</div>
                <input className="auth-input" placeholder="Full Name real - e.g. ANESH" value={signupForm.name} onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })} />
                <input className="auth-input" placeholder="@username unique - e.g. anesh_real - No space" value={signupForm.handle} onChange={(e) => setSignupForm({ ...signupForm, handle: e.target.value })} />
                <input className="auth-input" type="password" placeholder="Password real - Mana app ke separate" value={signupForm.password} onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })} />
                <input className="auth-input" placeholder="Instagram handle optional - @anesh_ig - Verified badge kosam" value={signupForm.igHandle} onChange={(e) => setSignupForm({ ...signupForm, igHandle: e.target.value })} />
                <input className="auth-input" placeholder="My area real - e.g. Kurnool, AP" value={signupForm.area} onChange={(e) => setSignupForm({ ...signupForm, area: e.target.value })} />
                <textarea className="auth-input" placeholder="Short bio real" value={signupForm.bio} onChange={(e) => setSignupForm({ ...signupForm, bio: e.target.value })} style={{ minHeight: 60 }} />
                <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 6 }}>🔒 We never ask Instagram password - Only handle link optional - Safe real - Verified ✓ if you add IG handle</div>
                <button className="btn primary" style={{ width: '100%', marginTop: 14, padding: 14 }} onClick={handleRealSignup}>Create Real Account + Get @username ✓</button>
                <div style={{ fontSize: 11, color: 'var(--muted)', textAlign: 'center', marginTop: 10 }}>Your referral: crickclash.in/join/{signupForm.handle || 'yourname'} - Share WhatsApp - Users attraction real</div>
              </div>
            )}

            {step === 1 && authMode === 'signup' && (
              <div style={{ marginTop: 16, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                <div style={{ fontWeight: 700 }}>What are you into? Real</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>{INTERESTS.map((i) => (<button key={i} className={selectedInterests.includes(i) ? 'chip active' : 'chip'} onClick={() => setSelectedInterests((s) => s.includes(i) ? s.filter((x) => x !== i) : [...s, i])} style={{ fontSize: 12 }}>{i}</button>))}</div>
              </div>
            )}
            <div style={{ fontSize: 10, color: 'var(--muted)', textAlign: 'center', marginTop: 14 }}>© 2026 Production By ANESH - Real Only - www.crickclash.in</div>
          </div>
        </div>
      )}

      {tab === 'today' && (
        <div className="page">
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} • @{profile.handle} • Real</div>
          <div className="card" style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><div className="hero-num">{doneToday}/{totalToday || 0}</div><div style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'right' }}>things you<br />joined real</div></div>
            <div className="progress"><div className="progress-bar" style={{ width: progress + '%' }} /></div>
          </div>
          {todayItems.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 24 }}>
              <div style={{ fontSize: 40 }}>🏜️</div>
              <div style={{ fontWeight: 800, marginTop: 8 }}>Nothing here yet – Real</div>
              <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 6 }}>No fake. Tap + to create first real post - @{profile.handle}</div>
              <button className="btn primary" style={{ width: '100%', marginTop: 14 }} onClick={() => setShowCreate(true)}>Create First Real Post</button>
            </div>
          ) : todayItems.map((item) => {
            const allComments = commentsData[item.id] || [];
            const tree = buildCommentTree(allComments);
            return (
              <div key={item.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <div style={{ width: 36, height: 36, borderRadius: 12, background: 'linear-gradient(135deg,#3d3dff,#ff6a4d)', color: '#fff', display: 'grid', placeItems: 'center' }}>{item.author[0]}</div>
                    <div><div style={{ fontWeight: 700, display: 'flex', gap: 6 }}>{item.title} {item.verified && <span style={{ background: 'var(--success)', color: '#fff', fontSize: 8, padding: '2px 6px', borderRadius: 8 }}>✓ Verified</span>}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>@{item.handle} • {item.time} • {item.area}</div></div>
                  </div>
                  <button className="chip" style={{ minHeight: 28, padding: '4px 8px' }} onClick={() => deletePostReal(item.id, 'today')}>⋯</button>
                </div>
                <div style={{ marginTop: 10 }}>{item.text}</div>
                {item.photo && <img src={item.photo} className="photo" alt="real" />}
                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  <button className={joinedToday.has(item.id) ? 'btn done' : 'btn ghost'} onClick={() => toggleJoinToday(item.id)}>{joinedToday.has(item.id) ? '✓ Done' : 'Join Real'}</button>
                  <button className="chip" onClick={() => setShowComments(showComments === item.id ? null : item.id)}>💬 {allComments.length}</button>
                  <button className="chip" style={{ marginLeft: 'auto', background: 'rgba(255,0,0,.08)' }} onClick={() => deletePostReal(item.id, 'today')}>Delete</button>
                </div>
                {showComments === item.id && (
                  <div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                    {replyTo && replyTo.postId === item.id && <div style={{ fontSize: 11, background: 'var(--chip)', padding: '6px 10px', borderRadius: 10, marginBottom: 8, display: 'flex', justifyContent: 'space-between' }}><span>Replying to <b>{replyTo.author}</b></span><button className="chip" style={{ padding: '2px 8px', minHeight: 20 }} onClick={() => setReplyTo(null)}>Cancel</button></div>}
                    {tree.length === 0 ? <div style={{ fontSize: 12, color: 'var(--muted)' }}>No comments yet – Be first real.</div> : renderComments(tree, item.id)}
                    <div style={{ display: 'flex', gap: 6, marginTop: 10 }}><input className="input" placeholder={replyTo && replyTo.postId === item.id ? 'Reply to ' + replyTo.author + '…' : 'Add real comment…'} value={commentInputs[item.id] || ''} onChange={(e) => setCommentInputs((p) => ({ ...p, [item.id]: e.target.value }))} onKeyDown={(e) => { if (e.key === 'Enter') addCommentReal(item.id); }} /><button className="btn primary" onClick={() => addCommentReal(item.id)}>Send</button></div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'discover' && (
        <div className="page">
          <div style={{ fontWeight: 800, fontSize: 20, fontFamily: 'Bricolage Grotesque' }}>Discover Real</div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>Find real communities near you - No fake - Trending real only</div>
          <input className="input" placeholder="Search real communities, area, cricket, coding…" value={discoverSearch} onChange={(e) => setDiscoverSearch(e.target.value)} style={{ marginTop: 12 }} />
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginTop: 12, paddingBottom: 4 }}>{CATS.map((c) => (<button key={c} className={discoverCat === c ? 'chip active' : 'chip'} onClick={() => setDiscoverCat(c)}>{c}</button>))}</div>
          
          {trendingComms.length > 0 && (
            <>
              <div style={{ fontWeight: 700, marginTop: 16, display: 'flex', alignItems: 'center', gap: 6 }}>🔥 Trending Real {trendingComms.length}</div>
              <div style={{ display: 'flex', gap: 10, overflowX: 'auto', marginTop: 8 }}>
                {trendingComms.filter(c => !discoverSearch || c.name.toLowerCase().includes(discoverSearch.toLowerCase())).map((c) => (
                  <div key={c.id} className="tile" style={{ background: c.gradient }} onClick={() => { setTab('communities'); setFilter(c.cat); }}>
                    <div>🔥</div><div className="tile-name">{c.name}</div><div style={{ fontSize: 11 }}>{c.area} • {c.members} real</div>
                  </div>
                ))}
              </div>
            </>
          )}

          <div style={{ fontWeight: 700, marginTop: 16 }}>Explore Real {discoverFiltered.length}</div>
          {discoverFiltered.length === 0 ? <div className="card" style={{ fontSize: 13, color: 'var(--muted)', marginTop: 8 }}>No communities found real - Try other search - Or create your own real community + button</div> : discoverFiltered.map((c) => (
            <div key={c.id} className="card" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: c.gradient, display: 'grid', placeItems: 'center', color: '#fff' }}>🏘️</div>
              <div style={{ flex: 1 }}><div style={{ fontWeight: 600, display: 'flex', gap: 6 }}>{c.name} {c.trending && <span style={{ background: 'var(--coral)', color: '#fff', fontSize: 8, padding: '2px 6px', borderRadius: 8 }}>🔥 Trending</span>}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.area} • {c.members} members real • {c.cat} • Real</div></div>
              <button className={joinedComms.has(c.id) ? 'btn done' : 'btn primary'} onClick={() => toggleJoinComm(c.id)}>{joinedComms.has(c.id) ? 'Joined' : 'Join'}</button>
            </div>
          ))}
          <button className="btn ghost" style={{ width: '100%', marginTop: 12 }} onClick={() => setShowNewComm(true)}>+ Create Your Real Community - Attraction real</button>
        </div>
      )}

              {tab === 'communities' && (
        <div className="page">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: 800, fontSize: 18 }}>Communities Real</div>
            <button className="btn primary" style={{ padding: '8px 14px', fontSize: 13 }} onClick={() => setShowNewComm(true)}>+ Create</button>
          </div>
          <input className="input" placeholder="Search my communities…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ marginTop: 12 }} />
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginTop: 12 }}>{CATS.map((c) => (<button key={c} className={filter === c ? 'chip active' : 'chip'} onClick={() => setFilter(c)}>{c}</button>))}</div>
          <div style={{ fontWeight: 700, marginTop: 16 }}>Your Communities {joinedComms.size} - Real</div>
          {[...joinedComms].length === 0 ? <div className="card" style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>No communities joined yet - Go to Discover tab - Join real</div> : <div style={{ display: 'flex', gap: 10, overflowX: 'auto', marginTop: 8 }}>{[...joinedComms].map((id) => { const c = communities.find((x) => x.id === id); return c ? <div key={id} className="tile" style={{ background: c.gradient }}><div className="tile-name">{c.name}</div><div style={{ fontSize: 11 }}>{c.area}</div></div> : null; })}</div>}
          <div style={{ fontWeight: 700, marginTop: 16 }}>All Real {filteredComms.length}</div>
          {filteredComms.map((c) => (<div key={c.id} className="card" style={{ display: 'flex', gap: 10, alignItems: 'center' }}><div style={{ width: 44, height: 44, borderRadius: 12, background: c.gradient }} /><div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{c.name}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.area} • {c.members} real • {c.cat}</div></div><button className={joinedComms.has(c.id) ? 'btn done' : 'btn primary'} onClick={() => toggleJoinComm(c.id)}>{joinedComms.has(c.id) ? 'Joined' : 'Join'}</button></div>))}
        </div>
      )}

      {tab === 'profile' && (
        <div className="page">
          <div className="card" style={{ background: 'linear-gradient(135deg,#3d3dff,#ff6a4d)', color: '#fff', border: 0, textAlign: 'center' }}>
            <button onClick={() => avatarRef.current && avatarRef.current.click()} style={{ width: 72, height: 72, borderRadius: 20, border: '3px solid rgba(255,255,255,.5)', background: profile.photo ? `url(${profile.photo}) center/cover` : 'rgba(255,255,255,.2)', fontSize: 32, color: '#fff' }}>{!profile.photo && (profile.name ? profile.name[0] : '😎')}</button>
            <input ref={avatarRef} type="file" accept="image/*" hidden onChange={handleAvatar} />
            <div style={{ fontWeight: 800, fontSize: 20, marginTop: 10 }}>{profile.name} {profile.verified && <span style={{ background: '#fff', color: '#3d3dff', fontSize: 10, padding: '2px 8px', borderRadius: 10 }}>✓ Verified Real</span>}</div>
            <div style={{ opacity: .9, fontSize: 13 }}>@{profile.handle} {profile.igHandle && `• IG: ${profile.igHandle}`}</div>
            <div style={{ opacity: .85, fontSize: 12, marginTop: 6 }}>{profile.bio || 'Real bio'} • {profile.area || 'Add area real'}</div>
            <div style={{ opacity: .8, fontSize: 10, marginTop: 8, background: 'rgba(255,255,255,.2)', padding: '6px 10px', borderRadius: 10, display: 'inline-block' }}>🔗 {profile.referral || `crickclash.in/join/${profile.handle}`} - Share - Attraction</div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 12 }}>
              <button className="btn ghost" style={{ background: 'rgba(255,255,255,.2)', color: '#fff' }} onClick={openEditProfile}>✏️ Edit Profile Real</button>
              <button className="btn ghost" style={{ background: 'rgba(0,0,0,.2)', color: '#fff' }} onClick={handleLogoutReal}>Logout</button>
            </div>
          </div>
          <div className="card" style={{ marginTop: 12 }}>
            <div style={{ fontWeight: 700 }}>My Space Real {mySpace.length}</div>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>Your real posts - Only you can see - Real</div>
            {mySpace.length === 0 ? <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>No posts yet real - Create from + button</div> : mySpace.map((p) => (<div key={p.id} className="card" style={{ marginTop: 8 }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><div style={{ fontWeight: 600 }}>{p.title}</div><button className="chip" style={{ background: 'rgba(255,0,0,.08)', fontSize: 11 }} onClick={() => deletePostReal(p.id, 'myspace')}>Delete</button></div><div style={{ fontSize: 12 }}>{p.text.slice(0, 100)}</div>{p.photo && <img src={p.photo} className="photo" alt="real" />}</div>))}
          </div>
          <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--muted)', marginTop: 16 }}>© 2026 Production By ANESH – Real Only – www.crickclash.in – Early @username - Unique</div>
        </div>
      )}

      {/* BOTTOM NAV - 5 ONLY - DM NOT HERE - Only top header - Your photo exact style */}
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
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}><span>Create Real - @{profile.handle}</span><button className="chip" onClick={() => setShowCreate(false)}>✕</button></div>
            <textarea className="input" placeholder="Write something real - No fake…" value={createText} onChange={(e) => setCreateText(e.target.value)} style={{ marginTop: 12, minHeight: 90 }} />
            <button className="btn ghost" style={{ width: '100%', marginTop: 10, border: '1px dashed var(--border)' }} onClick={() => fileRef.current && fileRef.current.click()}>📷 Add Photo Real - Auto compress</button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={handlePhoto} />
            {photoPrev && <img src={photoPrev} className="photo" alt="real" />}
            <button className="btn primary" style={{ width: '100%', marginTop: 12, padding: 14 }} onClick={publishReal}>Publish Real ✓ - @{profile.handle} {profile.verified && '✓'}</button>
          </div>
        </div>
      )}

      {showDM && (
        <div className="sheet-bg" onClick={() => setShowDM(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ height: '85vh', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
              <span>💬 DM Real - Only Top</span><button className="chip" onClick={() => setShowDM(false)}>✕</button>
            </div>
            {!activeDMUser ? (
              <div style={{ marginTop: 12 }}>
                {dmUsers.map((u) => (
                  <div key={u.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => setActiveDMUser(u)}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><div style={{ width: 36, height: 36, borderRadius: 12, background: 'var(--chip)', display: 'grid', placeItems: 'center' }}>👤</div><div><div style={{ fontWeight: 600 }}>{u.name}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{(dms[u.id] || []).slice(-1)[0]?.text?.slice(0, 30) || 'No messages yet real'}</div></div></div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{(dms[u.id] || []).length} msgs</div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                  <button className="chip" onClick={() => setActiveDMUser(null)}>←</button>
                  <div style={{ fontWeight: 700 }}>{activeDMUser.name}</div>
                </div>
                <div style={{ flex: 1, overflowY: 'auto', padding: '12px 0' }}>
                  {(dms[activeDMUser.id] || []).length === 0 ? <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--muted)', marginTop: 20 }}>No messages yet - Start real</div> : (dms[activeDMUser.id] || []).map((m) => (<div key={m.id} style={{ display: 'flex', justifyContent: m.from === 'me' ? 'flex-end' : 'flex-start', marginBottom: 6 }}><div className={m.from === 'me' ? 'dm-bubble dm-me' : 'dm-bubble dm-them'}>{m.text}</div></div>))}
                </div>
                <div style={{ display: 'flex', gap: 8, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                  <input className="input" placeholder="Message real…" value={dmInput} onChange={(e) => setDmInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') sendDM(); }} />
                  <button className="btn primary" onClick={sendDM}>Send</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {showEditProfile && (
        <div className="sheet-bg" onClick={() => setShowEditProfile(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontWeight: 700, fontSize: 18 }}>Edit Profile Real {profile.verified && '✓ Verified'}</div>
            <div style={{ marginTop: 12 }}>
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 6 }}>Name Real</div><input className="input" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              <div style={{ fontWeight: 600, fontSize: 13, marginTop: 12, marginBottom: 6 }}>@Handle Real - Unique</div><input className="input" value={editForm.handle} onChange={(e) => setEditForm({ ...editForm, handle: e.target.value })} />
              <div style={{ fontWeight: 600, fontSize: 13, marginTop: 12, marginBottom: 6 }}>Instagram Handle - Verified badge kosam</div><input className="input" placeholder="@anesh_ig - Add cheste Verified ✓" value={editForm.igHandle} onChange={(e) => setEditForm({ ...editForm, igHandle: e.target.value })} />
              <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 4 }}>Add IG handle → Auto Verified ✓ badge - Users attraction real</div>
              <div style={{ fontWeight: 600, fontSize: 13, marginTop: 12, marginBottom: 6 }}>My Area Real</div><input className="input" value={editForm.area} onChange={(e) => setEditForm({ ...editForm, area: e.target.value })} />
              <div style={{ fontWeight: 600, fontSize: 13, marginTop: 12, marginBottom: 6 }}>Bio Real</div><textarea className="input" value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} style={{ minHeight: 80 }} />
              <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 6, background: 'var(--chip)', padding: 8, borderRadius: 10 }}>🔗 Referral: crickclash.in/join/{editForm.handle} - Share - Unique attraction real</div>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button className="btn ghost" style={{ flex: 1 }} onClick={() => setShowEditProfile(false)}>Cancel</button>
              <button className="btn primary" style={{ flex: 1 }} onClick={saveEditProfile}>Save Real ✓ {editForm.igHandle && 'Verified ✓'}</button>
            </div>
          </div>
        </div>
      )}

      {showNewComm && (
        <div className="sheet-bg" onClick={() => setShowNewComm(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontWeight: 700 }}>+ Create Real Community</div>
            <input className="input" placeholder="Community name real" value={newCommName} onChange={(e) => setNewCommName(e.target.value)} style={{ marginTop: 12 }} />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>{CATS.slice(1).map((c) => (<button key={c} className={newCommCat === c ? 'chip active' : 'chip'} onClick={() => setNewCommCat(c)}>{c}</button>))}</div>
            <button className="btn primary" style={{ width: '100%', marginTop: 12 }} onClick={createCommunityReal}>Create Real ✓</button>
          </div>
        </div>
      )}

      {showActivity && (
        <div className="sheet-bg" onClick={() => setShowActivity(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontWeight: 700 }}>Activity Real - @{profile.handle}</div>
            <div style={{ marginTop: 10, fontSize: 13, color: 'var(--muted)' }}>Real activity only - No fake - Early user @{profile.handle} {profile.verified && '✓'}</div>
            <button className="btn ghost" style={{ width: '100%', marginTop: 12 }} onClick={() => setShowActivity(false)}>Close</button>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
                                                                                                                              }
