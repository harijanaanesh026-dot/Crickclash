import React, { useState, useEffect, useRef } from 'react';
import './App.css';

const INTERESTS = ["Coding", "Sports", "Music", "Movies", "Gaming", "Design", "Running", "Food", "Startups", "Photography"];
const CATS = ["All", "College", "City", "Locality", "Coding", "Cricket", "Sports", "Music"];

// REAL USER - No fake people
const DEFAULT_REAL_USER = {
  name: "ANESH",
  handle: "anesh_real",
  area: "",
  bio: "",
  photo: null,
  interests: [],
  real: true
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

function loadReal(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
function saveReal(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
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

  // REAL DATA - Empty start - No fake
  const [todayItems, setTodayItems] = useState(() => loadReal('gather_real_today', []));
  const [communities, setCommunities] = useState(() => loadReal('gather_real_comms', []));
  const [joinedComms, setJoinedComms] = useState(() => new Set(loadReal('gather_real_joined_comms', [])));
  const [joinedToday, setJoinedToday] = useState(() => new Set(loadReal('gather_real_joined_today', [])));
  const [pollVotes, setPollVotes] = useState(() => loadReal('gather_real_votes', {}));
  const [mySpace, setMySpace] = useState(() => loadReal('gather_real_myspace', []));
  const [profile, setProfile] = useState(() => loadReal('gather_real_profile', DEFAULT_REAL_USER));
  const [commentsData, setCommentsData] = useState(() => loadReal('gather_real_comments', {}));
  const [commPosts, setCommPosts] = useState(() => loadReal('gather_real_comm_posts', {}));

  const [showCreate, setShowCreate] = useState(false);
  const [createType, setCreateType] = useState('post');
  const [createText, setCreateText] = useState('');
  const [createShareTo, setCreateShareTo] = useState('Everyone');
  const [pollOpts, setPollOpts] = useState(['', '']);
  const [photoPrev, setPhotoPrev] = useState(null);
  const [toast, setToast] = useState('');
  const [showComments, setShowComments] = useState(null);
  const [commentInputs, setCommentInputs] = useState({});
  const [showActivity, setShowActivity] = useState(false);
  const [showEvent, setShowEvent] = useState(null);
  const [newCommName, setNewCommName] = useState('');
  const [newCommCat, setNewCommCat] = useState('Locality');
  const [showNewComm, setShowNewComm] = useState(false);
  const [activeCommunity, setActiveCommunity] = useState(null);
  const [areaInput, setAreaInput] = useState(() => loadReal('gather_real_area', ''));
  const [bioInput, setBioInput] = useState(() => loadReal('gather_real_bio', ''));

  const fileRef = useRef(null);
  const avatarRef = useRef(null);
  const showToast = (m) => { setToast(m); setTimeout(() => setToast(''), 2500); };

  // SAVE REAL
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
  useEffect(() => { saveReal('gather_real_area', areaInput); }, [areaInput]);
  useEffect(() => { saveReal('gather_real_bio', bioInput); }, [bioInput]);

  const totalToday = todayItems.length;
  const doneToday = joinedToday.size + Object.keys(pollVotes).length;
  const progress = totalToday ? Math.round((doneToday / totalToday) * 100) : 0;

  const handleAvatar = async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    if (f.size > 5000000) { showToast('Max 5MB real'); return; }
    const c = await compressImageReal(f);
    setProfile((p) => ({ ...p, photo: c }));
    showToast('Photo real compressed ✓');
  };
  const handlePhoto = async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const c = await compressImageReal(f); setPhotoPrev(c);
  };
  const toggleJoinToday = (id) => { const s = new Set(joinedToday); if (s.has(id)) s.delete(id); else s.add(id); setJoinedToday(s); showToast(s.has(id) ? 'Joined real ✓' : 'Left'); };
  const votePoll = (pollId, idx) => { setPollVotes((p) => ({ ...p, [pollId]: idx })); showToast('Voted real ✓'); };
  const toggleJoinComm = (id) => { const s = new Set(joinedComms); if (s.has(id)) s.delete(id); else s.add(id); setJoinedComms(s); showToast(s.has(id) ? 'Joined real community ✓' : 'Left community'); };
  const createCommunityReal = () => {
    if (!newCommName.trim()) { showToast('Add community name real'); return; }
    const grads = ['linear-gradient(135deg,#3d3dff,#7a5cff)', 'linear-gradient(135deg,#0fa968,#16c4b5)', 'linear-gradient(135deg,#e0457b,#ff7a59)', 'linear-gradient(135deg,#e08a00,#ff6a4d)'];
    const c = { id: Date.now(), name: newCommName.trim(), emoji: '🏘️', cat: newCommCat, members: 1, gradient: grads[communities.length % grads.length], desc: 'Real community created by you', real: true, area: areaInput || 'Kurnool' };
    setCommunities([c, ...communities]); setJoinedComms((s) => new Set([...s, c.id])); setNewCommName(''); setShowNewComm(false); setActiveCommunity(c);
    saveReal('gather_real_done', true);
    showToast('Community created real ✓');
  };
  const publishReal = () => {
    if (!createText.trim() && !photoPrev) { showToast('Add some text or a photo'); return; }
    if (createType === 'poll' && (!pollOpts[0].trim() || !pollOpts[1].trim())) { showToast('Add two options for your poll'); return; }
    if (photoPrev && createShareTo !== 'My Space') { showToast('Photos can only go to My Space for now'); setCreateShareTo('My Space'); return; }
    const post = { id: Date.now(), ty: createType, title: createText.slice(0, 80), text: createText.slice(0, 500), photo: photoPrev, opts: createType === 'poll' ? [pollOpts[0].slice(0, 100), pollOpts[1].slice(0, 100)] : null, votes: createType === 'poll' ? [0, 0] : null, author: profile.name || 'ANESH', handle: profile.handle, time: 'now', likes: 0, liked: false, real: true, area: areaInput || '' };
    if (createShareTo === 'Everyone') setTodayItems((t) => [post, ...t]);
    else if (createShareTo === 'My Space') setMySpace((m) => [post, ...m]);
    else {
      const commId = communities.find((c) => c.name === createShareTo)?.id;
      if (commId) setCommPosts((prev) => ({ ...prev, [commId]: [post, ...(prev[commId] || [])] }));
    }
    setCreateText(''); setPhotoPrev(null); setPollOpts(['', '']); setShowCreate(false);
    saveReal('gather_real_done', true);
    showToast('Published real ✓ No fake');
  };
  const addCommentReal = (id) => {
    const txt = (commentInputs[id] || '').trim(); if (!txt) return;
    const c = { id: Date.now(), text: txt.slice(0, 300), author: profile.name || 'ANESH', time: 'now', real: true };
    setCommentsData((prev) => ({ ...prev, [id]: [...(prev[id] || []), c] }));
    setCommentInputs((p) => ({ ...p, [id]: '' }));
    showToast('Comment real ✓');
  };
  const completeOnboardingReal = () => {
    const newProfile = { ...profile, interests: selectedInterests, area: areaInput || profile.area, bio: bioInput || profile.bio, real: true };
    setProfile(newProfile);
    saveReal('gather_real_profile', newProfile);
    localStorage.setItem('gather_real_done', 'true');
    setShowWelcome(false);
    showToast('Welcome real ✓ Start creating');
  };

  const filteredComms = communities.filter((c) => {
    const byCat = filter === 'All' || c.cat === filter;
    const bySearch = !search || c.name.toLowerCase().includes(search.toLowerCase());
    return byCat && bySearch;
  });

  return (
    <div className="gather-app">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;800&family=DM+Sans:wght@400;500;700&display=swap');
        :root{ --bg:#f4f5fa; --card:#ffffff; --text:#0f1230; --muted:#656a8a; --accent:#3d3dff; --on-accent:#ffffff; --coral:#ff6a4d; --border:#e3e5f0; --chip:#e9eaf6; --header:rgba(244,245,250,.88); --success:#14a05a; }
        [data-theme="dark"]{ --bg:#0d0f20; --card:#171a34; --text:#eef0ff; --muted:#9a9fc4; --accent:#8c8cff; --on-accent:#0d0f20; --coral:#ff8566; --border:#262a4d; --chip:#20244a; --header:rgba(13,15,32,.88); --success:#4ade80; }
        *{box-sizing:border-box} .gather-app{max-width:560px;margin:0 auto;min-height:100vh;background:var(--bg);color:var(--text);font-family:'DM Sans',system-ui;position:relative;padding-bottom:90px}
        .header{position:sticky;top:0;z-index:20;display:flex;justify-content:space-between;align-items:center;padding:12px 16px;padding-top:max(12px,env(safe-area-inset-top));backdrop-filter:blur(16px);background:var(--header);border-bottom:1px solid var(--border)}
        .logo{display:flex;align-items:center;gap:10px;font-family:'Bricolage Grotesque';font-weight:800;font-size:18px}
        .logo-mark{width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#3d3dff,#ff6a4d);display:grid;place-items:center;color:#fff}
        .page{padding:16px} .card{background:var(--card);border:1px solid var(--border);border-radius:20px;padding:14px;margin-bottom:12px}
        .btn{border:0;border-radius:14px;padding:10px 16px;font-weight:600;cursor:pointer;min-height:44px;font-family:'DM Sans'}
        .btn.primary{background:var(--accent);color:var(--on-accent)} .btn.ghost{background:var(--chip);color:var(--text)} .btn.done{background:var(--success);color:#fff}
        .chip{border:1px solid var(--border);background:var(--chip);border-radius:20px;padding:8px 14px;font-size:13px;cursor:pointer;min-height:36px}
        .chip.active{background:var(--text);color:var(--bg)} .tile{width:150px;min-width:150px;border-radius:18px;padding:14px;color:#fff;cursor:pointer}
        .tile-name{font-family:'Bricolage Grotesque';font-weight:700;margin-top:32px}
        .bottom-nav{position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:560px;display:flex;justify-content:space-around;align-items:center;background:var(--header);backdrop-filter:blur(16px);border-top:1px solid var(--border);padding:8px 8px max(8px,env(safe-area-inset-bottom));z-index:30}
        .nav{border:0;background:transparent;display:flex;flex-direction:column;align-items:center;color:var(--muted);font-size:10px;min-width:44px;min-height:44px;cursor:pointer}
        .nav.active{color:var(--text);font-weight:700} .nav.create{width:52px;height:52px;border-radius:18px;background:linear-gradient(135deg,#3d3dff,#ff6a4d);color:#fff;font-size:26px;margin-top:-18px}
        .hero-num{font-family:'Bricolage Grotesque';font-size:76px;font-weight:800;line-height:.9}
        .progress{height:8px;background:var(--chip);border-radius:20px;overflow:hidden;margin-top:10px} .progress-bar{height:100%;background:linear-gradient(90deg,#3d3dff,#ff6a4d);transition:width .6s}
        .sheet-bg{position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:40;display:grid;align-items:end} .sheet{background:var(--card);border-radius:24px 24px 0 0;padding:16px;max-height:88vh;overflow:auto}
        .toast{position:fixed;bottom:90px;left:50%;transform:translateX(-50%);background:var(--text);color:var(--bg);padding:10px 16px;border-radius:20px;font-size:13px;z-index:50}
        .input{width:100%;border:1px solid var(--border);background:var(--card);border-radius:14px;padding:12px;color:var(--text);font-family:'DM Sans'}
        .photo{width:100%;border-radius:14px;margin-top:10px;max-height:320px;object-fit:cover}
        .welcome{position:fixed;inset:0;z-index:100;background:radial-gradient(600px 400px at 20% 10%, rgba(61,61,255,.12), transparent), radial-gradient(500px 300px at 90% 80%, rgba(255,106,77,.12), transparent), var(--bg);display:grid;place-items:center;padding:24px;text-align:center}
        .floating{position:absolute;background:var(--card);border:1px solid var(--border);border-radius:14px;padding:10px 14px;font-size:12px;box-shadow:0 8px 24px rgba(0,0,0,.08)}
      `}</style>

      <div className="header">
        <div className="logo"><div className="logo-mark">G</div><span>Gather.</span><span style={{ fontWeight: 400, fontSize: 11, color: 'var(--muted)', marginLeft: 6 }}>{tab === 'today' ? 'Today Real' : tab === 'discover' ? 'Discover Real' : tab === 'communities' ? 'Communities Real' : 'Profile Real'}</span></div>
        <div style={{ display: 'flex', gap: 8 }}><button className="chip" onClick={() => setShowActivity(true)}>🔔</button></div>
      </div>

      {showWelcome && (
        <div className="welcome">
          <div style={{ position: 'relative', width: 340, maxWidth: '90vw' }}>
            <div className="floating" style={{ top: 0, left: -10, transform: 'rotate(-6deg)' }}>👥 Real members only</div>
            <div className="floating" style={{ top: 50, right: -10, transform: 'rotate(6deg)' }}>🏘️ {communities.length || 0} real communities</div>
            <div className="floating" style={{ top: 100, left: 10, transform: 'rotate(-3deg)' }}>📅 Real events by you</div>
            <div style={{ marginTop: 150 }}>
              <div className="logo-mark" style={{ width: 64, height: 64, borderRadius: 18, margin: '0 auto', fontSize: 28 }}>G</div>
              <div style={{ fontFamily: 'Bricolage Grotesque', fontSize: 56, fontWeight: 800, marginTop: 12 }}>Gather.</div>
              <div style={{ color: 'var(--accent)', fontWeight: 600 }}>Show up, don’t scroll.</div>
              <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 12 }}>You’re among the first here. Invite friends and start something real. No fake data.</div>
              <div style={{ marginTop: 20, textAlign: 'left' }}>
                {step === 1 && (
                  <>
                    <div style={{ fontWeight: 700 }}>What are you into? Real</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>{INTERESTS.map((i) => (<button key={i} className={selectedInterests.includes(i) ? 'chip active' : 'chip'} onClick={() => setSelectedInterests((s) => s.includes(i) ? s.filter((x) => x !== i) : [...s, i])}>{i}</button>))}</div>
                    <button className="btn primary" style={{ width: '100%', marginTop: 14 }} onClick={() => setStep(2)}>Continue Real</button>
                  </>
                )}
                {step === 2 && (
                  <>
                    <div style={{ fontWeight: 700 }}>Nearby, privately – Real</div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>{['Hidden', 'City', 'Approx. area'].map((m) => (<button key={m} className={locationMode === m ? 'chip active' : 'chip'} onClick={() => setLocationMode(m)}>{m}</button>))}</div>
                    <input className="input" placeholder="My area e.g. Kurnool, AP – Real only" value={areaInput} onChange={(e) => setAreaInput(e.target.value)} style={{ marginTop: 10 }} />
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>🔒 We never use GPS. Only the area you type is shared.</div>
                    <button className="btn primary" style={{ width: '100%', marginTop: 14 }} onClick={() => setStep(3)}>Continue</button>
                  </>
                )}
                {step === 3 && (
                  <>
                    <div style={{ fontWeight: 700 }}>Short bio – Real</div>
                    <textarea className="input" placeholder="Only this text is shared real" value={bioInput} onChange={(e) => setBioInput(e.target.value)} style={{ marginTop: 10, minHeight: 70 }} />
                    <button className="btn primary" style={{ width: '100%', marginTop: 14 }} onClick={completeOnboardingReal}>Start Exploring Real ✓</button>
                  </>
                )}
              </div>
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 14 }}>🔒 We never use GPS. Only the area you type is shared.</div>
            </div>
          </div>
        </div>
      )}

      {tab === 'today' && (
        <div className="page">
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} • Real only</div>
          <div className="card" style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><div className="hero-num">{doneToday}/{totalToday || 0}</div><div style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'right' }}>things you<br />joined or answered<br />today real</div></div>
            <div className="progress"><div className="progress-bar" style={{ width: progress + '%' }} /></div>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>Real participation – No fake counts</div>
          </div>

          {todayItems.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 24 }}>
              <div style={{ fontSize: 40 }}>🏜️</div>
              <div style={{ fontWeight: 800, marginTop: 8, fontFamily: 'Bricolage Grotesque', fontSize: 18 }}>Nothing here yet – Real</div>
              <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 6 }}>Tap + to post to everyone, or join or create a community. No fake sample data – Only your real posts will appear here.</div>
              <button className="btn primary" style={{ width: '100%', marginTop: 14 }} onClick={() => setShowCreate(true)}>Create First Real Post</button>
              <button className="btn ghost" style={{ width: '100%', marginTop: 8 }} onClick={() => setTab('communities')}>Browse Real Communities</button>
            </div>
          ) : (
            todayItems.map((item) => (
              <div key={item.id} className="card">
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <div style={{ width: 36, height: 36, borderRadius: 12, background: item.photo ? `url(${item.photo}) center/cover` : 'linear-gradient(135deg,#3d3dff,#ff6a4d)', color: '#fff', display: 'grid', placeItems: 'center' }}>{!item.photo && (item.author ? item.author[0] : 'R')}</div>
                  <div><div style={{ fontWeight: 700, display: 'flex', gap: 6 }}>{item.title} <span style={{ background: 'var(--success)', color: '#fff', fontSize: 10, padding: '2px 6px', borderRadius: 10 }}>Real</span></div><div style={{ fontSize: 11, color: 'var(--muted)' }}>@{item.handle || 'real'} • {item.time} {item.area ? '• ' + item.area : ''}</div></div>
                </div>
                <div style={{ marginTop: 10, whiteSpace: 'pre-wrap' }}>{item.text}</div>
                {item.photo && <img src={item.photo} className="photo" alt="real" />}
                {item.ty === 'poll' && item.opts && (
                  <div style={{ marginTop: 10 }}>
                    {item.opts.map((opt, idx) => {
                      const votes = item.votes || [0, 0];
                      const total = votes.reduce((a, b) => a + b, 0) + (pollVotes[item.id] !== undefined ? 1 : 0);
                      const count = votes[idx] + (pollVotes[item.id] === idx ? 1 : 0);
                      const pct = total ? Math.round((count / total) * 100) : 0;
                      const voted = pollVotes[item.id] !== undefined;
                      return (
                        <button key={idx} className="card" style={{ width: '100%', textAlign: 'left', position: 'relative', overflow: 'hidden', marginBottom: 6 }} onClick={() => votePoll(item.id, idx)}>
                          {voted && <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: pct + '%', background: 'var(--chip)', zIndex: 0 }} />}
                          <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between' }}><span>{opt}</span><span>{voted ? pct + '%' : ''}</span></div>
                        </button>
                      );
                    })}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                  <button className={joinedToday.has(item.id) ? 'btn done' : 'btn ghost'} onClick={() => toggleJoinToday(item.id)}>{joinedToday.has(item.id) ? '✓ Done Real' : 'Join Real'}</button>
                  <button className="chip" onClick={() => setShowComments(showComments === item.id ? null : item.id)}>💬 {(commentsData[item.id] || []).length}</button>
                  <button className="chip" onClick={() => showToast('Liked real ✓')}>❤️ Like</button>
                </div>
                {showComments === item.id && (
                  <div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                    {(commentsData[item.id] || []).map((c) => (<div key={c.id} style={{ fontSize: 12, marginBottom: 6 }}><b>{c.author}</b>: {c.text}</div>))}
                    <div style={{ display: 'flex', gap: 6, marginTop: 8 }}><input className="input" placeholder="Add real comment…" value={commentInputs[item.id] || ''} onChange={(e) => setCommentInputs((p) => ({ ...p, [item.id]: e.target.value }))} /><button className="btn primary" onClick={() => addCommentReal(item.id)}>Send</button></div>
                  </div>
                )}
              </div>
            ))
          )}
          <div className="card" style={{ textAlign: 'center', fontSize: 12, color: 'var(--muted)' }}>{totalToday ? 'That’s everything for today. No endless scroll. Real only.' : ''}</div>
        </div>
      )}

      {tab === 'discover' && (
        <div className="page">
          <input className="input" placeholder="Search real communities…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginTop: 12 }}>{CATS.map((c) => (<button key={c} className={filter === c ? 'chip active' : 'chip'} onClick={() => setFilter(c)}>{c}</button>))}</div>
          <div style={{ fontWeight: 700, marginTop: 16 }}>Your Real Communities {communities.length}</div>
          {communities.length === 0 ? <div className="card" style={{ fontSize: 13, color: 'var(--muted)', marginTop: 8 }}>No communities yet – Create your first real community. No fake data.</div> : <div style={{ display: 'flex', gap: 10, overflowX: 'auto', marginTop: 8 }}>{filteredComms.map((c) => (<div key={c.id} className="tile" style={{ background: c.gradient }} onClick={() => setActiveCommunity(c)}><div>🏘️</div><div className="tile-name">{c.name}</div><div style={{ fontSize: 11 }}>{c.area}</div></div>))}</div>}
        </div>
      )}

              {tab === 'communities' && (
        <div className="page">
          <button className="btn primary" style={{ width: '100%' }} onClick={() => setShowNewComm(true)}>+ Create Real Community – No Fake</button>
          <div style={{ fontWeight: 700, marginTop: 16 }}>Your Real Communities {joinedComms.size}</div>
          {[...joinedComms].length === 0 ? <div className="card" style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>No communities joined yet – Join or create real ones. Real people only.</div> : <div style={{ display: 'flex', gap: 10, overflowX: 'auto', marginTop: 8 }}>{[...joinedComms].map((id) => { const c = communities.find((x) => x.id === id); if (!c) return null; return <div key={id} className="tile" style={{ background: c.gradient }} onClick={() => setActiveCommunity(c)}><div className="tile-name">{c.name}</div><div style={{ fontSize: 11 }}>{c.area}</div></div>; })}</div>}
          <div style={{ fontWeight: 700, marginTop: 16 }}>Explore Real {filteredComms.length}</div>
          {filteredComms.map((c) => (<div key={c.id} className="card" style={{ display: 'flex', gap: 10, alignItems: 'center' }}><div style={{ width: 44, height: 44, borderRadius: 12, background: c.gradient }} /><div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{c.name}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.area} • Real</div></div><button className={joinedComms.has(c.id) ? 'btn done' : 'btn primary'} onClick={() => toggleJoinComm(c.id)}>{joinedComms.has(c.id) ? 'Joined' : 'Join'}</button></div>))}
          {activeCommunity && (
            <div className="sheet-bg" onClick={() => setActiveCommunity(null)}>
              <div className="sheet" onClick={(e) => e.stopPropagation()}>
                <div style={{ height: 80, borderRadius: 16, background: activeCommunity.gradient, display: 'grid', placeItems: 'center', color: '#fff', fontSize: 28 }}>🏘️</div>
                <div style={{ fontFamily: 'Bricolage Grotesque', fontSize: 20, fontWeight: 800, marginTop: 10 }}>{activeCommunity.name} <span style={{ background: 'var(--success)', color: '#fff', fontSize: 10, padding: '2px 6px', borderRadius: 8 }}>Real</span></div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>{activeCommunity.area} • {activeCommunity.members} member real • No fake</div>
                <div style={{ fontSize: 11, background: 'var(--chip)', padding: 8, borderRadius: 10, marginTop: 10 }}>🛡️ Moderated by you. Real community. Be kind, stay on topic.</div>
                <button className={joinedComms.has(activeCommunity.id) ? 'btn done' : 'btn primary'} style={{ width: '100%', marginTop: 12 }} onClick={() => toggleJoinComm(activeCommunity.id)}>{joinedComms.has(activeCommunity.id) ? 'Leave Real' : 'Join Real Community'}</button>
                <div style={{ marginTop: 16 }}><div style={{ fontWeight: 700 }}>Discussion Real</div>{(commPosts[activeCommunity.id] || []).length === 0 ? <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>No posts yet – Start a real discussion.</div> : (commPosts[activeCommunity.id] || []).map((p) => (<div key={p.id} className="card" style={{ marginTop: 8 }}><b>{p.author}</b>: {p.text}</div>))}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'profile' && (
        <div className="page">
          <div className="card" style={{ background: 'linear-gradient(135deg,#3d3dff,#ff6a4d)', color: '#fff', border: 0, textAlign: 'center' }}>
            <button onClick={() => avatarRef.current && avatarRef.current.click()} style={{ width: 72, height: 72, borderRadius: 20, border: '3px solid rgba(255,255,255,.5)', background: profile.photo ? `url(${profile.photo}) center/cover` : 'rgba(255,255,255,.2)', fontSize: 32, color: '#fff' }}>{!profile.photo && '😎'}</button>
            <input ref={avatarRef} type="file" accept="image/*" hidden onChange={handleAvatar} />
            <div style={{ fontWeight: 800, fontSize: 20, marginTop: 10 }}>{profile.name || 'ANESH'} <span style={{ background: '#fff', color: '#3d3dff', fontSize: 9, padding: '2px 6px', borderRadius: 8 }}>Real Person</span></div>
            <div style={{ opacity: .9, fontSize: 13 }}>@{profile.handle} • {profile.area || areaInput || 'Set area real'}</div>
            <div style={{ opacity: .85, fontSize: 12, marginTop: 6 }}>{profile.bio || bioInput || 'Real bio – No fake'}</div>
          </div>
          <div className="card" style={{ marginTop: 12 }}>
            <div style={{ fontWeight: 700 }}>My area – Real only</div>
            <input className="input" placeholder="e.g. Kurnool, AP – Real only" value={areaInput} onChange={(e) => setAreaInput(e.target.value)} style={{ marginTop: 8 }} />
            <div style={{ fontWeight: 700, marginTop: 12 }}>Short bio – Real</div>
            <textarea className="input" placeholder="Only this text is shared. We never use GPS – Real" value={bioInput} onChange={(e) => setBioInput(e.target.value)} style={{ marginTop: 8, minHeight: 60 }} />
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>Only this text is shared. We never use GPS or your exact location. Real.</div>
            <div style={{ fontWeight: 700, marginTop: 12 }}>Appearance – Real</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>{['light', 'dark'].map((m) => (<button key={m} className={theme === m ? 'chip active' : 'chip'} onClick={() => setTheme(m)}>{m}</button>))}</div>
          </div>
          <div style={{ fontWeight: 700, marginTop: 16 }}>My Space Real {mySpace.length}</div>
          {mySpace.length === 0 ? <div className="card" style={{ fontSize: 12, color: 'var(--muted)' }}>No real posts yet – Your real posts appear here. No fake.</div> : mySpace.map((p) => (<div key={p.id} className="card"><div style={{ fontWeight: 600 }}>{p.title}</div><div style={{ fontSize: 12 }}>{p.text.slice(0, 100)}</div>{p.photo && <img src={p.photo} className="photo" alt="real" />}</div>))}
          <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--muted)', marginTop: 16 }}>© 2026 Production By ANESH – Real Only – No Fake – www.crickclash.in</div>
        </div>
      )}

      <div className="bottom-nav">
        <button className={tab === 'today' ? 'nav active' : 'nav'} onClick={() => setTab('today')}><span>📅</span><span>Today</span></button>
        <button className={tab === 'discover' ? 'nav active' : 'nav'} onClick={() => setTab('discover')}><span>🔍</span><span>Discover</span></button>
        <button className="nav create" onClick={() => setShowCreate(true)}>+</button>
        <button className={tab === 'communities' ? 'nav active' : 'nav'} onClick={() => setTab('communities')}><span>👥</span><span>Comms</span></button>
        <button className={tab === 'profile' ? 'nav active' : 'nav'} onClick={() => setTab('profile')}><span>👤</span><span>Profile</span></button>
      </div>

      {showCreate && (
        <div className="sheet-bg" onClick={() => setShowCreate(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}><span>Create Real – No Fake</span><button className="chip" onClick={() => setShowCreate(false)}>✕</button></div>
            <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>{['post', 'poll', 'question', 'achievement', 'help'].map((t) => (<button key={t} className={createType === t ? 'chip active' : 'chip'} onClick={() => setCreateType(t)}>{t}</button>))}</div>
            <div style={{ display: 'flex', gap: 6, marginTop: 10, overflowX: 'auto' }}>{['Everyone', 'My Space', ...communities.filter((c) => joinedComms.has(c.id)).map((c) => c.name)].map((s) => (<button key={s} className={createShareTo === s ? 'chip active' : 'chip'} onClick={() => setCreateShareTo(s)}>{s}</button>))}</div>
            <textarea className="input" placeholder="Write something real – No fake – Real community post…" value={createText} onChange={(e) => setCreateText(e.target.value)} style={{ marginTop: 10, minHeight: 90 }} />
            {createType === 'poll' && <div style={{ display: 'grid', gap: 8, marginTop: 10 }}><input className="input" placeholder="Option 1 real" value={pollOpts[0]} onChange={(e) => setPollOpts([e.target.value, pollOpts[1]])} /><input className="input" placeholder="Option 2 real" value={pollOpts[1]} onChange={(e) => setPollOpts([pollOpts[0], e.target.value])} /></div>}
            <button className="btn ghost" style={{ width: '100%', marginTop: 10, border: '1px dashed var(--border)' }} onClick={() => fileRef.current && fileRef.current.click()}>📷 Add Photo – Auto Compress 500KB Real</button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={handlePhoto} />
            {photoPrev && <img src={photoPrev} className="photo" alt="real" />}
            <button className="btn primary" style={{ width: '100%', marginTop: 12, padding: 14 }} onClick={publishReal}>Publish Real Post – No Fake</button>
            <div style={{ fontSize: 10, color: 'var(--muted)', textAlign: 'center', marginTop: 8 }}>© 2026 Production By ANESH – Real Only</div>
          </div>
        </div>
      )}

      {showNewComm && (
        <div className="sheet-bg" onClick={() => setShowNewComm(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontWeight: 700 }}>+ Create Real Community – No Fake</div>
            <input className="input" placeholder="Community name real – Ex: Kurnool Coders Real" value={newCommName} onChange={(e) => setNewCommName(e.target.value)} style={{ marginTop: 12 }} />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>{CATS.slice(1).map((c) => (<button key={c} className={newCommCat === c ? 'chip active' : 'chip'} onClick={() => setNewCommCat(c)}>{c}</button>))}</div>
            <button className="btn primary" style={{ width: '100%', marginTop: 12 }} onClick={createCommunityReal}>Create & Join Real ✓</button>
          </div>
        </div>
      )}

      {showActivity && (
        <div className="sheet-bg" onClick={() => setShowActivity(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontWeight: 800, fontSize: 18 }}>Activity Real</div>
            <div style={{ marginTop: 12 }}>
              <div className="card" style={{ fontSize: 13 }}>🔔 Real activity only – No fake likes. Your real posts activity will appear here.</div>
              {todayItems.slice(0, 3).map((t) => (<div key={t.id} className="card" style={{ fontSize: 12 }}>📅 {t.title} – Real post by you</div>))}
            </div>
            <button className="btn ghost" style={{ width: '100%', marginTop: 10 }} onClick={() => setShowActivity(false)}>Close</button>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
                             }
