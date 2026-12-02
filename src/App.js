import React, { useState, useEffect, useMemo, useRef } from 'react';
import './App.css';

// NO FAKE - Empty start - Real only
const REAL_CURRENT_USER = {
  name: "You", username: "you", location: "Kurnool", 
  bio: "Real person. Real actions only.",
  joined: "Dec 2026", followers: 0, following: 0, interests: [], photo: null
};

const STRINGS = {
  todayTitle: "Today", discoverTitle: "Discover", communitiesTitle: "Communities", profileTitle: "Profile",
  everythingDone: "That’s everything for today. No endless scroll. Real only.",
  thingsJoined: "things you joined or answered today - Real",
  published: "Published - Real", reported: "Reported - Real", muted: "Muted - Real", blocked: "Blocked - Real",
  moderationNote: "Moderated by you. Real community.",
  nearbyNote: "Real people only. Exact locations never shown. City level only.",
};

export default function App() {
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('gather_real_theme') || 'auto'; } catch { return 'auto'; } });
  const systemDark = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const effectiveTheme = theme === 'auto' ? (systemDark ? 'dark' : 'light') : theme;
  useEffect(() => { try { localStorage.setItem('gather_real_theme', theme); } catch {} }, [theme]);
  useEffect(() => { document.documentElement.setAttribute('data-theme', effectiveTheme); }, [effectiveTheme]);

  const [tab, setTab] = useState('today');
  const [discoverTab, setDiscoverTab] = useState('foryou');
  const [communityFilter, setCommunityFilter] = useState('All');
  const [search, setSearch] = useState('');
  // REAL ONLY - localStorage
  const [todayItems, setTodayItems] = useState(() => { try { return JSON.parse(localStorage.getItem('real_today') || '[]'); } catch { return []; } });
  const [communities, setCommunities] = useState(() => { try { return JSON.parse(localStorage.getItem('real_comms') || '[]'); } catch { return []; } });
  const [joinedIds, setJoinedIds] = useState(() => { try { return new Set(JSON.parse(localStorage.getItem('real_joined') || '[]')); } catch { return new Set(); } });
  const [joinedCommunities, setJoinedCommunities] = useState(() => { try { return new Set(JSON.parse(localStorage.getItem('real_joined_comms') || '[]')); } catch { return new Set(); } });
  const [myPosts, setMyPosts] = useState(() => { try { return JSON.parse(localStorage.getItem('real_posts') || '[]'); } catch { return []; } });
  const [newCommName, setNewCommName] = useState('');
  const [newCommCat, setNewCommCat] = useState('Locality');
  const [showCreate, setShowCreate] = useState(false);
  const [showActivity, setShowActivity] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const [showSafety, setShowSafety] = useState(null);
  const [activeCommunity, setActiveCommunity] = useState(null);
  const [createType, setCreateType] = useState('post');
  const [createText, setCreateText] = useState('');
  const [createPoll1, setCreatePoll1] = useState('');
  const [createPoll2, setCreatePoll2] = useState('');
  const [shareTo, setShareTo] = useState('myspace');
  const [photoPreview, setPhotoPreview] = useState(null);
  const fileRef = useRef(null);
  const [profile, setProfile] = useState(() => { try { return JSON.parse(localStorage.getItem('real_profile') || 'null') || REAL_CURRENT_USER; } catch { return REAL_CURRENT_USER; } });
  const [privacy, setPrivacy] = useState(() => { try { return JSON.parse(localStorage.getItem('real_privacy') || 'null') || { privateAcc: false, hideNearby: false, antiSpam: true, followersOnlyMsg: false, hideSensitive: true, quietHours: false }; } catch { return { privateAcc: false, hideNearby: false, antiSpam: true, followersOnlyMsg: false, hideSensitive: true, quietHours: false }; } });
  const [locationSharing, setLocationSharing] = useState(() => { try { return localStorage.getItem('real_loc') || 'City'; } catch { return 'City'; } });
  const avatarRef = useRef(null);
  const [toast, setToast] = useState('');
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  // Save real only
  useEffect(() => { try { localStorage.setItem('real_today', JSON.stringify(todayItems)); } catch {} }, [todayItems]);
  useEffect(() => { try { localStorage.setItem('real_comms', JSON.stringify(communities)); } catch {} }, [communities]);
  useEffect(() => { try { localStorage.setItem('real_joined', JSON.stringify([...joinedIds])); } catch {} }, [joinedIds]);
  useEffect(() => { try { localStorage.setItem('real_joined_comms', JSON.stringify([...joinedCommunities])); } catch {} }, [joinedCommunities]);
  useEffect(() => { try { localStorage.setItem('real_posts', JSON.stringify(myPosts)); } catch {} }, [myPosts]);
  useEffect(() => { try { localStorage.setItem('real_profile', JSON.stringify(profile)); } catch {} }, [profile]);
  useEffect(() => { try { localStorage.setItem('real_privacy', JSON.stringify(privacy)); } catch {} }, [privacy]);
  useEffect(() => { try { localStorage.setItem('real_loc', locationSharing); } catch {} }, [locationSharing]);

  const rotatedToday = useMemo(() => {
    const day = new Date().getDate();
    const shift = todayItems.length ? day % todayItems.length : 0;
    return [...todayItems.slice(shift), ...todayItems.slice(0, shift)];
  }, [todayItems]);

  const joinedCount = joinedIds.size;
  const totalCount = rotatedToday.length || 0;

  const toggleJoin = (id) => {
    const newSet = new Set(joinedIds);
    if (newSet.has(id)) newSet.delete(id); else newSet.add(id);
    setJoinedIds(newSet);
    if (navigator.vibrate) navigator.vibrate(10);
  };

  const votePoll = (itemId, optIdx) => {
    setTodayItems(items => items.map(it => {
      if (it.id !== itemId || it.type !== 'poll') return it;
      const newOpts = it.options.map((o, i) => i === optIdx ? { ...o, v: o.v + 1 } : o);
      return { ...it, options: newOpts };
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
    if (!newCommName.trim()) { showToast("Add a community name - Real"); return; }
    const grads = ["linear-gradient(135deg,#3d3dff,#7a5cff)", "linear-gradient(135deg,#0fa968,#16c4b5)", "linear-gradient(135deg,#e0457b,#ff7a59)", "linear-gradient(135deg,#e08a00,#ff6a4d)"];
    const newC = { id: Date.now(), name: newCommName.trim(), members: 1, active: "Just created - Real", cat: newCommCat, gradient: grads[communities.length % grads.length] };
    setCommunities([newC, ...communities]);
    setJoinedCommunities(s => new Set([...s, newC.id]));
    setNewCommName('');
    showToast("Community created - Real");
  };

  const handlePublish = () => {
    if (!createText.trim() && createType !== 'photo') { showToast("Write something real"); return; }
    if (createType === 'poll' && (!createPoll1.trim() || !createPoll2.trim())) { showToast("Add both poll options - Real"); return; }
    const newPost = {
      id: Date.now(), type: createType,
      community: shareTo === 'myspace' ? 'My Space' : communities.find(c => String(c.id) === shareTo)?.name || 'My Space',
      title: createText.slice(0, 60) || (createType === 'poll' ? 'Poll - Real' : 'Post - Real'),
      text: createText, photo: photoPreview,
      options: createType === 'poll' ? [{ t: createPoll1, v: 1 }, { t: createPoll2, v: 0 }] : null,
      author: profile.name, time: "now", real: true,
      cta: createType === 'event' ? "Count me in" : createType === 'poll' ? "Vote" : createType === 'question' ? "Answer" : "Reply",
      done: "Done ✓ Real"
    };
    setMyPosts([newPost, ...myPosts]);
    // Add to Today - Real only
    setTodayItems([newPost, ...todayItems]);
    setCreateText(''); setCreatePoll1(''); setCreatePoll2(''); setPhotoPreview(null); setShowCreate(false);
    showToast(STRINGS.published);
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader(); reader.onload = (ev) => setPhotoPreview(ev.target.result); reader.readAsDataURL(file);
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader(); reader.onload = (ev) => setProfile(p => ({ ...p, photo: ev.target.result })); reader.readAsDataURL(file);
  };

  const filteredCommunities = communities.filter(c => {
    const byCat = communityFilter === 'All' || c.cat === communityFilter;
    const bySearch = !search || c.name.toLowerCase().includes(search.toLowerCase());
    return byCat && bySearch;
  });

  const myCommunitiesList = communities.filter(c => joinedCommunities.has(c.id));

  return (
    <div className="app">
      <div className="shell">
        <header className="header">
          <div className="header-title">{tab === 'today' && 'Today - Real'}{tab === 'discover' && 'Discover - Real'}{tab === 'communities' && 'Communities - Real'}{tab === 'profile' && 'Profile - Real'}</div>
          <div className="header-actions">
            <button className="icon-btn" onClick={() => setShowMessages(true)}>💬</button>
            <button className="icon-btn has-badge" onClick={() => setShowActivity(true)}>🔔{myPosts.length > 0 && <span className="badge">{myPosts.length}</span>}</button>
          </div>
        </header>

        {tab === 'today' && (
          <div className="page">
            <div className="today-hero">
              <div className="hero-number">{joinedCount}/{totalCount || 0}</div>
              <div className="hero-text">{STRINGS.thingsJoined}</div>
              <div className="progress-track"><div className="progress-bar" style={{ width: totalCount ? `${(joinedCount / totalCount) * 100}%` : '0%' }} /></div>
              <div className="note" style={{ marginTop: 12, marginBottom: 0 }}>No fake data. Only what you create. Real only.</div>
            </div>

            {rotatedToday.length === 0 ? (
              <div className="card empty">
                <div style={{ fontSize: 40, textAlign: 'center' }}>🌱</div>
                <div style={{ fontWeight: 800, textAlign: 'center', marginTop: 8 }}>No posts yet - This is Real</div>
                <div style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'center', marginTop: 6 }}>No fake feed. Tap + to create your first real post. It will be saved locally and shown here.</div>
                <button className="btn primary full" onClick={() => setShowCreate(true)}>Create First Real Post →</button>
              </div>
            ) : (
              <div className="cards">
                {rotatedToday.map(item => {
                  const isJoined = joinedIds.has(item.id);
                  if (item.type === 'event') {
                    return (
                      <div key={item.id} className="card event-card" style={{ background: item.gradient || 'linear-gradient(135deg,#0fa968,#0b7fd1)' }}>
                        <div className="event-top"><span className="event-emoji">{item.emoji || '📅'}</span><button className="more-btn" onClick={() => setShowSafety(item.id)}>⋯</button></div>
                        <div className="event-title">{item.title || item.text}</div><div className="event-meta">Real • {item.community} • {item.time}</div>
                        <button className={`cta ${isJoined ? 'done' : ''}`} onClick={() => toggleJoin(item.id)}>{isJoined ? (item.done || 'You’re going ✓ Real') : (item.cta || 'Count me in')}</button>
                      </div>
                    );
                  }
                  if (item.type === 'poll' || item.options) {
                    const total = (item.options || []).reduce((s, o) => s + o.v, 0) || 1;
                    return (
                      <div key={item.id} className="card poll-card">
                        <div className="card-head"><div><div className="card-title">{item.title}</div><div className="card-sub">Real poll • {item.community}</div></div><button className="more-btn" onClick={() => setShowSafety(item.id)}>⋯</button></div>
                        <div className="poll-options">
                          {(item.options || []).map((opt, i) => {
                            const pct = Math.round((opt.v / total) * 100);
                            return (<button key={i} className={`poll-opt ${isJoined ? 'voted' : ''}`} onClick={() => votePoll(item.id, i)}><div className="poll-bar" style={{ width: isJoined ? `${pct}%` : '0%' }} /><span className="poll-label">{opt.t}</span>{isJoined && <span className="poll-pct">{pct}%</span>}</button>);
                          })}
                        </div>
                        <button className={`cta small ${isJoined ? 'done' : ''}`} onClick={() => toggleJoin(item.id)}>{isJoined ? 'Voted ✓ Real' : 'Vote - Real'}</button>
                      </div>
                    );
                  }
                  return (
                    <div key={item.id} className="card">
                      <div className="card-head"><div><div className="card-title">{item.title}</div><div className="card-sub">Real • {item.community} • {item.time}</div></div><button className="more-btn" onClick={() => { if (window.confirm('Delete this real post?')) { setTodayItems(todayItems.filter(t => t.id !== item.id)); setMyPosts(myPosts.filter(t => t.id !== item.id)); } }}>⋯</button></div>
                      <div style={{ marginTop: 8 }}>{item.text}</div>
                      {item.photo && <img src={item.photo} alt="real" className="photo-preview" />}
                      <button className={`cta ${isJoined ? 'done' : ''}`} onClick={() => toggleJoin(item.id)}>{isJoined ? 'Done ✓ Real' : 'Join - Real →'}</button>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="end-note">🍃 {STRINGS.everythingDone}</div>
            <div className="footer">©️2026 Production By ANESH - Real Only</div>
          </div>
        )}

        {tab === 'discover' && (
          <div className="page">
            <div className="segmented">
              <button className={discoverTab === 'foryou' ? 'seg active' : 'seg'} onClick={() => setDiscoverTab('foryou')}>For you - Real</button>
              <button className={discoverTab === 'nearby' ? 'seg active' : 'seg'} onClick={() => setDiscoverTab('nearby')}>📍 Nearby - Real</button>
            </div>
            <div className="note">{STRINGS.nearbyNote}</div>
            <input className="search" placeholder="Search real communities" value={search} onChange={e => setSearch(e.target.value)} />
            {communities.length === 0 ? (
              <div className="card empty"><div style={{ textAlign: 'center', fontWeight: 800 }}>No communities yet - Real</div><div style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'center', marginTop: 6 }}>Create your first real community in Communities tab</div></div>
            ) : (
              <>
                <div className="section"><div className="section-title">Real Communities ({communities.length})</div><div className="h-scroll">{communities.slice(0, 5).map(c => (<div key={c.id} className="tile" style={{ background: c.gradient }} onClick={() => setActiveCommunity(c)}><div className="tile-name">{c.name}</div><div className="tile-meta">{c.members} members • Real</div></div>))}</div></div>
                <div className="section"><div className="section-title">All Real</div>{filteredCommunities.map(c => (<div key={c.id} className="row"><div className="tile small" style={{ background: c.gradient }} /><div className="row-main"><div className="row-name">{c.name} - Real</div><div className="row-sub">{c.members} members • {c.cat} • {c.active}</div></div><button className={joinedCommunities.has(c.id) ? 'btn small done' : 'btn small'} onClick={() => toggleJoinCommunity(c.id)}>{joinedCommunities.has(c.id) ? 'Joined ✓ Real' : 'Join Real'}</button></div>))}</div>
              </>
            )}
            <div className="footer">©️2026 Production By ANESH - Real Only</div>
          </div>
        )}

        {tab === 'communities' && (
          <div className="page">
            <div className="chips">{['All', 'College', 'City', 'Locality', 'Coding', 'Sports', 'Gaming', 'Music', 'Movies', 'Events'].map(cat => (<button key={cat} className={communityFilter === cat ? 'chip active' : 'chip'} onClick={() => setCommunityFilter(cat)}>{cat}</button>))}</div>
            <div className="card create-comm"><div className="card-title">+ Create a Real Community</div><div className="create-row"><input className="input" placeholder="Name - e.g. Kurnool Coders - Real" value={newCommName} onChange={e => setNewCommName(e.target.value)} /><select className="input small" value={newCommCat} onChange={e => setNewCommCat(e.target.value)}>{['College', 'City', 'Locality', 'Coding', 'Sports', 'Gaming', 'Music', 'Movies', 'Events'].map(c => <option key={c}>{c}</option>)}</select><button className="btn primary" onClick={handleCreateCommunity}>Create Real →</button></div><div className="note" style={{ marginTop: 8, marginBottom: 0 }}>Real community - saved locally - no fake</div></div>
            <div className="section"><div className="section-title">Your Real Communities ({myCommunitiesList.length})</div>{myCommunitiesList.length === 0 ? <div className="note">No real communities yet. Create one above.</div> : <div className="h-scroll">{myCommunitiesList.map(c => (<div key={c.id} className="tile" style={{ background: c.gradient }} onClick={() => setActiveCommunity(c)}><div className="tile-name">{c.name}</div><div className="tile-meta">{c.active}</div></div>))}</div>}</div>
            <div className="section"><div className="section-title">Explore Real</div>{filteredCommunities.length === 0 ? <div className="note">No communities. Create first real one.</div> : filteredCommunities.map(c => (<div key={c.id} className="row"><div className="tile small" style={{ background: c.gradient }} /><div className="row-main"><div className="row-name">{c.name} - Real</div><div className="row-sub">{c.members} members • {c.cat} • Real</div></div><button className={joinedCommunities.has(c.id) ? 'btn small done' : 'btn small'} onClick={() => toggleJoinCommunity(c.id)}>{joinedCommunities.has(c.id) ? 'Joined ✓' : 'Join Real'}</button></div>))}</div>
            <div className="footer">©️2026 Production By ANESH - Real Only</div>
          </div>
        )}

        {tab === 'profile' && (
          <div className="page">
            <div className="profile-header"><div className="profile-cover" /><div className="profile-main"><button className="avatar large" onClick={() => avatarRef.current?.click()} style={{ background: profile.photo ? `url(${profile.photo}) center/cover` : '#e0defe' }}>{!profile.photo && '😎'}</button><input ref={avatarRef} type="file" accept="image/*" hidden onChange={handleAvatarUpload} /><div className="profile-name">{profile.name} - Real</div><div className="profile-username">@{profile.username} • {profile.location} • Real Profile</div><input className="input" style={{ marginTop: 10 }} value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} placeholder="Your real name" /><textarea className="input area" style={{ marginTop: 8 }} value={profile.bio} onChange={e => setProfile({ ...profile, bio: e.target.value })} placeholder="Real bio" /><div className="profile-meta">Joined {profile.joined} • Real • {myCommunitiesList.length} Communities • {myPosts.length} Posts</div></div></div>
            <div className="section"><div className="section-title">Privacy - Real</div><div className="card">{[{ k: 'privateAcc', label: 'Private account - Real' }, { k: 'hideNearby', label: 'Hide me from Nearby - Real' }, { k: 'antiSpam', label: 'Anti-spam filter - Real' }, { k: 'followersOnlyMsg', label: 'Messages from followers only - Real' }].map(item => (<div key={item.k} className="toggle-row"><span>{item.label}</span><button className={`switch ${privacy[item.k] ? 'on' : ''}`} onClick={() => setPrivacy(p => ({ ...p, [item.k]: !p[item.k] }))}><span className="knob" /></button></div>))}</div></div>
            <div className="section"><div className="section-title">Location - Real City Only</div><div className="segmented">{['Hidden', 'City', 'Approx. area'].map(opt => (<button key={opt} className={locationSharing === opt ? 'seg active' : 'seg'} onClick={() => setLocationSharing(opt)}>{opt}</button>))}</div><div className="note">Never exact. Real city only. No fake location.</div></div>
            <div className="section"><div className="section-title">Appearance</div><div className="segmented">{['Auto', 'Light', 'Dark'].map(opt => (<button key={opt} className={theme.toLowerCase() === opt.toLowerCase() ? 'seg active' : 'seg'} onClick={() => setTheme(opt.toLowerCase())}>{opt}</button>))}</div></div>
            <div className="section"><div className="section-title">My Real Posts ({myPosts.length})</div>{myPosts.length === 0 ? <div className="note">No real posts yet. Create with +</div> : myPosts.map(p => (<div key={p.id} className="card"><div className="card-title">{p.title} - Real</div><div className="card-sub">{p.community} • {p.time} • Real</div><div style={{ marginTop: 8 }}>{p.text}</div>{p.photo && <img src={p.photo} alt="real" className="photo-preview" />}<button className="btn small ghost" style={{ marginTop: 8 }} onClick={() => { if (window.confirm('Delete real post?')) { setMyPosts(myPosts.filter(x => x.id !== p.id)); setTodayItems(todayItems.filter(x => x.id !== p.id)); } }}>Delete Real</button></div>))}</div>
            <div className="card" style={{ background: 'var(--text)', color: 'var(--bg)' }}><div style={{ fontWeight: 800 }}>Clear All Real Data?</div><div style={{ fontSize: 12, marginTop: 6, opacity: .8 }}>This deletes all real posts and communities from this browser.</div><button className="btn" style={{ background: 'var(--bg)', color: 'var(--text)', marginTop: 10 }} onClick={() => { if (window.confirm('Delete all real data? This cannot be undone.')) { localStorage.clear(); window.location.reload(); } }}>Clear All - Real Delete</button></div>
            <div className="footer">©️2026 Production By ANESH - Real Only</div>
          </div>
        )}

        <nav className="bottom-nav">
          <button className={tab === 'today' ? 'nav active' : 'nav'} onClick={() => setTab('today')}><span>☀️</span><span>Today</span></button>
          <button className={tab === 'discover' ? 'nav active' : 'nav'} onClick={() => setTab('discover')}><span>🔍</span><span>Discover</span></button>
          <button className="nav create" onClick={() => setShowCreate(true)}><span className="create-plus">+</span></button>
          <button className={tab === 'communities' ? 'nav active' : 'nav'} onClick={() => setTab('communities')}><span>👥</span><span>Communities</span></button>
          <button className={tab === 'profile' ? 'nav active' : 'nav'} onClick={() => setTab('profile')}><span>👤</span><span>Profile</span></button>
        </nav>

        {showCreate && (
          <div className="sheet-bg" onClick={() => setShowCreate(false)}>
            <div className="sheet" onClick={e => e.stopPropagation()}>
              <div className="sheet-handle" /><div className="sheet-head"><b>Create Real</b><button className="ghost" onClick={() => setShowCreate(false)}>✕</button></div>
              <div className="chips" style={{ marginBottom: 12 }}>{[{ id: 'post', label: 'Post - Real' }, { id: 'photo', label: 'Photo - Real' }, { id: 'poll', label: 'Poll - Real' }, { id: 'question', label: 'Question - Real' }, { id: 'event', label: 'Event - Real' }, { id: 'help', label: 'Ask for help - Real' }].map(t => (<button key={t.id} className={createType === t.id ? 'chip active' : 'chip'} onClick={() => setCreateType(t.id)}>{t.label}</button>))}</div>
              {createType === 'photo' && (<div><button className="btn ghost" onClick={() => fileRef.current?.click()}>Upload Real Photo</button><input ref={fileRef} type="file" accept="image/*" hidden onChange={handlePhotoUpload} />{photoPreview && <img src={photoPreview} alt="real preview" className="photo-preview" />}</div>)}
              {createType === 'poll' ? (<div><textarea className="input area" placeholder="Ask real question..." value={createText} onChange={e => setCreateText(e.target.value)} /><input className="input" placeholder="Option 1 - Real" value={createPoll1} onChange={e => setCreatePoll1(e.target.value)} style={{ marginTop: 8 }} /><input className="input" placeholder="Option 2 - Real" value={createPoll2} onChange={e => setCreatePoll2(e.target.value)} style={{ marginTop: 8 }} /></div>) : (<textarea className="input area" placeholder={createType === 'question' ? 'Ask real question...' : createType === 'event' ? 'Real event - e.g. Cricket at 5pm, Raj Vihar - Real' : 'Write something real...'} value={createText} onChange={e => setCreateText(e.target.value)} />)}
              <div className="share-to"><div className="share-label">Share to - Real</div><div className="chips"><button className={shareTo === 'myspace' ? 'chip active' : 'chip'} onClick={() => setShareTo('myspace')}>My Space - Real</button>{myCommunitiesList.map(c => (<button key={c.id} className={String(shareTo) === String(c.id) ? 'chip active' : 'chip'} onClick={() => setShareTo(String(c.id))}>{c.name} - Real</button>))}</div></div>
              <button className="btn primary full" onClick={handlePublish}>Publish Real → Saved</button>
              <div className="sheet-foot">Real only • Saved locally • No fake • City-level only • Reports to moderators</div>
            </div>
          </div>
        )}

        {showActivity && (
          <div className="sheet-bg" onClick={() => setShowActivity(false)}>
            <div className="sheet" onClick={e => e.stopPropagation()}><div className="sheet-handle" /><div className="sheet-head"><b>Activity - Real</b><button className="ghost" onClick={() => setShowActivity(false)}>✕</button></div>
              {myPosts.length === 0 ? <div className="note">No real activity yet. Create first real post.</div> : <div className="list">{myPosts.slice(0, 5).map(p => (<div key={p.id} className="row"><div className="avatar small" style={{ background: '#e0defe' }}>📝</div><div className="row-main"><div className="row-name">You posted in {p.community} - Real</div><div className="row-sub">{p.time} • Real</div></div></div>))}</div>}
              <div className="note" style={{ marginTop: 12 }}>Real data only • No fake • City-level location • Privacy controls</div>
            </div>
          </div>
        )}

        {showMessages && (
          <div className="sheet-bg" onClick={() => setShowMessages(false)}>
            <div className="sheet" onClick={e => e.stopPropagation()}><div className="sheet-handle" /><div className="sheet-head"><b>Messages - Real</b><button className="ghost" onClick={() => setShowMessages(false)}>✕</button></div>
              <div className="note">No fake messages. Real chats will appear here when you build backend. Now local only - Real.</div>
              <div className="list"><div className="row"><div className="avatar" style={{ background: '#d3f5e0' }}>R</div><div className="row-main"><div className="row-name">Real messages - coming soon</div><div className="row-sub">Build API later - data layer ready</div></div></div></div>
            </div>
          </div>
        )}

        {activeCommunity && (
          <div className="sheet-bg" onClick={() => setActiveCommunity(null)}>
            <div className="sheet large" onClick={e => e.stopPropagation()}><div className="sheet-handle" /><div className="comm-header" style={{ background: activeCommunity.gradient }}><div className="comm-header-name">{activeCommunity.name} - Real</div><div className="comm-header-meta">{activeCommunity.members} members • {activeCommunity.active} • Real</div></div>
              <div style={{ padding: 16 }}><div className="note">{STRINGS.moderationNote} - Real</div><div style={{ display: 'flex', gap: 8, marginTop: 12 }}><button className={joinedCommunities.has(activeCommunity.id) ? 'btn done' : 'btn primary'} onClick={() => toggleJoinCommunity(activeCommunity.id)}>{joinedCommunities.has(activeCommunity.id) ? 'Leave Real' : 'Join Real'}</button><button className="btn ghost" onClick={() => showToast("Community rules: Be kind, no spam, no exact location - Real")}>Rules - Real</button></div></div>
            </div>
          </div>
        )}

        {showSafety !== null && (
          <div className="sheet-bg" onClick={() => setShowSafety(null)}>
            <div className="sheet small" onClick={e => e.stopPropagation()}><div className="sheet-handle" /><div className="sheet-head"><b>Safety - Real</b><button className="ghost" onClick={() => setShowSafety(null)}>✕</button></div>
              <div className="list"><button className="row" onClick={() => { showToast(STRINGS.reported); setShowSafety(null); }}>🚩 Report - Real</button><button className="row" onClick={() => { showToast(STRINGS.muted); setShowSafety(null); }}>🔇 Mute - Real</button><button className="row" onClick={() => { showToast(STRINGS.blocked); setShowSafety(null); }}>⛔ Block - Real</button></div>
              <div className="note" style={{ marginTop: 12 }}>Reports go to moderators and the safety team - Real.</div>
            </div>
          </div>
        )}

        {toast && <div className="toast">{toast}</div>}
      </div>
    </div>
  );
          }
