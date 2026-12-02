import React, { useState, useEffect, useMemo, useRef } from 'react';
import './App.css';

// REAL ONLY - No fake
const REAL_USER = {
  name: "You", username: "you", location: "Kurnool, Andhra Pradesh",
  bio: "Real person. Building real communities.",
  joined: "Dec 2026", followers: 0, following: 0, interests: ["Cricket", "Coding"], photo: null
};

export default function App() {
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('gather_theme_v2') || 'auto'; } catch { return 'auto'; } });
  const systemDark = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const effectiveTheme = theme === 'auto' ? (systemDark ? 'dark' : 'light') : theme;
  useEffect(() => { try { localStorage.setItem('gather_theme_v2', theme); } catch {} }, [theme]);
  useEffect(() => { document.documentElement.setAttribute('data-theme', effectiveTheme); }, [effectiveTheme]);

  const [tab, setTab] = useState('today');
  const [discoverTab, setDiscoverTab] = useState('foryou');
  const [communityFilter, setCommunityFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [searchFocus, setSearchFocus] = useState(false);
  
  // REAL DATA - localStorage
  const [todayItems, setTodayItems] = useState(() => { try { return JSON.parse(localStorage.getItem('real_today_v2') || '[]'); } catch { return []; } });
  const [communities, setCommunities] = useState(() => { try { return JSON.parse(localStorage.getItem('real_comms_v2') || '[]'); } catch { return []; } });
  const [joinedIds, setJoinedIds] = useState(() => { try { return new Set(JSON.parse(localStorage.getItem('real_joined_v2') || '[]')); } catch { return new Set(); } });
  const [joinedCommunities, setJoinedCommunities] = useState(() => { try { return new Set(JSON.parse(localStorage.getItem('real_joined_comms_v2') || '[]')); } catch { return new Set(); } });
  const [myPosts, setMyPosts] = useState(() => { try { return JSON.parse(localStorage.getItem('real_posts_v2') || '[]'); } catch { return []; } });
  const [profile, setProfile] = useState(() => { try { return JSON.parse(localStorage.getItem('real_profile_v2') || 'null') || REAL_USER; } catch { return REAL_USER; } });
  const [dms, setDms] = useState(() => { try { return JSON.parse(localStorage.getItem('real_dms_v2') || '[]'); } catch { return []; } }); // {id, name, messages:[{text, me, time}]}
  const [conversations, setConversations] = useState(() => { try { return JSON.parse(localStorage.getItem('real_conv_v2') || '[{"id":1,"name":"ANESH","last":"Welcome to Gather Real 👋","time":"now","unread":1,"isFollower":true,"photo":null}]'); } catch { return [{ id: 1, name: "ANESH", last: "Welcome to Gather Real", time: "now", unread: 1, isFollower: true, photo: null }]; } });

  const [newCommName, setNewCommName] = useState('');
  const [newCommCat, setNewCommCat] = useState('Locality');
  const [showCreate, setShowCreate] = useState(false);
  const [showActivity, setShowActivity] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const [showSafety, setShowSafety] = useState(null);
  const [activeCommunity, setActiveCommunity] = useState(null);
  const [activeChat, setActiveChat] = useState(null);
  const [chatInput, setChatInput] = useState('');
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', username: '', location: '', bio: '', interests: '' });
  const [createType, setCreateType] = useState('post');
  const [createText, setCreateText] = useState('');
  const [createPoll1, setCreatePoll1] = useState('');
  const [createPoll2, setCreatePoll2] = useState('');
  const [shareTo, setShareTo] = useState('myspace');
  const [photoPreview, setPhotoPreview] = useState(null);
  const fileRef = useRef(null);
  const avatarRef = useRef(null);
  const editAvatarRef = useRef(null);
  const [toast, setToast] = useState('');
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  // Save
  useEffect(() => { try { localStorage.setItem('real_today_v2', JSON.stringify(todayItems)); } catch {} }, [todayItems]);
  useEffect(() => { try { localStorage.setItem('real_comms_v2', JSON.stringify(communities)); } catch {} }, [communities]);
  useEffect(() => { try { localStorage.setItem('real_joined_v2', JSON.stringify([...joinedIds])); } catch {} }, [joinedIds]);
  useEffect(() => { try { localStorage.setItem('real_joined_comms_v2', JSON.stringify([...joinedCommunities])); } catch {} }, [joinedCommunities]);
  useEffect(() => { try { localStorage.setItem('real_posts_v2', JSON.stringify(myPosts)); } catch {} }, [myPosts]);
  useEffect(() => { try { localStorage.setItem('real_profile_v2', JSON.stringify(profile)); } catch {} }, [profile]);
  useEffect(() => { try { localStorage.setItem('real_dms_v2', JSON.stringify(dms)); } catch {} }, [dms]);
  useEffect(() => { try { localStorage.setItem('real_conv_v2', JSON.stringify(conversations)); } catch {} }, [conversations]);

  // Profile photo upload - REAL
  const handleAvatarUpload = (e, isEdit = false) => {
    const file = e.target.files?.[0]; if (!file) return;
    if (file.size > 2 * 1024 * 1024) { showToast("Photo too large - Max 2MB - Real"); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (isEdit) {
        setEditForm(f => ({ ...f, photo: ev.target.result }));
      } else {
        setProfile(p => ({ ...p, photo: ev.target.result }));
        showToast("Profile photo updated - Real ✓");
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader(); reader.onload = (ev) => setPhotoPreview(ev.target.result); reader.readAsDataURL(file);
  };

  const openEditProfile = () => {
    setEditForm({ name: profile.name, username: profile.username, location: profile.location, bio: profile.bio, interests: profile.interests.join(', '), photo: profile.photo });
    setShowEditProfile(true);
  };

  const saveEditProfile = () => {
    if (!editForm.name.trim()) { showToast("Name required - Real"); return; }
    if (!editForm.username.trim()) { showToast("Username required - Real"); return; }
    const interestsArr = editForm.interests.split(',').map(s => s.trim()).filter(Boolean);
    setProfile({ ...profile, name: editForm.name.trim(), username: editForm.username.trim().toLowerCase(), location: editForm.location.trim(), bio: editForm.bio.trim(), interests: interestsArr, photo: editForm.photo || profile.photo });
    setShowEditProfile(false);
    showToast("Profile updated - Real ✓");
  };

  // Search - REAL
  const searchResults = useMemo(() => {
    if (!search.trim()) return { communities: [], posts: [] };
    const q = search.toLowerCase();
    return {
      communities: communities.filter(c => c.name.toLowerCase().includes(q) || c.cat.toLowerCase().includes(q)),
      posts: [...todayItems, ...myPosts].filter(p => (p.title + ' ' + p.text + ' ' + p.community).toLowerCase().includes(q))
    };
  }, [search, communities, todayItems, myPosts]);

  // DMs - REAL
  const sendMessage = () => {
    if (!chatInput.trim() || !activeChat) return;
    const newMsg = { text: chatInput.trim(), me: true, time: "now", id: Date.now() };
    // Update conversations
    setConversations(prev => prev.map(c => c.id === activeChat.id ? { ...c, last: newMsg.text, time: "now", unread: 0 } : c));
    // Update dms store
    setDms(prev => {
      const existing = prev.find(d => d.id === activeChat.id);
      if (existing) {
        return prev.map(d => d.id === activeChat.id ? { ...d, messages: [...d.messages, newMsg] } : d);
      } else {
        return [...prev, { id: activeChat.id, name: activeChat.name, messages: [newMsg] }];
      }
    });
    setChatInput('');
    showToast("Message sent - Real");
  };

  const rotatedToday = useMemo(() => {
    const day = new Date().getDate();
    const shift = todayItems.length ? day % todayItems.length : 0;
    return [...todayItems.slice(shift), ...todayItems.slice(0, shift)];
  }, [todayItems]);

  const toggleJoin = (id) => {
    const newSet = new Set(joinedIds);
    if (newSet.has(id)) newSet.delete(id); else newSet.add(id);
    setJoinedIds(newSet);
    if (navigator.vibrate) navigator.vibrate(10);
  };

  const votePoll = (itemId, optIdx) => {
    setTodayItems(items => items.map(it => {
      if (it.id !== itemId || (!it.options && !it.pollOptions)) return it;
      const opts = it.options || it.pollOptions;
      const newOpts = opts.map((o, i) => i === optIdx ? { ...o, v: o.v + 1 } : o);
      return { ...it, options: newOpts, pollOptions: newOpts };
    }));
    setMyPosts(items => items.map(it => {
      if (it.id !== itemId) return it;
      const opts = it.options || it.pollOptions;
      if (!opts) return it;
      const newOpts = opts.map((o, i) => i === optIdx ? { ...o, v: o.v + 1 } : o);
      return { ...it, options: newOpts, pollOptions: newOpts };
    }));
    setJoinedIds(s => new Set([...s, itemId]));
  };

    const toggleJoinCommunity = (id) => {
    const s = new Set(joinedCommunities);
    if (s.has(id)) s.delete(id); else s.add(id);
    setJoinedCommunities(s);
    if (navigator.vibrate) navigator.vibrate(10);
  };

  const handleCreateCommunity = () => {
    if (!newCommName.trim()) { showToast("Add name - Real"); return; }
    const grads = ["linear-gradient(135deg,#3d3dff,#7a5cff)", "linear-gradient(135deg,#0fa968,#16c4b5)", "linear-gradient(135deg,#e0457b,#ff7a59)", "linear-gradient(135deg,#e08a00,#ff6a4d)"];
    const newC = { id: Date.now(), name: newCommName.trim(), members: 1, active: "Just created - Real", cat: newCommCat, gradient: grads[communities.length % grads.length], real: true, createdBy: profile.name };
    setCommunities([newC, ...communities]);
    setJoinedCommunities(s => new Set([...s, newC.id]));
    setNewCommName('');
    showToast("Real community created ✓");
  };

  const handlePublish = () => {
    if (!createText.trim() && createType !== 'photo') { showToast("Write real"); return; }
    if (createType === 'poll' && (!createPoll1.trim() || !createPoll2.trim())) { showToast("Add both options"); return; }
    const newPost = {
      id: Date.now(), type: createType, community: shareTo === 'myspace' ? 'My Space' : communities.find(c => String(c.id) === shareTo)?.name || 'My Space',
      title: createText.slice(0, 60) || (createType === 'poll' ? 'Poll Real' : createType === 'event' ? 'Event Real' : 'Post Real'),
      text: createText, photo: photoPreview,
      options: createType === 'poll' ? [{ t: createPoll1, v: 1 }, { t: createPoll2, v: 0 }] : null,
      pollOptions: createType === 'poll' ? [{ t: createPoll1, v: 1 }, { t: createPoll2, v: 0 }] : null,
      author: profile.name, authorPhoto: profile.photo, time: "now", real: true,
      cta: createType === 'event' ? "Count me in" : createType === 'poll' ? "Vote" : "Reply",
      done: "Done ✓ Real", gradient: createType === 'event' ? 'linear-gradient(135deg,#0fa968,#0b7fd1)' : null
    };
    setMyPosts([newPost, ...myPosts]);
    setTodayItems([newPost, ...todayItems]);
    setCreateText(''); setCreatePoll1(''); setCreatePoll2(''); setPhotoPreview(null); setShowCreate(false);
    showToast("Published - Real ✓");
  };

  const filteredCommunities = communities.filter(c => {
    const byCat = communityFilter === 'All' || c.cat === communityFilter;
    const bySearch = !search || c.name.toLowerCase().includes(search.toLowerCase());
    return byCat && bySearch;
  });

  const myCommunitiesList = communities.filter(c => joinedCommunities.has(c.id));
  const myDmsForChat = dms.find(d => d.id === activeChat?.id)?.messages || [];

  return (
    <div className="app">
      <div className="shell">
        <header className="header">
          <div className="header-title">{tab === 'today' && 'Today • Real'}{tab === 'discover' && 'Discover • Real'}{tab === 'communities' && 'Communities • Real'}{tab === 'profile' && 'Profile • Real'}</div>
          <div className="header-actions">
            <button className="icon-btn" onClick={() => setShowMessages(true)}>💬{conversations.reduce((a,c)=>a+(c.unread||0),0)>0 && <span className="badge">{conversations.reduce((a,c)=>a+(c.unread||0),0)}</span>}</button>
            <button className="icon-btn has-badge" onClick={() => setShowActivity(true)}>🔔{myPosts.length>0 && <span className="badge">{myPosts.length}</span>}</button>
          </div>
        </header>

        {tab === 'today' && (
          <div className="page">
            <div className="today-hero">
              <div className="hero-number">{joinedIds.size}/{rotatedToday.length || 0}</div>
              <div className="hero-text">things you joined today - Real only</div>
              <div className="progress-track"><div className="progress-bar" style={{ width: rotatedToday.length ? `${(joinedIds.size / rotatedToday.length) * 100}%` : '0%' }} /></div>
              <div className="note" style={{ marginTop: 12, marginBottom: 0 }}>✅ Real only - No fake - All saved locally</div>
            </div>

            {rotatedToday.length === 0 ? (
              <div className="card empty">
                <div style={{ fontSize: 48, textAlign: 'center' }}>🌱</div>
                <div style={{ fontWeight: 800, textAlign: 'center', marginTop: 8, fontSize: 18 }}>No real posts yet</div>
                <div style={{ fontSize: 13, color: 'var(--muted)', textAlign: 'center', marginTop: 6, lineHeight: 1.4 }}>No fake feed. This is real.<br/>Tap + below to create your first real post.<br/>It will be saved on your device.</div>
                <button className="btn primary full" onClick={() => setShowCreate(true)}>Create First Real Post →</button>
              </div>
            ) : (
              <div className="cards">
                {rotatedToday.map(item => {
                  const isJoined = joinedIds.has(item.id);
                  const opts = item.options || item.pollOptions;
                  if (opts) {
                    const total = opts.reduce((s, o) => s + o.v, 0) || 1;
                    return (
                      <div key={item.id} className="card poll-card">
                        <div className="card-head"><div><div className="card-title">{item.title} - Real</div><div className="card-sub">Real • {item.community} • by {item.author}</div></div><button className="more-btn" onClick={() => setShowSafety(item.id)}>⋯</button></div>
                        <div style={{ marginTop: 8 }}>{item.text}</div>
                        {item.photo && <img src={item.photo} alt="real" className="photo-preview" />}
                        <div className="poll-options">
                          {opts.map((opt, i) => {
                            const pct = Math.round((opt.v / total) * 100);
                            return (<button key={i} className={`poll-opt ${isJoined ? 'voted' : ''}`} onClick={() => votePoll(item.id, i)}><div className="poll-bar" style={{ width: isJoined ? `${pct}%` : '0%' }} /><span className="poll-label">{opt.t}</span>{isJoined && <span className="poll-pct">{pct}%</span>}</button>);
                          })}
                        </div>
                        <button className={`cta small ${isJoined ? 'done' : ''}`} onClick={() => toggleJoin(item.id)}>{isJoined ? 'Voted ✓ Real' : 'Vote Real'}</button>
                      </div>
                    );
                  }
                  if (item.type === 'event') {
                    return (
                      <div key={item.id} className="card event-card" style={{ background: item.gradient || 'linear-gradient(135deg,#0fa968,#0b7fd1)' }}>
                        <div className="event-top"><span className="event-emoji">📅</span><button className="more-btn" onClick={() => setShowSafety(item.id)} style={{ color: '#fff' }}>⋯</button></div>
                        <div className="event-title">{item.title}</div><div className="event-meta">Real • {item.community} • {item.text}</div>
                        {item.photo && <img src={item.photo} alt="real event" className="photo-preview" style={{ marginTop: 10 }} />}
                        <button className={`cta ${isJoined ? 'done' : ''}`} onClick={() => toggleJoin(item.id)}>{isJoined ? 'You’re going ✓ Real' : 'Count me in - Real'}</button>
                      </div>
                    );
                  }
                  return (
                    <div key={item.id} className="card">
                      <div className="card-head">
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                          <div className="avatar" style={{ background: item.authorPhoto ? `url(${item.authorPhoto}) center/cover` : '#e0defe', width: 32, height: 32 }}>{!item.authorPhoto && (item.author?.[0] || 'R')}</div>
                          <div><div className="card-title" style={{ fontSize: 16 }}>{item.title} • Real</div><div className="card-sub">{item.community} • by {item.author} • {item.time}</div></div>
                        </div>
                        <button className="more-btn" onClick={() => { if (window.confirm('Delete this real post?')) { setTodayItems(todayItems.filter(t => t.id !== item.id)); setMyPosts(myPosts.filter(t => t.id !== item.id)); } }}>⋯</button>
                      </div>
                      <div style={{ marginTop: 10 }}>{item.text}</div>
                      {item.photo && <img src={item.photo} alt="real post" className="photo-preview" />}
                      <button className={`cta ${isJoined ? 'done' : ''}`} onClick={() => toggleJoin(item.id)}>{isJoined ? 'Done ✓ Real' : (item.cta || 'Join Real')}</button>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="end-note">🍃 That’s everything for today. No endless scroll. Real only.</div>
            <div className="footer">©️2026 Production By ANESH • Real Only</div>
          </div>
        )}

        {tab === 'discover' && (
          <div className="page">
            <div className="segmented">
              <button className={discoverTab === 'foryou' ? 'seg active' : 'seg'} onClick={() => setDiscoverTab('foryou')}>For you</button>
              <button className={discoverTab === 'nearby' ? 'seg active' : 'seg'} onClick={() => setDiscoverTab('nearby')}>📍 Nearby</button>
            </div>

            {/* SEARCH - REAL */}
            <div style={{ position: 'relative' }}>
              <input className="search" placeholder="Search real communities, posts..." value={search} onChange={e => setSearch(e.target.value)} onFocus={() => setSearchFocus(true)} onBlur={() => setTimeout(() => setSearchFocus(false), 200)} />
              {searchFocus && search.trim() && (
                <div className="card" style={{ position: 'absolute', top: '44px', left: 0, right: 0, zIndex: 5, maxHeight: 280, overflow: 'auto' }}>
                  {searchResults.communities.length === 0 && searchResults.posts.length === 0 ? (
                    <div className="note" style={{ margin: 0 }}>No real results for "{search}"</div>
                  ) : (
                    <>
                      {searchResults.communities.map(c => (
                        <div key={c.id} className="row" style={{ marginBottom: 6 }} onClick={() => { setActiveCommunity(c); setSearch(''); }}><div className="tile small" style={{ background: c.gradient }} /><div className="row-main"><div className="row-name">{c.name} - Real</div><div className="row-sub">{c.cat}</div></div></div>
                      ))}
                      {searchResults.posts.map(p => (
                        <div key={p.id} className="row" style={{ marginBottom: 6 }}><div className="avatar small" style={{ background: '#e0defe' }}>📝</div><div className="row-main"><div className="row-name">{p.title}</div><div className="row-sub">{p.text.slice(0, 40)}...</div></div></div>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="note">Within about 5 km of your approximate area. Exact locations are never shown. Real only.</div>

            {communities.length === 0 ? (
              <div className="card empty"><div style={{ textAlign: 'center', fontWeight: 800 }}>No real communities yet</div><div style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'center', marginTop: 6 }}>Create your first real community in Communities tab - Real only</div></div>
            ) : (
              <>
                <div className="section"><div className="section-title">Real Communities for you</div><div className="h-scroll">{communities.slice(0, 5).map(c => (<div key={c.id} className="tile" style={{ background: c.gradient }} onClick={() => setActiveCommunity(c)}><div className="tile-name">{c.name}</div><div className="tile-meta">{c.members} members • Real</div></div>))}</div></div>
                <div className="section"><div className="section-title">Trending • Real</div><div className="chips">{['#kurnool', '#cricket', '#coding', '#realonly'].map(t => (<button key={t} className="chip" onClick={() => { setSearch(t.slice(1)); showToast(`Searching ${t} - Real`); }}>{t}</button>))}</div></div>
                <div className="section"><div className="section-title">All Real Communities</div>{filteredCommunities.map(c => (<div key={c.id} className="row"><div className="tile small" style={{ background: c.gradient }} /><div className="row-main"><div className="row-name">{c.name} • Real</div><div className="row-sub">{c.members} members • {c.cat} • by {c.createdBy || 'You'}</div></div><button className={joinedCommunities.has(c.id) ? 'btn small done' : 'btn small'} onClick={() => toggleJoinCommunity(c.id)}>{joinedCommunities.has(c.id) ? 'Joined ✓ Real' : 'Join Real'}</button></div>))}</div>
              </>
            )}
            <div className="footer">©️2026 Production By ANESH • Real Only</div>
          </div>
        )}

        {tab === 'communities' && (
          <div className="page">
            <div className="chips">{['All', 'College', 'City', 'Locality', 'Coding', 'Sports', 'Gaming', 'Music', 'Movies', 'Events'].map(cat => (<button key={cat} className={communityFilter === cat ? 'chip active' : 'chip'} onClick={() => setCommunityFilter(cat)}>{cat}</button>))}</div>
            <div className="card create-comm"><div className="card-title">+ Create Real Community</div><div className="create-row"><input className="input" placeholder="e.g. Kurnool Coders - Real" value={newCommName} onChange={e => setNewCommName(e.target.value)} /><select className="input small" value={newCommCat} onChange={e => setNewCommCat(e.target.value)}>{['College', 'City', 'Locality', 'Coding', 'Sports', 'Gaming', 'Music', 'Movies', 'Events'].map(c => <option key={c}>{c}</option>)}</select><button className="btn primary" onClick={handleCreateCommunity}>Create Real →</button></div></div>
            <div className="section"><div className="section-title">Your Real Communities ({myCommunitiesList.length})</div>{myCommunitiesList.length === 0 ? <div className="note">No real communities. Create one above.</div> : <div className="h-scroll">{myCommunitiesList.map(c => (<div key={c.id} className="tile" style={{ background: c.gradient }} onClick={() => setActiveCommunity(c)}><div className="tile-name">{c.name}</div><div className="tile-meta">Real • {c.active}</div></div>))}</div>}</div>
            <div className="section"><div className="section-title">Explore Real</div>{filteredCommunities.length === 0 ? <div className="note">No communities. Create first real one.</div> : filteredCommunities.map(c => (<div key={c.id} className="row"><div className="tile small" style={{ background: c.gradient }} /><div className="row-main"><div className="row-name">{c.name} - Real</div><div className="row-sub">{c.members} members • {c.cat} • Real</div></div><button className={joinedCommunities.has(c.id) ? 'btn small done' : 'btn small'} onClick={() => toggleJoinCommunity(c.id)}>{joinedCommunities.has(c.id) ? 'Joined ✓' : 'Join Real'}</button></div>))}</div>
            <div className="footer">©️2026 Production By ANESH • Real Only</div>
          </div>
        )}

        {tab === 'profile' && (
          <div className="page">
            <div className="profile-header">
              <div className="profile-cover" />
              <div className="profile-main">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <button className="avatar large" onClick={() => avatarRef.current?.click()} style={{ background: profile.photo ? `url(${profile.photo}) center/cover` : 'linear-gradient(135deg,#3d3dff,#ff6a4d)', color: '#fff' }}>{!profile.photo && (profile.name[0] || 'R')}</button>
                  <button className="btn small" onClick={openEditProfile}>Edit Profile • Real</button>
                </div>
                <input ref={avatarRef} type="file" accept="image/*" hidden onChange={e => handleAvatarUpload(e, false)} />
                <div className="profile-name">{profile.name} • Real</div>
                <div className="profile-username">@{profile.username} • {profile.location}</div>
                <div className="profile-bio">{profile.bio}</div>
                <div className="profile-meta">Joined {profile.joined} • Real • {myCommunitiesList.length} Communities • {myPosts.length} Real Posts</div>
                <div className="chips" style={{ marginTop: 8 }}>{profile.interests.map(i => <span key={i} className="chip">{i} • Real</span>)}<button className="chip" onClick={openEditProfile} style={{ borderStyle: 'dashed' }}>+ Edit Interests</button></div>
                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  <button className="btn ghost" onClick={() => avatarRef.current?.click()}>📸 Change Photo - Real</button>
                  <button className="btn ghost" onClick={openEditProfile}>✏️ Edit Profile - Real</button>
                </div>
              </div>
            </div>

            <div className="section"><div className="section-title">My Real Posts ({myPosts.length})</div>{myPosts.length === 0 ? <div className="note">No real posts yet. Tap + to create - Real only.</div> : myPosts.map(p => (<div key={p.id} className="card"><div className="card-title">{p.title} - Real</div><div className="card-sub">{p.community} • {p.time} • Real</div><div style={{ marginTop: 8 }}>{p.text}</div>{p.photo && <img src={p.photo} alt="real" className="photo-preview" />}<div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button className="btn small ghost" onClick={() => { if (window.confirm('Delete this real post?')) { setMyPosts(myPosts.filter(x => x.id !== p.id)); setTodayItems(todayItems.filter(x => x.id !== p.id)); showToast('Deleted - Real'); } }}>Delete</button><button className="btn small ghost" onClick={() => { setCreateText(p.text); setShowCreate(true); showToast('Edit - copy to create'); }}>Edit Copy</button></div></div>))}</div>

            <div className="section"><div className="section-title">Appearance - Real</div><div className="segmented">{['Auto', 'Light', 'Dark'].map(opt => (<button key={opt} className={theme.toLowerCase() === opt.toLowerCase() ? 'seg active' : 'seg'} onClick={() => setTheme(opt.toLowerCase())}>{opt}</button>))}</div></div>

            <div className="card" style={{ background: 'var(--text)', color: 'var(--bg)', marginTop: 20 }}>
              <div style={{ fontWeight: 800 }}>⚠️ Clear All Real Data</div>
              <div style={{ fontSize: 12, marginTop: 6, opacity: .8 }}>Deletes all real posts, communities, DMs from this browser - Real delete.</div>
              <button className="btn" style={{ background: 'var(--bg)', color: 'var(--text)', marginTop: 10 }} onClick={() => { if (window.confirm('Delete ALL real data? Cannot undo - Real delete.')) { localStorage.clear(); window.location.reload(); } }}>Clear All - Real</button>
            </div>

            <div className="footer">©️2026 Production By ANESH • Real Only • Kurnool</div>
          </div>
        )}

        <nav className="bottom-nav">
          <button className={tab === 'today' ? 'nav active' : 'nav'} onClick={() => setTab('today')}><span>☀️</span><span>Today</span></button>
          <button className={tab === 'discover' ? 'nav active' : 'nav'} onClick={() => setTab('discover')}><span>🔍</span><span>Discover</span></button>
          <button className="nav create" onClick={() => setShowCreate(true)}><span className="create-plus">+</span></button>
          <button className={tab === 'communities' ? 'nav active' : 'nav'} onClick={() => setTab('communities')}><span>👥</span><span>Communities</span></button>
          <button className={tab === 'profile' ? 'nav active' : 'nav'} onClick={() => setTab('profile')}><span>👤</span><span>Profile</span></button>
        </nav>

        {/* CREATE SHEET - REAL */}
        {showCreate && (
          <div className="sheet-bg" onClick={() => setShowCreate(false)}>
            <div className="sheet" onClick={e => e.stopPropagation()}>
              <div className="sheet-handle" /><div className="sheet-head"><b>Create Real</b><button className="ghost" onClick={() => setShowCreate(false)}>✕</button></div>
              <div className="chips" style={{ marginBottom: 12 }}>{[{ id: 'post', label: 'Post Real' }, { id: 'photo', label: 'Photo Real' }, { id: 'poll', label: 'Poll Real' }, { id: 'question', label: 'Question Real' }, { id: 'event', label: 'Event Real' }, { id: 'help', label: 'Help Real' }].map(t => (<button key={t.id} className={createType === t.id ? 'chip active' : 'chip'} onClick={() => setCreateType(t.id)}>{t.label}</button>))}</div>
              {(createType === 'photo' || createType === 'event') && (<div><button className="btn ghost" onClick={() => fileRef.current?.click()}>📸 Upload Real Photo - Max 2MB</button><input ref={fileRef} type="file" accept="image/*" hidden onChange={handlePhotoUpload} />{photoPreview && <img src={photoPreview} alt="real preview" className="photo-preview" />}</div>)}
              {createType === 'poll' ? (<div><textarea className="input area" placeholder="Ask real question..." value={createText} onChange={e => setCreateText(e.target.value)} /><input className="input" placeholder="Option 1 Real" value={createPoll1} onChange={e => setCreatePoll1(e.target.value)} style={{ marginTop: 8 }} /><input className="input" placeholder="Option 2 Real" value={createPoll2} onChange={e => setCreatePoll2(e.target.value)} style={{ marginTop: 8 }} /></div>) : (<textarea className="input area" placeholder={createType === 'event' ? 'Real event - e.g. Cricket at 5pm Raj Vihar Ground - Real' : 'Write something real... Kurnool lo em jaruguthundi?'} value={createText} onChange={e => setCreateText(e.target.value)} />)}
              <div className="share-to"><div className="share-label">Share to Real</div><div className="chips"><button className={shareTo === 'myspace' ? 'chip active' : 'chip'} onClick={() => setShareTo('myspace')}>My Space Real</button>{myCommunitiesList.map(c => (<button key={c.id} className={String(shareTo) === String(c.id) ? 'chip active' : 'chip'} onClick={() => setShareTo(String(c.id))}>{c.name} Real</button>))}</div></div>
              <button className="btn primary full" onClick={handlePublish}>Publish Real → Saved Locally</button>
              <div className="sheet-foot">Real only • Saved locally • No fake • Kurnool city-level • No exact location</div>
            </div>
          </div>
        )}

        {/* EDIT PROFILE SHEET - REAL - NEW */}
        {showEditProfile && (
          <div className="sheet-bg" onClick={() => setShowEditProfile(false)}>
            <div className="sheet" onClick={e => e.stopPropagation()}>
              <div className="sheet-handle" /><div className="sheet-head"><b>Edit Profile - Real</b><button className="ghost" onClick={() => setShowEditProfile(false)}>✕</button></div>
              
              <div style={{ textAlign: 'center', marginBottom: 16 }}>
                <button className="avatar large" onClick={() => editAvatarRef.current?.click()} style={{ background: editForm.photo ? `url(${editForm.photo}) center/cover` : profile.photo ? `url(${profile.photo}) center/cover` : 'linear-gradient(135deg,#3d3dff,#ff6a4d)', color: '#fff', border: 'none' }}>{!editForm.photo && !profile.photo && (editForm.name[0] || 'R')}</button>
                <div style={{ marginTop: 8 }}><button className="btn small" onClick={() => editAvatarRef.current?.click()}>📸 Change Photo - Real</button></div>
                <input ref={editAvatarRef} type="file" accept="image/*" hidden onChange={e => handleAvatarUpload(e, true)} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div><div className="share-label">Name - Real</div><input className="input" value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} placeholder="Your real name" /></div>
                <div><div className="share-label">Username - Real</div><input className="input" value={editForm.username} onChange={e => setEditForm({ ...editForm, username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })} placeholder="username real - lowercase only" /></div>
                <div><div className="share-label">Location - Real - City only</div><input className="input" value={editForm.location} onChange={e => setEditForm({ ...editForm, location: e.target.value })} placeholder="Kurnool, Andhra Pradesh - Real city only" /></div>
                <div><div className="share-label">Bio - Real</div><textarea className="input area" value={editForm.bio} onChange={e => setEditForm({ ...editForm, bio: e.target.value })} placeholder="Real bio - Who are you really?" /></div>
                <div><div className="share-label">Interests - Real - Comma separated</div><input className="input" value={editForm.interests} onChange={e => setEditForm({ ...editForm, interests: e.target.value })} placeholder="Cricket, Coding, Music - Real" /></div>
              </div>

              <button className="btn primary full" onClick={saveEditProfile}>Save Real Profile ✓</button>
              <div className="sheet-foot">Real profile only • Saved locally • No fake • City-level location only</div>
            </div>
          </div>
        )}

        {/* DMs - REAL - NEW */}
        {showMessages && (
          <div className="sheet-bg" onClick={() => { setShowMessages(false); setActiveChat(null); }}>
            <div className="sheet large" onClick={e => e.stopPropagation()}>
              <div className="sheet-handle" /><div className="sheet-head"><b>{activeChat ? `${activeChat.name} - Real DM` : 'Messages - Real DMs'}</b><button className="ghost" onClick={() => activeChat ? setActiveChat(null) : setShowMessages(false)}>✕</button></div>
              {!activeChat ? (
                <>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}><input className="search" style={{ marginBottom: 0 }} placeholder="Search real chats or start new..." value={search} onChange={e => setSearch(e.target.value)} /><button className="btn small" onClick={() => { const name = window.prompt('Enter real person name for DM - Real'); if (name && name.trim()) { const newConv = { id: Date.now(), name: name.trim(), last: 'New real chat', time: 'now', unread: 0, isFollower: true, photo: null, real: true }; setConversations([newConv, ...conversations]); setActiveChat(newConv); showToast('New real chat started ✓'); } }}>+ New DM Real</button></div>
                  <div className="list">
                    {conversations.filter(c => !search || c.name.toLowerCase().includes(search.toLowerCase())).map(c => (
                      <div key={c.id} className="row" onClick={() => { setActiveChat(c); setConversations(prev => prev.map(x => x.id === c.id ? { ...x, unread: 0 } : x)); }} style={{ cursor: 'pointer' }}>
                        <div className="avatar" style={{ background: c.photo ? `url(${c.photo}) center/cover` : 'linear-gradient(135deg,#3d3dff,#ff6a4d)', color: '#fff' }}>{!c.photo && c.name[0]}</div>
                        <div className="row-main"><div className="row-name">{c.name} {c.real && <span style={{ fontSize: 10, background: 'var(--success)', color: '#fff', padding: '2px 6px', borderRadius: 10 }}>Real</span>}</div><div className="row-sub">{c.last} • {c.time}</div></div>
                        {c.unread > 0 && <span className="unread">{c.unread}</span>}
                      </div>
                    ))}
                  </div>
                  {conversations.length === 0 && <div className="note">No real DMs yet. Start a new real DM above.</div>}
                </>
              ) : (
                <div className="chat">
                  <div className="chat-bubbles">
                    <div className="bubble them">Welcome to real DM with {activeChat.name} - Real only • Kurnool</div>
                    {myDmsForChat.map(m => (<div key={m.id} className={`bubble ${m.me ? 'me' : 'them'}`}>{m.text} • {m.time}</div>))}
                  </div>
                  <div className="chat-input"><input className="input" placeholder={`Message ${activeChat.name} - Real...`} value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') sendMessage(); }} /><button className="btn primary" onClick={sendMessage}>Send Real →</button></div>
                  <div className="note" style={{ marginBottom: 0 }}>Real DMs - Saved locally - No fake - City-level only</div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeCommunity && (
          <div className="sheet-bg" onClick={() => setActiveCommunity(null)}>
            <div className="sheet large" onClick={e => e.stopPropagation()}><div className="sheet-handle" /><div className="comm-header" style={{ background: activeCommunity.gradient }}><div className="comm-header-name">{activeCommunity.name} - Real</div><div className="comm-header-meta">{activeCommunity.members} members • {activeCommunity.active} • Real</div></div>
              <div style={{ padding: 16 }}><div className="note">Moderated by you - Real community</div><div style={{ display: 'flex', gap: 8, marginTop: 12 }}><button className={joinedCommunities.has(activeCommunity.id) ? 'btn done' : 'btn primary'} onClick={() => toggleJoinCommunity(activeCommunity.id)}>{joinedCommunities.has(activeCommunity.id) ? 'Leave Real' : 'Join Real'}</button><button className="btn ghost" onClick={() => showToast('Real community rules: Be real, be kind, no spam, city only')}>Rules Real</button></div></div>
            </div>
          </div>
        )}

        {showActivity && (
          <div className="sheet-bg" onClick={() => setShowActivity(false)}>
            <div className="sheet" onClick={e => e.stopPropagation()}><div className="sheet-handle" /><div className="sheet-head"><b>Activity - Real</b><button className="ghost" onClick={() => setShowActivity(false)}>✕</button></div>
              {myPosts.length === 0 ? <div className="note">No real activity yet. Create real post first.</div> : <div className="list">{myPosts.slice(0, 8).map(p => (<div key={p.id} className="row"><div className="avatar small" style={{ background: '#e0defe' }}>📝</div><div className="row-main"><div className="row-name">You posted in {p.community} - Real</div><div className="row-sub">{p.title} • {p.time}</div></div></div>))}</div>}
            </div>
          </div>
        )}

        {showSafety !== null && (
          <div className="sheet-bg" onClick={() => setShowSafety(null)}>
            <div className="sheet small" onClick={e => e.stopPropagation()}><div className="sheet-handle" /><div className="sheet-head"><b>Safety - Real</b><button className="ghost" onClick={() => setShowSafety(null)}>✕</button></div>
              <div className="list"><button className="row" onClick={() => { showToast('Reported - Real - We will review'); setShowSafety(null); }}>🚩 Report Real</button><button className="row" onClick={() => { showToast('Muted - Real'); setShowSafety(null); }}>🔇 Mute Real</button><button className="row" onClick={() => { if (window.confirm('Block this real content?')) { setTodayItems(todayItems.filter(t => t.id !== showSafety)); setMyPosts(myPosts.filter(t => t.id !== showSafety)); showToast('Blocked & Deleted - Real'); setShowSafety(null); } }}>⛔ Block & Delete Real</button></div>
            </div>
          </div>
        )}

        {toast && <div className="toast">{toast} • Real</div>}
      </div>
    </div>
  );
          }
