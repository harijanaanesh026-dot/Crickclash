import React, { useState, useEffect, useRef, useMemo } from 'react';
import './App.css';

// REAL ONLY - Simple - First nundi
const REAL_USER = {
  name: "You", username: "you", location: "Kurnool",
  bio: "Real person. Building real communities.",
  photo: null, joined: "Dec 2026", interests: ["Cricket", "Coding"]
};

export default function App() {
  const [tab, setTab] = useState('today');
  const [search, setSearch] = useState('');
  const [searchFocus, setSearchFocus] = useState(false);
  const [communityFilter, setCommunityFilter] = useState('All');

  // REAL DATA - localStorage - No fake - First nundi
  const [todayItems, setTodayItems] = useState(() => { try { return JSON.parse(localStorage.getItem('real_today_v2') || '[]'); } catch { return []; } });
  const [communities, setCommunities] = useState(() => { try { return JSON.parse(localStorage.getItem('real_comms_v2') || '[]'); } catch { return []; } });
  const [joinedIds, setJoinedIds] = useState(() => { try { return new Set(JSON.parse(localStorage.getItem('real_joined_v2') || '[]')); } catch { return new Set(); } });
  const [joinedCommunities, setJoinedCommunities] = useState(() => { try { return new Set(JSON.parse(localStorage.getItem('real_joined_comms_v2') || '[]')); } catch { return new Set(); } });
  const [myPosts, setMyPosts] = useState(() => { try { return JSON.parse(localStorage.getItem('real_posts_v2') || '[]'); } catch { return []; } });
  const [profile, setProfile] = useState(() => { try { return JSON.parse(localStorage.getItem('real_profile_v2') || 'null') || REAL_USER; } catch { return REAL_USER; } });
  const [dms, setDms] = useState(() => { try { return JSON.parse(localStorage.getItem('real_dms_v2') || '[]'); } catch { return []; } });
  const [conversations, setConversations] = useState(() => { try { return JSON.parse(localStorage.getItem('real_conv_v2') || '[{"id":1,"name":"ANESH","last":"Welcome to Gather Real","time":"now","unread":1,"photo":null}]'); } catch { return [{ id: 1, name: "ANESH", last: "Welcome", time: "now", unread: 1, photo: null }]; } });

  // UI Simple - First nundi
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

  const fileRef = useRef(null);
  const avatarRef = useRef(null);
  const editAvatarRef = useRef(null);
  const showToast = (m) => { setToast(m); setTimeout(() => setToast(''), 2000); };

  // Save - First nundi
  useEffect(() => { localStorage.setItem('real_today_v2', JSON.stringify(todayItems)); }, [todayItems]);
  useEffect(() => { localStorage.setItem('real_comms_v2', JSON.stringify(communities)); }, [communities]);
  useEffect(() => { localStorage.setItem('real_joined_v2', JSON.stringify([...joinedIds])); }, [joinedIds]);
  useEffect(() => { localStorage.setItem('real_joined_comms_v2', JSON.stringify([...joinedCommunities])); }, [joinedCommunities]);
  useEffect(() => { localStorage.setItem('real_posts_v2', JSON.stringify(myPosts)); }, [myPosts]);
  useEffect(() => { localStorage.setItem('real_profile_v2', JSON.stringify(profile)); }, [profile]);
  useEffect(() => { localStorage.setItem('real_dms_v2', JSON.stringify(dms)); }, [dms]);
  useEffect(() => { localStorage.setItem('real_conv_v2', JSON.stringify(conversations)); }, [conversations]);

  // Photo upload - REAL - First nundi simple
  const handleAvatarUpload = (e, isEdit) => {
    const file = e.target.files?.[0]; if (!file) return;
    if (file.size > 2*1024*1024) { showToast("Max 2MB Real"); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (isEdit) setEditForm(f => ({ ...f, photo: ev.target.result }));
      else { setProfile(p => ({ ...p, photo: ev.target.result })); showToast("Photo Real ✓"); }
    };
    reader.readAsDataURL(file);
  };
  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  // CORE FUNCTIONS - First nundi correct - Simple
  const toggleJoinCommunity = (id) => {
    const s = new Set(joinedCommunities);
    if (s.has(id)) s.delete(id); else s.add(id);
    setJoinedCommunities(s);
    if (navigator.vibrate) navigator.vibrate(10);
  };

  const handleCreateCommunity = () => {
    if (!newCommName.trim()) { showToast("Add name Real"); return; }
    const grads = ["linear-gradient(135deg,#3d3dff,#7a5cff)", "linear-gradient(135deg,#0fa968,#16c4b5)", "linear-gradient(135deg,#e0457b,#ff7a59)", "linear-gradient(135deg,#e08a00,#ff6a4d)"];
    const newC = { id: Date.now(), name: newCommName.trim(), members: 1, active: "Just created Real", cat: newCommCat, gradient: grads[communities.length % grads.length], real: true, createdBy: profile.name };
    setCommunities([newC, ...communities]);
    setJoinedCommunities(s => new Set([...s, newC.id]));
    setNewCommName(''); showToast("Community Real ✓");
  };

  const handlePublish = () => {
    if (!createText.trim() && !photoPreview) { showToast("Write real"); return; }
    const newPost = { id: Date.now(), type: createType, title: createText.slice(0, 60) || 'Post Real', text: createText, photo: photoPreview, author: profile.name, authorPhoto: profile.photo, time: "now", real: true };
    setMyPosts([newPost, ...myPosts]);
    setTodayItems([newPost, ...todayItems]);
    setCreateText(''); setPhotoPreview(null); setShowCreate(false);
    showToast("Published Real ✓");
  };

  const toggleJoin = (id) => {
    const s = new Set(joinedIds);
    if (s.has(id)) s.delete(id); else s.add(id);
    setJoinedIds(s);
  };

  // Search & Filter - Simple
  const searchResults = useMemo(() => {
    if (!search.trim()) return { communities: [], posts: [] };
    const q = search.toLowerCase();
    return { communities: communities.filter(c => c.name.toLowerCase().includes(q)), posts: todayItems.filter(p => p.text.toLowerCase().includes(q)) };
  }, [search, communities, todayItems]);

  const filteredCommunities = communities.filter(c => {
    const byCat = communityFilter === 'All' || c.cat === communityFilter;
    const bySearch = !search || c.name.toLowerCase().includes(search.toLowerCase());
    return byCat && bySearch;
  });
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
          <button className="icon-btn" onClick={() => setShowMessages(true)}>💬{conversations.reduce((a,c)=>a+(c.unread||0),0)>0 && <span className="badge">{conversations.reduce((a,c)=>a+(c.unread||0),0)}</span>}</button>
        </header>

        {tab === 'today' && (
          <div className="page">
            <input className="search" placeholder="Search real posts..." value={search} onChange={e=>setSearch(e.target.value)} onFocus={()=>setSearchFocus(true)} onBlur={()=>setTimeout(()=>setSearchFocus(false),200)} />
            {searchFocus && search.trim() && (
              <div className="card" style={{ position: 'absolute', top: 100, left: 14, right: 14, zIndex: 10, maxHeight: 200, overflow: 'auto' }}>
                {searchResults.posts.length===0 && searchResults.communities.length===0 ? <div className="note">No real for "{search}"</div> : <>{searchResults.posts.map(p=><div key={p.id} className="row"><div className="avatar small">📝</div><div className="row-main"><div className="row-name">{p.text.slice(0,40)}</div></div></div>)}</>}
              </div>
            )}
            <div className="hero-simple"><div className="hero-num">{todayItems.length}</div><div className="hero-text">{todayItems.length} real posts • {communities.length} communities • {joinedIds.size} joined</div><div className="hero-line">First nundi correct • Simple • Real only</div></div>

            {todayItems.length===0 ? (
              <div className="card empty"><div style={{fontSize:40}}>🌱</div><div style={{fontWeight:800,marginTop:8}}>No real posts yet</div><div style={{fontSize:12,color:'var(--muted)',marginTop:6}}>First app simple ga<br/>Tap + to create first real post</div><button className="btn primary full" onClick={()=>setShowCreate(true)}>Create First Real Post →</button></div>
            ) : (
              <div className="cards">{todayItems.map(item=>(
                <div key={item.id} className="card">
                  <div className="card-head"><div style={{display:'flex',gap:10,alignItems:'center'}}><div className="avatar" style={{background:item.authorPhoto?`url(${item.authorPhoto}) center/cover`:'#e0defe'}}>{!item.authorPhoto&&item.author[0]}</div><div><div className="card-title" style={{fontSize:15}}>{item.title} • Real</div><div className="card-sub">by {item.author} • {item.time} • Real</div></div></div><button className="more" onClick={()=>{if(window.confirm('Delete real post?')) setTodayItems(todayItems.filter(t=>t.id!==item.id))}}>⋯</button></div>
                  <div style={{marginTop:10}}>{item.text}</div>
                  {item.photo && <img src={item.photo} alt="real" className="photo" />}
                  <button className={`cta ${joinedIds.has(item.id)?'done':''}`} onClick={()=>toggleJoin(item.id)}>{joinedIds.has(item.id)?'Done ✓ Real':'Join Real'}</button>
                </div>
              ))}</div>
            )}
            <div className="footer">©️2026 Production By ANESH • Real Only</div>
          </div>
        )}

        {tab === 'communities' && (
          <div className="page">
            <div className="chips">{['All', 'College', 'City', 'Locality', 'Coding', 'Sports', 'Gaming', 'Music', 'Movies', 'Events'].map(cat => (<button key={cat} className={communityFilter === cat ? 'chip active' : 'chip'} onClick={() => setCommunityFilter(cat)}>{cat}</button>))}</div>
            <div className="card"><div className="card-title">+ Create Real Community</div><div style={{display:'flex',gap:8,marginTop:10}}><input className="input" placeholder="e.g. Kurnool Coders Real" value={newCommName} onChange={e=>setNewCommName(e.target.value)} /><select className="input" style={{width:110}} value={newCommCat} onChange={e=>setNewCommCat(e.target.value)}>{['College','City','Locality','Coding','Sports','Gaming','Music','Movies','Events'].map(c=><option key={c}>{c}</option>)}</select><button className="btn primary" onClick={handleCreateCommunity}>Create Real →</button></div></div>
            <div className="section"><div className="section-title">Your Real Communities ({myCommunitiesList.length})</div>{myCommunitiesList.length===0?<div className="note">No real communities. Create one above.</div>:<div className="h-scroll">{myCommunitiesList.map(c=>(<div key={c.id} className="tile" style={{background:c.gradient}}><div className="tile-name">{c.name}</div><div className="tile-meta">Real • {c.active}</div></div>))}</div>}</div>
            <div className="section"><div className="section-title">Explore Real</div>{filteredCommunities.length===0?<div className="note">No communities. Create first real one.</div>:filteredCommunities.map(c=>(<div key={c.id} className="row"><div className="tile small" style={{background:c.gradient}}/><div className="row-main"><div className="row-name">{c.name} - Real</div><div className="row-sub">{c.members} members • {c.cat} • Real</div></div><button className={joinedCommunities.has(c.id)?'btn small done':'btn small'} onClick={()=>toggleJoinCommunity(c.id)}>{joinedCommunities.has(c.id)?'Joined ✓':'Join Real'}</button></div>))}</div>
            <div className="footer">©️2026 Production By ANESH • Real Only</div>
          </div>
        )}

        {tab === 'profile' && (
          <div className="page">
            <div className="profile-simple">
              <button className="avatar big" onClick={()=>avatarRef.current?.click()} style={{background:profile.photo?`url(${profile.photo}) center/cover`:'linear-gradient(135deg,#3d3dff,#ff6a4d)',color:'#fff'}}>{!profile.photo&&profile.name[0]}</button>
              <input ref={avatarRef} type="file" accept="image/*" hidden onChange={e=>handleAvatarUpload(e,false)} />
              <div className="profile-name">{profile.name} • Real</div>
              <div className="profile-username">@{profile.username} • {profile.location}</div>
              <div className="profile-bio">{profile.bio}</div>
              <div className="profile-meta" style={{fontSize:11,color:'var(--muted)',marginTop:4}}>{myCommunitiesList.length} Communities • {myPosts.length} Real Posts • Real</div>
              <div className="chips" style={{justifyContent:'center',marginTop:8}}>{profile.interests.map(i=><span key={i} className="chip">{i} • Real</span>)}</div>
              <div style={{display:'flex',gap:8,marginTop:12,justifyContent:'center'}}><button className="btn small ghost" onClick={()=>avatarRef.current?.click()}>📸 Change Photo Real</button><button className="btn small" onClick={openEditProfile}>✏️ Edit Profile Real</button></div>
            </div>
            <div className="section"><div className="section-title">My Real Posts ({myPosts.length})</div>{myPosts.length===0?<div className="note">No real posts yet. Tap + to create Real only.</div>:myPosts.map(p=>(<div key={p.id} className="card"><div className="card-title">{p.title} - Real</div><div className="card-sub">{p.time} • Real</div><div style={{marginTop:8}}>{p.text}</div>{p.photo&&<img src={p.photo} alt="real" className="photo" />}<button className="btn small ghost" style={{marginTop:8}} onClick={()=>{if(window.confirm('Delete real?')){setMyPosts(myPosts.filter(x=>x.id!==p.id));setTodayItems(todayItems.filter(x=>x.id!==p.id));}}}>Delete Real</button></div>))}</div>
            <div className="card" style={{background:'var(--text)',color:'var(--bg)',marginTop:16}}><div style={{fontWeight:800,fontSize:13}}>Clear Real Data</div><div style={{fontSize:11,opacity:.7,marginTop:4}}>Deletes all real posts, communities, DMs - Real delete.</div><button className="btn" style={{background:'var(--bg)',color:'var(--text)',marginTop:8,fontSize:12}} onClick={()=>{if(window.confirm('Delete ALL real data? Real delete.')){localStorage.clear();window.location.reload();}}}>Clear All Real</button></div>
            <div className="footer">©️2026 Production By ANESH • Real Only • Kurnool</div>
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
              <div className="sheet-handle" /><div className="sheet-head"><b>Create Real</b><button className="ghost" onClick={() => setShowCreate(false)}>✕</button></div>
              <div className="chips" style={{ marginBottom: 10 }}>{['post','event','question','help'].map(t => (<button key={t} className={createType===t?'chip active':'chip'} onClick={()=>setCreateType(t)}>{t} Real</button>))}</div>
              <textarea className="input area" placeholder={createType==='event'?'Real event - Cricket at 5pm Raj Vihar - Real':'Write something real...'} value={createText} onChange={e=>setCreateText(e.target.value)} />
              <button className="btn ghost" style={{ marginTop: 8 }} onClick={() => fileRef.current?.click()}>📸 Upload Real Photo</button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={handlePhotoUpload} />
              {photoPreview && <img src={photoPreview} alt="real" className="photo" />}
              <button className="btn primary full" onClick={handlePublish}>Publish Real → Simple</button>
              <div className="sheet-foot">Real only • Saved locally • No fake • First nundi correct</div>
            </div>
          </div>
        )}

        {showEditProfile && (
          <div className="sheet-bg" onClick={() => setShowEditProfile(false)}>
            <div className="sheet" onClick={e => e.stopPropagation()}>
              <div className="sheet-handle" /><div className="sheet-head"><b>Edit Profile - Real - First nundi</b><button className="ghost" onClick={() => setShowEditProfile(false)}>✕</button></div>
              <div style={{ textAlign: 'center', marginBottom: 12 }}>
                <button className="avatar big" onClick={() => editAvatarRef.current?.click()} style={{ background: editForm.photo ? `url(${editForm.photo}) center/cover` : profile.photo ? `url(${profile.photo}) center/cover` : 'linear-gradient(135deg,#3d3dff,#ff6a4d)', color: '#fff', border: 'none' }}>{!editForm.photo && !profile.photo && editForm.name[0]}</button>
                <div style={{ marginTop: 8 }}><button className="btn small ghost" onClick={() => editAvatarRef.current?.click()}>📸 Change Photo Real</button></div>
                <input ref={editAvatarRef} type="file" accept="image/*" hidden onChange={e => handleAvatarUpload(e, true)} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <input className="input" value={editForm.name} onChange={e=>setEditForm({...editForm,name:e.target.value})} placeholder="Name Real" />
                <input className="input" value={editForm.username} onChange={e=>setEditForm({...editForm,username:e.target.value.toLowerCase().replace(/[^a-z0-9_]/g,'')})} placeholder="username real" />
                <input className="input" value={editForm.location} onChange={e=>setEditForm({...editForm,location:e.target.value})} placeholder="Kurnool Real" />
                <textarea className="input area" value={editForm.bio} onChange={e=>setEditForm({...editForm,bio:e.target.value})} placeholder="Bio Real" />
                <input className="input" value={editForm.interests} onChange={e=>setEditForm({...editForm,interests:e.target.value})} placeholder="Cricket, Coding Real" />
              </div>
              <button className="btn primary full" onClick={saveEditProfile}>Save Real Profile ✓</button>
            </div>
          </div>
        )}

        {showMessages && (
          <div className="sheet-bg" onClick={() => { setShowMessages(false); setActiveChat(null); }}>
            <div className="sheet large" onClick={e => e.stopPropagation()}>
              <div className="sheet-handle" /><div className="sheet-head"><b>{activeChat ? `${activeChat.name} - Real DM` : 'Messages - Real DMs'}</b><button className="ghost" onClick={() => activeChat ? setActiveChat(null) : setShowMessages(false)}>✕</button></div>
              {!activeChat ? (
                <>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}><input className="search" style={{ marginBottom: 0 }} placeholder="Search real chats..." value={search} onChange={e=>setSearch(e.target.value)} /><button className="btn small primary" onClick={()=>{const name=window.prompt('Enter real name for DM Real'); if(name?.trim()){const newConv={id:Date.now(),name:name.trim(),last:'New real chat',time:'now',unread:0,photo:null};setConversations([newConv,...conversations]);setActiveChat(newConv);}}}>+ New DM Real</button></div>
                  <div className="list">{conversations.filter(c=>!search||c.name.toLowerCase().includes(search.toLowerCase())).map(c=>(<div key={c.id} className="row" onClick={()=>{setActiveChat(c);setConversations(prev=>prev.map(x=>x.id===c.id?{...x,unread:0}:x));}} style={{cursor:'pointer'}}><div className="avatar" style={{background:c.photo?`url(${c.photo}) center/cover`:'linear-gradient(135deg,#3d3dff,#ff6a4d)',color:'#fff'}}>{!c.photo&&c.name[0]}</div><div className="row-main"><div className="row-name">{c.name}</div><div className="row-sub">{c.last} • {c.time} • Real</div></div>{c.unread>0&&<span className="unread">{c.unread}</span>}</div>))}</div>
                </>
              ) : (
                <div className="chat"><div className="chat-bubbles"><div className="bubble them">Welcome to real DM with {activeChat.name} - Real only</div>{myDmsForChat.map(m=>(<div key={m.id} className={`bubble ${m.me?'me':'them'}`}>{m.text} • {m.time}</div>))}</div><div className="chat-input"><input className="input" placeholder={`Message ${activeChat.name} - Real...`} value={chatInput} onChange={e=>setChatInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter') sendMessage();}} /><button className="btn primary" onClick={sendMessage}>Send Real →</button></div></div>
              )}
            </div>
          </div>
        )}

        {toast && <div className="toast">{toast} • Real • First nundi correct</div>}
      </div>
    </div>
  );
                                                                                                          }
