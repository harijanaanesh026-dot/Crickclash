import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from 'firebase/auth';
import {
  getDatabase,
  ref,
  onValue,
  push,
  set,
  update,
  remove,
  get
} from 'firebase/database';
import './App.css';

const firebaseConfig = {
  apiKey: "AIzaSyD9BfrAh8djKof1Bu6FLG0Fz7X10NCdm6g",
  authDomain: "crickclash-d30fe.firebaseapp.com",
  databaseURL: "https://crickclash-d30fe-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "crickclash-d30fe",
  storageBucket: "crickclash-d30fe.firebasestorage.app",
  messagingSenderId: "595133866613",
  appId: "1:595133866613:web:dda3f0509462310cb74e3c"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
const googleProvider = new GoogleAuthProvider();

const MUSIC_CATEGORIES = ['All', 'Trending', 'Telugu', 'Hindi', 'English'];
const MUSIC_TRACKS = [
  { id: 1, name: 'Mass Beat', artist: 'RAWLY Original', cat: 'Trending', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, name: 'Chill Vibes', artist: 'RAWLY Original', cat: 'Trending', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, name: 'Telugu Mass', artist: 'RAWLY Original', cat: 'Telugu', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
  { id: 4, name: 'Melody Love', artist: 'RAWLY Original', cat: 'Telugu', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
  { id: 5, name: 'Bollywood Hit', artist: 'RAWLY Original', cat: 'Hindi', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3' },
  { id: 6, name: 'English Pop', artist: 'RAWLY Original', cat: 'English', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3' }
];

const safeUid = (u) => u?.uid || 'anon';
const safeName = (p) => p?.name || p?.username || 'User';

const timeAgo = (iso) => {
  if (!iso) return 'just now';
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return s + 's';
  if (s < 3600) return Math.floor(s / 60) + 'm';
  if (s < 86400) return Math.floor(s / 3600) + 'h';
  return Math.floor(s / 86400) + 'd';
};

const isVidUrl = (u) => {
  if (typeof u !== 'string') return false;
  if (u.startsWith('data:video')) return true;
  const base = u.split('?')[0];
  return /\.mp4|\.webm|\.mov/i.test(base);
};

const isImgUrl = (u) => {
  if (typeof u !== 'string') return false;
  return u.startsWith('data:image') || u.startsWith('http');
};

async function getFrontCameraStream() {
  return await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 640 } },
    audio: false
  });
}

async function applyZoomToStream(stream, z) {
  try {
    const track = stream?.getVideoTracks?.()[0];
    if (!track) return;
    const caps = track.getCapabilities?.();
    if (caps?.zoom) {
      await track.applyConstraints({ advanced: [{ zoom: z }] });
    }
  } catch (e) {}
}

async function applyFlashToStream(stream, on) {
  try {
    const track = stream?.getVideoTracks?.()[0];
    if (!track) return false;
    const caps = track.getCapabilities?.();
    if (caps?.torch) {
      await track.applyConstraints({ advanced: [{ torch: on }] });
      return true;
    }
    return false;
  } catch (e) {
    return false;
  }
}

function addWatermark(canvas) {
  try {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.fillRect(10, canvas.height - 34, 150, 24);
    ctx.fillStyle = '#ffc247';
    ctx.font = 'bold 15px Arial';
    ctx.fillText('RAWLY - Real Time', 16, canvas.height - 17);
  } catch (e) {}
}

function DualMedia({ p, style }) {
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', ...style }}>
      {p.media ? (
        isVidUrl(p.media) ? (
          <video
            src={p.media}
            autoPlay
            loop
            playsInline
            muted
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <img
            src={p.media}
            alt=""
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        )
      ) : (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 50, background: '#111' }}>
          📸
        </div>
      )}
      {p.frontMedia && (
        <div className="bereal-pip">
          {isVidUrl(p.frontMedia) ? (
            <video
              src={p.frontMedia}
              autoPlay
              loop
              playsInline
              muted
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <img
              src={p.frontMedia}
              alt=""
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          )}
        </div>
      )}
    </div>
  );
}

function RealCountBadge({ postId, db }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    return onValue(ref(db, `posts/${postId}/realmojis`), (s) => {
      setN(Object.keys(s.val() || {}).length);
    });
  }, [postId, db]);
  if (n === 0) return null;
  return (
    <span style={{ position: 'absolute', bottom: 6, left: 6, background: 'rgba(0,0,0,.7)', color: '#fff', fontSize: 11, padding: '3px 8px', borderRadius: 99 }}>
      😍 {n}
    </span>
  );
}

function CommentsCount({ postId, db }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    return onValue(ref(db, `posts/${postId}/comments`), (s) => {
      setN(Object.keys(s.val() || {}).length);
    });
  }, [postId, db]);
  return <>{n}</>;
}

function RealReactionsLeft({ postId, db, user }) {
  const [reactions, setReactions] = useState({});
  const [realmojis, setRealmojis] = useState({});
  const [showAll, setShowAll] = useState(false);
  useEffect(() => {
    const u1 = onValue(ref(db, `posts/${postId}/reactions`), (s) => setReactions(s.val() || {}));
    const u2 = onValue(ref(db, `posts/${postId}/realmojis`), (s) => setRealmojis(s.val() || {}));
    return () => { u1(); u2(); };
  }, [postId, db]);
  const total = Object.keys(reactions).length + Object.keys(realmojis).length;
  const top = Object.values(realmojis).slice(0, 3);
  const topEmoji = Object.values(reactions).slice(0, 2);
  if (total === 0) return null;
  return (
    <div className="real-left">
      <div className="real-left-main" onClick={() => setShowAll(true)}>
        {top.map((r, i) => (
          <img key={i} src={r.image} alt="" style={{ width: 26, height: 26, borderRadius: '50%', objectFit: 'cover', border: '2px solid #fff' }} />
        ))}
        {topEmoji.map((e, i) => (
          <span key={i} style={{ fontSize: 18 }}>{e}</span>
        ))}
        <span className="real-left-count">{total}</span>
      </div>
      {showAll && (
        <div className="backdrop" onClick={() => setShowAll(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="handle" />
            <div className="row-between">
              <b style={{ fontSize: 18 }}>All Reactions - {total}</b>
              <button className="iconbtn" onClick={() => setShowAll(false)}>X</button>
            </div>
            {Object.entries(realmojis).map(([uid, r]) => (
              <div key={uid} className="card row" style={{ marginTop: 8 }}>
                <img src={r.image} alt="" style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }} />
                <div>
                  <b>{uid === user?.uid ? 'You' : 'Friend'}</b>
                  <div className="small">{r.emoji} - RealMoji</div>
                </div>
              </div>
            ))}
            {Object.entries(reactions).map(([uid, e]) => (
              <div key={uid} className="card row" style={{ marginTop: 8 }}>
                <span style={{ fontSize: 26 }}>{e}</span>
                <b>{uid === user?.uid ? 'You' : 'Friend'}</b>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function NestedComments({ postId, user, profile, db }) {
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    return onValue(ref(db, `posts/${postId}/comments`), (s) => {
      const v = s.val() || {};
      const list = Object.entries(v).map(([id, c]) => ({ id, ...c }));
      list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      setComments(list);
    });
  }, [postId, db]);

  const addComment = async () => {
    if (!text.trim()) return;
    await push(ref(db, `posts/${postId}/comments`), {
      userId: user.uid,
      userName: profile?.name || 'User',
      text: text.trim(),
      createdAt: new Date().toISOString(),
      replies: {}
    });
    setText('');
  };

  const addReply = async (cid) => {
    if (!replyText.trim()) return;
    await push(ref(db, `posts/${postId}/comments/${cid}/replies`), {
      userId: user.uid,
      userName: profile?.name || 'User',
      text: replyText.trim(),
      createdAt: new Date().toISOString()
    });
    setReplyText('');
    setReplyTo(null);
  };

  return (
    <div className="nested-wrap">
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          placeholder="Add a comment..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addComment()}
        />
        <button className="pill" style={{ background: '#fff', color: '#111' }} onClick={addComment}>
          Send
        </button>
      </div>

      {comments.map((c) => (
        <div key={c.id} className="nested-item">
          <div className="row">
            <div className="av sm" style={{ background: 'hsl(200 55% 42%)' }}>
              {(c.userName || 'U')[0]}
            </div>
            <div>
              <b style={{ fontSize: 14 }}>{c.userName}</b>
              <span className="small"> - {timeAgo(c.createdAt)}</span>
              <div style={{ fontSize: 14, marginTop: 2 }}>{c.text}</div>
            </div>
          </div>

          <button className="reply-btn" onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>
            Reply
          </button>

          {replyTo === c.id && (
            <div style={{ display: 'flex', gap: 6, margin: '8px 0 0 38px' }}>
              <input
                placeholder="Reply..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addReply(c.id)}
              />
              <button className="pill" onClick={() => addReply(c.id)}>Send</button>
            </div>
          )}

          {c.replies && Object.entries(c.replies).map(([rid, r]) => (
            <div key={rid} className="nested-reply">
              <b style={{ fontSize: 13 }}>{r.userName}</b>
              <span className="small"> - {timeAgo(r.createdAt)}</span>
              <div style={{ fontSize: 13, marginTop: 2 }}>{r.text}</div>
            </div>
          ))}
        </div>
      ))}

      {comments.length === 0 && (
        <p className="small center" style={{ marginTop: 10 }}>
          No comments yet - first comment nuvve pettu!
        </p>
      )}
    </div>
  );
}

function UserProfileSheet({ userId, U, posts, onClose, user, profile, showToast }) {
  const u = U(userId);
  const userPosts = posts.filter((p) => p.userId === userId);
  const [following, setFollowing] = useState(false);

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="handle" />
        <div className="center">
          <div className="av lg" style={{ background: `hsl(${u.hue} 55% 42%)`, margin: '0 auto' }}>
            {u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}
          </div>
          <h2 style={{ marginTop: 10 }}>{u.name}</h2>
          <p className="small">@{u.username} - {userPosts.length} posts</p>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button
              className="pill"
              style={{ flex: 1, background: following ? '#1c1c1c' : '#fff', color: following ? '#fff' : '#111' }}
              onClick={() => {
                setFollowing(!following);
                showToast(following ? 'Unfollowed' : 'Following!', `@${u.username}`);
              }}
            >
              {following ? 'Following' : 'Follow'}
            </button>
            <button className="pill" style={{ flex: 1 }} onClick={onClose}>Close</button>
          </div>
        </div>

        <div className="grid3" style={{ marginTop: 14 }}>
          {userPosts.slice(0, 6).map((p) => (
            <div key={p.id} className="cell">
              <DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} />
            </div>
          ))}
        </div>
        {userPosts.length === 0 && (
          <p className="small center" style={{ padding: 16 }}>Inka posts levu.</p>
        )}
      </div>
    </div>
  );
}

function HomeTab({ user, profile, posts, stories, U, db, showToast, setTab, setCaptureMode, onOpenMenu }) {
  const [filter, setFilter] = useState('all');
  const [viewed, setViewed] = useState({});
  const [showStoryViewer, setShowStoryViewer] = useState(null);
  const [storyIdx, setStoryIdx] = useState(0);
  const [showStoryShare, setShowStoryShare] = useState(null);
  const [showAllStories, setShowAllStories] = useState(false);

  const myStories = stories.filter((s) => s.userId === user.uid);
  const othersStories = stories.filter((s) => s.userId !== user.uid);

  const visiblePosts = posts.filter((p) => {
    if (filter === 'mine') return p.userId === user.uid;
    return p.type !== 'STORY';
  });

  const onView = (id) => {
    setViewed((v) => ({ ...v, [id]: (v[id] || 0) + 1 }));
  };

  const openStory = (list, idx) => {
    setShowStoryViewer(list);
    setStoryIdx(idx);
  };

  const storyUser = showStoryViewer?.[storyIdx] ? U(showStoryViewer[storyIdx].userId) : null;
  const curStory = showStoryViewer?.[storyIdx];

  useEffect(() => {
    if (!showStoryViewer) return;
    const t = setTimeout(() => {
      if (storyIdx + 1 >= showStoryViewer.length) {
        setShowStoryViewer(null);
      } else {
        setStoryIdx(storyIdx + 1);
      }
    }, 5000);
    return () => clearTimeout(t);
  }, [storyIdx, showStoryViewer]);

  return (
    <div>
      <div className="stories">
        <div className="story-item" onClick={() => { setCaptureMode('story'); setTab('capture'); }}>
          <div className="av" style={{ background: 'hsl(20 55% 42%)', position: 'relative' }}>
            {profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'A')[0]}
            <span className="story-plus">+</span>
          </div>
          <span>Your Story</span>
        </div>

        {myStories.slice(0, 1).map((s) => (
          <div key={s.id} className="story-item" onClick={() => openStory(myStories, 0)}>
            <div className="ring">
              <div className="av" style={{ width: 58, height: 58 }}>
                {s.media ? <img src={s.media} alt="" /> : (profile?.name || 'A')[0]}
              </div>
            </div>
            <span>You</span>
          </div>
        ))}

        {othersStories.slice(0, 8).map((s, i) => {
          const u = U(s.userId);
          return (
            <div key={s.id} className="story-item" onClick={() => openStory(othersStories, i)}>
              <div className="ring">
                <div className="av" style={{ width: 58, height: 58 }}>
                  {s.media ? <img src={s.media} alt="" /> : (u.name || 'U')[0]}
                </div>
              </div>
              <span>@{u.username}</span>
            </div>
          );
        })}

        {othersStories.length > 8 && (
          <div className="story-item" onClick={() => setShowAllStories(true)}>
            <div className="av" style={{ background: '#1c1c1c' }}>
              +{othersStories.length - 8}
            </div>
            <span>More</span>
          </div>
        )}
      </div>

      <div className="chiprow">
        <button className={`chip ${filter === 'all' ? 'on' : ''}`} onClick={() => setFilter('all')}>All</button>
        <button className={`chip ${filter === 'friends' ? 'on' : ''}`} onClick={() => setFilter('friends')}>Friends</button>
        <button className={`chip ${filter === 'mine' ? 'on' : ''}`} onClick={() => setFilter('mine')}>Mine</button>
      </div>

      {visiblePosts.length === 0 ? (
        <div className="center" style={{ paddingTop: 50 }}>
          <div style={{ fontSize: 60 }}>📸</div>
          <h2 style={{ marginTop: 12 }}>No Posts Yet</h2>
          <p className="small">First RAWLY - Nuvve Live Camera tho teesko!</p>
          <button
            className="pill large"
            style={{ width: '100%', background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff', padding: 14, marginTop: 16 }}
            onClick={() => setTab('capture')}
          >
            Take First RAWLY
          </button>
        </div>
      ) : (
        visiblePosts.map((p) => (
          <PostCard
            key={p.id}
            p={p}
            user={user}
            profile={profile}
            U={U}
            db={db}
            showToast={showToast}
            posts={posts}
            onOpenMenu={() => onOpenMenu(p)}
            onView={onView}
          />
        ))
      )}

      {showStoryViewer && curStory && (
        <div className="story-viewer">
          <div className="progress">
            {showStoryViewer.map((_, i) => (
              <i key={i}>
                <b style={{ width: i < storyIdx ? '100%' : i === storyIdx ? '30%' : '0%' }} />
              </i>
            ))}
          </div>
          <div className="row-between" style={{ padding: '6px 10px' }}>
            <div className="row">
              <div className="av sm" style={{ background: `hsl(${storyUser?.hue} 55% 42%)` }}>
                {storyUser?.photo ? <img src={storyUser.photo} alt="" /> : (storyUser?.name || 'U')[0]}
              </div>
              <b>@{storyUser?.username}</b>
              <span className="small">{timeAgo(curStory.createdAt)} ago</span>
            </div>
            <button className="iconbtn" onClick={() => setShowStoryViewer(null)}>X</button>
          </div>
          <div
            style={{ flex: 1, background: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }}
            onClick={() => {
              if (storyIdx + 1 >= showStoryViewer.length) setShowStoryViewer(null);
              else setStoryIdx(storyIdx + 1);
            }}
          >
            <DualMedia p={curStory} style={{ width: '100%', height: '100%' }} />
            {curStory.caption && (
              <div style={{ position: 'absolute', left: 12, bottom: 16, right: 12, zIndex: 10 }}>
                <b style={{ textShadow: '0 1px 6px #000' }}>{curStory.caption}</b>
              </div>
            )}
          </div>
          <div style={{ padding: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
            <ReactionBar postId={curStory.id} user={user} db={db} isStory storyId={curStory.id} />
            <button className="pill" style={{ flex: 1 }} onClick={() => setShowStoryShare(curStory)}>
              Share Story
            </button>
          </div>
        </div>
      )}

      {showStoryShare && (
        <ShareSheet item={showStoryShare} type="story" user={user} profile={profile} db={db} onClose={() => setShowStoryShare(null)} showToast={showToast} />
      )}

      {showAllStories && (
        <div className="backdrop" onClick={() => setShowAllStories(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="handle" />
            <div className="row-between">
              <b style={{ fontSize: 18 }}>All Stories</b>
              <button className="iconbtn" onClick={() => setShowAllStories(false)}>X</button>
            </div>
            {othersStories.map((s, i) => {
              const u = U(s.userId);
              return (
                <div
                  key={s.id}
                  className="card row-between"
                  style={{ marginTop: 8 }}
                  onClick={() => { setShowAllStories(false); openStory(othersStories, i); }}
                >
                  <div className="row">
                    <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>
                      {u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}
                    </div>
                    <div>
                      <b>@{u.username}</b>
                      <div className="small">{timeAgo(s.createdAt)} ago</div>
                    </div>
                  </div>
                  <span>›</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function RealMojiCamera({ emoji, onClose, onDone }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);

  useEffect(() => {
    let s = null;
    (async () => {
      try {
        s = await getFrontCameraStream();
        setStream(s);
        if (videoRef.current) videoRef.current.srcObject = s;
      } catch (e) {
        window.alert('Camera permission ivvu');
        onClose();
      }
    })();
    return () => {
      if (s) s.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const capture = () => {
    const v = videoRef.current;
    const c = canvasRef.current;
    if (!v) return;
    const size = 400;
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.save();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.clip();
    const vw = v.videoWidth;
    const vh = v.videoHeight;
    const scale = Math.max(size / vw, size / vh);
    const w = vw * scale;
    const h = vh * scale;
    ctx.drawImage(v, (size - w) / 2, (size - h) / 2, w, h);
    ctx.restore();
    const dataUrl = c.toDataURL('image/jpeg', 0.85);
    if (stream) stream.getTracks().forEach((t) => t.stop());
    onDone(dataUrl);
  };

  const closeCam = () => {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    onClose();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', backdropFilter: 'blur(20px)', zIndex: 300, display: 'flex', flexDirection: 'column', padding: '14px 20px 30px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={closeCam} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 28 }}>⌄</button>
        <b style={{ fontSize: 26, flex: 1, textAlign: 'center', marginRight: 28 }}>RealMoji</b>
      </div>
      <p style={{ textAlign: 'center', color: '#ccc', fontSize: 15, lineHeight: 1.4, marginTop: 14, padding: '0 20px' }}>
        Just capture your own representation of the following emoji with a picture
      </p>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 'min(78vw, 340px)', aspectRatio: '1/1', borderRadius: '50%', overflow: 'hidden', border: '4px solid #000', boxShadow: '0 0 0 2px rgba(255,255,255,.15)', background: '#222' }}>
          <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <button onClick={capture} style={{ width: 78, height: 78, borderRadius: '50%', border: '4px solid #fff', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: 38 }}>{emoji}</span>
        </button>
      </div>
      <canvas ref={canvasRef} hidden />
    </div>
  );
}

function ReactionBar({ postId, user, db, isStory, storyId }) {
  const [reactions, setReactions] = useState({});
  const [realmojis, setRealmojis] = useState({});
  const [showPicker, setShowPicker] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [realmojiEmoji, setRealmojiEmoji] = useState(null);
  const [selectedEmoji, setSelectedEmoji] = useState('😍');
  const basePath = isStory ? `stories/${storyId}` : `posts/${postId}`;
  const EMOJIS = ['❤️', '🔥', '😂', '😮', '😢', '👏', '😍', '🤯'];

  useEffect(() => {
    const u1 = onValue(ref(db, `${basePath}/reactions`), (s) => setReactions(s.val() || {}));
    const u2 = onValue(ref(db, `${basePath}/realmojis`), (s) => setRealmojis(s.val() || {}));
    return () => { u1(); u2(); };
  }, [postId, db, basePath]);

  const myReaction = reactions[user?.uid];
  const myRealmoji = realmojis[user?.uid];

  const doEmoji = async (e) => {
    await set(ref(db, `${basePath}/reactions/${user.uid}`), e);
    setShowPicker(false);
  };

  const doRealmoji = (emoji) => {
    setSelectedEmoji(emoji);
    setRealmojiEmoji(emoji);
    setShowPicker(false);
  };

  const saveRealmoji = async (image) => {
    await set(ref(db, `${basePath}/realmojis/${user.uid}`), {
      emoji: realmojiEmoji || selectedEmoji,
      image: image,
      createdAt: new Date().toISOString()
    });
    setRealmojiEmoji(null);
  };

  return (
    <div style={{ position: 'relative' }}>
      <button
        className="act"
        onClick={() => { setShowPicker(!showPicker); setShowAll(false); }}
        style={{ fontSize: myRealmoji ? 0 : 24 }}
      >
        {myRealmoji ? (
          <img src={myRealmoji.image} alt="" style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', border: '2px solid #ffc247' }} />
        ) : (
          myReaction || '😊'
        )}
      </button>

      {showPicker && (
        <div style={{ position: 'absolute', bottom: 44, right: 0, background: '#1c1c1c', borderRadius: 16, padding: 10, zIndex: 30, width: 260, boxShadow: '0 10px 30px rgba(0,0,0,.6)', border: '1px solid #333' }}>
          <div className="row-between">
            <b style={{ fontSize: 14 }}>Real Reaction</b>
            <button onClick={() => setShowPicker(false)} style={{ background: 'none', border: 'none', color: '#fff' }}>X</button>
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
            {EMOJIS.map((e) => (
              <button
                key={e}
                onClick={() => { setSelectedEmoji(e); doEmoji(e); }}
                style={{
                  fontSize: 24,
                  background: myReaction === e ? '#333' : 'transparent',
                  border: selectedEmoji === e ? '2px solid #ffc247' : 'none',
                  borderRadius: 10,
                  width: 40,
                  height: 40
                }}
              >
                {e}
              </button>
            ))}
          </div>
          <p className="small" style={{ marginTop: 8 }}>
            Selected: <b style={{ color: '#fff', fontSize: 16 }}>{selectedEmoji}</b> - Ee emoji tho nee face selfie vastundi
          </p>
          <button
            className="pill"
            style={{ width: '100%', marginTop: 8, background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff' }}
            onClick={() => doRealmoji(selectedEmoji)}
          >
            {selectedEmoji} RealMoji - Face Selfie Teesko
          </button>
          <button
            className="pill"
            style={{ width: '100%', marginTop: 6 }}
            onClick={() => { setShowPicker(false); setShowAll(true); }}
          >
            See All Reactions
          </button>
        </div>
      )}

      {showAll && (
        <div className="backdrop" onClick={() => setShowAll(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="handle" />
            <div className="row-between">
              <b style={{ fontSize: 18 }}>All Reactions</b>
              <button className="iconbtn" onClick={() => setShowAll(false)}>X</button>
            </div>
            {Object.entries(realmojis).map(([uid, r]) => (
              <div key={uid} className="card row" style={{ marginTop: 8 }}>
                <div style={{ position: 'relative' }}>
                  <img src={r.image} alt="" style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }} />
                  <span style={{ position: 'absolute', bottom: -2, right: -2, fontSize: 14, background: '#111', borderRadius: '50%', width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {r.emoji}
                  </span>
                </div>
                <div>
                  <b>{uid === user.uid ? 'You' : 'Friend'}</b>
                  <div className="small">{r.emoji} - RealMoji - Face Selfie</div>
                </div>
              </div>
            ))}
            {Object.entries(reactions).map(([uid, e]) => (
              <div key={uid} className="card row" style={{ marginTop: 8 }}>
                <span style={{ fontSize: 26 }}>{e}</span>
                <b>{uid === user.uid ? 'You' : 'Friend'}</b>
              </div>
            ))}
          </div>
        </div>
      )}

      {realmojiEmoji && (
        <RealMojiCamera emoji={realmojiEmoji} onClose={() => setRealmojiEmoji(null)} onDone={saveRealmoji} />
      )}
    </div>
  );
}

function PostCard({ p, user, profile, U, db, showToast, posts, onOpenMenu, onView }) {
  const [showComments, setShowComments] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showUser, setShowUser] = useState(false);
  const u = U(p.userId);

  useEffect(() => {
    onView(p.id);
  }, []);

  return (
    <div className="post">
      <div className="post-head">
        <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }} onClick={() => setShowUser(true)}>
          {u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}
        </div>
        <div style={{ flex: 1 }} onClick={() => setShowUser(true)}>
          <div>
            <b>@{u.username}</b>
            {p.isLate && (
              <span style={{ background: '#ff3b30', color: '#fff', fontSize: 10, padding: '2px 6px', borderRadius: 99, marginLeft: 6 }}>
                Late
              </span>
            )}
          </div>
          <div className="small">{timeAgo(p.createdAt)} ago</div>
        </div>
        <button className="iconbtn" onClick={() => onOpenMenu()}>⋯</button>
      </div>

      <div className="media" style={{ position: 'relative' }}>
        <DualMedia p={p} />
        {p.caption && <div className="media-cap">{p.caption}</div>}
        <div style={{ position: 'absolute', left: 12, bottom: 12, zIndex: 10 }}>
          <RealReactionsLeft postId={p.id} db={db} user={user} />
        </div>
        <div style={{ position: 'absolute', right: 12, bottom: 12, display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center', zIndex: 10 }}>
          <button className="act" onClick={() => setShowComments(!showComments)} style={{ filter: 'drop-shadow(0 2px 4px #000)' }}>
            💬
          </button>
          <button className="act" onClick={() => setShowShare(true)} style={{ filter: 'drop-shadow(0 2px 4px #000)' }}>
            ↗
          </button>
        </div>
      </div>

      <div className="post-stats">
        <span className="small">
          💬 <CommentsCount postId={p.id} db={db} /> comments
        </span>
        {showComments && (
          <NestedComments postId={p.id} user={user} profile={profile} db={db} />
        )}
      </div>

      {showShare && (
        <ShareSheet item={p} type="photo" user={user} profile={profile} db={db} onClose={() => setShowShare(false)} showToast={showToast} />
      )}
      {showUser && (
        <UserProfileSheet userId={p.userId} U={U} posts={posts} onClose={() => setShowUser(false)} user={user} profile={profile} showToast={showToast} />
      )}
    </div>
  );
}

function ClipsTab({ user, profile, posts, U, db, showToast, setTab }) {
  const [showShare, setShowShare] = useState(null);
  const [showComments, setShowComments] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const listRef = useRef(null);
  const clips = posts.filter((p) => p.type === 'REEL' || p.type === 'reel' || p.type === 'CLIP');

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const onScroll = () => {
      const children = [...el.children];
      let best = null;
      let bestDist = 99999;
      children.forEach((c) => {
        const r = c.getBoundingClientRect();
        const dist = Math.abs(r.top);
        if (dist < bestDist) {
          bestDist = dist;
          best = c.dataset.id;
        }
      });
      if (best) setActiveId(best);
    };
    el.addEventListener('scroll', onScroll);
    if (clips[0]) setActiveId(clips[0].id);
    return () => el.removeEventListener('scroll', onScroll);
  }, [clips.length]);

  if (clips.length === 0) {
    return (
      <div className="center" style={{ paddingTop: 80 }}>
        <div style={{ fontSize: 60 }}>🎬</div>
        <h2 style={{ marginTop: 12 }}>No Clips Yet</h2>
        <p className="small">First Clip - Nuvve Live Camera tho teesko!</p>
        <button
          className="pill large"
          style={{ width: '100%', background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff', padding: 14, marginTop: 16 }}
          onClick={() => setTab('capture')}
        >
          Create Clip
        </button>
      </div>
    );
  }

  return (
    <div>
      <div ref={listRef} className="clips-scroll">
        {clips.map((clip) => {
          const u = U(clip.userId);
          const isActive = activeId === clip.id;
          return (
            <div key={clip.id} data-id={clip.id} className="clip-item">
              <div style={{ position: 'absolute', inset: 0 }}>
                {isVidUrl(clip.media) ? (
                  <video
                    src={clip.media}
                    autoPlay={isActive}
                    loop
                    playsInline
                    muted={!isActive}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <DualMedia p={clip} style={{ width: '100%', height: '100%', borderRadius: 0 }} />
                )}
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,.65) 0%, transparent 30%, transparent 70%, rgba(0,0,0,.35) 100%)' }} />
              </div>

              <div style={{ position: 'absolute', top: 14, left: 12, right: 12, display: 'flex', alignItems: 'center', gap: 10, zIndex: 10 }}>
                <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>
                  {u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}
                </div>
                <div style={{ flex: 1 }}>
                  <b style={{ textShadow: '0 1px 6px #000' }}>@{u.username}</b>
                  <div className="small" style={{ color: '#ddd', textShadow: '0 1px 4px #000' }}>
                    {timeAgo(clip.createdAt)} ago
                  </div>
                </div>
              </div>

              <div style={{ position: 'absolute', left: 12, right: 70, bottom: 18, zIndex: 10 }}>
                <b style={{ textShadow: '0 1px 6px #000' }}>@{u.username}</b>
                {clip.caption && (
                  <p style={{ marginTop: 4, fontSize: 14, lineHeight: 1.4, textShadow: '0 1px 6px #000' }}>
                    {clip.caption}
                  </p>
                )}
                {clip.musicName && (
                  <p className="small" style={{ color: '#fff', marginTop: 6 }}>🎵 {clip.musicName}</p>
                )}
                <div style={{ marginTop: 10 }}>
                  <RealReactionsLeft postId={clip.id} db={db} user={user} />
                </div>
              </div>

              <div style={{ position: 'absolute', right: 12, bottom: 18, display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'center', zIndex: 10 }}>
                <button
                  className="act"
                  onClick={() => setShowComments(showComments === clip.id ? null : clip.id)}
                  style={{ filter: 'drop-shadow(0 2px 4px #000)', fontSize: 28 }}
                >
                  💬
                </button>
                <button
                  className="act"
                  onClick={() => setShowShare(clip)}
                  style={{ filter: 'drop-shadow(0 2px 4px #000)', fontSize: 28 }}
                >
                  ↗
                </button>
              </div>

              {showComments === clip.id && (
                <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, background: '#111', borderRadius: '20px 20px 0 0', padding: 14, maxHeight: '45%', overflowY: 'auto', zIndex: 20 }} onClick={(e) => e.stopPropagation()}>
                  <div className="row-between">
                    <b>Comments</b>
                    <button className="iconbtn" onClick={() => setShowComments(null)}>X</button>
                  </div>
                  <NestedComments postId={clip.id} user={user} profile={profile} db={db} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      {showShare && (
        <ShareSheet item={showShare} type="reel" user={user} profile={profile} db={db} onClose={() => setShowShare(null)} showToast={showToast} />
      )}
    </div>
  );
}

function CaptureTab({ setTab, showToast, db, user, profile, startMode, onModeUsed, allUsers }) {
  const [mode, setMode] = useState(startMode || 'photo');
  const [step, setStep] = useState('choose');
  const [frontImage, setFrontImage] = useState('');
  const [backImage, setBackImage] = useState('');
  const [dualMode, setDualMode] = useState(true);
  const [caption, setCaption] = useState('');
  const [isLive, setIsLive] = useState(false);
  const [frontStream, setFrontStream] = useState(null);
  const [backStream, setBackStream] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [flash, setFlash] = useState(false);
  const [timer, setTimer] = useState(0);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [selectedMusic, setSelectedMusic] = useState(MUSIC_TRACKS[0]);
  const [musicCat, setMusicCat] = useState('All');
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [recapMode, setRecapMode] = useState(false);
  const [audience, setAudience] = useState('Everyone');
  const frontVideoRef = useRef(null);
  const backVideoRef = useRef(null);
  const frontCanvasRef = useRef(null);
  const backCanvasRef = useRef(null);
  const audioRef = useRef(null);
  const timerRef = useRef(null);
  const recTimerRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  useEffect(() => {
    if (startMode) {
      setMode(startMode);
      setStep('camera');
      if (onModeUsed) onModeUsed();
    }
  }, [startMode]);

  const stopStreams = () => {
    const list = [frontStream, backStream];
    list.forEach((s) => {
      if (s) s.getTracks().forEach((t) => t.stop());
    });
    setFrontStream(null);
    setBackStream(null);
    setIsLive(false);
  };

  useEffect(() => {
    return () => {
      if (frontStream) frontStream.getTracks().forEach((t) => t.stop());
      if (backStream) backStream.getTracks().forEach((t) => t.stop());
      if (audioRef.current) audioRef.current.pause();
    };
  }, []);

  const startLive = async () => {
    try {
      const front = await getFrontCameraStream();
      setFrontStream(front);
      setIsLive(true);
      const devices = await navigator.mediaDevices.enumerateDevices();
      const vids = devices.filter((d) => d.kind === 'videoinput');
      const backCam = vids.find((d) => /back|rear|environment/i.test(d.label)) || vids[0];
      const frontId = front.getVideoTracks()[0]?.getSettings?.().deviceId;
      if (backCam && backCam.deviceId !== frontId) {
        try {
          const back = await navigator.mediaDevices.getUserMedia({
            video: { deviceId: { exact: backCam.deviceId }, width: { ideal: 480 }, height: { ideal: 640 } },
            audio: false
          });
          setBackStream(back);
          setDualMode(true);
        } catch (e) {}
      }
      showToast('Live Camera On', 'Front + Back Dual Ready - Real Time Only');
    } catch (e) {
      window.alert('Camera permission ivvu: ' + e.message);
    }
  };

  useEffect(() => {
    if (frontVideoRef.current && frontStream) {
      frontVideoRef.current.srcObject = frontStream;
    }
  }, [frontStream]);

  useEffect(() => {
    if (backVideoRef.current && backStream) {
      backVideoRef.current.srcObject = backStream;
    }
  }, [backStream]);

  useEffect(() => {
    if (recording) {
      recTimerRef.current = setInterval(() => {
        setElapsed((e) => {
          if (e + 1 >= 15) {
            stopRecording();
            return e;
          }
          return e + 1;
        });
      }, 1000);
    } else {
      clearInterval(recTimerRef.current);
    }
    return () => clearInterval(recTimerRef.current);
  }, [recording]);

  useEffect(() => {
    if (timer > 0) {
      timerRef.current = setTimeout(() => {
        if (timer === 1) {
          capturePhoto();
          setTimer(0);
        } else {
          setTimer(timer - 1);
        }
      }, 1000);
    }
    return () => clearTimeout(timerRef.current);
  }, [timer]);

  const capturePhoto = async () => {
    if (!isLive) {
      showToast('Camera On chey', 'Mundhu Live Camera start chey');
      return;
    }
    const fC = frontCanvasRef.current;
    const bC = backCanvasRef.current;
    if (fC && frontVideoRef.current) {
      const fv = frontVideoRef.current;
      fC.width = fv.videoWidth || 480;
      fC.height = fv.videoHeight || 640;
      const ctx = fC.getContext('2d');
      ctx.drawImage(fv, 0, 0, fC.width, fC.height);
      addWatermark(fC);
      setFrontImage(fC.toDataURL('image/jpeg', 0.7));
    }
    if (bC && backVideoRef.current) {
      const bv = backVideoRef.current;
      bC.width = bv.videoWidth || 480;
      bC.height = bv.videoHeight || 640;
      const ctx = bC.getContext('2d');
      ctx.drawImage(bv, 0, 0, bC.width, bC.height);
      addWatermark(bC);
      setBackImage(bC.toDataURL('image/jpeg', 0.7));
    }
    stopStreams();
    setStep('send');
  };

  const startRecording = async () => {
    try {
      const stream = frontStream || backStream || await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          setFrontImage(reader.result);
          setBackImage(reader.result);
          setStep('send');
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = rec;
      rec.start();
      setRecording(true);
      setElapsed(0);
    } catch (e) {
      window.alert('Recording Fail: ' + e.message);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const handleShutter = () => {
    if (mode === 'reel' || mode === 'story') {
      if (recording) stopRecording();
      else startRecording();
    } else {
      if (timer > 0) return;
      if (isLive) capturePhoto();
      else setTimer(3);
    }
  };

  const handleZoom = async (z) => {
    setZoom(z);
    if (frontStream) await applyZoomToStream(frontStream, z);
    if (backStream) await applyZoomToStream(backStream, z);
  };

  const handleFlash = async () => {
    const next = !flash;
    setFlash(next);
    const ok = await applyFlashToStream(backStream || frontStream, next);
    if (!ok) showToast(next ? 'Flash On (Sim)' : 'Flash Off', '');
  };

  const doSend = async () => {
    if (!backImage && !frontImage) {
      showToast('Photo ledu', 'Mundhu Live Camera tho capture chey');
      return;
    }
    try {
      const payload = {
        userId: safeUid(user),
        username: safeName(profile),
        caption: caption || '',
        media: backImage || frontImage,
        frontMedia: frontImage || '',
        type: mode === 'reel' ? 'REEL' : mode === 'story' ? 'STORY' : 'REAL',
        hue: Math.floor(Math.random() * 360),
        createdAt: new Date().toISOString(),
        musicName: selectedMusic?.name || '',
        views: 0,
        isLate: new Date().getHours() >= 22,
        isRealTime: true
      };
      if (mode === 'story') {
        await push(ref(db, 'stories'), payload);
      } else {
        await push(ref(db, 'posts'), payload);
      }
      showToast(mode === 'story' ? 'Story Posted!' : 'RAWLY Posted!', caption ? caption.slice(0, 30) : '');
      setStep('choose');
      setFrontImage('');
      setBackImage('');
      setCaption('');
      setTab('home');
    } catch (e) {
      window.alert('Post Fail: ' + e.message);
    }
  };

  if (step === 'choose') {
    return (
      <div>
        <div className="row-between" style={{ padding: '12px 0' }}>
          <b style={{ fontSize: 24 }}>Capture</b>
          <span className="small">Real Time Only - No Gallery</span>
        </div>
        <div className="seg">
          <button className={mode === 'photo' ? 'on photo' : ''} onClick={() => setMode('photo')}>📸 Photo</button>
          <button className={mode === 'reel' ? 'on reel' : ''} onClick={() => setMode('reel')}>🎬 Reel</button>
          <button className={mode === 'story' ? 'on story' : ''} onClick={() => setMode('story')}>✨ Story</button>
        </div>
        <div className="capture-choose" onClick={() => { setStep('camera'); startLive(); }} style={{ border: '1px solid #ffc247' }}>
          <span className="capture-choose-icon">🎥</span>
          <div style={{ flex: 1 }}>
            <b>Open Live Camera - {mode === 'photo' ? 'Photo' : mode === 'reel' ? 'Reel (15s)' : 'Story'}</b>
            <div className="small">Front + Back Dual - Real Time - No Filters</div>
          </div>
          <span>›</span>
        </div>
        <div className="card" style={{ background: 'rgba(255,194,71,.08)', border: '1px solid rgba(255,194,71,.25)' }}>
          <b>Real Time Rule</b>
          <p className="small" style={{ marginTop: 6 }}>
            Photos, Clips, Stories - anni Live Camera tho matrame vastayi. Gallery nunchi upload cheyalemu - Fake undadu, Only Real untundi.
          </p>
        </div>
        <div className="card" style={{ marginTop: 10 }}>
          <b>Music - {selectedMusic?.name}</b>
          <div style={{ display: 'flex', gap: 6, marginTop: 8, overflowX: 'auto' }}>
            {MUSIC_CATEGORIES.map((c) => (
              <button key={c} className={`chip ${musicCat === c ? 'on' : ''}`} onClick={() => setMusicCat(c)}>{c}</button>
            ))}
          </div>
          <div style={{ marginTop: 8 }}>
            {MUSIC_TRACKS.filter((t) => musicCat === 'All' || t.cat === musicCat).slice(0, 5).map((t) => (
              <div key={t.id} className="row-between" style={{ padding: '8px 0', borderBottom: '1px solid #222' }}>
                <div>
                  <b style={{ fontSize: 14 }}>{t.name}</b>
                  <div className="small">{t.artist} - {t.cat}</div>
                </div>
                <button
                  className="pill"
                  onClick={() => {
                    setSelectedMusic(t);
                    if (audioRef.current) {
                      audioRef.current.src = t.url;
                      audioRef.current.play();
                      setIsMusicPlaying(true);
                    }
                  }}
                >
                  {selectedMusic?.id === t.id && isMusicPlaying ? '⏸' : '▶'}
                </button>
              </div>
            ))}
          </div>
          <audio ref={audioRef} hidden />
        </div>
      </div>
    );
  }

  if (step === 'camera') {
    return (
      <div>
        <div className="row-between" style={{ padding: '12px 0' }}>
          <button className="iconbtn" onClick={() => { stopStreams(); setStep('choose'); }}>‹</button>
          <b style={{ fontSize: 18 }}>
            {mode === 'photo' ? '📸 Photo - Live' : mode === 'reel' ? '🎬 Reel - Live' : '✨ Story - Live'}
          </b>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="iconbtn" onClick={handleFlash}>{flash ? '💡' : '🔦'}</button>
            <button className="iconbtn" onClick={() => setDualMode(!dualMode)}>🔄</button>
          </div>
        </div>

        <div className="viewfinder" style={{ position: 'relative' }}>
          {isLive ? (
            <>
              {backStream ? (
                <video ref={backVideoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <div className="sim">Back Camera<br /><span className="viewfinder-caption">Front + Back Dual Ready</span></div>
              )}
              {frontStream && (
                <div style={{ position: 'absolute', top: 14, left: 14, width: '28%', aspectRatio: '3/4', borderRadius: 16, overflow: 'hidden', border: '3px solid #000', boxShadow: '0 6px 20px rgba(0,0,0,.6)', zIndex: 5 }}>
                  <video ref={frontVideoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              )}
            </>
          ) : (
            <div className="sim" onClick={startLive}>📷<br />Tap to Start Camera<br /><span className="viewfinder-caption">Real Time Only - No Gallery</span></div>
          )}
          {timer > 0 && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 90, fontWeight: 900, background: 'rgba(0,0,0,.4)', zIndex: 10 }}>
              {timer}
            </div>
          )}
          {recording && (
            <div style={{ position: 'absolute', top: 12, right: 12, zIndex: 10 }}>
              <span className="rec-timer">● REC {elapsed}s / 15s</span>
            </div>
          )}
          <canvas ref={frontCanvasRef} hidden />
          <canvas ref={backCanvasRef} hidden />
        </div>

        <div className="zoom-row">
          {[0.5, 1, 2].map((z) => (
            <button key={z} className={zoom === z ? 'on' : ''} onClick={() => handleZoom(z)}>{z}x</button>
          ))}
        </div>

        <div className="camera-bottom">
          <button className="camera-thumb" onClick={() => setDualMode(!dualMode)}>🔄</button>
          <button className={`shutter ${mode} ${recording ? 'stop' : ''}`} onClick={handleShutter}><div /></button>
          <button className="camera-thumb" onClick={() => { if (!isLive) startLive(); else stopStreams(); }}>
            {isLive ? '⏹' : '▶'}
          </button>
        </div>

        <div className="seg camera-seg">
          <button className={mode === 'photo' ? 'on photo' : ''} onClick={() => setMode('photo')}>Photo</button>
          <button className={mode === 'reel' ? 'on reel' : ''} onClick={() => setMode('reel')}>Reel</button>
          <button className={mode === 'story' ? 'on story' : ''} onClick={() => setMode('story')}>Story</button>
        </div>
        <p className="small center">
          Timer: <b style={{ color: '#fff' }} onClick={() => setTimer(3)}>3s</b> - Dual: {dualMode ? 'ON' : 'OFF'} - Zoom: {zoom}x - Real Time Only
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <button className="iconbtn" onClick={() => setStep('camera')}>‹</button>
        <b style={{ fontSize: 18 }}>Send RAWLY - Live Capture</b>
        <span style={{ width: 38 }} />
      </div>

      <div style={{ position: 'relative', width: '100%', aspectRatio: '3/4', borderRadius: 20, overflow: 'hidden', background: '#111' }}>
        {backImage ? (
          isVidUrl(backImage) ? (
            <video src={backImage} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <img src={backImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          )
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>📸</div>
        )}
        {frontImage && (
          <div style={{ position: 'absolute', top: 14, left: 14, width: '28%', aspectRatio: '3/4', borderRadius: 16, overflow: 'hidden', border: '3px solid #000' }}>
            {isVidUrl(frontImage) ? (
              <video src={frontImage} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <img src={frontImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            )}
          </div>
        )}
        {caption && (
          <div style={{ position: 'absolute', left: 12, right: 12, bottom: 12, color: '#fff', textShadow: '0 1px 6px #000', fontWeight: 600 }}>
            {caption}
          </div>
        )}
      </div>

      <input placeholder="Add a caption... #rawly" value={caption} onChange={(e) => setCaption(e.target.value)} style={{ marginTop: 12 }} />

      <div className="seg" style={{ marginTop: 12 }}>
        <button className={mode === 'photo' ? 'on photo' : ''} onClick={() => setMode('photo')}>📸 Photo</button>
        <button className={mode === 'reel' ? 'on reel' : ''} onClick={() => setMode('reel')}>🎬 Reel</button>
        <button className={mode === 'story' ? 'on story' : ''} onClick={() => setMode('story')}>✨ Story</button>
      </div>

      <div className="row-between" style={{ marginTop: 4 }}>
        <span className="small">Audience</span>
        <div style={{ display: 'flex', gap: 6 }}>
          {['Everyone', 'Friends'].map((a) => (
            <button key={a} className={`chip ${audience === a ? 'on' : ''}`} onClick={() => setAudience(a)}>{a}</button>
          ))}
        </div>
      </div>

      <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
        <input type="checkbox" checked={recapMode} onChange={(e) => setRecapMode(e.target.checked)} style={{ width: 20 }} />
        <span style={{ fontSize: 14 }}>Add to Todays Recap</span>
      </label>

      <button
        className="pill large"
        style={{ width: '100%', background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff', padding: 15, marginTop: 14 }}
        onClick={doSend}
      >
        Send RAWLY
      </button>
      <button
        className="pill"
        style={{ width: '100%', marginTop: 8 }}
        onClick={() => { setFrontImage(''); setBackImage(''); setStep('camera'); startLive(); }}
      >
        Retake - Live Camera
      </button>
    </div>
  );
}

function FriendsTab({ user, profile, allUsers, showToast, db, setTab }) {
  const [q, setQ] = useState('');
  const [reqs, setReqs] = useState([]);
  const [sent, setSent] = useState([]);

  useEffect(() => {
    return onValue(ref(db, 'friend_requests'), (s) => {
      const v = s.val() || {};
      const all = Object.entries(v).map(([id, r]) => ({ id, ...r }));
      setReqs(all.filter((r) => r.toId === user.uid && r.status === 'pending'));
      setSent(all.filter((r) => r.fromId === user.uid && r.status === 'pending').map((r) => r.toId));
    });
  }, [db, user.uid]);

  const sendReq = async (to) => {
    await push(ref(db, 'friend_requests'), {
      fromId: user.uid,
      fromName: profile?.name || 'User',
      toId: to.id,
      status: 'pending',
      createdAt: new Date().toISOString()
    });
    showToast('Request Sent', `To @${to.username}`);
  };

  const acceptReq = async (r) => {
    await update(ref(db, `friend_requests/${r.id}`), { status: 'accepted' });
    showToast('Accepted!', `@${r.fromName} - Friend ayyadu`);
  };

  const rejectReq = async (r) => {
    await remove(ref(db, `friend_requests/${r.id}`));
  };

  const others = allUsers.filter((u) => {
    if (u.id === user.uid) return false;
    const low = q.toLowerCase();
    return (u.username || '').toLowerCase().includes(low) || (u.name || '').toLowerCase().includes(low);
  });

  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <b style={{ fontSize: 24 }}>Friends</b>
        <span className="small">{allUsers.length - 1} people</span>
      </div>
      <input placeholder="Search friends..." value={q} onChange={(e) => setQ(e.target.value)} />

      {reqs.length > 0 && (
        <>
          <p style={{ margin: '16px 0 8px' }}><b>Requests - {reqs.length}</b></p>
          {reqs.map((r) => (
            <div key={r.id} className="card row-between" style={{ marginBottom: 8 }}>
              <div className="row">
                <div className="av sm" style={{ background: 'hsl(200 55% 42%)' }}>{(r.fromName || 'U')[0]}</div>
                <div>
                  <b>{r.fromName}</b>
                  <div className="small">{timeAgo(r.createdAt)} ago</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => acceptReq(r)}>Accept</button>
                <button className="pill" onClick={() => rejectReq(r)}>X</button>
              </div>
            </div>
          ))}
        </>
      )}

      <p style={{ margin: '16px 0 8px' }}><b>Discover People</b></p>
      {others.length === 0 ? (
        <p className="small">Evaru leru - Friends ni invite chey.</p>
      ) : (
        others.map((u) => (
          <div key={u.id} className="card row-between" style={{ marginBottom: 8 }}>
            <div className="row">
              <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>
                {u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}
              </div>
              <div>
                <b>{u.name}</b>
                <div className="small">@{u.username}</div>
              </div>
            </div>
            <button
              className="pill"
              style={{ background: sent.includes(u.id) ? '#1a1a1a' : '#fff', color: sent.includes(u.id) ? '#888' : '#111' }}
              onClick={() => { if (!sent.includes(u.id)) sendReq(u); }}
            >
              {sent.includes(u.id) ? 'Requested' : 'Add Friend'}
            </button>
          </div>
        ))
      )}
      <button className="pill" style={{ width: '100%', marginTop: 12 }} onClick={() => setTab('chat')}>
        Go to Chat
      </button>
    </div>
  );
}

function ProfileTab({ user, profile, friends, posts, stories, showToast, db, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, exportState, onOpenSettings }) {
  const [tab2, setTab2] = useState('photos');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile?.name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [showFriends, setShowFriends] = useState(false);
  const [showRecaps, setShowRecaps] = useState(false);
  const [viewPost, setViewPost] = useState(null);

  useEffect(() => {
    setName(profile?.name || '');
    setBio(profile?.bio || '');
  }, [profile]);

  const myPosts = posts.filter((p) => p.userId === user.uid);
  const photos = myPosts.filter((p) => p.type === 'REAL' || p.type === 'photo');
  const clips = myPosts.filter((p) => p.type === 'REEL' || p.type === 'reel' || p.type === 'CLIP');
  const myStories = stories.filter((s) => s.userId === user.uid);
  const recapDates = getAllRecapDates(user.uid);

  const saveProfile = async () => {
    try {
      await update(ref(db, `users/${user.uid}`), { name: name, bio: bio });
      showToast('Profile Updated', 'Saved!');
      setEditing(false);
    } catch (e) {
      window.alert(e.message);
    }
  };

  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <b style={{ fontSize: 24 }}>@{profile?.username}</b>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="iconbtn" onClick={() => setShowFriends(true)}>👥</button>
          <button className="iconbtn" onClick={onOpenSettings}>⚙️</button>
        </div>
      </div>

      <div className="center">
        <div className="av lg" style={{ background: 'hsl(20 55% 42%)', margin: '0 auto' }}>
          {profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'A')[0]}
        </div>

        {editing ? (
          <div style={{ marginTop: 12 }}>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
            <input value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Bio" style={{ marginTop: 8 }} />
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button className="pill" style={{ flex: 1, background: '#fff', color: '#111' }} onClick={saveProfile}>Save</button>
              <button className="pill" style={{ flex: 1 }} onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <>
            <h2 style={{ marginTop: 12 }}>{profile?.name}</h2>
            <p className="small">@{profile?.username} - {profile?.bio}</p>
            <button className="pill" style={{ marginTop: 10 }} onClick={() => setEditing(true)}>Edit Profile</button>
          </>
        )}

        <div style={{ display: 'flex', justifyContent: 'center', gap: 28, margin: '16px 0' }}>
          <div onClick={() => setTab2('photos')}>
            <div className="stat-num">{photos.length}</div>
            <div className="stat-label">Photos</div>
          </div>
          <div onClick={() => setTab2('clips')}>
            <div className="stat-num">{clips.length}</div>
            <div className="stat-label">Clips</div>
          </div>
          <div onClick={() => setShowFriends(true)}>
            <div className="stat-num">{friends.length}</div>
            <div className="stat-label">Friends</div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 12 }}>
        <div className="row-between">
          <b>My Recaps - {recapDates.length} days</b>
          <button className="pill" onClick={() => setShowRecaps(!showRecaps)}>
            {showRecaps ? 'Hide' : 'View'}
          </button>
        </div>
        {showRecaps && (
          <div style={{ marginTop: 10 }}>
            {recapDates.length === 0 ? (
              <p className="small">Inka recaps levu - Roju 3 moments capture chey.</p>
            ) : (
              recapDates.slice(0, 5).map((dk) => {
                const r = getRecapFor(user.uid, dk);
                const f = formatRecapDate(dk);
                return (
                  <div key={dk} className="row-between" style={{ padding: '10px 0', borderBottom: '1px solid #222' }}>
                    <div>
                      <b style={{ fontSize: 14 }}>{f.label}</b>
                      <div className="small">{f.tag} - {r.moments.length} moments</div>
                    </div>
                    <button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => setRecapView({ uid: user.uid, dateKey: dk })}>
                      Play
                    </button>
                  </div>
                );
              })
            )}
            {exportState.exporting && (
              <p className="small" style={{ marginTop: 8 }}>Exporting... {exportState.progress}%</p>
            )}
            {exportState.url && (
              <a href={exportState.url} download="rawly-recap.webm" style={{ color: '#ffc247', fontSize: 14 }}>
                Download Recap Video
              </a>
            )}
          </div>
        )}
      </div>

      <div className="seg2">
        <button className={tab2 === 'photos' ? 'on' : ''} onClick={() => setTab2('photos')}>📸 Photos</button>
        <button className={tab2 === 'clips' ? 'on' : ''} onClick={() => setTab2('clips')}>🎬 Clips</button>
      </div>

      {tab2 === 'photos' && (
        photos.length === 0 ? (
          <p className="small center" style={{ padding: 20 }}>No photos yet - Live Camera nunchi teesko.</p>
        ) : (
          <div className="grid3">
            {photos.map((p) => (
              <div key={p.id} className="cell" onClick={() => setViewPost(p)}>
                <DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} />
                <RealCountBadge postId={p.id} db={db} />
              </div>
            ))}
          </div>
        )
      )}

      {tab2 === 'clips' && (
        clips.length === 0 ? (
          <p className="small center" style={{ padding: 20 }}>No clips yet.</p>
        ) : (
          <div className="grid3">
            {clips.map((p) => (
              <div key={p.id} className="cell tall" onClick={() => setViewPost(p)}>
                <DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} />
                <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>▶</span>
                <RealCountBadge postId={p.id} db={db} />
              </div>
            ))}
          </div>
        )
      )}

      <p className="small center" style={{ marginTop: 16 }}>
        My Stories - {myStories.length} - Active 24h - Real Time Only
      </p>

      {showFriends && (
        <div className="backdrop" onClick={() => setShowFriends(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="handle" />
            <div className="row-between">
              <b style={{ fontSize: 18 }}>My Friends - {friends.length}</b>
              <button className="iconbtn" onClick={() => setShowFriends(false)}>X</button>
            </div>
            {friends.length === 0 ? (
              <p className="small" style={{ marginTop: 12 }}>Inka friends leru.</p>
            ) : (
              friends.map((fid) => (
                <div key={fid} className="card row" style={{ marginTop: 8 }}>
                  <div className="av sm" style={{ background: 'hsl(200 55% 42%)' }}>{fid.slice(0, 1).toUpperCase()}</div>
                  <b>{fid.slice(0, 8)}...</b>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {viewPost && (
        <div className="backdrop" onClick={() => setViewPost(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '92vh' }}>
            <div className="handle" />
            <div className="row-between">
              <b>@{profile?.username} - Post</b>
              <button className="iconbtn" onClick={() => setViewPost(null)}>X</button>
            </div>
            <div style={{ marginTop: 12 }}>
              <PostCard
                p={viewPost}
                user={user}
                profile={profile}
                U={(id) => ({ name: profile?.name, username: profile?.username, hue: 20, photo: profile?.photo })}
                db={db}
                showToast={showToast}
                posts={posts}
                onOpenMenu={() => {}}
                onView={() => {}}
              />
            </div>
            <p className="small center" style={{ marginTop: 8 }}>
              LEFT lo Real Reactions click chey - evaru react chesaro full list vasthundi
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function DiscoverTab({ posts, U, user, profile, db, showToast, setTab }) {
  const [q, setQ] = useState('');
  const [showShare, setShowShare] = useState(null);
  const [viewPost, setViewPost] = useState(null);

  const filtered = posts.filter((p) => {
    const low = q.toLowerCase();
    return (p.caption || '').toLowerCase().includes(low) || (p.username || '').toLowerCase().includes(low);
  });

  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <b style={{ fontSize: 24 }}>Discover</b>
        <span className="small">{posts.length} posts</span>
      </div>
      <input placeholder="Search posts, captions, users..." value={q} onChange={(e) => setQ(e.target.value)} />
      <div style={{ display: 'flex', gap: 8, marginTop: 12, overflowX: 'auto' }}>
        {['#rawly', '#nofilter', '#real', '#hyderabad', '#friends'].map((t) => (
          <button key={t} className="chip" onClick={() => setQ(t.replace('#', ''))}>{t}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="small center" style={{ padding: 24 }}>Emi dorakaledu - vere word try chey.</p>
      ) : (
        <div className="grid3" style={{ marginTop: 12 }}>
          {filtered.map((p) => (
            <div key={p.id} className="cell" onClick={() => setViewPost(p)}>
              <DualMedia p={p} style={{ width: '100%', height: '100%', borderRadius: 0 }} />
              <RealCountBadge postId={p.id} db={db} />
            </div>
          ))}
        </div>
      )}

      {viewPost && (
        <div className="backdrop" onClick={() => setViewPost(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '92vh' }}>
            <div className="handle" />
            <div className="row-between">
              <b>@{U(viewPost.userId).username}</b>
              <button className="iconbtn" onClick={() => setViewPost(null)}>X</button>
            </div>
            <div style={{ marginTop: 12 }}>
              <PostCard
                p={viewPost}
                user={user}
                profile={profile}
                U={U}
                db={db}
                showToast={showToast}
                posts={posts}
                onOpenMenu={() => {}}
                onView={() => {}}
              />
            </div>
            <button className="pill" style={{ width: '100%', marginTop: 10 }} onClick={() => setShowShare(viewPost)}>
              Share This
            </button>
          </div>
        </div>
      )}

      {showShare && (
        <ShareSheet item={showShare} type="photo" user={user} profile={profile} db={db} onClose={() => setShowShare(null)} showToast={showToast} />
      )}
    </div>
  );
}

function ShareSheet({ item, type, user, profile, db, onClose, showToast }) {
  const [copied, setCopied] = useState(false);
  const [sentTo, setSentTo] = useState([]);
  const [chats, setChats] = useState([]);
  const [search, setSearch] = useState('');
  const [showChatPicker, setShowChatPicker] = useState(false);
  const link = window.location.origin + '/' + (type === 'story' ? 'story/' : 'post/') + (item.id || '');

  useEffect(() => {
    return onValue(ref(db, 'chats'), (s) => {
      const v = s.val() || {};
      const list = [];
      Object.entries(v).forEach(([id, c]) => {
        if (c.participants?.includes(user.uid)) {
          const otherId = c.participants.find((x) => x !== user.uid);
          list.push({ id: id, otherId: otherId, lastMessage: c.lastMessage || '', lastAt: c.lastAt || c.createdAt });
        }
      });
      list.sort((a, b) => new Date(b.lastAt || 0) - new Date(a.lastAt || 0));
      setChats(list);
    });
  }, [db, user.uid]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      showToast('Link Copied', '');
    } catch (e) {
      window.alert(link);
    }
  };

  const shareToChat = async (chat) => {
    const msgText = type === 'story'
      ? `Story chudu: ${item.caption || ''} ${link}`
      : `Post chudu: ${item.caption || ''} ${link}`;
    await push(ref(db, `chats/${chat.id}/messages`), {
      senderId: user.uid,
      senderName: profile?.name || 'User',
      text: msgText,
      createdAt: new Date().toISOString(),
      isShare: true,
      sharedItem: { id: item.id, type: type, media: item.media, caption: item.caption || '' }
    });
    await update(ref(db, `chats/${chat.id}`), {
      lastMessage: 'Shared a ' + type,
      lastAt: new Date().toISOString()
    });
    setSentTo((prev) => [...prev, chat.id]);
    showToast('Sent to Chat!', 'Message lo link vellindi');
  };

  const shareToStory = async () => {
    try {
      await push(ref(db, 'stories'), {
        userId: user.uid,
        username: profile?.username || 'you',
        media: item.media,
        frontMedia: item.frontMedia || '',
        caption: 'Shared: ' + (item.caption || ''),
        type: 'STORY',
        hue: 20,
        createdAt: new Date().toISOString(),
        sharedFrom: item.id,
        views: 0
      });
      showToast('Shared to Your Story!', '24h untundi');
      onClose();
    } catch (e) {
      window.alert(e.message);
    }
  };

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'RAWLY', text: item.caption || 'Check this RAWLY!', url: link });
      } catch (e) {}
    } else {
      copyLink();
    }
  };

  const filteredChats = chats.filter((c) => (c.otherId || '').toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '92vh' }}>
        <div className="handle" />
        <div className="row-between">
          <b style={{ fontSize: 20 }}>Share</b>
          <button className="iconbtn" onClick={onClose}>X</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginTop: 16, textAlign: 'center' }}>
          <div onClick={() => setShowChatPicker(true)}>
            <div style={{ width: 58, height: 58, borderRadius: '50%', background: '#1c1c1c', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>💬</div>
            <div className="small" style={{ marginTop: 6 }}>Chat</div>
          </div>
          <div onClick={shareToStory}>
            <div style={{ width: 58, height: 58, borderRadius: '50%', background: '#1c1c1c', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>✨</div>
            <div className="small" style={{ marginTop: 6 }}>Story</div>
          </div>
          <div onClick={copyLink}>
            <div style={{ width: 58, height: 58, borderRadius: '50%', background: '#1c1c1c', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>{copied ? '✅' : '🔗'}</div>
            <div className="small" style={{ marginTop: 6 }}>{copied ? 'Copied!' : 'Copy Link'}</div>
          </div>
          <div onClick={nativeShare}>
            <div style={{ width: 58, height: 58, borderRadius: '50%', background: '#1c1c1c', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto' }}>⋯</div>
            <div className="small" style={{ marginTop: 6 }}>More</div>
          </div>
        </div>

        {!showChatPicker ? (
          <div style={{ marginTop: 16 }}>
            <input placeholder="Search chats..." value={search} onChange={(e) => setSearch(e.target.value)} onClick={() => setShowChatPicker(true)} readOnly />
            <p className="small center" style={{ marginTop: 10 }}>Chat lo pampali ante - Chat icon click chey</p>
          </div>
        ) : (
          <div style={{ marginTop: 16 }}>
            <input placeholder="Search chats..." value={search} onChange={(e) => setSearch(e.target.value)} autoFocus />
            <div style={{ maxHeight: 260, overflowY: 'auto', marginTop: 10 }}>
              {filteredChats.length === 0 ? (
                <p className="small center" style={{ padding: 16 }}>Chats levu - Mundhu Chat lo friend tho matladu.</p>
              ) : (
                filteredChats.map((c) => (
                  <div key={c.id} className="card row-between" style={{ marginBottom: 8 }}>
                    <div className="row">
                      <div className="av sm" style={{ background: 'hsl(200 55% 42%)' }}>{(c.otherId || 'U')[0].toUpperCase()}</div>
                      <div>
                        <b>{(c.otherId || '').slice(0, 12)}...</b>
                        <div className="small">{c.lastMessage || 'No messages'}</div>
                      </div>
                    </div>
                    <button
                      className="pill"
                      style={{ background: sentTo.includes(c.id) ? '#1a1a1a' : '#fff', color: sentTo.includes(c.id) ? '#888' : '#111' }}
                      onClick={() => shareToChat(c)}
                    >
                      {sentTo.includes(c.id) ? 'Sent' : 'Send'}
                    </button>
                  </div>
                ))
              )}
            </div>
            <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => setShowChatPicker(false)}>Back</button>
          </div>
        )}

        <button className="pill" style={{ width: '100%', marginTop: 14 }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

function ChatTab({ user, profile, allUsers, friends, db }) {
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [showNew, setShowNew] = useState(false);

  useEffect(() => {
    return onValue(ref(db, 'chats'), (s) => {
      const v = s.val() || {};
      const list = [];
      Object.entries(v).forEach(([id, c]) => {
        if (c.participants?.includes(user.uid)) {
          const otherId = c.participants.find((x) => x !== user.uid);
          list.push({ id: id, otherId: otherId, lastMessage: c.lastMessage || '', lastAt: c.lastAt || c.createdAt });
        }
      });
      list.sort((a, b) => new Date(b.lastAt || 0) - new Date(a.lastAt || 0));
      setChats(list);
    });
  }, [db, user.uid]);

  useEffect(() => {
    if (!activeChat) return;
    return onValue(ref(db, `chats/${activeChat.id}/messages`), (s) => {
      const v = s.val() || {};
      const list = Object.entries(v).map(([id, m]) => ({ id: id, ...m }));
      list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      setMessages(list);
    });
  }, [activeChat, db]);

  const startChat = async (other) => {
    const existing = chats.find((c) => c.otherId === other.id);
    if (existing) {
      setActiveChat(existing);
      setShowNew(false);
      return;
    }
    const newRef = await push(ref(db, 'chats'), {
      participants: [user.uid, other.id],
      createdAt: new Date().toISOString(),
      lastMessage: '',
      lastAt: new Date().toISOString()
    });
    setActiveChat({ id: newRef.key, otherId: other.id, lastMessage: '' });
    setShowNew(false);
  };

  const sendMsg = async () => {
    if (!text.trim() || !activeChat) return;
    await push(ref(db, `chats/${activeChat.id}/messages`), {
      senderId: user.uid,
      senderName: profile?.name || 'User',
      text: text.trim(),
      createdAt: new Date().toISOString()
    });
    await update(ref(db, `chats/${activeChat.id}`), {
      lastMessage: text.trim(),
      lastAt: new Date().toISOString()
    });
    setText('');
  };

  const otherUser = (id) => {
    return allUsers.find((u) => u.id === id) || { name: id?.slice(0, 8) || 'User', username: 'user', hue: 200 };
  };

  if (activeChat) {
    const ou = otherUser(activeChat.otherId);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 150px)' }}>
        <div className="row-between" style={{ padding: '10px 0', borderBottom: '1px solid #222' }}>
          <div className="row">
            <button className="iconbtn" onClick={() => setActiveChat(null)}>‹</button>
            <div className="av sm" style={{ background: `hsl(${ou.hue} 55% 42%)` }}>
              {ou.photo ? <img src={ou.photo} alt="" /> : (ou.name || 'U')[0]}
            </div>
            <div>
              <b>{ou.name}</b>
              <div className="small">@{ou.username} - Online</div>
            </div>
          </div>
          <button className="iconbtn">📞</button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {messages.length === 0 ? (
            <p className="small center" style={{ marginTop: 40 }}>Say Hi!<br />First message pampu.</p>
          ) : (
            messages.map((m) => {
              const mine = m.senderId === user.uid;
              return (
                <div
                  key={m.id}
                  style={{
                    alignSelf: mine ? 'flex-end' : 'flex-start',
                    maxWidth: '78%',
                    background: mine ? 'linear-gradient(90deg,#ffc247,#ff5a8a)' : '#1c1c1c',
                    color: '#fff',
                    padding: '10px 14px',
                    borderRadius: mine ? '18px 18px 4px 18px' : '18px 18px 18px 4px'
                  }}
                >
                  {m.sharedItem ? (
                    <div>
                      <div style={{ fontSize: 13, opacity: 0.9 }}>Shared {m.sharedItem.type}</div>
                      {m.sharedItem.media && (
                        <img src={m.sharedItem.media} alt="" style={{ width: 160, height: 200, objectFit: 'cover', borderRadius: 12, marginTop: 6 }} />
                      )}
                      <div style={{ fontSize: 14, marginTop: 4 }}>{m.sharedItem.caption}</div>
                    </div>
                  ) : (
                    m.text
                  )}
                  <div className="small" style={{ textAlign: 'right', marginTop: 4, opacity: 0.7 }}>{timeAgo(m.createdAt)}</div>
                </div>
              );
            })
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, padding: '10px 0' }}>
          <input
            placeholder="Message..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMsg()}
          />
          <button className="pill" style={{ background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff' }} onClick={sendMsg}>
            Send
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="row-between" style={{ padding: '12px 0' }}>
        <b style={{ fontSize: 24 }}>Chat</b>
        <button className="pill" onClick={() => setShowNew(true)}>+ New</button>
      </div>
      <input placeholder="Search chats..." value={search} onChange={(e) => setSearch(e.target.value)} />

      {showNew && (
        <div className="card" style={{ marginTop: 12 }}>
          <div className="row-between">
            <b>Start New Chat</b>
            <button className="iconbtn" onClick={() => setShowNew(false)}>X</button>
          </div>
          {allUsers.filter((u) => u.id !== user.uid).map((u) => (
            <div key={u.id} className="row-between" style={{ padding: '10px 0', borderBottom: '1px solid #222' }}>
              <div className="row">
                <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>
                  {u.photo ? <img src={u.photo} alt="" /> : (u.name || 'U')[0]}
                </div>
                <div>
                  <b>{u.name}</b>
                  <div className="small">@{u.username}</div>
                </div>
              </div>
              <button className="pill" style={{ background: '#fff', color: '#111' }} onClick={() => startChat(u)}>Chat</button>
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: 12 }}>
        {chats.length === 0 ? (
          <p className="small center" style={{ padding: 30 }}>No chats yet.<br />+ New click chesi friend tho matladu.</p>
        ) : (
          chats.filter((c) => (otherUser(c.otherId).name || '').toLowerCase().includes(search.toLowerCase())).map((c) => {
            const ou = otherUser(c.otherId);
            return (
              <div key={c.id} className="card row-between" style={{ marginBottom: 8 }} onClick={() => setActiveChat(c)}>
                <div className="row">
                  <div className="av" style={{ background: `hsl(${ou.hue} 55% 42%)` }}>
                    {ou.photo ? <img src={ou.photo} alt="" /> : (ou.name || 'U')[0]}
                  </div>
                  <div>
                    <b>{ou.name}</b>
                    <div className="small">{c.lastMessage || 'Start chatting...'}</div>
                  </div>
                </div>
                <span className="small">{c.lastAt ? timeAgo(c.lastAt) : ''}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('home');
  const [captureMode, setCaptureMode] = useState(null);
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [toast, setToast] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState({
    notifications: true,
    darkMode: true,
    autoPlay: true,
    dataSaver: false
  });
  const [postMenu, setPostMenu] = useState(null);
  const [recapView, setRecapView] = useState(null);
  const [exportState, setExportState] = useState({ exporting: false, progress: 0, url: '' });

  const showToast = (t, s) => {
    setToast({ t: t, s: s });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const snap = await get(ref(db, `users/${u.uid}`));
        if (snap.exists()) {
          setProfile(snap.val());
        } else {
          const baseName = u.displayName || u.email?.split('@')[0] || 'User';
          const clean = baseName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'user';
          const p = {
            name: baseName,
            username: clean + Math.floor(Math.random() * 99),
            email: u.email || '',
            photo: u.photoURL || '',
            bio: 'RAWLY - Real Time Only',
            hue: Math.floor(Math.random() * 360),
            createdAt: new Date().toISOString()
          };
          await set(ref(db, `users/${u.uid}`), p);
          setProfile(p);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    const u1 = onValue(ref(db, 'posts'), (s) => {
      const v = s.val() || {};
      const list = Object.entries(v).map(([id, p]) => ({ id: id, ...p }));
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setPosts(list);
    });
    const u2 = onValue(ref(db, 'stories'), (s) => {
      const v = s.val() || {};
      const all = Object.entries(v).map(([id, p]) => ({ id: id, ...p }));
      all.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const fresh = all.filter((st) => Date.now() - new Date(st.createdAt).getTime() < 24 * 3600 * 1000);
      setStories(fresh);
    });
    const u3 = onValue(ref(db, 'users'), (s) => {
      const v = s.val() || {};
      setAllUsers(Object.entries(v).map(([id, u]) => ({ id: id, ...u })));
    });
    return () => { u1(); u2(); u3(); };
  }, []);

  const U = (id) => {
    return allUsers.find((x) => x.id === id) || { name: 'User', username: 'user', hue: 200, photo: '' };
  };

  const friends = [];

  const getRecapFor = (uid, dateKey) => {
    const dayPosts = posts.filter((p) => p.userId === uid && p.createdAt?.slice(0, 10) === dateKey);
    const dayStories = stories.filter((s) => s.userId === uid && s.createdAt?.slice(0, 10) === dateKey);
    const moments = [...dayPosts, ...dayStories];
    moments.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    return { moments: moments.slice(0, 10), count: moments.length };
  };

  const getAllRecapDates = (uid) => {
    const keys = new Set();
    const all = [...posts, ...stories];
    all.forEach((x) => {
      if (x.userId === uid && x.createdAt) keys.add(x.createdAt.slice(0, 10));
    });
    return [...keys].sort().reverse();
  };

  const formatRecapDate = (dk) => {
    const d = new Date(dk + 'T12:00:00');
    const today = new Date().toISOString().slice(0, 10);
    const yest = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    if (dk === today) return { label: 'Today', tag: 'Today' };
    if (dk === yest) return { label: 'Yesterday', tag: 'Yesterday' };
    return {
      label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      tag: d.toLocaleDateString('en-IN', { weekday: 'long' })
    };
  };

  const handleExport = async (moments) => {
    if (!moments?.length) return;
    setExportState({ exporting: true, progress: 0, url: '' });
    try {
      const blob = await exportRecapVideo(
        moments,
        { title: `${profile?.name || 'My'} RAWLY Day`, durationPer: 3 },
        (p) => setExportState((s) => ({ ...s, progress: p }))
      );
      const url = URL.createObjectURL(blob);
      setExportState({ exporting: false, progress: 100, url: url });
      showToast('Recap Exported!', 'Download link ready');
    } catch (e) {
      setExportState({ exporting: false, progress: 0, url: '' });
      window.alert('Export Fail: ' + e.message);
    }
  };

  if (loading) {
    return (
      <div className="app splash">
        <div className="logo-premium">RAWLY<span>.</span></div>
        <p className="splash-sub">Loading...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="app">
        <div className="login-wrap">
          <div style={{ textAlign: 'center', paddingTop: 40 }}>
            <div className="logo-premium" style={{ fontSize: 52 }}>RAWLY<span>.</span></div>
            <p style={{ color: '#888', marginTop: 8 }}>Real Time Only - No Filters - No Gallery</p>
          </div>
          <LoginScreen showToast={showToast} />
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="logo-premium">RAWLY<span>.</span></div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="iconbtn" onClick={() => setTab('friends')}>👥</button>
          <button className="iconbtn" onClick={() => setShowSettings(true)}>⚙️</button>
        </div>
      </header>

      <main>
        {tab === 'home' && (
          <HomeTab
            user={user}
            profile={profile}
            posts={posts}
            stories={stories}
            U={U}
            db={db}
            showToast={showToast}
            setTab={setTab}
            setCaptureMode={setCaptureMode}
            onOpenMenu={setPostMenu}
          />
        )}
        {tab === 'discover' && (
          <DiscoverTab posts={posts} U={U} user={user} profile={profile} db={db} showToast={showToast} setTab={setTab} />
        )}
        {tab === 'capture' && (
          <CaptureTab
            setTab={setTab}
            showToast={showToast}
            db={db}
            user={user}
            profile={profile}
            startMode={captureMode}
            onModeUsed={() => setCaptureMode(null)}
            allUsers={allUsers}
          />
        )}
        {tab === 'clips' && (
          <ClipsTab user={user} profile={profile} posts={posts} U={U} db={db} showToast={showToast} setTab={setTab} />
        )}
        {tab === 'chat' && (
          <ChatTab user={user} profile={profile} allUsers={allUsers} friends={friends} db={db} />
        )}
        {tab === 'friends' && (
          <FriendsTab user={user} profile={profile} allUsers={allUsers} showToast={showToast} db={db} setTab={setTab} />
        )}
        {tab === 'profile' && (
          <ProfileTab
            user={user}
            profile={profile}
            friends={friends}
            posts={posts}
            stories={stories}
            showToast={showToast}
            db={db}
            getRecapFor={getRecapFor}
            getAllRecapDates={getAllRecapDates}
            formatRecapDate={formatRecapDate}
            setRecapView={setRecapView}
            onExport={handleExport}
            exportState={exportState}
            onOpenSettings={() => setShowSettings(true)}
          />
        )}
      </main>

      <nav className="bnav">
        <button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}>
          <span className="bnav-ico">🏠</span>Home
        </button>
        <button className={tab === 'discover' ? 'on' : ''} onClick={() => setTab('discover')}>
          <span className="bnav-ico">🔍</span>Discover
        </button>
        <button className="bnav-center" onClick={() => setTab('capture')}>
          <span className="bnav-ico">📸</span>Capture
        </button>
        <button className={tab === 'clips' ? 'on' : ''} onClick={() => setTab('clips')}>
          <span className="bnav-ico">🎬</span>Clips
        </button>
        <button className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}>
          <span className="bnav-ico">💬</span>Chat
        </button>
        <button className={tab === 'profile' ? 'on' : ''} onClick={() => setTab('profile')}>
          <span className="bnav-ico">👤</span>Profile
        </button>
      </nav>

      {toast && (
        <div className="toast">
          <span style={{ fontSize: 22 }}>✅</span>
          <div>
            <b style={{ fontSize: 14 }}>{toast.t}</b>
            <div className="small">{toast.s}</div>
          </div>
        </div>
      )}

      {showSettings && (
        <div className="backdrop" onClick={() => setShowSettings(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="handle" />
            <div className="row-between">
              <b style={{ fontSize: 20 }}>Settings</b>
              <button className="iconbtn" onClick={() => setShowSettings(false)}>X</button>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
              <div className="av" style={{ background: `hsl(${profile?.hue || 20} 55% 42%)` }}>
                {profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'U')[0]}
              </div>
              <div>
                <b>{profile?.name}</b>
                <div className="small">@{profile?.username}</div>
              </div>
            </div>

            <div className="set-list" style={{ marginTop: 14 }}>
              {[
                { k: 'notifications', label: 'Notifications', desc: 'Push notifications' },
                { k: 'darkMode', label: 'Dark Mode', desc: 'Always dark' },
                { k: 'autoPlay', label: 'Auto Play Videos', desc: 'Clips auto play' },
                { k: 'dataSaver', label: 'Data Saver', desc: 'Low quality media' }
              ].map((r) => (
                <div
                  key={r.k}
                  className="set-row"
                  onClick={() => setSettings((s) => ({ ...s, [r.k]: !s[r.k] }))}
                >
                  <div style={{ flex: 1 }}>
                    <b style={{ fontSize: 15 }}>{r.label}</b>
                    <div className="small">{r.desc}</div>
                  </div>
                  <button className={`toggle ${settings[r.k] ? 'on' : ''}`} />
                </div>
              ))}
            </div>

            <button
              className="pill"
              style={{ width: '100%', marginTop: 14, background: '#ff3b30', color: '#fff' }}
              onClick={async () => { await signOut(auth); setShowSettings(false); }}
            >
              Log Out
            </button>
          </div>
        </div>
      )}

      {postMenu && (
        <div className="backdrop" onClick={() => setPostMenu(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="handle" />
            <div className="row-between">
              <b style={{ fontSize: 18 }}>Post Options</b>
              <button className="iconbtn" onClick={() => setPostMenu(null)}>X</button>
            </div>
            <div className="set-list" style={{ marginTop: 12 }}>
              <div className="set-row" onClick={() => { setPostMenu(null); showToast('Saved', 'Post saved to collection'); }}>
                <span>🔖</span><b>Save Post</b>
              </div>
              <div className="set-row" onClick={() => { setPostMenu(null); showToast('Link Copied', ''); }}>
                <span>🔗</span><b>Copy Link</b>
              </div>
              <div className="set-row" onClick={() => { setPostMenu(null); showToast('Reported', 'Thanks for reporting'); }}>
                <span>🚩</span><b>Report</b>
              </div>
              {postMenu.userId === user.uid && (
                <div
                  className="set-row"
                  onClick={async () => {
                    await remove(ref(db, `posts/${postMenu.id}`));
                    setPostMenu(null);
                    showToast('Deleted', 'Post deleted');
                  }}
                >
                  <span>🗑️</span><b style={{ color: '#ff3b30' }}>Delete Post</b>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {recapView && (
        <RecapViewer
          recapView={recapView}
          onClose={() => setRecapView(null)}
          getRecapFor={getRecapFor}
          posts={posts}
          stories={stories}
          user={user}
          profile={profile}
          db={db}
          onExport={handleExport}
          exportState={exportState}
        />
      )}
    </div>
  );
}

function LoginScreen({ showToast }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignup, setIsSignup] = useState(false);
  const [busy, setBusy] = useState(false);

  const doGoogle = async () => {
    try {
      setBusy(true);
      await signInWithPopup(auth, googleProvider);
    } catch (e) {
      showToast('Google Login Fail', e.message);
    } finally {
      setBusy(false);
    }
  };

  const doEmail = async () => {
    if (!email.includes('@') || password.length < 6) {
      showToast('Check Details', 'Valid email + 6+ char password ivvu');
      return;
    }
    try {
      setBusy(true);
      if (isSignup) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (e) {
      showToast('Fail', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-card">
      <h2>{isSignup ? 'Create Account' : 'Welcome Back'}</h2>
      <p className="small">{isSignup ? 'RAWLY lo join avvu - Real Time Only' : 'Login chesi real moments chudu'}</p>
      <button className="google-btn" style={{ marginTop: 16 }} onClick={doGoogle} disabled={busy}>
        {busy ? '...' : 'G Continue with Google'}
      </button>
      <div className="login-divider">OR</div>
      <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input
        type="password"
        placeholder="Password (6+ chars)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        style={{ marginTop: 10 }}
      />
      <button
        className="pill large"
        style={{ width: '100%', background: 'linear-gradient(90deg,#ffc247,#ff5a8a)', color: '#fff', padding: 14, marginTop: 14 }}
        onClick={doEmail}
        disabled={busy}
      >
        {busy ? 'Please wait...' : isSignup ? 'Sign Up' : 'Log In'}
      </button>
      <p className="small center" style={{ marginTop: 12 }} onClick={() => setIsSignup(!isSignup)}>
        {isSignup ? 'Already have account? Log In' : 'No account? Sign Up'}
      </p>
    </div>
  );
}

async function exportRecapVideo(moments, opts, onProgress) {
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d');
  const stream = canvas.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
  const chunks = [];
  rec.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  const done = new Promise((res) => {
    rec.onstop = () => res(new Blob(chunks, { type: 'video/webm' }));
  });
  rec.start();

  const loadImg = (src) => {
    return new Promise((r) => {
      if (!src || !isImgUrl(src)) return r(null);
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => r(im);
      im.onerror = () => r(null);
      im.src = src;
    });
  };

  for (let i = 0; i < moments.length; i++) {
    const m = moments[i];
    const img = await loadImg(m.media);
    const front = await loadImg(m.frontMedia);
    const frames = (opts.durationPer || 3) * 30;
    for (let f = 0; f < frames; f++) {
      ctx.fillStyle = '#111';
      ctx.fillRect(0, 0, 720, 1280);
      if (img) {
        ctx.drawImage(img, 0, 0, 720, 1280);
      } else {
        ctx.fillStyle = '#222';
        ctx.fillRect(0, 0, 720, 1280);
        ctx.fillStyle = '#fff';
        ctx.font = '60px Arial';
        ctx.fillText('📸', 320, 640);
      }
      if (front) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(36, 36, 190, 250, 18);
        ctx.clip();
        ctx.drawImage(front, 36, 36, 190, 250);
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.fillRect(0, 1080, 720, 200);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 34px Arial';
      ctx.fillText(opts.title || 'My RAWLY Day', 36, 1140);
      ctx.font = '26px Arial';
      ctx.fillText((m.caption || '').slice(0, 40), 36, 1185);
      ctx.font = '22px Arial';
      ctx.fillText(`${i + 1}/${moments.length}`, 36, 1230);
      await new Promise((r) => setTimeout(r, 1000 / 30));
      if (onProgress) {
        onProgress(Math.round(((i + f / frames) / moments.length) * 100));
      }
    }
  }
  rec.stop();
  return done;
}

function RecapViewer({ recapView, onClose, getRecapFor, posts, stories, user, profile, db, onExport, exportState }) {
  const [idx, setIdx] = useState(0);
  const recap = getRecapFor(recapView.uid, recapView.dateKey);
  const moments = recap.moments;
  const m = moments[idx];

  useEffect(() => {
    if (!moments.length) return;
    const t = setTimeout(() => {
      if (idx + 1 >= moments.length) onClose();
      else setIdx(idx + 1);
    }, 3500);
    return () => clearTimeout(t);
  }, [idx, moments.length, onClose]);

  if (!moments.length) {
    return (
      <div className="backdrop" onClick={onClose}>
        <div className="sheet" onClick={(e) => e.stopPropagation()}>
          <div className="handle" />
          <p className="small center" style={{ padding: 20 }}>Ee roju moments levu.</p>
          <button className="pill" style={{ width: '100%' }} onClick={onClose}>Close</button>
        </div>
      </div>
    );
  }

  return (
    <div className="story-viewer">
      <div className="progress">
        {moments.map((_, i) => (
          <i key={i}>
            <b style={{ width: i < idx ? '100%' : i === idx ? '30%' : '0%' }} />
          </i>
        ))}
      </div>
      <div className="row-between" style={{ padding: '6px 10px' }}>
        <div className="row">
          <div className="av sm" style={{ background: 'hsl(20 55% 42%)' }}>
            {profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || 'U')[0]}
          </div>
          <b>{profile?.name} - Recap</b>
          <span className="small">{recapView.dateKey}</span>
        </div>
        <button className="iconbtn" onClick={onClose}>X</button>
      </div>

      <div
        style={{ flex: 1, background: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }}
        onClick={() => {
          if (idx + 1 >= moments.length) onClose();
          else setIdx(idx + 1);
        }}
      >
        {m && (
          isImgUrl(m.media) ? (
            <img src={m.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : isVidUrl(m.media) ? (
            <video src={m.media} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <span style={{ fontSize: 60 }}>📸</span>
          )
        )}
        {m?.frontMedia && (
          <div className="bereal-pip">
            {isVidUrl(m.frontMedia) ? (
              <video src={m.frontMedia} autoPlay loop playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <img src={m.frontMedia} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            )}
          </div>
        )}
        <div style={{ position: 'absolute', left: 12, bottom: 16, right: 12 }}>
          <b style={{ textShadow: '0 1px 6px #000' }}>{m?.caption || ''}</b>
          <div className="small" style={{ color: '#ddd' }}>{idx + 1}/{moments.length} - {m?.type}</div>
        </div>
      </div>

      <div style={{ padding: 12, display: 'flex', gap: 8 }}>
        <button
          className="pill"
          style={{ flex: 1, background: '#fff', color: '#111' }}
          onClick={() => onExport(moments)}
          disabled={exportState.exporting}
        >
          {exportState.exporting ? `Exporting ${exportState.progress}%...` : 'Export as Video'}
        </button>
        <button className="pill" style={{ flex: 1 }} onClick={onClose}>Close</button>
      </div>

      {exportState.url && (
        <div style={{ padding: '0 12px 12px', textAlign: 'center' }}>
          <a href={exportState.url} download="rawly-recap.webm" style={{ color: '#ffc247' }}>
            Download Video
          </a>
        </div>
      )}
    </div>
  );
}
