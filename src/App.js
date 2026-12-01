import React, { useState, useEffect } from 'react';
import './App.css';

const COMMUNITIES = ['College','City','Sports','Gaming','Coding','Movies','Other'];
const INTERESTS = ['College','City','Sports','Gaming','Coding','Movies','Music','Travel'];

export default function App() {
  const [users, setUsers] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sw_users') || '[]'); } catch { return []; }
  });
  const [currentUser, setCurrentUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sw_current') || 'null'); } catch { return null; }
  });
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({username:'', photo:'🧑', bio:'', interests:[]});
  
  const [posts, setPosts] = useState([
    {id:1, username:"raju_kurnool", photo:"🧑‍💻", bio:"SRET Student", text:"Anyone joining for cricket at B Camp tonight? 🏏", type:"text", community:"Sports", likes:12, liked:false, comments:[{user:"sneha", text:"Me joining!"}], saved:false, following:false, time:Date.now()-600000, poll:null, media:null, activity:true, joins:["sneha"]},
    {id:2, username:"sneha", photo:"👩‍🎨", bio:"Artist | Kurnool", text:"My new painting - Kurnool hills", type:"photo", community:"College", likes:25, liked:true, comments:[], saved:true, following:true, time:Date.now()-3600000, poll:null, media:"🎨 Painting", activity:false, joins:[]},
    {id:3, username:"arun", photo:"🎮", bio:"Gamer", text:"Which game tonight?", type:"poll", community:"Gaming", likes:8, liked:false, comments:[], saved:false, following:false, time:Date.now()-7200000, poll:{q:"Tonight game?", options:[{t:"BGMI",v:5},{t:"Free Fire",v:3}], voted:null}, media:null, activity:false, joins:[]},
  ]);
  const [tab, setTab] = useState('foryou');
  const [newPost, setNewPost] = useState({text:'', type:'text', community:'College', media:'', pollQ:'', pollOps:['',''], question:''});
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState('');
  const [commentText, setCommentText] = useState({});
  const [notifications, setNotifications] = useState([{id:1, text:"raju_kurnool liked your post", time:"2m ago"}]);
  const [blocked, setBlocked] = useState([]);
  const [activeCommunity, setActiveCommunity] = useState('All');

  useEffect(()=>{ localStorage.setItem('sw_users', JSON.stringify(users)); },[users]);
  useEffect(()=>{ localStorage.setItem('sw_current', JSON.stringify(currentUser)); },[currentUser]);
  useEffect(()=>{ localStorage.setItem('sw_posts', JSON.stringify(posts)); },[posts]);

  const timeAgo = (t)=>{
    const m=Math.floor((Date.now()-t)/60000);
    if(m<1) return 'now';
    if(m<60) return m+'m';
    const h=Math.floor(m/60);
    if(h<24) return h+'h';
    return Math.floor(h/24)+'d';
  };

  const signup = ()=>{
    if(!authForm.username.trim()) return alert('Username pettu');
    if(users.find(u=>u.username===authForm.username)) return alert('Already exists');
    const u = {username:authForm.username, photo:authForm.photo, bio:authForm.bio, interests:authForm.interests};
    setUsers([...users, u]); setCurrentUser(u); alert('Welcome '+u.username);
  };
  const login = ()=>{
    if(!authForm.username.trim()) return alert('Username pettu');
    const u = users.find(x=>x.username===authForm.username);
    if(!u) return alert('User not found - Signup chey');
    setCurrentUser(u);
  };
  const logout = ()=> setCurrentUser(null);

  const createPost = ()=>{
    if(!newPost.text && newPost.type==='text') return alert('Text pettu');
    const p = {
      id:Date.now(), username:currentUser.username, photo:currentUser.photo, bio:currentUser.bio,
      text: newPost.type==='question' ? newPost.question : newPost.text,
      type:newPost.type, community:newPost.community, likes:0, liked:false, comments:[], saved:false, following:false,
      time:Date.now(), poll: newPost.type==='poll' ? {q:newPost.pollQ, options:newPost.pollOps.filter(o=>o.trim()).map(t=>({t,v:0})), voted:null} : null,
      media:newPost.media||null, activity: newPost.text.toLowerCase().includes('joining'), joins:[]
    };
    setPosts([p, ...posts]); setShowCreate(false); setNewPost({text:'', type:'text', community:'College', media:'', pollQ:'', pollOps:['',''], question:''});
  };

  const like = (id)=> setPosts(posts.map(p=>p.id===id?{...p, liked:!p.liked, likes:p.liked?p.likes-1:p.likes+1}:p));
  const save = (id)=> setPosts(posts.map(p=>p.id===id?{...p, saved:!p.saved}:p));
  const follow = (uname)=> setPosts(posts.map(p=>p.username===uname?{...p, following:!p.following}:p));
  const share = ()=>{ navigator.clipboard.writeText('crickclash.in - Social Wall'); alert('Link copied!'); };
  const addComment = (id)=>{ const txt=commentText[id]; if(!txt) return; setPosts(posts.map(p=>p.id===id?{...p, comments:[...p.comments, {user:currentUser.username, text:txt}]}:p)); setCommentText({...commentText, [id]:''}); };
  const votePoll = (postId, idx)=>{ setPosts(posts.map(p=>{ if(p.id!==postId || !p.poll || p.poll.voted!==null) return p; const ops=[...p.poll.options]; ops[idx].v+=1; return {...p, poll:{...p.poll, options:ops, voted:idx}}; })); };
  const joinActivity = (id)=>{ setPosts(posts.map(p=> p.id===id && !p.joins.includes(currentUser.username) ? {...p, joins:[...p.joins, currentUser.username]} : p)); alert('Joined!'); };

  let feed = posts.filter(p=>!blocked.includes(p.username));
  if(tab==='following') feed = feed.filter(p=>p.following);
  if(tab==='trending') feed = [...feed].sort((a,b)=>b.likes-a.likes);
  if(activeCommunity!=='All') feed = feed.filter(p=>p.community===activeCommunity);
  if(search) feed = feed.filter(p=> (p.username+p.text+p.community).toLowerCase().includes(search.toLowerCase()));

  if(!currentUser){
    return (
      <div className="app">
        <div className="auth-card">
          <h2>🌍 SOCIAL WALL</h2>
          <p>Username • Photo • Bio • Interests - All working</p>
          <div className="tabs2">
            <button className={authMode==='login'?'on':''} onClick={()=>setAuthMode('login')}>Login</button>
            <button className={authMode==='signup'?'on':''} onClick={()=>setAuthMode('signup')}>Signup</button>
          </div>
          <input value={authForm.username} onChange={e=>setAuthForm({...authForm, username:e.target.value})} placeholder="Username" />
          {authMode==='signup' && (
            <>
              <div style={{display:'flex',gap:6,marginTop:8}}>
                <input value={authForm.photo} onChange={e=>setAuthForm({...authForm, photo:e.target.value})} placeholder="🧑" style={{width:70}} />
                <input value={authForm.bio} onChange={e=>setAuthForm({...authForm, bio:e.target.value})} placeholder="Bio" style={{flex:1}} />
              </div>
              <div style={{marginTop:10}}><b>Interests:</b><div style={{display:'flex',gap:6,flexWrap:'wrap',marginTop:6}}>{INTERESTS.map(i=><button key={i} className={authForm.interests.includes(i)?'on':''} onClick={()=>{ const has=authForm.interests.includes(i); setAuthForm({...authForm, interests: has? authForm.interests.filter(x=>x!==i) : [...authForm.interests, i]}) }}>{i}</button>)}</div></div>
            </>
          )}
          <button className="main" onClick={authMode==='login'?login:signup}>{authMode==='login'?'Login':'Signup'}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <div className="header"><div><b>🌍 SOCIAL WALL</b><br/><small>@{currentUser.username} • {currentUser.bio}</small></div><div><button onClick={()=>setTab('notifications')}>🔔</button><button onClick={logout}>Logout</button></div></div>

      <div className="controls">
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search People, Posts, Communities..." style={{flex:1}} />
        <button onClick={()=>setShowCreate(true)}>➕ Post</button>
      </div>

      <div className="tabs">
        <button className={tab==='foryou'?'on':''} onClick={()=>setTab('foryou')}>For You</button>
        <button className={tab==='following'?'on':''} onClick={()=>setTab('following')}>Following</button>
        <button className={tab==='trending'?'on':''} onClick={()=>setTab('trending')}>Trending</button>
        <button className={tab==='communities'?'on':''} onClick={()=>setTab('communities')}>Communities</button>
      </div>

      <div className="filter"><div style={{display:'flex',gap:6,overflowX:'auto'}}>{['All',...COMMUNITIES].map(c=><button key={c} className={activeCommunity===c?'on':''} onClick={()=>setActiveCommunity(c)}>{c}</button>)}</div></div>

      {showCreate && (
        <div className="modal">
          <div className="modal-head"><b>Create Post</b><button onClick={()=>setShowCreate(false)}>✕</button></div>
          <div style={{display:'flex',gap:6,marginBottom:8}}>
            <button className={newPost.type==='text'?'on':''} onClick={()=>setNewPost({...newPost, type:'text'})}>Text</button>
            <button className={newPost.type==='photo'?'on':''} onClick={()=>setNewPost({...newPost, type:'photo'})}>Photo</button>
            <button className={newPost.type==='video'?'on':''} onClick={()=>setNewPost({...newPost, type:'video'})}>Video</button>
            <button className={newPost.type==='poll'?'on':''} onClick={()=>setNewPost({...newPost, type:'poll'})}>Poll</button>
            <button className={newPost.type==='question'?'on':''} onClick={()=>setNewPost({...newPost, type:'question'})}>Question</button>
          </div>
          <select value={newPost.community} onChange={e=>setNewPost({...newPost, community:e.target.value})}>{COMMUNITIES.map(c=><option key={c}>{c}</option>)}</select>
          <textarea value={newPost.text} onChange={e=>setNewPost({...newPost, text:e.target.value})} placeholder="Text - Anyone joining? type cheste activity avtundi" rows={3} style={{marginTop:8}} />
          {newPost.type==='photo' && <input value={newPost.media} onChange={e=>setNewPost({...newPost, media:e.target.value})} placeholder="Photo description" style={{marginTop:6}} />}
          {newPost.type==='video' && <input value={newPost.media} onChange={e=>setNewPost({...newPost, media:e.target.value})} placeholder="Video link" style={{marginTop:6}} />}
          {newPost.type==='poll' && (
            <>
              <input value={newPost.pollQ} onChange={e=>setNewPost({...newPost, pollQ:e.target.value})} placeholder="Poll question" style={{marginTop:6}} />
              {newPost.pollOps.map((op,i)=><input key={i} value={op} onChange={e=>{const ops=[...newPost.pollOps]; ops[i]=e.target.value; setNewPost({...newPost, pollOps:ops})}} placeholder={`Option ${i+1}`} style={{marginTop:6}} />)}
              <button onClick={()=>setNewPost({...newPost, pollOps:[...newPost.pollOps,'']})} style={{marginTop:6}}>Add Option</button>
            </>
          )}
          {newPost.type==='question' && <input value={newPost.question} onChange={e=>setNewPost({...newPost, question:e.target.value})} placeholder="Question" style={{marginTop:6}} />}
          <button className="main" onClick={createPost}>Post Now</button>
        </div>
      )}

      <div className="feed">
        {feed.map(p=>(
          <div key={p.id} className="card">
            <div className="post-head"><div style={{display:'flex',gap:8}}><div className="av">{p.photo}</div><div><b>@{p.username}</b><br/><small>{p.bio} • {timeAgo(p.time)} • {p.community}</small></div></div><div><button onClick={()=>follow(p.username)}>{p.following?'Following':'Follow'}</button></div></div>
            <p style={{margin:'8px 0'}}>{p.media? p.media+'\n':''}{p.text}</p>
            {p.poll && <div>{p.poll.options.map((o,i)=><div key={i} className="poll" onClick={()=>votePoll(p.id,i)}>{o.t} - {o.v} votes {p.poll.voted===i?'✅':''}</div>)}</div>}
            {p.activity && <div className="act"><b>Anyone joining?</b> {p.joins.length} joined <button onClick={()=>joinActivity(p.id)}>{p.joins.includes(currentUser.username)?'Joined':'Join'}</button></div>}
            <div style={{display:'flex',gap:6,marginTop:8,flexWrap:'wrap'}}>
              <button onClick={()=>like(p.id)}>{p.liked?'❤️':'🤍'} {p.likes}</button>
              <button>💬 {p.comments.length}</button>
              <button onClick={share}>🔗 Share</button>
              <button onClick={()=>save(p.id)}>{p.saved?'Saved':'Save'}</button>
              <button onClick={()=>setBlocked([...blocked,p.username])}>🚫 Block</button>
            </div>
            <div style={{marginTop:8}}>
              {p.comments.map((c,i)=><div key={i} style={{fontSize:12,padding:'2px 0'}}><b>@{c.user}:</b> {c.text}</div>)}
              <div style={{display:'flex',gap:6,marginTop:6}}><input value={commentText[p.id]||''} onChange={e=>setCommentText({...commentText,[p.id]:e.target.value})} placeholder="Comment..." style={{flex:1}} /><button onClick={()=>addComment(p.id)}>Post</button></div>
            </div>
          </div>
        ))}
      </div>

      <div className="bottom"><button onClick={()=>setTab('foryou')}>Home</button><button onClick={()=>setShowCreate(true)}>➕</button><button onClick={()=>setTab('communities')}>Communities</button><button onClick={()=>setTab('notifications')}>🔔</button></div>
    </div>
  );
      }
