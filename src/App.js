import React, { useState, useEffect, useRef } from 'react';
import './App.css';

const COMMUNITIES = ['College','City','Sports','Gaming','Coding','Movies'];
const haptic = (n=10)=>{ if(navigator.vibrate) navigator.vibrate(n); };

export default function App() {
  const [users, setUsers] = useState(()=>{ try{return JSON.parse(localStorage.getItem('sw_users')||'[]')}catch{return []} });
  const [currentUser, setCurrentUser] = useState(()=>{ try{return JSON.parse(localStorage.getItem('sw_current')||'null')}catch{return null} });
  const [authForm, setAuthForm] = useState({username:'', bio:''});
  const [authMode, setAuthMode] = useState('login');
  const [posts, setPosts] = useState([
    {id:1, username:"raju", text:"Anyone joining for cricket tonight? B Camp lo", community:"Sports", likes:12, liked:false, time:Date.now()-600000, joins:["sneha"], comments:2},
    {id:2, username:"sneha", text:"Kurnool hills today - peaceful", community:"College", likes:25, liked:false, time:Date.now()-3600000, joins:[], comments:0},
    {id:3, username:"arun", text:"New coding project - who wants to join?", community:"Coding", likes:8, liked:false, time:Date.now()-7200000, joins:[], comments:1},
  ]);
  const [tab, setTab] = useState('foryou');
  const [newPost, setNewPost] = useState({text:'', community:'College'});
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState('');
  const feedRef = useRef(null);

  useEffect(()=>{ localStorage.setItem('sw_users', JSON.stringify(users)) },[users]);
  useEffect(()=>{ localStorage.setItem('sw_current', JSON.stringify(currentUser)) },[currentUser]);

  const showToast = (t)=>{ setToast(t); haptic(10); setTimeout(()=>setToast(''), 2000); };
  const timeAgo = (t)=>{ const m=Math.floor((Date.now()-t)/60000); if(m<1) return 'now'; if(m<60) return m+'m'; return Math.floor(m/60)+'h'; };

  const signup = ()=>{ if(!authForm.username.trim()) return; const u={username:authForm.username, bio:authForm.bio||'Kurnool'}; setUsers([...users,u]); setCurrentUser(u); haptic(20); };
  const login = ()=>{ const u=users.find(x=>x.username===authForm.username); if(!u) return showToast('Signup first'); setCurrentUser(u); haptic(20); };

  const createPost = ()=>{ if(!newPost.text.trim()) return; setPosts([{id:Date.now(), username:currentUser.username, text:newPost.text, community:newPost.community, likes:0, liked:false, time:Date.now(), joins:[], comments:0}, ...posts]); setShowCreate(false); setNewPost({text:'', community:'College'}); showToast('Posted'); haptic(30); };

  const like = (id)=>{ haptic(10); setPosts(posts.map(p=>p.id===id?{...p, liked:!p.liked, likes:p.liked?p.likes-1:p.likes+1}:p)); };
  const join = (id)=>{ haptic(20); setPosts(posts.map(p=> p.id===id && !p.joins.includes(currentUser.username) ? {...p, joins:[...p.joins, currentUser.username]} : p)); showToast('Joined activity'); };

  const onRefresh = ()=>{ setRefreshing(true); haptic(20); setTimeout(()=>{ setRefreshing(false); showToast('Refreshed'); }, 800); };

  // Pull to refresh logic
  let startY = 0;
  const touchStart = (e)=>{ startY = e.touches[0].clientY; };
  const touchEnd = (e)=>{ const endY = e.changedTouches[0].clientY; if(endY - startY > 100 && feedRef.current && feedRef.current.scrollTop===0){ onRefresh(); } };

  let feed = posts;
  if(tab==='trending') feed=[...posts].sort((a,b)=>b.likes-a.likes);
  if(search) feed=feed.filter(p=> (p.username+p.text).toLowerCase().includes(search.toLowerCase()));

  if(!currentUser){
    return (
      <div className="apple-app">
        <div className="apple-auth">
          <div className="apple-logo-wrap"><div className="apple-logo">◐</div><div className="apple-logo-glow"></div></div>
          <h1 className="apple-title">social</h1>
          <p className="apple-subtitle">Designed for Kurnool.<br/>Built like Apple.</p>
          <div className="apple-segment"><button className={authMode==='login'?'on':''} onClick={()=>{setAuthMode('login'); haptic(10)}}>Log In</button><button className={authMode==='signup'?'on':''} onClick={()=>{setAuthMode('signup'); haptic(10)}}>Sign Up</button></div>
          <input className="apple-input" value={authForm.username} onChange={e=>setAuthForm({...authForm, username:e.target.value})} placeholder="Username" />
          {authMode==='signup' && <input className="apple-input mt" value={authForm.bio} onChange={e=>setAuthForm({...authForm, bio:e.target.value})} placeholder="Bio" />}
          <button className="apple-primary" onClick={authMode==='login'?login:signup}>{authMode==='login'?'Continue':'Create account'}</button>
          <p className="apple-foot">SF Pro • Haptics • 120fps • Private</p>
        </div>
      </div>
    );
  }

  return (
    <div className="apple-app" onTouchStart={touchStart} onTouchEnd={touchEnd}>
      <div className="apple-header">
        <div><h1 className="apple-large-title">social</h1><span className="apple-caption">@{currentUser.username} • Kurnool</span></div>
        <button className="apple-icon-btn" onClick={()=>{setCurrentUser(null); haptic(10)}}>◑</button>
      </div>

      <div className="apple-search-wrap"><div className="apple-search-box">⌕<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search" /></div></div>

      <div className="apple-tabs"><button className={tab==='foryou'?'on':''} onClick={()=>{setTab('foryou'); haptic(10)}}>For You</button><button className={tab==='trending'?'on':''} onClick={()=>{setTab('trending'); haptic(10)}}>Trending</button><button className={tab==='communities'?'on':''} onClick={()=>{setTab('communities'); haptic(10)}}>Hubs</button></div>

      <div className="apple-communities">{COMMUNITIES.map(c=> <button key={c} onClick={()=>{showToast(c); haptic(10)}}>{c}</button>)}</div>

      {refreshing && <div className="apple-refresh"><div className="apple-spinner"></div><span>Refreshing</span></div>}

      {showCreate && (
        <div className="apple-sheet-bg" onClick={()=>setShowCreate(false)}>
          <div className="apple-sheet" onClick={e=>e.stopPropagation()}>
            <div className="apple-sheet-handle"></div>
            <div className="apple-sheet-head"><b>New post</b><button onClick={()=>setShowCreate(false)}>Done</button></div>
            <select className="apple-select" value={newPost.community} onChange={e=>setNewPost({...newPost, community:e.target.value})}>{COMMUNITIES.map(c=><option key={c}>{c}</option>)}</select>
            <textarea className="apple-textarea" value={newPost.text} onChange={e=>setNewPost({...newPost, text:e.target.value})} placeholder="What's happening?" autoFocus />
            <button className="apple-primary" onClick={createPost}>Post</button>
          </div>
        </div>
      )}

      <div className="apple-feed" ref={feedRef}>
        {feed.map(p=>(
          <div key={p.id} className="apple-card" onDoubleClick={()=>like(p.id)}>
            <div className="apple-card-head"><div><span className="apple-username">@{p.username}</span><span className="apple-dot">·</span><span className="apple-time">{timeAgo(p.time)}</span><span className="apple-badge">{p.community}</span></div><span className="apple-more">•••</span></div>
            <p className="apple-text">{p.text}</p>
            {p.text.toLowerCase().includes('joining') && <div className="apple-join"><div className="apple-avatars"><span>●</span><span>●</span><span>+{p.joins.length}</span></div><span>{p.joins.length} joining</span><button onClick={()=>join(p.id)} className={p.joins.includes(currentUser.username)?'joined':''}>{p.joins.includes(currentUser.username)?'Joined ✓':'Join'}</button></div>}
            <div className="apple-actions">
              <button onClick={()=>like(p.id)} className={p.liked?'liked':''}><span>{p.liked?'♥':'♡'}</span> {p.likes}</button>
              <button><span>◐</span> {p.comments}</button>
              <button>↗︎</button>
              <button className="right">⌖</button>
            </div>
          </div>
        ))}
        <div className="apple-end">You're all caught up • Pull to refresh</div>
      </div>

      {toast && <div className="apple-toast">{toast}</div>}

      <div className="apple-bottom">
        <button className={tab==='foryou'?'on':''} onClick={()=>{setTab('foryou'); haptic(10)}}><i>⌂</i><span>Home</span></button>
        <button onClick={()=>{setShowCreate(true); haptic(20)}} className="apple-fab">+</button>
        <button className={tab==='communities'?'on':''} onClick={()=>{setTab('communities'); haptic(10)}}><i>⊞</i><span>Hubs</span></button>
      </div>
    </div>
  );
      }
