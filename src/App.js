import React, { useState, useEffect } from 'react';
import './App.css';

const DEFAULT_COMMUNITIES = [
  {id:1, name:"Kurnool Coders", cat:"Coding", members:1, posts:0, color:"#ff6b35", desc:"Build together - real community", createdBy:"You"},
  {id:2, name:"College Connect", cat:"College", members:1, posts:0, color:"#2979ff", desc:"Opportunities & internships"},
];

const DEFAULT_EVENTS = [
  {id:1, title:"Add your first event", where:"Your location", when:"Today", type:"General", going:0},
];

export default function App(){
  const [dark, setDark] = useState(()=>{ try{return localStorage.getItem('theme')==='dark'}catch{return false} });
  const [tab, setTab] = useState('today');
  const [showCreate, setShowCreate] = useState(false);
  const [showActivity, setShowActivity] = useState(false);
  const [posts, setPosts] = useState(()=>{ try{return JSON.parse(localStorage.getItem('real_posts')||'[]')}catch{return []} });
  const [communities, setCommunities] = useState(()=>{ try{return JSON.parse(localStorage.getItem('real_communities')||'null') || DEFAULT_COMMUNITIES}catch{return DEFAULT_COMMUNITIES} });
  const [events, setEvents] = useState(()=>{ try{return JSON.parse(localStorage.getItem('real_events')||'null') || DEFAULT_EVENTS}catch{return DEFAULT_EVENTS} });
  const [myCommunities, setMyCommunities] = useState(()=>{ try{return JSON.parse(localStorage.getItem('real_mycomm')||'[1]')}catch{return [1]} });
  const [joinedEvents, setJoinedEvents] = useState(()=>{ try{return JSON.parse(localStorage.getItem('real_joined')||'[]')}catch{return []} });
  const [filter, setFilter] = useState('All');
  const [discoverTab, setDiscoverTab] = useState('Communities');
  const [newPostText, setNewPostText] = useState('');
  const [newPostType, setNewPostType] = useState('post');
  const [newCommName, setNewCommName] = useState('');
  const [newCommCat, setNewCommCat] = useState('Coding');
  const [profile, setProfile] = useState(()=>{ try{return JSON.parse(localStorage.getItem('real_profile')||'null') || {name:"Anesh", username:"anesh.builds", bio:"Building meaningful social. Code + Cricket. Kurnool.", interests:["Coding","Cricket"], loc:"Kurnool", followers:0, following:0}}catch{return {name:"Anesh", username:"anesh.builds", bio:"Building meaningful social.", interests:["Coding"], loc:"Kurnool", followers:0, following:0}} });

  useEffect(()=>{ try{localStorage.setItem('theme', dark?'dark':'light')}catch{} },[dark]);
  useEffect(()=>{ try{localStorage.setItem('real_posts', JSON.stringify(posts))}catch{} },[posts]);
  useEffect(()=>{ try{localStorage.setItem('real_communities', JSON.stringify(communities))}catch{} },[communities]);
  useEffect(()=>{ try{localStorage.setItem('real_events', JSON.stringify(events))}catch{} },[events]);
  useEffect(()=>{ try{localStorage.setItem('real_mycomm', JSON.stringify(myCommunities))}catch{} },[myCommunities]);
  useEffect(()=>{ try{localStorage.setItem('real_joined', JSON.stringify(joinedEvents))}catch{} },[joinedEvents]);
  useEffect(()=>{ try{localStorage.setItem('real_profile', JSON.stringify(profile))}catch{} },[profile]);

  const toggleLike = (id)=>{
    setPosts(p=>p.map(x=> x.id===id ? {...x, liked:!x.liked, likes: x.liked? x.likes-1 : x.likes+1} : x));
    if(navigator.vibrate) navigator.vibrate(10);
  };

  const toggleJoinCommunity = (id)=>{
    const isJoined = myCommunities.includes(id);
    setMyCommunities(m=> isJoined ? m.filter(i=>i!==id) : [...m, id]);
    setCommunities(cs=> cs.map(c=> c.id===id ? {...c, members: isJoined ? Math.max(1,c.members-1) : c.members+1} : c));
    if(navigator.vibrate) navigator.vibrate(15);
  };

  const toggleJoinEvent = (id)=>{
    setJoinedEvents(j=> j.includes(id) ? j.filter(i=>i!==id) : [...j, id]);
    setEvents(es=> es.map(e=> e.id===id ? {...e, going: joinedEvents.includes(id) ? Math.max(0,e.going-1) : e.going+1} : e));
  };

  const handleCreate = ()=>{
    if(!newPostText.trim()) return;
    const commName = myCommunities.length ? communities.find(c=>c.id===myCommunities[0])?.name : communities[0].name;
    const newPost = {
      id:Date.now(), user:{name:profile.name, username:profile.username}, community: commName,
      text:newPostText.trim(), type:newPostType, likes:0, comments:0, time:"now", liked:false,
      poll: newPostType==='poll' ? {q:newPostText, opts:[{t:"Yes", v:1},{t:"No", v:0}]} : null
    };
    setPosts([newPost, ...posts]);
    setCommunities(cs=> cs.map(c=> c.name===commName ? {...c, posts:c.posts+1} : c));
    setNewPostText(''); setShowCreate(false); setTab('profile');
  };

  const handleCreateCommunity = ()=>{
    if(!newCommName.trim()) return;
    const colors = ["#ff6b35","#2979ff","#00c853","#7c4dff","#ff1744","#ffab00"];
    const newC = {id:Date.now(), name:newCommName.trim(), cat:newCommCat, members:1, posts:0, color:colors[communities.length%colors.length], desc:`Real community created by ${profile.name}`, createdBy:profile.name};
    setCommunities([newC, ...communities]);
    setMyCommunities(m=> [...m, newC.id]);
    setNewCommName('');
  };

  const filteredPosts = posts.filter(p=> filter==='All' || p.community===filter || p.type===filter);

  return (
    <div className={dark?'app dark':'app light'}>
      <div className="app-shell">
        <div className="topbar">
          <div>
            <div className="topbar-hi">Good evening, {profile.name} 👋</div>
            <div className="topbar-date">{new Date().toLocaleDateString('en-IN',{weekday:'long', day:'numeric', month:'short'})} • {profile.loc} • Real</div>
          </div>
          <div style={{display:'flex', gap:8}}>
            <button className="icon-btn" onClick={()=>setDark(!dark)}>{dark?'☀️':'🌙'}</button>
            <button className="icon-btn" onClick={()=>setShowActivity(!showActivity)}>🔔</button>
          </div>
        </div>

        {showActivity && (
          <div className="card activity-card">
            <div className="card-head"><b>Activity - Real</b><button onClick={()=>setShowActivity(false)} className="ghost">✕</button></div>
            {posts.length===0 ? <div className="empty">No activity yet. Create your first post.</div> : posts.slice(0,3).map(p=><div key={p.id} className="act"><span>📝</span> You posted in {p.community} • {p.time}</div>)}
            <div style={{marginTop:10, fontSize:10, opacity:.6}}>Real data only • Saved in your browser • No fake • Privacy: City-level only • Report/Block/Mute available</div>
          </div>
        )}

        {tab==='today' && (
          <div className="page">
            <div className="section-label">TODAY • REAL • NO FAKE DATA</div>
            <div className="nearby-map">
              <div className="nearby-dot d1"></div><div className="nearby-dot d2"></div>
              <div className="nearby-text">{myCommunities.length} communities • {posts.length} real posts • {events.length} events<br/><span>100% real - You create it • No exact location</span></div>
            </div>

            <div className="section-title">Real Events <span className="seeall">{events.length} events</span></div>
            <div className="h-scroll">
              {events.map(ev=>(
                <div key={ev.id} className="event-card">
                  <div className="event-type">{ev.type}</div>
                  <div className="event-title">{ev.title}</div>
                  <div className="event-meta">{ev.where} • {ev.when}</div>
                  <div className="event-going">{ev.going} going</div>
                  <button className={joinedEvents.includes(ev.id)?'btn-joined':'btn-join'} onClick={()=>toggleJoinEvent(ev.id)}>{joinedEvents.includes(ev.id)?'Joined ✓':'Join →'}</button>
                </div>
              ))}
            </div>

            <div className="section-title">Real Feed <span className="seeall">Only what you create</span></div>
            {posts.length===0 ? (
              <div className="card empty-card">
                <div style={{fontSize:40, textAlign:'center'}}>🌱</div>
                <div style={{textAlign:'center', fontWeight:800, marginTop:8}}>No posts yet - This is real</div>
                <div style={{textAlign:'center', fontSize:12, color:'var(--muted)', marginTop:4}}>No fake data. Tap + to create your first real post. It will be saved in your browser.</div>
                <button className="btn-main" style={{marginTop:12}} onClick={()=>setShowCreate(true)}>Create First Post →</button>
              </div>
            ) : filteredPosts.map(p=>(
              <div key={p.id} className="post-card">
                <div className="post-head">
                  <div className="avatar">{p.user.name[0]}</div>
                  <div><div className="post-name">{p.user.name} • <span className="post-comm">{p.community}</span></div><div className="post-time">{p.time} • {p.type} • REAL</div></div>
                  <button className="more" onClick={()=>{ if(confirm('Delete this real post?')) setPosts(posts.filter(x=>x.id!==p.id)) }}>⋯</button>
                </div>
                <div className="post-text">{p.text}</div>
                {p.poll && (
                  <div className="poll">
                    <div className="poll-q">{p.poll.q}</div>
                    {p.poll.opts.map((o,i)=>{
                      const total = p.poll.opts.reduce((s,x)=>s+x.v,0) || 1;
                      const pct = Math.round((o.v/total)*100);
                      return <div key={i} className="poll-opt" onClick={()=>{ const np=[...posts]; const idx=np.findIndex(x=>x.id===p.id); if(idx>=0){ np[idx].poll.opts[i].v+=1; setPosts([...np]); }}}><div className="poll-bar" style={{width:`${pct}%`}}></div><span>{o.t}</span><span>{pct}% • tap to vote</span></div>
                    })}
                  </div>
                )}
                <div className="post-actions">
                  <button onClick={()=>toggleLike(p.id)} className={p.liked?'liked':''}>{p.liked?'❤️':'🤍'} {p.likes}</button>
                  <button>💬 {p.comments}</button>
                  <button onClick={()=>{ navigator.clipboard.writeText(p.text); alert('Copied!') }}>↗️ Share</button>
                  <button className="act-btn">Real ✓</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab==='discover' && (
          <div className="page">
            <div className="section-label">DISCOVER • REAL COMMUNITIES ONLY</div>
            <div className="tabs">
              {['Communities','Events'].map(t=>(
                <button key={t} className={discoverTab===t?'tab active':'tab'} onClick={()=>setDiscoverTab(t)}>{t}</button>
              ))}
            </div>
            {discoverTab==='Communities' && (
              <div className="grid">
                {communities.map(c=>(
                  <div key={c.id} className="comm-card" style={{borderLeft:`4px solid ${c.color}`}}>
                    <div className="comm-top"><b>{c.name}</b><span className="comm-cat">{c.cat} • REAL</span></div>
                    <div className="comm-desc">{c.desc}</div>
                    <div className="comm-meta">{c.members} members • {c.posts} real posts</div>
                    <button className={myCommunities.includes(c.id)?'btn-joined':'btn-join'} onClick={()=>toggleJoinCommunity(c.id)}>{myCommunities.includes(c.id)?'Joined ✓':'Join Real'}</button>
                  </div>
                ))}
              </div>
            )}
            {discoverTab==='Events' && (
              <div>{events.map(ev=>(<div key={ev.id} className="event-card wide"><div className="event-title">{ev.title}</div><div className="event-meta">{ev.where} • Real event</div><button className={joinedEvents.includes(ev.id)?'btn-joined':'btn-join'} onClick={()=>toggleJoinEvent(ev.id)}>{joinedEvents.includes(ev.id)?'Joined ✓':'Join'}</button></div>))}</div>
            )}
          </div>
        )}

        {tab==='communities' && (
          <div className="page">
            <div className="section-title">My Communities ({myCommunities.length}) • Real</div>
            <div className="h-scroll">
              {communities.filter(c=>myCommunities.includes(c.id)).map(c=>(
                <div key={c.id} className="mycomm"><div className="mycomm-dot" style={{background:c.color}}></div><div>{c.name}</div></div>
              ))}
            </div>

            <div className="card" style={{marginTop:14}}>
              <div className="card-head"><b>Create Real Community</b></div>
              <input className="search" style={{marginBottom:8}} value={newCommName} onChange={e=>setNewCommName(e.target.value)} placeholder="Community name - e.g. Kurnool Startups" />
              <div className="chips" style={{marginBottom:8}}>
                {['Coding','College','Sports','Music','Gaming','Movies','City','Events'].map(cat=>(
                  <button key={cat} className={newCommCat===cat?'chip active':'chip'} onClick={()=>setNewCommCat(cat)}>{cat}</button>
                ))}
              </div>
              <button className="btn-main" onClick={handleCreateCommunity}>Create Real Community →</button>
            </div>

            <div className="section-title">All Real Communities</div>
            <div className="grid">
              {communities.map(c=>(
                <div key={c.id} className="comm-card">
                  <div className="comm-top"><b>{c.name}</b></div>
                  <div className="comm-desc">{c.desc}</div>
                  <div className="comm-meta">{c.members} real members • {c.posts} posts</div>
                  <div className="post-actions"><button className="btn-join" onClick={()=>toggleJoinCommunity(c.id)}>{myCommunities.includes(c.id)?'Joined ✓':'Join'}</button></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab==='profile' && (
          <div className="page">
            <div className="profile-head">
              <div className="avatar xl">{profile.name[0]}</div>
              <div>
                <div className="profile-name">{profile.name}</div>
                <div className="profile-user">@{profile.username} • REAL PROFILE</div>
                <div className="profile-bio">{profile.bio}</div>
                <div className="profile-stats"><b>{profile.followers}</b> Followers • <b>{myCommunities.length}</b> Communities • <b>{posts.length}</b> Posts • 📍 {profile.loc} (city only, real)</div>
              </div>
            </div>
            
            <div className="card" style={{marginTop:12}}>
              <div className="card-head"><b>Edit Real Profile</b></div>
              <input className="search" style={{marginBottom:8}} value={profile.name} onChange={e=>setProfile({...profile, name:e.target.value})} placeholder="Name" />
              <input className="search" style={{marginBottom:8}} value={profile.bio} onChange={e=>setProfile({...profile, bio:e.target.value})} placeholder="Bio - real" />
              <input className="search" value={profile.loc} onChange={e=>setProfile({...profile, loc:e.target.value})} placeholder="City only - privacy" />
            </div>

            <div className="section-title">My Real Posts ({posts.length})</div>
            {posts.length===0 ? <div className="empty">No real posts yet. Create one with +</div> : posts.map(p=>(
              <div key={p.id} className="post-card">
                <div className="post-head"><div className="avatar">{p.user.name[0]}</div><div><div className="post-name">You in {p.community}</div><div className="post-time">{p.time} • REAL</div></div></div>
                <div className="post-text">{p.text}</div>
                <div className="post-actions"><span>❤️ {p.likes}</span><button className="ghost" onClick={()=>{ if(confirm('Delete?')) setPosts(posts.filter(x=>x.id!==p.id)) }}>Delete</button></div>
              </div>
            ))}

            <div className="footer-thick">©️2026 Production By ANESH</div>
          </div>
        )}

        {showCreate && (
          <div className="sheet-bg" onClick={()=>setShowCreate(false)}>
            <div className="sheet" onClick={e=>e.stopPropagation()}>
              <div className="sheet-head"><b>Create Real</b><span>No fake - saved in browser</span><button onClick={()=>setShowCreate(false)}>✕</button></div>
              <div className="create-grid">
                {[
                  {id:'post', icon:'📝', label:'Post text'},
                  {id:'photo', icon:'📸', label:'Upload photos'},
                  {id:'poll', icon:'📊', label:'Create poll'},
                  {id:'question', icon:'❓', label:'Question'},
                  {id:'help', icon:'🤝', label:'Ask for help'},
                ].map(o=>(
                  <button key={o.id} className={newPostType===o.id?'c-opt active':'c-opt'} onClick={()=>setNewPostType(o.id)}><span>{o.icon}</span>{o.label}</button>
                ))}
              </div>
              <textarea className="create-input" value={newPostText} onChange={e=>setNewPostText(e.target.value)} placeholder="Write something real... This will be saved locally, not fake." />
              <button className="btn-main" onClick={handleCreate}>Post Real → Saved</button>
              <div className="sheet-foot">REAL ONLY • Saved in localStorage • No fake data • City-level location • Privacy respected</div>
            </div>
          </div>
        )}

        <div className="bottom-nav">
          <button className={tab==='today'?'nav active':'nav'} onClick={()=>setTab('today')}><span>☀️</span><span>Today</span></button>
          <button className={tab==='discover'?'nav active':'nav'} onClick={()=>setTab('discover')}><span>🔍</span><span>Discover</span></button>
          <button className="nav create-btn" onClick={()=>setShowCreate(true)}><span className="plus">+</span></button>
          <button className={tab==='communities'?'nav active':'nav'} onClick={()=>setTab('communities')}><span>👥</span><span>Communities</span></button>
          <button className={tab==='profile'?'nav active':'nav'} onClick={()=>setTab('profile')}><span>👤</span><span>Profile</span></button>
        </div>
      </div>
    </div>
  );
          }
