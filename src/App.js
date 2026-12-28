import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, collection, addDoc, updateDoc, deleteDoc, onSnapshot, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { getDatabase, ref, push, onValue, off, set, update, remove, get } from 'firebase/database';
import './App.css';

const firebaseConfig = {
  apiKey: "PASTE_API_KEY",
  authDomain: "PASTE_AUTH_DOMAIN",
  projectId: "PASTE_PROJECT_ID",
  storageBucket: "PASTE_STORAGE_BUCKET",
  messagingSenderId: "PASTE_SENDER_ID",
  appId: "PASTE_APP_ID",
  databaseURL: "PASTE_DATABASE_URL"
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const rtdb = getDatabase(app);
const provider = new GoogleAuthProvider();

const COLORS = ['#ffc247','#ff5a8a','#3ad1ff','#3ddc84','#a78bfa','#ff8a3d','#f472b6','#60a5fa'];
const getColor = (name) => COLORS[(name || 'A').charCodeAt(0) % COLORS.length];
// CORRECT — idi pettu
const isVidUrl = (u) => !!u && (u.includes('.mp4') || u.includes('.webm') || u.includes('video') || u.includes('blob:') || u.startsWith('data:video'));
const fmtTime = (ts) => { if(!ts) return ''; try { const d = ts.toDate ? ts.toDate() : new Date(ts); return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
const fmtDate = (ts) => { if(!ts) return ''; try { const d = ts.toDate ? ts.toDate() : new Date(ts); return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); } catch { return ''; } };
const MUSIC_LIST = [{ name: 'All Time Hits' }, { name: 'Telugu Beats' }, { name: 'Hindi Party' }, { name: 'English Pop' }, { name: 'Trending Now' }, { name: 'Chill Vibes' }];

// ===== DUAL MEDIA — Back Pedda + Front Chinna TOP-LEFT Black Border =====
function DualMedia({ item, style }) {
  if (!item) return null;
  const back = item.media || '';
  const front = item.frontMedia || '';
  return (
    <div className="dual bereal-dual" style={style}>
      {isVidUrl(back) ? <video src={back} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={back} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
      {front && (
        <div className="bereal-pip">
          {isVidUrl(front) ? <video src={front} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={front} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
        </div>
      )}
    </div>
  );
}

function Avatar({ user, size, onClick }) {
  const cls = size === 'sm' ? 'av sm' : size === 'lg' ? 'av lg' : 'av';
  const bg = getColor(user?.name || user?.username || 'A');
  return (
    <div className={cls} style={{ background: bg, cursor: onClick ? 'pointer' : 'default' }} onClick={onClick}>
      {user?.photo ? <img src={user.photo} alt="" /> : (user?.name?.[0]?.toUpperCase() || user?.username?.[0]?.toUpperCase() || 'R')}
    </div>
  );
}

// ===== REACTION BAR — 5 okate + Plus + RealMoji FRONT Face Camera =====
function ReactionBar({ item, me, onReact, onRealMoji }) {
  const [showAll, setShowAll] = useState(false);
  const [showCam, setShowCam] = useState(false);
  const [pickEmoji, setPickEmoji] = useState('😍');
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const reactions = item.reactions || {};
  const myReact = reactions[me?.uid]?.emoji || null;
  const TOP_5 = ['❤️','😂','🔥','😮','👍'];
  const ALL = ['❤️','😂','🔥','😮','👍','😍','😢','🫡','😎','🥳','😴','🤔','👏','🙌','💯','😭','😡','🤯'];

  const openCam = async (emoji) => {
    setPickEmoji(emoji); setShowAll(false); setShowCam(true);
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videos = devices.filter(d => d.kind === 'videoinput');
      const frontCam = videos.find(d => /front|selfie|user|facing/i.test(d.label)) || videos[1] || videos[0];
      let s = null;
      if (frontCam?.deviceId) {
        s = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: frontCam.deviceId }, width: { ideal: 720 }, height: { ideal: 720 } }, audio: false });
      } else {
        s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { exact: 'user' }, width: { ideal: 720 }, height: { ideal: 720 } }, audio: false });
      }
      streamRef.current = s;
      setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = s; }, 100);
    } catch (e) { alert('Camera permission ivvu bro'); setShowCam(false); }
  };
  const flipCam = async () => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videos = devices.filter(d => d.kind === 'videoinput');
      const backCam = videos.find(d => /back|rear|environment/i.test(d.label)) || videos[0];
      const s = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: backCam.deviceId } }, audio: false });
      streamRef.current = s;
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch {}
  };
  const closeCam = () => { streamRef.current?.getTracks().forEach(t => t.stop()); setShowCam(false); };
  const capture = () => {
    const v = videoRef.current; if (!v) return;
    const c = document.createElement('canvas'); c.width = 220; c.height = 220;
    const ctx = c.getContext('2d'); ctx.save(); ctx.beginPath(); ctx.arc(110, 110, 110, 0, Math.PI * 2); ctx.clip();
    ctx.translate(220, 0); ctx.scale(-1, 1); ctx.drawImage(v, 0, 0, 220, 220); ctx.restore();
    onRealMoji(item.id, c.toDataURL('image/jpeg', 0.85), pickEmoji); closeCam();
  };

  return (
    <div>
      <div className="realmoji-row">
        {TOP_5.map(e => <button key={e} className="pill" style={{ padding: '8px 13px', fontSize: 18, background: myReact === e ? '#ffc247' : '#1a1a1a' }} onClick={() => onReact(item.id, e)}>{e}</button>)}
        <button className="pill" style={{ padding: '8px 13px', fontSize: 18, background: '#1a1a1a' }} onClick={() => setShowAll(!showAll)}>+</button>
      </div>
      {showAll && (
        <div className="card" style={{ marginTop: 8 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {ALL.map(e => <button key={e} className="pill" style={{ fontSize: 22, padding: '10px 12px', background: myReact === e ? '#ffc247' : '#1a1a1a' }} onClick={() => openCam(e)}>{e}</button>)}
          </div>
          <p className="small" style={{ marginTop: 8 }}>Emoji tap cheste RealMoji camera open avthundi — nee face tho capture chey</p>
        </div>
      )}
      {item.realmojis && Object.keys(item.realmojis).length > 0 && (
        <div className="realmoji-row" style={{ marginTop: 8 }}>
          {Object.entries(item.realmojis).map(([uid, r]) => (
            <div key={uid} className="realmoji-item"><img src={r.photo} alt="" /><span>{r.emoji}</span></div>
          ))}
        </div>
      )}
      {showCam && (
        <div className="realmoji-full">
          <div className="realmoji-top">
            <button onClick={closeCam}>⌄</button><b>RealMoji</b>
            <button onClick={flipCam} style={{ background: '#1a1a1a', border: 'none', color: '#fff', width: 38, height: 38, borderRadius: '50%', fontSize: 18 }}>↻</button>
          </div>
          <p className="realmoji-sub">It's simple, just capture your own representation of the following emoji with a picture</p>
          <p className="small" style={{ color: '#ffc247', marginTop: 8 }}>👆 Phone ni face ki eduruga pettu — Face circle lopala ravali</p>
          <div className="realmoji-circle"><video ref={videoRef} autoPlay playsInline muted /></div>
          <button className="realmoji-shutter" onClick={capture}><span>{pickEmoji}</span></button>
          <button className="realmoji-retake" onClick={closeCam}>Cancel</button>
        </div>
      )}
    </div>
  );
}

// ===== COMMENTS SHEET =====
function CommentsSheet({ item, me, users, onClose, onAddComment, onReply }) {
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const comments = item.comments || [];
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><b>Comments • {comments.length}</b><button className="iconbtn" onClick={onClose}>✕</button></div>
        <div style={{ maxHeight: 320, overflowY: 'auto', marginTop: 10 }}>
          {comments.length === 0 && <p className="small center">Inka comments levu. First nuvve comment chey 🔥</p>}
          {comments.map(c => (
            <div key={c.id} className="nested-item">
              <div className="row" style={{ gap: 8 }}>
                <Avatar user={users[c.uid] || { name: c.name }} size="sm" />
                <div><b style={{ fontSize: 13 }}>{c.name}</b><p style={{ fontSize: 14 }}>{c.text}</p></div>
              </div>
              <button className="reply-btn" onClick={() => setReplyTo(c)}>Reply</button>
              {(c.replies || []).map(r => <div key={r.id} className="nested-reply"><b style={{ fontSize: 12 }}>{r.name}</b><p style={{ fontSize: 13 }}>{r.text}</p></div>)}
              {replyTo?.id === c.id && (
                <div className="row" style={{ margin: '8px 0 0 38px' }}>
                  <input value={text} onChange={e => setText(e.target.value)} placeholder="Reply..." />
                  <button className="pill" onClick={() => { onReply(item.id, c.id, text); setText(''); setReplyTo(null); }}>Send</button>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <input value={text} onChange={e => setText(e.target.value)} placeholder="Add a comment..." onKeyDown={e => e.key === 'Enter' && text.trim() && (onAddComment(item.id, text), setText(''))} />
          <button className="pill" onClick={() => text.trim() && (onAddComment(item.id, text), setText(''))}>Send</button>
        </div>
      </div>
    </div>
  );
}

// ===== POST CARD — Back Pedda + Front Top-Left =====
function PostCard({ post, me, users, onReact, onRealMoji, onOpenComments, onOpenProfile, onPin, onDelete, onShare, onOpenChat }) {
  const [showMenu, setShowMenu] = useState(false);
  const u = users[post.uid] || { name: post.userName || 'User', username: 'user', photo: post.userPhoto };
  const liked = (post.likedBy || []).includes(me?.uid);
  return (
    <div className="post-card">
      <div className="post-head">
        <Avatar user={u} onClick={() => onOpenProfile(post.uid)} />
        <div className="userinfo" onClick={() => onOpenProfile(post.uid)} style={{ cursor: 'pointer' }}>
          <b style={{ fontSize: 15 }}>{u.name}</b>
          <span className="small">@{u.username} • {fmtDate(post.createdAt)} {fmtTime(post.createdAt)} {post.pinned ? '• 📌 Pinned' : ''}</span>
        </div>
        <button className="iconbtn" onClick={() => setShowMenu(!showMenu)}>•••</button>
      </div>
      {showMenu && (
        <div className="card" style={{ marginBottom: 10 }}>
          <button className="pill" style={{ width: '100%', marginBottom: 6 }} onClick={() => { onPin(post.id); setShowMenu(false); }}>{post.pinned ? 'Unpin' : '📌 Pin to Profile'}</button>
          <button className="pill" style={{ width: '100%', marginBottom: 6 }} onClick={() => { onShare(post); setShowMenu(false); }}>↗ Share</button>
          <button className="pill" style={{ width: '100%', marginBottom: 6 }} onClick={() => { onOpenChat(post.uid); setShowMenu(false); }}>💬 Message</button>
          {post.uid === me?.uid && <button className="pill" style={{ width: '100%', background: '#ff3b30' }} onClick={() => { onDelete(post.id); setShowMenu(false); }}>🗑 Delete</button>}
        </div>
      )}
      <DualMedia item={post} style={{ borderRadius: 16, aspectRatio: '1/1', width: '100%' }} />
      {post.caption && <p style={{ marginTop: 10, fontSize: 15 }}>{post.caption}</p>}
      <div className="actions">
        <button className="act" onClick={() => onReact(post.id, '❤️')}>{liked ? '❤️' : '🤍'}</button>
        <button className="act" onClick={() => onOpenComments(post)}>💬</button>
        <button className="act" onClick={() => onShare(post)}>↗</button>
        <span style={{ marginLeft: 'auto', fontSize: 12, color: '#aaa', alignSelf: 'center' }}>📷 Captured Live</span>
      </div>
      <p className="post-stats"><b>{post.likes || 0} likes</b> • {(post.comments || []).length} comments</p>
      <ReactionBar item={post} me={me} onReact={onReact} onRealMoji={onRealMoji} />
    </div>
  );
}

// ===== STORY VIEWER — Back Pedda + Front Top-Left + RealMoji =====
function StoryViewer({ stories, startIdx, me, users, onClose, onReplyStory, onRealMojiStory }) {
  const [idx, setIdx] = useState(startIdx || 0);
  const [progress, setProgress] = useState(0);
  const [showRealMoji, setShowRealMoji] = useState(false);
  useEffect(() => { setProgress(0); const t = setInterval(() => setProgress(p => { if (p >= 100) { clearInterval(t); return 100; } return p + 2; }), 100); return () => clearInterval(t); }, [idx]);
  useEffect(() => { if (progress >= 100) { if (idx < stories.length - 1) setIdx(idx + 1); else onClose(); } }, [progress]);
  if (!stories[idx]) return null;
  const cur = stories[idx];
  const u = users[cur.uid] || { name: cur.userName || 'User', photo: cur.userPhoto };
  const isVid = isVidUrl(cur.media);
  return (
    <div className="story-viewer">
      <div className="progress">{stories.map((_, i) => <i key={i}><b style={{ width: i < idx ? '100%' : i === idx ? `${progress}%` : '0%' }} /></i>)}</div>
      <div className="row-between" style={{ padding: '0 14px' }}>
        <div className="row"><Avatar user={u} size="sm" /><b>{u.name}</b><span className="small">{fmtTime(cur.createdAt)}</span></div>
        <button className="iconbtn" onClick={onClose}>✕</button>
      </div>
      <div style={{ flex: 1, position: 'relative', marginTop: 10, borderRadius: 16, overflow: 'hidden', background: '#111' }} onClick={(e) => { const x = e.clientX / window.innerWidth; if (x < 0.3) setIdx(Math.max(0, idx - 1)); else if (x > 0.7) setIdx(Math.min(stories.length - 1, idx + 1)); }}>
        {isVid ? <video src={cur.media} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={cur.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
        {cur.frontMedia && <div style={{ position: 'absolute', top: 12, left: 12, width: 96, height: 128, borderRadius: 16, overflow: 'hidden', border: '2.5px solid #000', boxShadow: '0 8px 24px rgba(0,0,0,.6)', zIndex: 5 }}><img src={cur.frontMedia} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div>}
        {cur.caption && <p style={{ position: 'absolute', bottom: 12, left: 12, right: 12, textShadow: '0 1px 4px #000' }}>{cur.caption}</p>}
        {cur.realmojis && Object.keys(cur.realmojis).length > 0 && (
          <div style={{ position: 'absolute', bottom: 44, left: 12, display: 'flex', gap: 6 }}>
            {Object.values(cur.realmojis).map((r, i) => <div key={i} className="realmoji-item"><img src={r.photo} alt="" /><span>{r.emoji}</span></div>)}
          </div>
        )}
      </div>
      <div className="row" style={{ padding: 14 }}>
        <button className="pill" style={{ fontSize: 20 }} onClick={() => setShowRealMoji(true)}>😍</button>
        <input id="storyReply" placeholder="Reply to story..." onKeyDown={e => { if (e.key === 'Enter' && e.target.value.trim()) { onReplyStory(cur.uid, e.target.value); e.target.value = ''; } }} />
        <button className="pill" onClick={() => { const el = document.getElementById('storyReply'); if (el.value.trim()) { onReplyStory(cur.uid, el.value); el.value = ''; } }}>Send</button>
      </div>
      {showRealMoji && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 300 }}>
          <ReactionBar item={cur} me={me} onReact={() => {}} onRealMoji={(id, photo, emoji) => { onRealMojiStory && onRealMojiStory(cur.id, photo, emoji); setShowRealMoji(false); }} />
        </div>
      )}
    </div>
  );
}

// ===== HOME TAB =====
function HomeTab({ posts, stories, me, users, todayCount, onReact, onRealMoji, onRealMojiStory, onOpenComments, onOpenProfile, onPin, onDelete, onShare, onOpenChat, onAddComment, onReply, onTab }) {
  const [filter, setFilter] = useState('friends');
  const [showComments, setShowComments] = useState(null);
  const [showStory, setShowStory] = useState(-1);
  const myStories = stories.filter(s => s.uid === me?.uid);
  const friendStories = stories.filter(s => s.uid !== me?.uid);
  const visible = posts;
  const allStories = [...myStories, ...friendStories];
  return (
    <div>
      <div className="stories">
        <div className="story-item" onClick={() => onTab('capture')}>
          <div className="ring" style={{ background: '#333', position: 'relative' }}>
            <Avatar user={me} />
            <span className="story-plus">+</span>
          </div>
          <span>Your Story</span>
        </div>
        {allStories.map((s, i) => {
          const u = users[s.uid] || { name: s.userName };
          return (
            <div key={s.id} className="story-item" onClick={() => setShowStory(i)}>
              <div className="ring"><Avatar user={u} /></div>
              <span>{s.uid === me?.uid ? 'You' : u.name?.split(' ')[0]}</span>
            </div>
          );
        })}
      </div>
      <div className="card" style={{ margin: '0 14px 12px' }}>
        <b>{todayCount > 0 ? `Today ${todayCount} moment${todayCount > 1 ? 's' : ''} ✅` : 'Time to be RAWLY! 📷'}</b>
        <p className="small" style={{ marginTop: 4 }}>{todayCount > 0 ? 'Nee today moments anni kanipisthunnai kindha' : 'Capture your real moment — front + back same time'}</p>
        <button className="pill" style={{ marginTop: 10, background: '#ffc247', color: '#111', width: '100%' }} onClick={() => onTab('capture')}>📷 Capture Now</button>
      </div>
      <div className="seg2">
        <button className={filter === 'friends' ? 'on' : ''} onClick={() => setFilter('friends')}>My Friends</button>
        <button className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>Discovery</button>
      </div>
      {visible.length === 0 && <p className="center small">Inka posts levu. First post nuvve pettu 🔥</p>}
      {visible.map(p => <PostCard key={p.id} post={p} me={me} users={users} onReact={onReact} onRealMoji={onRealMoji} onOpenComments={() => setShowComments(p)} onOpenProfile={onOpenProfile} onPin={onPin} onDelete={onDelete} onShare={onShare} onOpenChat={onOpenChat} />)}
      {showComments && <CommentsSheet item={showComments} me={me} users={users} onClose={() => setShowComments(null)} onAddComment={onAddComment} onReply={onReply} />}
      {showStory >= 0 && <StoryViewer stories={allStories} startIdx={showStory} me={me} users={users} onClose={() => setShowStory(-1)} onReplyStory={(uid, txt) => onOpenChat(uid, txt)} onRealMojiStory={onRealMojiStory} />}
    </div>
  );
}

// ===== CAPTURE TAB — Back Pedda + Front Top-Left (Photo + Story) =====
function CaptureTab({ me, onPost, onStory }) {
  const [dual, setDual] = useState(true);
  const [mode, setMode] = useState('post');
  const [caption, setCaption] = useState('');
  const [preview, setPreview] = useState(null);
  const [frontPreview, setFrontPreview] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [ready, setReady] = useState(false);
  const backRef = useRef(null);
  const frontRef = useRef(null);
  const streamBack = useRef(null);
  const streamFront = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const back = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1080 }, height: { ideal: 1080 } }, audio: false });
        if (!cancelled) { streamBack.current = back; if (backRef.current) backRef.current.srcObject = back; }
      } catch { const back2 = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); if (!cancelled) { streamBack.current = back2; if (backRef.current) backRef.current.srcObject = back2; } }
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const vids = devices.filter(d => d.kind === 'videoinput');
        const frontCam = vids.find(d => /front|selfie|user|facing/i.test(d.label)) || vids[1] || vids[0];
        let front = null;
        if (frontCam?.deviceId) front = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: frontCam.deviceId }, width: { ideal: 480 }, height: { ideal: 640 } }, audio: false });
        else front = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { exact: 'user' } }, audio: false });
        if (!cancelled) { streamFront.current = front; if (frontRef.current) frontRef.current.srcObject = front; }
      } catch {}
      setReady(true);
    })();
    return () => { cancelled = true; streamBack.current?.getTracks().forEach(t => t.stop()); streamFront.current?.getTracks().forEach(t => t.stop()); };
  }, []);

  const shoot = (withCountdown = false) => {
    const take = () => {
      const bc = document.createElement('canvas'); const bv = backRef.current; bc.width = bv.videoWidth || 1080; bc.height = bv.videoHeight || 1080;
      const bctx = bc.getContext('2d'); bctx.drawImage(bv, 0, 0, bc.width, bc.height);
      let fUrl = '';
      if (dual && frontRef.current && frontRef.current.videoWidth > 0) {
        const fc = document.createElement('canvas'); fc.width = 360; fc.height = 480;
        const fctx = fc.getContext('2d'); fctx.save(); fctx.translate(360, 0); fctx.scale(-1, 1); fctx.drawImage(frontRef.current, 0, 0, 360, 480); fctx.restore();
        fUrl = fc.toDataURL('image/jpeg', 0.85);
      }
      setPreview(bc.toDataURL('image/jpeg', 0.9)); setFrontPreview(fUrl);
    };
    if (withCountdown) { setCountdown(3); const t = setInterval(() => setCountdown(c => { if (c <= 1) { clearInterval(t); take(); return 0; } return c - 1; }), 1000); } else take();
  };

  const pickFile = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader(); r.onload = () => { setPreview(r.result); if (dual) setFrontPreview(''); }; r.readAsDataURL(f);
  };

  const publish = async () => {
    if (!preview) return;
    if (mode === 'post') await onPost(preview, frontPreview, caption, false, null);
    else await onStory(preview, frontPreview, caption);
    setPreview(null); setFrontPreview(null); setCaption('');
  };

  return (
    <div style={{ padding: 12 }}>
      {!preview ? (
        <div>
          <div className="capture-box">
            <video ref={backRef} autoPlay playsInline muted className="capture-back" />
            {dual && (
              <div className="capture-pip">
                <video ref={frontRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
              </div>
            )}
            {countdown > 0 && <div className="count">{countdown}</div>}
            {!ready && <div className="small center" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>Camera loading...</div>}
          </div>
          <div className="row-between" style={{ marginTop: 12 }}>
            <button className="pill" onClick={() => setDual(!dual)}>{dual ? 'Dual ON ✅' : 'Dual OFF'}</button>
            <button className="pill" onClick={() => setMode(mode === 'post' ? 'story' : 'post')}>{mode === 'post' ? '📷 Post Mode' : '○ Story Mode'}</button>
          </div>
          <div className="row" style={{ justifyContent: 'center', gap: 16, marginTop: 16 }}>
            <button className="iconbtn" onClick={() => fileRef.current.click()} style={{ fontSize: 22 }}>🖼️</button>
            <button className="shutter" onClick={() => shoot(false)} />
            <button className="iconbtn" onClick={() => shoot(true)} style={{ fontSize: 22 }}>⏱️</button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickFile} />
          <p className="small center" style={{ marginTop: 10 }}>Back = pedda photo • Front = top-left chinna photo — same time capture</p>
        </div>
      ) : (
        <div>
          <DualMedia item={{ media: preview, frontMedia: frontPreview }} style={{ aspectRatio: '1/1', width: '100%' }} />
          <input value={caption} onChange={e => setCaption(e.target.value)} placeholder="Caption rayi..." style={{ marginTop: 12 }} />
          <div className="row" style={{ marginTop: 10 }}>
            <button className="pill" style={{ flex: 1, background: '#333' }} onClick={() => { setPreview(null); setFrontPreview(null); }}>Retake</button>
            <button className="pill" style={{ flex: 1, background: '#ffc247', color: '#111' }} onClick={publish}>{mode === 'post' ? 'Post 📷' : 'Share Story ○'}</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ===== CLIPS TAB — Front baked into video =====
function ClipsTab({ posts, me, users, onPost, onReact, onRealMoji, onOpenComments, onOpenProfile, onShare, onOpenChat, onAddComment, onReply }) {
  const [recording, setRecording] = useState(false);
  const [preview, setPreview] = useState(null);
  const [frontPreview, setFrontPreview] = useState(null);
  const [caption, setCaption] = useState('');
  const [dual, setDual] = useState(true);
  const [showComments, setShowComments] = useState(null);
  const [music, setMusic] = useState(MUSIC_LIST[0].name);
  const backRef = useRef(null);
  const frontRef = useRef(null);
  const streamBack = useRef(null);
  const streamFront = useRef(null);
  const recorderRef = useRef(null);
  const rafRef = useRef(null);
  const chunksRef = useRef([]);
  const canvasRef = useRef(document.createElement('canvas'));
  const fileRef = useRef(null);
  const clips = posts.filter(p => p.isVid);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try { const b = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 720 }, height: { ideal: 1280 } }, audio: true }); if (!cancelled) { streamBack.current = b; if (backRef.current) backRef.current.srcObject = b; } } catch {}
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const vids = devices.filter(d => d.kind === 'videoinput');
        const frontCam = vids.find(d => /front|selfie|user|facing/i.test(d.label)) || vids[1] || vids[0];
        let f = null;
        if (frontCam?.deviceId) f = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: frontCam.deviceId }, width: { ideal: 360 }, height: { ideal: 480 } }, audio: false });
        else f = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { exact: 'user' } }, audio: false });
        if (!cancelled) { streamFront.current = f; if (frontRef.current) frontRef.current.srcObject = f; }
      } catch {}
    })();
    return () => { cancelled = true; streamBack.current?.getTracks().forEach(t => t.stop()); streamFront.current?.getTracks().forEach(t => t.stop()); };
  }, []);

  const startRec = () => {
    const canvas = canvasRef.current; const ctx = canvas.getContext('2d');
    canvas.width = 720; canvas.height = 1280;
    chunksRef.current = [];
    const draw = () => {
      if (!backRef.current) return;
      ctx.drawImage(backRef.current, 0, 0, canvas.width, canvas.height);
      if (dual && frontRef.current && frontRef.current.videoWidth > 0) {
        const pw = 210, ph = 280, px = 18, py = 18;
        ctx.save(); ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 16); ctx.clip();
        ctx.save(); ctx.translate(px + pw, py); ctx.scale(-1, 1); ctx.drawImage(frontRef.current, 0, 0, pw, ph); ctx.restore();
        ctx.restore();
        ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 16); ctx.stroke();
      }
      rafRef.current = requestAnimationFrame(draw);
    };
    draw();
    const stream = canvas.captureStream(30);
    const audioTrack = streamBack.current?.getAudioTracks()[0]; if (audioTrack) stream.addTrack(audioTrack);
    const rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9,opus' });
    rec.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
    rec.onstop = () => { const blob = new Blob(chunksRef.current, { type: 'video/webm' }); setPreview(URL.createObjectURL(blob)); };
    rec.start(200); recorderRef.current = rec; setRecording(true);
    setTimeout(() => { if (recorderRef.current?.state === 'recording') stopRec(); }, 15000);
  };
  const stopRec = () => { cancelAnimationFrame(rafRef.current); recorderRef.current?.stop(); setRecording(false); };
  const pickVideo = (e) => { const f = e.target.files[0]; if (f) setPreview(URL.createObjectURL(f)); };
  const publish = async () => { if (!preview) return; await onPost(preview, frontPreview, caption, true, music); setPreview(null); setFrontPreview(null); setCaption(''); };

  return (
    <div>
      {!preview ? (
        <div style={{ padding: 12 }}>
          <div className="capture-box" style={{ aspectRatio: '9/16', maxHeight: 520 }}>
            <video ref={backRef} autoPlay playsInline muted className="capture-back" />
            {dual && <div className="capture-pip"><video ref={frontRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} /></div>}
            {recording && <div className="rec-dot">● REC</div>}
          </div>
          <div className="row-between" style={{ marginTop: 12 }}>
            <button className="pill" onClick={() => setDual(!dual)}>{dual ? 'Dual ON ✅' : 'Dual OFF'}</button>
            <select value={music} onChange={e => setMusic(e.target.value)} style={{ flex: 1, marginLeft: 8 }}><option value="">No Music</option>{MUSIC_LIST.map(m => <option key={m.name} value={m.name}>🎵 {m.name}</option>)}</select>
          </div>
          <div className="row" style={{ justifyContent: 'center', gap: 16, marginTop: 14 }}>
            <button className="iconbtn" onClick={() => fileRef.current.click()} style={{ fontSize: 22 }}>🖼️</button>
            <button className="shutter" style={{ background: recording ? '#ff3b30' : '#ffc247' }} onClick={() => recording ? stopRec() : startRec()} />
            <span className="small">{recording ? 'Tap to Stop' : 'Tap to Record (max 15s)'}</span>
          </div>
          <input ref={fileRef} type="file" accept="video/*" hidden onChange={pickVideo} />
          <p className="small center" style={{ marginTop: 8 }}>Front video back video lone kalisipothundi — feed lo BeReal laaga kanipisthundi</p>
        </div>
      ) : (
        <div style={{ padding: 12 }}>
          <video src={preview} controls autoPlay loop playsInline style={{ width: '100%', aspectRatio: '9/16', objectFit: 'cover', borderRadius: 16, background: '#000' }} />
          <input value={caption} onChange={e => setCaption(e.target.value)} placeholder="Clip caption..." style={{ marginTop: 10 }} />
          <div className="row" style={{ marginTop: 10 }}>
            <button className="pill" style={{ flex: 1, background: '#333' }} onClick={() => setPreview(null)}>Retake</button>
            <button className="pill" style={{ flex: 1, background: '#ffc247', color: '#111' }} onClick={publish}>Post Clip 🎬</button>
          </div>
        </div>
      )}
      <div style={{ marginTop: 10 }}>
        {clips.length === 0 && <p className="center small">Inka clips levu</p>}
        {clips.map(p => <PostCard key={p.id} post={p} me={me} users={users} onReact={onReact} onRealMoji={onRealMoji} onOpenComments={() => setShowComments(p)} onOpenProfile={onOpenProfile} onPin={() => {}} onDelete={() => {}} onShare={onShare} onOpenChat={onOpenChat} />)}
      </div>
      {showComments && <CommentsSheet item={showComments} me={me} users={users} onClose={() => setShowComments(null)} onAddComment={onAddComment} onReply={onReply} />}
    </div>
  );
}

// ===== FRIENDS TAB =====
function FriendsTab({ me, users, friends, requests, sent, onSendRequest, onAccept, onReject, onCancel, onRemove, onOpenProfile, onOpenChat }) {
  const [q, setQ] = useState('');
  const [fTab, setFTab] = useState('suggest');
  const others = Object.values(users).filter(u => u.uid !== me?.uid && u.name.toLowerCase().includes(q.toLowerCase()));
  const sug = others.filter(u => !friends.includes(u.uid) && !sent.includes(u.uid) && !requests.find(r => r.from === u.uid));
  const myFriends = others.filter(u => friends.includes(u.uid));
  return (
    <div style={{ padding: 12 }}>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search friends..." />
      <div className="seg2" style={{ marginTop: 12 }}>
        <button className={fTab === 'suggest' ? 'on' : ''} onClick={() => setFTab('suggest')}>Suggested</button>
        <button className={fTab === 'friends' ? 'on' : ''} onClick={() => setFTab('friends')}>Friends • {friends.length}</button>
        <button className={fTab === 'requests' ? 'on' : ''} onClick={() => setFTab('requests')}>Requests • {requests.length}</button>
      </div>
      {fTab === 'requests' && (
        <div>
          {requests.length === 0 && <p className="small center">No requests</p>}
          {requests.map(r => {
            const u = users[r.from] || { name: 'User' };
            return (
              <div key={r.id} className="friend-row">
                <Avatar user={u} onClick={() => onOpenProfile(u.uid)} />
                <div className="friend-info"><b>{u.name}</b><span className="small">@{u.username}</span></div>
                <button className="pill" style={{ background: '#ffc247', color: '#111' }} onClick={() => onAccept(r)}>Accept</button>
                <button className="pill" style={{ background: '#333' }} onClick={() => onReject(r)}>Decline</button>
              </div>
            );
          })}
        </div>
      )}
      {fTab === 'friends' && (
        <div>
          {myFriends.length === 0 && <p className="small center">Inka friends levu. Suggested lo add chey 👋</p>}
          {myFriends.map(u => (
            <div key={u.uid} className="friend-row">
              <Avatar user={u} onClick={() => onOpenProfile(u.uid)} />
              <div className="friend-info" onClick={() => onOpenProfile(u.uid)} style={{ cursor: 'pointer' }}><b>{u.name}</b><span className="small">@{u.username}</span></div>
              <button className="pill" onClick={() => onOpenChat(u.uid)}>💬</button>
              <button className="pill" style={{ background: '#333' }} onClick={() => onRemove(u.uid)}>Remove</button>
            </div>
          ))}
        </div>
      )}
      {fTab === 'suggest' && (
        <div>
          {sug.length === 0 && <p className="small center">Suggest cheyadaniki evaru leru</p>}
          {sug.map(u => (
            <div key={u.uid} className="friend-row">
              <Avatar user={u} onClick={() => onOpenProfile(u.uid)} />
              <div className="friend-info" onClick={() => onOpenProfile(u.uid)} style={{ cursor: 'pointer' }}><b>{u.name}</b><span className="small">@{u.username}</span></div>
              <button className="pill" style={{ background: '#ffc247', color: '#111' }} onClick={() => onSendRequest(u.uid)}>Add +</button>
            </div>
          ))}
          {sent.length > 0 && <p className="small center" style={{ marginTop: 10 }}>Sent requests: {sent.length} pending...</p>}
        </div>
      )}
    </div>
  );
}

// ===== CHAT TAB =====
function ChatTab({ chats, me, users, chatWith, onOpenChat, onBack, onSendReaction }) {
  const [text, setText] = useState('');
  const [msgs, setMsgs] = useState([]);
  const [reactingTo, setReactingTo] = useState(null);
  const scrollRef = useRef(null);
  const otherUid = chatWith;
  const other = users[otherUid] || { name: 'User' };
  const chatId = me && otherUid ? [me.uid, otherUid].sort().join('_') : null;

  useEffect(() => {
    if (!chatId) return;
    const mref = ref(rtdb, `chats/${chatId}/messages`);
    const un = onValue(mref, snap => {
      const v = snap.val() || {};
      setMsgs(Object.entries(v).map(([id, m]) => ({ id, ...m })).sort((a, b) => a.createdAt - b.createdAt));
    });
    return () => off(mref);
  }, [chatId]);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }); }, [msgs]);

  const send = async () => {
    if (!text.trim() || !chatId) return;
    await push(ref(rtdb, `chats/${chatId}/messages`), { text: text.trim(), sender: me.uid, senderName: me.name, createdAt: Date.now(), reactions: {} });
    await update(ref(rtdb, `chats/${chatId}`), { lastMessage: text.trim(), lastAt: Date.now() });
    setText('');
  };

  const react = async (msgId, emoji) => {
    await update(ref(rtdb, `chats/${chatId}/messages/${msgId}/reactions`), { [me.uid]: emoji });
    setReactingTo(null);
  };

  if (!chatWith) {
    return (
      <div style={{ padding: 12 }}>
        <h3 style={{ marginBottom: 12 }}>Messages</h3>
        {chats.length === 0 && <p className="small center">Inka chats levu. Friends nundi message chey 💬</p>}
        {chats.map(c => {
          const otherId = (c.members || []).find(m => m !== me?.uid);
          const u = users[otherId] || { name: 'User' };
          return (
            <div key={c.id} className="chat-row" onClick={() => onOpenChat(otherId)}>
              <Avatar user={u} />
              <div className="friend-info"><b>{u.name}</b><span className="small">{c.lastMessage || 'Start chatting...'}</span></div>
              <span className="small">{c.lastAt ? fmtTime(c.lastAt) : ''}</span>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="chat-full">
      <div className="chat-head">
        <button className="iconbtn" onClick={onBack}>←</button>
        <Avatar user={other} size="sm" />
        <b>{other.name}</b>
        <span style={{ marginLeft: 'auto', fontSize: 20, color: '#3ddc84' }}>●</span>
      </div>
      <div ref={scrollRef} className="chat-msgs">
        {msgs.length === 0 && <p className="small center">Say hi 👋 — Be Real!</p>}
        {msgs.map(m => {
          const mine = m.sender === me.uid;
          return (
            <div key={m.id} className={`msg ${mine ? 'mine' : ''}`} onDoubleClick={() => setReactingTo(m.id)}>
              <div className="msg-bubble">
                <p>{m.text}</p>
                <span className="small" style={{ color: mine ? 'rgba(0,0,0,.6)' : '#aaa' }}>{fmtTime(m.createdAt)}</span>
              </div>
              {m.reactions && Object.keys(m.reactions).length > 0 && <div className="msg-reacts">{Object.values(m.reactions).join(' ')}</div>}
              {reactingTo === m.id && (
                <div className="msg-react-picker">
                  {['❤️','😂','🔥','😮','👍','😍'].map(e => <button key={e} onClick={() => react(m.id, e)}>{e}</button>)}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="small center" style={{ padding: '0 12px 4px', color: '#777' }}>Double-tap message to react</p>
      <div className="chat-input">
        <input value={text} onChange={e => setText(e.target.value)} placeholder="Message..." onKeyDown={e => e.key === 'Enter' && send()} />
        <button className="pill" style={{ background: '#ffc247', color: '#111' }} onClick={send}>Send ↗</button>
      </div>
    </div>
  );
}

// ===== PROFILE TAB =====
function ProfileTab({ profileUser, me, users, posts, friends, onOpenChat, onSendRequest, onAccept, onReject, onCancel, onRemove, onOpenComments, onReact, onRealMoji, onAddComment, onReply, onShare, onPin, onDelete, onBack, onEdit, requests, sent }) {
  const [showComments, setShowComments] = useState(null);
  const [showRecap, setShowRecap] = useState(false);
  const u = profileUser || me;
  if (!u) return <p className="center">Loading...</p>;
  const isMe = u.uid === me?.uid;
  const isFriend = friends.includes(u.uid);
  const hasReq = requests.find(r => r.from === u.uid);
  const sentReq = sent.includes(u.uid);
  const myPosts = posts.filter(p => p.uid === u.uid);
  const pinned = myPosts.filter(p => p.pinned);
  const normal = myPosts.filter(p => !p.pinned);

  return (
    <div>
      <div className="profile-head">
        {!isMe && <button className="iconbtn" onClick={onBack} style={{ position: 'absolute', top: 12, left: 12 }}>←</button>}
        <Avatar user={u} size="lg" />
        <h2>{u.name}</h2>
        <p className="small">@{u.username}</p>
        <p style={{ marginTop: 8 }}>{u.bio || ''}</p>
        <div className="profile-stats">
          <div><b>{myPosts.length}</b><span>Posts</span></div>
          <div><b>{friends.length}</b><span>Friends</span></div>
          <div><b>{myPosts.reduce((s, p) => s + (p.likes || 0), 0)}</b><span>Likes</span></div>
        </div>
        {isMe ? (
          <div className="row" style={{ marginTop: 12 }}>
            <button className="pill" style={{ flex: 1 }} onClick={onEdit}>✏️ Edit Profile</button>
            <button className="pill" style={{ flex: 1, background: '#ffc247', color: '#111' }} onClick={() => setShowRecap(true)}>🎬 My Recap</button>
          </div>
        ) : (
          <div className="row" style={{ marginTop: 12 }}>
            {isFriend ? (
              <>
                <button className="pill" style={{ flex: 1, background: '#ffc247', color: '#111' }} onClick={() => onOpenChat(u.uid)}>💬 Message</button>
                <button className="pill" style={{ flex: 1, background: '#333' }} onClick={() => onRemove(u.uid)}>Remove</button>
              </>
            ) : hasReq ? (
              <button className="pill" style={{ flex: 1, background: '#ffc247', color: '#111' }} onClick={() => onAccept(hasReq)}>Accept ✅</button>
            ) : sentReq ? (
              <button className="pill" style={{ flex: 1, background: '#333' }} onClick={() => onCancel(u.uid)}>Cancel Request</button>
            ) : (
              <button className="pill" style={{ flex: 1, background: '#ffc247', color: '#111' }} onClick={() => onSendRequest(u.uid)}>Add Friend +</button>
            )}
          </div>
        )}
      </div>
      {pinned.length > 0 && (
        <div style={{ padding: '0 12px' }}>
          <b>📌 Pinned</b>
          <div className="grid3" style={{ marginTop: 8 }}>
            {pinned.map(p => <div key={p.id} className="grid-item"><DualMedia item={p} style={{ width: '100%', height: '100%' }} /></div>)}
          </div>
        </div>
      )}
      <div style={{ padding: '12px 12px 0' }}><b>{isMe ? 'Your Moments' : `${u.name.split(' ')[0]}'s Moments`}</b></div>
      {myPosts.length === 0 && <p className="small center">Inka posts levu</p>}
      {myPosts.map(p => <PostCard key={p.id} post={p} me={me} users={users} onReact={onReact} onRealMoji={onRealMoji} onOpenComments={() => setShowComments(p)} onOpenProfile={() => {}} onPin={onPin} onDelete={onDelete} onShare={onShare} onOpenChat={onOpenChat} />)}
      {showComments && <CommentsSheet item={showComments} me={me} users={users} onClose={() => setShowComments(null)} onAddComment={onAddComment} onReply={onReply} />}
      {showRecap && <RecapModal me={me} posts={myPosts} onClose={() => setShowRecap(false)} />}
    </div>
  );
}

// ===== RECAP MODAL =====
function RecapModal({ me, posts, onClose }) {
  const [idx, setIdx] = useState(0);
  if (!posts.length) return <div className="backdrop" onClick={onClose}><div className="card center" style={{ margin: 20 }}>Inka posts levu — recap kosam konni posts pettu 📷<button className="pill" style={{ marginTop: 10 }} onClick={onClose}>Close</button></div></div>;
  const cur = posts[Math.min(idx, posts.length - 1)];
  return (
    <div className="backdrop" onClick={onClose}>
      <div style={{ width: '100%', maxWidth: 400, background: '#111', borderRadius: 20, overflow: 'hidden', margin: 12 }} onClick={e => e.stopPropagation()}>
        <div className="row-between" style={{ padding: 12 }}><b>🎬 {me.name} — Recap • {posts.length} moments</b><button className="iconbtn" onClick={onClose}>✕</button></div>
        <DualMedia item={cur} style={{ width: '100%', aspectRatio: '1/1' }} />
        <div style={{ padding: 12 }}>
          <p>{cur.caption || 'Real moment ✨'}</p>
          <p className="small">{fmtDate(cur.createdAt)}</p>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="pill" style={{ flex: 1 }} disabled={idx === 0} onClick={() => setIdx(idx - 1)}>← Prev</button>
            <button className="pill" style={{ flex: 1, background: '#ffc247', color: '#111' }} disabled={idx >= posts.length - 1} onClick={() => setIdx(idx + 1)}>Next →</button>
          </div>
          <p className="small center" style={{ marginTop: 8 }}>{idx + 1} / {posts.length}</p>
        </div>
      </div>
    </div>
  );
}

// ===== SHARE SHEET =====
function ShareSheet({ item, me, users, friends, onClose, onShareToChat }) {
  const [sentTo, setSentTo] = useState(null);
  if (!item) return null;
  const copyLink = () => { const link = `${window.location.origin}/post/${item.id}`; navigator.clipboard?.writeText(link); setSentTo('link'); };
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><b>Share</b><button className="iconbtn" onClick={onClose}>✕</button></div>
        <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
          <button className="pill" onClick={copyLink}>🔗 {sentTo === 'link' ? 'Copied ✅' : 'Copy Link'}</button>
          <button className="pill" onClick={() => { const t = `https://wa.me/?text=${encodeURIComponent('Check this RAWLY moment 🔥 ' + window.location.origin)}`; window.open(t, '_blank'); }}>💚 WhatsApp</button>
          <button className="pill" onClick={() => { const t = `https://instagram.com`; window.open(t, '_blank'); }}>📸 Instagram</button>
        </div>
        <b style={{ display: 'block', marginTop: 16 }}>Send to Friend</b>
        {friends.length === 0 && <p className="small">Friends leru — mundu friends add chey</p>}
        {friends.map(fid => {
          const u = users[fid]; if (!u) return null;
          return (
            <div key={fid} className="friend-row">
              <Avatar user={u} size="sm" />
              <div className="friend-info"><b>{u.name}</b></div>
              <button className="pill" style={{ background: sentTo === fid ? '#3ddc84' : '#ffc247', color: '#111' }} onClick={() => { onShareToChat(fid, `Shared a moment 🔥 Check it!`); setSentTo(fid); }}>{sentTo === fid ? 'Sent ✅' : 'Send'}</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ===== SETTINGS + EDIT PROFILE SHEET =====
function SettingsSheet({ me, notif, setNotif, onLogout, onClose, onEditProfile }) {
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <div className="row-between"><b>Settings</b><button className="iconbtn" onClick={onClose}>✕</button></div>
        <div className="card" style={{ marginTop: 12 }}>
          <div className="row-between"><span>🔔 Notifications</span><button className="pill" style={{ background: notif ? '#3ddc84' : '#333' }} onClick={() => setNotif(!notif)}>{notif ? 'ON' : 'OFF'}</button></div>
          <div className="row-between" style={{ marginTop: 12 }}><span>✏️ Edit Profile</span><button className="pill" onClick={onEditProfile}>Edit</button></div>
          <div className="row-between" style={{ marginTop: 12 }}><span>📜 Privacy Policy</span><button className="pill" onClick={() => alert('RAWLY Privacy: Nee data nee deggare untundi. Posts ni nuvve control chesthav.')} >View</button></div>
          <div className="row-between" style={{ marginTop: 12 }}><span>ℹ️ About</span><span className="small">RAWLY v1.0 — Real Moments</span></div>
        </div>
        <button className="pill" style={{ width: '100%', marginTop: 12, background: '#ff3b30' }} onClick={onLogout}>🚪 Logout</button>
      </div>
    </div>
  );
}

// ===== MAIN APP =====
export default function App() {
  const [user, setUser] = useState(null);
  const [users, setUsers] = useState({});
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [chats, setChats] = useState([]);
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  const [sent, setSent] = useState([]);
  const [tab, setTab] = useState('home');
  const [loading, setLoading] = useState(true);
  const [showLogin, setShowLogin] = useState(false);
  const [profileUid, setProfileUid] = useState(null);
  const [chatWith, setChatWith] = useState(null);
  const [toast, setToast] = useState('');
  const [shareItem, setShareItem] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [notif, setNotif] = useState(true);
  const [editProfile, setEditProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editUser, setEditUser] = useState('');
  const [editBio, setEditBio] = useState('');
  const [loginName, setLoginName] = useState('');

  const showToast = (t) => { setToast(t); setTimeout(() => setToast(''), 2600); };

  useEffect(() => {
    const un = onAuthStateChanged(auth, async (u) => {
      if (u) {
        const snap = await getDoc(doc(db, 'users', u.uid));
        if (snap.exists()) setUser({ uid: u.uid, ...snap.data() });
        else setShowLogin(true);
      } else setUser(null);
      setLoading(false);
    });
    return () => un();
  }, []);

  useEffect(() => {
    const un = onSnapshot(collection(db, 'users'), snap => {
      const m = {}; snap.forEach(d => m[d.id] = { uid: d.id, ...d.data() }); setUsers(m);
    });
    return () => un();
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
    const un = onSnapshot(q, snap => setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    return () => un();
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'stories'), orderBy('createdAt', 'desc'));
    const un = onSnapshot(q, snap => {
      const now = Date.now();
      setStories(snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(s => { const t = s.createdAt?.toMillis ? s.createdAt.toMillis() : s.createdAt; return now - t < 24 * 60 * 60 * 1000; }));
    });
    return () => un();
  }, []);

  useEffect(() => {
    if (!user) return;
    const fr = ref(rtdb, `friends/${user.uid}`);
    const un1 = onValue(fr, snap => setFriends(Object.keys(snap.val() || {})));
    const rq = ref(rtdb, `requests/${user.uid}`);
    const un2 = onValue(rq, snap => { const v = snap.val() || {}; setRequests(Object.entries(v).map(([id, r]) => ({ id, ...r }))); });
    const st = ref(rtdb, `sent/${user.uid}`);
    const un3 = onValue(st, snap => setSent(Object.keys(snap.val() || {})));
    const ch = ref(rtdb, `userChats/${user.uid}`);
    const un4 = onValue(ch, snap => {
      const ids = Object.keys(snap.val() || {});
      Promise.all(ids.map(async id => { const s = await get(ref(rtdb, `chats/${id}`)); return { id, ...s.val() }; })).then(setChats);
    });
    return () => { off(fr); off(rq); off(st); off(ch); };
  }, [user]);

  const login = async () => {
    try {
      const res = await signInWithPopup(auth, provider);
      const u = res.user;
      const snap = await getDoc(doc(db, 'users', u.uid));
      if (!snap.exists()) {
        const uname = (loginName.trim() || u.displayName || 'rawly').toLowerCase().replace(/\s+/g, '_') + '_' + Math.floor(Math.random() * 999);
        await setDoc(doc(db, 'users', u.uid), { name: u.displayName || loginName || 'Rawly User', username: uname, photo: u.photoURL || '', bio: 'Real moments, real me ✨', createdAt: serverTimestamp() });
        setUser({ uid: u.uid, name: u.displayName || loginName, username: uname, photo: u.photoURL || '', bio: 'Real moments, real me ✨' });
      }
      showToast('Welcome to RAWLY 🔥');
    } catch (e) { alert('Login failed: ' + e.message); }
  };

  const logout = async () => { await signOut(auth); setUser(null); setTab('home'); };

  const handlePost = async (media, frontMedia, caption, isVid, music) => {
    if (!user) return;
    await addDoc(collection(db, 'posts'), { uid: user.uid, userName: user.name, userPhoto: user.photo || '', media, frontMedia: frontMedia || '', caption, isVid: !!isVid, music: music || null, likes: 0, likedBy: [], reactions: {}, realmojis: {}, comments: [], pinned: false, createdAt: serverTimestamp() });
    showToast(isVid ? 'Clip posted 🎬' : 'Moment posted 📷');
  };
  const handleStory = async (media, frontMedia, caption) => {
    if (!user) return;
    await addDoc(collection(db, 'stories'), { uid: user.uid, userName: user.name, userPhoto: user.photo || '', media, frontMedia: frontMedia || '', caption, createdAt: serverTimestamp() });
    showToast('Story shared ○');
  };

  const handleReact = async (postId, emoji) => {
    const p = posts.find(x => x.id === postId); if (!p || !user) return;
    const cur = p.reactions || {};
    const mine = cur[user.uid]?.emoji;
    const next = { ...cur };
    if (mine === emoji) delete next[user.uid]; else next[user.uid] = { emoji, at: Date.now() };
    await updateDoc(doc(db, 'posts', postId), { reactions: next });
  };
  const handleRealMoji = async (postId, photo, emoji) => {
    const p = posts.find(x => x.id === postId); if (!p || !user) return;
    await updateDoc(doc(db, 'posts', postId), { realmojis: { ...(p.realmojis || {}), [user.uid]: { photo, emoji, at: Date.now() } } });
    showToast('RealMoji sent ' + emoji);
  };
  const handleStoryRealMoji = async (storyId, photo, emoji) => {
    const s = stories.find(x => x.id === storyId); if (!s || !user) return;
    await updateDoc(doc(db, 'stories', storyId), { realmojis: { ...(s.realmojis || {}), [user.uid]: { photo, emoji, at: Date.now() } } });
    showToast('RealMoji sent ' + emoji);
  };
  const handleAddComment = async (postId, text) => {
    const p = posts.find(x => x.id === postId); if (!p || !user) return;
    await updateDoc(doc(db, 'posts', postId), { comments: [...(p.comments || []), { id: Date.now().toString(), uid: user.uid, name: user.name, text, replies: [], at: Date.now() }] });
  };
  const handleReply = async (postId, commentId, text) => {
    const p = posts.find(x => x.id === postId); if (!p || !user) return;
    const next = (p.comments || []).map(c => c.id === commentId ? { ...c, replies: [...(c.replies || []), { id: Date.now().toString(), uid: user.uid, name: user.name, text }] } : c);
    await updateDoc(doc(db, 'posts', postId), { comments: next });
  };

  const handlePin = async (postId) => { const p = posts.find(x => x.id === postId); if (p) await updateDoc(doc(db, 'posts', postId), { pinned: !p.pinned }); };
  const handleDelete = async (postId) => { if (window.confirm('Delete this post?')) await deleteDoc(doc(db, 'posts', postId)); };

  const sendRequest = async (toUid) => { await set(ref(rtdb, `requests/${toUid}/${user.uid}`), { from: user.uid, at: Date.now() }); await set(ref(rtdb, `sent/${user.uid}/${toUid}`), true); showToast('Request sent 👋'); };
  const acceptRequest = async (r) => {
    await set(ref(rtdb, `friends/${user.uid}/${r.from}`), true); await set(ref(rtdb, `friends/${r.from}/${user.uid}`), true);
    await remove(ref(rtdb, `requests/${user.uid}/${r.id}`)); await remove(ref(rtdb, `sent/${r.from}/${user.uid}`));
    showToast('Friend added ✅');
  };
  const rejectRequest = async (r) => { await remove(ref(rtdb, `requests/${user.uid}/${r.id}`)); await remove(ref(rtdb, `sent/${r.from}/${user.uid}`)); };
  const cancelRequest = async (toUid) => { await remove(ref(rtdb, `requests/${toUid}/${user.uid}`)); await remove(ref(rtdb, `sent/${user.uid}/${toUid}`)); };
  const removeFriend = async (fid) => { if (window.confirm('Remove friend?')) { await remove(ref(rtdb, `friends/${user.uid}/${fid}`)); await remove(ref(rtdb, `friends/${fid}/${user.uid}`)); } };

  const openChat = async (otherUid, presetText) => {
    if (!user || otherUid === user.uid) return;
    const chatId = [user.uid, otherUid].sort().join('_');
    await set(ref(rtdb, `chats/${chatId}/members`), [user.uid, otherUid]);
    await set(ref(rtdb, `userChats/${user.uid}/${chatId}`), true);
    await set(ref(rtdb, `userChats/${otherUid}/${chatId}`), true);
    if (presetText) { await push(ref(rtdb, `chats/${chatId}/messages`), { text: presetText, sender: user.uid, senderName: user.name, createdAt: Date.now(), reactions: {} }); await update(ref(rtdb, `chats/${chatId}`), { lastMessage: presetText, lastAt: Date.now() }); }
    setChatWith(otherUid); setTab('chat'); setProfileUid(null);
  };

  const todayCount = posts.filter(p => p.uid === user?.uid && p.createdAt?.toDate && new Date(p.createdAt.toDate()).toDateString() === new Date().toDateString()).length;
  const clips = posts.filter(p => p.isVid);

    // ===== RENDER =====
  if (loading) return <div className="app"><p className="center" style={{ marginTop: 100 }}>RAWLY loading... 🔥</p></div>;

  if (!user) {
    return (
      <div className="app">
        <div className="login-box">
          <div className="logo-big">RAWLY<span>.</span></div>
          <p className="login-sub">Real moments, real me ✨<br />Front + Back same time. No filters. No fake.</p>
          <div className="card">
            <label className="small">Nee peru enti?</label>
            <input value={loginName} onChange={e => setLoginName(e.target.value)} placeholder="Ex: Anesh" style={{ marginTop: 6 }} />
            <button className="pill" style={{ width: '100%', marginTop: 12, background: '#ffc247', color: '#111', padding: '14px', fontSize: 16, fontWeight: 700 }} onClick={login}>Continue with Google 🔥</button>
            <p className="small center" style={{ marginTop: 10 }}>Login ayyaka nee profile auto-create avthundi</p>
          </div>
          <div className="card" style={{ marginTop: 12 }}>
            <b>RAWLY lo em untundi?</b>
            <p className="small" style={{ marginTop: 6 }}>📷 Dual Camera — Back pedda + Front chinna top-left<br />🎬 Clips — 15s dual video<br />○ Stories — 24h lo expire<br />😍 RealMoji — Nee face tho react<br />💬 Chat + Friends + Recap</p>
          </div>
        </div>
      </div>
    );
  }

  const profileUser = profileUid ? users[profileUid] : user;

  const openProfile = (uid) => { setProfileUid(uid); setTab('profile'); setChatWith(null); };

  const openEdit = () => {
    setEditName(user.name || ''); setEditUser(user.username || ''); setEditBio(user.bio || '');
    setEditProfile(true); setShowSettings(false);
  };

  const saveProfile = async () => {
    await updateDoc(doc(db, 'users', user.uid), { name: editName.trim() || user.name, username: editUser.trim().toLowerCase() || user.username, bio: editBio });
    setUser({ ...user, name: editName.trim() || user.name, username: editUser.trim().toLowerCase() || user.username, bio: editBio });
    setEditProfile(false); showToast('Profile updated ✅');
  };

  return (
    <div className="app">
      {/* ===== TOP BAR ===== */}
      <div className="topbar">
        <div className="logo">RAWLY<span>.</span></div>
        <div className="row" style={{ gap: 6 }}>
          <button className="iconbtn" onClick={() => { setTab('chat'); setChatWith(null); }}>💬{chats.length > 0 && <span className="badge">{chats.length}</span>}</button>
          <button className="iconbtn" onClick={() => { setProfileUid(null); setTab('profile'); }}><Avatar user={user} size="sm" /></button>
          <button className="iconbtn" onClick={() => setShowSettings(true)}>⚙️</button>
        </div>
      </div>

      {/* ===== TABS ===== */}
      <div className="content">
        {tab === 'home' && (
          <HomeTab
            posts={posts} stories={stories} me={user} users={users} todayCount={todayCount}
            onReact={handleReact} onRealMoji={handleRealMoji} onRealMojiStory={handleStoryRealMoji}
            onOpenComments={() => {}} onOpenProfile={openProfile} onPin={handlePin} onDelete={handleDelete}
            onShare={(p) => setShareItem(p)} onOpenChat={openChat} onAddComment={handleAddComment} onReply={handleReply}
            onTab={(t) => setTab(t)}
          />
        )}
        {tab === 'capture' && <CaptureTab me={user} onPost={(m, f, c) => { handlePost(m, f, c, false, null); setTab('home'); }} onStory={(m, f, c) => { handleStory(m, f, c); setTab('home'); }} />}
        {tab === 'clips' && (
          <ClipsTab posts={posts} me={user} users={users}
            onPost={(m, f, c, v, mu) => { handlePost(m, f, c, v, mu); }}
            onReact={handleReact} onRealMoji={handleRealMoji}
            onOpenComments={() => {}} onOpenProfile={openProfile} onShare={(p) => setShareItem(p)} onOpenChat={openChat}
            onAddComment={handleAddComment} onReply={handleReply}
          />
        )}
        {tab === 'friends' && (
          <FriendsTab me={user} users={users} friends={friends} requests={requests} sent={sent}
            onSendRequest={sendRequest} onAccept={acceptRequest} onReject={rejectRequest}
            onCancel={cancelRequest} onRemove={removeFriend} onOpenProfile={openProfile} onOpenChat={openChat}
          />
        )}
        {tab === 'chat' && (
          <ChatTab chats={chats} me={user} users={users} chatWith={chatWith}
            onOpenChat={(uid) => setChatWith(uid)} onBack={() => setChatWith(null)}
            onSendReaction={() => {}}
          />
        )}
        {tab === 'profile' && (
          <ProfileTab
            profileUser={profileUser} me={user} users={users} posts={posts} friends={friends}
            onOpenChat={openChat} onSendRequest={sendRequest} onAccept={acceptRequest} onReject={rejectRequest}
            onCancel={cancelRequest} onRemove={removeFriend} onOpenComments={() => {}}
            onReact={handleReact} onRealMoji={handleRealMoji} onAddComment={handleAddComment} onReply={handleReply}
            onShare={(p) => setShareItem(p)} onPin={handlePin} onDelete={handleDelete}
            onBack={() => { setProfileUid(null); setTab('home'); }} onEdit={openEdit}
            requests={requests} sent={sent}
          />
        )}
      </div>

      {/* ===== BOTTOM NAV ===== */}
      <div className="bottomnav">
        <button className={tab === 'home' ? 'on' : ''} onClick={() => { setTab('home'); setProfileUid(null); setChatWith(null); }}><span>🏠</span><label>Home</label></button>
        <button className={tab === 'friends' ? 'on' : ''} onClick={() => { setTab('friends'); setProfileUid(null); }}><span>👥</span><label>Friends</label>{requests.length > 0 && <i className="dot">{requests.length}</i>}</button>
        <button className="center-btn" onClick={() => setTab('capture')}><span>📷</span></button>
        <button className={tab === 'clips' ? 'on' : ''} onClick={() => setTab('clips')}><span>🎬</span><label>Clips</label></button>
        <button className={tab === 'profile' ? 'on' : ''} onClick={() => { setProfileUid(null); setTab('profile'); }}><span>👤</span><label>Profile</label></button>
      </div>

      {/* ===== TOAST ===== */}
      {toast && <div className="toast">{toast}</div>}

      {/* ===== SHARE SHEET ===== */}
      {shareItem && <ShareSheet item={shareItem} me={user} users={users} friends={friends} onClose={() => setShareItem(null)} onShareToChat={(fid, txt) => openChat(fid, txt)} />}

      {/* ===== SETTINGS SHEET ===== */}
      {showSettings && <SettingsSheet me={user} notif={notif} setNotif={setNotif} onLogout={logout} onClose={() => setShowSettings(false)} onEditProfile={openEdit} />}

      {/* ===== EDIT PROFILE SHEET ===== */}
      {editProfile && (
        <div className="backdrop" onClick={() => setEditProfile(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="handle" />
            <div className="row-between"><b>Edit Profile</b><button className="iconbtn" onClick={() => setEditProfile(false)}>✕</button></div>
            <label className="small" style={{ display: 'block', marginTop: 12 }}>Name</label>
            <input value={editName} onChange={e => setEditName(e.target.value)} placeholder="Name" style={{ marginTop: 4 }} />
            <label className="small" style={{ display: 'block', marginTop: 12 }}>Username</label>
            <input value={editUser} onChange={e => setEditUser(e.target.value)} placeholder="username" style={{ marginTop: 4 }} />
            <label className="small" style={{ display: 'block', marginTop: 12 }}>Bio</label>
            <input value={editBio} onChange={e => setEditBio(e.target.value)} placeholder="Bio..." style={{ marginTop: 4 }} />
            <button className="pill" style={{ width: '100%', marginTop: 14, background: '#ffc247', color: '#111', padding: '12px', fontWeight: 700 }} onClick={saveProfile}>Save ✅</button>
          </div>
        </div>
      )}
    </div>
  );
}

  // ===== PART 8 — RENDER =====
  if (loading) return <div className="app center" style={{ paddingTop: 100 }}><h1 style={{ fontSize: 40 }}>RAWLY<span style={{ color: '#ffc247' }}>.</span></h1><p className="small">Loading...</p></div>;

  if (!user) {
    return (
      <div className="app">
        <div className="login-box" style={{ paddingTop: 60 }}>
          <h1>RAWLY<span>.</span></h1>
          <p style={{ marginTop: 10, fontSize: 16, color: '#ccc' }}>Real moments, real me ✨</p>
          <p className="small" style={{ marginTop: 6 }}>Front + Back — same time capture. No filters, no fake.</p>
          <div className="card" style={{ marginTop: 30, textAlign: 'left' }}>
            <p style={{ marginBottom: 8 }}><b>👋 Nee peru enti?</b></p>
            <input value={loginName} onChange={e => setLoginName(e.target.value)} placeholder="Ex: Anesh" />
          </div>
          <button className="login-btn" onClick={login}>G Continue with Google</button>
          <p className="small center" style={{ marginTop: 16 }}>Login ayyaka nee profile auto-create avthundi</p>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <div className="card" style={{ flex: 1 }}><b>📷</b><p className="small">Dual Capture</p></div>
            <div className="card" style={{ flex: 1 }}><b>🎬</b><p className="small">Clips</p></div>
            <div className="card" style={{ flex: 1 }}><b>😍</b><p className="small">RealMoji</p></div>
          </div>
        </div>
      </div>
    );
  }

  const profileUser = profileUid ? users[profileUid] : null;

  return (
    <div className="app">
      <div className="topbar">
        <div className="logo" onClick={() => { setTab('home'); setProfileUid(null); setChatWith(null); }} style={{ cursor: 'pointer' }}>RAWLY<span>.</span></div>
        <div className="row">
          <button className="iconbtn" onClick={() => { setTab('chat'); setProfileUid(null); }}>💬</button>
          <button className="iconbtn" onClick={() => setShowSettings(true)}>⚙️</button>
          <Avatar user={user} size="sm" onClick={() => { setProfileUid(user.uid); setTab('profile'); }} />
        </div>
      </div>

      {tab === 'home' && (
        <HomeTab posts={posts} stories={stories} me={user} users={users} todayCount={todayCount}
          onReact={handleReact} onRealMoji={handleRealMoji} onRealMojiStory={handleStoryRealMoji}
          onOpenComments={() => {}} onOpenProfile={(uid) => { setProfileUid(uid); setTab('profile'); }}
          onPin={handlePin} onDelete={handleDelete}
          onShare={(p) => setShareItem(p)} onOpenChat={openChat}
          onAddComment={handleAddComment} onReply={handleReply}
          onTab={(t) => setTab(t)} />
      )}

      {tab === 'capture' && <CaptureTab me={user} onPost={async (m, f, c) => { await handlePost(m, f, c, false, null); setTab('home'); }} onStory={async (m, f, c) => { await handleStory(m, f, c); setTab('home'); }} />}

      {tab === 'clips' && (
        <ClipsTab posts={posts} me={user} users={users}
          onPost={async (m, f, c, isVid, music) => { await handlePost(m, f, c, isVid, music); setTab('home'); }}
          onReact={handleReact} onRealMoji={handleRealMoji}
          onOpenComments={() => {}} onOpenProfile={(uid) => { setProfileUid(uid); setTab('profile'); }}
          onShare={(p) => setShareItem(p)} onOpenChat={openChat}
          onAddComment={handleAddComment} onReply={handleReply} />
      )}

      {tab === 'friends' && (
        <FriendsTab me={user} users={users} friends={friends} requests={requests} sent={sent}
          onSendRequest={sendRequest} onAccept={acceptRequest} onReject={rejectRequest} onCancel={cancelRequest} onRemove={removeFriend}
          onOpenProfile={(uid) => { setProfileUid(uid); setTab('profile'); }} onOpenChat={openChat} />
      )}

      {tab === 'chat' && (
        <ChatTab chats={chats} me={user} users={users} chatWith={chatWith}
          onOpenChat={(uid) => setChatWith(uid)}
          onBack={() => setChatWith(null)} />
      )}

      {tab === 'profile' && (
        <ProfileTab profileUser={profileUser || user} me={user} users={users} posts={posts} friends={friends}
          onOpenChat={openChat} onSendRequest={sendRequest} onAccept={acceptRequest} onReject={rejectRequest} onCancel={cancelRequest} onRemove={removeFriend}
          onOpenComments={() => {}} onReact={handleReact} onRealMoji={handleRealMoji}
          onAddComment={handleAddComment} onReply={handleReply}
          onShare={(p) => setShareItem(p)} onPin={handlePin} onDelete={handleDelete}
          onBack={() => { setProfileUid(null); setTab('home'); }}
          onEdit={() => { setEditName(user.name); setEditUser(user.username); setEditBio(user.bio || ''); setEditProfile(true); }}
          requests={requests} sent={sent} />
      )}

      <div className="bottom-nav">
        <button className={`nav-item ${tab === 'home' ? 'on' : ''}`} onClick={() => { setTab('home'); setProfileUid(null); setChatWith(null); }}><b>🏠</b>Home</button>
        <button className={`nav-item ${tab === 'friends' ? 'on' : ''}`} onClick={() => { setTab('friends'); setProfileUid(null); }}><b>👥</b>Friends</button>
        <button className="nav-item center-btn" onClick={() => setTab('capture')}>📷</button>
        <button className={`nav-item ${tab === 'clips' ? 'on' : ''}`} onClick={() => { setTab('clips'); setProfileUid(null); }}><b>🎬</b>Clips</button>
        <button className={`nav-item ${tab === 'profile' ? 'on' : ''}`} onClick={() => { setProfileUid(user.uid); setTab('profile'); }}><b>👤</b>Profile</button>
      </div>

      {shareItem && (
        <ShareSheet item={shareItem} me={user} users={users} friends={friends}
          onClose={() => setShareItem(null)}
          onShareToChat={async (fid, txt) => { await openChat(fid, txt); }} />
      )}

      {showSettings && (
        <SettingsSheet me={user} notif={notif} setNotif={setNotif} onLogout={logout}
          onClose={() => setShowSettings(false)}
          onEditProfile={() => { setShowSettings(false); setEditName(user.name); setEditUser(user.username); setEditBio(user.bio || ''); setEditProfile(true); }} />
      )}

      {editProfile && (
        <div className="backdrop" onClick={() => setEditProfile(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="handle" />
            <div className="row-between"><b>Edit Profile</b><button className="iconbtn" onClick={() => setEditProfile(false)}>✕</button></div>
            <p className="small" style={{ marginTop: 10 }}>Name</p>
            <input value={editName} onChange={e => setEditName(e.target.value)} placeholder="Name" style={{ marginTop: 4 }} />
            <p className="small" style={{ marginTop: 10 }}>Username</p>
            <input value={editUser} onChange={e => setEditUser(e.target.value)} placeholder="username" style={{ marginTop: 4 }} />
            <p className="small" style={{ marginTop: 10 }}>Bio</p>
            <input value={editBio} onChange={e => setEditBio(e.target.value)} placeholder="Bio..." style={{ marginTop: 4 }} />
            <button className="pill" style={{ width: '100%', marginTop: 14, background: '#ffc247', color: '#111' }} onClick={async () => {
              await updateDoc(doc(db, 'users', user.uid), { name: editName, username: editUser, bio: editBio });
              setUser({ ...user, name: editName, username: editUser, bio: editBio });
              setEditProfile(false); showToast('Profile updated ✅');
            }}>Save ✅</button>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
