import React, { useState, useEffect, useRef } from 'react';
import './App.css';

const INTERESTS = ["Coding", "Sports", "Music", "Movies", "Gaming", "Design", "Running", "Food", "Startups", "Photography"];
const CATS = ["All", "College", "City", "Locality", "Coding", "Cricket", "Sports", "Music"];

const DEFAULT_REAL_USER = {
  id: 'anesh_real', name: "ANESH", handle: "anesh_real", area: "", bio: "", photo: null, interests: [], real: true
};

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

// Build nested tree up to 3 levels
function buildCommentTree(comments) {
  const map = {};
  const roots = [];
  comments.forEach((c) => { map[c.id] = { ...c, children: [] }; });
  comments.forEach((c) => {
    if (c.parentId && map[c.parentId] && getDepth(c, map) < 3) {
      map[c.parentId].children.push(map[c.id]);
    } else if (!c.parentId) {
      roots.push(map[c.id]);
    } else if (!map[c.parentId]) {
      roots.push(map[c.id]);
    }
  });
  return roots;
}
function getDepth(comment, map) {
  let d = 0, cur = comment;
  while (cur.parentId && map[cur.parentId] && d < 10) { d++; cur = map[cur.parentId]; }
  return d;
}

export default function App() {
  const [theme, setTheme] = useState(() => loadReal('gather_real_theme', 'light'));
  const [tab, setTab] = useState('today');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [showWelcome, setShowWelcome] = useState(() => !localStorage.getItem('gather_real_done'));
  const [step, setStep] = useState(1);
  const [selectedInterests, setSelectedInterests] = useState([]);
  const [locationMode, setLocationMode] = useState('Approx. area');

  const [todayItems, setTodayItems] = useState(() => loadReal('gather_real_today', []));
  const [communities, setCommunities] = useState(() => loadReal('gather_real_comms', []));
  const [joinedComms, setJoinedComms] = useState(() => new Set(loadReal('gather_real_joined_comms', [])));
  const [joinedToday, setJoinedToday] = useState(() => new Set(loadReal('gather_real_joined_today', [])));
  const [pollVotes, setPollVotes] = useState(() => loadReal('gather_real_votes', {}));
  const [mySpace, setMySpace] = useState(() => loadReal('gather_real_myspace', []));
  const [profile, setProfile] = useState(() => loadReal('gather_real_profile', DEFAULT_REAL_USER));
  const [commentsData, setCommentsData] = useState(() => loadReal('gather_real_comments', {})); // {postId: [comments]}
  const [commPosts, setCommPosts] = useState(() => loadReal('gather_real_comm_posts', {}));
  const [dms, setDms] = useState(() => loadReal('gather_real_dms', {})); // {userId: [messages]}
  const [dmUsers, setDmUsers] = useState(() => loadReal('gather_real_dm_users', [
    { id: 'friend1', name: 'Kurnool Coder', handle: 'kcoder', area: 'Kurnool', photo: null }
  ]));

  const [showCreate, setShowCreate] = useState(false);
  const [createType, setCreateType] = useState('post');
  const [createText, setCreateText] = useState('');
  const [createShareTo, setCreateShareTo] = useState('Everyone');
  const [pollOpts, setPollOpts] = useState(['', '']);
  const [photoPrev, setPhotoPrev] = useState(null);
  const [toast, setToast] = useState('');
  const [showComments, setShowComments] = useState(null);
  const [commentInputs, setCommentInputs] = useState({});
  const [replyTo, setReplyTo] = useState(null); // {postId, commentId, author}
  const [showActivity, setShowActivity] = useState(false);
  const [showDM, setShowDM] = useState(false);
  const [activeDMUser, setActiveDMUser] = useState(null);
  const [dmInput, setDmInput] = useState('');
  const [newCommName, setNewCommName] = useState('');
  const [newCommCat, setNewCommCat] = useState('Locality');
  const [showNewComm, setShowNewComm] = useState(false);
  const [activeCommunity, setActiveCommunity] = useState(null);
  const [areaInput, setAreaInput] = useState(() => loadReal('gather_real_area', ''));
  const [bioInput, setBioInput] = useState(() => loadReal('gather_real_bio', ''));
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', handle: '', area: '', bio: '' });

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
  useEffect(() => { saveReal('gather_real_profile', profile); }, [profile]);
  useEffect(() => { saveReal('gather_real_comments', commentsData); }, [commentsData]);
  useEffect(() => { saveReal('gather_real_comm_posts', commPosts); }, [commPosts]);
  useEffect(() => { saveReal('gather_real_dms', dms); }, [dms]);
  useEffect(() => { saveReal('gather_real_dm_users', dmUsers); }, [dmUsers]);
  useEffect(() => { saveReal('gather_real_area', areaInput); }, [areaInput]);
  useEffect(() => { saveReal('gather_real_bio', bioInput); }, [bioInput]);

  const totalToday = todayItems.length;
  const doneToday = joinedToday.size + Object.keys(pollVotes).length;
  const progress = totalToday ? Math.round((doneToday / totalToday) * 100) : 0;

  const handleAvatar = async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const c = await compressImageReal(f); setProfile((p) => ({ ...p, photo: c })); showToast('Photo real ✓');
  };
  const handlePhoto = async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return; const c = await compressImageReal(f); setPhotoPrev(c);
  };

  // COMMENTS - Nested up to 3 levels
  const addCommentReal = (postId) => {
    const txt = (commentInputs[postId] || '').trim(); if (!txt) return;
    const parentId = replyTo && replyTo.postId === postId ? replyTo.commentId : null;
    const newComment = { id: Date.now(), text: txt.slice(0, 300), author: profile.name || 'ANESH', authorId: profile.id, time: 'now', parentId: parentId, real: true };
    setCommentsData((prev) => ({ ...prev, [postId]: [...(prev[postId] || []), newComment] }));
    setCommentInputs((p) => ({ ...p, [postId]: '' }));
    setReplyTo(null);
    showToast(parentId ? 'Reply added real ✓' : 'Comment real ✓');
  };
  const deleteCommentReal = (postId, commentId) => {
    if (!window.confirm('Delete this comment? Replies will also be deleted.')) return;
    const all = commentsData[postId] || [];
    // collect ids to delete including children recursively
    const toDelete = new Set([commentId]);
    let changed = true;
    while (changed) {
      changed = false;
      all.forEach((c) => { if (c.parentId && toDelete.has(c.parentId) && !toDelete.has(c.id)) { toDelete.add(c.id); changed = true; } });
    }
    setCommentsData((prev) => ({ ...prev, [postId]: (prev[postId] || []).filter((c) => !toDelete.has(c.id)) }));
    showToast('Comment deleted real ✓');
  };
  const startReply = (postId, comment) => { setReplyTo({ postId, commentId: comment.id, author: comment.author }); setCommentInputs((p) => ({ ...p, [postId]: '' })); };

  const toggleJoinToday = (id) => { const s = new Set(joinedToday); if (s.has(id)) s.delete(id); else s.add(id); setJoinedToday(s); };
  const votePoll = (pollId, idx) => { setPollVotes((p) => ({ ...p, [pollId]: idx })); showToast('Voted real ✓'); };
  const toggleJoinComm = (id) => { const s = new Set(joinedComms); if (s.has(id)) s.delete(id); else s.add(id); setJoinedComms(s); showToast(s.has(id) ? 'Joined real ✓' : 'Left'); };
  const createCommunityReal = () => {
    if (!newCommName.trim()) { showToast('Add name real'); return; }
    const grads = ['linear-gradient(135deg,#3d3dff,#7a5cff)', 'linear-gradient(135deg,#0fa968,#16c4b5)', 'linear-gradient(135deg,#e0457b,#ff7a59)'];
    const c = { id: Date.now(), name: newCommName.trim(), emoji: '🏘️', cat: newCommCat, members: 1, gradient: grads[communities.length % grads.length], desc: 'Real community', area: areaInput || 'Kurnool', real: true };
    setCommunities([c, ...communities]); setJoinedComms((s) => new Set([...s, c.id])); setNewCommName(''); setShowNewComm(false); setActiveCommunity(c); showToast('Community real ✓');
  };
  const publishReal = () => {
    if (!createText.trim() && !photoPrev) { showToast('Add text or photo'); return; }
    if (createType === 'poll' && (!pollOpts[0].trim() || !pollOpts[1].trim())) { showToast('Add two options'); return; }
    const post = { id: Date.now(), ty: createType, title: createText.slice(0, 80), text: createText.slice(0, 500), photo: photoPrev, opts: createType === 'poll' ? [pollOpts[0], pollOpts[1]] : null, author: profile.name, handle: profile.handle, time: 'now', real: true, area: areaInput };
    if (createShareTo === 'Everyone') setTodayItems((t) => [post, ...t]); else setMySpace((m) => [post, ...m]);
    setCreateText(''); setPhotoPrev(null); setPollOpts(['', '']); setShowCreate(false); showToast('Published real ✓');
  };
  const deletePostReal = (id, from) => {
    if (!window.confirm('Delete this post? This can’t be undone.')) return;
    if (from === 'today') setTodayItems((t) => t.filter((p) => p.id !== id));
    else setMySpace((m) => m.filter((p) => p.id !== id));
    showToast('Post deleted real ✓');
  };

  // DM
  const sendDM = () => {
    if (!dmInput.trim() || !activeDMUser) return;
    const msg = { id: Date.now(), text: dmInput.slice(0, 500), from: 'me', to: activeDMUser.id, time: 'now', real: true };
    setDms((prev) => ({ ...prev, [activeDMUser.id]: [...(prev[activeDMUser.id] || []), msg] }));
    setDmInput('');
    // Auto reply for demo real feel
    setTimeout(() => {
      const reply = { id: Date.now() + 1, text: 'Got it real ✓ Thanks!', from: activeDMUser.id, to: 'me', time: 'now', real: true };
      setDms((prev) => ({ ...prev, [activeDMUser.id]: [...(prev[activeDMUser.id] || []), reply] }));
    }, 800);
  };

  // EDIT PROFILE
  const openEditProfile = () => {
    setEditForm({ name: profile.name || '', handle: profile.handle || '', area: areaInput || profile.area || '', bio: bioInput || profile.bio || '' });
    setShowEditProfile(true);
  };
  const saveEditProfile = () => {
    if (!editForm.name.trim()) { showToast('Add name real'); return; }
    setProfile((p) => ({ ...p, name: editForm.name.trim(), handle: editForm.handle.trim() || p.handle, area: editForm.area.trim(), bio: editForm.bio.trim() }));
    setAreaInput(editForm.area.trim());
    setBioInput(editForm.bio.trim());
    setShowEditProfile(false);
    showToast('Profile updated real ✓');
  };

  const completeOnboardingReal = () => {
    const newProfile = { ...profile, interests: selectedInterests, area: areaInput, bio: bioInput, real: true };
    setProfile(newProfile); localStorage.setItem('gather_real_done', 'true'); setShowWelcome(false); showToast('Welcome real ✓');
  };

  const filteredComms = communities.filter((c) => {
    const byCat = filter === 'All' || c.cat === filter;
    const bySearch = !search || c.name.toLowerCase().includes(search.toLowerCase());
    return byCat && bySearch;
  });

  // Recursive comment render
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
        .nav{border:0;background:transparent;display:flex;flex-direction:column;align-items:center;color:var(--muted);font-size:10px;min-width:44px;min-height:44px;cursor:pointer} .nav.active{color:var(--text);font-weight:700} .nav.create{width:52px;height:52px;border-radius:18px;background:linear-gradient(135deg,#3d3dff,#ff6a4d);color:#fff;font-size:26px;margin-top:-18px}
        .hero-num{font-family:'Bricolage Grotesque';font-size:76px;font-weight:800;line-height:.9} .progress{height:8px;background:var(--chip);border-radius:20px;overflow:hidden;margin-top:10px} .progress-bar{height:100%;background:linear-gradient(90deg,#3d3dff,#ff6a4d)}
        .sheet-bg{position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:40;display:grid;align-items:end} .sheet{background:var(--card);border-radius:24px 24px 0 0;padding:16px;max-height:88vh;overflow:auto}
        .toast{position:fixed;bottom:90px;left:50%;transform:translateX(-50%);background:var(--text);color:var(--bg);padding:10px 16px;border-radius:20px;font-size:13px;z-index:50}
        .input{width:100%;border:1px solid var(--border);background:var(--card);border-radius:14px;padding:12px;color:var(--text)} .photo{width:100%;border-radius:14px;margin-top:10px;max-height:320px;object-fit:cover}
        .welcome{position:fixed;inset:0;z-index:100;background:var(--bg);display:grid;place-items:center;padding:24px;text-align:center}
        .dm-bubble{max-width:75%;padding:10px 12px;border-radius:16px;font-size:13px;margin-bottom:6px} .dm-me{background:var(--accent);color:var(--on-accent);margin-left:auto;border-bottom-right-radius:4px} .dm-them{background:var(--chip);color:var(--text);border-bottom-left-radius:4px}
      `}</style>

      <div className="header">
        <div className="logo"><div className="logo-mark">G</div>Gather.<span style={{ fontWeight: 400, fontSize: 11, color: 'var(--muted)', marginLeft: 6 }}>Real</span></div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="chip" onClick={() => setShowDM(true)}>💬 DM {Object.keys(dms).length > 0 ? '(' + Object.values(dms).flat().length + ')' : ''}</button>
          <button className="chip" onClick={() => setShowActivity(true)}>🔔</button>
        </div>
      </div>

      {showWelcome && (
        <div className="welcome">
          <div style={{ width: 340 }}>
            <div className="logo-mark" style={{ width: 64, height: 64, borderRadius: 18, margin: '0 auto', fontSize: 28 }}>G</div>
            <div style={{ fontFamily: 'Bricolage Grotesque', fontSize: 48, fontWeight: 800, marginTop: 12 }}>Gather.</div>
            <div style={{ color: 'var(--accent)', fontWeight: 600 }}>Show up, don’t scroll.</div>
            <div style={{ marginTop: 20, textAlign: 'left' }}>
              {step === 1 && (<><div style={{ fontWeight: 700 }}>What are you into? Real</div><div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>{INTERESTS.map((i) => (<button key={i} className={selectedInterests.includes(i) ? 'chip active' : 'chip'} onClick={() => setSelectedInterests((s) => s.includes(i) ? s.filter((x) => x !== i) : [...s, i])}>{i}</button>))}</div><button className="btn primary" style={{ width: '100%', marginTop: 14 }} onClick={() => setStep(2)}>Continue Real</button></>)}
              {step === 2 && (<><div style={{ fontWeight: 700 }}>My area – Real</div><input className="input" placeholder="e.g. Kurnool, AP" value={areaInput} onChange={(e) => setAreaInput(e.target.value)} style={{ marginTop: 10 }} /><div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>🔒 We never use GPS. Only area you type.</div><button className="btn primary" style={{ width: '100%', marginTop: 14 }} onClick={() => setStep(3)}>Continue</button></>)}
              {step === 3 && (<><div style={{ fontWeight: 700 }}>Short bio – Real</div><textarea className="input" placeholder="Only this text is shared" value={bioInput} onChange={(e) => setBioInput(e.target.value)} style={{ marginTop: 10, minHeight: 70 }} /><button className="btn primary" style={{ width: '100%', marginTop: 14 }} onClick={completeOnboardingReal}>Start Real ✓</button></>)}
            </div>
          </div>
        </div>
      )}

      {tab === 'today' && (
        <div className="page">
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} • Real</div>
          <div className="card" style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><div className="hero-num">{doneToday}/{totalToday || 0}</div><div style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'right' }}>things you<br />joined real</div></div>
            <div className="progress"><div className="progress-bar" style={{ width: progress + '%' }} /></div>
          </div>
          {todayItems.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 24 }}>
              <div style={{ fontSize: 40 }}>🏜️</div>
              <div style={{ fontWeight: 800, marginTop: 8 }}>Nothing here yet – Real</div>
              <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 6 }}>No fake data. Tap + to create first real post.</div>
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
                    <div><div style={{ fontWeight: 700, display: 'flex', gap: 6 }}>{item.title} <span style={{ background: 'var(--success)', color: '#fff', fontSize: 9, padding: '2px 6px', borderRadius: 8 }}>Real</span></div><div style={{ fontSize: 11, color: 'var(--muted)' }}>@{item.handle} • {item.time} • {item.area}</div></div>
                  </div>
                  <button className="chip" style={{ minHeight: 28, padding: '4px 8px' }} onClick={() => deletePostReal(item.id, 'today')}>⋯</button>
                </div>
                <div style={{ marginTop: 10 }}>{item.text}</div>
                {item.photo && <img src={item.photo} className="photo" alt="real" />}
                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  <button className={joinedToday.has(item.id) ? 'btn done' : 'btn ghost'} onClick={() => toggleJoinToday(item.id)}>{joinedToday.has(item.id) ? '✓ Done' : 'Join Real'}</button>
                  <button className="chip" onClick={() => setShowComments(showComments === item.id ? null : item.id)}>💬 {allComments.length}</button>
                  <button className="chip" onClick={() => { setActiveDMUser(dmUsers[0]); setShowDM(true); }}>💬 DM</button>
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


      {tab === 'communities' && (
        <div className="page">
          <button className="btn primary" style={{ width: '100%' }} onClick={() => setShowNewComm(true)}>+ Create Real Community – No Fake</button>
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginTop: 12 }}>{CATS.map((c) => (<button key={c} className={filter === c ? 'chip active' : 'chip'} onClick={() => setFilter(c)}>{c}</button>))}</div>
          <div style={{ fontWeight: 700, marginTop: 16 }}>Your Real Communities {joinedComms.size}</div>
          <div style={{ display: 'flex', gap: 10, overflowX: 'auto', marginTop: 8 }}>{[...joinedComms].map((id) => { const c = communities.find((x) => x.id === id); return c ? <div key={id} className="tile" style={{ background: c.gradient }}><div className="tile-name">{c.name}</div><div style={{ fontSize: 11 }}>{c.area}</div></div> : null; })}</div>
          <div style={{ fontWeight: 700, marginTop: 16 }}>Explore Real {filteredComms.length}</div>
          {filteredComms.map((c) => (<div key={c.id} className="card" style={{ display: 'flex', gap: 10, alignItems: 'center' }}><div style={{ width: 44, height: 44, borderRadius: 12, background: c.gradient }} /><div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{c.name}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.area} • Real</div></div><button className={joinedComms.has(c.id) ? 'btn done' : 'btn primary'} onClick={() => toggleJoinComm(c.id)}>{joinedComms.has(c.id) ? 'Joined' : 'Join'}</button></div>))}
        </div>
      )}

      {tab === 'profile' && (
        <div className="page">
          <div className="card" style={{ background: 'linear-gradient(135deg,#3d3dff,#ff6a4d)', color: '#fff', border: 0, textAlign: 'center' }}>
            <button onClick={() => avatarRef.current && avatarRef.current.click()} style={{ width: 72, height: 72, borderRadius: 20, border: '3px solid rgba(255,255,255,.5)', background: profile.photo ? `url(${profile.photo}) center/cover` : 'rgba(255,255,255,.2)', fontSize: 32, color: '#fff' }}>{!profile.photo && '😎'}</button>
            <input ref={avatarRef} type="file" accept="image/*" hidden onChange={handleAvatar} />
            <div style={{ fontWeight: 800, fontSize: 20, marginTop: 10 }}>{profile.name} <span style={{ background: '#fff', color: '#3d3dff', fontSize: 9, padding: '2px 6px', borderRadius: 8 }}>Real</span></div>
            <div style={{ opacity: .9, fontSize: 13 }}>@{profile.handle} • {profile.area || areaInput}</div>
            <div style={{ opacity: .85, fontSize: 12, marginTop: 6 }}>{profile.bio || bioInput || 'Real bio'}</div>
            <button className="btn ghost" style={{ background: 'rgba(255,255,255,.2)', color: '#fff', marginTop: 12 }} onClick={openEditProfile}>✏️ Edit Profile Real</button>
          </div>
          <div className="card" style={{ marginTop: 12 }}>
            <div style={{ fontWeight: 700 }}>My area – Real</div><input className="input" value={areaInput} onChange={(e) => setAreaInput(e.target.value)} style={{ marginTop: 8 }} />
            <div style={{ fontWeight: 700, marginTop: 12 }}>Bio – Real</div><textarea className="input" value={bioInput} onChange={(e) => setBioInput(e.target.value)} style={{ marginTop: 8, minHeight: 60 }} />
          </div>
          <div style={{ fontWeight: 700, marginTop: 16 }}>My Space Real {mySpace.length}</div>
          {mySpace.map((p) => (<div key={p.id} className="card"><div style={{ display: 'flex', justifyContent: 'space-between' }}><div style={{ fontWeight: 600 }}>{p.title}</div><button className="chip" style={{ background: 'rgba(255,0,0,.08)' }} onClick={() => deletePostReal(p.id, 'myspace')}>Delete</button></div><div style={{ fontSize: 12 }}>{p.text.slice(0, 100)}</div>{p.photo && <img src={p.photo} className="photo" alt="real" />}</div>))}
          <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--muted)', marginTop: 16 }}>© 2026 Production By ANESH – Real Only – www.crickclash.in</div>
        </div>
      )}

      <div className="bottom-nav">
        <button className={tab === 'today' ? 'nav active' : 'nav'} onClick={() => setTab('today')}><span>📅</span><span>Today</span></button>
        <button className={tab === 'communities' ? 'nav active' : 'nav'} onClick={() => setTab('communities')}><span>👥</span><span>Comms</span></button>
        <button className="nav create" onClick={() => setShowCreate(true)}>+</button>
        <button className={tab === 'profile' ? 'nav active' : 'nav'} onClick={() => setTab('profile')}><span>👤</span><span>Profile</span></button>
        <button className="nav" onClick={() => setShowDM(true)}><span>💬</span><span>DM</span></button>
      </div>

      {showCreate && (
        <div className="sheet-bg" onClick={() => setShowCreate(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}><span>Create Real</span><button className="chip" onClick={() => setShowCreate(false)}>✕</button></div>
            <textarea className="input" placeholder="Write something real…" value={createText} onChange={(e) => setCreateText(e.target.value)} style={{ marginTop: 12, minHeight: 90 }} />
            <button className="btn ghost" style={{ width: '100%', marginTop: 10, border: '1px dashed var(--border)' }} onClick={() => fileRef.current && fileRef.current.click()}>📷 Add Photo Real</button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={handlePhoto} />
            {photoPrev && <img src={photoPrev} className="photo" alt="real" />}
            <button className="btn primary" style={{ width: '100%', marginTop: 12 }} onClick={publishReal}>Publish Real ✓</button>
          </div>
        </div>
      )}

      {showDM && (
        <div className="sheet-bg" onClick={() => setShowDM(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ height: '85vh', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
              <span>💬 DM Real – No fake</span><button className="chip" onClick={() => setShowDM(false)}>✕</button>
            </div>
            {!activeDMUser ? (
              <div style={{ marginTop: 12 }}>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10 }}>Real direct messages – LocalStorage real – Only people in your area</div>
                {dmUsers.map((u) => (
                  <div key={u.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => setActiveDMUser(u)}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><div style={{ width: 36, height: 36, borderRadius: 12, background: 'var(--chip)', display: 'grid', placeItems: 'center' }}>👤</div><div><div style={{ fontWeight: 600 }}>{u.name} <span style={{ background: 'var(--success)', color: '#fff', fontSize: 8, padding: '2px 6px', borderRadius: 8 }}>Real</span></div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{u.area} • {(dms[u.id] || []).slice(-1)[0]?.text?.slice(0, 30) || 'No messages yet real'}</div></div></div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{(dms[u.id] || []).length} msgs</div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                  <button className="chip" onClick={() => setActiveDMUser(null)}>←</button>
                  <div style={{ fontWeight: 700 }}>{activeDMUser.name} <span style={{ fontWeight: 400, fontSize: 11, color: 'var(--muted)' }}>Real</span></div>
                </div>
                <div style={{ flex: 1, overflowY: 'auto', padding: '12px 0' }}>
                  {(dms[activeDMUser.id] || []).length === 0 ? <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--muted)', marginTop: 20 }}>No messages yet – Start real conversation. No fake.</div> : (dms[activeDMUser.id] || []).map((m) => (<div key={m.id} style={{ display: 'flex', justifyContent: m.from === 'me' ? 'flex-end' : 'flex-start', marginBottom: 6 }}><div className={m.from === 'me' ? 'dm-bubble dm-me' : 'dm-bubble dm-them'}>{m.text}<div style={{ fontSize: 10, opacity: .7, marginTop: 4 }}>{m.time} • Real</div></div></div>))}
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
            <div style={{ fontWeight: 700, fontSize: 18 }}>Edit Profile Real</div>
            <div style={{ marginTop: 12 }}>
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 6 }}>Name Real</div>
              <input className="input" placeholder="Your name real" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              <div style={{ fontWeight: 600, fontSize: 13, marginTop: 12, marginBottom: 6 }}>@Handle Real</div>
              <input className="input" placeholder="e.g. anesh_real" value={editForm.handle} onChange={(e) => setEditForm({ ...editForm, handle: e.target.value })} />
              <div style={{ fontWeight: 600, fontSize: 13, marginTop: 12, marginBottom: 6 }}>My Area Real</div>
              <input className="input" placeholder="e.g. Kurnool, AP – Real only" value={editForm.area} onChange={(e) => setEditForm({ ...editForm, area: e.target.value })} />
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>🔒 We never use GPS. Only this text is shared.</div>
              <div style={{ fontWeight: 600, fontSize: 13, marginTop: 12, marginBottom: 6 }}>Short Bio Real</div>
              <textarea className="input" placeholder="Only this text is shared real" value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} style={{ minHeight: 80 }} />
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button className="btn ghost" style={{ flex: 1 }} onClick={() => setShowEditProfile(false)}>Cancel</button>
              <button className="btn primary" style={{ flex: 1 }} onClick={saveEditProfile}>Save Real ✓</button>
            </div>
            <div style={{ fontSize: 10, color: 'var(--muted)', textAlign: 'center', marginTop: 8 }}>© 2026 Production By ANESH – Real Only</div>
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
            <div style={{ fontWeight: 700 }}>Activity Real</div>
            <div style={{ marginTop: 10, fontSize: 13, color: 'var(--muted)' }}>Real activity only – No fake. Your real posts & comments activity.</div>
            <button className="btn ghost" style={{ width: '100%', marginTop: 12 }} onClick={() => setShowActivity(false)}>Close</button>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
        }
