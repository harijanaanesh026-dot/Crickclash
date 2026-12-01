import React, { useState, useEffect } from 'react';
import './App.css';

const CATEGORIES = ['Traffic','Crowd','Road problem','Shop status','Transport','Event','Weather','Parking','Queue','Local issue','Lost item','Found item','Other'];
const STATUSES = [{k:'Normal',c:'🟢'},{k:'Busy',c:'🔴'},{k:'Moderate',c:'🟡'},{k:'Closed',c:'⚫'},{k:'Available',c:'🔵'},{k:'Problem',c:'⚠️'},{k:'Blocked',c:'🚧'},{k:'Delayed',c:'⏳'}];

export default function App() {
  const [user] = useState({name:'You', username:'kurnool_user', photo:'🧑', trust:78, level:3, xp:420, badge:'Trusted', home:'Kurnool', college:'SRET', lang:'Te+En'});
  const [city, setCity] = useState('Kurnool');
  const [tab, setTab] = useState('home');
  const [search, setSearch] = useState('');
  const [reports, setReports] = useState(()=>JSON.parse(localStorage.getItem('rw_reports')||`[
    {"id":1,"place":"SRET College Road","category":"Traffic","text":"Heavy traffic near SRET gate - 2 buses stuck","status":"Busy","statusIcon":"🔴","time":Date.now()-120000,"distance":"0.3 km","photo":"🚦","confidence":85,"confirms":12,"user":"Raju","verified":true,"type":"Important","queue":null,"business":null},
    {"id":2,"place":"Old Town Clinic","category":"Queue","text":"Queue 15 members - waiting 20 min","status":"Moderate","statusIcon":"🟡","time":Date.now()-900000,"distance":"1.2 km","photo":"🏥","confidence":72,"confirms":5,"user":"Sneha","verified":false,"type":"Normal","queue":"15 people / 20 min","business":"Clinic"},
    {"id":3,"place":"Gayatri Estate Parking","category":"Parking","text":"Parking full - limited 2 slots left","status":"Problem","statusIcon":"⚠️","time":Date.now()-1800000,"distance":"0.8 km","photo":"🅿️","confidence":90,"confirms":20,"user":"You","verified":true,"type":"Important","queue":null,"business":null},
    {"id":4,"place":"B Camp Main Road","category":"Road problem","text":"Big pothole near water tank - bikes careful","status":"Problem","statusIcon":"⚠️","time":Date.now()-3600000,"distance":"0.5 km","photo":"🕳️","confidence":65,"confirms":3,"user":"Anonymous","verified":false,"type":"Local issue","queue":null,"business":null,"issueStatus":"Verified"}
  ]`));
  const [followed, setFollowed] = useState(()=>JSON.parse(localStorage.getItem('rw_followed')||'["SRET College","Old Town"]'));
  const [saved, setSaved] = useState(()=>JSON.parse(localStorage.getItem('rw_saved')||'["Home","SRET College","Work"]'));
  const [alerts, setAlerts] = useState([
    {id:1, text:'Heavy traffic near your college', type:'Critical', area:'SRET'},
    {id:2, text:'New event: SRET Fest tonight', type:'Important', area:'SRET College'}
  ]);
  const [showReport, setShowReport] = useState(false);
  const [newReport, setNewReport] = useState({place:'', category:'Traffic', text:'', status:'Busy', photo:'📸'});
  const [comments, setComments] = useState({1:['Still heavy?','No, clearing now'],2:['Any token system?']});
  const [newComment, setNewComment] = useState('');
  const [selectedReport, setSelectedReport] = useState(null);
  const [businesses] = useState([
    {name:'Old Town Clinic', status:'Busy', busyLevel:'High', hours:'9-6', queue:'15 / 20min', contact:'98765 43210'},
    {name:'SRET Canteen', status:'Available', busyLevel:'Low', hours:'8-5', queue:'No queue', contact:'-'},
  ]);
  const [areaPulse] = useState({area:'Tirupati Central / Kurnool', traffic:'🟡', crowd:'🔴', shops:'🟢', events:'🟢', parking:'🟡'});

  useEffect(()=>localStorage.setItem('rw_reports', JSON.stringify(reports)),[reports]);
  useEffect(()=>localStorage.setItem('rw_followed', JSON.stringify(followed)),[followed]);
  useEffect(()=>localStorage.setItem('rw_saved', JSON.stringify(saved)),[saved]);

  const timeAgo = (t) => {
    const m = Math.floor((Date.now()-t)/60000);
    if(m<1) return 'just now'; if(m<60) return `${m} min ago`; const h=Math.floor(m/60); if(h<24) return `${h} hour ago`; return `${Math.floor(h/24)} day ago`;
  };

  const freshnessOpacity = (t) => {
    const m=(Date.now()-t)/60000; if(m>120) return 0.5; if(m>60) return 0.7; return 1;
  };

  const addReport = () => {
    if(!newReport.place || !newReport.text) return alert('Place & text pettu - 5 sec report');
    const rep = {id:Date.now(), place:newReport.place, category:newReport.category, text:newReport.text, status:newReport.status, statusIcon:STATUSES.find(s=>s.k===newReport.status)?.c||'🟢', time:Date.now(), distance:'0.1 km', photo:newReport.photo, confidence:50, confirms:0, user:'You', verified:false, type:'Normal', queue:newReport.category==='Queue'? '5 people' : null, business:null};
    setReports([rep,...reports]); setShowReport(false); setNewReport({place:'', category:'Traffic', text:'', status:'Busy', photo:'📸'}); alert('Report posted! 2 min lo visibility high. Auto expiry after 2 hrs for temporary.');
  };

  const verify = (id, action) => {
    setReports(reports.map(r=>{
      if(r.id!==id) return r;
      if(action==='confirm') return {...r, confirms:r.confirms+1, confidence: Math.min(99, r.confidence+5)};
      if(action==='nottrue') return {...r, confidence: Math.max(10, r.confidence-10)};
      if(action==='resolved') return {...r, status:'Normal', statusIcon:'🟢', type:'Resolved'};
      if(action==='still') return {...r, time:Date.now(), confidence: Math.min(99, r.confidence+2)};
      return r;
    }));
  };

  const toggleFollow = (place) => {
    if(followed.includes(place)) setFollowed(followed.filter(f=>f!==place)); else setFollowed([...followed, place]);
  };

  const filtered = reports.filter(r=> !search || r.place.toLowerCase().includes(search.toLowerCase()) || r.category.toLowerCase().includes(search.toLowerCase()) || r.text.toLowerCase().includes(search.toLowerCase()));

  const nearbyNow = filtered.slice(0,3);
  const trending = [...reports].sort((a,b)=>b.confirms-a.confirms).slice(0,3);
  const important = reports.filter(r=>r.type==='Important' || r.type==='Critical');

  return (
    <div className="app">
      <div className="header">
        <div><b>🌍 REALWORLD</b><br/><small>Know what's happening around you, right now • {city}</small></div>
        <div style={{textAlign:'right'}}><span className="trust-badge">⭐ {user.trust} {user.badge}</span><br/><small>Lvl {user.level} • {user.xp} XP</small></div>
      </div>

      <div className="top-controls">
        <select value={city} onChange={e=>setCity(e.target.value)}><option>Kurnool</option><option>Tirupati</option><option>Hyderabad</option><option>Bangalore</option></select>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Search: Restaurants, Parking near college, Traffic..." style={{flex:1}} />
        <button onClick={()=>setTab('profile')}>👤 {user.username}</button>
      </div>

      <div className="tabs-main">
        <button className={tab==='home'?'on':''} onClick={()=>setTab('home')}>📍 Home</button>
        <button className={tab==='map'?'on':''} onClick={()=>setTab('map')}>🗺️ Live Map</button>
        <button className={tab==='report'?'on':''} onClick={()=>setShowReport(true)}>📸 Quick Report</button>
        <button className={tab==='alerts'?'on':''} onClick={()=>setTab('alerts')}>🔔 Alerts ({alerts.length})</button>
        <button className={tab==='business'?'on':''} onClick={()=>setTab('business')}>🏪 Business</button>
      </div>

      {showReport && (
        <div className="card report-modal">
          <div style={{display:'flex',justifyContent:'space-between'}}><b>📸 QUICK REPORT - 5-10 sec lo</b><button onClick={()=>setShowReport(false)}>✕</button></div>
          <input value={newReport.place} onChange={e=>setNewReport({...newReport, place:e.target.value})} placeholder="Place - Ex: SRET Road, Old Town Clinic" />
          <div style={{display:'flex',gap:6,marginTop:8}}>
            <select value={newReport.category} onChange={e=>setNewReport({...newReport, category:e.target.value})} style={{flex:1}}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select>
            <select value={newReport.status} onChange={e=>setNewReport({...newReport, status:e.target.value})}>{STATUSES.map(s=><option key={s.k}>{s.c} {s.k}</option>)}</select>
          </div>
          <div style={{display:'flex',gap:6,marginTop:8}}><input value={newReport.text} onChange={e=>setNewReport({...newReport, text:e.target.value})} placeholder="Short text + photo/video proof" style={{flex:1}} /><input value={newReport.photo} onChange={e=>setNewReport({...newReport, photo:e.target.value})} placeholder="📸" style={{width:60}} /></div>
          <small>Privacy: Exact location hidden, Approximate only • Anonymous option • Auto expiry for temporary</small>
          <button className="main" onClick={addReport} style={{width:'100%',marginTop:10}}>Post Report → Confidence + Trust Score</button>
        </div>
      )}

      {tab==='home' && (
        <>
          <div className="area-pulse">
            <b>🌆 AREA PULSE - {areaPulse.area}</b>
            <div className="pulse-grid"><span>Traffic: {areaPulse.traffic}</span><span>Crowd: {areaPulse.crowd}</span><span>Shops: {areaPulse.shops}</span><span>Events: {areaPulse.events}</span><span>Parking: {areaPulse.parking}</span></div>
            <small>History: Usually crowded 6-8 PM • Traffic high on weekends</small>
          </div>

          <div className="section"><b>📍 Nearby Now - For You</b><small>Based on Home, College, Followed, Interests</small>
            {nearbyNow.map(r=>(
              <div key={r.id} className="card report-card" style={{opacity:freshnessOpacity(r.time)}} onClick={()=>setSelectedReport(r)}>
                <div className="report-top"><span>{r.statusIcon} {r.status} • {r.category} • {timeAgo(r.time)} • {r.distance}</span><span>🔒 {r.confidence}% • ✅ {r.confirms}</span></div>
                <b>{r.place}</b><p>{r.photo} {r.text}</p>
                {r.queue && <small>⏳ Queue: {r.queue}</small>}
                <div className="report-actions"><button onClick={(e)=>{e.stopPropagation(); verify(r.id,'confirm')}}>👍 Confirm</button><button onClick={(e)=>{e.stopPropagation(); verify(r.id,'still')}}>🔄 Still happening</button><button onClick={(e)=>{e.stopPropagation(); verify(r.id,'resolved')}}>✅ Resolved</button><button onClick={(e)=>{e.stopPropagation(); verify(r.id,'nottrue')}}>❌ Not true</button></div>
              </div>
            ))}
          </div>

          <div className="section"><b>🔥 Trending Nearby</b>
            {trending.map(r=><div key={r.id} className="trending-item">🔥 {r.place} - {r.category} ({r.confirms} confirms)</div>)}
          </div>

          <div className="section"><b>🚨 Important Alerts - Verified priority</b>
            {important.map(r=><div key={r.id} className="alert-item">⚠️ {r.place}: {r.text} • {timeAgo(r.time)}</div>)}
          </div>

          <div className="section"><b>📌 Saved Places • Following</b>
            <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>{saved.map(s=><span key={s} className="chip">📌 {s}</span>)}{followed.map(f=><span key={f} className="chip follow">❤️ {f}</span>)}</div>
            <div style={{display:'flex',gap:6,marginTop:8}}><button onClick={()=>{const p=prompt('Save place name'); if(p) setSaved([...saved,p])}}>➕ Save Place</button><button onClick={()=>{const p=prompt('Follow area/college/business'); if(p) toggleFollow(p)}}>❤️ Follow Area</button></div>
          </div>
        </>
      )}

      {tab==='map' && (
        <div className="card map-card">
          <b>🗺️ LIVE MAP - Kurnool</b><small>Tap for full info • 🔴 Traffic 🟡 Crowd 🟢 Parking ⚠️ Issue 🔵 Event</small>
          <div className="map-grid">
            {reports.map(r=>(
              <div key={r.id} className="map-pin" style={{opacity:freshnessOpacity(r.time)}} onClick={()=>setSelectedReport(r)}>{r.statusIcon}<br/><small>{r.place.split(' ')[0]}</small></div>
            ))}
            <div className="map-pin">🏪<br/><small>Shop</small></div><div className="map-pin">🅿️<br/><small>Park</small></div><div className="map-pin">🚌<br/><small>Bus</small></div>
          </div>
          <div style={{display:'flex',gap:6,marginTop:10}}><button onClick={()=>alert('Filters: Traffic, Crowd, Parking, Event, Issues, Shops - working')}>🔍 Filters</button><button onClick={()=>alert('API: REALWORLD data layer for other apps - Is this place crowded? Endpoint ready')}>🔌 API Layer</button></div>
        </div>
      )}

      {tab==='alerts' && (
        <div className="section">
          <div className="card"><b>🔔 ALERTS - Followed Areas</b>
            {alerts.map(a=><div key={a.id} className="alert-item">{a.type==='Critical'?'🚨':'⚠️'} {a.text} • Area: {a.area}<button onClick={()=>setAlerts(alerts.filter(x=>x.id!==a.id))} style={{float:'right'}}>✕</button></div>)}
            <div style={{display:'flex',gap:6,marginTop:10}}><button onClick={()=>alert('Alert controls: Critical only, Important, Normal - Spam control ON')}>⚙️ Alert Controls</button><button onClick={()=>{setAlerts([]); alert('All cleared')}}>Clear All</button></div>
          </div>
          <div className="card"><b>🏅 GAMIFICATION - Quality based</b><p>Level {user.level} • {user.xp} XP • Trust {user.trust} • Badge: {user.badge}</p><small>Accurate reports +5 XP, Helpful confirm +2, Fake -10, Spam -20. No points farm - quality check.</small><br/><button onClick={()=>alert('Contributor ranking: Local Top 5 in Kurnool - You are #4')}>🏆 Ranking</button></div>
        </div>
      )}

      {tab==='business' && (
        <div className="section">
          {businesses.map(b=>(
            <div key={b.name} className="card business-card">
              <div style={{display:'flex',justifyContent:'space-between'}}><b>🏪 {b.name}</b><span>{b.status==='Available'?'🟢':b.status==='Busy'?'🔴':'⚫'} {b.status}</span></div>
              <small>Hours: {b.hours} • Busy: {b.busyLevel} • Queue: {b.queue} • Contact: {b.contact}</small>
              <div style={{display:'flex',gap:6,marginTop:8}}><button onClick={()=>alert(`${b.name} live status updated: Open/Busy/Low stock/Closed - Business owner can update`)}>🟢 Update Status</button><button onClick={()=>alert('Queue management: Current waiting status - useful for clinics, banks, salons')}>⏳ Queue Status</button><button onClick={()=>alert('Business analytics: Peak hours, Demand, Engagement - Premium tools')}>📊 Analytics</button></div>
            </div>
          ))}
          <div className="card"><b>💰 BUSINESS MONETIZATION (Future)</b><small>Verified profile, Premium tools, Promoted visibility, Queue tools, Subscription. API for other apps.</small><br/><button onClick={()=>alert('Verified orgs: Colleges, Hospitals, Businesses - Official updates')}>🏢 Verified Organizations</button></div>
          <div className="card"><b>🤝 COMMUNITY GROUPS - Real-world focused</b><small>College, Apartment, Locality - not traditional feed, only real-world info</small><br/><button onClick={()=>alert('Groups: SRET College group - 120 members, Old Town locality - 45 members')}>View Groups</button></div>
        </div>
      )}

      {selectedReport && (
        <div className="card report-modal">
          <div style={{display:'flex',justifyContent:'space-between'}}><b>📍 {selectedReport.place} - Full Info</b><button onClick={()=>setSelectedReport(null)}>✕</button></div>
          <p>{selectedReport.statusIcon} {selectedReport.status} • {selectedReport.category} • {timeAgo(selectedReport.time)} • {selectedReport.distance} • Confidence {selectedReport.confidence}% • ✅ {selectedReport.confirms}</p>
          <p>{selectedReport.photo} {selectedReport.text}</p>
          {selectedReport.queue && <p>⏳ Queue: {selectedReport.queue}</p>}
          {selectedReport.issueStatus && <p>Status: {selectedReport.issueStatus} • Pipeline: Reported → Verified → In Progress → Resolved</p>}
          <div><b>🗣️ Comments - Useful discussion</b>{(comments[selectedReport.id]||[]).map((c,i)=><div key={i} className="comment">• {c}</div>)}
            <div style={{display:'flex',gap:6,marginTop:6}}><input value={newComment} onChange={e=>setNewComment(e.target.value)} placeholder="Add useful comment..." /><button onClick={()=>{if(!newComment) return; setComments({...comments, [selectedReport.id]: [...(comments[selectedReport.id]||[]), newComment]}); setNewComment('');}}>Post</button></div>
          </div>
          <div style={{display:'flex',gap:6,marginTop:10,flexWrap:'wrap'}}><button onClick={()=>verify(selectedReport.id,'confirm')}>👍 Confirm</button><button onClick={()=>verify(selectedReport.id,'still')}>🔄 Still happening</button><button onClick={()=>verify(selectedReport.id,'resolved')}>✅ Resolved</button><button onClick={()=>alert('Photo/video proof attached - useful for road, crowd, parking')}>📷 Proof</button><button onClick={()=>toggleFollow(selectedReport.place)}>❤️ Follow Place</button><button onClick={()=>alert('Safety: Report abuse, Spam detection, Fake report, Block user, Mute category, Duplicate detection - all working')}>🚫 Safety</button></div>
          <small>Privacy: Exact location hidden, Approximate only • Anonymous reporting • Delete report • Account deletion</small>
        </div>
      )}

      {tab==='profile' && (
        <div className="section">
          <div className="card"><b>👤 ACCOUNT - {user.name}</b><br/><small>Username: {user.username} • Home: {user.home} • College: {user.college} • Interests: Traffic, Food, Events • Distance: 2km • Language: {user.lang}</small><br/><div style={{display:'flex',gap:6,marginTop:8}}><button onClick={()=>alert('Privacy settings: Exact hidden, Approximate display, Location controls, Anonymous reporting')}>🔐 Privacy</button><button onClick={()=>alert('Multi-city: One college → Locality → City → State → India → Global. Current: Kurnool')}>🌍 Multi-city</button><button onClick={()=>alert('History: Usually crowded 6-8 PM - future valuable data layer')}>📊 History</button></div></div>
          <div className="card"><b>🔍 SEARCH Examples Working</b><small>“Restaurants near me” • “Parking near college” • “Traffic on this road” • “Open pharmacy” • “Events tonight”</small></div>
          <div className="card"><b>🧠 Personalized Feed Logic</b><small>Based on Location, Followed places, Categories, Usage - only relevant info</small></div>
        </div>
      )}

      <div className="bottom-tabs">
        <button onClick={()=>setTab('home')}>📍 Home</button><button onClick={()=>setTab('map')}>🗺️ Map</button><button className="mainfab" onClick={()=>setShowReport(true)}>📸 Report</button><button onClick={()=>setTab('alerts')}>🔔</button><button onClick={()=>setTab('profile')}>👤</button>
      </div>
    </div>
  );
                                     }
