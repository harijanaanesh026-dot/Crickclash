import React, { useState, useEffect, useRef, useMemo } from 'react';
import './App.css';

const REAL_USER = {
  name: "You", username: "you", location: "Kurnool",
  bio: "Real person. Building real communities.",
  photo: null, joined: "Dec 2026", interests: ["Cricket", "Coding"]
};

// E) IMAGE COMPRESSION REAL - Simple <500KB
const compressImage = (file) => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width, h = img.height;
        if (w > 800) { h = h * (800 / w); w = 800; }
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.6));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
};

export default function App() {
  // D) DARK MODE Simple - First nundi
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('gather_theme_simple') || 'light'; } catch { return 'light'; } });
  useEffect(() => { try { localStorage.setItem('gather_theme_simple', theme); } catch {} document.documentElement.setAttribute('data-theme', theme); }, [theme]);

  const [tab, setTab] = useState('today');
  const [search, setSearch] = useState('');
  const [searchFocus, setSearchFocus] = useState(false);
  const [communityFilter, setCommunityFilter] = useState('All');

  // REAL DATA + B) LIKES + COMMENTS REAL
  const [todayItems, setTodayItems] = useState(() => { try { return JSON.parse(localStorage.getItem('real_today_v2') || '[]').map(p=>({...p, likes:p.likes||0, liked:p.liked||false, comments:p.comments||[]})); } catch { return []; } });
  const [communities, setCommunities] = useState(() => { try { return JSON.parse(localStorage.getItem('real_comms_v2') || '[]'); } catch { return []; } });
  const [joinedIds, setJoinedIds] = useState(() => { try { return new Set(JSON.parse(localStorage.getItem('real_joined_v2') || '[]')); } catch { return new Set(); } });
  const [joinedCommunities, setJoinedCommunities] = useState(() => { try { return new Set(JSON.parse(localStorage.getItem('real_joined_comms_v2') || '[]')); } catch { return new Set(); } });
  const [myPosts, setMyPosts] = useState(() => { try { return JSON.parse(localStorage.getItem('real_posts_v2') || '[]'); } catch { return []; } });
  const [profile, setProfile] = useState(() => { try { return JSON.parse(localStorage.getItem('real_profile_v2') || 'null') || REAL_USER; } catch { return REAL_USER; } });
  const [dms, setDms] = useState(() => { try { return JSON.parse(localStorage.getItem('real_dms_v2') || '[]'); } catch { return []; } });
  const [conversations, setConversations] = useState(() => { try { return JSON.parse(localStorage.getItem('real_conv_v2') || '[{"id":1,"name":"ANESH","last":"Welcome to Gather Real","time":"now","unread":1,"photo":null}]'); } catch { return [{ id: 1, name: "ANESH", last: "Welcome", time: "now", unread: 1, photo: null }]; } });

  // UI
  const [newCommName, setNewCommName] = useState('');
  const [newCommCat, setNewCommCat] = useState('Locality');
  const [showCreate, setShowCreate] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const [activeChat, setActiveChat] = useState(null);
  const [chatInput, setChatInput] = useState('');
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [createText, setCreateText] = useState('');
  const [createType, setCreateType] = useState('post');
  const [photoPreview, setPhotoPreview] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', username: '', location: '', bio: '', interests: '', photo: null });
  const [toast, setToast] = useState('');
  const [commentInput, setCommentInput] = useState({});
  const [showComments, setShowComments] = useState(null);
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  const fileRef = useRef(null);
  const avatarRef = useRef(null);
  const editAvatarRef = useRef(null);
  const showToast = (m) => { setToast(m); setTimeout(() => setToast(''), 2200); };

  // Save
  useEffect(() => { localStorage.setItem('real_today_v2', JSON.stringify(todayItems)); }, [todayItems]);
  useEffect(() => { localStorage.setItem('real_comms_v2', JSON.stringify(communities)); }, [communities]);
  useEffect(() => { localStorage.setItem('real_joined_v2', JSON.stringify([...joinedIds])); }, [joinedIds]);
  useEffect(() => { localStorage.setItem('real_joined_comms_v2', JSON.stringify([...joinedCommunities])); }, [joinedCommunities]);
  useEffect(() => { localStorage.setItem('real_posts_v2', JSON.stringify(myPosts)); }, [myPosts]);
  useEffect(() => { localStorage.setItem('real_profile_v2', JSON.stringify(profile)); }, [profile]);
  useEffect(() => { localStorage.setItem('real_dms_v2', JSON.stringify(dms)); }, [dms]);
  useEffect(() => { localStorage.setItem('real_conv_v2', JSON.stringify(conversations)); }, [conversations]);

  // A) PWA Install prompt
  useEffect(() => {
    const handler = (e) => { e.preventDefault(); setDeferredPrompt(e); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);
  const installPWA = async () => {
    if (!deferredPrompt) { showToast("Already installed or browser not support - Real"); return; }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    showToast(outcome === 'accepted' ? 'Installed Real ✓' : 'Dismissed');
    setDeferredPrompt(null);
  };

  // Photo - REAL + E) Compression
  const handleAvatarUpload = async (e, isEdit) => {
    const file = e.target.files?.[0]; if (!file) return;
    const compressed = await compressImage(file);
    if (isEdit) setEditForm(f => ({ ...f, photo: compressed }));
    else { setProfile(p => ({ ...p, photo: compressed })); showToast("Photo Compressed Real ✓ <500KB"); }
  };
  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    const compressed = await compressImage(file);
    setPhotoPreview(compressed);
    showToast("Photo Compressed Real ✓ E");
  };

  // CORE - Simple
  const toggleJoinCommunity = (id) => { const s = new Set(joinedCommunities); if (s.has(id)) s.delete(id); else s.add(id); setJoinedCommunities(s); if (navigator.vibrate) navigator.vibrate(10); };
  const handleCreateCommunity = () => {
    if (!newCommName.trim()) { showToast("Add name Real"); return; }
    const grads = ["linear-gradient(135deg,#3d3dff,#7a5cff)", "linear-gradient(135deg,#0fa968,#16c4b5)", "linear-gradient(135deg,#e0457b,#ff7a59)", "linear-gradient(135deg,#e08a00,#ff6a4d)"];
    const newC = { id: Date.now(), name: newCommName.trim(), members: 1, active: "Just created Real", cat: newCommCat, gradient: grads[communities.length % grads.length], real: true, createdBy: profile.name };
    setCommunities([newC, ...communities]); setJoinedCommunities(s => new Set([...s, newC.id])); setNewCommName(''); showToast("Community Real ✓");
  };
  const handlePublish = () => {
    if (!createText.trim() && !photoPreview) { showToast("Write real"); return; }
    const newPost = { id: Date.now(), type: createType, title: createText.slice(0, 60) || 'Post Real', text: createText, photo: photoPreview, author: profile.name, authorPhoto: profile.photo, time: "now", real: true, likes: 0, liked: false, comments: [] };
    setMyPosts([newPost, ...myPosts]); setTodayItems([newPost, ...todayItems]); setCreateText(''); setPhotoPreview(null); setShowCreate(false); showToast("Published Real ✓");
  };
  const toggleJoin = (id) => { const s = new Set(joinedIds); if (s.has(id)) s.delete(id); else s.add(id); setJoinedIds(s); };

  // B) LIKES + COMMENTS REAL
  const toggleLike = (id) => {
    setTodayItems(items => items.map(p => p.id === id ? { ...p, likes: p.liked ? p.likes - 1 : p.likes + 1, liked: !p.liked } : p));
    showToast("Liked Real B ✓");
  };
  const addComment = (id) => {
    const txt = commentInput[id]?.trim(); if (!txt) return;
    setTodayItems(items => items.map(p => p.id === id ? { ...p, comments: [...p.comments, { id: Date.now(), text: txt, author: profile.name, time: "now" }] } : p));
    setCommentInput(prev => ({ ...prev, [id]: '' })); showToast("Comment Real B ✓");
  };

  // C) SHARE + COPY REAL
  const sharePost = async (item) => {
    const text = `${item.text} - via Gather Real - www.crickclash.in`;
    if (navigator.share) { try { await navigator.share({ title: item.title, text }); showToast("Shared Real C ✓"); } catch {} }
    else if (navigator.clipboard) { navigator.clipboard.writeText(text); showToast("Copied Real C ✓"); }
    else showToast("Share: " + text);
  };

  const searchResults = useMemo(() => {
    if (!search.trim()) return { communities: [], posts: [] };
    const q = search.toLowerCase();
    return { communities: communities.filter(c => c.name.toLowerCase().includes(q)), posts: todayItems.filter(p => p.text.toLowerCase().includes(q)) };
  }, [search, communities, todayItems]);
  const filteredCommunities = communities.filter(c => { const byCat = communityFilter === 'All' || c.cat === communityFilter; const bySearch = !search || c.name.toLowerCase().includes(search.toLowerCase()); return byCat && bySearch; });
  const myCommunitiesList = communities.filter(c => joinedCommunities.has(c.id));
  const myDmsForChat = dms.find(d => d.id === activeChat?.id)?.messages || [];
  const openEditProfile = () => { setEditForm({ name: profile.name, username: profile.username, location: profile.location, bio: profile.bio, interests: profile.interests.join(', '), photo: profile.photo }); setShowEditProfile(true); };
  const saveEditProfile = () => {
    if (!editForm.name.trim() || !editForm.username.trim()) { showToast("Name required Real"); return; }
    const interests = editForm.interests.split(',').map(s=>s.trim()).filter(Boolean);
    setProfile({ ...profile, name: editForm.name.trim(), username: editForm.username.trim().toLowerCase().replace(/[^a-z0-9_]/g,''), location: editForm.location.trim(), bio: editForm.bio.trim(), interests, photo: editForm.photo || profile.photo });
    setShowEditProfile(false); showToast("Saved Real ✓");
  };
  const sendMessage = () => {
    if (!chatInput.trim() || !activeChat) return;
    const newMsg = { text: chatInput.trim(), me: true, time: "now", id: Date.now() };
    setConversations(prev => prev.map(c => c.id === activeChat.id ? { ...c, last: newMsg.text, time: "now", unread: 0 } : c));
    setDms(prev => { const ex = prev.find(d => d.id === activeChat.id); if (ex) return prev.map(d => d.id === activeChat.id ? { ...d, messages: [...d.messages, newMsg] } : d); return [...prev, { id: activeChat.id, name: activeChat.name, messages: [newMsg] }]; });
    setChatInput(''); showToast("Sent Real ✓");
  };

  return (
    <div className="app">
      <div className="shell">
        <header className="header">
          <div className="header-title">{tab === 'today' && 'Today • Real'}{tab === 'communities' && 'Communities • Real'}{tab === 'profile' && 'Profile • Real'}</div>
          <div style={{display:'flex',gap:6}}>
            {/* D) DARK MODE Toggle */}
            <button className="icon-btn" onClick={()=>setTheme(theme==='dark'?'light':'dark')} title="Dark mode D">{theme==='dark'?'☀️':'🌙'}</button>
            {/* A) PWA Install */}
            {deferredPrompt && <button className="icon-btn" onClick={installPWA} title="Install A">⬇️</button>}
            <button className="icon-btn" onClick={() => setShowMessages(true)}>💬{conversations.reduce((a,c)=>a+(c.unread||0),0)>0 && <span className="badge">{conversations.reduce((a,c)=>a+(c.unread||0),0)}</span>}</button>
          </div>
        </header>

        {tab === 'today' && (
          <div className="page">
            {/* A) PWA Banner */}
            {deferredPrompt && <div className="card" style={{background:'linear-gradient(135deg,#3d3dff,#7a5cff)',color:'#fff'}}><div style={{fontWeight:800}}>Install Gather Real - PWA A</div><div style={{fontSize:11,marginTop:4}}>Phone lo app laaga install chey - Real app</div><button className="btn" style={{background:'#fff',color:'#3d3dff',marginTop:8,fontSize:12}} onClick={installPWA}>Install Now A →</button></div>}

            <input className="search" placeholder="Search real posts..." value={search} onChange={e=>setSearch(e.target.value)} onFocus={()=>setSearchFocus(true)} onBlur={()=>setTimeout(()=>setSearchFocus(false),200)} />
            <div className="hero-simple"><div className="hero-num">{todayItems.length}</div><div className="hero-text">{todayItems.length} real posts • {communities.length} communities • ABCDE Added</div><div className="hero-line">A PWA B Likes C Share D Dark E Compress - All Real</div></div>

            {todayItems.length===0 ? (
              <div className="card empty"><div style={{fontSize:40}}>🌱</div><div style={{fontWeight:800,marginTop:8}}>No real posts yet</div><div style={{fontSize:12,color:'var(--muted)',marginTop:6}}>ABCDE motham added - Tap + to create<br/>A PWA B Likes C Share D Dark E Compress</div><button className="btn primary full" onClick={()=>setShowCreate(true)}>Create First Real Post → ABCDE</button></div>
            ) : (
              <div className="cards">{todayItems.map(item=>(
                <div key={item.id} className="card">
                  <div className="card-head"><div style={{display:'flex',gap:10,alignItems:'center'}}><div className="avatar" style={{background:item.authorPhoto?`url(${item.authorPhoto}) center/cover`:'#e0defe'}}>{!item.authorPhoto&&item.author[0]}</div><div><div className="card-title" style={{fontSize:15}}>{item.title} • Real</div><div className="card-sub">by {item.author} • {item.time} • {item.type} • Real</div></div></div><button className="more" onClick={()=>{if(window.confirm('Delete real post?')) setTodayItems(todayItems.filter(t=>t.id!==item.id))}}>⋯</button></div>
                  <div style={{marginTop:10}}>{item.text}</div>
                  {item.photo && <img src={item.photo} alt="real" className="photo" style={{maxHeight:300,objectFit:'cover'}} />}
                  
                  {/* B) LIKES + C) SHARE + JOIN */}
                  <div style={{display:'flex',gap:8,marginTop:10}}>
                    <button className={`btn small ${item.liked?'done':''}`} onClick={()=>toggleLike(item.id)}>{item.liked?'❤️':'🤍'} {item.likes||0} B</button>
                    <button className="btn small ghost" onClick={()=>setShowComments(showComments===item.id?null:item.id)}>💬 {item.comments?.length||0} B</button>
                    <button className="btn small ghost" onClick={()=>sharePost(item)}>↗️ Share C</button>
                    <button className={`btn small ${joinedIds.has(item.id)?'done':''}`} onClick={()=>toggleJoin(item.id)} style={{marginLeft:'auto'}}>{joinedIds.has(item.id)?'Done ✓':'Join'}</button>
                  </div>

                  {/* B) COMMENTS */}
                  {showComments===item.id && (
                    <div style={{marginTop:10,borderTop:'1px solid var(--border)',paddingTop:10}}>
                      {item.comments?.map(c=><div key={c.id} style={{fontSize:12,marginBottom:6}}><b>{c.author} Real B:</b> {c.text} <span style={{color:'var(--muted)',fontSize:10}}>• {c.time}</span></div>)}
                      <div style={{display:'flex',gap:6,marginTop:6}}><input className="input" placeholder="Add comment Real B..." value={commentInput[item.id]||''} onChange={e=>setCommentInput(prev=>({...prev,[item.id]:e.target.value}))} onKeyDown={e=>{if(e.key==='Enter') addComment(item.id)}} /><button className="btn small primary" onClick={()=>addComment(item.id)}>Send B</button></div>
                    </div>
                  )}
                </div>
              ))}</div>
            )}
            <div className="footer">©️2026 Production By ANESH • ABCDE Real • PWA A Likes B Share C Dark D Compress E</div>
          </div>
        )}

        {tab === 'communities' && (
          <div className="page">
            <div className="chips">{['All','College','City','Locality','Coding','Sports','Gaming','Music','Movies','Events'].map(cat=>(<button key={cat} className={communityFilter===cat?'chip active':'chip'} onClick={()=>setCommunityFilter(cat)}>{cat}</button>))}</div>
            <div className="card"><div className="card-title">+ Create Real Community - ABCDE Simple</div><div style={{display:'flex',gap:8,marginTop:10}}><input className="input" placeholder="e.g. Kurnool Coders Real ABCDE" value={newCommName} onChange={e=>setNewCommName(e.target.value)} /><select className="input" style={{width:110}} value={newCommCat} onChange={e=>setNewCommCat(e.target.value)}>{['College','City','Locality','Coding','Sports','Gaming','Music','Movies','Events'].map(c=><option key={c}>{c}</option>)}</select><button className="btn primary" onClick={handleCreateCommunity}>Create Real →</button></div><div className="note">A B C D E all added - Real simple - No heavy</div></div>
            <div className="section"><div className="section-title">Your Real Communities ({myCommunitiesList.length}) - ABCDE</div>{myCommunitiesList.length===0?<div className="note">No real communities. Create one above - Real ABCDE</div>:<div className="h-scroll">{myCommunitiesList.map(c=>(<div key={c.id} className="tile" style={{background:c.gradient}}><div className="tile-name">{c.name}</div><div className="tile-meta">Real • {c.active}</div></div>))}</div>}</div>
            <div className="section"><div className="section-title">Explore Real - ABCDE</div>{filteredCommunities.length===0?<div className="note">No communities. Create first real one.</div>:filteredCommunities.map(c=>(<div key={c.id} className="row"><div className="tile small" style={{background:c.gradient}}/><div className="row-main"><div className="row-name">{c.name} - Real</div><div className="row-sub">{c.members} members • {c.cat} • Real ABCDE</div></div><button className={joinedCommunities.has(c.id)?'btn small done':'btn small'} onClick={()=>toggleJoinCommunity(c.id)}>{joinedCommunities.has(c.id)?'Joined ✓':'Join Real'}</button></div>))}</div>
            <div className="footer">©️2026 Production By ANESH • ABCDE Real Only</div>
          </div>
        )}

        {tab === 'profile' && (
          <div className="page">
            <div className="profile-simple">
              <button className="avatar big" onClick={()=>avatarRef.current?.click()} style={{background:profile.photo?`url(${profile.photo}) center/cover`:'linear-gradient(135deg,#3d3dff,#ff6a4d)',color:'#fff'}}>{!profile.photo&&profile.name[0]}</button>
              <input ref={avatarRef} type="file" accept="image/*" hidden onChange={e=>handleAvatarUpload(e,false)} />
              <div className="profile-name">{profile.name} • Real ABCDE</div>
              <div className="profile-username">@{profile.username} • {profile.location}</div>
              <div className="profile-bio">{profile.bio}</div>
              <div className="chips" style={{justifyContent:'center',marginTop:8}}>{profile.interests.map(i=><span key={i} className="chip">{i} • Real</span>)}</div>
              <div style={{display:'flex',gap:8,marginTop:12,justifyContent:'center',flexWrap:'wrap'}}>
                <button className="btn small ghost" onClick={()=>avatarRef.current?.click()}>📸 Photo E Compress</button>
                <button className="btn small" onClick={openEditProfile}>✏️ Edit Real</button>
                <button className="btn small ghost" onClick={()=>setTheme(theme==='dark'?'light':'dark')}>D {theme==='dark'?'Light ☀️':'Dark 🌙'}</button>
                {deferredPrompt && <button className="btn small primary" onClick={installPWA}>A Install PWA ⬇️</button>}
              </div>
            </div>
            <div className="card" style={{marginTop:16}}><div style={{fontWeight:800,fontSize:13}}>ABCDE Features - Simple Real</div><div style={{fontSize:11,marginTop:6,lineHeight:1.5}}>A) PWA Install - Phone lo app<br/>B) Likes ❤️ {todayItems.reduce((a,c)=>a+(c.likes||0),0)} + Comments 💬 {todayItems.reduce((a,c)=>a+(c.comments?.length||0),0)} Real<br/>C) Share ↗️ Real - WhatsApp + Copy<br/>D) Dark Mode {theme} Real<br/>E) Photo Compress <500KB Real<br/>All Simple - No heavy - Real only</div></div>
            <div className="section"><div className="section-title">My Real Posts ({myPosts.length}) - ABCDE</div>{myPosts.length===0?<div className="note">No posts yet - ABCDE ready</div>:myPosts.map(p=>(<div key={p.id} className="card"><div className="card-title">{p.title} - Real ❤️{p.likes||0} 💬{p.comments?.length||0}</div><div className="card-sub">{p.time} • Real ABCDE</div><div style={{marginTop:8}}>{p.text}</div>{p.photo&&<img src={p.photo} alt="real" className="photo" />}<div style={{display:'flex',gap:6,marginTop:8}}><button className="btn small ghost" onClick={()=>{if(window.confirm('Delete real?')){setMyPosts(myPosts.filter(x=>x.id!==p.id));setTodayItems(todayItems.filter(x=>x.id!==p.id));}}}>Delete Real</button><button className="btn small ghost" onClick={()=>sharePost(p)}>Share C</button></div></div>))}</div>
            <div className="footer">©️2026 Production By ANESH • ABCDE Real • Simple</div>
          </div>
        )}

        <nav className="bottom-nav simple">
          <button className={tab==='today'?'nav active':'nav'} onClick={()=>setTab('today')}><span>☀️</span><span>Today</span></button>
          <button className={tab==='communities'?'nav active':'nav'} onClick={()=>setTab('communities')}><span>👥</span><span>Communities</span></button>
          <button className="nav create" onClick={()=>setShowCreate(true)}><span className="create-plus">+</span></button>
          <button className={tab==='profile'?'nav active':'nav'} onClick={()=>setTab('profile')}><span>👤</span><span>Profile</span></button>
        </nav>

        {showCreate && (
          <div className="sheet-bg" onClick={() => setShowCreate(false)}>
            <div className="sheet" onClick={e => e.stopPropagation()}>
              <div className="sheet-handle" /><div className="sheet-head"><b>Create Real - ABCDE</b><button className="ghost" onClick={() => setShowCreate(false)}>✕</button></div>
              <div className="chips" style={{ marginBottom: 10 }}>{['post','event','question','help'].map(t => (<button key={t} className={createType===t?'chip active':'chip'} onClick={()=>setCreateType(t)}>{t} Real</button>))}</div>
              <textarea className="input area" placeholder="Write something real - ABCDE all - E compress auto..." value={createText} onChange={e=>setCreateText(e.target.value)} />
              <button className="btn ghost" style={{ marginTop: 8 }} onClick={() => fileRef.current?.click()}>📸 Upload Real Photo E Compress <500KB</button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={handlePhotoUpload} />
              {photoPreview && <img src={photoPreview} alt="real" className="photo" style={{maxHeight:200}} />}
              <div style={{fontSize:10,color:'var(--muted)',marginTop:4}}>E) Auto compressed to &lt;500KB JPEG Real</div>
              <button className="btn primary full" onClick={handlePublish}>Publish Real → ABCDE ✓</button>
              <div className="sheet-foot">A PWA B Likes C Share D Dark E Compress - All Simple Real</div>
            </div>
          </div>
        )}

        {showEditProfile && (
          <div className="sheet-bg" onClick={() => setShowEditProfile(false)}>
            <div className="sheet" onClick={e => e.stopPropagation()}>
              <div className="sheet-handle" /><div className="sheet-head"><b>Edit Profile - Real - ABCDE</b><button className="ghost" onClick={() => setShowEditProfile(false)}>✕</button></div>
              <div style={{ textAlign: 'center', marginBottom: 12 }}>
                <button className="avatar big" onClick={() => editAvatarRef.current?.click()} style={{ background: editForm.photo ? `url(${editForm.photo}) center/cover` : profile.photo ? `url(${profile.photo}) center/cover` : 'linear-gradient(135deg,#3d3dff,#ff6a4d)', color: '#fff', border: 'none' }}>{!editForm.photo && !profile.photo && editForm.name[0]}</button>
                <input ref={editAvatarRef} type="file" accept="image/*" hidden onChange={e => handleAvatarUpload(e, true)} />
                <div style={{marginTop:8}}><button className="btn small ghost" onClick={()=>editAvatarRef.current?.click()}>📸 Change E Compress</button></div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <input className="input" value={editForm.name} onChange={e=>setEditForm({...editForm,name:e.target.value})} placeholder="Name Real ABCDE" />
                <input className="input" value={editForm.username} onChange={e=>setEditForm({...editForm,username:e.target.value.toLowerCase().replace(/[^a-z0-9_]/g,'')})} placeholder="username real" />
                <input className="input" value={editForm.location} onChange={e=>setEditForm({...editForm,location:e.target.value})} placeholder="Kurnool Real ABCDE" />
                <textarea className="input area" value={editForm.bio} onChange={e=>setEditForm({...editForm,bio:e.target.value})} placeholder="Bio Real ABCDE" />
                <input className="input" value={editForm.interests} onChange={e=>setEditForm({...editForm,interests:e.target.value})} placeholder="Cricket, Coding Real ABCDE" />
              </div>
              <button className="btn primary full" onClick={saveEditProfile}>Save Real Profile ✓ ABCDE</button>
            </div>
          </div>
        )}

        {showMessages && (
          <div className="sheet-bg" onClick={() => { setShowMessages(false); setActiveChat(null); }}>
            <div className="sheet large" onClick={e => e.stopPropagation()}>
              <div className="sheet-handle" /><div className="sheet-head"><b>{activeChat ? `${activeChat.name} - Real DM` : 'Messages - Real DMs ABCDE'}</b><button className="ghost" onClick={() => activeChat ? setActiveChat(null) : setShowMessages(false)}>✕</button></div>
              {!activeChat ? (
                <>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}><input className="search" style={{ marginBottom: 0 }} placeholder="Search real chats ABCDE..." value={search} onChange={e=>setSearch(e.target.value)} /><button className="btn small primary" onClick={()=>{const name=window.prompt('Enter real name for DM Real ABCDE'); if(name?.trim()){const newConv={id:Date.now(),name:name.trim(),last:'New real chat ABCDE',time:'now',unread:0,photo:null};setConversations([newConv,...conversations]);setActiveChat(newConv);}}}>+ New DM Real</button></div>
                  <div className="list">{conversations.filter(c=>!search||c.name.toLowerCase().includes(search.toLowerCase())).map(c=>(<div key={c.id} className="row" onClick={()=>{setActiveChat(c);setConversations(prev=>prev.map(x=>x.id===c.id?{...x,unread:0}:x));}} style={{cursor:'pointer'}}><div className="avatar" style={{background:c.photo?`url(${c.photo}) center/cover`:'linear-gradient(135deg,#3d3dff,#ff6a4d)',color:'#fff'}}>{!c.photo&&c.name[0]}</div><div className="row-main"><div className="row-name">{c.name} • ABCDE</div><div className="row-sub">{c.last} • {c.time} • Real ABCDE</div></div>{c.unread>0&&<span className="unread">{c.unread}</span>}</div>))}</div>
                </>
              ) : (
                <div className="chat"><div className="chat-bubbles"><div className="bubble them">Real DM with {activeChat.name} - ABCDE all added - A PWA B Likes C Share D Dark E Compress</div>{myDmsForChat.map(m=>(<div key={m.id} className={`bubble ${m.me?'me':'them'}`}>{m.text} • {m.time}</div>))}</div><div className="chat-input"><input className="input" placeholder={`Message ${activeChat.name} Real ABCDE...`} value={chatInput} onChange={e=>setChatInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter') sendMessage();}} /><button className="btn primary" onClick={sendMessage}>Send Real →</button></div></div>
              )}
            </div>
          </div>
        )}

        {toast && <div className="toast">{toast} • ABCDE Real</div>}
      </div>
    </div>
  );
          }
