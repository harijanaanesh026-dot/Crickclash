import React, { useState, useEffect } from 'react';
import './App.css';

const COMMUNITIES = ['College','City','Sports','Gaming','Coding','Movies','Other'];
const INTERESTS = ['College','City','Sports','Gaming','Coding','Movies','Music','Travel'];

export default function App() {
  // AUTH & PROFILE
  const [users, setUsers] = useState(()=>JSON.parse(localStorage.getItem('sw_users')||'[]'));
  const [currentUser, setCurrentUser] = useState(()=>JSON.parse(localStorage.getItem('sw_current')||'null'));
  const [authMode, setAuthMode] = useState('login'); // login, signup
  const [authForm, setAuthForm] = useState({username:'', photo:'🧑', bio:'', interests:[]});
  
  // FEED DATA
  const [posts, setPosts] = useState(()=>JSON.parse(localStorage.getItem('sw_posts')||`[
    {"id":1,"username":"raju_kurnool","photo":"🧑‍💻","bio":"SRET Student","text":"Anyone joining for cricket at B Camp tonight? 🏏","type":"text","community":"Sports","likes":12,"liked":false,"comments":[{"user":"sneha","text":"Me joining!"}],"saved":false,"following":false,"time":Date.now()-600000,"poll":null,"question":null,"media":null,"activity":true,"joins":["sneha"]},
    {"id":2,"username":"sneha","photo":"👩‍🎨","bio":"Artist | Kurnool","text":"My new painting - Kurnool kondalu","type":"photo","community":"College","likes":25,"liked":true,"comments":[],"saved":true,"following":true,"time":Date.now()-3600000,"poll":null,"question":null,"media":"🎨 Painting Photo","activity":false,"joins":[]},
    {"id":3,"username":"arun","photo":"🎮","bio":"Gamer","text":"Which game tonight?","type":"poll","community":"Gaming","likes":8,"liked":false,"comments":[],"saved":false,"following":false,"time":Date.now()-7200000,"poll":{"q":"Tonight game?","options":[{"t":"BGMI","v":5},{"t":"Free Fire","v":3},{"t":"COD","v":2}],"voted":null},"question":null,"media":null,"activity":false,"joins":[]}
  ]`));
  const [tab, setTab] = useState('foryou'); // foryou, following, trending, communities, search, notifications, profile
  const [newPost, setNewPost] = useState({text:'', type:'text', community:'College', media:'', pollQ:'', pollOps:['',''], question:''});
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState('');
  const [commentText, setCommentText] = useState({});
  const [notifications, setNotifications] = useState(()=>JSON.parse(localStorage.getItem('sw_notifs')||`[{"id":1,"text":"raju_kurnool liked your post","time":"2m ago"},{"id":2,"text":"sneha joined your activity: cricket","time":"1h ago"}]`));
  const [blocked, setBlocked] = useState(()=>JSON.parse(localStorage.getItem('sw_blocked')||'[]'));
  const [activeCommunity, setActiveCommunity] = useState('All');

  useEffect(()=>localStorage.setItem('sw_users', JSON.stringify(users)),[users]);
  useEffect(()=>localStorage.setItem('sw_current', JSON.stringify(currentUser)),[currentUser]);
  useEffect(()=>localStorage.setItem('sw_posts', JSON.stringify(posts)),[posts]);
  useEffect(()=>localStorage.setItem('sw_notifs', JSON.stringify(notifications)),[notifications]);
  useEffect(()=>localStorage.setItem('sw_blocked', JSON.stringify(blocked)),[blocked]);

  const timeAgo = (t)=>{const m=Math.floor((Date.now()-t)/60000); if(m<1) return 'now'; if(m<60) return `${m}m`; const h=Math.floor(m/60); if(h<24) return `${h}h`; return `${Math.floor(h/24)}d`};

  // AUTH
  const signup = ()=>{
    if(!authForm.username) return alert('Username pettu');
    if(users.find(u=>u.username===authForm.username)) return alert('Username already exists');
    const u = {username:authForm.username, photo:authForm.photo, bio:authForm.bio, interests:authForm.interests, joined:Date.now()};
    setUsers([...users, u]); setCurrentUser(u); setAuthForm({username:'', photo:'🧑', bio:'', interests:[]}); alert(`Welcome ${u.username}! Signup done`);
  };
  const login = ()=>{
    if(!authForm.username) return alert('Username pettu');
    const u = users.find(us=>us.username===authForm.username);
    if(!u) return alert('User not found - Signup chey');
    setCurrentUser(u); alert(`Welcome back ${u.username}`);
  };
  const logout = ()=>{setCurrentUser(null); setAuthForm({username:'', photo:'🧑', bio:'', interests:[]});};

  const toggleInterest = (i)=>{
    const exists = authForm.interests.includes(i);
    setAuthForm({...authForm, interests: exists ? authForm.interests.filter(x=>x!==i) : [...authForm.interests, i]});
  };

  // CREATE POST
  const createPost = ()=>{
    if(!newPost.text && newPost.type==='text') return alert('Text pettu');
    if(newPost.type==='poll' && (!newPost.pollQ || newPost.pollOps.filter(o=>o.trim()).length<2)) return alert('Poll question + 2 options pettu');
    if(newPost.type==='question' && !newPost.question) return alert('Question pettu');
    const p = {
      id:Date.now(),
      username: currentUser.username,
      photo: currentUser.photo,
      bio: currentUser.bio,
      text: newPost.type==='question'? newPost.question : newPost.text,
      type: newPost.type,
      community: newPost.community,
      likes:0, liked:false, comments:[], saved:false, following:false,
      time:Date.now(),
      poll: newPost.type==='poll'? {q:newPost.pollQ, options:newPost.pollOps.filter(o=>o.trim()).map(t=>({t,v:0})), voted:null} : null,
      question: newPost.type==='question'? newPost.text : null,
      media: newPost.media || null,
      activity: newPost.text.toLowerCase().includes('joining') || newPost.text.includes('Anyone joining'),
      joins:[]
    };
    setPosts([p,...posts]); setShowCreate(false); setNewPost({text:'', type:'text', community:'College', media:'', pollQ:'', pollOps:['',''], question:''});
    setNotifications([{id:Date.now(), text:`You posted in ${p.community}`, time:'now'},...notifications]);
  };

  // INTERACTIONS
  const like = (id)=> setPosts(posts.map(p=>p.id===id?{...p, liked:!p.liked, likes:p.liked?p.likes-1:p.likes+1}:p));
  const save = (id)=> setPosts(posts.map(p=>p.id===id?{...p, saved:!p.saved}:p));
  const follow = (username)=>{ setPosts(posts.map(p=>p.username===username?{...p, following:!p.following}:p)); alert(username+(posts.find(p=>p.username===username)?.following?' Unfollowed':' Followed')); };
  const share = (id)=>{ const p=posts.find(x=>x.id===id); navigator.clipboard.writeText(`${p.username}: ${p.text} - via SocialWall`); alert('Post link copied! Share to WhatsApp working'); };
  const addComment = (id)=>{ const txt=commentText[id]; if(!txt) return; setPosts(posts.map(p=>p.id===id?{...p, comments:[...p.comments, {user:currentUser.username, text:txt}]}:p)); setCommentText({...commentText, [id]:''}); setNotifications([{id:Date.now(), text:`You commented on ${posts.find(x=>x.id===id).username}'s post`, time:'now'},...notifications]); };
  const votePoll = (postId, optIdx)=>{ setPosts(posts.map(p=>{ if(p.id!==postId||!p.poll||p.poll.voted!==null) return p; const opts=[...p.poll.options]; opts[optIdx].v+=1; return {...p, poll:{...p.poll, options:opts, voted:optIdx}}; })); };
  const joinActivity = (id)=>{ setPosts(posts.map(p=>{ if(p.id!==id) return p; if(p.joins.includes(currentUser.username)) return p; return {...p, joins:[...p.joins, currentUser.username]}; })); alert('Joined activity! Owner ki notification vellindi'); setNotifications([{id:Date.now(), text:`You joined activity: ${posts.find(x=>x.id===id).text.slice(0,20)}`, time:'now'},...notifications]); };
  const reportUser = (username)=>{ if(window.confirm(`Report ${username}?`)){ setBlocked([...blocked, username]); alert(`${username} reported & blocked - Safety ON`); }};
  const blockUser = (username)=>{ setBlocked([...blocked, username]); alert(`${username} blocked`); };

  // FILTERS
  let feed = posts.filter(p=>!blocked.includes(p.username));
  if(tab==='foryou') feed = feed; // all
  if(tab==='following') feed = feed.filter(p=>p.following);
  if(tab==='trending') feed = [...feed].sort((a,b)=>b.likes-a.likes);
  if(activeCommunity!=='All') feed = feed.filter(p=>p.community===activeCommunity);
  if(search) feed = feed.filter(p=> p.username.toLowerCase().includes(search.toLowerCase()) || p.text.toLowerCase().includes(search.toLowerCase()) || p.community.toLowerCase().includes(search.toLowerCase()));

  if(!currentUser){
    return (
      <div className="app">
        <div className="auth-card">
          <h2>🌍 SOCIAL WALL</h2><p>Signup / Login - Username, Photo, Bio, Interests</p>
          <div className="tabs"><button className={authMode==='login'?'on':''} onClick={()=>setAuthMode('login')}>Login</button><button className={authMode==='signup'?'on':''} onClick={()=>setAuthMode('signup')}>Signup</button></div>
          <input value={authForm.username} onChange={e=>setAuthForm({...authForm, username:e.target.value})} placeholder="Username - Ex: raju_kurnool" />
          {authMode==='signup' && (
            <>
              <div style={{display:'flex',gap:6,marginTop:8}}><input value={authForm.photo} onChange={e=>setAuthForm({...authForm, photo:e.target.value})} placeholder="Photo emoji - 🧑, 👩, 🎮" style={{width:80}} /><input value={authForm.bio} onChange={e=>setAuthForm({...authForm, bio:e.target.value})} placeholder="Bio - Ex: SRET Student | Cricket" style={{flex:1}} /></div>
              <div style={{marginTop:10}}><b>Interests:</b><div style={{display:'flex',gap:6,flexWrap:'wrap',marginTop:6}}>{INTERESTS.map(i=><button key={i} className={authForm.interests.includes(i)?'on':''} onClick={()=>toggleInterest(i)}>{i}</button>)}</div></div>
            </>
          )}
          <button className="main" onClick={authMode==='login'?login:signup} style={{width:'100%',marginTop:12}}>{authMode==='login'?'Login →':'Signup →'}</button>
          <small>Privacy: Report/Block essential from day one - working</small>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <div className="header"><div><b>🌍 SOCIAL WALL</b><br/><small>@{currentUser.username} • {currentUser.bio}</small></div><div><button onClick={()=>setTab('notifications')}>🔔 {notifications.length}</button><button onClick={logout}>Logout</button></div></div>

      <div className="controls">
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Search People, Posts, Communities, Topics..." style={{flex:1}} />
        <button onClick={()=>setShowCreate(true)}>➕ Post</button>
      </div>

      <div className="tabs">
        <button className={tab==='foryou'?'on':''} onClick={()=>setTab('foryou')}>🏠 For You</button>
        <button className={tab==='following'?'on':''} onClick={()=>setTab('following')}>👥 Following</button>
        <button className={tab==='trending'?'on':''} onClick={()=>setTab('trending')}>🔥 Trending</button>
        <button className={tab==='communities'?'on':''} onClick={()=>setTab('communities')}>🤝 Communities</button>
      </div>

      <div className="community-filter">
        {['All',...COMMUNITIES].map(c=><button key={c} className={activeCommunity===c?'on':''} onClick={()=>setActiveCommunity(c)}>{c}</button>)}
      </div>

      {showCreate && (
        <div className="modal">
          <div className="modal-head"><b>📝 Create Post - Photo/Video/Text/Poll/Question</b><button onClick={()=>setShowCreate(false)}>✕</button></div>
          <div style={{display:'flex',gap:6,marginBottom:8}}><button className={newPost.type==='text'?'on':''} onClick={()=>setNewPost({...newPost, type:'text'})}>📝 Text</button><button className={newPost.type==='photo'?'on':''} onClick={()=>setNewPost({...newPost, type:'photo'})}>📸 Photo</button><button className={newPost.type==='video'?'on':''} onClick={()=>setNewPost({...newPost, type:'video'})}>🎥 Video</button><button className={newPost.type==='poll'?'on':''} onClick={()=>setNewPost({...newPost, type:'poll'})}>📊 Poll</button><button className={newPost.type==='question'?'on':''} onClick={()=>setNewPost({...newPost, type:'question'})}>❓ Question</button></div>
          <select value={newPost.community} onChange={e=>setNewPost({...newPost, community:e.target.value})} style={{width:'100%',marginBottom:8}}>{COMMUNITIES.map(c=><option key={c}>{c}</option>)}</select>
          {newPost.type==='text' && <textarea value={newPost.text} onChange={e=>setNewPost({...newPost, text:e.target.value})} placeholder="What's happening? Ex: Anyone joining for cricket?" rows={3} />}
          {newPost.type==='photo' && <><textarea value={newPost.text} onChange={e=>setNewPost({...newPost, text:e.target.value})} placeholder="Caption..." rows={2} /><input value={newPost.media} onChange={e=>setNewPost({...newPost, media:e.target.value})} placeholder="Photo description / link - Ex: My painting 🎨" /></>}
          {newPost.type==='video' && <><textarea value={newPost.text} onChange={e=>setNewPost({...newPost, text:e.target.value})} placeholder="Video caption..." rows={2} /><input value={newPost.media} onChange={e=>setNewPost({...newPost, media:e.target.value})} placeholder="Video link / description" /></>}
          {newPost.type==='poll' && <><input value={newPost.pollQ} onChange={e=>setNewPost({...newPost, pollQ:e.target.value})} placeholder="Poll question - Ex: Tonight game?" />{newPost.pollOps.map((op,i)=><input key={i} value={op} onChange={e=>{const ops=[...newPost.pollOps]; ops[i]=e.target.value; setNewPost({...newPost, pollOps:ops})}} placeholder={`Option ${i+1}`} style={{marginTop:6}} />)}<button onClick={()=>setNewPost({...newPost, pollOps:[...newPost.pollOps,'']})}>➕ Add Option</button><textarea value={newPost.text} onChange={e=>setNewPost({...newPost, text:e.target.value})} placeholder="Poll description (optional)" rows={2} style={{marginTop:6}} /></>}
          {newPost.type==='question' && <><input value={newPost.question} onChange={e=>setNewPost({...newPost, question:e.target.value})} placeholder="Question - Ex: Best place in Kurnool?" /><textarea value={newPost.text} onChange={e=>setNewPost({...newPost, text:e.target.value})} placeholder="Details..." rows={2} style={{marginTop:6}} /></>}
          <small>Tip: Type "Anyone joining?" for activity post - users can join</small>
          <button className="main" onClick={createPost} style={{width:'100%',marginTop:10}}>Post → Feed</button>
        </div>
      )}

      {tab!=='communities' && tab!=='notifications' && tab!=='profile' && (
        <div className="feed">
          {feed.length===0 && <div className="card empty">No posts - Be first! ➕ Post</div>}
          {feed.map(p=>(
            <div key={p.id} className="card post">
              <div className="post-head"><div className="user"><span className="avatar">{p.photo}</span><div><b>@{p.username}</b><br/><small>{p.bio} • {timeAgo(p.time)} • {p.community}</small></div></div><div><button onClick={()=>follow(p.username)}>{p.following?'Following':'Follow'}</button><button onClick={()=>reportUser(p.username)}>🚫</button></div></div>
              <p className="post-text">{p.type==='photo'?`📸 ${p.media}\n`:''}{p.type==='video'?`🎥 ${p.media}\n`:''}{p.text}</p>
              {p.type==='poll' && p.poll && <div className="poll">{p.poll.options.map((op,i)=><div key={i} className="poll-opt" onClick={()=>votePoll(p.id,i)}><span>{op.t}</span><span>{op.v} votes {p.poll.voted===i?'✅':''}</span></div>)}<small>{p.poll.voted!==null?'Voted':'Tap to vote'} • {p.poll.options.reduce((a,b)=>a+b.v,0)} total</small></div>}
              {p.type==='question' && <div className="question">❓ Q: {p.text}<br/><small>Answer in comments</small></div>}
              {p.activity && <div className="activity"><b>🤝 Activity: Anyone joining?</b><br/><small>{p.joins.length} joined: {p.joins.join(', ')||'Be first'}</small><button onClick={()=>joinActivity(p.id)} style={{marginTop:6}}>{p.joins.includes(currentUser.username)?'✅ Joined':'➕ Join Activity'}</button></div>}
              <div className="actions"><button onClick={()=>like(p.id)}>{p.liked?'❤️':'🤍'} {p.likes}</button><button onClick={()=>document.getElementById(`c-${p.id}`)?.focus()}>💬 {p.comments.length}</button><button onClick={()=>share(p.id)}>🔗 Share</button><button onClick={()=>save(p.id)}>{p.saved?'🔖 Saved':'🔖 Save'}</button><button onClick={()=>blockUser(p.username)}>🚫 Block</button></div>
              <div className="comments">{p.comments.map((c,i)=><div key={i} className="comment"><b>@{c.user}:</b> {c.text}</div>)}<div style={{display:'flex',gap:6,marginTop:6}}><input id={`c-${p.id}`} value={commentText[p.id]||''} onChange={e=>setCommentText({...commentText, [p.id]:e.target.value})} placeholder="Add comment..." style={{flex:1}} /><button onClick={()=>addComment(p.id)}>Post</button></div></div>
            </div>
          ))}
        </div>
      )}

      {tab==='communities' && (
        <div className="section">
          {COMMUNITIES.map(com=>(
            <div key={com} className="card">
              <div style={{display:'flex',justifyContent:'space-between'}}><b>🤝 {com} Community</b><small>{posts.filter(p=>p.community===com).length} posts</small></div>
              <small>College, City, Sports, Gaming, Coding, Movies, Other interests - join & post</small>
              <div style={{display:'flex',gap:6,marginTop:8}}><button onClick={()=>{setActiveCommunity(com); setTab('foryou')}}>👀 View Posts</button><button onClick={()=>{setShowCreate(true); setNewPost({...newPost, community:com})}}>➕ Post in {com}</button><button onClick={()=>alert(`Joined ${com} community!`)}>➕ Join Community</button></div>
            </div>
          ))}
        </div>
      )}

      {tab==='notifications' && (
        <div className="section">
          <div className="card"><b>🔔 Notifications</b>{notifications.map(n=><div key={n.id} className="notif">• {n.text} • {n.time}</div>)}<div style={{display:'flex',gap:6,marginTop:10}}><button onClick={()=>setNotifications([])}>Clear All</button><button onClick={()=>alert('Privacy: Report/Block controls - Anonymous OFF, Mute category, Block user working')}>🛡️ Privacy & Safety</button></div></div>
          <div className="card"><b>👤 Profile - @{currentUser.username}</b><br/><small>Photo: {currentUser.photo} • Bio: {currentUser.bio} • Interests: {currentUser.interests.join(', ')} • Posts: {posts.filter(p=>p.username===currentUser.username).length} • Following: {posts.filter(p=>p.following).length} • Saved: {posts.filter(p=>p.saved).length}</small><br/><button onClick={()=>{setTab('foryou'); setSearch(currentUser.username)}} style={{marginTop:8}}>View My Posts</button></div>
        </div>
      )}

      <div className="bottom">
        <button className={tab==='foryou'?'on':''} onClick={()=>setTab('foryou')}>🏠 Feed</button>
        <button onClick={()=>setShowCreate(true)} className="fab">➕</button>
        <button className={tab==='communities'?'on':''} onClick={()=>setTab('communities')}>🤝</button>
        <button className={tab==='notifications'?'on':''} onClick={()=>setTab('notifications')}>🔔</button>
        <button onClick={()=>{setTab('notifications');}}>👤</button>
      </div>
    </div>
  );
        }
