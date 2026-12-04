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

function getDmId(uid1, uid2) { return [uid1, uid2].sort().join('_'); }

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
  const [allUsers, setAllUsers] = useState([]);
  const [activeDmUser, setActiveDmUser] = useState(null);
  const [dmMessages, setDmMessages] = useState([]);
  const [dmInput, setDmInput] = useState('');
  const [dmSearch, setDmSearch] = useState('');
  // ADD
  const [hiddenPosts, setHiddenPosts] = useState(new Set());
  const [showReport, setShowReport] = useState(null);
  const [reportReason, setReportReason] = useState('');
  const [showPostMenu, setShowPostMenu] = useState(null);
  const [viewUser, setViewUser] = useState(null);
  // LOOPS - ADD ONLY - NEE CODE LO LEVU
  const [loops, setLoops] = useState([]);
  const [loopVideo, setLoopVideo] = useState(null);
  const [loopCaption, setLoopCaption] = useState('');
  const [loopMuted, setLoopMuted] = useState(true);
  const [loopComments, setLoopComments] = useState(null);
  const [loopCommentInput, setLoopCommentInput] = useState('');

  const fileRef = useRef(null);
  const avatarRef = useRef(null);
  const dmEndRef = useRef(null);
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
          { name: 'Kurnool Cricket', cat: 'Cricket', members: 28, gradient: 'linear-gradient(135deg,#e0457b,#ff7a59)', area: 'Kurnool', trending: true, created: Date.now() - 1000 }
        ];
        seed.forEach(s => push(ref(db, 'communities'), s));
      } else setCommunities(arr);
    });
    const unsubUsers = onValue(ref(db, 'users'), (snap) => {
      const val = snap.val() || {};
      setAllUsers(Object.values(val));
    });
    // LOOPS FETCH - ADD ONLY
    const unsubLoops = onValue(ref(db, 'loops'), (snap) => {
      const val = snap.val() || {};
      const arr = Object.entries(val).map(([id, data]) => ({ id, ...data })).sort((a,b)=>b.created-a.created);
      setLoops(arr);
    });
    return () => { unsubPosts(); unsubComms(); unsubUsers(); unsubLoops(); };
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

  useEffect(() => {
    if (!firebaseUser || !activeDmUser) { setDmMessages([]); return; }
    const dmId = getDmId(firebaseUser.uid, activeDmUser.uid);
    const unsub = onValue(ref(db, `dms/${dmId}`), (snap) => {
      const val = snap.val() || {};
      const arr = Object.entries(val).map(([id, data]) => ({ id, ...data })).sort((a,b)=>a.created-b.created);
      setDmMessages(arr);
      setTimeout(()=> dmEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    });
    return () => unsub();
  }, [firebaseUser, activeDmUser]);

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
      if (post.authorId !== firebaseUser.uid) {
        await push(ref(db, `notifications/${post.authorId}`), {
          type: 'like', title: 'New like', body: profile.name + ' liked your post',
          from: profile.name, handle: profile.handle, postId: post.id, created: Date.now(), read: false
        });
      }
    }
  };

  const toggleVibe = async (post) => {
    if (!firebaseUser) { showToast('Login first'); return; }
    const vibeRef = ref(db, `posts/${post.id}/vibes/${firebaseUser.uid}`);
    const snap = await get(vibeRef);
    if (snap.exists()) await remove(vibeRef);
    else await set(vibeRef, { uid: firebaseUser.uid, created: Date.now() });
  };
  const toggleNotVibe = async (post) => {
    if (!firebaseUser) { showToast('Login first'); return; }
    const r = ref(db, `posts/${post.id}/notVibes/${firebaseUser.uid}`);
    const s = await get(r);
    if (s.exists()) { await remove(r); const n = new Set(hiddenPosts); n.delete(post.id); setHiddenPosts(n); }
    else { await set(r, { uid: firebaseUser.uid, created: Date.now() }); const n = new Set(hiddenPosts); n.add(post.id); setHiddenPosts(n); showToast('Hidden - Not your vibe'); }
  };
  const doReport = async (post) => {
    if (!reportReason) { showToast('Reason select chey'); return; }
    await push(ref(db, `reports`), { postId: post.id, by: profile.handle, byUid: firebaseUser.uid, reason: reportReason, text: post.text?.slice(0,100), created: Date.now() });
    setShowReport(null); setReportReason(''); showToast('Reported - Thanks');
  };

  // LOOPS FUNCTIONS - ADD ONLY - REAL FIREBASE
  const publishLoop = async () => {
    if (!loopVideo) { showToast('Video select chey'); return; }
    await push(ref(db, 'loops'), { video: loopVideo, caption: loopCaption.slice(0,200), author: profile.name, handle: profile.handle, authorId: firebaseUser.uid, area: profile.area, verified: profile.verified, created: Date.now() });
    setLoopVideo(null); setLoopCaption(''); setShowCreate(false); showToast('Loop published 🎬');
  };
  const handleLoopVideo = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    if (f.size > 15*1024*1024) { showToast('15MB lopu video pettu'); return; }
    const r = new FileReader(); r.onload = (ev) => setLoopVideo(ev.target.result); r.readAsDataURL(f);
  };
  const toggleLoopLike = async (loop) => {
    const likesRef = ref(db, `loops/${loop.id}/likes/${firebaseUser.uid}`);
    const snap = await get(likesRef);
    if (snap.exists()) await remove(likesRef);
    else await set(likesRef, { uid: firebaseUser.uid, created: Date.now() });
  };
  const addLoopComment = async (loopId) => {
    if (!loopCommentInput.trim()) return;
    await push(ref(db, `loops/${loopId}/comments`), { text: loopCommentInput.slice(0,200), author: profile.name, authorId: firebaseUser.uid, created: Date.now() });
    setLoopCommentInput('');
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
    const userData = { uid: firebaseUser.uid, name: name.trim(), handle: handle.trim().toLowerCase(), password: password.trim(), igHandle: igHandle.trim(), area: area.trim(), bio: bio.trim(), photo: null, verified: !!igHandle.trim(), referral: 'crickclash.in/join/' + handle.trim().toLowerCase(), created: Date.now() };
    await set(ref(db, `users/${firebaseUser.uid}`), userData);
    setProfile(userData); setShowWelcome(false); showToast('Welcome @' + userData.handle);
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
    const post = { title: createText.slice(0, 80), text: createText.slice(0, 500), photo: photoPrev, author: profile.name, handle: profile.handle, authorId: firebaseUser.uid, area: profile.area, verified: profile.verified, created: Date.now() };
    await push(ref(db, 'posts'), post);
    setCreateText(''); setPhotoPrev(null); setShowCreate(false); showToast('Published');
  };

  const deletePost = async (id) => { 
    const post = todayItems.find(p => p.id === id);
    if (!post || !firebaseUser || post.authorId !== firebaseUser.uid) { showToast('Only owner can delete'); return; }
    if (!window.confirm('Delete your post?')) return; 
    await remove(ref(db, `posts/${id}`)); 
    showToast('Deleted'); 
  };

  const addComment = async (postId) => {
    const txt = (commentInputs[postId] || '').trim(); if (!txt) return;
    const parentId = replyTo?.postId === postId ? replyTo.commentId : null;
    const comment = { id: Date.now().toString(), text: txt.slice(0, 300), author: profile.name, authorId: firebaseUser.uid, parentId, created: Date.now() };
    await push(ref(db, `posts/${postId}/comments`), comment);
    const post = todayItems.find(p => p.id === postId);
    if (post && post.authorId !== firebaseUser.uid) {
      await push(ref(db, `notifications/${post.authorId}`), { type: 'comment', title: 'New comment', body: profile.name + ': ' + txt.slice(0, 50), from: profile.name, handle: profile.handle, text: txt.slice(0, 50), postId, created: Date.now(), read: false });
    }
    setCommentInputs((p) => ({ ...p, [postId]: '' })); setReplyTo(null);
  };

  const deleteComment = async (postId, commentId) => {
    if (!window.confirm('Delete?')) return;
    const snap = await get(ref(db, `posts/${postId}/comments`)); const val = snap.val() || {};
    for (const [key, c] of Object.entries(val)) { if (c.id === commentId || c.parentId === commentId) await remove(ref(db, `posts/${postId}/comments/${key}`)); }
  };

  const markAllRead = async () => { for (const n of notifications) { await update(ref(db, `notifications/${firebaseUser.uid}/${n.key}`), { read: true }); } showToast('All marked read'); };
  const clearNotif = async () => { if (!window.confirm('Clear all?')) return; await remove(ref(db, `notifications/${firebaseUser.uid}`)); showToast('Cleared'); };
  const openDm = (user) => { if (user.uid === firebaseUser.uid) { showToast('You cannot DM yourself'); return; } setActiveDmUser(user); setShowDM(true); };
  const sendDm = async () => {
    const txt = dmInput.trim(); if (!txt || !activeDmUser || !firebaseUser) return;
    const dmId = getDmId(firebaseUser.uid, activeDmUser.uid);
    await push(ref(db, `dms/${dmId}`), { text: txt.slice(0, 500), fromUid: firebaseUser.uid, fromName: profile.name, fromHandle: profile.handle, toUid: activeDmUser.uid, created: Date.now() });
    await push(ref(db, `notifications/${activeDmUser.uid}`), { type: 'comment', title: 'New message', body: profile.name + ': ' + txt.slice(0, 40), from: profile.name, handle: profile.handle, created: Date.now(), read: false });
    setDmInput('');
  };
  const startReply = (postId, comment) => setReplyTo({ postId, commentId: comment.id, author: comment.author });
  const toggleJoinToday = (id) => { const s = new Set(joinedToday); if (s.has(id)) s.delete(id); else s.add(id); setJoinedToday(s); };
  const toggleJoinComm = (id) => { const s = new Set(joinedComms); if (s.has(id)) s.delete(id); else s.add(id); setJoinedComms(s); };
  const createCommunity = async () => {
    if (!newCommName.trim()) { showToast('Enter name'); return; }
    const grads = ['linear-gradient(135deg,#3d3dff,#7a5cff)', 'linear-gradient(135deg,#0fa968,#16c4b5)', 'linear-gradient(135deg,#e0457b,#ff7a59)'];
    const c = { name: newCommName.trim(), cat: newCommCat, members: 1, gradient: grads[communities.length % grads.length], area: profile?.area || 'Kurnool', trending: false, created: Date.now() };
    await push(ref(db, 'communities'), c); setNewCommName(''); setShowNewComm(false); showToast('Community created');
  };
  const openEdit = () => { setEditForm({ name: profile.name || '', handle: profile.handle || '', area: profile.area || '', bio: profile.bio || '', igHandle: profile.igHandle || '' }); setShowEditProfile(true); };
  const saveEdit = async () => {
    if (!editForm.name.trim()) { showToast('Add name'); return; }
    const updated = { ...profile, name: editForm.name.trim(), handle: editForm.handle.trim().toLowerCase(), area: editForm.area.trim(), bio: editForm.bio.trim(), igHandle: editForm.igHandle.trim(), verified: !!editForm.igHandle.trim() };
    await update(ref(db, `users/${firebaseUser.uid}`), updated);
    setProfile(updated); setShowEditProfile(false); showToast('Profile updated');
  };

  const filteredComms = communities.filter(c => { const byCat = filter === 'All' || c.cat === filter; const bySearch = !search || c.name.toLowerCase().includes(search.toLowerCase()); return byCat && bySearch; });
  const discoverFiltered = communities.filter(c => { const byCat = discoverCat === 'All' || c.cat === discoverCat; const bySearch = !discoverSearch || c.name.toLowerCase().includes(discoverSearch.toLowerCase()); return byCat && bySearch; });
  const trendingComms = communities.filter(c => c.trending);
  const unreadCount = notifications.filter(n => !n.read).length;
  const filteredDmUsers = allUsers.filter(u => u.uid !== firebaseUser?.uid && (!dmSearch || u.name.toLowerCase().includes(dmSearch.toLowerCase()) || u.handle.toLowerCase().includes(dmSearch.toLowerCase())));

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
        .header{position:sticky;top:0;z-index:20;display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:var(--header);backdrop-filter:blur(16px);border-bottom:1px solid var(--border)}
        .logo{display:flex;align-items:center;gap:8px;font-weight:800;font-family:'Bricolage Grotesque'} .logo-mark{width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#3d3dff,#ff6a4d);display:grid;place-items:center;color:#fff}
        .page{padding:16px} .card{background:var(--card);border:1px solid var(--border);border-radius:20px;padding:14px;margin-bottom:12px}
        .btn{border:0;border-radius:14px;padding:10px 16px;font-weight:600;cursor:pointer;min-height:44px} .btn.primary{background:var(--accent);color:var(--on-accent)} .btn.ghost{background:var(--chip);color:var(--text)} .btn.done{background:var(--success);color:#fff}
        .chip{border:1px solid var(--border);background:var(--chip);border-radius:20px;padding:8px 14px;font-size:13px;cursor:pointer;min-height:36px;color:var(--text)} .chip.active{background:var(--text);color:var(--bg)}
        .tile{width:150px;min-width:150px;border-radius:18px;padding:14px;color:#fff} .bottom-nav{position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:560px;display:flex;justify-content:space-around;align-items:center;background:var(--header);backdrop-filter:blur(16px);border-top:1px solid var(--border);padding:8px;z-index:30}
        .nav{border:0;background:transparent;display:flex;flex-direction:column;align-items:center;color:var(--muted);font-size:10px;min-width:44px;min-height:44px;cursor:pointer} .nav.active{color:var(--text);font-weight:700} .nav.create{width:52px;height:52px;border-radius:18px;background:linear-gradient(135deg,#3d3dff,#ff6a4d);color:#fff;font-size:26px;margin-top:-18px}
        .hero-num{font-family:'Bricolage Grotesque';font-size:76px;font-weight:800;line-height:.9} .progress{height:8px;background:var(--chip);border-radius:20px;overflow:hidden;margin-top:10px} .progress-bar{height:100%;background:linear-gradient(90deg,#3d3dff,#ff6a4d)}
        .sheet-bg{position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:40;display:grid;align-items:end} .sheet{background:var(--card);border-radius:24px 24px 0 0;padding:16px;max-height:88vh;overflow:auto}
        .toast{position:fixed;bottom:90px;left:50%;transform:translateX(-50%);background:var(--text);color:var(--bg);padding:10px 16px;border-radius:20px;font-size:13px;z-index:50}
        .input{width:100%;border:1px solid var(--border);background:var(--card);border-radius:14px;padding:12px;color:var(--text)} .photo{width:100%;border-radius:14px;margin-top:10px;max-height:320px;object-fit:cover}
        .welcome{position:fixed;inset:0;z-index:100;background:var(--bg);display:grid;place-items:center;padding:24px}
        .banner{background:linear-gradient(135deg,#3d3dff,#7a5cff);color:#fff;border-radius:16px;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}
        .banner2{background:linear-gradient(135deg,#ff6a4d,#ff9a5c);color:#fff;border-radius:16px;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}
        .badge{background:#ff3b30;color:#fff;font-size:10px;padding:2px 6px;border-radius:10px;position:absolute;top:-4px;right:-6px}
        .dm-bubble{max-width:75%;padding:10px 14px;border-radius:18px;font-size:13px;line-height:1.4} .dm-me{background:var(--accent);color:var(--on-accent);border-bottom-right-radius:6px;margin-left:auto} .dm-them{background:var(--chip);color:var(--text);border-bottom-left-radius:6px}
      `}</style>

      <div className="header">
        <div className="logo"><div className="logo-mark">G</div>Gather.<span style={{ fontSize: 11, color: 'var(--muted)', marginLeft: 6 }}>@{profile?.handle || '...'}</span></div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="chip" style={{ position: 'relative' }} onClick={() => { setActiveDmUser(null); setShowDM(true); }}>💬 DM</button>
          <button className="chip" onClick={toggleTheme}>{theme === 'light' ? '🌙' : '☀️'}</button>
          <button className="chip" style={{ position: 'relative' }} onClick={() => setShowActivity(true)}>🔔{unreadCount > 0 && <span className="badge">{unreadCount}</span>}</button>
        </div>
      </div>

      {showInstall && (<div style={{ padding: '12px 16px 0' }}><div className="banner"><div><div style={{ fontWeight: 700, fontSize: 13 }}>Install app</div><div style={{ fontSize: 11, opacity: .9 }}>Add to home screen</div></div><div style={{ display: 'flex', gap: 6 }}><button className="btn ghost" style={{ background: 'rgba(255,255,255,.2)', color: '#fff', padding: '8px 12px', fontSize: 12 }} onClick={() => setShowInstall(false)}>Later</button><button className="btn ghost" style={{ background: '#fff', color: '#3d3dff', padding: '8px 12px', fontSize: 12 }} onClick={handleInstall}>Install</button></div></div></div>)}
      {notifPerm !== 'granted' && !showWelcome && (<div style={{ padding: '12px 16px 0' }}><div className="banner2"><div><div style={{ fontWeight: 700, fontSize: 13 }}>Enable notifications</div><div style={{ fontSize: 11, opacity: .9 }}>Likes, comments, DMs</div></div><button className="btn ghost" style={{ background: '#fff', color: '#ff6a4d', padding: '8px 12px', fontSize: 12 }} onClick={enableNotif}>Enable</button></div></div>)}

      {showWelcome && (
        <div className="welcome">
          <div style={{ width: 360, maxWidth: '92vw' }}>
            <div style={{ textAlign: 'center' }}><div className="logo-mark" style={{ width: 64, height: 64, margin: '0 auto', fontSize: 28 }}>G</div><div style={{ fontSize: 44, fontWeight: 800, fontFamily: 'Bricolage Grotesque', marginTop: 12 }}>Gather.</div><div style={{ color: 'var(--muted)', fontSize: 14 }}>People near you. DM added.</div></div>
            <div style={{ display: 'flex', gap: 8, marginTop: 20 }}><button className={authMode === 'login' ? 'chip active' : 'chip'} style={{ flex: 1 }} onClick={() => setAuthMode('login')}>Login</button><button className={authMode === 'signup' ? 'chip active' : 'chip'} style={{ flex: 1 }} onClick={() => setAuthMode('signup')}>Create account</button></div>
            {authMode === 'login' ? (<div style={{ marginTop: 16 }}><input className="input" placeholder="Username" value={loginForm.handle} onChange={(e) => setLoginForm({ ...loginForm, handle: e.target.value })} /><input className="input" type="password" placeholder="Password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} style={{ marginTop: 8 }} /><button className="btn primary" style={{ width: '100%', marginTop: 12, padding: 14 }} onClick={handleLogin}>Continue</button></div>) : (<div style={{ marginTop: 16 }}><input className="input" placeholder="Full name" value={signupForm.name} onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })} /><input className="input" placeholder="Username" value={signupForm.handle} onChange={(e) => setSignupForm({ ...signupForm, handle: e.target.value })} style={{ marginTop: 8 }} /><input className="input" type="password" placeholder="Password" value={signupForm.password} onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })} style={{ marginTop: 8 }} /><input className="input" placeholder="Instagram handle (optional)" value={signupForm.igHandle} onChange={(e) => setSignupForm({ ...signupForm, igHandle: e.target.value })} style={{ marginTop: 8 }} /><input className="input" placeholder="Area" value={signupForm.area} onChange={(e) => setSignupForm({ ...signupForm, area: e.target.value })} style={{ marginTop: 8 }} /><button className="btn primary" style={{ width: '100%', marginTop: 12, padding: 14 }} onClick={handleSignup}>Create account</button></div>)}
          </div>
        </div>
      )}

      {tab === 'today' && (
        <div className="page">
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} • @{profile?.handle}</div>
          <div className="card" style={{ marginTop: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><div className="hero-num">{joinedToday.size}/{todayItems.length}</div><div style={{ fontSize: 12, color: 'var(--muted)' }}>joined today</div></div><div className="progress"><div className="progress-bar" style={{ width: (todayItems.length ? Math.round((joinedToday.size / todayItems.length) * 100) : 0) + '%' }} /></div></div>
          {todayItems.length === 0 && <div className="card" style={{ textAlign: 'center', padding: 24 }}><div style={{ fontSize: 32 }}>🏜️</div><div style={{ fontWeight: 700, marginTop: 8 }}>Nothing here yet</div><button className="btn primary" style={{ width: '100%', marginTop: 12 }} onClick={() => setShowCreate(true)}>Create post</button></div>}
          {todayItems.map((item) => {
            if (hiddenPosts.has(item.id)) return null;
            const likes = item.likes || {}; const likeCount = Object.keys(likes).length; const hasLiked = firebaseUser && Object.values(likes).some(l => l.uid === firebaseUser.uid);
            const comms = item.comments || {}; const tree = buildCommentTree(comms);
            const isOwner = firebaseUser && item.authorId === firebaseUser.uid;
            const postUser = allUsers.find(u => u.uid === item.authorId);
            const vibeCount = item.vibes ? Object.keys(item.vibes).length : 0;
            const hasVibe = item.vibes && firebaseUser && item.vibes[firebaseUser.uid];
            const hasNotVibe = item.notVibes && firebaseUser && item.notVibes[firebaseUser.uid];
            return (
              <div key={item.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 14px' }}>
                  <div style={{ display: 'flex', gap: 10, cursor: 'pointer' }} onClick={() => postUser && setViewUser(postUser)}>
                    <div style={{ width: 40, height: 40, borderRadius: 12, background: postUser?.photo ? `url(${postUser.photo}) center/cover` : 'linear-gradient(135deg,#3d3dff,#ff6a4d)', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800 }}>{!postUser?.photo && item.author[0]}</div>
                    <div><div style={{ fontWeight: 800, display: 'flex', gap: 6, fontSize: 14 }}>{item.author} {item.verified && <span style={{ background: 'var(--text)', color: 'var(--bg)', fontSize: 9, padding: '2px 6px', borderRadius: 8 }}>✓</span>}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>@{item.handle} • {item.area}</div></div>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <button className="chip" style={{ padding: '6px 12px', fontWeight: 800 }} onClick={() => setShowPostMenu(showPostMenu===item.id?null:item.id)}>•••</button>
                    {showPostMenu===item.id && (
                      <div style={{ position: 'absolute', right: 0, top: 36, background: 'var(--card)', border: '1.5px solid var(--border)', borderRadius: 16, padding: 6, width: 180, zIndex: 10, boxShadow: '0 10px 30px rgba(0,0,0,.15)' }}>
                        <button className="btn ghost" style={{ width: '100%', justifyContent: 'flex-start', fontSize: 13 }} onClick={()=>{ toggleVibe(item); setShowPostMenu(null); }}>{hasVibe?'✓ My Vibe':'↑ My Vibe'} {vibeCount>0?`• ${vibeCount}`:''}</button>
                        <button className="btn ghost" style={{ width: '100%', justifyContent: 'flex-start', fontSize: 13 }} onClick={()=>{ toggleNotVibe(item); setShowPostMenu(null); }}>{hasNotVibe?'Hidden':'↓ Not my vibe'}</button>
                        <div style={{ height: 1, background: 'var(--border)', margin: '6px 0' }} />
                        <button className="btn ghost" style={{ width: '100%', justifyContent: 'flex-start', fontSize: 13, color: '#ff3b30' }} onClick={()=>{ setShowReport(item.id); setShowPostMenu(null); }}>⚑ Report</button>
                        {isOwner && <button className="btn ghost" style={{ width: '100%', justifyContent: 'flex-start', fontSize: 13, color: '#ff3b30' }} onClick={()=>{ deletePost(item.id); setShowPostMenu(null); }}>🗑 Delete</button>}
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ padding: '0 14px' }}><div style={{ fontSize: 14, lineHeight: 1.4 }}>{item.text}</div></div>
                {item.photo && <img src={item.photo} className="photo" alt="" style={{ borderRadius: 0, marginTop: 10 }} />}
                <div style={{ display: 'flex', gap: 0, padding: '10px 8px', borderTop: '1px solid var(--border)', marginTop: 10 }}>
                  <button style={{ flex: 1, border: 0, background: 'transparent', display: 'flex', gap: 6, alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: joinedToday.has(item.id)?700:500, color: joinedToday.has(item.id)?'var(--success)':'var(--text)', cursor: 'pointer', minHeight: 36 }} onClick={() => toggleJoinToday(item.id)}>{joinedToday.has(item.id)?'✓ Joined':'○ Join'}</button>
                  <button style={{ flex: 1, border: 0, background: 'transparent', display: 'flex', gap: 6, alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: hasLiked?700:500, color: hasLiked?'#ff3b30':'var(--text)', cursor: 'pointer', minHeight: 36 }} onClick={() => toggleLike(item)}>❤️ {likeCount>0?likeCount:'Like'}</button>
                  <button style={{ flex: 1, border: 0, background: 'transparent', display: 'flex', gap: 6, alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 500, color: 'var(--text)', cursor: 'pointer', minHeight: 36 }} onClick={() => setShowComments(showComments === item.id ? null : item.id)}>💬 {Object.keys(comms).length||'Comment'}</button>
                  <button style={{ flex: 1, border: 0, background: 'transparent', display: 'flex', gap: 6, alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 500, color: 'var(--text)', cursor: 'pointer', minHeight: 36 }} onClick={() => sharePost(item)}>↗ Share</button>
                </div>
                {showReport === item.id && (<div style={{ margin: '0 14px 12px', padding: 10, background: 'var(--chip)', borderRadius: 12, display: 'flex', gap: 6, flexWrap: 'wrap' }}>{['Spam','Abuse','Fake','Not Kurnool'].map(x => <button key={x} className={reportReason===x?'chip active':'chip'} style={{ fontSize: 11 }} onClick={()=>setReportReason(x)}>{x}</button>)}<button className="btn primary" style={{ padding: '6px 12px', fontSize: 12 }} onClick={()=>doReport(item)}>Send</button><button className="chip" onClick={()=>setShowReport(null)}>X</button></div>)}
                {showComments === item.id && (<div style={{ margin: '0 14px 12px', borderTop: '1px solid var(--border)', paddingTop: 10 }}>{tree.length === 0 ? <div style={{ fontSize: 12, color: 'var(--muted)' }}>No comments yet.</div> : renderComments(tree, item.id)}<div style={{ display: 'flex', gap: 6, marginTop: 10 }}><input className="input" placeholder="Write a comment" value={commentInputs[item.id] || ''} onChange={(e) => setCommentInputs((p) => ({ ...p, [item.id]: e.target.value }))} /><button className="btn primary" onClick={() => addComment(item.id)}>Send</button></div></div>)}
              </div>
            );
          })}
        </div>
      )}

      {/* LOOPS - ADD ONLY - REAL */}
      {tab === 'loops' && (
        <div style={{ padding: 0, background: '#000' }}>
          {loops.length===0 && <div style={{ color: '#fff', textAlign: 'center', padding: 40 }}><div style={{ fontSize: 40 }}>🎬</div><div style={{ fontWeight: 800, marginTop: 10 }}>No Loops yet</div><div style={{ fontSize: 12, opacity: .7 }}>First Loop nuvve pettu</div><button className="btn primary" style={{ marginTop: 14 }} onClick={()=>setShowCreate(true)}>Create Loop</button></div>}
          <div style={{ height: 'calc(100vh - 110px)', overflowY: 'scroll', scrollSnapType: 'y mandatory' }}>
            {loops.map((loop)=>{
              const likeCount = loop.likes ? Object.keys(loop.likes).length : 0;
              const hasLiked = loop.likes && firebaseUser && loop.likes[firebaseUser.uid];
              const cCount = loop.comments ? Object.keys(loop.comments).length : 0;
              return (
                <div key={loop.id} style={{ height: 'calc(100vh - 110px)', scrollSnapAlign: 'start', position: 'relative', background: '#000' }}>
                  <video src={loop.video} autoPlay muted={loopMuted} loop playsInline onClick={()=>setLoopMuted(!loopMuted)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <div style={{ position: 'absolute', top: 12, left: 12, color: '#fff', fontWeight: 800 }}>Loops 🎬</div>
                  <button className="chip" style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(0,0,0,.5)', color: '#fff' }} onClick={()=>setLoopMuted(!loopMuted)}>{loopMuted?'🔇':'🔊'}</button>
                  <div style={{ position: 'absolute', right: 12, bottom: 100, display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
                    <button onClick={()=>toggleLoopLike(loop)} style={{ border: 0, background: 'rgba(0,0,0,.4)', width: 48, height: 48, borderRadius: 50, fontSize: 22 }}>{hasLiked?'❤️':'🤍'}</button>
                    <span style={{ color: '#fff', fontSize: 11, marginTop: -10 }}>{likeCount}</span>
                    <button onClick={()=>setLoopComments(loopComments===loop.id?null:loop.id)} style={{ border: 0, background: 'rgba(0,0,0,.4)', width: 48, height: 48, borderRadius: 50, fontSize: 20 }}>💬</button>
                    <span style={{ color: '#fff', fontSize: 11, marginTop: -10 }}>{cCount}</span>
                    <button onClick={()=>sharePost(loop)} style={{ border: 0, background: 'rgba(0,0,0,.4)', width: 48, height: 48, borderRadius: 50, fontSize: 20 }}>↗</button>
                  </div>
                  <div style={{ position: 'absolute', left: 12, bottom: 20, right: 70, color: '#fff' }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' }} onClick={()=>{ const u = allUsers.find(x=>x.uid===loop.authorId); if(u) setViewUser(u); }}><div style={{ width: 36, height: 36, borderRadius: 12, background: 'linear-gradient(135deg,#3d3dff,#ff6a4d)', display: 'grid', placeItems: 'center', fontWeight: 800 }}>{loop.author[0]}</div><b>@{loop.handle}</b> {loop.verified && <span>✓</span>}</div>
                    <div style={{ fontSize: 13, marginTop: 8, lineHeight: 1.4 }}>{loop.caption}</div>
                  </div>
                  {loopComments===loop.id && (<div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'var(--card)', borderRadius: '20px 20px 0 0', padding: 12, maxHeight: 280, overflow: 'auto' }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><b>Comments</b><button className="chip" onClick={()=>setLoopComments(null)}>X</button></div>{loop.comments ? Object.values(loop.comments).map((c,i)=><div key={i} style={{ marginTop: 8, fontSize: 13 }}><b>{c.author}</b> {c.text}</div>) : <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>No comments</div>}<div style={{ display: 'flex', gap: 6, marginTop: 10 }}><input className="input" placeholder="Comment" value={loopCommentInput} onChange={(e)=>setLoopCommentInput(e.target.value)} /><button className="btn primary" onClick={()=>addLoopComment(loop.id)}>Send</button></div></div>)}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'discover' && (
        <div className="page">
          <div style={{ fontWeight: 800, fontSize: 22, fontFamily: 'Bricolage Grotesque' }}>Discover</div>
          <input className="input" placeholder="Search communities" value={discoverSearch} onChange={(e) => setDiscoverSearch(e.target.value)} style={{ marginTop: 12 }} />
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginTop: 12 }}>{CATS.map((c) => (<button key={c} className={discoverCat === c ? 'chip active' : 'chip'} onClick={() => setDiscoverCat(c)}>{c}</button>))}</div>
          {trendingComms.length > 0 && <><div style={{ fontWeight: 700, marginTop: 16 }}>Trending</div><div style={{ display: 'flex', gap: 10, overflowX: 'auto', marginTop: 8 }}>{trendingComms.map((c) => (<div key={c.id} className="tile" style={{ background: c.gradient }}><div style={{ fontWeight: 700, marginTop: 28 }}>{c.name}</div><div style={{ fontSize: 11 }}>{c.area}</div></div>))}</div></>}
          <div style={{ fontWeight: 700, marginTop: 16 }}>Explore • {discoverFiltered.length}</div>
          {discoverFiltered.map((c) => (<div key={c.id} className="card" style={{ display: 'flex', gap: 10, alignItems: 'center' }}><div style={{ width: 44, height: 44, borderRadius: 12, background: c.gradient }} /><div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{c.name}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.area}</div></div><button className={joinedComms.has(c.id) ? 'btn done' : 'btn primary'} onClick={() => toggleJoinComm(c.id)}>{joinedComms.has(c.id) ? 'Joined' : 'Join'}</button></div>))}
        </div>
      )}

      {tab === 'communities' && (
        <div className="page">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><div style={{ fontWeight: 800, fontSize: 20, fontFamily: 'Bricolage Grotesque' }}>Communities</div><button className="btn primary" style={{ padding: '8px 14px', fontSize: 13 }} onClick={() => setShowNewComm(true)}>+ Create</button></div>
          <div style={{ fontWeight: 700, marginTop: 16 }}>All • {filteredComms.length}</div>
          {filteredComms.map((c) => (<div key={c.id} className="card" style={{ display: 'flex', gap: 10, alignItems: 'center' }}><div style={{ width: 44, height: 44, borderRadius: 12, background: c.gradient }} /><div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{c.name}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.area}</div></div><button className={joinedComms.has(c.id) ? 'btn done' : 'btn primary'} onClick={() => toggleJoinComm(c.id)}>{joinedComms.has(c.id) ? 'Joined' : 'Join'}</button></div>))}
        </div>
      )}

      {tab === 'profile' && profile && (
        <div className="page">
          <div className="card" style={{ background: theme === 'dark' ? 'linear-gradient(135deg,#2d2dff,#ff6a4d)' : 'linear-gradient(135deg,#3d3dff,#ff6a4d)', color: '#fff', border: 0, textAlign: 'center' }}>
            <button onClick={() => avatarRef.current?.click()} style={{ width: 72, height: 72, borderRadius: 20, border: '3px solid rgba(255,255,255,.5)', background: profile.photo ? `url(${profile.photo}) center/cover` : 'rgba(255,255,255,.2)', fontSize: 32, color: '#fff' }}>{!profile.photo && profile.name[0]}</button>
            <input ref={avatarRef} type="file" accept="image/*" hidden onChange={handleAvatar} />
            <div style={{ fontWeight: 800, fontSize: 20, marginTop: 10 }}>{profile.name} {profile.verified && <span style={{ background: '#fff', color: '#3d3dff', fontSize: 10, padding: '2px 8px', borderRadius: 10 }}>✓</span>}</div>
            <div style={{ opacity: .9, fontSize: 13 }}>@{profile.handle} • {profile.area}</div>
            <div style={{ opacity: .85, fontSize: 12, marginTop: 6 }}>{profile.bio || 'No bio yet.'}</div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 12, flexWrap: 'wrap' }}>
              <button className="btn ghost" style={{ background: 'rgba(255,255,255,.2)', color: '#fff' }} onClick={openEdit}>Edit</button>
              <button className="btn ghost" style={{ background: '#fff', color: '#3d3dff' }} onClick={shareProfile}>Share</button>
              <button className="btn ghost" style={{ background: 'rgba(255,255,255,.2)', color: '#fff' }} onClick={() => { setActiveDmUser(null); setShowDM(true); }}>DM 💬</button>
            </div>
            <div style={{ marginTop: 12, fontSize: 11, background: 'rgba(255,255,255,.2)', padding: '8px 12px', borderRadius: 12, display: 'inline-block' }}>crickclash.in/join/{profile.handle}</div>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}><button className="btn ghost" style={{ flex: 1 }} onClick={handleLogout}>Logout</button><button className="btn ghost" style={{ flex: 1 }} onClick={handleInstall}>Install app</button></div>
        </div>
      )}

      <div className="bottom-nav">
        <button className={tab === 'today' ? 'nav active' : 'nav'} onClick={() => setTab('today')}><span style={{ fontSize: 20 }}>☀️</span><span>Today</span></button>
        <button className={tab === 'discover' ? 'nav active' : 'nav'} onClick={() => setTab('discover')}><span style={{ fontSize: 20 }}>🧭</span><span>Discover</span></button>
        <button className="nav create" onClick={() => setShowCreate(true)}>+</button>
        {/* LOOPS NAV - ADD ONLY */}
        <button className={tab === 'loops' ? 'nav active' : 'nav'} onClick={() => setTab('loops')}><span style={{ fontSize: 20 }}>🎬</span><span>Loops</span></button>
        <button className={tab === 'communities' ? 'nav active' : 'nav'} onClick={() => setTab('communities')}><span style={{ fontSize: 20 }}>👥</span><span>Communities</span></button>
        <button className={tab === 'profile' ? 'nav active' : 'nav'} onClick={() => setTab('profile')}><span style={{ fontSize: 20 }}>🙂</span><span>Profile</span></button>
      </div>

      {showCreate && (
        <div className="sheet-bg" onClick={() => setShowCreate(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}><span>New post</span><button className="chip" onClick={() => setShowCreate(false)}>X</button></div>
            <textarea className="input" placeholder="What is happening today?" value={createText} onChange={(e) => setCreateText(e.target.value)} style={{ marginTop: 12, minHeight: 90 }} />
            <button className="btn ghost" style={{ width: '100%', marginTop: 10, border: '1px dashed var(--border)' }} onClick={() => fileRef.current?.click()}>Add photo</button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={handlePhoto} />
            {photoPrev && <img src={photoPrev} className="photo" alt="" />}
            <button className="btn primary" style={{ width: '100%', marginTop: 12, padding: 14 }} onClick={publish}>Publish</button>
            {/* LOOPS CREATE - ADD ONLY */}
            <div style={{ height: 1, background: 'var(--border)', margin: '16px 0' }} />
            <div style={{ fontWeight: 700 }}>🎬 Create Loop - Reels la</div>
            <input className="input" placeholder="Loop caption..." value={loopCaption} onChange={(e)=>setLoopCaption(e.target.value)} style={{ marginTop: 10 }} />
            <input type="file" accept="video/*" onChange={handleLoopVideo} style={{ marginTop: 10 }} />
            {loopVideo && <video src={loopVideo} controls style={{ width: '100%', borderRadius: 14, marginTop: 10, maxHeight: 300 }} />}
            <button className="btn primary" style={{ width: '100%', marginTop: 10, background: '#000', color: '#fff' }} onClick={publishLoop}>Publish Loop 🎬</button>
          </div>
        </div>
      )}
      {showNewComm && (<div className="sheet-bg" onClick={() => setShowNewComm(false)}><div className="sheet" onClick={(e) => e.stopPropagation()}><div style={{ fontWeight: 700 }}>Create community</div><input className="input" placeholder="Name" value={newCommName} onChange={(e) => setNewCommName(e.target.value)} style={{ marginTop: 12 }} /><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>{CATS.slice(1).map((c) => (<button key={c} className={newCommCat === c ? 'chip active' : 'chip'} onClick={() => setNewCommCat(c)}>{c}</button>))}</div><button className="btn primary" style={{ width: '100%', marginTop: 12 }} onClick={createCommunity}>Create</button></div></div>)}
      {showEditProfile && (<div className="sheet-bg" onClick={() => setShowEditProfile(false)}><div className="sheet" onClick={(e) => e.stopPropagation()}><div style={{ fontWeight: 700, fontSize: 18 }}>Edit profile</div><input className="input" placeholder="Name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} style={{ marginTop: 12 }} /><input className="input" placeholder="Username" value={editForm.handle} onChange={(e) => setEditForm({ ...editForm, handle: e.target.value })} style={{ marginTop: 8 }} /><input className="input" placeholder="Instagram handle" value={editForm.igHandle} onChange={(e) => setEditForm({ ...editForm, igHandle: e.target.value })} style={{ marginTop: 8 }} /><input className="input" placeholder="Area" value={editForm.area} onChange={(e) => setEditForm({ ...editForm, area: e.target.value })} style={{ marginTop: 8 }} /><textarea className="input" placeholder="Bio" value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} style={{ marginTop: 8, minHeight: 60 }} /><div style={{ display: 'flex', gap: 8, marginTop: 16 }}><button className="btn ghost" style={{ flex: 1 }} onClick={() => setShowEditProfile(false)}>Cancel</button><button className="btn primary" style={{ flex: 1 }} onClick={saveEdit}>Save</button></div></div></div>)}

      {showDM && (
        <div className="sheet-bg" onClick={() => setShowDM(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ height: '88vh', display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden' }}>
            {!activeDmUser ? (<><div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, padding: 16, borderBottom: '1px solid var(--border)' }}><span>Messages • {allUsers.length - 1} users</span><button className="chip" onClick={() => setShowDM(false)}>X</button></div><div style={{ padding: 12 }}><input className="input" placeholder="Search users - Kurnool" value={dmSearch} onChange={(e)=>setDmSearch(e.target.value)} /></div><div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>{filteredDmUsers.length === 0 ? <div style={{ textAlign: 'center', color: 'var(--muted)', padding: 20 }}>No users found</div> : filteredDmUsers.map(u => (<div key={u.uid} className="card" style={{ display: 'flex', gap: 10, alignItems: 'center', cursor: 'pointer' }} onClick={() => setActiveDmUser(u)}><div style={{ width: 44, height: 44, borderRadius: 12, background: u.photo ? `url(${u.photo}) center/cover` : 'linear-gradient(135deg,#3d3dff,#ff6a4d)', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 700 }}>{!u.photo && u.name[0]}</div><div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{u.name}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>@{u.handle} • {u.area}</div></div><button className="btn primary" style={{ padding: '6px 12px', fontSize: 12 }}>Chat</button></div>))}</div></>) : (<><div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 12, borderBottom: '1px solid var(--border)', background: 'var(--card)' }}><button className="chip" onClick={() => setActiveDmUser(null)}>←</button><div style={{ width: 36, height: 36, borderRadius: 10, background: activeDmUser.photo ? `url(${activeDmUser.photo}) center/cover` : 'linear-gradient(135deg,#3d3dff,#ff6a4d)', display: 'grid', placeItems: 'center', color: '#fff' }}>{!activeDmUser.photo && activeDmUser.name[0]}</div><div style={{ flex: 1 }}><div style={{ fontWeight: 700 }}>{activeDmUser.name}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>@{activeDmUser.handle} • online</div></div><button className="chip" onClick={() => setShowDM(false)}>X</button></div><div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 8, background: 'var(--bg)' }}>{dmMessages.length === 0 ? <div style={{ textAlign: 'center', color: 'var(--muted)', marginTop: 40 }}><div style={{ fontSize: 32 }}>💬</div><div style={{ marginTop: 8 }}>No messages yet</div></div> : dmMessages.map(m => (<div key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: m.fromUid === firebaseUser.uid ? 'flex-end' : 'flex-start' }}><div className={`dm-bubble ${m.fromUid === firebaseUser.uid ? 'dm-me' : 'dm-them'}`}>{m.text}</div><div style={{ fontSize: 9, color: 'var(--muted)', marginTop: 2 }}>{new Date(m.created).toLocaleTimeString()}</div></div>))}<div ref={dmEndRef} /></div><div style={{ padding: 12, borderTop: '1px solid var(--border)', display: 'flex', gap: 8, background: 'var(--card)' }}><input className="input" placeholder={`Message ${activeDmUser.name}...`} value={dmInput} onChange={(e)=>setDmInput(e.target.value)} onKeyDown={(e)=>{ if(e.key==='Enter') sendDm(); }} style={{ flex: 1 }} /><button className="btn primary" onClick={sendDm}>Send</button></div></>)}
          </div>
        </div>
      )}

      {showActivity && (<div className="sheet-bg" onClick={() => setShowActivity(false)}><div className="sheet" onClick={(e) => e.stopPropagation()}><div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, alignItems: 'center' }}><span>Notifications {unreadCount > 0 ? '• ' + unreadCount + ' new' : ''}</span><button className="chip" onClick={() => setShowActivity(false)}>X</button></div>{notifications.length === 0 ? (<div style={{ textAlign: 'center', padding: 24, color: 'var(--muted)', fontSize: 13 }}><div style={{ fontSize: 32 }}>🔔</div><div style={{ marginTop: 8 }}>No notifications yet</div><button className="btn primary" style={{ width: '100%', marginTop: 12 }} onClick={enableNotif}>Enable browser push</button></div>) : (<div style={{ marginTop: 12 }}><div style={{ display: 'flex', gap: 8, marginBottom: 12 }}><button className="chip" style={{ flex: 1 }} onClick={markAllRead}>Mark all read</button><button className="chip" style={{ flex: 1 }} onClick={clearNotif}>Clear</button></div>{notifications.map((n) => (<div key={n.key} className="card" style={{ background: n.read ? 'var(--card)' : 'var(--chip)', borderColor: n.read ? 'var(--border)' : 'var(--accent)', padding: 12 }}><div style={{ display: 'flex', gap: 10 }}><div style={{ width: 36, height: 36, borderRadius: 10, background: n.type === 'like' ? '#ff6a4d' : '#3d3dff', display: 'grid', placeItems: 'center', color: '#fff' }}>{n.type === 'like' ? '❤️' : '💬'}</div><div style={{ flex: 1 }}><div style={{ fontWeight: 700, fontSize: 13 }}>{n.title}</div><div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{n.body}</div><div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 4 }}>{new Date(n.created).toLocaleTimeString()} • @{n.handle}</div></div>{!n.read && <div style={{ width: 8, height: 8, borderRadius: 10, background: 'var(--accent)' }} />}</div></div>))}</div>)}</div></div>)}

      {viewUser && (
        <div className="sheet-bg" onClick={() => setViewUser(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center' }}>
            <div style={{ width: 72, height: 72, borderRadius: 20, background: viewUser.photo ? `url(${viewUser.photo}) center/cover` : 'linear-gradient(135deg,#3d3dff,#ff6a4d)', margin: '0 auto', display: 'grid', placeItems: 'center', color: '#fff', fontSize: 28, fontWeight: 800 }}>{!viewUser.photo && viewUser.name[0]}</div>
            <div style={{ fontWeight: 800, fontSize: 20, marginTop: 12 }}>{viewUser.name} {viewUser.verified && <span style={{ background: 'var(--text)', color: 'var(--bg)', fontSize: 10, padding: '2px 8px', borderRadius: 10 }}>✓</span>}</div>
            <div style={{ color: 'var(--muted)', fontSize: 13 }}>@{viewUser.handle} • {viewUser.area}</div>
            <div style={{ fontSize: 12, marginTop: 8 }}>{viewUser.bio || 'No bio'}</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button className="btn ghost" style={{ flex: 1 }} onClick={() => setViewUser(null)}>Close</button>
              {viewUser.uid !== firebaseUser?.uid && <button className="btn primary" style={{ flex: 1 }} onClick={() => { setViewUser(null); openDm(viewUser); }}>DM 💬</button>}
            </div>
            <div style={{ marginTop: 12, fontSize: 11, background: 'var(--chip)', padding: '8px 12px', borderRadius: 12, display: 'inline-block' }}>crickclash.in/join/{viewUser.handle}</div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
            }
