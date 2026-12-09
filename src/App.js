import React, { useState, useEffect, useRef } from 'react';
import './App.css';

const USERS = [
  { id: 'u2', name: 'Priya', username: 'priya.real', bio: 'Daily moments', color: '#17a398', initial: 'P' },
  { id: 'u3', name: 'Kiran', username: 'kiran_07', bio: 'Cricket + Life', color: '#7b5ea7', initial: 'K' },
  { id: 'u4', name: 'Sana', username: 'sana.love', bio: 'Reels lover', color: '#f2a541', initial: 'S' },
  { id: 'u5', name: 'Rohit', username: 'rohit_kurnool', bio: 'Kurnool boy', color: '#2e86ab', initial: 'R' },
];

const CHALLENGES = ['Show your breakfast 🍳', 'Show your sky ☁️', 'Show your desk 💻', 'Show your smile 😊', 'Show your street 🚶'];

export default function App() {
  const [tab, setTab] = useState('home');
  const [me, setMe] = useState({ name: 'Anesh', username: 'anesh.hq', bio: 'Live Real. Share Real.', color: '#e4572e', initial: 'A' });
  const [posts, setPosts] = useState([]);
  const [friends, setFriends] = useState(['u2']);
  const [requests, setRequests] = useState([{ id: 'r1', from: 'u3' }]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [mode, setMode] = useState('REAL');
  const [photo, setPhoto] = useState(null);
  const [reel, setReel] = useState(null);
  const [caption, setCaption] = useState('');
  const [comment, setComment] = useState({});
  const [reply, setReply] = useState({});
  const [memDate, setMemDate] = useState('');
  const [edit, setEdit] = useState(false);
  const [timeLeft, setTimeLeft] = useState(600);
  const videoRef = useRef(null);
  const video2Ref = useRef(null);

  const challenge = CHALLENGES[new Date().getDate() % CHALLENGES.length];

  useEffect(() => {
    const t = setInterval(() => setTimeLeft(p => p > 0 ? p - 1 : 0), 1000);
    return () => clearInterval(t);
  }, []);

  // Camera
  const openCamera = async (front = true) => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: front ? 'user' : 'environment' } });
      videoRef.current.srcObject = s;
      try {
        const s2 = await navigator.mediaDevices.getUserMedia({ video: { facingMode: front ? 'environment' : 'user' } });
        video2Ref.current.srcObject = s2;
      } catch {}
    } catch { alert('Camera permission ivvu'); }
  };

  const takePhoto = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return alert('Open Camera click chey');
    const c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight;
    const ctx = c.getContext('2d');
    ctx.drawImage(v, 0, 0, c.width, c.height);
    const v2 = video2Ref.current;
    if (v2 && v2.videoWidth) {
      const w = c.width * 0.32, h = w * 4 / 3;
      ctx.drawImage(v2, c.width - w - 16, 16, w, h);
    }
    setPhoto(c.toDataURL('image/jpeg', 0.85));
  };

  const recordReel = () => {
    if (!videoRef.current?.srcObject) return alert('Open Camera click chey');
    const rec = new MediaRecorder(videoRef.current.srcObject);
    const chunks = [];
    rec.ondataavailable = e => chunks.push(e.data);
    rec.onstop = () => setReel(URL.createObjectURL(new Blob(chunks, { type: 'video/webm' })));
    rec.start();
    setTimeout(() => { if (rec.state === 'recording') rec.stop(); }, 10000);
    alert('Recording... 10 sec lo auto stop avthundi');
  };

  const postNow = () => {
    const media = mode === 'REAL' ? photo : reel;
    if (!media) return alert('Mundhu capture chey');
    if (timeLeft === 0) return alert('Window closed!');
    setPosts([{ id: Date.now(), user: 'me', type: mode, media, caption, challenge, time: new Date().toLocaleString(), likes: {}, comments: [] }, ...posts]);
    setPhoto(null); setReel(null); setCaption(''); setTab('home');
  };

  // Reactions
  const react = (id, emoji) => {
    setPosts(posts.map(p => p.id === id ? { ...p, likes: { ...p.likes, [emoji]: (p.likes[emoji] || 0) + 1 } } : p));
  };
  const addComment = (id) => {
    if (!comment[id]) return;
    setPosts(posts.map(p => p.id === id ? { ...p, comments: [...p.comments, { id: Date.now(), user: me.username, text: comment[id], replies: [] }] } : p));
    setComment({ ...comment, [id]: '' });
  };
  const addReply = (pid, cid) => {
    if (!reply[cid]) return;
    setPosts(posts.map(p => p.id === pid ? { ...p, comments: p.comments.map(c => c.id === cid ? { ...c, replies: [...c.replies, { user: me.username, text: reply[cid] }] } : c) } : p));
    setReply({ ...reply, [cid]: '' });
  };

  const getUser = (id) => id === 'me' ? me : USERS.find(u => u.id === id);
  const myPosts = posts.filter(p => p.user === 'me');
  const feed = posts.filter(p => filter === 'All' || (filter === 'Photos' && p.type === 'REAL') || (filter === 'Reels' && p.type === 'REEL'));
  const memories = memDate ? myPosts.filter(p => p.time.startsWith(memDate)) : myPosts;
  const mins = `${String(Math.floor(timeLeft / 60)).padStart(2, '0')}:${String(timeLeft % 60).padStart(2, '0')}`;

  const PostCard = ({ p }) => {
    const u = getUser(p.user);
    return (
      <div className="card">
        <div className="head"><div className="user"><span className="av" style={{ background: u.color }}>{u.initial}</span><div><b>@{u.username}</b><div className="muted">{p.time} • {p.type}</div></div></div></div>
        {p.type === 'REEL' ? <video className="media" src={p.media} controls /> : <img className="media" src={p.media} alt="real" />}
        <p><b>{p.challenge}</b></p><p>{p.caption}</p>
        <div className="reacts">{['😍', '😂', '😮', '👍', '🔥'].map(e => <button key={e} onClick={() => react(p.id, e)}>{e} {p.likes[e] || 0}</button>)}</div>
        {p.comments.map(c => <div key={c.id} className="cmt"><b>@{c.user}:</b> {c.text}
          {c.replies.map((r, i) => <div key={i} className="rep">↳ <b>@{r.user}:</b> {r.text}</div>)}
          <div className="box"><input placeholder="Reply..." value={reply[c.id] || ''} onChange={e => setReply({ ...reply, [c.id]: e.target.value })} /><button onClick={() => addReply(p.id, c.id)}>Reply</button></div>
        </div>)}
        <div className="box"><input placeholder="Comment..." value={comment[p.id] || ''} onChange={e => setComment({ ...comment, [p.id]: e.target.value })} /><button onClick={() => addComment(p.id)}>Post</button></div>
      </div>
    );
  };

  return (
    <div className="app">
      <header><b>Real</b><span>Live Real. Share Real.</span></header>

      {tab === 'home' && <>
        <div className="banner">🔔 It's REAL time! Same time for everyone<br />⏳ Window: <b>{mins}</b> left</div>
        <div className="banner dark">🎬 It's REAL REELS time!<br />⏳ <b>{mins}</b> left • Max 10 sec</div>
        <div className="challenge">📌 Today: <b>{challenge}</b></div>
        <div className="filters">{['All', 'Photos', 'Reels'].map(f => <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f}</button>)}</div>
        {feed.length === 0 ? <p className="empty">No posts yet.<br />Tap + to post!</p> : feed.map(p => <PostCard key={p.id} p={p} />)}
      </>}

      {tab === 'discover' && <>
        <h2>🔍 Discover</h2>
        <input placeholder="Search people..." value={search} onChange={e => setSearch(e.target.value)} />
        {USERS.filter(u => u.username.includes(search.toLowerCase())).map(u => (
          <div key={u.id} className="card row"><div className="user"><span className="av" style={{ background: u.color }}>{u.initial}</span><div><b>@{u.username}</b><div className="muted">{u.name} • {u.bio}</div></div></div>
            {friends.includes(u.id) ? '✅' : <button onClick={() => alert('Request sent!')}>+ Add</button>}</div>
        ))}
      </>}

      {tab === 'capture' && <>
        <h2>📸 Capture</h2>
        <div className="toggle"><button className={mode === 'REAL' ? 'on' : ''} onClick={() => setMode('REAL')}>REAL Photo</button><button className={mode === 'REEL' ? 'on' : ''} onClick={() => setMode('REEL')}>REAL Reel</button></div>
        <div className="challenge">Today: {challenge}</div>
        {photo ? <><img className="media" src={photo} alt="preview" /><button className="btn sec" onClick={() => setPhoto(null)}>Retake</button><input placeholder="Caption..." value={caption} onChange={e => setCaption(e.target.value)} /><button className="btn" onClick={postNow}>POST</button></>
        : reel ? <><video className="media" src={reel} controls /><button className="btn sec" onClick={() => setReel(null)}>Retake</button><input placeholder="Caption..." value={caption} onChange={e => setCaption(e.target.value)} /><button className="btn" onClick={postNow}>POST REEL</button></>
        : <><div className="cam-box"><video ref={videoRef} autoPlay playsInline muted className="cam" /><video ref={video2Ref} autoPlay playsInline muted className="cam-small" /></div>
          <button className="btn sec" onClick={() => openCamera(true)}>📷 Open Camera</button>
          {mode === 'REAL' ? <><button className="btn" onClick={takePhoto}>📸 Take Dual Photo</button><p className="hint">Front + Back • No filter • No edit</p></>
          : <><button className="btn" onClick={recordReel}>🎬 Record 10 sec Reel</button><p className="hint">No edit • No filter • Live only</p></>}</>}
      </>}

      {tab === 'friends' && <>
        <h2>👥 Friends ({friends.length})</h2>
        <h3>Requests</h3>
        {requests.length === 0 ? <p className="muted">No requests</p> : requests.map(r => {
          const u = USERS.find(x => x.id === r.from);
          return <div key={r.id} className="card row"><div className="user"><span className="av" style={{ background: u.color }}>{u.initial}</span><b>@{u.username}</b></div><span><button onClick={() => { setFriends([...friends, r.from]); setRequests([]); }}>Accept</button> <button className="sec" onClick={() => setRequests([])}>Reject</button></span></div>;
        })}
        <h3>My Friends</h3>
        {friends.map(id => { const u = USERS.find(x => x.id === id); return u ? <div key={id} className="card row"><div className="user"><span className="av" style={{ background: u.color }}>{u.initial}</span><b>@{u.username}</b></div>✅</div> : null; })}
      </>}

      {tab === 'profile' && <>
        <div className="card center">
          <span className="av big" style={{ background: me.color }}>{me.initial}</span>
          {edit ? <><input value={me.name} onChange={e => setMe({ ...me, name: e.target.value })} /><input value={me.username} onChange={e => setMe({ ...me, username: e.target.value })} /><input value={me.bio} onChange={e => setMe({ ...me, bio: e.target.value })} /><button onClick={() => { setMe({ ...me, initial: me.name[0].toUpperCase() }); setEdit(false); }}>Save</button></>
          : <><h2>@{me.username}</h2><p>{me.name}</p><p className="muted">{me.bio}</p><p><b>Friends: {friends.length} • Posts: {myPosts.length}</b></p><button onClick={() => setEdit(true)}>Edit Profile</button></>}
        </div>
        <h2>📅 Memories</h2>
        <input type="date" value={memDate} onChange={e => setMemDate(e.target.value)} />
        <button className="btn sec" onClick={() => setMemDate('')}>Show All</button>
        <div className="grid">{memories.map(m => <div key={m.id} className="mem">{m.type === 'REEL' ? <video src={m.media} controls /> : <img src={m.media} alt="mem" />}<small>{m.time} • {m.type}</small><p>{m.caption}</p></div>)}</div>
        {memories.length === 0 && <p className="empty">No memories yet</p>}
      </>}

      <nav>
        <button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}>🏠<br />Home</button>
        <button className={tab === 'discover' ? 'on' : ''} onClick={() => setTab('discover')}>🔍<br />Discover</button>
        <button className="plus" onClick={() => setTab('capture')}>+</button>
        <button className={tab === 'friends' ? 'on' : ''} onClick={() => setTab('friends')}>👥<br />Friends</button>
        <button className={tab === 'profile' ? 'on' : ''} onClick={() => setTab('profile')}>👤<br />Profile</button>
      </nav>
    </div>
  );
  }
