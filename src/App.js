import React, { useState, useEffect } from 'react';
import './App.css';

const CITIES = ['Kurnool','Tirupati','Hyderabad','Bangalore'];
const COMMUNITIES = ['College','City','Sports','Gaming','Coding','Movies','Food','Travel','Music'];
const haptic = (n=10)=>{ if(navigator.vibrate) navigator.vibrate(n); };

export default function App() {
  const [users, setUsers] = useState(()=>{ try{return JSON.parse(localStorage.getItem('sw_users')||'[]')}catch{return []} });
  const [currentUser, setCurrentUser] = useState(()=>{ try{return JSON.parse(localStorage.getItem('sw_current')||'null')}catch{return null} });
  const [city, setCity] = useState('Kurnool');
  const [authForm, setAuthForm] = useState({username:'', bio:''});
  const [authMode, setAuthMode] = useState('login');
  const [tab, setTab] = useState('foryou');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newPost, setNewPost] = useState({text:'', community:'College', type:'post', location:''});
  const [showCity, setShowCity] = useState(false);
  const [toast, setToast] = useState('');
  const [posts, setPosts] = useState([
    {id:1, username:"raju", city:"Kurnool", text:"Anyone joining for cricket tonight? B Camp", community:"Sports", type:"event", location:"B Camp Ground", likes:12, liked:false, joins:["sneha"], time:Date.now()-600000, price:"Free"},
    {id:2, username:"sneha", city:"Kurnool", text:"My cafe is open - 20% off today", community:"Food", type:"shop", location:"Old Town Cafe", likes:25, liked:false, joins:[], time:Date.now()-3600000, open:true, queue:3},
    {id:3, username:"arun", city:"Tirupati", text:"Part time delivery job - 15k/month", community:"College", type:"job", location:"Kurnool", likes:8, liked:false, joins:[], time:Date.now()-7200000, price:"15k"},
    {id:4, username:"priya", city:"Kurnool", text:"Study group for NEET - anyone joining?", community:"College", type:"event", location:"Library", likes:18, liked:false, joins:[], time:Date.now()-10000000, price:"Free"},
  ]);

  useEffect(()=>{ localStorage.setItem('sw_users', JSON.stringify(users)) },[users]);
  useEffect(()=>{ localStorage.setItem('sw_current', JSON.stringify(currentUser)) },[currentUser]);
  useEffect(()=>{ if('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js'); },[]);

  const showToast = (t)=>{ setToast(t); haptic(10); setTimeout(()=>setToast(''), 2000); };
  const timeAgo = (t)=>{ const m=Math.floor((Date.now()-t)/60000); if(m<1) return 'now'; if(m<60) return m+'m'; return Math.floor(m/60)+'h'; };

  const signup = ()=>{ if(!authForm.username.trim()) return; const u={username:authForm.username, bio:authForm.bio||'Kurnool'}; setUsers([...users,u]); setCurrentUser(u); haptic(20); };
  const login = ()=>{ const u=users.find(x=>x.username===authForm.username); if(!u) return showToast('Signup first'); setCurrentUser(u); haptic(20); };
  const createPost = ()=>{ if(!newPost.text.trim()) return; setPosts([{id:Date.now(), username:currentUser.username, city, text:newPost.text, community:newPost.community, type:newPost.type, location:newPost.location||city, likes:0, liked:false, joins:[], time:Date.now(), price:"Free", open:true}, ...posts]); setShowCreate(false); showToast('Posted to '+city); haptic(30); };
  const like = (id)=>{ haptic(10); setPosts(posts.map(p=>p.id===id?{...p, liked:!p.liked, likes:p.liked?p.likes-1:p.likes+1}:p)); };
  const join = (id)=>{ haptic(20); setPosts(posts.map(p=> p.id===id && !p.joins.includes(currentUser.username) ? {...p, joins:[...p.joins, currentUser.username]} : p)); showToast('Joined'); };

  let feed = posts.filter(p=> city==='All' || p.city===city || p.community==='City');
  if(tab==='trending') feed=[...feed].sort((a,b)=>b.likes-a.likes);
  if(tab==='events') feed=feed.filter(p=>p.type==='event');
  if(tab==='jobs') feed=feed.filter(p=>p.type==='job');
  if(tab==='shops') feed=feed.filter(p=>p.type==='shop');
  if(search) feed=feed.filter(p=> (p.username+p.text+p.location).toLowerCase().includes(search.toLowerCase()));

  if(!currentUser){
    return (
      <div className="apple-app">
        <div className="apple-auth">
          <div className="apple-logo-wrap"><div className="apple-logo">◐</div></div>
          <h1 className="apple-title">social</h1>
          <p className="apple-subtitle">Kurnool • Tirupati • Hyderabad<br/>Built like Apple.</p>
          <div className="apple-segment"><button className={authMode==='login'?'on':''} onClick={()=>setAuthMode('login')}>Log In</button><button className={authMode==='signup'?'on':''} onClick={()=>setAuthMode('signup')}>Sign Up</button></div>
          <input className="apple-input" value={authForm.username} onChange={e=>setAuthForm({...authForm, username:e.target.value})} placeholder="Username" />
          {authMode==='signup' && <input className="apple-input mt" value={authForm.bio} onChange={e=>setAuthForm({...authForm, bio:e.target.value})} placeholder="Bio" />}
          <button className="apple-primary" onClick={authMode==='login'?login:signup}>{authMode==='login'?'Continue':'Create account'}</button>
          <p className="apple-foot">Expanded • 7 Tabs • PWA • Private</p>
        </div>
      </div>
    );
  }

  return (
    <div className="apple-app">
      <div className="apple-header">
        <div>
          <h1 className="apple-large-title" onClick={()=>setShowCity(true)} style={{cursor:'pointer'}}>social • {city} ▾</h1>
          <span className="apple-caption">@{currentUser.username} • {feed.length} posts</span>
        </div>
        <button className="apple-icon-btn" onClick={()=>{setCurrentUser(null); haptic(10)}}>◑</button>
      </div>

      {showCity && (
        <div className="apple-sheet-bg" onClick={()=>setShowCity(false)}>
          <div className="apple-sheet" onClick={e=>e.stopPropagation()}>
            <div className="apple-sheet-handle"></div>
            <div className="apple-sheet-head"><b>Select City</b><button onClick={()=>setShowCity(false)}>Done</button></div>
            {CITIES.map(c=> <button key={c} className={city===c?'apple-city-on':'apple-city'} onClick={()=>{setCity(c); setShowCity(false); haptic(20); showToast(c+' selected');}}>{c} {city===c?'✓':''}</button>)}
          </div>
        </div>
      )}

      <div className="apple-search-wrap"><div className="apple-search-box">⌕<input value={search} onChange={e=>setSearch(e.target.value)} placeholder={`Search in ${city}`} /></div></div>

      <div className="apple-tabs">
        {[
          {id:'foryou', label:'For You'},
          {id:'trending', label:'Trending'},
          {id:'events', label:'Events'},
          {id:'jobs', label:'Jobs'},
          {id:'shops', label:'Shops'},
          {id:'map', label:'Map'},
        ].map(t=> <button key={t.id} className={tab===t.id?'on':''} onClick={()=>{setTab(t.id); haptic(10)}}>{t.label}</button>)}
      </div>

      <div className="apple-communities">{COMMUNITIES.map(c=> <button key={c} onClick={()=>{setSearch(c); haptic(10)}}>{c}</button>)}</div>

      {showCreate && (
        <div className="apple-sheet-bg" onClick={()=>setShowCreate(false)}>
          <div className="apple-sheet" onClick={e=>e.stopPropagation()}>
            <div className="apple-sheet-handle"></div>
            <div className="apple-sheet-head"><b>New post • {city}</b><button onClick={()=>setShowCreate(false)}>Done</button></div>
            <div style={{display:'flex',gap:8,marginBottom:12}}>
              <select className="apple-select" style={{flex:1}} value={newPost.type} onChange={e=>setNewPost({...newPost, type:e.target.value})}>
                <option value="post">Post</option><option value="event">Event</option><option value="job">Job</option><option value="shop">Shop</option>
              </select>
              <select className="apple-select" style={{flex:1}} value={newPost.community} onChange={e=>setNewPost({...newPost, community:e.target.value})}>{COMMUNITIES.map(c=><option key={c}>{c}</option>)}</select>
            </div>
            <input className="apple-input" value={newPost.location} onChange={e=>setNewPost({...newPost, location:e.target.value})} placeholder="Location (e.g. B Camp)" style={{marginBottom:12}} />
            <textarea className="apple-textarea" value={newPost.text} onChange={e=>setNewPost({...newPost, text:e.target.value})} placeholder="What's happening? Anyone joining?" autoFocus />
            <button className="apple-primary" onClick={createPost}>Post to {city}</button>
          </div>
        </div>
      )}

      <div className="apple-feed">
        {tab==='map' ? (
          <div style={{padding:20}}>
            <div style={{background:'#1C1C1E',borderRadius:20,padding:40,textAlign:'center'}}>
              <div style={{fontSize:40}}>◐</div>
              <p style={{color:'#8E8E93',marginTop:12}}>Map view - {city}</p>
              <p style={{fontSize:13,color:'#48484A'}}>{feed.length} activities near you</p>
              <div style={{marginTop:20,textAlign:'left'}}>
                {feed.map(p=> <div key={p.id} style={{padding:'10px 0',borderBottom:'0.5px solid #2C2C2E',fontSize:14}}>📍 {p.location} - {p.text.slice(0,30)}</div>)}
              </div>
            </div>
          </div>
        ) : feed.map(p=>(
          <div key={p.id} className="apple-card" onDoubleClick={()=>like(p.id)}>
            <div className="apple-card-head">
              <div><span className="apple-username">@{p.username}</span><span className="apple-dot">·</span><span className="apple-time">{timeAgo(p.time)} • {p.city}</span><span className={`apple-type ${p.type}`}>{p.type}</span></div>
              <span className="apple-more">•••</span>
            </div>
            <p className="apple-text">{p.text}</p>
            {p.location && <div className="apple-location">📍 {p.location} {p.price && `• ${p.price}`}</div>}
            {p.type==='shop' && <div className="apple-join"><span style={{color:p.open?'#30D158':'#FF3B30'}}>● {p.open?'Open':'Closed'}</span><span>{p.queue||0} in queue</span><button onClick={()=>join(p.id)}>View</button></div>}
            {(p.type==='event' || p.text.toLowerCase().includes('joining')) && <div className="apple-join"><div className="apple-avatars"><span>●</span><span>●</span><span>+{p.joins.length}</span></div><span>{p.joins.length} joining</span><button onClick={()=>join(p.id)} className={p.joins.includes(currentUser.username)?'joined':''}>{p.joins.includes(currentUser.username)?'Joined ✓':'Join'}</button></div>}
            {p.type==='job' && <div className="apple-join"><span>💼 {p.price}</span><span>Apply now</span><button onClick={()=>{showToast('Applied'); haptic(20)}}>Apply</button></div>}
            <div className="apple-actions">
              <button onClick={()=>like(p.id)} className={p.liked?'liked':''}><span>{p.liked?'♥':'♡'}</span> {p.likes}</button>
              <button><span>◐</span> {p.joins.length}</button>
              <button>↗︎ Share</button>
              <button className="right">⌖</button>
            </div>
          </div>
        ))}
        {feed.length===0 && <div className="apple-end">No posts in {city} • Create first post</div>}
        {feed.length>0 && <div className="apple-end">You're all caught up in {city}</div>}
      </div>

      {toast && <div className="apple-toast">{toast}</div>}

      <div className="apple-bottom">
        <button className={tab==='foryou'?'on':''} onClick={()=>{setTab('foryou'); haptic(10)}}><i>⌂</i><span>Home</span></button>
        <button className={tab==='events'?'on':''} onClick={()=>{setTab('events'); haptic(10)}}><i>◑</i><span>Events</span></button>
        <button onClick={()=>{setShowCreate(true); haptic(20)}} className="apple-fab">+</button>
        <button className={tab==='jobs'?'on':''} onClick={()=>{setTab('jobs'); haptic(10)}}><i>💼</i><span>Jobs</span></button>
        <button className={tab==='shops'?'on':''} onClick={()=>{setTab('shops'); haptic(10)}}><i>⊞</i><span>Shops</span></button>
      </div>
    </div>
  );
      }
