import React, { useState, useEffect } from 'react';
import './App.css';

const COMMUNITIES = ['College','City','Sports','Gaming','Coding','Movies'];
const SF = { fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", sans-serif' };

export default function App() {
  const [users, setUsers] = useState(()=>{ try{return JSON.parse(localStorage.getItem('sw_users')||'[]')}catch{return []} });
  const [currentUser, setCurrentUser] = useState(()=>{ try{return JSON.parse(localStorage.getItem('sw_current')||'null')}catch{return null} });
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({username:'', bio:''});
  const [posts, setPosts] = useState([
    {id:1, username:"raju", text:"Anyone joining for cricket tonight?", community:"Sports", likes:12, liked:false, comments:[], time:Date.now()-600000, joins:["sneha"]},
    {id:2, username:"sneha", text:"Kurnool hills painting today", community:"College", likes:25, liked:true, comments:[], time:Date.now()-3600000, joins:[]},
  ]);
  const [tab, setTab] = useState('foryou');
  const [newPost, setNewPost] = useState({text:'', community:'College'});
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState('');
  const [commentText, setCommentText] = useState({});

  useEffect(()=>{ localStorage.setItem('sw_users', JSON.stringify(users)) },[users]);
  useEffect(()=>{ localStorage.setItem('sw_current', JSON.stringify(currentUser)) },[currentUser]);

  const timeAgo = (t)=>{ const m=Math.floor((Date.now()-t)/60000); if(m<1) return 'now'; if(m<60) return m+'m'; return Math.floor(m/60)+'h'; };

  const signup = ()=>{ if(!authForm.username.trim()) return; const u={username:authForm.username, bio:authForm.bio||'Kurnool'}; setUsers([...users,u]); setCurrentUser(u); };
  const login = ()=>{ const u=users.find(x=>x.username===authForm.username); if(!u) return alert('Signup first'); setCurrentUser(u); };

  const createPost = ()=>{ if(!newPost.text.trim()) return; setPosts([{id:Date.now(), username:currentUser.username, text:newPost.text, community:newPost.community, likes:0, liked:false, comments:[], time:Date.now(), joins:[]}, ...posts]); setShowCreate(false); setNewPost({text:'', community:'College'}); };

  const like = (id)=> setPosts(posts.map(p=>p.id===id?{...p, liked:!p.liked, likes:p.liked?p.likes-1:p.likes+1}:p));
  const join = (id)=> setPosts(posts.map(p=> p.id===id && !p.joins.includes(currentUser.username) ? {...p, joins:[...p.joins, currentUser.username]} : p));

  let feed = posts;
  if(tab==='trending') feed=[...posts].sort((a,b)=>b.likes-a.likes);
  if(search) feed=feed.filter(p=> (p.username+p.text).toLowerCase().includes(search.toLowerCase()));

  if(!currentUser){
    return (
      <div className="apple-app" style={SF}>
        <div className="apple-auth">
          <div className="apple-logo">◐</div>
          <h1 className="apple-title">Social</h1>
          <p className="apple-subtitle">Simple. Premium. Private.</p>
          <div className="apple-segment">
            <button className={authMode==='login'?'on':''} onClick={()=>setAuthMode('login')}>Log In</button>
            <button className={authMode==='signup'?'on':''} onClick={()=>setAuthMode('signup')}>Sign Up</button>
          </div>
          <input className="apple-input" value={authForm.username} onChange={e=>setAuthForm({...authForm, username:e.target.value})} placeholder="Username" />
          {authMode==='signup' && <input className="apple-input" value={authForm.bio} onChange={e=>setAuthForm({...authForm, bio:e.target.value})} placeholder="Bio" style={{marginTop:12}} />}
          <button className="apple-primary" onClick={authMode==='login'?login:signup}>{authMode==='login'?'Continue':'Create Account'}</button>
          <p className="apple-foot">Apple-style typography • SF Pro • Privacy first</p>
        </div>
      </div>
    );
  }

  return (
    <div className="apple-app" style={SF}>
      <div className="apple-header">
        <div>
          <h1 className="apple-large-title">Social</h1>
          <span className="apple-caption">@{currentUser.username}</span>
        </div>
        <button className="apple-icon-btn" onClick={()=>{setCurrentUser(null)}}>◑</button>
      </div>

      <div className="apple-search-wrap">
        <input className="apple-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search" />
      </div>

      <div className="apple-tabs">
        <button className={tab==='foryou'?'on':''} onClick={()=>setTab('foryou')}>For You</button>
        <button className={tab==='trending'?'on':''} onClick={()=>setTab('trending')}>Trending</button>
        <button className={tab==='communities'?'on':''} onClick={()=>setTab('communities')}>Communities</button>
      </div>

      <div className="apple-communities">
        {COMMUNITIES.map(c=> <button key={c} onClick={()=>alert(c+' Community')}>{c}</button>)}
      </div>

      {showCreate && (
        <div className="apple-sheet">
          <div className="apple-sheet-handle"></div>
          <div className="apple-sheet-head"><b>New Post</b><button onClick={()=>setShowCreate(false)}>Done</button></div>
          <select className="apple-select" value={newPost.community} onChange={e=>setNewPost({...newPost, community:e.target.value})}>{COMMUNITIES.map(c=><option key={c}>{c}</option>)}</select>
          <textarea className="apple-textarea" value={newPost.text} onChange={e=>setNewPost({...newPost, text:e.target.value})} placeholder="What's happening? Anyone joining?" autoFocus />
          <button className="apple-primary" onClick={createPost}>Post</button>
        </div>
      )}

      <div className="apple-feed">
        {feed.map(p=>(
          <div key={p.id} className="apple-card">
            <div className="apple-card-head">
              <div><span className="apple-username">@{p.username}</span><span className="apple-dot">•</span><span className="apple-time">{timeAgo(p.time)} • {p.community}</span></div>
              <span className="apple-more">•••</span>
            </div>
            <p className="apple-text">{p.text}</p>
            {p.text.toLowerCase().includes('joining') && <div className="apple-join"><span>{p.joins.length} joining</span><button onClick={()=>join(p.id)}>{p.joins.includes(currentUser.username)?'Joined':'Join'}</button></div>}
            <div className="apple-actions">
              <button onClick={()=>like(p.id)} className={p.liked?'liked':''}>{p.liked?'♥':'♡'} {p.likes}</button>
              <button>💬 {p.comments.length}</button>
              <button>↗︎ Share</button>
              <button>⌖ Save</button>
            </div>
          </div>
        ))}
      </div>

      <div className="apple-bottom">
        <button className={tab==='foryou'?'on':''} onClick={()=>setTab('foryou')}>⌂<br/><span>Home</span></button>
        <button onClick={()=>setShowCreate(true)} className="apple-fab">+</button>
        <button className={tab==='communities'?'on':''} onClick={()=>setTab('communities')}>⊞<br/><span>Hubs</span></button>
      </div>
    </div>
  );
      }
