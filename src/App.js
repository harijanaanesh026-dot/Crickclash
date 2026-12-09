import React, { useState, useEffect, useRef } from 'react';
import './App.css';

const COLORS = ['#e4572e','#17a398','#7b5ea7','#f2a541','#2e86ab','#c44569','#4d908e','#8d6a9f'];
const CHALLENGES = ['Show your breakfast 🍳','Show your sky right now ☁️','Show your work desk 💻','Show your smile 😊','Show your street 🚶','Show your favourite spot ❤️'];

const SEED = [
  { id:'u2', username:'priya.real', name:'Priya', bio:'Daily moments ✨', color:COLORS[1], initial:'P', pub:true },
  { id:'u3', username:'kiran_07', name:'Kiran', bio:'Cricket + Real life', color:COLORS[2], initial:'K', pub:true },
  { id:'u4', username:'sana.love', name:'Sana', bio:'Reels lover 🎬', color:COLORS[3], initial:'S', pub:true },
  { id:'u5', username:'rohit_kurnool', name:'Rohit', bio:'Kurnool boy', color:COLORS[4], initial:'R', pub:true },
];

export default function App() {
  const [tab, setTab] = useState('home');
  const [me, setMe] = useState({ username:'anesh.hq', name:'Anesh', bio:'Live Real. Share Real. 🏏', color:COLORS[0], initial:'A' });
  const [posts, setPosts] = useState(() => JSON.parse(localStorage.getItem('real_posts') || '[]'));
  const [friends, setFriends] = useState(() => JSON.parse(localStorage.getItem('real_friends') || '["u2"]'));
  const [requests, setRequests] = useState([{ id:'r1', from:'u3' }, { id:'r2', from:'u4' }]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [memDate, setMemDate] = useState('');
  const [mode, setMode] = useState('REAL');
  const [facing, setFacing] = useState('user');
  const [photo, setPhoto] = useState(null);
  const [reelUrl, setReelUrl] = useState(null);
  const [caption, setCaption] = useState('');
  const [comment, setComment] = useState({});
  const [reply, setReply] = useState({});
  const [edit, setEdit] = useState(false);
  const [recLabel, setRecLabel] = useState('');
  const videoRef = useRef(null); const video2Ref = useRef(null);
  const streamRef = useRef(null); const stream2Ref = useRef(null); const recorderRef = useRef(null);

  const challenge = CHALLENGES[new Date().getDate() % CHALLENGES.length];
  const windowEnd = new Date(); windowEnd.setHours(10,10,0,0);
  const reelEnd = new Date(); reelEnd.setHours(14,10,0,0);
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { localStorage.setItem('real_posts', JSON.stringify(posts)); }, [posts]);
  useEffect(() => { localStorage.setItem('real_friends', JSON.stringify(friends)); }, [friends]);

  const timeLeft = (end) => { let s = Math.max(0, Math.floor((end - now) / 1000)); return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`; };
  const lateTag = (p) => { let end = p.type === 'REEL' ? reelEnd : windowEnd; let d = Math.round((new Date(p.createdAt) - end) / 60000); return d > 0 ? <span className="late">{d} min late</span> : null; };

  const startCam = async () => {
    try {
      streamRef.current?.getTracks().forEach(t => t.stop());
      const s = await navigator.mediaDevices.getUserMedia({ video:{ facingMode: facing }, audio: mode === 'REEL' });
      streamRef.current = s; if (videoRef.current) videoRef.current.srcObject = s;
      try { const s2 = await navigator.mediaDevices.getUserMedia({ video:{ facingMode: facing === 'user' ? 'environment' : 'user' } }); stream2Ref.current = s2; if (video2Ref.current) video2Ref.current.srcObject = s2; } catch {}
    } catch { alert('Camera permission ivvu'); }
  };
  const takePhoto = () => {
    const v = videoRef.current; if (!v || !v.videoWidth) return alert('Camera open avvaledu');
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const ctx = c.getContext('2d');
    ctx.drawImage(v, 0, 0, c.width, c.height);
    const v2 = video2Ref.current; if (v2 && v2.videoWidth) { let w = c.width*0.32, h = w*4/3; ctx.drawImage(v2, c.width-w-16, 16, w, h); }
    setPhoto(c.toDataURL('image/jpeg', 0.85)); streamRef.current?.getTracks().forEach(t => t.stop());
  };
  const startReel = () => {
    if (!streamRef.current) return alert('Mundhu Open Camera click chey');
    let chunks = []; const rec = new MediaRecorder(streamRef.current); recorderRef.current = rec;
    rec.ondataavailable = e => chunks.push(e.data);
    rec.onstop = () => { setReelUrl(URL.createObjectURL(new Blob(chunks, { type:'video/webm' }))); streamRef.current?.getTracks().forEach(t => t.stop()); setRecLabel(''); };
    rec.start(); let t = 10; setRecLabel('● REC 10s...');
    let iv = setInterval(() => { t--; setRecLabel(`● REC ${t}s...`); if (t <= 0) { clearInterval(iv); if (rec.state === 'recording') rec.stop(); } }, 1000);
  };
  const postNow = () => {
    const media = mode === 'REAL' ? photo : reelUrl; if (!media) return alert('Mundhu capture chey');
    setPosts([{ id:Date.now(), user:'me', type:mode, media, caption, challenge, createdAt:new Date().toISOString(), reactions:{}, comments:[], myReact:null }, ...posts]);
    setPhoto(null); setReelUrl(null); setCaption(''); setTab('home'); alert(mode + ' Posted! 🎉');
  };
  const react = (id, e) => setPosts(posts.map(p => { if (p.id !== id) return p; let r = { ...(p.reactions||{}) }; let my = p.myReact; if (my === e) { r[e]--; my = null; } else { if (my) r[my]--; r[e] = (r[e]||0)+1; my = e; } return { ...p, reactions:r, myReact:my }; }));
  const doComment = (id) => { const t = comment[id]; if (!t) return; setPosts(posts.map(p => p.id===id ? { ...p, comments:[...(p.comments||[]), { id:Date.now(), user:me.username, text:t, replies:[] }] } : p)); setComment({ ...comment, [id]:'' }); };
  const doReply = (pid, cid) => { const t = reply[cid]; if (!t) return; setPosts(posts.map(p => p.id===pid ? { ...p, comments:p.comments.map(c => c.id===cid ? { ...c, replies:[...c.replies, { user:me.username, text:t }] } : c) } : p)); setReply({ ...reply, [cid]:'' }); };

  const Av = ({ u }) => <div className="av" style={{ background:u.color }}>{u.initial}</div>;
  const PostCard = ({ p }) => { const u = p.user === 'me' ? me : SEED.find(x => x.id === p.user) || me; return (
    <div className="card"><div className="ph"><div className="ph-left"><Av u={u} /><div><b>@{u.username}</b><br /><span className="time">{new Date(p.createdAt).toLocaleString()} • {p.type}</span></div></div>{lateTag(p)}</div>
    {p.type === 'REEL' ? <video className="vid" src={p.media} controls playsInline /> : <img className="pimg" src={p.media} alt="real" />}
    <p><b>Challenge:</b> {p.challenge}</p><p>{p.caption}</p>
    <div className="reacts">{['😍','😂','😮','👍','🔥'].map(e => <button key={e} className={p.myReact===e?'on':''} onClick={() => react(p.id, e)}>{e} {p.reactions?.[e]||0}</button>)}</div>
    {(p.comments||[]).map(c => <div key={c.id} className="cmt"><b>@{c.user}:</b> {c.text}{c.replies.map((r,i) => <div key={i} className="rep">↳ <b>@{r.user}:</b> {r.text}</div>)}<div className="box"><input placeholder="Reply..." value={reply[c.id]||''} onChange={e => setReply({ ...reply, [c.id]:e.target.value })} /><button onClick={() => doReply(p.id, c.id)}>Reply</button></div></div>)}
    <div className="box"><input placeholder="Add comment..." value={comment[p.id]||''} onChange={e => setComment({ ...comment, [p.id]:e.target.value })} /><button onClick={() => doComment(p.id)}>Post</button></div></div>); };

  const myPosts = posts.filter(p => p.user === 'me');
  const memFiltered = memDate ? myPosts.filter(p => p.createdAt.startsWith(memDate)) : myPosts;
  const list = posts.filter(p => filter === 'All' || (filter === 'Photos' && p.type === 'REAL') || (filter === 'Reels' && p.type === 'REEL'));

  return (
    <div className="app"><div className="top"><b>Real</b><span>Live Real. Share Real.</span></div>

      {tab === 'home' && <div><div className="banner">🔔 It's REAL time! Same time for everyone - 10:00 AM<br /><small>⏳ Window: <b>{timeLeft(windowEnd)}</b> left • Late = red tag</small></div>
        <div className="banner" style={{ background:'#1b1b1e', color:'var(--text)', border:'1px solid var(--border)' }}>🎬 It's REAL REELS time! 2:00 PM<br /><small>⏳ <b>{timeLeft(reelEnd)}</b> left • Max 10 sec • No editing</small></div>
        <div className="challenge">📌 Today's Challenge: <b>{challenge}</b></div>
        <div className="filters">{['All','Photos','Reels'].map(f => <button key={f} className={filter===f?'on':''} onClick={() => setFilter(f)}>{f}</button>)}</div>
        {list.length===0 ? <div className="empty">No posts yet.<br />Tap <b style={{color:'#ff3b30'}}>+</b> below!</div> : list.map(p => <PostCard key={p.id} p={p} />)}</div>}

      {tab === 'discover' && <div><h2>🔍 Discover</h2><input placeholder="Search people..." value={search} onChange={e => setSearch(e.target.value)} /><br /><br />
        {SEED.filter(u => u.pub && u.username.toLowerCase().includes(search.toLowerCase())).map(u => <div key={u.id} className="card user-row"><div className="ph-left"><Av u={u} /><div><b>@{u.username}</b><br /><span className="time">{u.name} • {u.bio}</span></div></div>{friends.includes(u.id) ? '✅ Friend' : <button onClick={() => alert('Request sent!')}>+ Add</button>}</div>)}
        <p className="hint">Private accounts hidden</p></div>}

      {tab === 'capture' && <div><h2>📸 Capture - {mode}</h2><div className="toggle"><button className={mode==='REAL'?'on':''} onClick={() => { setMode('REAL'); setPhoto(null); setReelUrl(null); }}>REAL Photo</button><button className={mode==='REEL'?'on':''} onClick={() => { setMode('REEL'); setPhoto(null); setReelUrl(null); }}>REAL REEL</button></div>
        <div className="challenge">Today: {challenge}</div>
        {photo ? <><img className="pimg" src={photo} alt="preview" /><button className="btn sec" onClick={() => setPhoto(null)}>Retake</button><input placeholder="Caption..." value={caption} onChange={e => setCaption(e.target.value)} /><button className="btn" onClick={postNow}>POST {mode} 🚀</button></>
        : reelUrl ? <><video className="vid" src={reelUrl} controls /><button className="btn sec" onClick={() => setReelUrl(null)}>Retake</button><input placeholder="Caption..." value={caption} onChange={e => setCaption(e.target.value)} /><button className="btn" onClick={postNow}>POST REEL 🚀</button></>
        : <><div className="dual"><video ref={videoRef} className="cam" autoPlay playsInline muted /><video ref={video2Ref} autoPlay playsInline muted /></div><p className="rec">{recLabel}</p>
          <div className="row2"><button className="btn sec" onClick={() => setFacing(facing==='user'?'environment':'user')}>🔄 Flip: {facing==='user'?'Front':'Back'}</button><button className="btn sec" onClick={startCam}>📷 Open Camera</button></div>
          {mode==='REAL' ? <><button className="btn" onClick={takePhoto}>📸 Take Dual Photo (Front + Back)</button><p className="hint">Front + Back combined • No filters • No editing</p></> : <><button className="btn" onClick={startReel}>🎬 Record 10 sec Reel</button><p className="hint">Max 10 sec • No editing • Live only</p></>}</>}</div>}

      {tab === 'friends' && <div><h2>👥 Friends ({friends.length})</h2><h3>Requests</h3>{requests.length===0 ? <p className="hint">No pending</p> : requests.map(r => { const u = SEED.find(x => x.id===r.from); return <div key={r.id} className="card user-row"><div className="ph-left"><Av u={u} /><b>@{u.username}</b></div><span><button onClick={() => { setFriends([...friends, r.from]); setRequests(requests.filter(x => x.id!==r.id)); }}>Accept</button> <button className="btn sec" style={{width:'auto'}} onClick={() => setRequests(requests.filter(x => x.id!==r.id))}>Reject</button></span></div>; })}
        <h3>My Friends</h3>{friends.map(fid => { const u = SEED.find(x => x.id===fid); return u ? <div key={fid} className="card user-row"><div className="ph-left"><Av u={u} /><b>@{u.username}</b> • {u.name}</div><span>✅</span></div> : null; })}</div>}

      {tab === 'profile' && <div><div className="card profile"><div className="av big">{me.initial}</div>
        {edit ? <><br /><input value={me.name} onChange={e => setMe({ ...me, name:e.target.value })} /><br /><input value={me.username} onChange={e => setMe({ ...me, username:e.target.value })} /><br /><input value={me.bio} onChange={e => setMe({ ...me, bio:e.target.value })} /><br /><button onClick={() => { setMe({ ...me, initial:me.name[0].toUpperCase() }); setEdit(false); }}>Save</button></>
        : <><h2>@{me.username}</h2><p>{me.name}</p><p>{me.bio}</p><p><b>Friends: {friends.length} • Photos: {myPosts.filter(p=>p.type==='REAL').length} • Reels: {myPosts.filter(p=>p.type==='REEL').length}</b></p><button onClick={() => setEdit(true)}>Edit Profile</button></>}</div>
        <h2>📅 Memories</h2><input type="date" value={memDate} onChange={e => setMemDate(e.target.value)} /><button className="btn sec" onClick={() => setMemDate('')}>Show All</button>
        <div className="grid">{memFiltered.map(m => <div key={m.id} className="mem">{m.type==='REEL' ? <video src={m.media} controls /> : <img src={m.media} alt="mem" />}<small>{new Date(m.createdAt).toLocaleDateString()} • {m.type} {lateTag(m)}</small><p>{m.caption}</p></div>)}</div>{memFiltered.length===0 && <p className="empty">No memories for this date</p>}</div>}

      <div className="bnav">
        <button className={tab==='home'?'on':''} onClick={() => setTab('home')}>🏠<br />Home</button>
        <button className={tab==='discover'?'on':''} onClick={() => setTab('discover')}>🔍<br />Discover</button>
        <button className="plus" onClick={() => setTab('capture')}>+</button>
        <button className={tab==='friends'?'on':''} onClick={() => setTab('friends')}>👥<br />Friends</button>
        <button className={tab==='profile'?'on':''} onClick={() => setTab('profile')}>👤<br />Profile</button>
      </div>
    </div>
  );
                                                   }
