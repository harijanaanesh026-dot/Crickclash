import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, set, push, update, remove } from 'firebase/database';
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
const db = getDatabase(app);

function hue(h) {
  return `hsl(${h} 55% 55%)`;
}

function timeAgo(t) {
  if (!t) return '';
  const d = Date.now() - new Date(t).getTime();
  const m = Math.floor(d / 60000);
  if (m < 1) return 'now';
  if (m < 60) return m + 'm';
  const h = Math.floor(m / 60);
  if (h < 24) return h + 'h';
  return Math.floor(h / 24) + 'd';
}

function todayKey() {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

function randomTimeInWindow(uid, dateKey, kind, from, to) {
  const seedStr = uid + dateKey + kind;
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) % 1000000;
  }
  const fromM = parseInt(from.split(':')[0]) * 60 + parseInt(from.split(':')[1]);
  const toM = parseInt(to.split(':')[0]) * 60 + parseInt(to.split(':')[1]);
  const diff = Math.max(30, toM - fromM);
  const pick = fromM + (seed % diff);
  const hh = String(Math.floor(pick / 60)).padStart(2, '0');
  const mm = String(pick % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [tab, setTab] = useState('home');
  const [users, setUsers] = useState({});
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [friendReqs, setFriendReqs] = useState([]);
  const [friends, setFriends] = useState([]);
  const [chats, setChats] = useState([]);
  const [toast, setToast] = useState(null);
  const [settings, setSettings] = useState({
    photo: { on: true, from: '07:00', to: '11:00', alert: '' },
    reel: { on: true, from: '12:00', to: '16:00', alert: '' },
    story: { on: true, from: '17:00', to: '21:00', alert: '' }
  });
  const [recapView, setRecapView] = useState(null);
  const [exportState, setExportState] = useState({ exporting: false, progress: 0, url: null });
  const [loginName, setLoginName] = useState('');
  const [loginUser, setLoginUser] = useState('');
  const [isSignup, setIsSignup] = useState(false);

  const U = (uid) => users[uid] || { name: 'User', username: 'user', hue: 20 };

  const showToast = (title, msg, kind) => {
    setToast({ title, msg, kind });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const off = onValue(ref(db, 'users'), s => {
      setUsers(s.val() || {});
    });
    return () => off();
  }, []);

  useEffect(() => {
    const off = onValue(ref(db, 'posts'), s => {
      const v = s.val() || {};
      const list = Object.entries(v).map(([id, p]) => ({ id, ...p }));
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setPosts(list);
    });
    return () => off();
  }, []);

  useEffect(() => {
    const off = onValue(ref(db, 'stories'), s => {
      const v = s.val() || {};
      const list = Object.entries(v).map(([id, s2]) => ({ id, ...s2 }));
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setStories(list);
    });
    return () => off();
  }, []);

  useEffect(() => {
    if (!user) return;
    const off = onValue(ref(db, 'friend_requests'), s => {
      const v = s.val() || {};
      const list = Object.entries(v).map(([id, r]) => ({ id, ...r }));
      setFriendReqs(list);
      const fr = list.filter(r => r.status === 'accepted' && (r.fromId === user.uid || r.toId === user.uid));
      const ids = fr.map(r => r.fromId === user.uid ? r.toId : r.fromId);
      setFriends(ids.map(id => ({ id, ...users[id] })).filter(x => x.name));
    });
    return () => off();
  }, [user, users]);

  useEffect(() => {
    if (!user) return;
    const off = onValue(ref(db, 'chats'), s => {
      const v = s.val() || {};
      const list = Object.entries(v).map(([id, c]) => ({ id, ...c }));
      setChats(list);
    });
    return () => off();
  }, [user]);

  const getRecapFor = (uid, dateKey) => {
    const dayPosts = posts.filter(p => p.userId === uid && p.createdAt.slice(0, 10) === dateKey);
    const dayStories = stories.filter(s => s.userId === uid && s.createdAt.slice(0, 10) === dateKey);
    const moments = [...dayPosts, ...dayStories].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    return {
      moments,
      photos: dayPosts.filter(p => p.type === 'photo' || p.type === 'REAL').length,
      reels: dayPosts.filter(p => p.type === 'reel' || p.type === 'REEL').length,
      stories: dayStories.length
    };
  };

  const getAllRecapDates = (uid) => {
    const keys = new Set([
      ...posts.filter(p => p.userId === uid).map(p => p.createdAt.slice(0, 10)),
      ...stories.filter(s => s.userId === uid).map(s => s.createdAt.slice(0, 10))
    ]);
    return [...keys].sort().reverse();
  };

  const formatRecapDate = (dateKey) => {
    const today = todayKey();
    const y = new Date();
    y.setDate(y.getDate() - 1);
    const yKey = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
    if (dateKey === today) return { label: 'Today', tag: 'Today' };
    if (dateKey === yKey) return { label: 'Yesterday', tag: 'Yesterday' };
    return { label: dateKey, tag: dateKey.slice(5) };
  };

  const handleExport = async (moments, dateKey) => {
    if (!moments.length) {
      showToast('No moments', 'Post chesi malli try chey');
      return;
    }
    setExportState({ exporting: true, progress: 0, url: null });
    const blob = await exportRecapVideo(moments, {
      durationPer: 3,
      title: 'My REAL Day',
      username: profile?.username || 'user',
      dateLabel: dateKey
    }, (p) => setExportState(prev => ({ ...prev, progress: p })));
    const url = URL.createObjectURL(blob);
    setExportState({ exporting: false, progress: 100, url });
    await exportRecapVideoToClips(blob, {
      moments,
      user,
      profile,
      db,
      showToast,
      title: 'My REAL Day',
      dateLabel: dateKey
    });
  };

  const handleLogin = async () => {
    if (!loginUser.trim()) return;
    const uid = loginUser.trim().toLowerCase();
    const existing = users[uid];
    if (isSignup) {
      if (existing) {
        showToast('Already exists', 'Login chey');
        return;
      }
      await set(ref(db, `users/${uid}`), {
        name: loginName || loginUser,
        username: loginUser,
        bio: 'Real moments only ✨',
        hue: Math.floor(Math.random() * 360),
        createdAt: new Date().toISOString()
      });
      setUser({ uid });
      setProfile({ name: loginName || loginUser, username: loginUser, bio: 'Real moments only ✨' });
    } else {
      if (!existing) {
        showToast('User ledu', 'Signup chey');
        return;
      }
      setUser({ uid });
      setProfile(existing);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setProfile(null);
    setTab('home');
  };

  if (!user) {
    return (
      <div className="app">
        <div className="login">
          <div className="logo" style={{ fontSize: 42 }}>REAL<i>.</i></div>
          <p className="tagline">Three moments a day. No filters. Only Real.</p>
          <div className="card">
            <input value={loginUser} onChange={e => setLoginUser(e.target.value)} placeholder="Username" />
            {isSignup && <input value={loginName} onChange={e => setLoginName(e.target.value)} placeholder="Full Name" style={{ marginTop: 8 }} />}
            <button className="pill" style={{ width: '100%', marginTop: 12, background: 'var(--amber)', color: '#111' }} onClick={handleLogin}>
              {isSignup ? 'Create Account - Real' : 'Login - Real'}
            </button>
            <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => setIsSignup(!isSignup)}>
              {isSignup ? 'Already have account? Login' : 'New? Signup'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <main>
        {tab === 'home' && (
          <HomeTab posts={posts} stories={stories} U={U} user={user} profile={profile} db={db} showToast={showToast} setTab={setTab} />
        )}
        {tab === 'clips' && (
          <ClipsTab user={user} profile={profile} db={db} showToast={showToast} setTab={setTab} />
        )}
        {tab === 'capture' && (
          <CaptureTab user={user} profile={profile} db={db} showToast={showToast} setTab={setTab} />
        )}
        {tab === 'chat' && (
          <ChatTab user={user} profile={profile} users={users} friends={friends} friendReqs={friendReqs} chats={chats} db={db} showToast={showToast} />
        )}
        {tab === 'friends' && (
          <FriendsTab user={user} profile={profile} users={users} friendReqs={friendReqs} friends={friends} db={db} showToast={showToast} />
        )}
        {tab === 'profile' && (
          <ProfileTab user={user} profile={profile} friends={friends} posts={posts} stories={stories} onLogout={handleLogout} settings={settings} setSettings={setSettings} showToast={showToast} db={db} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={handleExport} exportState={exportState} />
        )}
      </main>

      <nav className="bnav">
        <button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}>🏠<span>Home</span></button>
        <button className={tab === 'clips' ? 'on' : ''} onClick={() => setTab('clips')}>▶️<span>Clips</span></button>
        <button className={tab === 'capture' ? 'on' : ''} onClick={() => setTab('capture')}>📸<span>Capture</span></button>
        <button className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}>💬<span>Chat</span></button>
        <button className={tab === 'friends' ? 'on' : ''} onClick={() => setTab('friends')}>👥<span>Friends</span></button>
        <button className={tab === 'profile' ? 'on' : ''} onClick={() => setTab('profile')}>👤<span>Profile</span></button>
      </nav>

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          <div style={{ fontSize: 22 }}>🔔</div>
          <div>
            <b>{toast.title}</b>
            <div className="small" style={{ color: '#ddd' }}>{toast.msg}</div>
          </div>
        </div>
      )}

      {recapView && (
        <RecapViewer recapView={recapView} onClose={() => setRecapView(null)} getRecapFor={getRecapFor} formatRecapDate={formatRecapDate} U={U} posts={posts} stories={stories} user={user} friends={friends} profile={profile} showToast={showToast} db={db} setTab={setTab} onExport={handleExport} exportState={exportState} />
      )}
    </div>
  );
}

function HomeTab({ posts, stories, U, user, profile, db, showToast, setTab }) {
  const [filter, setFilter] = useState('all');
  const [storyIdx, setStoryIdx] = useState(0);
  const [showStory, setShowStory] = useState(false);

  const filtered = filter === 'all' ? posts : posts.filter(p => {
    if (filter === 'photo') return p.type === 'photo' || p.type === 'REAL';
    if (filter === 'reel') return p.type === 'reel' || p.type === 'REEL';
    return true;
  });

  return (
    <>
      <div className="topbar">
        <div className="logo">REAL<i>.</i></div>
        <button className="iconbtn" onClick={() => setTab('profile')}>👤</button>
      </div>

      <div className="stories">
        <div className="story-item" onClick={() => setTab('capture')}>
          <div className="ring">
            <div className="av" style={{ background: 'hsl(20 55% 42%)' }}>+</div>
          </div>
          <span>Your Story</span>
        </div>
        {stories.slice(0, 12).map((s, i) => {
          const u = U(s.userId);
          return (
            <div key={s.id} className="story-item" onClick={() => { setStoryIdx(i); setShowStory(true); }}>
              <div className="ring">
                <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}</div>
              </div>
              <span>{u.name}</span>
            </div>
          );
        })}
      </div>

      <div className="chiprow">
        {['all', 'photo', 'reel'].map(f => (
          <button key={f} className={`chip ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>{f.toUpperCase()}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="small center">No posts yet.<br />Tap Capture to post your first REAL!</p>
      ) : filtered.map(p => (
        <PostCard key={p.id} p={p} user={user} profile={profile} U={U} db={db} showToast={showToast} setTab={setTab} />
      ))}

      {showStory && (
        <StoryViewer stories={stories} idx={storyIdx} setIdx={setStoryIdx} onClose={() => setShowStory(false)} U={U} hue={hue} timeAgo={timeAgo} />
      )}
    </>
  );
  }

function ChatTab({ user, profile, users, friends, friendReqs, chats, db, showToast }) {
  const [selected, setSelected] = useState(null);
  const [msg, setMsg] = useState('');
  const [search, setSearch] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [editId, setEditId] = useState(null);
  const [editText, setEditText] = useState('');
  const [showVoice, setShowVoice] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceBlob, setVoiceBlob] = useState(null);
  const [voiceUrl, setVoiceUrl] = useState(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [typing, setTyping] = useState({});
  const [onlineUsers, setOnlineUsers] = useState({});
  const [blocked, setBlocked] = useState([]);

  const mediaRecRef = useRef(null);
  const chunksRef = useRef([]);
  const chatEndRef = useRef(null);

  const getChatId = (a, b) => {
    return [a, b].sort().join('_');
  };

  const selectedFriend = selected ? users[selected] : null;

  const selectedChatId = selected ? getChatId(user.uid, selected) : null;

  const selectedMessages = selectedChatId
    ? chats.filter(c => c.chatId === selectedChatId).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    : [];

  useEffect(() => {
    if (!selected) return;
    const off = onValue(ref(db, `typing/${getChatId(user.uid, selected)}`), s => {
      setTyping(s.val() || {});
    });
    return () => off();
  }, [selected, user.uid]);

  useEffect(() => {
    const off = onValue(ref(db, 'presence'), s => {
      setOnlineUsers(s.val() || {});
    });
    return () => off();
  }, [db]);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedMessages.length, selected]);

  const sendTyping = async () => {
    if (!selected) return;
    await set(ref(db, `typing/${getChatId(user.uid, selected)}/${user.uid}`), true);
    setTimeout(async () => {
      await remove(ref(db, `typing/${getChatId(user.uid, selected)}/${user.uid}`));
    }, 2000);
  };

  const sendMessage = async () => {
    if (!msg.trim() || !selected) return;
    const chatId = getChatId(user.uid, selected);
    await push(ref(db, 'chats'), {
      chatId,
      fromId: user.uid,
      fromUsername: profile?.username,
      toId: selected,
      text: msg.trim(),
      type: 'text',
      replyTo: replyTo ? { id: replyTo.id, text: replyTo.text, fromUsername: replyTo.fromUsername } : null,
      createdAt: new Date().toISOString(),
      read: false,
      deleted: false
    });
    setMsg('');
    setReplyTo(null);
  };

  const sendVoice = async () => {
    if (!voiceBlob || !selected) return;
    const chatId = getChatId(user.uid, selected);
    const reader = new FileReader();
    reader.onload = async () => {
      await push(ref(db, 'chats'), {
        chatId,
        fromId: user.uid,
        fromUsername: profile?.username,
        toId: selected,
        text: '🎤 Voice Message',
        type: 'voice',
        audio: reader.result,
        createdAt: new Date().toISOString(),
        read: false,
        deleted: false
      });
      setVoiceBlob(null);
      setVoiceUrl(null);
      setShowVoice(false);
    };
    reader.readAsDataURL(voiceBlob);
  };

  const startVoiceRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      mediaRecRef.current = rec;
      chunksRef.current = [];
      rec.ondataavailable = e => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setVoiceBlob(blob);
        setVoiceUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach(t => t.stop());
      };
      rec.start();
      setIsRecording(true);
    } catch (e) {
      showToast('Mic Allow Chey', 'Voice kosam mic kavali');
    }
  };

  const stopVoiceRec = () => {
    if (mediaRecRef.current) {
      mediaRecRef.current.stop();
      setIsRecording(false);
    }
  };

  const deleteMessage = async (mid) => {
    if (!window.confirm('Delete this message?')) return;
    await update(ref(db, `chats/${mid}`), { deleted: true, text: 'This message was deleted' });
  };

  const editMessage = async () => {
    if (!editText.trim()) return;
    await update(ref(db, `chats/${editId}`), { text: editText.trim(), edited: true });
    setEditId(null);
    setEditText('');
  };

  const markRead = async (m) => {
    if (m.toId === user.uid && !m.read) {
      await update(ref(db, `chats/${m.id}`), { read: true });
    }
  };

  useEffect(() => {
    selectedMessages.forEach(m => markRead(m));
  }, [selectedMessages]);

  const blockUser = async (uid) => {
    if (window.confirm('Block this user?')) {
      setBlocked(prev => [...prev, uid]);
      showToast('Blocked', 'User blocked');
      setSelected(null);
    }
  };

  if (!selected) {
    return (
      <>
        <div className="topbar">
          <div className="logo">REAL<i>.</i></div>
          <span className="small">Chats</span>
        </div>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search friends..." />
        <div style={{ marginTop: 12 }}>
          {friends.length === 0 ? (
            <p className="small center">No friends yet.<br />Friends Tab lo add chey.</p>
          ) : friends.filter(f => !blocked.includes(f.id) && (f.name || '').toLowerCase().includes(search.toLowerCase())).map(f => {
            const last = chats.filter(c => c.chatId === getChatId(user.uid, f.id)).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
            const unread = chats.filter(c => c.chatId === getChatId(user.uid, f.id) && c.toId === user.uid && !c.read).length;
            const isOnline = onlineUsers[f.id];
            return (
              <div key={f.id} className="card row-between" style={{ cursor: 'pointer' }} onClick={() => setSelected(f.id)}>
                <div className="row">
                  <div className="av" style={{ background: `hsl(${f.hue || 20} 55% 42%)` }}>
                    {(f.name || 'U')[0]}
                    {isOnline && <span className="dot" />}
                  </div>
                  <div>
                    <b>{f.name} {isOnline && <span className="dot2" />}</b>
                    <div className="small">{last ? (last.deleted ? 'Deleted message' : last.text.slice(0, 30)) : 'No messages yet'}</div>
                  </div>
                </div>
                {unread > 0 && <span style={{ background: 'var(--pink)', color: '#fff', fontSize: 11, padding: '3px 8px', borderRadius: 999 }}>{unread}</span>}
              </div>
            );
          })}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={() => setSelected(null)}>←</button>
        <div className="row">
          <div className="av" style={{ background: `hsl(${selectedFriend?.hue || 20} 55% 42%)` }}>
            {(selectedFriend?.name || 'U')[0]}
            {onlineUsers[selected] && <span className="dot" />}
          </div>
          <div>
            <b>{selectedFriend?.name}</b>
            <div className="small">{onlineUsers[selected] ? 'Online' : 'Offline'} • @{selectedFriend?.username}</div>
          </div>
        </div>
        <button className="iconbtn" onClick={() => blockUser(selected)}>🚫</button>
      </div>

      <div style={{ minHeight: '55vh', padding: '10px 2px' }}>
        {selectedMessages.length === 0 ? (
          <p className="small center">No messages yet.<br />Say Hi - Real ga!</p>
        ) : selectedMessages.map(m => {
          const isMe = m.fromId === user.uid;
          return (
            <div key={m.id} className={`bubble ${isMe ? 'me' : 'them'} ${m.deleted ? 'deleted' : ''}`}>
              {m.replyTo && (
                <div className="quote">
                  <b>{m.replyTo.fromUsername}:</b> {m.replyTo.text}
                </div>
              )}
              {m.type === 'voice' && m.audio ? (
                <audio controls src={m.audio} style={{ width: '100%' }} />
              ) : (
                <div>{m.text} {m.edited && <span className="small"> (edited)</span>}</div>
              )}
              <div className="small" style={{ marginTop: 4, color: isMe ? '#ddd' : '#888' }}>
                {new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} {isMe && <span className={`tick ${m.read ? 'read' : ''}`}>{m.read ? '✓✓' : '✓'}</span>}
              </div>
              {!m.deleted && (
                <div className="msg-actions" style={{ display: 'flex' }}>
                  <button className="small" onClick={() => setReplyTo(m)}>↩ Reply</button>
                  {isMe && <button className="small" onClick={() => { setEditId(m.id); setEditText(m.text); }}>✏️ Edit</button>}
                  {isMe && <button className="small" onClick={() => deleteMessage(m.id)}>🗑 Delete</button>}
                </div>
              )}
            </div>
          );
        })}
        <div ref={chatEndRef} />
        {Object.keys(typing).some(k => k !== user.uid && typing[k]) && (
          <p className="small">Typing...</p>
        )}
      </div>

      {replyTo && (
        <div className="card row-between" style={{ marginBottom: 6, padding: '8px 12px' }}>
          <span className="small">Replying to: <b>{replyTo.text}</b></span>
          <button onClick={() => setReplyTo(null)}>✕</button>
        </div>
      )}

      {editId && (
        <div className="card row-between" style={{ marginBottom: 6 }}>
          <input value={editText} onChange={e => setEditText(e.target.value)} />
          <button className="pill" onClick={editMessage}>Save</button>
          <button className="pill" onClick={() => setEditId(null)}>Cancel</button>
        </div>
      )}

      {showVoice && (
        <div className="card center">
          <b>🎤 Voice Message</b>
          {!voiceUrl ? (
            <>
              {!isRecording ? (
                <button className="pill" style={{ width: '100%', marginTop: 8, background: 'var(--danger)', color: '#fff' }} onClick={startVoiceRec}>● Start Recording</button>
              ) : (
                <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={stopVoiceRec}>⏹ Stop</button>
              )}
            </>
          ) : (
            <>
              <audio controls src={voiceUrl} style={{ width: '100%', marginTop: 8 }} />
              <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                <button className="pill" style={{ flex: 1, background: 'var(--green)', color: '#fff' }} onClick={sendVoice}>Send Voice</button>
                <button className="pill" onClick={() => { setVoiceUrl(null); setVoiceBlob(null); }}>Retake</button>
              </div>
            </>
          )}
          <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => setShowVoice(false)}>Close</button>
        </div>
      )}

      {showEmoji && (
        <div className="card" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {['❤️', '🔥', '😂', '😍', '👍', '🙏', '✨', '🎉'].map(e => (
            <button key={e} style={{ fontSize: 24, border: 'none', background: 'none', cursor: 'pointer' }} onClick={() => { setMsg(prev => prev + e); setShowEmoji(false); }}>{e}</button>
          ))}
        </div>
      )}

      <div className="chat-input">
        <button className="iconbtn" onClick={() => setShowEmoji(!showEmoji)}>😊</button>
        <button className="iconbtn" onClick={() => setShowVoice(!showVoice)}>🎤</button>
        <input value={msg} onChange={e => { setMsg(e.target.value); sendTyping(); }} placeholder="Message..." onKeyDown={e => e.key === 'Enter' && sendMessage()} />
        <button className="send" onClick={sendMessage}>➤</button>
      </div>
    </>
  );
}

function CaptureTab({ user, profile, db, showToast, setTab }) {
  const [mode, setMode] = useState('photo');
  const [caption, setCaption] = useState('');
  const [hasMusic, setHasMusic] = useState(false);
  const [musicTitle, setMusicTitle] = useState('Chill Vibe');
  const [musicArtist, setMusicArtist] = useState('REAL Music');
  const [musicVolume, setMusicVolume] = useState(80);
  const [originalVolume, setOriginalVolume] = useState(100);
  const [musicUrl, setMusicUrl] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const [preview, setPreview] = useState(null);
  const [previewType, setPreviewType] = useState('photo');
  const [cameraOn, setCameraOn] = useState(false);
  const [facing, setFacing] = useState('user');
  const [flash, setFlash] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  const DATA_VIDEO = 'data:' + 'video';
  const DATA_IMAGE = 'data:' + 'image';

  const startCamera = async () => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: 720, height: 1280 },
        audio: true
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraOn(true);
    } catch (e) {
      showToast('Camera Allow Chey', 'Camera permission kavali');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setCameraOn(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = videoRef.current.videoWidth || 720;
    canvas.height = videoRef.current.videoHeight || 1280;
    const ctx = canvas.getContext('2d');
    if (flash) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setPreview(dataUrl);
    setPreviewType('photo');
    stopCamera();
  };

  const startRecording = () => {
    if (!streamRef.current) return;
    chunksRef.current = [];
    const rec = new MediaRecorder(streamRef.current, { mimeType: 'video/webm' });
    recorderRef.current = rec;
    rec.ondataavailable = e => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const reader = new FileReader();
      reader.onload = () => {
        setPreview(reader.result);
        setPreviewType('reel');
      };
      reader.readAsDataURL(blob);
      setIsRecording(false);
      setRecordTime(0);
      if (timerRef.current) clearInterval(timerRef.current);
      stopCamera();
    };
    rec.start();
    setIsRecording(true);
    setRecordTime(0);
    timerRef.current = setInterval(() => {
      setRecordTime(prev => {
        if (prev >= 30) {
          stopRecording();
          return prev;
        }
        return prev + 1;
      });
    }, 1000);
  };

  const stopRecording = () => {
    if (recorderRef.current && isRecording) {
      recorderRef.current.stop();
    }
  };

  const publishPost = async () => {
    if (!preview) {
      showToast('Mundhu Capture Chey', 'Photo / Video teesko');
      return;
    }
    const type = mode === 'photo' ? 'photo' : mode === 'reel' ? 'reel' : 'story';
    if (type === 'story') {
      await push(ref(db, 'stories'), {
        userId: user.uid,
        media: preview,
        caption,
        hue: Math.floor(Math.random() * 360),
        viewers: 0,
        createdAt: new Date().toISOString()
      });
      showToast('Story Posted!', '24h lo expire avthundi');
    } else {
      const isVideoPost = previewType === 'reel' || preview.startsWith(DATA_VIDEO);
      await push(ref(db, 'posts'), {
        userId: user.uid,
        type: isVideoPost ? 'reel' : 'photo',
        media: preview,
        caption,
        hue: Math.floor(Math.random() * 360),
        hasMusic,
        musicTitle: hasMusic ? musicTitle : '',
        musicArtist: hasMusic ? musicArtist : '',
        musicVolume: hasMusic ? musicVolume : 0,
        originalVolume: hasMusic ? originalVolume : 100,
        musicUrl: hasMusic ? musicUrl : '',
        late: false,
        createdAt: new Date().toISOString()
      });
      showToast('Posted!', 'Nee REAL moment live ayindhi');
    }
    setPreview(null);
    setCaption('');
    setHasMusic(false);
    if (setTab) setTab('home');
  };

  const publishToClipsAlso = async () => {
    if (!preview) return;
    const isVid = previewType === 'reel' || preview.startsWith(DATA_VIDEO);
    if (!isVid) {
      showToast('Only Video', 'Photo ni Clips lo pettalem');
      return;
    }
    await push(ref(db, 'clips'), {
      videoURL: preview,
      media: preview,
      caption: caption || 'My REAL moment',
      music: hasMusic ? musicTitle : 'No Music',
      userId: user.uid,
      userName: profile?.name || profile?.username || 'User',
      userPhoto: profile?.photo || '',
      isRealCamera: true,
      createdAt: new Date().toISOString(),
      likes: 0,
      appreciates: 0,
      commentsCount: 0
    });
    showToast('REAL CLIPS Ki Kuda Vellindhi!', 'Clips Tab lo chudu');
  };

  return (
    <>
      <div className="topbar">
        <div className="logo">REAL<i>.</i></div>
        <span className="small">Capture - Real Only</span>
      </div>

      <div className="seg">
        <button className={mode === 'photo' ? 'on photo' : ''} onClick={() => setMode('photo')}>📷 Photo</button>
        <button className={mode === 'reel' ? 'on reel' : ''} onClick={() => setMode('reel')}>🎬 Reel</button>
        <button className={mode === 'story' ? 'on story' : ''} onClick={() => setMode('story')}>✨ Story</button>
      </div>

      {!preview ? (
        <>
          <div className="viewfinder">
            {cameraOn ? (
              <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <div className="sim">
                <div style={{ fontSize: 52 }}>📸</div>
                <p>REAL Camera Only</p>
                <p className="small" style={{ color: '#aaa' }}>Gallery Upload Ledu • Filter Ledu • Edit Ledu</p>
                <button className="pill" style={{ marginTop: 12 }} onClick={startCamera}>📷 Camera On Chey</button>
              </div>
            )}
            {isRecording && (
              <div style={{ position: 'absolute', top: 10, left: 10, background: 'red', color: '#fff', padding: '4px 10px', borderRadius: 999, fontSize: 12 }}>
                ● REC {recordTime}s / 30s
              </div>
            )}
            <div style={{ position: 'absolute', top: 10, right: 10, display: 'flex', gap: 6 }}>
              <button className="pill" onClick={() => { setFacing(prev => prev === 'user' ? 'environment' : 'user'); setTimeout(startCamera, 100); }}>🔄</button>
              <button className="pill" onClick={() => setFlash(!flash)}>{flash ? '⚡ On' : '⚡ Off'}</button>
            </div>
          </div>
          <canvas ref={canvasRef} style={{ display: 'none' }} />

          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 12 }}>
            {mode === 'photo' ? (
              <button className="shutter" onClick={capturePhoto}><div /></button>
            ) : (
              <>
                {!isRecording ? (
                  <button className="shutter reel" onClick={startRecording}><div /></button>
                ) : (
                  <button className="shutter stop" onClick={stopRecording}><div /></button>
                )}
              </>
            )}
          </div>
          <p className="small center" style={{ marginTop: 6 }}>
            {mode === 'photo' ? 'Tap to Capture REAL Photo' : 'Tap to Record REAL Reel - Max 30s'}
          </p>
        </>
      ) : (
        <>
          <div className="card center">
            {previewType === 'reel' || preview.startsWith(DATA_VIDEO) ? (
              <video controls src={preview} style={{ width: '100%', borderRadius: 12, background: '#000' }} />
            ) : (
              <img src={preview} alt="preview" style={{ width: '100%', borderRadius: 12 }} />
            )}
            <button className="pill" style={{ marginTop: 10 }} onClick={() => { setPreview(null); startCamera(); }}>🔄 Retake</button>
          </div>

          <div className="card">
            <input value={caption} onChange={e => setCaption(e.target.value)} placeholder="Caption - Real Moment Gurinchi..." />
            <div className="card row-between" style={{ marginTop: 10, marginBottom: 0 }}>
              <span>🎵 Add Music?</span>
              <button className={`toggle ${hasMusic ? 'on' : ''}`} onClick={() => setHasMusic(!hasMusic)} />
            </div>
            {hasMusic && (
              <>
                <select value={musicTitle} onChange={e => setMusicTitle(e.target.value)} style={{ marginTop: 8 }}>
                  <option>Chill Vibe</option>
                  <option>Trending - Telugu Beat</option>
                  <option>Mass Beat</option>
                  <option>Lofi</option>
                </select>
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <div style={{ flex: 1 }}>
                    <span className="small">Music {musicVolume}%</span>
                    <input type="range" min="0" max="100" value={musicVolume} onChange={e => setMusicVolume(Number(e.target.value))} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <span className="small">Original {originalVolume}%</span>
                    <input type="range" min="0" max="100" value={originalVolume} onChange={e => setOriginalVolume(Number(e.target.value))} />
                  </div>
                </div>
              </>
            )}
            <button className="pill" style={{ width: '100%', marginTop: 12, background: 'var(--amber)', color: '#111' }} onClick={publishPost}>
              Post - {mode === 'photo' ? 'Photo' : mode === 'reel' ? 'Reel' : 'Story'}
            </button>
            {(previewType === 'reel' || preview.startsWith(DATA_VIDEO)) && (
              <button className="pill" style={{ width: '100%', marginTop: 8, background: 'var(--pink)', color: '#fff' }} onClick={publishToClipsAlso}>
                ▶️ Post + Add to REAL CLIPS
              </button>
            )}
          </div>
        </>
      )}
    </>
  );
        }


function FriendsTab({ user, profile, users, friendReqs, friends, db, showToast }) {
  const [search, setSearch] = useState('');
  const [seg, setSeg] = useState('Discover');
  const [sentReqs, setSentReqs] = useState([]);

  const myIncoming = friendReqs.filter(r => r.toId === user.uid && r.status === 'pending');
  const mySent = friendReqs.filter(r => r.fromId === user.uid && r.status === 'pending');
  const myFriendsIds = friends.map(f => f.id);

  const sendRequest = async (toId, toUsername) => {
    if (toId === user.uid) return;
    const already = friendReqs.some(r => ((r.fromId === user.uid && r.toId === toId) || (r.fromId === toId && r.toId === user.uid)) && (r.status === 'pending' || r.status === 'accepted'));
    if (already) {
      showToast('Already Sent / Friend', 'Check Requests');
      return;
    }
    await push(ref(db, 'friend_requests'), {
      fromId: user.uid,
      fromUsername: profile?.username,
      toId,
      toUsername,
      status: 'pending',
      createdAt: new Date().toISOString()
    });
    setSentReqs(prev => [...prev, toId]);
    showToast('Request Sent!', 'Friend request vellindhi');
  };

  const acceptRequest = async (reqId, fromId) => {
    await update(ref(db, `friend_requests/${reqId}`), { status: 'accepted' });
    showToast('Friend Ayipoyaru!', 'Ippudu chat cheyochu');
  };

  const rejectRequest = async (reqId) => {
    await update(ref(db, `friend_requests/${reqId}`), { status: 'rejected' });
    showToast('Rejected', 'Request reject chesav');
  };

  const unfriend = async (friendId) => {
    if (!window.confirm('Unfriend cheyala?')) return;
    const rel = friendReqs.find(r => r.status === 'accepted' && ((r.fromId === user.uid && r.toId === friendId) || (r.fromId === friendId && r.toId === user.uid)));
    if (rel) {
      await remove(ref(db, `friend_requests/${rel.id}`));
      showToast('Unfriended', 'Friend remove ayipoyaru');
    }
  };

  const allUsers = Object.entries(users)
    .map(([id, u]) => ({ id, ...u }))
    .filter(u => u.id !== user.uid)
    .filter(u => (u.name || '').toLowerCase().includes(search.toLowerCase()) || (u.username || '').toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <div className="topbar">
        <div className="logo">REAL<i>.</i></div>
        <span className="small">{friends.length} Friends</span>
      </div>

      <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search people..." />

      <div className="seg2" style={{ marginTop: 12 }}>
        {['Discover', 'Requests', 'My Friends'].map(s => (
          <button key={s} className={seg === s ? 'on' : ''} onClick={() => setSeg(s)}>
            {s} {s === 'Requests' && myIncoming.length > 0 ? `(${myIncoming.length})` : ''}
          </button>
        ))}
      </div>

      {seg === 'Discover' && (
        <>
          {allUsers.length === 0 ? (
            <p className="small center">No users found.<br />Friend ni invite chey.</p>
          ) : allUsers.map(u => {
            const isFriend = myFriendsIds.includes(u.id);
            const isSent = mySent.some(r => r.toId === u.id) || sentReqs.includes(u.id);
            const isIncoming = myIncoming.some(r => r.fromId === u.id);
            return (
              <div key={u.id} className="card row-between">
                <div className="row">
                  <div className="av" style={{ background: `hsl(${u.hue || 20} 55% 42%)` }}>{(u.name || 'U')[0]}</div>
                  <div>
                    <b>{u.name}</b>
                    <div className="small">@{u.username} • {u.bio || 'Real moments only'}</div>
                  </div>
                </div>
                {isFriend ? (
                  <span className="tag">✓ Friend</span>
                ) : isIncoming ? (
                  <button className="pill" style={{ background: 'var(--green)', color: '#fff' }} onClick={() => {
                    const req = myIncoming.find(r => r.fromId === u.id);
                    if (req) acceptRequest(req.id, u.id);
                  }}>Accept</button>
                ) : isSent ? (
                  <span className="tag">Sent</span>
                ) : (
                  <button className="pill" onClick={() => sendRequest(u.id, u.username)}>+ Add</button>
                )}
              </div>
            );
          })}
        </>
      )}

      {seg === 'Requests' && (
        <>
          <h3 style={{ margin: '8px 0' }}>Incoming ({myIncoming.length})</h3>
          {myIncoming.length === 0 ? (
            <p className="small center">No new requests.</p>
          ) : myIncoming.map(r => {
            const u = users[r.fromId] || {};
            return (
              <div key={r.id} className="card row-between">
                <div className="row">
                  <div className="av" style={{ background: `hsl(${u.hue || 20} 55% 42%)` }}>{(u.name || 'U')[0]}</div>
                  <div>
                    <b>{u.name || r.fromUsername}</b>
                    <div className="small">@{r.fromUsername} • Wants to be friend</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="pill" style={{ background: 'var(--green)', color: '#fff' }} onClick={() => acceptRequest(r.id, r.fromId)}>Accept</button>
                  <button className="pill" onClick={() => rejectRequest(r.id)}>Reject</button>
                </div>
              </div>
            );
          })}

          <h3 style={{ margin: '14px 0 8px' }}>Sent ({mySent.length})</h3>
          {mySent.length === 0 ? (
            <p className="small center">No sent requests.</p>
          ) : mySent.map(r => {
            const u = users[r.toId] || {};
            return (
              <div key={r.id} className="card row-between">
                <div className="row">
                  <div className="av" style={{ background: `hsl(${u.hue || 20} 55% 42%)` }}>{(u.name || 'U')[0]}</div>
                  <div>
                    <b>{u.name || r.toUsername}</b>
                    <div className="small">@{r.toUsername} • Waiting...</div>
                  </div>
                </div>
                <span className="tag">Pending</span>
              </div>
            );
          })}
        </>
      )}

      {seg === 'My Friends' && (
        <>
          {friends.length === 0 ? (
            <p className="small center">No friends yet.<br />Discover lo add chey.</p>
          ) : friends.map(f => (
            <div key={f.id} className="card row-between">
              <div className="row">
                <div className="av" style={{ background: `hsl(${f.hue || 20} 55% 42%)` }}>{(f.name || 'U')[0]}</div>
                <div>
                  <b>{f.name}</b>
                  <div className="small">@{f.username}</div>
                </div>
              </div>
              <button className="pill" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }} onClick={() => unfriend(f.id)}>Unfriend</button>
            </div>
          ))}
        </>
      )}
    </>
  );
                                                     }

function ProfileTab({ user, profile, friends, posts, stories, onLogout, settings, setSettings, showToast, db, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, exportState }) {
  const [seg, setSeg] = useState('Photos');
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState(profile?.name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [isPublic, setIsPublic] = useState(true);
  const [notif, setNotif] = useState(true);
  const [lateAllowed, setLateAllowed] = useState(true);
  const [blocked, setBlocked] = useState([]);
  const [showSettings, setShowSettings] = useState(false);
  const [exportQuality, setExportQuality] = useState('720p');
  const [exportDurDefault, setExportDurDefault] = useState(3);
  const [exportMusicDefault, setExportMusicDefault] = useState('none');
  const [autoExport, setAutoExport] = useState(false);
  const [exportWatermark, setExportWatermark] = useState(true);

  const [myClips, setMyClips] = useState([]);
  const [showClipViewer, setShowClipViewer] = useState(false);
  const [clipIdx, setClipIdx] = useState(0);
  const [clipMuted, setClipMuted] = useState(false);
  const [clipPlaying, setClipPlaying] = useState(true);
  const [clipComment, setClipComment] = useState('');
  const [clipComments, setClipComments] = useState([]);
  const [showClipComments, setShowClipComments] = useState(false);
  const clipVideoRef = useRef(null);

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setBio(profile.bio || '');
    }
  }, [profile]);

  useEffect(() => {
    return onValue(ref(db, 'clips'), s => {
      const v = s.val() || {};
      const list = Object.entries(v).map(([id, c]) => ({ id, ...c })).filter(c => c.userId === user.uid && c.isRealCamera === true);
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setMyClips(list);
    });
  }, [db, user.uid]);

  useEffect(() => {
    if (myClips.length > 0 && myClips[clipIdx]) {
      return onValue(ref(db, `clips/${myClips[clipIdx].id}/comments`), s => {
        const v = s.val() || {};
        setClipComments(Object.entries(v).map(([id, c]) => ({ id, ...c })));
      });
    }
  }, [db, clipIdx, myClips]);

  const likeMyClip = async (clip) => {
    await update(ref(db, 'clips/' + clip.id), { likes: (clip.likes || 0) + 1 });
  };

  const appreciateMyClip = async (clip) => {
    await update(ref(db, 'clips/' + clip.id), { appreciates: (clip.appreciates || 0) + 1 });
    showToast('🔥 Appreciated!', 'Nee Clip ki Appreciate vachindhi');
  };

  const shareMyClip = async (clip) => {
    if (navigator.share) {
      await navigator.share({ title: 'REAL CLIPS', text: clip.caption || 'Only Real Moments', url: window.location.href });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Link Copy Ayipoyindhi!');
    }
  };

  const deleteMyClip = async (clip) => {
    if (!window.confirm('Ee REAL Clip - Delete Cheyala?')) return;
    await remove(ref(db, 'clips/' + clip.id));
    if (clipIdx > 0) setClipIdx(clipIdx - 1);
    setShowClipViewer(false);
    showToast('Clip Deleted', 'Nee REAL Clip Delete Ayipoyindhi');
  };

  const sendClipComment = async (clip) => {
    if (!clipComment.trim()) return;
    const c = push(ref(db, `clips/${clip.id}/comments`));
    await set(c, { text: clipComment, userId: user.uid, userName: profile?.name || 'User', createdAt: new Date().toISOString() });
    await update(ref(db, 'clips/' + clip.id), { commentsCount: (clip.commentsCount || 0) + 1 });
    setClipComment('');
  };

  const myPosts = posts.filter(p => p.userId === user.uid);
  const myPhotos = myPosts.filter(p => p.type === 'REAL' || p.type === 'photo');
  const myReels = myPosts.filter(p => p.type === 'REEL' || p.type === 'reel');
  const myStories = stories.filter(s => s.userId === user.uid);

  const saveProfile = async () => {
    await update(ref(db, `users/${user.uid}`), { name, bio });
    setEdit(false);
    showToast('Saved', 'Profile updated - Real');
  };

  return (
    <>
      <div className="topbar">
        <div className="logo">REAL<i>.</i></div>
        <button className="iconbtn" onClick={() => setShowSettings(true)}>⚙️</button>
      </div>

      <div className="card center">
        <div className="av lg" style={{ background: 'hsl(20 55% 42%)', margin: '0 auto' }}>{(profile?.username?.[0] || 'A').toUpperCase()}</div>
        {edit ? (
          <>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Full name" style={{ margin: '8px 0' }} />
            <input value={bio} onChange={e => setBio(e.target.value)} placeholder="Bio" />
            <button className="pill" style={{ background: 'var(--amber)', color: '#111', marginTop: 8, width: '100%' }} onClick={saveProfile}>Save - Real Update</button>
          </>
        ) : (
          <>
            <h2 style={{ marginTop: 8 }}>{profile?.name || 'Anesh'}</h2>
            <p className="small">@{profile?.username} • {isPublic ? 'Public' : 'Private'}</p>
            <p style={{ margin: '8px 0' }}>{profile?.bio}</p>
            <p><b>{friends.length} Friends • {myPhotos.length} Photos • {myReels.length} Reels</b></p>
            <p className="small">Today's Alerts - Photo: {settings.photo.alert || '...'} • Reel: {settings.reel.alert || '...'} • Story: {settings.story.alert || '...'}</p>
            <button className="pill" style={{ marginTop: 10 }} onClick={() => setEdit(true)}>Edit profile</button>
          </>
        )}
      </div>

      <div className="card center" style={{ borderTop: '3px solid var(--pink)', marginTop: 10 }}>
        <b>▶️ My REAL CLIPS - {myClips.length} Clips - Only Real Moments ✅</b>
        <p className="small" style={{ margin: '6px 0' }}>Nee REAL Camera Videos Matrame - Ikkada Kanipisthayi - Gallery / Filter Ledu</p>
        <button className="pill" style={{ width: '100%', background: 'var(--pink)', color: '#fff' }} onClick={() => setSeg('Clips')}>▶️ My REAL Clips Chudu</button>
      </div>

      <div className="seg2">
        {['Photos', 'Reels', 'Story archive', 'Recaps'].map(s => (
          <button key={s} className={seg === s ? 'on' : ''} onClick={() => setSeg(s)}>{s}</button>
        ))}
      </div>

      <div className="seg2" style={{ marginTop: 6 }}>
        <button className={seg === 'Clips' ? 'on' : ''} onClick={() => setSeg('Clips')}>▶️ Clips {myClips.length}</button>
        <button className="pill" style={{ flex: 1 }} onClick={() => setSeg('Photos')}>Back to Photos</button>
      </div>

      {seg === 'Photos' && (
        <>
          {myPhotos.length === 0 ? (
            <p className="small center">No real photos yet.<br />Tap Capture to post your first REAL!</p>
          ) : (
            <div className="grid3">
              {myPhotos.map(p => (
                <div key={p.id} className="cell">
                  <div style={{ width: '100%', height: '100%', background: hue(p.hue || 20) }}>
                    {p.media && p.media.startsWith('data:') ? <img src={p.media} alt="real" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {seg === 'Reels' && (
        <>
          {myReels.length === 0 ? (
            <p className="small center">No real reels yet.</p>
          ) : (
            <div className="grid3">
              {myReels.map(p => (
                <div key={p.id} className="cell tall">
                  <div style={{ width: '100%', height: '100%', background: hue(p.hue || 210) }} />
                  <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>▶</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {seg === 'Clips' && (
        <>
          {myClips.length === 0 ? (
            <p className="small center">No REAL Clips yet.<br />Capture Tab Lo - REAL Camera Tho - Record Chey - Ikkada Kanipisthayi!</p>
          ) : (
            <div className="grid3">
              {myClips.map((c, i) => (
                <div key={c.id} className="cell tall" onClick={() => { setClipIdx(i); setShowClipViewer(true); setClipPlaying(true); }} style={{ cursor: 'pointer' }}>
                  <video src={c.videoURL || c.media} style={{ width: '100%', height: '100%', objectFit: 'cover', background: '#000' }} muted />
                  <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}>▶</span>
                  <span style={{ position: 'absolute', bottom: 6, left: 6, background: '#22c55e', color: '#fff', fontSize: 10, padding: '2px 6px', borderRadius: 10 }}>REAL ✅</span>
                  <span style={{ position: 'absolute', bottom: 6, right: 6, background: 'rgba(0,0,0,0.7)', color: '#fff', fontSize: 10, padding: '2px 6px', borderRadius: 10 }}>❤️ {c.likes || 0} 🔥 {c.appreciates || 0}</span>
                </div>
              ))}
            </div>
          )}
          <div className="card center" style={{ marginTop: 10 }}>
            <p className="small">Clip Meedha Click Cheste - Full Screen Lo - Chudochu - Like / Comment / Appreciate / Share / Delete Cheyochu</p>
          </div>
        </>
      )}

      {seg === 'Story archive' && (
        <>
          {myStories.length === 0 ? (
            <p className="small center">No stories yet.</p>
          ) : myStories.map(s => (
            <div key={s.id} className="card row-between">
              <div className="row">
                <div style={{ width: 48, height: 64, borderRadius: 12, background: hue(s.hue || 20), flexShrink: 0 }} />
                <div>
                  <b>{Date.now() - new Date(s.createdAt) > 24 * 60 * 60 * 1000 ? 'Archived' : 'Active'}</b>
                  <div className="small">{Date.now() - new Date(s.createdAt) > 24 * 60 * 60 * 1000 ? 'Expired • Moved to archive' : 'Active • Expires in 24h'}</div>
                </div>
              </div>
              <span className="small">Viewers · {s.viewers || 0}</span>
            </div>
          ))}
        </>
      )}

      {seg === 'Recaps' && (
        <>
          <div className="card" style={{ borderTop: '3px solid var(--pink)' }}>
            <b>🎬 Recap Video Export Settings</b>
            <p className="small" style={{ margin: '6px 0' }}>Default settings - Prathi Export ki ivi use avthayi.</p>
            <div style={{ display: 'flex', gap: 8 }}>
              <div style={{ flex: 1 }}>
                <span className="small">Quality</span>
                <select value={exportQuality} onChange={e => setExportQuality(e.target.value)}>
                  <option value="720p">720p - Fast / Small</option>
                  <option value="1080p">1080p - HD (Slow)</option>
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <span className="small">Each Moment</span>
                <select value={exportDurDefault} onChange={e => setExportDurDefault(Number(e.target.value))}>
                  <option value={2}>2 sec</option>
                  <option value={3}>3 sec</option>
                  <option value={5}>5 sec</option>
                </select>
              </div>
            </div>
            <div style={{ marginTop: 8 }}>
              <span className="small">Default Music</span>
              <select value={exportMusicDefault} onChange={e => setExportMusicDefault(e.target.value)}>
                <option value="none">No Music</option>
                <option value="chill">Chill</option>
                <option value="upbeat">Upbeat</option>
                <option value="lofi">Lofi</option>
              </select>
            </div>
            <div className="card row-between" style={{ marginTop: 10, marginBottom: 0 }}>
              <span>Auto-Export at Midnight?</span>
              <button className={`toggle ${autoExport ? 'on' : ''}`} onClick={() => setAutoExport(!autoExport)} />
            </div>
            <p className="small" style={{ marginTop: 6 }}>{autoExport ? 'On - Roju ardha ratri Recap Video auto ga ready avthundi (Private only)' : 'Off - Nuvvu click chesthe ne Export avthundi - Recommended'}</p>
            <div className="card row-between" style={{ marginBottom: 0 }}>
              <span>REAL Watermark</span>
              <button className={`toggle ${exportWatermark ? 'on' : ''}`} onClick={() => setExportWatermark(!exportWatermark)} />
            </div>
            <p className="small" style={{ marginTop: 6 }}>{exportWatermark ? 'On - Video lo "Made on REAL." untundi' : 'Off - Clean video'}</p>
            <button className="pill" style={{ width: '100%', marginTop: 10, background: 'var(--pink)', color: '#fff' }} onClick={() => {
              const today = new Date();
              const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
              const r = getRecapFor(user.uid, key);
              if (!r.moments.length) { showToast('No moments today', 'Post chesi malli try chey'); return; }
              onExport(r.moments, key);
              showToast('Export Started', `Quality: ${exportQuality} • ${r.moments.length} moments`);
            }}>🎬 Export Today's Recap Now</button>
            {exportState?.exporting && (
              <div style={{ marginTop: 10 }}>
                <div className="small">Exporting... {exportState.progress}%</div>
                <div className="progress-bar"><b style={{ width: exportState.progress + '%' }} /></div>
              </div>
            )}
            {exportState?.url && (
              <>
                <video controls src={exportState.url} style={{ width: '100%', borderRadius: 12, marginTop: 10 }} />
                <a href={exportState.url} download="REAL-Recap-Today.webm">
                  <button className="pill" style={{ width: '100%', marginTop: 8, background: 'var(--green)', color: '#111' }}>⬇ Download Video</button>
                </a>
              </>
            )}
          </div>
          <ProfileRecapSingle user={user} profile={profile} getRecapFor={getRecapFor} getAllRecapDates={getAllRecapDates} formatRecapDate={formatRecapDate} setRecapView={setRecapView} onExport={onExport} exportState={exportState} showToast={showToast} db={db} />
        </>
      )}

      {showSettings && (
        <div className="backdrop" onClick={() => setShowSettings(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="handle" />
            <h2>Settings</h2>
            <div className="card row-between">
              <span>Public profile</span>
              <button className={`toggle ${isPublic ? 'on' : ''}`} onClick={() => setIsPublic(!isPublic)} />
            </div>
            <div className="card row-between">
              <span>Daily notifications</span>
              <button className={`toggle ${notif ? 'on' : ''}`} onClick={() => setNotif(!notif)} />
            </div>
            <div className="card row-between">
              <span>Allow late posting</span>
              <button className={`toggle ${lateAllowed ? 'on' : ''}`} onClick={() => setLateAllowed(!lateAllowed)} />
            </div>
            <h3 style={{ margin: '14px 0 8px' }}>Notifications - 3 Separate - Per User Random</h3>
            {['photo', 'reel', 'story'].map(k => {
              const c = settings[k];
              return (
                <div key={k} className="card">
                  <div className="row-between">
                    <b>REAL {k.toUpperCase()} Time</b>
                    <button className={`toggle ${c.on ? 'on' : ''}`} onClick={() => setSettings(p => ({ ...p, [k]: { ...p[k], on: !p[k].on } }))} />
                  </div>
                  <div className="small" style={{ margin: '8px 0' }}>Today's random alert for YOU: <b style={{ color: 'var(--amber)' }}>{c.alert || '...'}</b> • Deadline: {c.to} • One alert per day</div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className="small">From</span>
                    <input type="time" value={c.from} onChange={e => setSettings(p => ({ ...p, [k]: { ...p[k], from: e.target.value } }))} />
                    <span className="small">To</span>
                    <input type="time" value={c.to} onChange={e => setSettings(p => ({ ...p, [k]: { ...p[k], to: e.target.value } }))} />
                  </div>
                  <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => showToast(`REAL ${k.toUpperCase()} Time!`, `Tap to capture - Deadline ${c.to}`, k)}>Test {k}</button>
                </div>
              );
            })}
            <h3 style={{ margin: '14px 0 8px' }}>🎬 Recap Export - Privacy</h3>
            <div className="card">
              <p className="small">Exported Video - <b>Private by default</b>. Nuvvu Download / Share click cheste thappa evariki velladu.</p>
            </div>
            <h3 style={{ margin: '14px 0 8px' }}>Blocked accounts ({blocked.length})</h3>
            {blocked.length === 0 ? (
              <p className="small">No blocked accounts</p>
            ) : blocked.map(b => (
              <div key={b} className="card row-between">
                <b>{b}</b>
                <button className="pill" onClick={() => setBlocked(p => p.filter(x => x !== b))}>Unblock</button>
              </div>
            ))}
            <button className="danger" style={{ marginTop: 16 }} onClick={onLogout}>Log out</button>
          </div>
        </div>
      )}

      {showClipViewer && myClips[clipIdx] && (
        <div className="backdrop" onClick={() => setShowClipViewer(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()} style={{ background: '#000', color: '#fff' }}>
            <div className="handle" />
            <div className="row-between">
              <h3 style={{ color: '#fff' }}>▶️ My REAL Clip - {clipIdx + 1} / {myClips.length}</h3>
              <button className="pill" onClick={() => setShowClipViewer(false)}>X</button>
            </div>
            <div
              style={{ position: 'relative', height: 480, background: '#111', borderRadius: 12, overflow: 'hidden' }}
              onClick={() => {
                if (!clipVideoRef.current) return;
                if (clipPlaying) clipVideoRef.current.pause();
                else clipVideoRef.current.play();
                setClipPlaying(!clipPlaying);
              }}
            >
              <video
                ref={clipVideoRef}
                key={myClips[clipIdx].id}
                src={myClips[clipIdx].videoURL || myClips[clipIdx].media}
                autoPlay
                loop
                muted={clipMuted}
                playsInline
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div style={{ position: 'absolute', top: 10, right: 10, display: 'flex', gap: 6 }}>
                <button className="pill" onClick={(e) => { e.stopPropagation(); setClipMuted(!clipMuted); }}>{clipMuted ? '🔇' : '🔊'}</button>
                <button className="pill" onClick={(e) => { e.stopPropagation(); if (clipIdx > 0) setClipIdx(clipIdx - 1); }}>⬆️</button>
                <button className="pill" onClick={(e) => { e.stopPropagation(); if (clipIdx < myClips.length - 1) setClipIdx(clipIdx + 1); }}>⬇️</button>
              </div>
              <div style={{ position: 'absolute', right: 10, bottom: 90, display: 'flex', flexDirection: 'column', gap: 8 }} onClick={e => e.stopPropagation()}>
                <button className="pill" onClick={() => likeMyClip(myClips[clipIdx])}>❤️ {myClips[clipIdx].likes || 0}</button>
                <button className="pill" onClick={() => setShowClipComments(!showClipComments)}>💬 {myClips[clipIdx].commentsCount || 0}</button>
                <button className="pill" onClick={() => appreciateMyClip(myClips[clipIdx])}>🔥 {myClips[clipIdx].appreciates || 0}</button>
                <button className="pill" onClick={() => shareMyClip(myClips[clipIdx])}>↗️ Share</button>
                <button className="pill" style={{ background: '#ef4444', color: '#fff' }} onClick={() => deleteMyClip(myClips[clipIdx])}>🗑️ Delete</button>
              </div>
              <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: 12, background: 'linear-gradient(transparent, rgba(0,0,0,0.85))' }}>
                <div style={{ fontWeight: 'bold', color: '#fff' }}>@{myClips[clipIdx].userName} • REAL ✅ • 🎵 {myClips[clipIdx].music || 'No Music'}</div>
                <div style={{ fontSize: 13, color: '#fff' }}>{myClips[clipIdx].caption}</div>
                <div style={{ fontSize: 11, color: '#ddd' }}>Swipe Up / Down - Next Clip • Tap - Pause / Resume</div>
                {!clipPlaying && <div style={{ textAlign: 'center', fontSize: 26 }}>⏸️ Paused</div>}
              </div>
              {showClipComments && (
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: '#fff', color: '#000', padding: 12, maxHeight: 200, overflowY: 'auto', borderTopLeftRadius: 16, borderTopRightRadius: 16 }} onClick={e => e.stopPropagation()}>
                  <div className="row-between"><b>Comments</b><button onClick={() => setShowClipComments(false)}>X</button></div>
                  {clipComments.map(c => (
                    <div key={c.id} style={{ padding: '6px 0', borderBottom: '1px solid #eee' }}>
                      <b>{c.userName}:</b> {c.text}
                    </div>
                  ))}
                  <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                    <input value={clipComment} onChange={e => setClipComment(e.target.value)} placeholder="Comment..." style={{ flex: 1 }} />
                    <button className="pill" onClick={() => sendClipComment(myClips[clipIdx])}>Send</button>
                  </div>
                </div>
              )}
            </div>
            <button className="pill" style={{ width: '100%', marginTop: 10 }} onClick={() => setShowClipViewer(false)}>Close</button>
          </div>
        </div>
      )}
    </>
  );
}

function PostCard({ p, user, profile, U, db, showToast, setTab }) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [comments, setComments] = useState([]);
  const [showComments, setShowComments] = useState(false);
  const [comment, setComment] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [showShare, setShowShare] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editCaption, setEditCaption] = useState(p.caption || '');

  const [appreciateCount, setAppreciateCount] = useState(0);
  const [appreciated, setAppreciated] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);

  const DATA_VIDEO = 'data:' + 'video';

  const u = U(p.userId);
  const isMe = p.userId === user.uid;

  useEffect(() => {
    const off1 = onValue(ref(db, `posts/${p.id}/likes`), s => {
      const v = s.val() || {};
      setLikeCount(Object.keys(v).length);
      setLiked(!!v[user.uid]);
    });
    const off2 = onValue(ref(db, `posts/${p.id}/comments`), s => {
      const v = s.val() || {};
      setComments(Object.entries(v).map(([id, c]) => ({ id, ...c })).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)));
    });
    return () => {
      off1();
      off2();
    };
  }, [p.id, user.uid, db]);

  useEffect(() => {
    const off3 = onValue(ref(db, `posts/${p.id}/appreciates`), s => {
      const v = s.val() || {};
      setAppreciateCount(Object.keys(v).length);
      setAppreciated(!!v[user.uid]);
    });
    const off4 = onValue(ref(db, `friend_requests`), s => {
      const v = s.val() || {};
      const found = Object.values(v).some(r => r.status === 'accepted' && ((r.fromId === user.uid && r.toId === p.userId) || (r.fromId === p.userId && r.toId === user.uid)));
      setIsFollowing(found);
    });
    return () => {
      off3();
      off4();
    };
  }, [p.id, p.userId, user.uid, db]);

  const toggleLike = async () => {
    if (liked) await remove(ref(db, `posts/${p.id}/likes/${user.uid}`));
    else await set(ref(db, `posts/${p.id}/likes/${user.uid}`), '❤️');
  };

  const toggleAppreciate = async () => {
    if (appreciated) {
      await remove(ref(db, `posts/${p.id}/appreciates/${user.uid}`));
    } else {
      await set(ref(db, `posts/${p.id}/appreciates/${user.uid}`), '🔥');
      showToast('🔥 Appreciated!', `${u.name} ki vellindhi`);
    }
  };

  const handleFollowPostUser = async () => {
    if (isMe) return;
    await push(ref(db, 'friend_requests'), {
      fromId: user.uid,
      fromUsername: profile?.username,
      toId: p.userId,
      toUsername: u.username,
      status: 'accepted',
      createdAt: new Date().toISOString()
    });
    showToast('Follow Ayipoyav!', u.name);
  };

  const addToClips = async () => {
    if (!isMe) return;
    const isVideoPost = p.type === 'reel' || p.type === 'REEL' || (p.media && p.media.startsWith(DATA_VIDEO));
    if (!isVideoPost) {
      showToast('Only Video Posts', 'Photo ni Clips lo pettalem - Video matrame');
      return;
    }
    await push(ref(db, 'clips'), {
      videoURL: p.media,
      media: p.media,
      caption: p.caption || 'My REAL moment ✨',
      music: p.hasMusic ? (p.musicTitle || 'Music') : 'No Music',
      userId: user.uid,
      userName: profile?.name || profile?.username || 'User',
      userPhoto: profile?.photo || '',
      isRealCamera: true,
      createdAt: new Date().toISOString(),
      likes: 0,
      appreciates: 0,
      commentsCount: 0
    });
    showToast('REAL CLIPS Ki Vellindhi! 🔥', 'Clips Tab Lo - Full Screen Lo - Kanipisthundhi');
    if (setTab) setTab('clips');
  };

  const sendComment = async () => {
    if (!comment.trim()) return;
    await push(ref(db, `posts/${p.id}/comments`), {
      userId: user.uid,
      username: profile?.username || 'you',
      text: comment.trim(),
      createdAt: new Date().toISOString()
    });
    setComment('');
  };

  const sendReply = async (commentId) => {
    if (!replyText.trim()) return;
    await push(ref(db, `posts/${p.id}/comments/${commentId}/replies`), {
      userId: user.uid,
      username: profile?.username || 'you',
      text: replyText.trim(),
      createdAt: new Date().toISOString()
    });
    setReplyText('');
    setReplyTo(null);
  };

  const deleteComment = async (cid) => {
    if (!window.confirm('Delete this comment?')) return;
    await remove(ref(db, `posts/${p.id}/comments/${cid}`));
  };

  const saveEdit = async () => {
    if (!isMe) return;
    await update(ref(db, `posts/${p.id}`), { caption: editCaption });
    setEditMode(false);
    showToast('Post Updated', 'Caption edited');
  };

  const deletePost = async () => {
    if (!isMe) return;
    if (!window.confirm('Delete this post? Recap nundi kuda pothundi.')) return;
    await remove(ref(db, `posts/${p.id}`));
    showToast('Post Deleted', '');
  };

  const reportPost = async (reason) => {
    await push(ref(db, 'reports'), {
      type: 'post',
      targetId: p.id,
      reporterId: user.uid,
      reason,
      createdAt: new Date().toISOString()
    });
    setShowReport(false);
    showToast('Reported', reason);
  };

  const isVideo = p.type === 'reel' || p.type === 'REEL' || (p.media && p.media.startsWith(DATA_VIDEO));

  return (
    <div className="card">
      <div className="row-between">
        <div className="row">
          <div className="av" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}</div>
          <div>
            <b>{u.name}</b>
            <div className="small">{timeAgo(p.createdAt)} ago • @{u.username}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {p.late && <span className="tag late">Late</span>}
          <button className="iconbtn" style={{ width: 32, height: 32 }} onClick={() => setShowMenu(!showMenu)}>⋯</button>
        </div>
      </div>

      {!isMe && (
        <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
          <button
            className="pill"
            style={{ flex: 1, background: isFollowing ? 'var(--s2)' : '#000', color: isFollowing ? 'var(--text)' : '#fff' }}
            onClick={handleFollowPostUser}
          >
            {isFollowing ? '✓ Following' : '+ Follow'}
          </button>
          <button className="pill" style={{ flex: 1 }} onClick={() => showToast('View Profile', `${u.name} - Profile`)}>👤 View Profile</button>
        </div>
      )}

      {showMenu && (
        <div className="card" style={{ marginTop: 8, marginBottom: 8 }}>
          {isMe ? (
            <>
              <button className="pill" style={{ width: '100%', marginBottom: 6 }} onClick={() => { setEditMode(true); setShowMenu(false); }}>✏️ Edit Post</button>
              <button className="pill" style={{ width: '100%', background: 'var(--danger-bg)', color: 'var(--danger)' }} onClick={deletePost}>🗑 Delete Post</button>
            </>
          ) : (
            <>
              <button className="pill" style={{ width: '100%', marginBottom: 6 }} onClick={() => { setShowReport(true); setShowMenu(false); }}>🚩 Report Post</button>
              <button className="pill" style={{ width: '100%' }} onClick={() => { showToast('Blocked', u.name); setShowMenu(false); }}>🚫 Block User</button>
            </>
          )}
        </div>
      )}

      {showReport && (
        <div className="card" style={{ marginTop: 8, marginBottom: 8 }}>
          <b>Report Post</b>
          {['Spam', 'Inappropriate content', 'Harassment', 'Fake content'].map(r => (
            <button key={r} className="pill" style={{ width: '100%', marginTop: 6 }} onClick={() => reportPost(r)}>{r}</button>
          ))}
          <button className="pill" style={{ width: '100%', marginTop: 6 }} onClick={() => setShowReport(false)}>Cancel</button>
        </div>
      )}

      {isVideo ? (
        <video controls src={p.media} style={{ width: '100%', borderRadius: 16, background: '#000', marginTop: 10 }} />
      ) : (
        <div className="media photo" style={{ background: hue(p.hue || 100) }}>
          {p.media && p.media.startsWith('data:') ? (
            <img src={p.media} alt="real" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div className="inset" style={{ background: hue((p.hue || 100) + 120) }} />
          )}
        </div>
      )}

      <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
        <span className="tag">{isVideo ? 'REEL' : 'PHOTO'}</span>
      </div>

      {editMode ? (
        <>
          <input value={editCaption} onChange={e => setEditCaption(e.target.value)} style={{ marginTop: 8 }} />
          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
            <button className="pill" style={{ flex: 1, background: 'var(--amber)', color: '#111' }} onClick={saveEdit}>Save</button>
            <button className="pill" style={{ flex: 1 }} onClick={() => setEditMode(false)}>Cancel</button>
          </div>
        </>
      ) : (
        <p style={{ marginTop: 8 }}>{p.caption}</p>
      )}

      {p.hasMusic && (
        <div className="card row-between" style={{ margin: '8px 0', padding: '10px 12px' }}>
          <span>🎵 {p.musicTitle} - {p.musicArtist}</span>
          <span className="small">✅ Licensed • Music {p.musicVolume}% • Original {p.originalVolume}%</span>
        </div>
      )}
      {p.hasMusic && p.musicUrl && <audio controls src={p.musicUrl} style={{ width: '100%', marginTop: 6 }} />}

      <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
        <button className="act" style={{ flex: 1, background: liked ? 'var(--pink)' : 'var(--s2)', color: liked ? '#fff' : 'var(--text)' }} onClick={toggleLike}>
          {liked ? '❤️' : '🤍'} {likeCount}
        </button>
        <button className="pill" style={{ flex: 1 }} onClick={() => setShowComments(!showComments)}>💬 {comments.length} {showComments ? 'Hide' : 'Comments'}</button>
        <button className="pill" style={{ flex: 1 }} onClick={() => setShowShare(!showShare)}>↗ Share</button>
      </div>

      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
        <button
          className="pill"
          style={{ flex: 1, background: appreciated ? 'var(--amber)' : 'var(--s2)', color: appreciated ? '#111' : 'var(--text)' }}
          onClick={toggleAppreciate}
        >
          🔥 Appreciate {appreciateCount}
        </button>
        {isMe && isVideo && (
          <button className="pill" style={{ flex: 1, background: 'var(--pink)', color: '#fff' }} onClick={addToClips}>▶️ Add to REAL CLIPS</button>
        )}
        {!isMe && isVideo && (
          <button className="pill" style={{ flex: 1 }} onClick={() => { if (setTab) setTab('clips'); }}>▶️ Watch in Clips</button>
        )}
      </div>
      <p className="small center" style={{ marginTop: 6 }}>🔥 Appreciate - Like Kante - Ekkuva - REAL Moment Ki - Respect • ▶️ Clips - Only REAL Camera Videos</p>

      {showShare && (
        <div className="card" style={{ marginTop: 8, marginBottom: 0 }}>
          <b>Share Post</b>
          <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
            <button className="pill" style={{ flex: 1 }} onClick={() => { setShowShare(false); setTab('chat'); showToast('Share via Chat', 'Chat lo post pampu'); }}>💬 Chat</button>
            <button className="pill" style={{ flex: 1 }} onClick={() => { window.open(`https://wa.me/?text=${encodeURIComponent(`Check this REAL Post - ${p.caption} - Made on REAL.`)}`, '_blank'); setShowShare(false); }}>WhatsApp</button>
            <button className="pill" style={{ flex: 1 }} onClick={() => { navigator.clipboard.writeText(p.caption || 'REAL Post'); showToast('Copied', 'Caption copied'); setShowShare(false); }}>🔗 Copy</button>
          </div>
        </div>
      )}

      {showComments && (
        <div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
          {comments.length === 0 ? (
            <p className="small">No comments yet.</p>
          ) : comments.map(c => {
            const replies = c.replies ? Object.entries(c.replies).map(([id, r]) => ({ id, ...r })) : [];
            return (
              <div key={c.id} style={{ marginTop: 10, borderLeft: '2px solid var(--border)', paddingLeft: 10 }}>
                <div className="row">
                  <div className="av sm" style={{ background: 'hsl(100 55% 42%)' }}>{(c.username || 'U')[0]}</div>
                  <div style={{ flex: 1 }}>
                    <b>{c.username}</b>
                    <p>{c.text}</p>
                  </div>
                  {(c.userId === user.uid || isMe) && <button onClick={() => deleteComment(c.id)}>🗑</button>}
                </div>
                <div style={{ marginLeft: 34 }}>
                  {replies.map(r => (
                    <div key={r.id} className="row" style={{ marginTop: 6 }}>
                      <div className="av sm" style={{ background: 'hsl(200 55% 42%)', width: 28, height: 28, fontSize: 11 }}>{(r.username || 'U')[0]}</div>
                      <div>
                        <b>{r.username}</b> <span className="small">replied</span>
                        <p>{r.text}</p>
                      </div>
                    </div>
                  ))}
                  {replyTo === c.id ? (
                    <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                      <input placeholder="Reply..." value={replyText} onChange={e => setReplyText(e.target.value)} />
                      <button className="pill" onClick={() => sendReply(c.id)}>Send</button>
                      <button className="pill" onClick={() => setReplyTo(null)}>✕</button>
                    </div>
                  ) : (
                    <button className="small" style={{ marginTop: 4 }} onClick={() => setReplyTo(c.id)}>↩ Reply</button>
                  )}
                </div>
              </div>
            );
          })}
          <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
            <input placeholder="Add comment..." value={comment} onChange={e => setComment(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendComment()} />
            <button className="pill" onClick={sendComment}>Send</button>
          </div>
        </div>
      )}
    </div>
  );
                }

function ProfileRecapSingle({ user, profile, getRecapFor, getAllRecapDates, formatRecapDate, setRecapView, onExport, exportState, showToast, db }) {
  const [selectedDate, setSelectedDate] = useState(() => {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  });
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [comments, setComments] = useState([]);
  const [comment, setComment] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [visibility, setVisibility] = useState('friends');
  const [editMode, setEditMode] = useState(false);
  const [editTitle, setEditTitle] = useState('My REAL Day');
  const [showReport, setShowReport] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [hidden, setHidden] = useState([]);

  const [appreciateCount, setAppreciateCount] = useState(0);
  const [appreciated, setAppreciated] = useState(false);

  const DATA_VIDEO = 'data:' + 'video';
  const DATA_IMAGE = 'data:' + 'image';

  const dates = getAllRecapDates(user.uid);
  const recap = getRecapFor(user.uid, selectedDate);
  const visibleMoments = recap.moments.filter(m => !hidden.includes(m.id));
  const { label, tag } = formatRecapDate(selectedDate);
  const key = `${user.uid}_${selectedDate}`;

  useEffect(() => {
    if (!selectedDate) return;
    const off1 = onValue(ref(db, `recaps/${key}/likes`), s => {
      const v = s.val() || {};
      setLikeCount(Object.keys(v).length);
      setLiked(!!v[user.uid]);
    });
    const off3 = onValue(ref(db, `recaps/${key}/comments`), s => {
      const v = s.val() || {};
      setComments(Object.entries(v).map(([id, c]) => ({ id, ...c })).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)));
    });
    return () => {
      off1();
      off3();
    };
  }, [selectedDate, user.uid, db, key]);

  useEffect(() => {
    if (!selectedDate) return;
    const offA = onValue(ref(db, `recaps/${key}/appreciates`), s => {
      const v = s.val() || {};
      setAppreciateCount(Object.keys(v).length);
      setAppreciated(!!v[user.uid]);
    });
    return () => {
      offA();
    };
  }, [selectedDate, user.uid, db, key]);

  const toggleLike = async () => {
    if (liked) await remove(ref(db, `recaps/${key}/likes/${user.uid}`));
    else await set(ref(db, `recaps/${key}/likes/${user.uid}`), true);
  };

  const toggleAppreciateRecap = async () => {
    if (appreciated) {
      await remove(ref(db, `recaps/${key}/appreciates/${user.uid}`));
    } else {
      await set(ref(db, `recaps/${key}/appreciates/${user.uid}`), '🔥');
      showToast('🔥 Appreciated!', 'Recap ki Appreciate vachindhi');
    }
  };

  const addRecapVideosToClips = async () => {
    const videos = visibleMoments.filter(m => m.type === 'reel' || (m.media && m.media.startsWith(DATA_VIDEO)));
    if (!videos.length) {
      showToast('Video Moments Levu', 'Ee Recap lo Video ledu - Photo matrame undhi');
      return;
    }
    for (const m of videos) {
      await push(ref(db, 'clips'), {
        videoURL: m.media,
        media: m.media,
        caption: m.caption || 'My REAL Day ✨ - From Recap',
        music: 'No Music',
        userId: user.uid,
        userName: profile?.name || profile?.username || 'User',
        userPhoto: profile?.photo || '',
        isRealCamera: true,
        createdAt: new Date().toISOString(),
        likes: 0,
        appreciates: 0,
        commentsCount: 0,
        fromRecap: true,
        recapDate: selectedDate
      });
    }
    showToast('REAL CLIPS Ki Vellindhi! 🔥', `${videos.length} Video Moments - Clips Tab Lo - Full Screen Lo - Kanipisthayi`);
  };

  const sendComment = async () => {
    if (!comment.trim()) return;
    await push(ref(db, `recaps/${key}/comments`), {
      userId: user.uid,
      username: profile?.username || 'you',
      text: comment.trim(),
      createdAt: new Date().toISOString()
    });
    setComment('');
  };

  const sendReply = async (commentId) => {
    if (!replyText.trim()) return;
    await push(ref(db, `recaps/${key}/comments/${commentId}/replies`), {
      userId: user.uid,
      username: profile?.username || 'you',
      text: replyText.trim(),
      createdAt: new Date().toISOString()
    });
    setReplyText('');
    setReplyTo(null);
  };

  const deleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    await remove(ref(db, `recaps/${key}/comments/${commentId}`));
  };

  const deleteRecap = async () => {
    if (!window.confirm('Delete this Recap? Original posts will NOT be deleted.')) return;
    await set(ref(db, `recaps/${key}/deleted`), true);
    showToast('Recap deleted', 'Original posts are safe');
  };

  const reportRecap = async (reason) => {
    await push(ref(db, 'reports'), {
      type: 'recap',
      targetId: key,
      reporterId: user.uid,
      reason,
      createdAt: new Date().toISOString()
    });
    setShowReport(false);
    showToast('Reported', reason);
  };

  const shareRecap = (where) => {
    setShowShare(false);
    if (where === 'whatsapp') window.open(`https://wa.me/?text=${encodeURIComponent(`Check my REAL Recap - ${label} - ${visibleMoments.length} moments!`)}`, '_blank');
    if (where === 'copy') {
      navigator.clipboard.writeText(`My REAL Recap - ${label} - ${visibleMoments.length} moments`);
      showToast('Link Copied', 'Recap link copied');
    }
    if (where === 'chat') showToast('Share via Chat', 'Chat open chesi Recap pampu');
  };

  return (
    <>
      <div className="card" style={{ borderTop: '3px solid var(--amber)' }}>
        <div className="row-between">
          <b>📅 My Recap - Okate</b>
          <span className="tag">{tag || 'Past'}</span>
        </div>
        <p className="small" style={{ margin: '6px 0' }}>Profile lo okate Recap card - Date marchithe aa roju Recap vasthundi.</p>

        <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} />

        <div className="chiprow">
          {dates.slice(0, 5).map(d => {
            const f = formatRecapDate(d);
            return <button key={d} className={`chip ${selectedDate === d ? 'on' : ''}`} onClick={() => setSelectedDate(d)}>{f.tag || d.slice(5)}</button>;
          })}
        </div>

        {recap.moments.length === 0 ? (
          <p className="small center" style={{ padding: 10 }}>No moments on {label}.</p>
        ) : (
          <>
            <p>
              <b>{label}</b> • {visibleMoments.length} moments • 📷 {recap.photos} 🎬 {recap.reels} ✨ {recap.stories}
            </p>

            <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
              {visibleMoments.slice(0, 4).map(m => {
                const isV = m.type === 'reel' || (m.media && m.media.startsWith(DATA_VIDEO));
                return (
                  <div key={m.id} style={{ flex: 1, aspectRatio: '1/1', borderRadius: 12, background: hue(m.hue), overflow: 'hidden', position: 'relative' }}>
                    {m.media && m.media.startsWith(DATA_IMAGE) ? (
                      <img src={m.media} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : isV ? (
                      <video src={m.media} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : null}
                    <span style={{ position: 'absolute', bottom: 4, left: 4, fontSize: 10, background: 'rgba(0,0,0,.6)', padding: '2px 6px', borderRadius: 8 }}>
                      {m.type === 'photo' ? '📷' : m.type === 'reel' ? '🎬' : '✨'}
                    </span>
                  </div>
                );
              })}
            </div>

            {editMode ? (
              <>
                <input value={editTitle} onChange={e => setEditTitle(e.target.value)} placeholder="Recap Title" style={{ marginTop: 10 }} />
                <button className="pill" style={{ width: '100%', marginTop: 8, background: 'var(--amber)', color: '#111' }} onClick={() => { setEditMode(false); showToast('Recap Updated', editTitle); }}>Save Title</button>
              </>
            ) : (
              <p style={{ marginTop: 10 }}>
                <b>{editTitle}</b> <button onClick={() => setEditMode(true)}>✏️ Edit</button>
              </p>
            )}

            <select value={visibility} onChange={e => setVisibility(e.target.value)} style={{ marginTop: 8 }}>
              <option value="private">🔒 Private - Only Me</option>
              <option value="friends">👥 Friends Only</option>
              <option value="public">🌍 Public</option>
            </select>

            <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
              <button className="act" style={{ flex: 1, background: liked ? 'var(--pink)' : 'var(--s2)', color: liked ? '#fff' : 'var(--text)' }} onClick={toggleLike}>
                {liked ? '❤️' : '🤍'} {likeCount}
              </button>
              <button className="pill" style={{ flex: 1 }}>💬 {comments.length} Comments</button>
              <button className="pill" style={{ flex: 1 }} onClick={() => setShowShare(!showShare)}>↗ Share</button>
            </div>

            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <button className="pill" style={{ flex: 1 }} onClick={() => setRecapView({ dateKey: selectedDate, userId: user.uid })}>View Full ›</button>
              <button className="pill" style={{ flex: 1 }} onClick={() => onExport(visibleMoments, selectedDate)}>🎬 Export Video</button>
              <button className="pill" style={{ flex: 1 }} onClick={() => setShowReport(!showReport)}>🚩 Report</button>
            </div>

            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <button
                className="pill"
                style={{ flex: 1, background: appreciated ? 'var(--amber)' : 'var(--s2)', color: appreciated ? '#111' : 'var(--text)' }}
                onClick={toggleAppreciateRecap}
              >
                🔥 Appreciate {appreciateCount}
              </button>
              <button
                className="pill"
                style={{ flex: 1, background: 'var(--pink)', color: '#fff' }}
                onClick={addRecapVideosToClips}
              >
                ▶️ Add Videos to REAL CLIPS
              </button>
            </div>
            <p className="small center" style={{ marginTop: 6 }}>🔥 Appreciate - Like Kante Ekkuva - REAL Day Ki Respect • ▶️ Clips - Only REAL Camera Videos - Full Screen Lo Kanipisthayi</p>

            <button className="pill" style={{ width: '100%', marginTop: 6, background: 'var(--danger-bg)', color: 'var(--danger)' }} onClick={deleteRecap}>🗑 Delete Recap</button>

            {exportState?.exporting && (
              <div style={{ marginTop: 10 }}>
                <div className="small">Exporting... {exportState.progress}%</div>
                <div className="progress-bar"><b style={{ width: exportState.progress + '%' }} /></div>
              </div>
            )}

            {exportState?.url && (
              <>
                <video controls src={exportState.url} style={{ width: '100%', borderRadius: 12, marginTop: 10 }} />
                <a href={exportState.url} download={`REAL-Recap-${selectedDate}.webm`}>
                  <button className="pill" style={{ width: '100%', marginTop: 6, background: 'var(--green)', color: '#111' }}>⬇ Download Video</button>
                </a>
              </>
            )}

            {showShare && (
              <div className="card" style={{ marginTop: 10, marginBottom: 0 }}>
                <b>Share Recap</b>
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <button className="pill" style={{ flex: 1 }} onClick={() => shareRecap('chat')}>💬 Chat</button>
                  <button className="pill" style={{ flex: 1 }} onClick={() => shareRecap('whatsapp')}>WhatsApp</button>
                  <button className="pill" style={{ flex: 1 }} onClick={() => shareRecap('copy')}>🔗 Copy</button>
                </div>
              </div>
            )}

            {showReport && (
              <div className="card" style={{ marginTop: 10, marginBottom: 0 }}>
                <b>Report Recap</b>
                {['Spam', 'Inappropriate content', 'Harassment', 'Fake content'].map(r => (
                  <button key={r} className="pill" style={{ width: '100%', marginTop: 6 }} onClick={() => reportRecap(r)}>{r}</button>
                ))}
              </div>
            )}

            <p className="small" style={{ marginTop: 10 }}>Hide Moment:</p>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {visibleMoments.map(m => (
                <button key={m.id} className="chip" onClick={() => setHidden(p => [...p, m.id])}>
                  {m.type} • {new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} ✕
                </button>
              ))}
              {hidden.length > 0 && <button className="chip on" onClick={() => setHidden([])}>Unhide All ({hidden.length})</button>}
            </div>
          </>
        )}
      </div>

      <div className="card">
        <b>💬 Comments ({comments.length})</b>
        {comments.length === 0 ? (
          <p className="small" style={{ marginTop: 8 }}>No comments yet.</p>
        ) : comments.map(c => {
          const replies = c.replies ? Object.entries(c.replies).map(([id, r]) => ({ id, ...r })) : [];
          return (
            <div key={c.id} style={{ marginTop: 12, borderLeft: '2px solid var(--border)', paddingLeft: 10 }}>
              <div className="row">
                <div className="av sm" style={{ background: 'hsl(100 55% 42%)' }}>{(c.username || 'U')[0]}</div>
                <div style={{ flex: 1 }}>
                  <b>{c.username}</b>
                  <p>{c.text}</p>
                </div>
                {c.userId === user.uid && <button onClick={() => deleteComment(c.id)}>🗑</button>}
              </div>
              <div style={{ marginLeft: 34, marginTop: 6 }}>
                {replies.map(r => (
                  <div key={r.id} className="row" style={{ marginTop: 6 }}>
                    <div className="av sm" style={{ background: 'hsl(200 55% 42%)', width: 28, height: 28, fontSize: 11 }}>{(r.username || 'U')[0]}</div>
                    <div>
                      <b>{r.username}</b> <span className="small">replied</span>
                      <p>{r.text}</p>
                    </div>
                  </div>
                ))}
                {replyTo === c.id ? (
                  <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                    <input placeholder="Reply..." value={replyText} onChange={e => setReplyText(e.target.value)} />
                    <button className="pill" onClick={() => sendReply(c.id)}>Send</button>
                    <button className="pill" onClick={() => setReplyTo(null)}>✕</button>
                  </div>
                ) : (
                  <button className="small" style={{ marginTop: 4 }} onClick={() => setReplyTo(c.id)}>↩ Reply</button>
                )}
              </div>
            </div>
          );
        })}
        <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
          <input placeholder="Add comment..." value={comment} onChange={e => setComment(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendComment()} />
          <button className="pill" onClick={sendComment}>Send</button>
        </div>
      </div>
    </>
  );
}

function ClipsTab({ user, profile, db, showToast, setTab }) {
  const [clips, setClips] = useState([]);
  const [idx, setIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState([]);
  const [showComments, setShowComments] = useState(false);
  const [showCapture, setShowCapture] = useState(false);
  const [caption, setCaption] = useState('');
  const [music, setMusic] = useState('No Music');
  const [recordedURL, setRecordedURL] = useState(null);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [isRecording, setIsRecording] = useState(false);

  const videoRef = useRef(null);
  const camRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const touchY = useRef(0);

  useEffect(() => {
    onValue(ref(db, 'clips'), s => {
      const v = s.val() || {};
      const list = Object.entries(v).map(([id, c]) => ({ id, ...c }));
      const realOnly = list.filter(c => c.isRealCamera === true);
      realOnly.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setClips(realOnly);
    });
  }, [db]);

  useEffect(() => {
    if (clips.length > 0 && clips[idx]) {
      onValue(ref(db, `clips/${clips[idx].id}/comments`), s => {
        const v = s.val() || {};
        setComments(Object.entries(v).map(([id, c]) => ({ id, ...c })));
      });
    }
  }, [db, idx, clips]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 720, height: 1280 },
        audio: true
      });
      streamRef.current = stream;
      if (camRef.current) camRef.current.srcObject = stream;
    } catch (e) {
      alert('Camera Allow Chey!');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
    }
  };

  const startRec = () => {
    chunksRef.current = [];
    const rec = new MediaRecorder(streamRef.current, { mimeType: 'video/webm' });
    recorderRef.current = rec;
    rec.ondataavailable = e => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      setRecordedBlob(blob);
      setRecordedURL(URL.createObjectURL(blob));
    };
    rec.start();
    setIsRecording(true);
  };

  const stopRec = () => {
    recorderRef.current.stop();
    setIsRecording(false);
  };

  const publishClip = async () => {
    if (!recordedBlob) return alert('Mundhu Record Chey!');
    const cr = push(ref(db, 'clips'));
    await set(cr, {
      videoURL: recordedURL,
      caption,
      music,
      userId: user.uid,
      userName: profile?.name || 'User',
      userPhoto: profile?.photo || '',
      isRealCamera: true,
      createdAt: new Date().toISOString(),
      likes: 0,
      appreciates: 0,
      commentsCount: 0
    });
    setRecordedBlob(null);
    setRecordedURL(null);
    setCaption('');
    setShowCapture(false);
    stopCamera();
    showToast('REAL CLIP Published!', 'Only Real Moments');
  };

  const clip = clips[idx];

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) videoRef.current.pause();
    else videoRef.current.play();
    setIsPlaying(!isPlaying);
  };

  const like = async () => {
    if (!clip) return;
    await update(ref(db, 'clips/' + clip.id), { likes: (clip.likes || 0) + 1 });
  };

  const appreciate = async () => {
    if (!clip) return;
    await update(ref(db, 'clips/' + clip.id), { appreciates: (clip.appreciates || 0) + 1 });
    showToast('🔥 Appreciated!', clip.userName);
  };

  const share = async () => {
    if (!clip) return;
    if (navigator.share) {
      await navigator.share({ title: 'REAL CLIPS', text: clip.caption || 'Only Real Moments', url: window.location.href });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Link Copy Ayipoyindhi!');
    }
  };

  const follow = async () => {
    if (!clip) return;
    await push(ref(db, 'friend_requests'), {
      fromId: user.uid,
      fromUsername: profile?.username,
      toId: clip.userId,
      toUsername: clip.userName,
      status: 'accepted',
      createdAt: new Date().toISOString()
    });
    showToast('Follow Ayipoyav!', clip.userName);
  };

  const sendComment = async () => {
    if (!commentText.trim() || !clip) return;
    const c = push(ref(db, `clips/${clip.id}/comments`));
    await set(c, {
      text: commentText,
      userId: user.uid,
      userName: profile?.name || 'User',
      createdAt: new Date().toISOString()
    });
    await update(ref(db, 'clips/' + clip.id), { commentsCount: (clip.commentsCount || 0) + 1 });
    setCommentText('');
  };

  const delClip = async () => {
    if (!clip) return;
    if (!window.confirm('Ee Clip Delete Cheyala?')) return;
    await remove(ref(db, 'clips/' + clip.id));
    if (idx > 0) setIdx(idx - 1);
  };

  if (showCapture) {
    return (
      <div style={{ padding: 12, background: '#000', color: '#fff', borderRadius: 12, minHeight: '70vh' }}>
        <h3 style={{ textAlign: 'center' }}>📸 REAL Camera Only - No Gallery - No Filter - No Edit</h3>
        {!recordedURL ? (
          <>
            <video ref={camRef} autoPlay playsInline muted style={{ width: '100%', height: 400, background: '#111', borderRadius: 12, objectFit: 'cover' }} />
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 12 }}>
              <button className="pill" onClick={startCamera}>📷 Camera On</button>
              {!isRecording ? (
                <button className="pill" style={{ background: 'red', color: '#fff' }} onClick={startRec}>● Record</button>
              ) : (
                <button className="pill" onClick={stopRec}>⏹ Stop</button>
              )}
            </div>
            <select value={music} onChange={e => setMusic(e.target.value)} style={{ width: '100%', padding: 10, marginTop: 12, borderRadius: 8, color: '#000' }}>
              <option>No Music</option>
              <option>Trending - Telugu Beat</option>
              <option>Chill Vibe</option>
              <option>Mass Beat</option>
            </select>
            <p className="small center" style={{ marginTop: 8 }}>⚠️ Gallery Upload Ledu - Filter Ledu - Edit Ledu - Only REAL Camera Video Matrame Publish Avthundi!</p>
            <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => { setShowCapture(false); stopCamera(); }}>Back to Clips</button>
          </>
        ) : (
          <>
            <video src={recordedURL} controls autoPlay loop style={{ width: '100%', height: 400, borderRadius: 12, objectFit: 'cover' }} />
            <input value={caption} onChange={e => setCaption(e.target.value)} placeholder="Caption - Real Moment Gurinchi..." style={{ width: '100%', padding: 10, marginTop: 12, borderRadius: 8, color: '#000' }} />
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <button className="pill" style={{ flex: 1, background: 'var(--amber)', color: '#111' }} onClick={publishClip}>Publish - REAL CLIP</button>
              <button className="pill" onClick={() => setRecordedURL(null)}>Retake</button>
            </div>
          </>
        )}
      </div>
    );
  }

  if (!clip) {
    return (
      <div className="center" style={{ padding: 40 }}>
        <p>Inka REAL Clips Levu!</p>
        <p className="small">First REAL Clip Nuvve Capture Chey!</p>
        <button className="pill" style={{ marginTop: 12 }} onClick={() => { setShowCapture(true); setTimeout(startCamera, 100); }}>📸 Capture REAL Clip</button>
      </div>
    );
  }

  return (
    <div style={{ padding: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 12px' }}>
        <h3>REAL CLIPS - Only Real Moments</h3>
        <button className="pill" onClick={() => { setShowCapture(true); setTimeout(startCamera, 100); }}>+ Capture</button>
      </div>

      <div
        style={{ position: 'relative', height: '72vh', background: '#000', borderRadius: 12, overflow: 'hidden', margin: 12 }}
        onClick={togglePlay}
        onTouchStart={e => touchY.current = e.touches[0].clientY}
        onTouchEnd={e => {
          const dy = e.changedTouches[0].clientY - touchY.current;
          if (dy < -50 && idx < clips.length - 1) setIdx(idx + 1);
          if (dy > 50 && idx > 0) setIdx(idx - 1);
        }}
        onWheel={e => {
          if (e.deltaY > 0 && idx < clips.length - 1) setIdx(idx + 1);
          if (e.deltaY < 0 && idx > 0) setIdx(idx - 1);
        }}
      >
        <video
          ref={videoRef}
          key={clip.id}
          src={clip.videoURL || clip.media}
          autoPlay
          loop
          muted={isMuted}
          playsInline
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />

        <div style={{ position: 'absolute', top: 10, right: 10, display: 'flex', gap: 6 }} onClick={e => e.stopPropagation()}>
          <button className="pill" onClick={() => setIsMuted(!isMuted)}>{isMuted ? '🔇' : '🔊'}</button>
          <button className="pill" onClick={() => idx > 0 && setIdx(idx - 1)}>⬆️</button>
          <button className="pill" onClick={() => idx < clips.length - 1 && setIdx(idx + 1)}>⬇️</button>
        </div>

        <div style={{ position: 'absolute', right: 10, bottom: 90, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }} onClick={e => e.stopPropagation()}>
          <button className="pill" onClick={like}>❤️<div style={{ fontSize: 11 }}>{clip.likes || 0}</div></button>
          <button className="pill" onClick={() => setShowComments(!showComments)}>💬<div style={{ fontSize: 11 }}>{clip.commentsCount || 0}</div></button>
          <button className="pill" onClick={appreciate}>🔥<div style={{ fontSize: 11 }}>{clip.appreciates || 0}</div></button>
          <button className="pill" onClick={share}>↗️</button>
          <button className="pill" onClick={follow}>+ Follow</button>
        </div>

        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: 12, color: '#fff', background: 'linear-gradient(transparent, rgba(0,0,0,0.85))' }} onClick={e => e.stopPropagation()}>
          <div style={{ fontWeight: 'bold' }}>@{clip.userName} • REAL ✅ • 🎵 {clip.music || 'No Music'}</div>
          <div style={{ fontSize: 13, marginTop: 4 }}>{clip.caption}</div>
          <div style={{ fontSize: 11, color: '#ddd', marginTop: 4 }}>
            {idx + 1} / {clips.length} • {clip.userId === user.uid ? <span onClick={delClip} style={{ color: '#ff6b6b' }}>🗑️ Delete My Clip</span> : <span>View Profile →</span>}
          </div>
          {!isPlaying && <div style={{ textAlign: 'center', fontSize: 28 }}>⏸️ Paused - Tap to Play</div>}
        </div>

        {showComments && (
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: '#fff', color: '#000', padding: 12, maxHeight: 220, overflowY: 'auto', borderTopLeftRadius: 16, borderTopRightRadius: 16 }} onClick={e => e.stopPropagation()}>
            <div className="row-between">
              <b>Comments</b>
              <button onClick={() => setShowComments(false)}>X</button>
            </div>
            {comments.map(c => (
              <div key={c.id} style={{ padding: '6px 0', borderBottom: '1px solid #eee' }}>
                <b>{c.userName}:</b> {c.text}
              </div>
            ))}
            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              <input value={commentText} onChange={e => setCommentText(e.target.value)} placeholder="Comment..." style={{ flex: 1 }} />
              <button className="pill" onClick={sendComment}>Send</button>
            </div>
          </div>
        )}
      </div>

      <p className="small center">Swipe Up / Down - Next Clip • Tap Video - Pause / Resume • Infinite Scrolling</p>
    </div>
  );
}

function StoryViewer({ stories, idx, setIdx, onClose, U, hue, timeAgo }) {
  const s = stories[idx];

  useEffect(() => {
    if (!s) {
      onClose();
      return;
    }
    const t = setTimeout(() => {
      if (idx + 1 >= stories.length) onClose();
      else setIdx(idx + 1);
    }, 4500);
    return () => clearTimeout(t);
  }, [idx, s, stories, onClose, setIdx]);

  if (!s) return null;
  const u = U(s.userId);

  return (
    <div className="story-viewer">
      <div className="progress">
        {stories.map((_, i) => (
          <i key={i}>
            <b style={{ width: i < idx ? '100%' : i === idx ? '30%' : '0%' }} />
          </i>
        ))}
      </div>
      <div className="row-between" style={{ padding: 10 }}>
        <div className="row">
          <div className="av sm" style={{ background: `hsl(${u.hue} 55% 42%)` }}>{(u.name || 'U')[0]}</div>
          <b>{u.name}</b>
          <span className="small">{timeAgo(s.createdAt)} ago</span>
        </div>
        <button className="iconbtn" onClick={onClose}>✕</button>
      </div>
      <div
        style={{ flex: 1, background: hue(s.hue || 20), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 60, cursor: 'pointer' }}
        onClick={() => {
          if (idx + 1 >= stories.length) onClose();
          else setIdx(idx + 1);
        }}
      >
        📸
      </div>
      <div style={{ padding: 12, display: 'flex', gap: 8 }}>
        <input placeholder="Reply..." />
        <button className="pill">Send</button>
        <button className="pill">Viewers · {s.viewers || 0}</button>
      </div>
    </div>
  );
}

function SettingsSheet({ settings, setSettings, onClose, showToast, onLogout, user, db }) {
  const updateWindow = (k, nf, nt) => {
    const na = randomTimeInWindow(user.uid, todayKey(), k, nf, nt);
    setSettings(prev => ({ ...prev, [k]: { ...prev[k], from: nf, to: nt, alert: na } }));
    set(ref(db, `users/${user.uid}/notif/${todayKey()}/${k}`), { from: nf, to: nt, alert: na });
  };

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <h2>Settings - 3 Separate Notifications</h2>
        <p className="small">Prathi user ki different random time - Prathi roju kottha time - Missed ayithe repu kottha time.</p>
        {['photo', 'reel', 'story'].map(k => {
          const c = settings[k];
          return (
            <div key={k} className="card">
              <div className="row-between">
                <b>REAL {k.toUpperCase()} Time</b>
                <button className={`toggle ${c.on ? 'on' : ''}`} onClick={() => setSettings(prev => ({ ...prev, [k]: { ...prev[k], on: !prev[k].on } }))} />
              </div>
              <div className="small" style={{ margin: '8px 0' }}>
                Today's random alert for YOU: <b style={{ color: 'var(--amber)' }}>{c.alert || 'Generating...'}</b> • Deadline: <b>{c.to}</b> • One alert per day
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span className="small">From</span>
                <input type="time" value={c.from} onChange={e => updateWindow(k, e.target.value, c.to)} />
                <span className="small">To</span>
                <input type="time" value={c.to} onChange={e => updateWindow(k, c.from, e.target.value)} />
              </div>
              <button className="pill" style={{ width: '100%', marginTop: 8 }} onClick={() => showToast(`REAL ${k.toUpperCase()} Time!`, `Tap to capture your ${k} - Deadline ${c.to}`, k)}>Test {k} Notification</button>
            </div>
          );
        })}
        <button className="danger" onClick={onLogout} style={{ marginTop: 16 }}>Log out</button>
      </div>
    </div>
  );
}

function RecapViewer({ recapView, onClose, getRecapFor, formatRecapDate, U, posts, stories, user, friends, profile, showToast, db, setTab, onExport, exportState }) {
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        <h3>Recap - {recapView.dateKey}</h3>
        <ProfileRecapSingle
          user={user}
          profile={profile}
          getRecapFor={getRecapFor}
          getAllRecapDates={(uid) => {
            const keys = new Set([...posts.filter(p => p.userId === uid).map(p => p.createdAt.slice(0, 10)), ...stories.filter(s => s.userId === uid).map(s => s.createdAt.slice(0, 10))]);
            return [...keys].sort().reverse();
          }}
          formatRecapDate={formatRecapDate}
          setRecapView={() => onClose()}
          onExport={onExport}
          exportState={exportState}
          showToast={showToast}
          db={db}
        />
        <button className="pill" style={{ width: '100%', marginTop: 10 }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

async function exportRecapVideo(moments, opts, onProgress) {
  const { durationPer = 3, title = 'My REAL Day', username = 'user', dateLabel = '' } = opts || {};
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d');

  const DATA_IMAGE = 'data:' + 'image';

  const loadImg = (src) => new Promise(res => {
    if (!src || !src.startsWith(DATA_IMAGE)) {
      res(null);
      return;
    }
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });

  const imgs = await Promise.all(moments.map(m => loadImg(m.media)));
  const stream = canvas.captureStream(30);
  let rec;
  try {
    rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 5000000 });
  } catch {
    rec = new MediaRecorder(stream, { mimeType: 'video/webm' });
  }

  const chunks = [];
  rec.ondataavailable = e => {
    if (e.data.size) chunks.push(e.data);
  };

  const done = new Promise(res => {
    rec.onstop = res;
  });

  rec.start();
  const totalFrames = moments.length * durationPer * 30 + 90;

  const drawFrame = (frame) => {
    ctx.fillStyle = '#101114';
    ctx.fillRect(0, 0, 720, 1280);

    if (frame < 45) {
      ctx.fillStyle = '#ffc247';
      ctx.font = '800 64px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('REAL.', 360, 560);
      ctx.fillStyle = '#fff';
      ctx.font = '600 28px sans-serif';
      ctx.fillText(title, 360, 620);
      ctx.fillStyle = '#9b9da8';
      ctx.font = '400 22px sans-serif';
      ctx.fillText(dateLabel + ' • @' + username, 360, 665);
    } else if (frame >= totalFrames - 45) {
      ctx.fillStyle = '#ffc247';
      ctx.font = '800 48px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Made on REAL.', 360, 640);
      ctx.fillStyle = '#9b9da8';
      ctx.font = '400 22px sans-serif';
      ctx.fillText('Three moments a day. No filters.', 360, 690);
    } else {
      const idx = Math.min(Math.floor((frame - 45) / (durationPer * 30)), moments.length - 1);
      const m = moments[idx];
      const im = imgs[idx];

      if (im) {
        const scale = Math.max(720 / im.width, 1280 / im.height);
        const w = im.width * scale, h = im.height * scale;
        ctx.drawImage(im, (720 - w) / 2, (1280 - h) / 2, w, h);
      } else {
        ctx.fillStyle = '#222';
        ctx.fillRect(0, 0, 720, 1280);
        ctx.font = '80px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(m.type === 'photo' ? '📷' : m.type === 'reel' ? '🎬' : '✨', 360, 640);
      }

      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.fillRect(0, 1080, 720, 200);
      ctx.fillStyle = '#fff';
      ctx.font = '600 26px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText((m.type || '').toUpperCase() + ' • ' + new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }), 30, 1130);
      ctx.fillStyle = '#ddd';
      ctx.font = '400 22px sans-serif';
      const cap = (m.caption || '').slice(0, 42);
      ctx.fillText(cap, 30, 1170);
      ctx.fillStyle = '#ffc247';
      ctx.font = '800 22px sans-serif';
      ctx.fillText('REAL • ' + (idx + 1) + '/' + moments.length, 30, 1220);

      moments.forEach((_, i) => {
        ctx.fillStyle = i === idx ? '#ffc247' : 'rgba(255,255,255,.4)';
        ctx.beginPath();
        ctx.arc(30 + i * 22, 1260, 6, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    if (onProgress) onProgress(Math.round((frame / totalFrames) * 100));
  };

  for (let f = 0; f < totalFrames; f++) {
    drawFrame(f);
    await new Promise(r => setTimeout(r, 1000 / 30));
  }

  rec.stop();
  await done;
  return new Blob(chunks, { type: 'video/webm' });
}

async function exportRecapVideoToClips(blob, extra) {
  const { moments = [], user, profile, db, showToast, title = 'My REAL Day', dateLabel = '' } = extra || {};
  const DATA_VIDEO = 'data:' + 'video';
  if (!blob) return null;
  if (!db || !user) {
    if (showToast) showToast('Clips Ki Pampalem', 'Login Avvu - Mundhu');
    return null;
  }

  const videoURL = await new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });

  const clipRef = push(ref(db, 'clips'));
  await set(clipRef, {
    videoURL: videoURL,
    media: videoURL,
    caption: (title || 'My REAL Day') + ' - ' + (dateLabel || '') + ' • ' + moments.length + ' Real Moments ✨',
    music: 'No Music',
    userId: user.uid,
    userName: profile?.name || profile?.username || 'User',
    userPhoto: profile?.photo || '',
    isRealCamera: true,
    fromRecap: true,
    recapDate: dateLabel || new Date().toISOString().slice(0, 10),
    createdAt: new Date().toISOString(),
    likes: 0,
    appreciates: 0,
    commentsCount: 0
  });

  const videoMoments = moments.filter(m => m.type === 'reel' || m.type === 'REEL' || (m.media && m.media.startsWith(DATA_VIDEO)));
  for (const m of videoMoments) {
    await push(ref(db, 'clips'), {
      videoURL: m.media,
      media: m.media,
      caption: m.caption || 'My REAL moment ✨ - From Recap',
      music: 'No Music',
      userId: user.uid,
      userName: profile?.name || profile?.username || 'User',
      userPhoto: profile?.photo || '',
      isRealCamera: true,
      fromRecap: true,
      recapDate: dateLabel || '',
      createdAt: new Date().toISOString(),
      likes: 0,
      appreciates: 0,
      commentsCount: 0
    });
  }

  if (showToast) {
    showToast('REAL CLIPS Ki Vellindhi! 🔥', `Recap Video + ${videoMoments.length} Video Moments - Clips Tab Lo - Full Screen Lo Kanipisthayi`);
  }

  return { clipId: clipRef.key, videoURL, videoMomentsCount: videoMoments.length };
}

export default App;
