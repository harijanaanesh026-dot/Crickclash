import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import { db, auth } from './firebase';
import { ref, push, set, onValue, remove, update, get } from 'firebase/database';
import { signInAnonymously, onAuthStateChanged, signOut } from 'firebase/auth';

const CATS = ["All", "College", "City", "Locality", "Coding", "Cricket", "Sports", "Music"];

function compressImage(file) {
  return new Promise((res) => {
    const r = new FileReader();
    r.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        let w = img.width, h = img.height;
        if (w > 800) { h = h * (800 / w); w = 800; }
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        res(c.toDataURL('image/jpeg', 0.6));
      };
      img.src = e.target.result;
    };
    r.readAsDataURL(file);
  });
}

function buildCommentTree(comments) {
  const map = {};
  const roots = [];
  Object.values(comments || {}).forEach((c) => { map[c.id] = { ...c, children: [] }; });
  Object.values(comments || {}).forEach((c) => {
    if (c.parentId && map[c.parentId]) map[c.parentId].children.push(map[c.id]);
    else roots.push(map[c.id]);
  });
  return roots;
}

function showBrowserNotif(title, body) {
  if (Notification.permission === 'granted') {
    try { new Notification(title, { body, icon: 'https://cdn-icons-png.flaticon.com/512/2111/2111463.png' }); } catch {}
  }
}

function triggerConfetti() {
  if (typeof document === 'undefined') return;
  const el = document.createElement('div');
  el.textContent = '🎉';
  el.style.cssText = 'position:fixed;top:50%;left:50%;font-size:40px;transform:translate(-50%,-50%) scale(0);animation:pop .6s ease;z-index:999;pointer-events:none';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 600);
}

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('gather_theme') || 'light');
  const [tab, setTab] = useState('today');
  const [discoverSearch, setDiscoverSearch] = useState('');
  const [discoverCat, setDiscoverCat] = useState('All');
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [showWelcome, setShowWelcome] = useState(true);
  const [authMode, setAuthMode] = useState('signup');
  const [loginForm, setLoginForm] = useState({ handle: '', password: '' });
  const [signupForm, setSignupForm] = useState({ name: '', handle: '', password: '', igHandle: '', area: '', bio: '' });
  const [todayItems, setTodayItems] = useState([]);
  const [communities, setCommunities] = useState([]);
  const [joinedComms, setJoinedComms] = useState(new Set());
  const [joinedToday, setJoinedToday] = useState(new Set());
  const [toast, setToast] = useState('');
  const [showComments, setShowComments] = useState(null);
  const [commentInputs, setCommentInputs] = useState({});
  const [replyTo, setReplyTo] = useState(null);
  const [showDM, setShowDM] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [createText, setCreateText] = useState('');
  const [photoPrev, setPhotoPrev] = useState(null);
  const [newCommName, setNewCommName] = useState('');
  const [newCommCat, setNewCommCat] = useState('Locality');
  const [showNewComm, setShowNewComm] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', handle: '', area: '', bio: '', igHandle: '' });
  const [showActivity, setShowActivity] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [showInstall, setShowInstall] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifPerm, setNotifPerm] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'default');
  const [streak, setStreak] = useState(() => parseInt(localStorage.getItem('gather_streak') || '1'));
  const [showStories, setShowStories] = useState(null);
  const [mapMode, setMapMode] = useState(false);

  const fileRef = useRef(null);
  const avatarRef = useRef(null);
  const showToast = (m) => { setToast(m); setTimeout(() => setToast(''), 2500); };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('gather_theme', theme);
  }, [theme]);

  useEffect(() => {
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); setInstallPrompt(e); setShowInstall(true); });
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) { showToast('Chrome menu - Add to Home Screen'); return; }
    installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') { showToast('Installed'); setShowInstall(false); }
  };

  const enableNotif = async () => {
    const p = await Notification.requestPermission();
    setNotifPerm(p);
    if (p === 'granted') { showToast('Notifications enabled'); showBrowserNotif('Gather', 'You will get like and comment updates'); }
    else showToast('Permission denied');
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setFirebaseUser(user);
        const snap = await get(ref(db, `users/${user.uid}`));
        if (snap.exists()) { setProfile(snap.val()); setShowWelcome(false); }
        else setShowWelcome(true);
      } else {
        setFirebaseUser(null); setProfile(null); setShowWelcome(true);
        signInAnonymously(auth).catch(() => {});
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsubPosts = onValue(ref(db, 'posts'), (snap) => {
      const val = snap.val() || {};
      const arr = Object.entries(val).map(([id, data]) => ({ id, ...data })).sort((a, b) => b.created - a.created);
      setTodayItems(arr);
    });
    const unsubComms = onValue(ref(db, 'communities'), (snap) => {
      const val = snap.val() || {};
      const arr = Object.entries(val).map(([id, data]) => ({ id, ...data }));
      if (arr.length === 0) {
        const seed = [
          { name: 'Kurnool Coders', cat: 'Coding', members: 12, gradient: 'linear-gradient(135deg,#3d3dff,#7a5cff)', area: 'Kurnool', trending: true, created: Date.now() },
          { name: 'Kurnool Cricket', cat: 'Cricket', members: 28, gradient: 'linear-gradient(135deg,#e0457b,#ff7a59)', area: 'Kurnool', trending: true, created: Date.now() }
        ];
        seed.forEach(s => push(ref(db, 'communities'), s));
      } else setCommunities(arr);
    });
    return () => { unsubPosts(); unsubComms(); };
  }, []);

  useEffect(() => {
    if (!firebaseUser) return;
    const unsubNotif = onValue(ref(db, `notifications/${firebaseUser.uid}`), (snap) => {
      const val = snap.val() || {};
      const arr = Object.entries(val).map(([key, data]) => ({ key, ...data })).sort((a, b) => b.created - a.created);
      setNotifications(arr);
    });
    return () => unsubNotif();
  }, [firebaseUser]);

  const toggleTheme = () => setTheme(t => t === 'light' ? 'dark' : 'light');

  const toggleLike = async (post) => {
    if (!firebaseUser) { showToast('Login first'); return; }
    const likesRef = ref(db, `posts/${post.id}/likes`);
    const snap = await get(likesRef);
    const likes = snap.val() || {};
    const hasLiked = Object.values(likes).some(l => l.uid === firebaseUser.uid);
    if (hasLiked) {
      for (const [key, l] of Object.entries(likes)) {
        if (l.uid === firebaseUser.uid) await remove(ref(db, `posts/${post.id}/likes/${key}`));
      }
    } else {
      await push(likesRef, { uid: firebaseUser.uid, handle: profile.handle, created: Date.now() });
      triggerConfetti();
      if (post.authorId !== firebaseUser.uid) {
        await push(ref(db, `notifications/${post.authorId}`), {
          type: 'like', title: 'New like', body: profile.name + ' liked your post',
          from: profile.name, handle: profile.handle, postId: post.id, created: Date.now(), read: false
        });
      }
    }
  };

  const sharePost = async (post) => {
    const url = 'https://crickclash.in/join/' + (profile?.handle || '');
    const text = post.title + ' - ' + url;
    if (navigator.share) { try { await navigator.share({ title: post.title, text, url }); } catch {} }
    else { await navigator.clipboard.writeText(text); showToast('Link copied'); }
  };

  const shareProfile = async () => {
    const url = 'https://crickclash.in/join/' + profile.handle;
    if (navigator.share) { try { await navigator.share({ title: 'Join @' + profile.handle, text: profile.name + ' - ' + profile.area, url }); } catch {} }
    else { await navigator.clipboard.writeText(url); showToast('Profile link copied'); }
  };

  const handleSignup = async () => {
    const { name, handle, password, igHandle, area, bio } = signupForm;
    if (!name.trim() || !handle.trim() || !password.trim()) { showToast('Fill required'); return; }
    if (!firebaseUser) { showToast('Wait...'); return; }
    const userData = {
      uid: firebaseUser.uid, name: name.trim(), handle: handle.trim().toLowerCase(),
      password: password.trim(), igHandle: igHandle.trim(), area: area.trim(),
      bio: bio.trim(), photo: null, verified: !!igHandle.trim(),
      referral: 'crickclash.in/join/' + handle.trim().toLowerCase(), created: Date.now()
    };
    await set(ref(db, `users/${firebaseUser.uid}`), userData);
    setProfile(userData); setShowWelcome(false); showToast('Welcome @' + userData.handle); triggerConfetti();
  };

  const handleLogin = async () => {
    const snap = await get(ref(db, 'users')); const users = snap.val() || {};
    const found = Object.values(users).find(u => u.handle === loginForm.handle.toLowerCase() && u.password === loginForm.password);
    if (!found) { showToast('Wrong credentials'); return; }
    setProfile(found); setShowWelcome(false); showToast('Welcome back @' + found.handle);
  };

  const handleLogout = async () => {
    if (!window.confirm('Logout?')) return;
    await signOut(auth); setProfile(null); setShowWelcome(true); await signInAnonymously(auth);
  };

  const handleAvatar = async (e) => {
    const f = e.target.files?.[0]; if (!f || !firebaseUser) return;
    const c = await compressImage(f);
    await update(ref(db, `users/${firebaseUser.uid}`), { photo: c });
    setProfile({ ...profile, photo: c }); showToast('Photo updated');
  };

  const handlePhoto = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    const c = await compressImage(f); setPhotoPrev(c);
  };

  const publish = async () => {
    if (!createText.trim() && !photoPrev) { showToast('Add something'); return; }
    const post = {
      title: createText.slice(0, 80), text: createText.slice(0, 500), photo: photoPrev,
      author: profile.name, handle: profile.handle, authorId: firebaseUser.uid,
      area: profile.area, verified: profile.verified, created: Date.now()
    };
    await push(ref(db, 'posts'), post);
    setCreateText(''); setPhotoPrev(null); setShowCreate(false); showToast('Published - Streak +1');
    const ns = streak + 1; setStreak(ns); localStorage.setItem('gather_streak', ns.toString()); triggerConfetti();
  };

  const deletePost = async (id) => { if (!window.confirm('Delete?')) return; await remove(ref(db, `posts/${id}`)); showToast('Deleted'); };

  const addComment = async (postId) => {
    const txt = (commentInputs[postId] || '').trim(); if (!txt) return;
    const parentId = replyTo?.postId === postId ? replyTo.commentId : null;
    const comment = { id: Date.now().toString(), text: txt.slice(0, 300), author: profile.name, authorId: firebaseUser.uid, parentId, created: Date.now() };
    await push(ref(db, `posts/${postId}/comments`), comment);
    const post = todayItems.find(p => p.id === postId);
    if (post && post.authorId !== firebaseUser.uid) {
      await push(ref(db, `notifications/${post.authorId}`), {
        type: 'comment', title: 'New comment', body: profile.name + ': ' + txt.slice(0, 50),
        from: profile.name, handle: profile.handle, text: txt.slice(0, 50), postId, created: Date.now(), read: false
      });
    }
    setCommentInputs((p) => ({ ...p, [postId]: '' })); setReplyTo(null);
  };

  const deleteComment = async (postId, commentId) => {
    if (!window.confirm('Delete?')) return;
    const snap = await get(ref(db, `posts/${postId}/comments`)); const val = snap.val() || {};
    for (const [key, c] of Object.entries(val)) {
      if (c.id === commentId || c.parentId === commentId) await remove(ref(db, `posts/${postId}/comments/${key}`));
    }
  };

  const markAllRead = async () => {
    for (const n of notifications) { await update(ref(db, `notifications/${firebaseUser.uid}/${n.key}`), { read: true }); }
    showToast('All marked read');
  };

  const clearNotif = async () => {
    if (!window.confirm('Clear all?')) return;
    await remove(ref(db, `notifications/${firebaseUser.uid}`)); showToast('Cleared');
  };

  const startReply = (postId, comment) => setReplyTo({ postId, commentId: comment.id, author: comment.author });
  const toggleJoinToday = (id) => { const s = new Set(joinedToday); if (s.has(id)) s.delete(id); else { s.add(id); triggerConfetti(); const ns = streak + 1; setStreak(ns); localStorage.setItem('gather_streak', ns.toString()); } setJoinedToday(s); };
  const toggleJoinComm = (id) => { const s = new Set(joinedComms); if (s.has(id)) s.delete(id); else s.add(id); setJoinedComms(s); };

  const createCommunity = async () => {
    if (!newCommName.trim()) { showToast('Enter name'); return; }
    const grads = ['linear-gradient(135deg,#3d3dff,#7a5cff)', 'linear-gradient(135deg,#0fa968,#16c4b5)', 'linear-gradient(135deg,#e0457b,#ff7a59)'];
    const c = {
      name: newCommName.trim(), cat: newCommCat, members: 1,
      gradient: grads[communities.length % grads.length], area: profile?.area || 'Kurnool',
      trending: false, created: Date.now()
    };
    await push(ref(db, 'communities'), c); setNewCommName(''); setShowNewComm(false); showToast('Community created - Growth unlocked'); triggerConfetti();
  };

  const openEdit = () => { setEditForm({ name: profile.name || '', handle: profile.handle || '', area: profile.area || '', bio: profile.bio || '', igHandle: profile.igHandle || '' }); setShowEditProfile(true); };

  const saveEdit = async () => {
    if (!editForm.name.trim()) { showToast('Add name'); return; }
    const updated = {
      ...profile, name: editForm.name.trim(), handle: editForm.handle.trim().toLowerCase(),
      area: editForm.area.trim(), bio: editForm.bio.trim(), igHandle: editForm.igHandle.trim(),
      verified: !!editForm.igHandle.trim()
    };
    await update(ref(db, `users/${firebaseUser.uid}`), updated);
    setProfile(updated); setShowEditProfile(false); showToast('Profile updated');
  };

  const filteredComms = communities.filter(c => {
    const byCat = filter === 'All' || c.cat === filter;
    const bySearch = !search || c.name.toLowerCase().includes(search.toLowerCase());
    return byCat && bySearch;
  });

  const discoverFiltered = communities.filter(c => {
    const byCat = discoverCat === 'All' || c.cat === discoverCat;
    const bySearch = !discoverSearch || c.name.toLowerCase().includes(discoverSearch.toLowerCase());
    return byCat && bySearch;
  });

  const trendingComms = communities.filter(c => c.trending);
  const unreadCount = notifications.filter(n => !n.read).length;

  const renderComments = (comments, postId, level = 0) => comments.map((c) => (
    <div key={c.id} style={{ marginLeft: level * 12, borderLeft: level > 0 ? '2px solid var(--border)' : 'none', paddingLeft: level > 0 ? 8 : 0, marginTop: 8 }}>
      <div style={{ display: 'flex', gap: 6 }}>
        <div style={{ width: 22, height: 22, borderRadius: 8, background: 'var(--chip)', display: 'grid', placeItems: 'center', fontSize: 11 }}>{c.author[0]}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12 }}><b>{c.author}</b></div>
          <div style={{ fontSize: 13 }}>{c.text}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
            <button className="chip" style={{ padding: '2px 8px', fontSize: 11 }} onClick={() => startReply(postId, c)}>Reply</button>
            {c.authorId === firebaseUser?.uid && <button className="chip" style={{ padding: '2px 8px', fontSize: 11 }} onClick={() => deleteComment(postId, c.id)}>Delete</button>}
          </div>
        </div>
      </div>
      {c.children?.length > 0 && <div>{renderComments(c.children, postId, level + 1)}</div>}
    </div>
  ));

  return (
    <div className="gather-app">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;800&family=DM+Sans:wght@400;500;700&display=swap');
        :root{ --bg:#f4f5fa; --card:#ffffff; --text:#0f1230; --muted:#656a8a; --accent:#3d3dff; --on-accent:#ffffff; --border:#e3e5f0; --chip:#e9eaf6; --header:rgba(244,245,250,.92); --success:#14a05a; }
        [data-theme="dark"]{ --bg:#0d0f20; --card:#171a34; --text:#eef0ff; --muted:#9a9fc4; --accent:#8c8cff; --on-accent:#0d0f20; --border:#262a4d; --chip:#20244a; --header:rgba(13,15,32,.92); }
        *{box-sizing:border-box} .gather-app{max-width:560px;margin:0 auto;min-height:100vh;background:var(--bg);color:var(--text);font-family:'DM Sans',system-ui;padding-bottom:90px}
        .header{position:sticky;top:0;z-index:20;display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:var(--header);backdrop-filter:blur(20px);border-bottom:1px solid var(--border)}
        .logo{display:flex;align-items:center;gap:8px;font-weight:800;font-family:'Bricolage Grotesque'} .logo-mark{width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#3d3dff,#ff6a4d);display:grid;place-items:center;color:#fff;box-shadow:0 4px 12px rgba(61,61,255,.3)}
        .page{padding:16px} .card{background:var(--card);border:1px solid var(--border);border-radius:20px;padding:14px;margin-bottom:12px;box-shadow:0 2px 12px rgba(0,0,0,.04);transition:.2s} .card:hover{transform:translateY(-1px);box-shadow:0 8px 24px rgba(0,0,0,.08)}
        .btn{border:0;border-radius:14px;padding:10px 16px;font-weight:600;cursor:pointer;min-height:44px;transition:.2s} .btn.primary{background:var(--accent);color:var(--on-accent);box-shadow:0 4px 12px rgba(61,61,255,.25)} .btn.ghost{background:var(--chip);color:var(--text)} .btn.done{background:var(--success);color:#fff}
        .chip{border:1px solid var(--border);background:var(--chip);border-radius:20px;padding:8px 14px;font-size:13px;cursor:pointer;min-height:36px;color:var(--text);transition:.2s} .chip.active{background:var(--text);color:var(--bg);box-shadow:0 2px 8px rgba(0,0,0,.15)}
        .tile{width:150px;min-width:150px;border-radius:18px;padding:14px;color:#fff;box-shadow:0 8px 20px rgba(0,0,0,.15)} .bottom-nav{position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:560px;display:flex;justify-content:space-around;align-items:center;background:var(--header);backdrop-filter:blur(20px);border-top:1px solid var(--border);padding:8px;z-index:30}
        .nav{border:0;background:transparent;display:flex;flex-direction:column;align-items:center;color:var(--muted);font-size:10px;min-width:44px;min-height:44px;cursor:pointer;transition:.2s} .nav.active{color:var(--text);font-weight:700;transform:scale(1.05)} .nav.create{width:52px;height:52px;border-radius:18px;background:linear-gradient(135deg,#3d3dff,#ff6a4d);color:#fff;font-size:26px;margin-top:-18px;box-shadow:0 8px 20px rgba(61,61,255,.4)}
        .hero-num{font-family:'Bricolage Grotesque';font-size:76px;font-weight:800;line-height:.9;background:linear-gradient(135deg,var(--text),var(--accent));-webkit-background-clip:text;-webkit-text-fill-color:transparent} .progress{height:8px;background:var(--chip);border-radius:20px;overflow:hidden;margin-top:10px} .progress-bar{height:100%;background:linear-gradient(90deg,#3d3dff,#ff6a4d);transition:width .5s ease}
        .sheet-bg{position:fixed;inset:0;background:rgba(0,0,0,.4);backdrop-filter:blur(4px);z-index:40;display:grid;align-items:end;animation:fadeIn .2s} .sheet{background:var(--card);border-radius:24px 24px 0 0;padding:16px;max-height:88vh;overflow:auto;animation:slideUp .3s ease}
        .toast{position:fixed;bottom:90px;left:50%;transform:translateX(-50%);background:var(--text);color:var(--bg);padding:10px 16px;border-radius:20px;font-size:13px;z-index:50;box-shadow:0 8px 24px rgba(0,0,0,.2)}
        .input{width:100%;border:1px solid var(--border);background:var(--card);border-radius:14px;padding:12px;color:var(--text);transition:.2s} .input:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(61,61,255,.15);outline:none} .photo{width:100%;border-radius:14px;margin-top:10px;max-height:320px;object-fit:cover}
        .welcome{position:fixed;inset:0;z-index:100;background:var(--bg);display:grid;place-items:center;padding:24px}
        .banner{background:linear-gradient(135deg,#3d3dff,#7a5cff);color:#fff;border-radius:16px;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;box-shadow:0 4px 16px rgba(61,61,255,.25)} .banner2{background:linear-gradient(135deg,#ff6a4d,#ff9a5c);color:#fff;border-radius:16px;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}
        .badge{background:#ff3b30;color:#fff;font-size:10px;padding:2px 6px;border-radius:10px;position:absolute;top:-4px;right:-6px;animation:pulse 1.5s infinite}
        .story-ring{width:62px;height:62px;border-radius:20px;padding:3px;background:linear-gradient(135deg,#3d3dff,#ff6a4d,#7a5cff);display:grid;place-items:center;cursor:pointer;transition:.2s} .story-ring:hover{transform:scale(1.05)} .story-inner{width:100%;height:100%;border-radius:17px;background:var(--card);display:grid;place-items:center;font-weight:700}
        .streak-pill{background:linear-gradient(135deg,#ff6a4d,#ffb347);color:#fff;padding:6px 12px;border-radius:20px;font-size:12px;font-weight:700;display:flex;align-items:center;gap:4px;box-shadow:0 2px 8px rgba(255,106,77,.3)}
        @keyframes pop{0%{transform:translate(-50%,-50%) scale(0)}50%{transform:translate(-50%,-50%) scale(1.3)}100%{transform:translate(-50%,-50%) scale(1)}} @keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.15)}} @keyframes fadeIn{from{opacity:0}to{opacity:1}} @keyframes slideUp{from{transform:translateY(100%)}to{transform:translateY(0)}}
      `}</style>

      <div className="header">
        <div className="logo"><div className="logo-mark">G</div>Gather.<span style={{ fontSize: 11, color: 'var(--muted)', marginLeft: 6 }}>@{profile?.handle || '...'}</span></div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {profile && <div className="streak-pill">🔥 {streak} day</div>}
          <button className="chip" onClick={toggleTheme}>{theme === 'light' ? '🌙' : '☀️'}</button>
          <button className="chip" style={{ position: 'relative' }} onClick={() => setShowActivity(true)}>🔔{unreadCount > 0 && <span className="badge">{unreadCount}</span>}</button>
        </div>
      </div>

      {showInstall && (
        <div style={{ padding: '12px 16px 0' }}>
          <div className="banner"><div><div style={{ fontWeight: 700, fontSize: 13 }}>Install app - Modern PWA</div><div style={{ fontSize: 11, opacity: .9 }}>Add to home - Offline ready</div></div><div style={{ display: 'flex', gap: 6 }}><button className="btn ghost" style={{ background: 'rgba(255,255,255,.2)', color: '#fff', padding: '8px 12px', fontSize: 12 }} onClick={() => setShowInstall(false)}>Later</button><button className="btn ghost" style={{ background: '#fff', color: '#3d3dff', padding: '8px 12px', fontSize: 12 }} onClick={handleInstall}>Install</button></div></div>
        </div>
      )}

      {notifPerm !== 'granted' && !showWelcome && (
        <div style={{ padding: '12px 16px 0' }}>
          <div className="banner2"><div><div style={{ fontWeight: 700, fontSize: 13 }}>Enable push - Future growth</div><div style={{ fontSize: 11, opacity: .9 }}>Likes & nearby alerts</div></div><button className="btn ghost" style={{ background: '#fff', color: '#ff6a4d', padding: '8px 12px', fontSize: 12 }} onClick={enableNotif}>Enable</button></div>
        </div>
      )}

      {showWelcome && (
        <div className="welcome">
          <div style={{ width: 360, maxWidth: '92vw' }}>
            <div style={{ textAlign: 'center' }}><div className="logo-mark" style={{ width: 64, height: 64, margin: '0 auto', fontSize: 28 }}>G</div><div style={{ fontSize: 44, fontWeight: 800, fontFamily: 'Bricolage Grotesque', marginTop: 12 }}>Gather.</div><div style={{ color: 'var(--muted)', fontSize: 14 }}>People near you. Things happening today. 🔥 Growth V2</div></div>
            <div style={{ display: 'flex', gap: 8, marginTop: 20 }}><button className={authMode === 'login' ? 'chip active' : 'chip'} style={{ flex: 1 }} onClick={() => setAuthMode('login')}>Login</button><button className={authMode === 'signup' ? 'chip active' : 'chip'} style={{ flex: 1 }} onClick={() => setAuthMode('signup')}>Create account</button></div>
            {authMode === 'login' ? (
              <div style={{ marginTop: 16 }}><input className="input" placeholder="Username" value={loginForm.handle} onChange={(e) => setLoginForm({ ...loginForm, handle: e.target.value })} /><input className="input" type="password" placeholder="Password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} style={{ marginTop: 8 }} /><button className="btn primary" style={{ width: '100%', marginTop: 12, padding: 14 }} onClick={handleLogin}>Continue 🚀</button></div>
            ) : (
              <div style={{ marginTop: 16 }}><input className="input" placeholder="Full name" value={signupForm.name} onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })} /><input className="input" placeholder="Username" value={signupForm.handle} onChange={(e) => setSignupForm({ ...signupForm, handle: e.target.value })} style={{ marginTop: 8 }} /><input className="input" type="password" placeholder="Password" value={signupForm.password} onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })} style={{ marginTop: 8 }} /><input className="input" placeholder="Instagram handle (optional) - Verified" value={signupForm.igHandle} onChange={(e) => setSignupForm({ ...signupForm, igHandle: e.target.value })} style={{ marginTop: 8 }} /><input className="input" placeholder="Area - Kurnool" value={signupForm.area} onChange={(e) => setSignupForm({ ...signupForm, area: e.target.value })} style={{ marginTop: 8 }} /><button className="btn primary" style={{ width: '100%', marginTop: 12, padding: 14 }} onClick={handleSignup}>Create account 🚀</button></div>
            )}
          </div>
        </div>
      )}

      {tab === 'today' && !showWelcome && (
        <div className="page">
          <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 12, marginBottom: 4 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 62 }}>
              <div className="story-ring" onClick={() => setShowCreate(true)}><div className="story-inner" style={{ background: 'linear-gradient(135deg,#3d3dff,#ff6a4d)', color: '#fff', fontSize: 20 }}>+</div></div>
              <span style={{ fontSize: 10, color: 'var(--muted)' }}>Add</span>
            </div>
            {communities.slice(0, 6).map((c) => (
              <div key={c.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 62 }} onClick={() => setShowStories(c)}>
                <div className="story-ring"><div className="story-inner" style={{ background: c.gradient, color: '#fff' }}>{c.name[0]}</div></div>
                <span style={{ fontSize: 10, color: 'var(--muted)', maxWidth: 60, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name.split(' ')[0]}</span>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)', display: 'flex', justifyContent: 'space-between' }}><span>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} • @{profile?.handle} • 🔥{streak}</span><button className="chip" style={{ padding: '2px 8px', fontSize: 10 }} onClick={() => setMapMode(!mapMode)}>{mapMode ? 'List' : 'Map'}</button></div>
          <div className="card" style={{ marginTop: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><div><div className="hero-num">{joinedToday.size}/{todayItems.length}</div><div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>🔥 Streak {streak} days</div></div><div style={{ textAlign: 'right' }}><div style={{ fontSize: 12, color: 'var(--muted)' }}>joined today</div><div style={{ fontSize: 20, marginTop: 4 }}>🚀</div></div></div><div className="progress"><div className="progress-bar" style={{ width: (todayItems.length ? Math.round((joinedToday.size / todayItems.length) * 100) : 0) + '%' }} /></div></div>
          {mapMode ? (
            <div className="card" style={{ textAlign: 'center', padding: 24, background: 'linear-gradient(135deg,#e0f2ff,#f0e8ff)' }}><div style={{ fontSize: 32 }}>🗺️</div><div style={{ fontWeight: 700, marginTop: 8 }}>Kurnool Map - Modern</div><div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{communities.length} communities near you - Growth view</div></div>
          ) : (
            todayItems.length === 0 && <div className="card" style={{ textAlign: 'center', padding: 24 }}><div style={{ fontSize: 32 }}>🏜️</div><div style={{ fontWeight: 700, marginTop: 8 }}>Nothing here yet</div><button className="btn primary" style={{ width: '100%', marginTop: 12 }} onClick={() => setShowCreate(true)}>Create post - Start streak</button></div>
          )}
          {!mapMode && todayItems.map((item) => {
            const likes = item.likes || {}; const likeCount = Object.keys(likes).length; const hasLiked = firebaseUser && Object.values(likes).some(l => l.uid === firebaseUser.uid);
            const comms = item.comments || {}; const tree = buildCommentTree(comms);
            return (
              <div key={item.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><div style={{ display: 'flex', gap: 10 }}><div style={{ width: 36, height: 36, borderRadius: 12, background: 'linear-gradient(135deg,#3d3dff,#ff6a4d)', color: '#fff', display: 'grid', placeItems: 'center' }}>{item.author[0]}</div><div><div style={{ fontWeight: 700, display: 'flex', gap: 6 }}>{item.title} {item.verified && <span style={{ background: 'var(--text)', color: 'var(--bg)', fontSize: 9, padding: '2px 6px', borderRadius: 8 }}>✓</span>}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>@{item.handle} • {item.area}</div></div></div><button className="chip" onClick={() => deletePost(item.id)}>⋯</button></div>
                <div style={{ marginTop: 10 }}>{item.text}</div>{item.photo && <img src={item.photo} className="photo" alt="" />}
                <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                  <button className={joinedToday.has(item.id) ? 'btn done' : 'btn ghost'} onClick={() => toggleJoinToday(item.id)}>{joinedToday.has(item.id) ? 'Joined ✓' : 'Join + streak'}</button>
                  <button className={hasLiked ? 'chip active' : 'chip'} onClick={() => toggleLike(item)}>❤️ {likeCount > 0 ? likeCount : 'Like'}</button>
                  <button className="chip" onClick={() => setShowComments(showComments === item.id ? null : item.id)}>💬 {Object.keys(comms).length}</button>
                  <button className="chip" onClick={() => sharePost(item)}>Share 🚀</button>
                </div>
                {showComments === item.id && (<div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 10 }}>{tree.length === 0 ? <div style={{ fontSize: 12, color: 'var(--muted)' }}>No comments yet.</div> : renderComments(tree, item.id)}<div style={{ display: 'flex', gap: 6, marginTop: 10 }}><input className="input" placeholder="Write a comment - Grow" value={commentInputs[item.id] || ''} onChange={(e) => setCommentInputs((p) => ({ ...p, [item.id]: e.target.value }))} /><button className="btn primary" onClick={() => addComment(item.id)}>Send</button></div></div>)}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'discover' && !showWelcome && (
        <div className="page">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><div style={{ fontWeight: 800, fontSize: 22, fontFamily: 'Bricolage Grotesque' }}>Discover - Growth V2</div><span style={{ fontSize: 10, background: 'linear-gradient(135deg,#3d3dff,#7a5cff)', color: '#fff', padding: '4px 8px', borderRadius: 12 }}>NEW</span></div>
          <input className="input" placeholder="Search communities - Kurnool" value={discoverSearch} onChange={(e) => setDiscoverSearch(e.target.value)} style={{ marginTop: 12 }} />
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginTop: 12 }}>{CATS.map((c) => (<button key={c} className={discoverCat === c ? 'chip active' : 'chip'} onClick={() => setDiscoverCat(c)}>{c}</button>))}</div>
          {trendingComms.length > 0 && <><div style={{ fontWeight: 700, marginTop: 16, display: 'flex', gap: 6 }}>🔥 Trending<span style={{ fontSize: 10, background: '#ff6a4d', color: '#fff', padding: '2px 6px', borderRadius: 8 }}>HOT</span></div><div style={{ display: 'flex', gap: 10, overflowX: 'auto', marginTop: 8 }}>{trendingComms.map((c) => (<div key={c.id} className="tile" style={{ background: c.gradient }}><div style={{ fontWeight: 700, marginTop: 28 }}>{c.name}</div><div style={{ fontSize: 11 }}>{c.area}</div></div>))}</div></>}
          <div style={{ fontWeight: 700, marginTop: 16 }}>Explore • {discoverFiltered.length} - Growth ready</div>
          {discoverFiltered.map((c) => (<div key={c.id} className="card" style={{ display: 'flex', gap: 10, alignItems: 'center' }}><div style={{ width: 44, height: 44, borderRadius: 12, background: c.gradient }} /><div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{c.name}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.area}</div></div><button className={joinedComms.has(c.id) ? 'btn done' : 'btn primary'} onClick={() => toggleJoinComm(c.id)}>{joinedComms.has(c.id) ? 'Joined' : 'Join'}</button></div>))}
        </div>
      )}

      {tab === 'communities' && !showWelcome && (
        <div className="page">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><div style={{ fontWeight: 800, fontSize: 20, fontFamily: 'Bricolage Grotesque' }}>Communities</div><button className="btn primary" style={{ padding: '8px 14px', fontSize: 13 }} onClick={() => setShowNewComm(true)}>+ Create - Grow</button></div>
          <div className="card" style={{ marginTop: 12, background: 'linear-gradient(135deg,#3d3dff,#7a5cff)', color: '#fff', border: 0 }}><div style={{ fontWeight: 700 }}>🚀 Growth tip</div><div style={{ fontSize: 12, opacity: .9, marginTop: 4 }}>Create community - Get 10 members - Unlock verified badge - Future monetization</div></div>
          <div style={{ fontWeight: 700, marginTop: 16 }}>All • {filteredComms.length}</div>
          {filteredComms.map((c) => (<div key={c.id} className="card" style={{ display: 'flex', gap: 10, alignItems: 'center' }}><div style={{ width: 44, height: 44, borderRadius: 12, background: c.gradient }} /><div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{c.name}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.area} • {c.members} members</div></div><button className={joinedComms.has(c.id) ? 'btn done' : 'btn primary'} onClick={() => toggleJoinComm(c.id)}>{joinedComms.has(c.id) ? 'Joined' : 'Join'}</button></div>))}
        </div>
      )}

      {tab === 'profile' && profile && (
        <div className="page">
          <div className="card" style={{ background: theme === 'dark' ? 'linear-gradient(135deg,#2d2dff,#ff6a4d)' : 'linear-gradient(135deg,#3d3dff,#ff6a4d)', color: '#fff', border: 0, textAlign: 'center' }}>
            <button onClick={() => avatarRef.current?.click()} style={{ width: 72, height: 72, borderRadius: 20, border: '3px solid rgba(255,255,255,.5)', background: profile.photo ? `url(${profile.photo}) center/cover` : 'rgba(255,255,255,.2)', fontSize: 32, color: '#fff' }}>{!profile.photo && profile.name[0]}</button>
            <input ref={avatarRef} type="file" accept="image/*" hidden onChange={handleAvatar} />
            <div style={{ fontWeight: 800, fontSize: 20, marginTop: 10 }}>{profile.name} {profile.verified && <span style={{ background: '#fff', color: '#3d3dff', fontSize: 10, padding: '2px 8px', borderRadius: 10 }}>✓</span>} <span style={{ fontSize: 11, background: 'linear-gradient(135deg,#ffb347,#ff6a4d)', color: '#fff', padding: '2px 8px', borderRadius: 10 }}>🔥{streak}</span></div>
            <div style={{ opacity: .9, fontSize: 13 }}>@{profile.handle} • {profile.area} • Growth V2</div>
            <div style={{ opacity: .85, fontSize: 12, marginTop: 6 }}>{profile.bio || 'No bio yet.'}</div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 12, flexWrap: 'wrap' }}>
              <button className="btn ghost" style={{ background: 'rgba(255,255,255,.2)', color: '#fff' }} onClick={openEdit}>Edit</button>
              <button className="btn ghost" style={{ background: '#fff', color: '#3d3dff' }} onClick={shareProfile}>Share QR 🚀</button>
              <button className="btn ghost" style={{ background: 'rgba(255,255,255,.2)', color: '#fff' }} onClick={toggleTheme}>{theme === 'light' ? 'Moon' : 'Sun'}</button>
            </div>
            <div style={{ marginTop: 12, fontSize: 11, background: 'rgba(255,255,255,.2)', padding: '8px 12px', borderRadius: 12, display: 'inline-block' }}>crickclash.in/join/{profile.handle} • QR growth</div>
            <div style={{ marginTop: 10, display: 'flex', gap: 8, justifyContent: 'center' }}><div style={{ background: 'rgba(255,255,255,.2)', padding: '6px 12px', borderRadius: 12, fontSize: 11 }}>👥 {joinedComms.size} Joined</div><div style={{ background: 'rgba(255,255,255,.2)', padding: '6px 12px', borderRadius: 12, fontSize: 11 }}>🔥 {streak} Streak</div><div style={{ background: 'rgba(255,255,255,.2)', padding: '6px 12px', borderRadius: 12, fontSize: 11 }}>📍 {profile.area}</div></div>
          </div>
          <div className="card"><div style={{ fontWeight: 700, fontSize: 14 }}>Growth Dashboard - Future</div><div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 10 }}><div style={{ background: 'var(--chip)', padding: 12, borderRadius: 12 }}><div style={{ fontSize: 18, fontWeight: 800 }}>{todayItems.length}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>Posts today</div></div><div style={{ background: 'var(--chip)', padding: 12, borderRadius: 12 }}><div style={{ fontSize: 18, fontWeight: 800 }}>{communities.length}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>Communities</div></div></div></div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}><button className="btn ghost" style={{ flex: 1 }} onClick={handleLogout}>Logout</button><button className="btn ghost" style={{ flex: 1 }} onClick={handleInstall}>Install app</button><button className="btn ghost" style={{ flex: 1 }} onClick={shareProfile}>Share 🚀</button></div>
        </div>
      )}

      <div className="bottom-nav">
        <button className={tab === 'today' ? 'nav active' : 'nav'} onClick={() => setTab('today')}><span style={{ fontSize: 20 }}>☀️</span><span>Today</span></button>
        <button className={tab === 'discover' ? 'nav active' : 'nav'} onClick={() => setTab('discover')}><span style={{ fontSize: 20 }}>🧭</span><span>Discover</span></button>
        <button className="nav create" onClick={() => setShowCreate(true)}>+</button>
        <button className={tab === 'communities' ? 'nav active' : 'nav'} onClick={() => setTab('communities')}><span style={{ fontSize: 20 }}>👥</span><span>Communities</span></button>
        <button className={tab === 'profile' ? 'nav active' : 'nav'} onClick={() => setTab('profile')}><span style={{ fontSize: 20 }}>🙂</span><span>Profile</span></button>
      </div>

      {showStories && (
        <div className="sheet-bg" onClick={() => setShowStories(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ background: showStories.gradient, color: '#fff', textAlign: 'center', minHeight: 300, display: 'grid', placeItems: 'center' }}>
            <div><div style={{ width: 80, height: 80, borderRadius: 20, background: 'rgba(255,255,255,.2)', display: 'grid', placeItems: 'center', fontSize: 32, margin: '0 auto' }}>{showStories.name[0]}</div><div style={{ fontWeight: 800, fontSize: 22, marginTop: 16 }}>{showStories.name}</div><div style={{ opacity: .9, marginTop: 6 }}>{showStories.area} • {showStories.members} members • Growth story</div><button className="btn ghost" style={{ background: '#fff', color: '#000', marginTop: 20 }} onClick={() => { toggleJoinComm(showStories.id); setShowStories(null); showToast('Joined ' + showStories.name + ' - Growth +1'); }}>Join now 🚀</button></div>
          </div>
        </div>
      )}

      {showCreate && (
        <div className="sheet-bg" onClick={() => setShowCreate(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}><span>New post - Growth</span><button className="chip" onClick={() => setShowCreate(false)}>X</button></div>
            <textarea className="input" placeholder="What is happening today in Kurnool? - Future post" value={createText} onChange={(e) => setCreateText(e.target.value)} style={{ marginTop: 12, minHeight: 90 }} />
            <button className="btn ghost" style={{ width: '100%', marginTop: 10, border: '1px dashed var(--border)' }} onClick={() => fileRef.current?.click()}>Add photo - Growth boost</button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={handlePhoto} />
            {photoPrev && <img src={photoPrev} className="photo" alt="" />}
            <button className="btn primary" style={{ width: '100%', marginTop: 12, padding: 14 }} onClick={publish}>Publish 🚀 - Streak +1</button>
          </div>
        </div>
      )}

      {showNewComm && (
        <div className="sheet-bg" onClick={() => setShowNewComm(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontWeight: 700 }}>Create community - Future growth</div>
            <input className="input" placeholder="Name - Ex: Kurnool Runners" value={newCommName} onChange={(e) => setNewCommName(e.target.value)} style={{ marginTop: 12 }} />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>{CATS.slice(1).map((c) => (<button key={c} className={newCommCat === c ? 'chip active' : 'chip'} onClick={() => setNewCommCat(c)}>{c}</button>))}</div>
            <button className="btn primary" style={{ width: '100%', marginTop: 12 }} onClick={createCommunity}>Create 🚀 - Growth unlocked</button>
          </div>
        </div>
      )}

      {showEditProfile && (
        <div className="sheet-bg" onClick={() => setShowEditProfile(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontWeight: 700, fontSize: 18 }}>Edit profile - Modern</div>
            <input className="input" placeholder="Name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} style={{ marginTop: 12 }} />
            <input className="input" placeholder="Username" value={editForm.handle} onChange={(e) => setEditForm({ ...editForm, handle: e.target.value })} style={{ marginTop: 8 }} />
            <input className="input" placeholder="Instagram handle - Verified" value={editForm.igHandle} onChange={(e) => setEditForm({ ...editForm, igHandle: e.target.value })} style={{ marginTop: 8 }} />
            <input className="input" placeholder="Area" value={editForm.area} onChange={(e) => setEditForm({ ...editForm, area: e.target.value })} style={{ marginTop: 8 }} />
            <textarea className="input" placeholder="Bio - Growth intro" value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} style={{ marginTop: 8, minHeight: 60 }} />
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}><button className="btn ghost" style={{ flex: 1 }} onClick={() => setShowEditProfile(false)}>Cancel</button><button className="btn primary" style={{ flex: 1 }} onClick={saveEdit}>Save 🚀</button></div>
          </div>
        </div>
      )}

      {showDM && (
        <div className="sheet-bg" onClick={() => setShowDM(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}><span>Messages</span><button className="chip" onClick={() => setShowDM(false)}>X</button></div>
            <div style={{ marginTop: 16, textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>Direct messages coming soon - Growth chat.</div>
          </div>
        </div>
      )}

      {showActivity && (
        <div className="sheet-bg" onClick={() => setShowActivity(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, alignItems: 'center' }}><span>Notifications {unreadCount > 0 ? '• ' + unreadCount + ' new' : ''} - Growth</span><button className="chip" onClick={() => setShowActivity(false)}>X</button></div>
            {notifications.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 24, color: 'var(--muted)', fontSize: 13 }}>
                <div style={{ fontSize: 32 }}>🔔</div>
                <div style={{ marginTop: 8 }}>No notifications yet - Grow by posting</div>
                <div style={{ fontSize: 11, marginTop: 4 }}>When someone likes or comments your post, you will see here.</div>
                <button className="btn primary" style={{ width: '100%', marginTop: 12 }} onClick={enableNotif}>Enable browser push - Future</button>
              </div>
            ) : (
              <div style={{ marginTop: 12 }}>
                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  <button className="chip" style={{ flex: 1 }} onClick={markAllRead}>Mark all read</button>
                  <button className="chip" style={{ flex: 1 }} onClick={clearNotif}>Clear</button>
                </div>
                {notifications.map((n) => (
                  <div key={n.key} className="card" style={{ background: n.read ? 'var(--card)' : 'var(--chip)', borderColor: n.read ? 'var(--border)' : 'var(--accent)', padding: 12 }}>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <div style={{ width: 36, height: 36, borderRadius: 10, background: n.type === 'like' ? '#ff6a4d' : '#3d3dff', display: 'grid', placeItems: 'center', color: '#fff' }}>{n.type === 'like' ? '❤️' : '💬'}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{n.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{n.body}</div>
                        <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 4 }}>{new Date(n.created).toLocaleTimeString()} • @{n.handle}</div>
                      </div>
                      {!n.read && <div style={{ width: 8, height: 8, borderRadius: 10, background: 'var(--accent)' }} />}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <button className="chip" style={{ width: '100%', marginTop: 12 }} onClick={toggleTheme}>Toggle theme</button>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
            }
