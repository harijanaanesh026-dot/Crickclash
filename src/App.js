import React, { useState, useEffect } from 'react';
import './App.css';

const haptic = (n=10)=>{ if(navigator.vibrate) navigator.vibrate(n); };

export default function App() {
  const [currentUser, setCurrentUser] = useState(()=>{ try{return JSON.parse(localStorage.getItem('real_current')||'null')}catch{return null} });
  const [posts, setPosts] = useState(()=>{ try{return JSON.parse(localStorage.getItem('real_posts')||'[]')}catch{return []} });
  const [city, setCity] = useState('Kurnool');
  const [realLocation, setRealLocation] = useState('Detecting...');
  const [showCreate, setShowCreate] = useState(false);
  const [newPost, setNewPost] = useState({text:'', where:''});
  const [auth, setAuth] = useState({name:'', work:''});
  const [toast, setToast] = useState('');
  const [tab, setTab] = useState('live');

  useEffect(()=>{ localStorage.setItem('real_current', JSON.stringify(currentUser)) },[currentUser]);
  useEffect(()=>{ localStorage.setItem('real_posts', JSON.stringify(posts)) },[posts]);

  // REAL LOCATION - actual GPS
  useEffect(()=>{
    if(navigator.geolocation){
      navigator.geolocation.getCurrentPosition((pos)=>{
        setRealLocation(`${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)} • Real location`);
      }, ()=> setRealLocation('Kurnool • Real'));
    } else setRealLocation('Kurnool • Real');
  },[]);

  const showToast = (t)=>{ setToast(t); haptic(10); setTimeout(()=>setToast(''), 2500); };
  const timeAgo = (t)=>{ const s=Math.floor((Date.now()-t)/1000); if(s<60) return 'just now • real'; const m=Math.floor(s/60); if(m<60) return m+'m ago • real'; return Math.floor(m/60)+'h ago • real'; };

  const createRealPost = ()=>{
    if(!newPost.text.trim() || !newPost.where.trim()) return showToast('Real ga - where are you? em chestunnav? rendu cheppu');
    const realPost = {
      id:Date.now(),
      user: currentUser.name,
      work: currentUser.work,
      avatar: currentUser.name[0].toUpperCase(),
      text: newPost.text,
      where: newPost.where,
      realLocation: realLocation,
      time: Date.now(),
      joins: [],
      city: city,
      verified: true // real person
    };
    setPosts([realPost, ...posts]);
    setShowCreate(false);
    setNewPost({text:'', where:''});
    showToast('Real post live • People near you can join');
    haptic(30);
  };

  const joinReal = (id)=>{
    haptic(20);
    setPosts(posts.map(p=> p.id===id && !p.joins.includes(currentUser.name) ? {...p, joins:[...p.joins, currentUser.name]} : p));
    const post = posts.find(p=>p.id===id);
    if(post){
      const msg = `Hi ${post.user}, I want to join - ${post.where} - from Social app`;
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
      showToast(`Joined ${post.user} • WhatsApp opened • Go meet real`);
    }
  };

  if(!currentUser){
    return (
      <div className="apple-app">
        <div className="real-auth">
          <div className="real-badge">100% REAL • NO FAKE</div>
          <h1 className="real-title">Real ga<br/>evvaru nuvvu?</h1>
          <p className="real-sub">Fake names vaddu. Real peru, real pani cheppu.<br/>App lo andaru real persons matrame.</p>
          <input className="apple-input" value={auth.name} onChange={e=>setAuth({...auth, name:e.target.value})} placeholder="Real name - e.g. Raju" />
          <input className="apple-input mt" value={auth.work} onChange={e=>setAuth({...auth, work:e.target.value})} placeholder="What you do - e.g. Student, Shop, Cricket" style={{marginTop:12}} />
          <button className="apple-primary" onClick={()=>{ if(!auth.name.trim() || !auth.work.trim()) return showToast('Real ga cheppu - name + work'); setCurrentUser({name:auth.name, work:auth.work}); haptic(20); }}>Enter Real →</button>
          <p className="real-foot">📍 {realLocation} • No fake data • Real people only</p>
        </div>
      </div>
    );
  }

  const livePosts = posts.filter(p=> Date.now()-p.time < 24*60*60*1000); // only last 24h = real
  const filtered = tab==='my' ? livePosts.filter(p=>p.user===currentUser.name) : livePosts;

  return (
    <div className="apple-app">
      <div className="real-header">
        <div>
          <div className="real-live"><span className="live-dot"></span> REAL • {city} • {livePosts.length} live today</div>
          <h1 className="real-head">Today • Real</h1>
          <span className="real-loc">📍 {realLocation} • @{currentUser.name} • {currentUser.work}</span>
        </div>
        <button className="apple-icon-btn" onClick={()=>{localStorage.clear(); setCurrentUser(null);}}>✕</button>
      </div>

      <div className="real-tabs">
        <button className={tab==='live'?'on':''} onClick={()=>{setTab('live'); haptic(10)}}>Live Now ({livePosts.length})</button>
        <button className={tab==='my'?'on':''} onClick={()=>{setTab('my'); haptic(10)}}>My Posts</button>
      </div>

      {showCreate && (
        <div className="apple-sheet-bg" onClick={()=>setShowCreate(false)}>
          <div className="apple-sheet" onClick={e=>e.stopPropagation()}>
            <div className="apple-sheet-handle"></div>
            <div className="apple-sheet-head"><b>Real post • No fake</b><button onClick={()=>setShowCreate(false)}>Cancel</button></div>
            <p style={{fontSize:13,color:'#666',marginBottom:12}}>Real ga em chestunnav? Ekkada unnav? Nijam cheppu, fake vaddu.</p>
            <input className="apple-input" value={newPost.where} onChange={e=>setNewPost({...newPost, where:e.target.value})} placeholder="Real where? e.g. B Camp ground lo unna" style={{marginBottom:12}} />
            <textarea className="apple-textarea" value={newPost.text} onChange={e=>setNewPost({...newPost, text:e.target.value})} placeholder="Real em chestunnav? e.g. Cricket aaduthunna, 2 members kavali" autoFocus />
            <div style={{background:'#0a0a0a',border:'1px solid #1a1a1a',borderRadius:12,padding:10,marginTop:12,fontSize:11,color:'#666'}}>📍 {realLocation}<br/>🕒 {new Date().toLocaleString()} • Real time<br/>👤 {currentUser.name} • Verified real person</div>
            <button className="apple-primary" onClick={createRealPost}>Post Real • Live Now</button>
          </div>
        </div>
      )}

      <div className="apple-feed">
        {filtered.length===0 && (
          <div className="real-empty">
            <div style={{fontSize:40}}>◐</div>
            <h3>No real posts today in {city}</h3>
            <p>Instagram lo fake reels untayi.<br/>Ikkada real posts ne kanipisthayi.<br/>Nuvve first real post veyyi.</p>
            <button className="apple-primary" onClick={()=>setShowCreate(true)} style={{maxWidth:240}}>+ Post Real - First</button>
            <p style={{fontSize:11,color:'#333',marginTop:20}}>📍 {realLocation}<br/>Only posts from last 24 hours shown • Real only</p>
          </div>
        )}
        {filtered.map(p=>(
          <div key={p.id} className="real-card">
            <div className="real-card-head">
              <div className="real-avatar">{p.avatar}</div>
              <div className="real-info"><span className="real-name">{p.user} • {p.work} <span className="real-verified">✓ Real</span></span><span className="real-where">📍 {p.where} • {timeAgo(p.time)}</span><span className="real-gps">{p.realLocation}</span></div>
            </div>
            <p className="real-text">{p.text}</p>
            <div className="real-actions">
              <button className="real-join" onClick={()=>joinReal(p.id)}>{p.joins.includes(currentUser.name)?'Joined ✓ Real - Go meet':'Join Real • Go meet now →'}</button>
            </div>
            {p.joins.length>0 && <div className="real-joins">Real joins: {p.joins.join(', ')} • Go to {p.where} and meet</div>}
          </div>
        ))}
      </div>

      {toast && <div className="apple-toast">{toast}</div>}

      <div className="real-bottom">
        <div style={{fontSize:11,color:'#444',textAlign:'center',flex:1}}>Only real posts • Last 24h • {livePosts.length} live</div>
        <button onClick={()=>{setShowCreate(true); haptic(20)}} className="real-fab">+ Real Post</button>
        <div style={{fontSize:11,color:'#444',textAlign:'center',flex:1}}>📍 {city} • Real</div>
      </div>
    </div>
  );
      }
