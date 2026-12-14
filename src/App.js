import React, { useState, useEffect, useRef, useReducer, useMemo, useCallback, createContext, useContext } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, FlatList, Modal, Pressable, Switch, Dimensions, Animated, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { Video } from 'expo-av';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts, BricolageGrotesque_400Regular, BricolageGrotesque_600SemiBold, BricolageGrotesque_800ExtraBold } from '@expo/google-fonts/bricolage-grotesque';

Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: false }) });
const { width: W, height: H } = Dimensions.get('window');

// ============ TOKENS ============
const C = { bg: '#101114', s1: '#191b21', s2: '#242730', border: '#2c2f39', text: '#f4f1ec', muted: '#9b9da8', amber: '#ffc247', pink: '#ff6b8b', cyan: '#4fd1e8', green: '#3ddc84', dangerBg: '#3a1a22', dangerT: '#ff7d93', myBubble: '#304a7a' };
const TYPE_COLOR = { photo: C.amber, clip: C.pink, story: C.cyan };
const TYPE_LABEL = { photo: 'REAL Photo Time', clip: 'REAL Clip Time', story: 'REAL Story Time' };
const CAPTIONS = ["Mid-commute chaos", "Lunch, unplanned", "Window light", "Walk home", "Tuesday energy", "Not posed", "Right now"];
const CANNED = ["Ha, same 😂", "Send the full photo!", "Just saw your REAL, love it", "On my way", "Call you later?", "That light though 🔥"];

// ============ HELPERS ============
const timeAgo = (t) => { const m = Math.floor((Date.now() - t) / 60000); if (m < 1) return 'just now'; if (m < 60) return m + 'm ago'; const h = Math.floor(m / 60); if (h < 24) return h + 'h ago'; return Math.floor(h / 24) + 'd ago'; };
const hhmm = (t) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const nowHM = () => hhmm(Date.now());
const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const initials = (n) => n.split(' ').map(w => w[0]).slice(0, 2).join('');
const hsl = (h, s, l) => `hsl(${((h % 360) + 360) % 360}, ${s}%, ${l}%)`;
let _id = 0; const nid = () => 'id' + (++_id) + Date.now().toString(36);
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const randAlert = (from, to) => { const [fh, fm] = from.split(':').map(Number); const [th, tm] = to.split(':').map(Number); const a = fh * 60 + fm, b = th * 60 + tm; const m = a + Math.floor(Math.random() * Math.max(1, b - a)); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

// ============ DEMO DATA ============
const ME = { id: 'me', name: 'Alex Rivera', handle: 'alex.real', hue: 205, online: true, relation: 'me', isPublic: true, bio: 'Catching the unfiltered bits. Coffee, bikes, bad lighting.' };
const SEED_USERS = [
  { id: 'a', name: 'Maya Chen', handle: 'maya.c', hue: 330, online: true, relation: 'friend', isPublic: false, bio: 'Film nerd. Always late.' },
  { id: 'b', name: 'Jonas Weber', handle: 'jonasw', hue: 30, online: false, relation: 'friend', isPublic: false, bio: 'Climbing, ramen, repeat.' },
  { id: 'c', name: 'Priya Nair', handle: 'priya', hue: 160, online: true, relation: 'friend', isPublic: true, bio: 'Designer by day.' },
  { id: 'd', name: 'Theo Laurent', handle: 'theo.l', hue: 260, online: false, relation: 'friend', isPublic: false, bio: 'Paris → Berlin.' },
  { id: 'e', name: 'Sofia Rossi', handle: 'sofiar', hue: 10, online: true, relation: 'incoming', isPublic: false, bio: 'Gelato researcher.' },
  { id: 'f', name: 'Kenji Mori', handle: 'kenji', hue: 190, online: false, relation: 'incoming', isPublic: true, bio: 'Street photos.' },
  { id: 'g', name: 'Lena Fischer', handle: 'lena.f', hue: 290, online: true, relation: 'none', isPublic: true, bio: 'Plants and puns.' },
  { id: 'h', name: 'Omar Haddad', handle: 'omarh', hue: 60, online: false, relation: 'none', isPublic: true, bio: 'Skater. Chef. Sometimes both.' },
  { id: 'i', name: 'Zoe Adams', handle: 'zoea', hue: 120, online: false, relation: 'outgoing', isPublic: false, bio: 'Sunset only.' },
  { id: 'j', name: 'Ravi Patel', handle: 'ravi', hue: 230, online: true, relation: 'none', isPublic: true, bio: 'Running at 6am.' },
];
function buildSeedPosts() {
  const posts = [];
  const seedIds = ['a', 'b', 'c', 'd', 'g', 'h', 'j'];
  seedIds.forEach((uid, i) => {
    const u = SEED_USERS.find(x => x.id === uid);
    const base = u.hue;
    const photo = { id: nid(), userId: uid, kind: 'photo', createdAt: Date.now() - (20 + i * 70) * 60000, hue: (base + 40) % 360, likes: rand(3, 32), liked: false, react: '', reactRow: false, comments: [{ id: nid(), userId: 'a', text: 'Love this!', at: Date.now() - 60000 }], appreciate: 0, appreciated: false, late: uid === 'd' && i === 3, caption: CAPTIONS[i % CAPTIONS.length], music: '', src: '', duration: 0, viewers: [] };
    const clip = { id: nid(), userId: uid, kind: 'clip', createdAt: Date.now() - (90 + i * 60) * 60000, hue: (base + 80) % 360, likes: rand(3, 32), liked: false, react: '', reactRow: false, comments: [], appreciate: rand(0, 29), appreciated: false, late: false, caption: CAPTIONS[(i + 1) % CAPTIONS.length], music: '', src: '', duration: rand(6, 14), viewers: [] };
    const story = { id: nid(), userId: uid, kind: 'story', createdAt: Date.now() - (200 + i * 100) * 60000, hue: (base + 120) % 360, likes: rand(3, 32), liked: false, react: '', reactRow: false, comments: [], appreciate: 0, appreciated: false, late: false, caption: CAPTIONS[(i + 2) % CAPTIONS.length], music: '', src: '', duration: 0, viewers: [] };
    posts.push(photo, clip, story);
  });
  const firstClip = posts.find(p => p.kind === 'clip' && p.userId !== 'me');
  if (firstClip) firstClip.comments.push({ id: nid(), userId: 'a', text: 'This is so real', at: Date.now() - 120000 });
  const my = [
    { kind: 'photo', age: 300, hue: 200, likes: 5 },
    { kind: 'photo', age: 1700, hue: 230, likes: 6 },
    { kind: 'clip', age: 420, hue: 260, likes: 7, duration: 9 },
    { kind: 'clip', age: 2900, hue: 290, likes: 8, duration: 11 },
    { kind: 'story', age: 1500, hue: 320, likes: 9 },
    { kind: 'story', age: 3000, hue: 350, likes: 10 },
  ];
  my.forEach((m, i) => posts.push({ id: nid(), userId: 'me', kind: m.kind, createdAt: Date.now() - m.age * 60000, hue: (200 + 30 * i) % 360, likes: 5 + i, liked: false, react: '', reactRow: false, comments: [], appreciate: 0, appreciated: false, late: false, caption: CAPTIONS[i % CAPTIONS.length], music: '', src: '', duration: m.duration || 0, viewers: m.kind === 'story' ? [{ userId: 'a', at: Date.now() - 5 * 60000 }, { userId: 'c', at: Date.now() - 12 * 60000 }] : [] }));
  return posts;
}
function buildSeedChats() {
  return {
    a: [{ id: nid(), from: 'a', text: 'Did you see the Clip notification already?', time: '09:12', status: 'read', type: 'text', react: '', src: '' }, { id: nid(), from: 'me', text: 'Just now, going outside 🏃', time: '09:14', status: 'read', type: 'text', react: '', src: '' }],
    c: [{ id: nid(), from: 'c', text: 'Loved your photo today', time: 'Yesterday', status: 'read', type: 'text', react: '', src: '' }],
    b: [], d: [],
  };
}
const initialState = {
  tab: 'home', screen: 'home', // home | friends | recap | logout
  recapDate: dayKey(Date.now()), recapMode: 'overview', recapSeg: 'Days',
  homeFilter: 'Friends', kindFilter: 'All', homeSearchOpen: false,
  friendsSeg: 'Friends', friendsQ: '', findQ: '',
  chatId: null, replyTo: null, selectedMsg: null, typing: {},
  unread: { a: 0, c: 0, b: 0, d: 0 },
  users: SEED_USERS, posts: buildSeedPosts(), chats: buildSeedChats(),
  blocked: [], profileSeg: 'Photos',
  settings: { photo: { enabled: true, from: '09:00', to: '12:00', alert: randAlert('09:00', '12:00') }, clip: { enabled: true, from: '13:00', to: '17:00', alert: randAlert('13:00', '17:00') }, story: { enabled: true, from: '18:00', to: '22:00', alert: randAlert('18:00', '22:00') } },
  lateAllowed: true, isPublic: true,
  doneToday: { photo: false, clip: false, story: false },
  captureMode: 'photo', storyFilter: 'photo',
  clipLikes: {}, clipAppr: {}, clipFollow: {}, soundOn: true,
  hiddenRecap: [], deletedRecap: {}, recapVis: 'friends',
  sheet: null, toast: null, toastType: null,
  me: ME, exploreSeeded: false,
  storyViewer: null, // {list, idx}
  commentsFor: null, profileSheetFor: null, postSheetFor: null, momentSheetFor: null,
};
function reducer(s, a) {
  switch (a.type) {
    case 'SET': return { ...s, ...a.payload };
    case 'SET_TAB': return { ...s, tab: a.tab, screen: 'home', chatId: null, storyViewer: null };
    case 'SET_SCREEN': return { ...s, screen: a.screen };
    case 'TOGGLE_LIKE': return { ...s, posts: s.posts.map(p => p.id === a.id ? { ...p, liked: !p.liked } : p) };
    case 'SET_REACT': return { ...s, posts: s.posts.map(p => p.id === a.id ? { ...p, react: a.emoji, reactRow: false } : p) };
    case 'TOGGLE_REACT_ROW': return { ...s, posts: s.posts.map(p => p.id === a.id ? { ...p, reactRow: !p.reactRow } : p) };
    case 'ADD_POST': return { ...s, posts: [a.post, ...s.posts] };
    case 'ADD_COMMENT': return { ...s, posts: s.posts.map(p => p.id === a.postId ? { ...p, comments: [...p.comments, a.comment] } : p) };
    case 'SET_RELATION': return { ...s, users: s.users.map(u => u.id === a.id ? { ...u, relation: a.relation } : u) };
    case 'BLOCK': return { ...s, blocked: [...s.blocked, a.id], users: s.users.map(u => u.id === a.id ? { ...u, relation: 'blocked' } : u), chatId: s.chatId === a.id ? null : s.chatId };
    case 'UNBLOCK': return { ...s, blocked: s.blocked.filter(x => x !== a.id), users: s.users.map(u => u.id === a.id ? { ...u, relation: 'none' } : u) };
    case 'UPDATE_ME': return { ...s, me: { ...s.me, ...a.payload } };
    case 'SET_SETTING': return { ...s, settings: { ...s.settings, [a.k]: { ...s.settings[a.k], ...a.payload } } };
    case 'MARK_DONE': return { ...s, doneToday: { ...s.doneToday, [a.k]: true } };
    case 'ADD_CHAT_MSG': { const list = [...(s.chats[a.chatId] || []), a.msg]; return { ...s, chats: { ...s.chats, [a.chatId]: list } }; }
    case 'UPDATE_CHAT_MSG': return { ...s, chats: { ...s.chats, [a.chatId]: (s.chats[a.chatId] || []).map(m => m.id === a.msgId ? { ...m, ...a.payload } : m) } };
    case 'SET_UNREAD': return { ...s, unread: { ...s.unread, [a.id]: a.n } };
    case 'SET_TYPING': return { ...s, typing: { ...s.typing, [a.id]: a.v } };
    case 'CLIP_LIKE': return { ...s, clipLikes: { ...s.clipLikes, [a.id]: !s.clipLikes[a.id] } };
    case 'CLIP_APPR': return { ...s, clipAppr: { ...s.clipAppr, [a.id]: !s.clipAppr[a.id] } };
    case 'CLIP_FOLLOW': return { ...s, clipFollow: { ...s.clipFollow, [a.id]: !s.clipFollow[a.id] } };
    case 'HIDE_MOMENT': return { ...s, hiddenRecap: [...s.hiddenRecap, a.id] };
    case 'RESTORE_HIDDEN': return { ...s, hiddenRecap: [] };
    case 'DELETE_RECAP': return { ...s, deletedRecap: { ...s.deletedRecap, [a.date]: a.count } };
    case 'EXPLORE_SEEDED': return { ...s, exploreSeeded: true, posts: [...s.posts, ...a.posts] };
    default: return s;
  }
}
const Store = createContext(null);
const useStore = () => useContext(Store);
function statusOf(state, k) {
  const s = state.settings[k === 'reel' ? 'clip' : k]; if (!s.enabled) return { label: 'Alerts off', state: 'off' };
  if (state.doneToday[k === 'reel' ? 'clip' : k]) return { label: 'Posted today', state: 'done' };
  const n = nowHM(); if (n > s.to) return { label: 'Missed', state: 'missed' }; if (n >= s.alert) return { label: 'Waiting for you', state: 'fired' };
  return { label: 'Alert at ' + s.alert, state: 'waiting' };
}
function bannerStatus(state, k) {
  const st = statusOf(state, k); const key = k === 'reel' ? 'clip' : k;
  if (state.doneToday[key]) return 'You posted today';
  if (st.state === 'missed') return state.lateAllowed ? 'Missed. Posting now is marked Late' : 'Missed. Turn on late posting in Settings';
  if (st.state === 'fired') return "It's time. Capture what's real.";
  if (st.state === 'waiting') return 'Alert at ' + state.settings[key].alert;
  return 'Alerts off, post anytime';
}

// ============ SMALL COMPONENTS ============
function Avatar({ user, size = 44 }) {
  return <View style={[styles.av, { width: size, height: size, backgroundColor: hsl(user.hue, 55, 42) }]}><Text style={[styles.avText, { fontSize: size > 50 ? 22 : 15 }]}>{initials(user.name)}</Text>{user.online ? <View style={styles.dot} /> : null}</View>;
}
function Pill({ children, onPress, variant, style, textStyle }) {
  const bg = variant === 'primary' ? '#fff' : variant === 'danger' ? C.dangerBg : C.s2;
  const tc = variant === 'primary' ? '#000' : variant === 'danger' ? C.dangerT : C.text;
  return <TouchableOpacity onPress={onPress} style={[styles.pill, { backgroundColor: bg }, style]}><Text style={[styles.pillText, { color: tc }, textStyle]}>{children}</Text></TouchableOpacity>;
}
function Chip({ label, active, onPress }) {
  return <TouchableOpacity onPress={onPress} style={[styles.chip, active && { backgroundColor: '#fff', borderColor: '#fff' }]}><Text style={[styles.chipText, active && { color: '#000' }]}>{label}</Text></TouchableOpacity>;
}
function GradientMedia({ hue, style, children }) {
  return <LinearGradient colors={[hsl(hue, 85, 64), hsl(hue + 70, 75, 46), hsl(hue, 45, 17)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={style}>{children}</LinearGradient>;
}
function Toast() {
  const { state, dispatch } = useStore();
  if (!state.toast) return null;
  return <Pressable style={styles.toast} onPress={() => { if (state.toastType) { dispatch({ type: 'SET', payload: { toast: null, toastType: null, tab: 'capture', screen: 'home', captureMode: state.toastType } }); } else dispatch({ type: 'SET', payload: { toast: null } }); }}><Text style={styles.toastText}>{state.toast}</Text></Pressable>;
}
function showToast(dispatch, msg, type) { dispatch({ type: 'SET', payload: { toast: msg, toastType: type || null } }); setTimeout(() => dispatch({ type: 'SET', payload: { toast: null, toastType: null } }), 3200); }
function Sheet({ title, onClose, children }) {
  return <Modal transparent visible animationType="slide" onRequestClose={onClose}><Pressable style={styles.backdrop} onPress={onClose}><Pressable style={styles.sheet} onPress={e => e.stopPropagation()}><Text style={styles.sheetTitle}>{title}</Text><ScrollView showsVerticalScrollIndicator={false}>{children}</ScrollView></Pressable></Pressable></Modal>;
}
function PostCard({ post, onOpenProfile }) {
  const { state, dispatch } = useStore();
  const user = post.userId === 'me' ? state.me : state.users.find(u => u.id === post.userId);
  const isVideo = post.kind === 'clip';
  return <View style={styles.card}>
    <View style={styles.rowBetween}><TouchableOpacity style={styles.row} onPress={() => onOpenProfile(post.userId)}><Avatar user={user} size={40} /><View><Text style={styles.bold}>{user.name}</Text><Text style={styles.muted}>{timeAgo(post.createdAt)}{post.late ? '  •  Late' : ''}</Text></View></TouchableOpacity><TouchableOpacity><Ionicons name="ellipsis-horizontal" size={20} color={C.muted} /></TouchableOpacity></View>
    <View style={[styles.media, post.kind === 'photo' ? styles.mediaPhoto : styles.mediaClip]}><GradientMedia hue={post.hue} style={StyleSheet.absoluteFill}>{post.kind === 'photo' ? <View style={styles.inset}><GradientMedia hue={(post.hue + 140) % 360} style={StyleSheet.absoluteFill} /></View> : null}{isVideo ? <View style={styles.playCenter}><Ionicons name="play" size={48} color="#fff" /></View> : null}</GradientMedia><View style={[styles.tag, { backgroundColor: TYPE_COLOR[post.kind] }]}><Text style={styles.tagText}>{isVideo ? `CLIP ${post.duration || 9}s` : 'PHOTO'}</Text></View></View>
    <View style={[styles.row, { marginTop: 10, gap: 8 }]}><Pill onPress={() => dispatch({ type: 'TOGGLE_LIKE', id: post.id })}>{post.liked ? '❤️' : '♡'} {post.likes + (post.liked ? 1 : 0)}</Pill><Pill onPress={() => dispatch({ type: 'TOGGLE_REACT_ROW', id: post.id })}>{post.react || '😊'}</Pill><Pill onPress={() => dispatch({ type: 'SET', payload: { commentsFor: post.id } })}>💬 {post.comments.length}</Pill></View>
    {post.reactRow ? <View style={[styles.row, { marginTop: 8, gap: 6 }]}>{['❤️', '🔥', '😂', '😮', '👏'].map(e => <Pill key={e} onPress={() => { dispatch({ type: 'SET_REACT', id: post.id, emoji: e }); showToast(dispatch, 'Reacted ' + e); }}>{e}</Pill>)}</View> : null}
    <Text style={[styles.muted, { marginTop: 8 }]}>{post.caption}</Text>
  </View>;
}
const MemoPostCard = React.memo(PostCard);

// ============ HOME ============
function HomeScreen() {
  const { state, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const searchRef = useRef(null);
  const friends = state.users.filter(u => u.relation === 'friend' && !state.blocked.includes(u.id));
  const reqCount = state.users.filter(u => u.relation === 'incoming' && !state.blocked.includes(u.id)).length;
  const todayMoments = state.posts.filter(p => p.userId === 'me' && dayKey(p.createdAt) === dayKey(Date.now()));
  const myLiveStory = state.posts.find(p => p.userId === 'me' && p.kind === 'story' && Date.now() - p.createdAt < 86400000);
  const friendStories = state.posts.filter(p => p.kind === 'story' && p.userId !== 'me' && friends.some(f => f.id === p.userId) && Date.now() - p.createdAt < 86400000);
  useEffect(() => { if (state.homeFilter === 'Explore' && !state.exploreSeeded) { const pubNoPost = state.users.filter(u => u.relation === 'none' && u.isPublic && !state.blocked.includes(u.id) && !state.posts.some(p => p.userId === u.id)); const extra = []; pubNoPost.forEach((u, i) => { extra.push({ id: nid(), userId: u.id, kind: 'photo', createdAt: Date.now() - (30 + i * 40) * 60000, hue: (u.hue + 40) % 360, likes: rand(3, 20), liked: false, react: '', reactRow: false, comments: [], appreciate: 0, appreciated: false, late: false, caption: CAPTIONS[i % CAPTIONS.length], music: '', src: '', duration: 0, viewers: [] }); extra.push({ id: nid(), userId: u.id, kind: 'clip', createdAt: Date.now() - (60 + i * 50) * 60000, hue: (u.hue + 80) % 360, likes: rand(3, 20), liked: false, react: '', reactRow: false, comments: [], appreciate: rand(0, 20), appreciated: false, late: false, caption: CAPTIONS[(i + 1) % CAPTIONS.length], music: '', src: '', duration: rand(6, 14), viewers: [] }); }); if (extra.length) dispatch({ type: 'EXPLORE_SEEDED', posts: extra }); } }, [state.homeFilter]);
  const feed = useMemo(() => {
    let f = state.posts.filter(p => ['photo', 'clip'].includes(p.kind) && !state.blocked.includes(p.userId));
    if (state.homeFilter === 'Friends') f = f.filter(p => p.userId === 'me' || friends.some(fr => fr.id === p.userId));
    else f = f.filter(p => p.userId === 'me' || friends.some(fr => fr.id === p.userId) || (state.users.find(u => u.id === p.userId)?.isPublic));
    if (state.kindFilter === 'Photos') f = f.filter(p => p.kind === 'photo');
    if (state.kindFilter === 'Clips') f = f.filter(p => p.kind === 'clip');
    return f.sort((a, b) => b.createdAt - a.createdAt);
  }, [state.posts, state.homeFilter, state.kindFilter, state.blocked]);
  const openProfile = (id) => { if (id === 'me') { dispatch({ type: 'SET_TAB', tab: 'profile' }); } else dispatch({ type: 'SET', payload: { profileSheetFor: id } }); };
  const openCapture = (mode) => dispatch({ type: 'SET', payload: { captureMode: mode, tab: 'capture', screen: 'home' } });
  const searchResults = search ? state.users.filter(u => !state.blocked.includes(u.id) && (u.name.toLowerCase().includes(search.toLowerCase()) || u.handle.toLowerCase().includes(search.toLowerCase()))) : [];
  const header = <View>
    <View style={styles.topbar}><Text style={styles.logo}>REAL<Text style={{ color: C.amber }}>.</Text></Text><View style={styles.row}><TouchableOpacity style={styles.iconBtn} onPress={() => dispatch({ type: 'SET_SCREEN', screen: 'friends' })}><Ionicons name="people" size={20} color={C.text} />{reqCount ? <View style={styles.dotPink} /> : null}</TouchableOpacity><TouchableOpacity style={styles.iconBtn} onPress={() => { dispatch({ type: 'SET', payload: { homeSearchOpen: !state.homeSearchOpen } }); setTimeout(() => searchRef.current?.focus(), 50); }}><Ionicons name="search" size={20} color={C.text} /></TouchableOpacity><TouchableOpacity style={styles.iconBtn} onPress={() => dispatch({ type: 'SET', payload: { sheet: 'settings' } })}><Ionicons name="notifications" size={20} color={C.text} /></TouchableOpacity></View></View>
    {state.homeSearchOpen ? <View><TextInput ref={searchRef} style={styles.input} placeholder="Search people" placeholderTextColor={C.muted} value={search} onChangeText={setSearch} autoFocus /><View>{!search ? <Text style={styles.muted}>Type a name or username</Text> : searchResults.map(u => <TouchableOpacity key={u.id} style={[styles.row, styles.card]} onPress={() => openProfile(u.id)}><Avatar user={u} size={40} /><View style={{ flex: 1 }}><Text style={styles.bold}>{u.name}</Text><Text style={styles.muted}>@{u.handle} · Public</Text></View><Pill>{u.relation === 'friend' ? 'Friend' : u.relation === 'incoming' ? 'Requested you' : u.relation === 'outgoing' ? 'Requested' : 'Add'}</Pill></TouchableOpacity>)}</View></View> : null}
    <TouchableOpacity style={[styles.pill, { backgroundColor: C.s2, paddingVertical: 12, alignItems: 'center', marginBottom: 12 }]} onPress={() => dispatch({ type: 'SET', payload: { screen: 'recap', recapMode: 'overview', recapDate: dayKey(Date.now()) } })}><Text style={styles.pillText}>Daily Recap · {todayMoments.length ? todayMoments.length + ' moment' + (todayMoments.length > 1 ? 's' : '') + ' today' : 'No moments yet today'}</Text></TouchableOpacity>
    <Text style={[styles.bold, { fontSize: 16, marginBottom: 8 }]}>Today's moments</Text>
    <View style={[styles.row, { gap: 8 }]}>{['photo', 'clip', 'story'].map(k => { const st = statusOf(state, k); return <TouchableOpacity key={k} style={[styles.momentCard, { borderTopColor: TYPE_COLOR[k] }]} onPress={() => openCapture(k)}><Text style={[styles.bold, { color: TYPE_COLOR[k] }]}>{k === 'clip' ? 'Clip' : k === 'photo' ? 'Photo' : 'Story'}</Text><Text style={styles.muted}>{st.label}</Text></TouchableOpacity>; })}</View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}><TouchableOpacity style={{ alignItems: 'center', width: 66 }} onPress={() => { if (myLiveStory) dispatch({ type: 'SET', payload: { storyViewer: { list: state.posts.filter(p => p.kind === 'story' && p.userId === 'me' && Date.now() - p.createdAt < 86400000).sort((a, b) => a.createdAt - b.createdAt), idx: 0 } } }); else openCapture('story'); }}><LinearGradient colors={myLiveStory ? [C.amber, C.pink, C.cyan, C.amber] : ['#333', '#333']} style={styles.ring}><Avatar user={state.me} size={52} /></LinearGradient><Text style={styles.small}>Your story</Text></TouchableOpacity>{friendStories.map(p => { const u = state.users.find(x => x.id === p.userId); return <TouchableOpacity key={p.id} style={{ alignItems: 'center', width: 66 }} onPress={() => dispatch({ type: 'SET', payload: { storyViewer: { list: state.posts.filter(x => x.kind === 'story' && x.userId === p.userId && Date.now() - x.createdAt < 86400000).sort((a, b) => a.createdAt - b.createdAt), idx: 0 } } })}><LinearGradient colors={[C.amber, C.pink, C.cyan]} style={styles.ring}><Avatar user={u} size={52} /></LinearGradient><Text style={styles.small}>{u.name.split(' ')[0]}</Text></TouchableOpacity>; })}</ScrollView>
    <View style={[styles.rowBetween, { marginTop: 8 }]}><View style={styles.row}><Chip label="Friends" active={state.homeFilter === 'Friends'} onPress={() => dispatch({ type: 'SET', payload: { homeFilter: 'Friends' } })} /><Chip label="Explore" active={state.homeFilter === 'Explore'} onPress={() => dispatch({ type: 'SET', payload: { homeFilter: 'Explore' } })} /></View><View style={styles.row}><Chip label="All" active={state.kindFilter === 'All'} onPress={() => dispatch({ type: 'SET', payload: { kindFilter: 'All' } })} /><Chip label="Photos" active={state.kindFilter === 'Photos'} onPress={() => dispatch({ type: 'SET', payload: { kindFilter: 'Photos' } })} /><Chip label="Clips" active={state.kindFilter === 'Clips'} onPress={() => dispatch({ type: 'SET', payload: { kindFilter: 'Clips' } })} /></View></View>
    {state.homeFilter === 'Explore' ? <View><Text style={[styles.bold, { marginTop: 12 }]}>Suggested people</Text><ScrollView horizontal showsHorizontalScrollIndicator={false}>{state.users.filter(u => u.relation === 'none' && !state.blocked.includes(u.id)).map(u => <View key={u.id} style={[styles.card, { width: 140, alignItems: 'center', marginRight: 8 }]}><Avatar user={u} size={52} /><Text style={styles.bold}>{u.name}</Text><Pill variant="primary" onPress={() => dispatch({ type: 'SET_RELATION', id: u.id, relation: 'outgoing' })} style={{ marginTop: 6 }}>Add</Pill></View>)}</ScrollView></View> : null}
  </View>;
  return <FlatList data={feed} keyExtractor={i => i.id} ListHeaderComponent={header} renderItem={({ item }) => <MemoPostCard post={item} onOpenProfile={openProfile} />} ListEmptyComponent={<Text style={[styles.muted, { textAlign: 'center', marginTop: 20 }]}>Nothing here yet. Add friends or post your first REAL.</Text>} contentContainerStyle={{ paddingBottom: 20 }} />;
}

// ============ STORY VIEWER ============
function StoryViewer() {
  const { state, dispatch } = useStore();
  const v = state.storyViewer; if (!v) return null;
  const [idx, setIdx] = useState(v.idx);
  const prog = useRef(new Animated.Value(0)).current;
  const post = v.list[idx]; const user = post.userId === 'me' ? state.me : state.users.find(u => u.id === post.userId);
  useEffect(() => { prog.setValue(0); Animated.timing(prog, { toValue: 1, duration: 4500, useNativeDriver: false }).start(({ finished }) => { if (finished) { if (idx + 1 >= v.list.length) dispatch({ type: 'SET', payload: { storyViewer: null } }); else setIdx(idx + 1); } }); }, [idx]);
  return <Modal visible animationType="fade"><Pressable style={{ flex: 1, backgroundColor: '#000' }} onPress={() => { if (idx + 1 >= v.list.length) dispatch({ type: 'SET', payload: { storyViewer: null } }); else setIdx(idx + 1); }}>
    <View style={{ flexDirection: 'row', gap: 4, padding: 12 }}>{v.list.map((_, i) => <View key={i} style={{ flex: 1, height: 3, backgroundColor: 'rgba(255,255,255,.3)', borderRadius: 99, overflow: 'hidden' }}>{i < idx ? <View style={{ flex: 1, backgroundColor: '#fff' }} /> : i === idx ? <Animated.View style={{ height: 3, backgroundColor: '#fff', width: prog.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} /> : null}</View>)}</View>
    <View style={[styles.rowBetween, { paddingHorizontal: 12 }]}><View style={styles.row}><Avatar user={user} size={36} /><View><Text style={{ color: '#fff', fontWeight: '700' }}>{user.name}</Text><Text style={{ color: '#ddd', fontSize: 12 }}>{timeAgo(post.createdAt)} · expires in {Math.max(0, Math.ceil((86400000 - (Date.now() - post.createdAt)) / 3600000))}h</Text></View></View><TouchableOpacity onPress={() => dispatch({ type: 'SET', payload: { storyViewer: null } })}><Ionicons name="close" size={26} color="#fff" /></TouchableOpacity></View>
    <View style={{ flex: 1, margin: 12, borderRadius: 20, overflow: 'hidden' }}><GradientMedia hue={post.hue} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>{post.src ? <Video source={{ uri: post.src }} style={{ width: '100%', height: '100%' }} resizeMode="cover" shouldPlay isLooping /> : <Ionicons name="play" size={64} color="#fff" />}</GradientMedia></View>
    {post.userId === 'me' ? <TouchableOpacity style={[styles.pill, { margin: 12, alignSelf: 'flex-start' }]} onPress={() => dispatch({ type: 'SET', payload: { sheet: 'viewers', commentsFor: post.id } })}><Text style={styles.pillText}>Viewers · {post.viewers.length}</Text></TouchableOpacity> : null}
  </Pressable></Modal>;
}

// ============ CLIPS ============
const ClipItem = React.memo(function ClipItem({ post, index, active, onOpenProfile, onComment }) {
  const { state, dispatch } = useStore();
  const [paused, setPaused] = useState(false);
  const kb = useRef(new Animated.Value(0)).current;
  const prog = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (active && !paused) { Animated.loop(Animated.sequence([Animated.timing(kb, { toValue: 1, duration: 9000, useNativeDriver: true }), Animated.timing(kb, { toValue: 0, duration: 9000, useNativeDriver: true })])).start(); Animated.loop(Animated.timing(prog, { toValue: 1, duration: (post.duration || 9) * 1000, useNativeDriver: false })).start(); } else { kb.stopAnimation(); prog.stopAnimation(); } }, [active, paused]);
  const user = post.userId === 'me' ? state.me : state.users.find(u => u.id === post.userId);
  const liked = !!state.clipLikes[post.id]; const appr = !!state.clipAppr[post.id]; const following = !!state.clipFollow[post.userId]; const isFriend = state.users.find(u => u.id === post.userId)?.relation === 'friend';
  const scale = kb.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] });
  const progW = prog.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  return <Pressable onPress={() => setPaused(!paused)} style={{ height: H - 140, backgroundColor: '#000' }}>
    <Animated.View style={{ ...StyleSheet.absoluteFillObject, transform: [{ scale }] }}><GradientMedia hue={post.hue} style={{ flex: 1 }} /></Animated.View>
    {post.src ? <Video source={{ uri: post.src }} style={StyleSheet.absoluteFill} resizeMode="cover" shouldPlay={active && !paused} isLooping isMuted={!state.soundOn} /> : null}
    <LinearGradient colors={['transparent', 'rgba(0,0,0,.85)']} style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '45%' }} />
    {paused ? <View style={styles.playCenter}><Ionicons name="play" size={72} color="#fff" /></View> : null}
    <View style={styles.rail}>
      <TouchableOpacity onPress={() => onOpenProfile(post.userId)}><Avatar user={user} size={46} /></TouchableOpacity>
      <TouchableOpacity onPress={() => dispatch({ type: 'CLIP_LIKE', id: post.id })} style={{ alignItems: 'center' }}><Ionicons name={liked ? 'heart' : 'heart-outline'} size={28} color={liked ? C.pink : '#fff'} /><Text style={{ color: '#fff' }}>{post.likes + (liked ? 1 : 0)}</Text></TouchableOpacity>
      <TouchableOpacity onPress={() => onComment(post.id)} style={{ alignItems: 'center' }}><Ionicons name="chatbubble-outline" size={26} color="#fff" /><Text style={{ color: '#fff' }}>{post.comments.length}</Text></TouchableOpacity>
      <TouchableOpacity onPress={() => dispatch({ type: 'CLIP_APPR', id: post.id })} style={{ alignItems: 'center' }}><Text style={{ fontSize: 24 }}>👏</Text><Text style={{ color: appr ? C.amber : '#fff' }}>{post.appreciate + (appr ? 1 : 0)}</Text></TouchableOpacity>
      <TouchableOpacity onPress={() => dispatch({ type: 'SET', payload: { sheet: 'shareClip', commentsFor: post.id } })} style={{ alignItems: 'center' }}><Ionicons name="share-social-outline" size={26} color="#fff" /><Text style={{ color: '#fff' }}>Share</Text></TouchableOpacity>
      <TouchableOpacity onPress={() => { dispatch({ type: 'SET', payload: { soundOn: !state.soundOn } }); showToast(dispatch, state.soundOn ? 'Sound off' : 'Sound on'); }}><Ionicons name={state.soundOn ? 'volume-high' : 'volume-mute'} size={26} color="#fff" /></TouchableOpacity>
    </View>
    <View style={{ position: 'absolute', left: 14, right: 84, bottom: 20 }}><View style={styles.row}><TouchableOpacity onPress={() => onOpenProfile(post.userId)}><Text style={{ color: '#fff', fontWeight: '800' }}>@{user.handle}</Text></TouchableOpacity>{post.userId !== 'me' ? (isFriend ? <Text style={[styles.pillText, { borderWidth: 1, borderColor: '#fff', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 }]}>Friends</Text> : <TouchableOpacity onPress={() => dispatch({ type: 'CLIP_FOLLOW', id: post.userId })} style={[styles.pill, { borderWidth: 1, borderColor: '#fff', backgroundColor: 'transparent' }]}><Text style={{ color: '#fff' }}>{following ? 'Following' : 'Follow'}</Text></TouchableOpacity>) : null}</View><Text style={{ color: '#fff', marginTop: 6 }}>{post.caption}</Text><Text style={{ color: '#ddd', fontSize: 12 }}>{post.music ? '♪ Music · ' : ''}{timeAgo(post.createdAt)} · {post.duration || 9}s</Text></View>
    <Animated.View style={{ position: 'absolute', bottom: 0, left: 0, height: 3, backgroundColor: '#fff', width: progW }} />
  </Pressable>;
});
function ClipsScreen() {
  const { state, dispatch } = useStore();
  const [activeId, setActiveId] = useState(null);
  const list = useMemo(() => state.posts.filter(p => p.kind === 'clip' && !state.blocked.includes(p.userId) && (p.userId === 'me' || state.users.find(u => u.id === p.userId)?.relation === 'friend' || state.users.find(u => u.id === p.userId)?.isPublic)).sort((a, b) => b.createdAt - a.createdAt), [state.posts, state.blocked, state.users]);
  const data = [...list, { id: '__end__', end: true }];
  const openProfile = (id) => { if (id === 'me') dispatch({ type: 'SET_TAB', tab: 'profile' }); else dispatch({ type: 'SET', payload: { profileSheetFor: id } }); };
  const onViewable = useRef(({ viewableItems }) => { if (viewableItems.length) setActiveId(viewableItems[0].item.id); }).current;
  if (!list.length) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}><Text style={styles.bold}>No Clips yet</Text><Text style={styles.muted}>Be the first to record a REAL Clip.</Text><Pill variant="primary" style={{ marginTop: 12, paddingVertical: 12, width: '100%', alignItems: 'center' }} onPress={() => dispatch({ type: 'SET', payload: { tab: 'capture', captureMode: 'clip' } })}>Record a Clip</Pill></View>;
  return <View style={{ flex: 1 }}><View style={[styles.rowBetween, { paddingHorizontal: 12, paddingVertical: 8 }]}><Text style={{ fontWeight: '800', fontSize: 18 }}>REAL CLIPS</Text><View style={[styles.pill, { flexDirection: 'row', gap: 6 }]}><Text style={{ color: '#ff4d4d' }}>●</Text><Text style={styles.pillText}>Captured live</Text></View></View>
    <FlatList data={data} keyExtractor={i => i.id} pagingEnabled decelerationRate="fast" snapToInterval={H - 140} showsVerticalScrollIndicator={false} getItemLayout={(d, i) => ({ length: H - 140, offset: (H - 140) * i, index: i })} onViewableItemsChanged={onViewable} viewabilityConfig={{ viewAreaCoveragePercentThreshold: 60 }} extraData={[state.clipLikes, state.clipAppr, state.clipFollow, state.soundOn]} renderItem={({ item }) => item.end ? <View style={{ height: H - 140, alignItems: 'center', justifyContent: 'center', padding: 20 }}><Text style={[styles.bold, { textAlign: 'center' }]}>You're all caught up. Every Clip here was posted by a real person, newest first.</Text><Pill variant="primary" style={{ marginTop: 14, paddingVertical: 12, width: '100%', alignItems: 'center' }} onPress={() => dispatch({ type: 'SET', payload: { tab: 'capture', captureMode: 'clip' } })}>Record a Clip</Pill></View> : <ClipItem post={item} active={activeId === item.id} onOpenProfile={openProfile} onComment={(id) => dispatch({ type: 'SET', payload: { commentsFor: id } })} />} />
  </View>;
      }

// ============ CAPTURE ============
function CaptureScreen() {
  const { state, dispatch } = useStore();
  const [camPerm, requestCam] = useCameraPermissions();
  const [micPerm, requestMic] = useMicrophonePermissions();
  const [facing, setFacing] = useState('front');
  const [preview, setPreview] = useState(null); const [previewIsVideo, setPreviewIsVideo] = useState(false);
  const [recSec, setRecSec] = useState(0); const [isRec, setIsRec] = useState(false);
  const [music, setMusic] = useState(''); const [caption, setCaption] = useState('');
  const [storyFilter, setStoryFilter] = useState('photo');
  const camRef = useRef(null); const recTimer = useRef(null); const recRef = useRef(null);
  const mode = state.captureMode; const k = mode === 'clip' ? 'clip' : mode;
  const col = TYPE_COLOR[k]; const st = statusOf(state, k);
  useEffect(() => { return () => { if (camRef.current) { try { camRef.current.stopRecording(); } catch {} } }; }, [state.tab, preview]);
  useEffect(() => { if (camPerm && !camPerm.granted) requestCam(); if (micPerm && !micPerm.granted) requestMic(); }, []);
  const hasCam = camPerm?.granted;
  const startRecTimer = (max) => { setRecSec(0); setIsRec(true); recTimer.current = setInterval(() => { setRecSec(s => { if (s + 1 >= max) { stopRec(); return s; } return s + 1; }); }, 1000); };
  const stopRec = async () => { clearInterval(recTimer.current); setIsRec(false); if (recRef.current) { try { const v = await recRef.current.stopRecording(); if (v?.uri) { setPreview(v.uri); setPreviewIsVideo(true); } } catch {} recRef.current = null; } else { setPreview('placeholder'); setPreviewIsVideo(true); } };
  const shutter = async () => {
    if (mode === 'photo' || (mode === 'story' && storyFilter === 'photo')) {
      if (hasCam && camRef.current) { try { const p = await camRef.current.takePictureAsync({ quality: 0.8 }); setPreview(p.uri); setPreviewIsVideo(false); return; } catch {} }
      setPreview('placeholder'); setPreviewIsVideo(false); return;
    }
    if (isRec) { stopRec(); return; }
    const max = mode === 'clip' ? 60 : 15;
    if (hasCam && camRef.current) { try { recRef.current = camRef.current; const prom = camRef.current.recordAsync({ maxDuration: max }); startRecTimer(max); prom.then(v => { if (v?.uri) { setPreview(v.uri); setPreviewIsVideo(true); } }); return; } catch {} }
    startRecTimer(max);
  };
  const publish = () => {
    const missed = st.state === 'missed';
    const now = Date.now();
    if (mode === 'photo') { dispatch({ type: 'ADD_POST', post: { id: nid(), userId: 'me', kind: 'photo', createdAt: now, hue: 200, likes: 0, liked: false, react: '', reactRow: false, comments: [], appreciate: 0, appreciated: false, late: missed, caption: caption || CAPTIONS[0], music: '', src: preview === 'placeholder' ? '' : preview || '', duration: 0, viewers: [] } }); dispatch({ type: 'MARK_DONE', k: 'photo' }); setPreview(null); setCaption(''); dispatch({ type: 'SET', payload: { tab: 'home', homeFilter: 'Friends' } }); showToast(dispatch, 'Posted to Home'); }
    else if (mode === 'clip') { dispatch({ type: 'ADD_POST', post: { id: nid(), userId: 'me', kind: 'clip', createdAt: now, hue: 230, likes: 0, liked: false, react: '', reactRow: false, comments: [], appreciate: 0, appreciated: false, late: false, caption: caption || CAPTIONS[0], music, src: preview === 'placeholder' ? '' : preview || '', duration: recSec || 9, viewers: [] } }); dispatch({ type: 'MARK_DONE', k: 'clip' }); setPreview(null); setCaption(''); setMusic(''); dispatch({ type: 'SET', payload: { tab: 'clips' } }); showToast(dispatch, 'Clip published. Captured live with REAL Camera'); }
    else { const fr = state.users.filter(u => u.relation === 'friend').slice(0, 3); dispatch({ type: 'ADD_POST', post: { id: nid(), userId: 'me', kind: 'story', createdAt: now, hue: 260, likes: 0, liked: false, react: '', reactRow: false, comments: [], appreciate: 0, appreciated: false, late: missed, caption: caption || CAPTIONS[0], music: '', src: preview === 'placeholder' ? '' : preview || '', duration: 0, viewers: fr.map((f, i) => ({ userId: f.id, at: now - (1 + i * 2) * 60000 })) } }); dispatch({ type: 'MARK_DONE', k: 'story' }); setPreview(null); dispatch({ type: 'SET', payload: { tab: 'home' } }); showToast(dispatch, 'Story shared with friends'); }
  };
  const disabled = mode !== 'clip' && st.state === 'missed' && !state.lateAllowed;
  if (preview) return <ScrollView style={{ flex: 1 }}><View style={[styles.media, styles.mediaPhoto]}>{preview === 'placeholder' ? <GradientMedia hue={220} style={StyleSheet.absoluteFill}><View style={styles.playCenter}><Ionicons name="play" size={48} color="#fff" /></View></GradientMedia> : previewIsVideo ? <Video source={{ uri: preview }} style={StyleSheet.absoluteFill} resizeMode="cover" shouldPlay isLooping isMuted /> : <GradientMedia hue={220} style={StyleSheet.absoluteFill} />}{preview !== 'placeholder' && !previewIsVideo ? null : null}{preview !== 'placeholder' && !previewIsVideo ? <View style={{ flex: 1 }} /> : null}<View style={styles.inset}><GradientMedia hue={20} style={StyleSheet.absoluteFill} /></View></View><Text style={styles.muted}>Preview{mode === 'clip' ? ` · ${recSec || 9}s · captured in REAL Camera` : ''}</Text>{mode === 'clip' ? <View style={[styles.row, { flexWrap: 'wrap', gap: 6, marginTop: 8 }]}>{['', 'Golden Hour', 'Night Drive', 'Soft Rain', 'City Pulse'].map(m => <Chip key={m} label={m ? '♪ ' + m : 'No music'} active={music === m} onPress={() => setMusic(m)} />)}</View> : null}{mode === 'story' ? <Text style={styles.muted}>Shared with all friends · expires in 24h</Text> : null}{mode === 'clip' ? <TextInput style={[styles.input, { marginTop: 8 }]} placeholder="Caption (optional)" placeholderTextColor={C.muted} value={caption} onChangeText={setCaption} /> : null}<View style={[styles.row, { marginTop: 12, gap: 8 }]}><Pill style={{ flex: 1, alignItems: 'center' }} onPress={() => { setPreview(null); setRecSec(0); }}>Retake</Pill><Pill variant="primary" style={{ flex: 1, alignItems: 'center' }} onPress={publish}>{mode === 'photo' ? 'Post to Home' : mode === 'clip' ? 'Publish Clip' : 'Share story'}</Pill></View></ScrollView>;
  return <ScrollView style={{ flex: 1 }}>
    <View style={[styles.seg, { marginBottom: 10 }]}>{['photo', 'clip', 'story'].map(m => <TouchableOpacity key={m} style={[styles.segBtn, state.captureMode === m && styles.segBtnOn]} onPress={() => dispatch({ type: 'SET', payload: { captureMode: m } })}><Text style={[styles.segText, state.captureMode === m && { color: TYPE_COLOR[m] }]}>{m === 'clip' ? 'Clip' : m === 'photo' ? 'Photo' : 'Story'}{statusOf(state, m).state === 'fired' && !state.doneToday[m === 'clip' ? 'clip' : m] ? ' •' : ''}</Text></TouchableOpacity>)}</View>
    {mode === 'clip' ? <View style={[styles.card, { borderLeftWidth: 4, borderLeftColor: C.pink }]}><Text style={styles.bold}>REAL Camera only. No gallery uploads, no filters, no editing.</Text></View> : <View style={[styles.card, { borderLeftWidth: 4, borderLeftColor: col }]}><Text style={styles.bold}>{TYPE_LABEL[k]} · {bannerStatus(state, k)}</Text></View>}
    <View style={styles.viewfinder}>{hasCam ? <CameraView ref={camRef} style={StyleSheet.absoluteFill} facing={facing} /> : <GradientMedia hue={facing === 'front' ? 200 : 40} style={StyleSheet.absoluteFill}><View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff' }}>Camera preview simulated</Text></View></GradientMedia>}<Text style={[styles.small, { position: 'absolute', bottom: 10, left: 0, right: 0, textAlign: 'center', color: '#fff' }]}>{facing === 'front' ? 'Front camera' : 'Back camera'}{hasCam ? ' · live' : ''}</Text></View>
    {mode === 'story' ? <View style={[styles.row, { justifyContent: 'center', marginTop: 8 }]}><Chip label="Photo" active={storyFilter === 'photo'} onPress={() => setStoryFilter('photo')} /><Chip label="Video" active={storyFilter === 'video'} onPress={() => setStoryFilter('video')} /></View> : null}
    <View style={[styles.row, { justifyContent: 'center', marginTop: 10 }]}><TouchableOpacity style={styles.iconBtn} onPress={() => setFacing(f => f === 'front' ? 'back' : 'front')}><Ionicons name="camera-reverse" size={20} color={C.text} /></TouchableOpacity></View>
    {isRec ? <Text style={{ textAlign: 'center', marginTop: 8 }}>Recording 0:{String(recSec).padStart(2, '0')} · tap to stop</Text> : <Text style={[styles.muted, { textAlign: 'center', marginTop: 8 }]}>{mode === 'clip' ? 'Tap to record a Clip' : mode === 'story' && storyFilter === 'video' ? 'Tap to record up to 15s' : 'Tap shutter to capture'}</Text>}
    <TouchableOpacity disabled={disabled} onPress={shutter} style={[styles.shutter, { borderColor: mode === 'clip' ? '#fff' : col, opacity: disabled ? 0.4 : 1 }]}><View style={[styles.shutterInner, { backgroundColor: isRec ? '#ff4d4d' : mode === 'clip' ? '#fff' : col, borderRadius: isRec ? 8 : 999 }]} /></TouchableOpacity>
    <Text style={[styles.muted, { textAlign: 'center' }]}>{disabled ? 'Posting disabled - late posting is off' : 'Live camera only'}</Text>
  </ScrollView>;
}

// ============ CHAT ============
function ChatScreen() {
  const { state, dispatch } = useStore();
  const [draft, setDraft] = useState('');
  const flatRef = useRef(null);
  const friends = state.users.filter(u => u.relation === 'friend' && !state.blocked.includes(u.id));
  const send = (text, type = 'text', src = '', extra = {}) => {
    if (!text && type === 'text') return;
    const msg = { id: nid(), from: 'me', text, time: hhmm(Date.now()), status: 'sent', type, react: '', src, ...extra };
    dispatch({ type: 'ADD_CHAT_MSG', chatId: state.chatId, msg });
    setDraft(''); dispatch({ type: 'SET', payload: { replyTo: null } });
    const other = state.chatId;
    setTimeout(() => dispatch({ type: 'UPDATE_CHAT_MSG', chatId: other, msgId: msg.id, payload: { status: 'delivered' } }), 500);
    setTimeout(() => { dispatch({ type: 'UPDATE_CHAT_MSG', chatId: other, msgId: msg.id, payload: { status: 'read' } }); dispatch({ type: 'SET_TYPING', id: other, v: true }); }, 1500);
    setTimeout(() => { dispatch({ type: 'SET_TYPING', id: other, v: false }); const reply = CANNED[Math.floor(Math.random() * CANNED.length)]; dispatch({ type: 'ADD_CHAT_MSG', chatId: other, msg: { id: nid(), from: other, text: reply, time: hhmm(Date.now()), status: 'read', type: 'text', react: '', src: '' } }); if (state.tab !== 'chat' || state.chatId !== other) { dispatch({ type: 'SET_UNREAD', id: other, n: (state.unread[other] || 0) + 1 }); showToast(dispatch, `💬 ${state.users.find(u => u.id === other)?.name}: new message`); } }, 3400);
  };
  if (!state.chatId) return <View><Text style={[styles.bold, { fontSize: 20, marginBottom: 10 }]}>Chat</Text>{friends.map(u => { const msgs = state.chats[u.id] || []; const last = msgs[msgs.length - 1]; let prev = 'Say hi'; if (last) { if (last.type === 'photo') prev = '📷 Photo'; else if (last.type === 'video') prev = '🎥 Video'; else if (last.type === 'voice') prev = '🎤 Voice message'; else if (last.deleted) prev = 'Message deleted'; else prev = (last.from === 'me' ? 'You: ' : '') + last.text; } if (state.typing[u.id]) prev = 'typing…'; return <TouchableOpacity key={u.id} style={[styles.row, styles.card]} onPress={() => { dispatch({ type: 'SET', payload: { chatId: u.id, selectedMsg: null } }); dispatch({ type: 'SET_UNREAD', id: u.id, n: 0 }); }}><Avatar user={u} size={48} /><View style={{ flex: 1 }}><Text style={styles.bold}>{u.name}</Text><Text style={[styles.muted, state.typing[u.id] && { color: C.cyan }]}>{prev}</Text></View>{state.unread[u.id] ? <View style={styles.badge}><Text style={{ fontSize: 11, fontWeight: '800', color: '#000' }}>{state.unread[u.id]}</Text></View> : null}</TouchableOpacity>; })}</View>;
  const u = state.users.find(x => x.id === state.chatId); const msgs = state.chats[state.chatId] || [];
  const pickMedia = async () => {
    dispatch({ type: 'SET', payload: { sheet: 'share' } });
  };
  const doPick = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], quality: 0.8 });
    if (!res.canceled) { const a = res.assets[0]; const isV = a.type === 'video'; send(isV ? 'Video' : 'Photo', isV ? 'video' : 'photo', a.uri); dispatch({ type: 'SET', payload: { sheet: null } }); }
  };
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
    <View style={styles.topbar}><TouchableOpacity style={styles.iconBtn} onPress={() => dispatch({ type: 'SET', payload: { chatId: null, selectedMsg: null } })}><Ionicons name="chevron-back" size={20} color={C.text} /></TouchableOpacity><View style={[styles.row, { flex: 1 }]}><Avatar user={u} size={38} /><View><Text style={styles.bold}>{u.name}</Text><Text style={[styles.muted, state.typing[u.id] && { color: C.cyan }]}>{state.typing[u.id] ? 'typing…' : u.online ? 'Online' : 'Offline'}</Text></View></View><TouchableOpacity style={styles.iconBtn} onPress={() => dispatch({ type: 'SET', payload: { sheet: 'chatMore' } })}><Ionicons name="ellipsis-horizontal" size={20} color={C.text} /></TouchableOpacity></View>
    <FlatList ref={flatRef} data={msgs} keyExtractor={m => m.id} onContentSizeChange={() => flatRef.current?.scrollToEnd({ animated: true })} renderItem={({ item: m }) => {
      const isMe = m.from === 'me'; const sel = state.selectedMsg === m.id;
      let body = null;
      if (m.deleted) body = <Text style={{ fontStyle: 'italic', color: C.muted }}>Message deleted</Text>;
      else if (m.type === 'photo') body = m.src ? <View style={{ width: 200, height: 150, borderRadius: 12, overflow: 'hidden' }}><GradientMedia hue={200} style={{ flex: 1 }} /></View> : <View style={{ width: 200, height: 150, borderRadius: 12, backgroundColor: C.s2 }} />;
      else if (m.type === 'video') body = m.src ? <Video source={{ uri: m.src }} style={{ width: 200, height: 140, borderRadius: 12 }} useNativeControls /> : <View style={{ width: 200, height: 130, borderRadius: 12, backgroundColor: C.s2, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="play" size={32} color="#fff" /></View>;
      else if (m.type === 'voice') body = <View style={styles.row}><Ionicons name="play" size={18} color={isMe ? '#fff' : C.text} /><View style={[styles.row, { gap: 2 }]}>{Array.from({ length: 18 }, (_, i) => <View key={i} style={{ width: 3, height: 6 + Math.abs(Math.sin(i * 1.3)) * 14, backgroundColor: isMe ? '#fff' : C.muted, borderRadius: 99 }} />)}</View><Text style={{ color: isMe ? '#fff' : C.text }}>{m.duration || '0:07'}</Text></View>;
      else body = <Text style={{ color: isMe ? '#fff' : C.text }}>{m.text}</Text>;
      return <Pressable onLongPress={() => dispatch({ type: 'SET', payload: { selectedMsg: sel ? null : m.id } })} onPress={() => dispatch({ type: 'SET', payload: { selectedMsg: sel ? null : m.id } })} style={{ alignItems: isMe ? 'flex-end' : 'flex-start', marginBottom: 6 }}><View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleThem, sel && { borderWidth: 2, borderColor: C.cyan }]}>{m.reply ? <View style={{ borderLeftWidth: 3, borderLeftColor: C.cyan, paddingLeft: 8, marginBottom: 6 }}><Text style={styles.muted}>{m.reply}</Text></View> : null}{body}{m.react ? <View style={[styles.pill, { position: 'absolute', bottom: -10, right: 8, paddingVertical: 2, paddingHorizontal: 8 }]}><Text>{m.react}</Text></View> : null}</View><Text style={styles.muted}>{m.time}{isMe ? (m.status === 'read' ? '  ✓✓' : m.status === 'delivered' ? '  ✓✓' : '  ✓') : ''}</Text></Pressable>;
    }} />
    {state.selectedMsg ? <View style={[styles.row, { gap: 6, marginBottom: 8 }]}>{['❤️', '😂', '👍', '😮'].map(e => <Pill key={e} onPress={() => { const m = msgs.find(x => x.id === state.selectedMsg); if (m) dispatch({ type: 'UPDATE_CHAT_MSG', chatId: state.chatId, msgId: m.id, payload: { react: m.react === e ? '' : e } }); dispatch({ type: 'SET', payload: { selectedMsg: null } }); }}>{e}</Pill>)}<Pill onPress={() => { const m = msgs.find(x => x.id === state.selectedMsg); dispatch({ type: 'SET', payload: { replyTo: m?.text || '', selectedMsg: null } }); }}>Reply</Pill>{msgs.find(x => x.id === state.selectedMsg)?.from === 'me' && !msgs.find(x => x.id === state.selectedMsg)?.deleted ? <Pill variant="danger" onPress={() => { dispatch({ type: 'UPDATE_CHAT_MSG', chatId: state.chatId, msgId: state.selectedMsg, payload: { deleted: true, text: '' } }); dispatch({ type: 'SET', payload: { selectedMsg: null } }); }}>Delete</Pill> : null}<Pill onPress={() => dispatch({ type: 'SET', payload: { selectedMsg: null } })}>Close</Pill></View> : null}
    {state.replyTo ? <View style={[styles.card, { flexDirection: 'row', justifyContent: 'space-between' }]}><Text>Replying to message: {state.replyTo}</Text><TouchableOpacity onPress={() => dispatch({ type: 'SET', payload: { replyTo: null } })}><Ionicons name="close" size={18} color={C.text} /></TouchableOpacity></View> : null}
    <View style={[styles.row, { gap: 8 }]}><TouchableOpacity style={styles.iconBtn} onPress={pickMedia}><Ionicons name="image" size={20} color={C.text} /></TouchableOpacity><TextInput style={[styles.input, { flex: 1 }]} placeholder="Message" placeholderTextColor={C.muted} value={draft} onChangeText={setDraft} onSubmitEditing={() => send(draft)} /><TouchableOpacity style={[styles.iconBtn, { backgroundColor: C.pink }]} onPress={() => { const secs = 7; send('', 'voice', '', { duration: '0:0' + secs }); }}><Ionicons name="mic" size={20} color="#fff" /></TouchableOpacity><TouchableOpacity style={[styles.iconBtn, { backgroundColor: '#fff' }]} onPress={() => send(draft)}><Ionicons name="send" size={20} color="#000" /></TouchableOpacity></View>
    {state.sheet === 'share' ? <Sheet title="Share" onClose={() => dispatch({ type: 'SET', payload: { sheet: null } })}><Pill variant="primary" style={{ width: '100%', alignItems: 'center', paddingVertical: 12 }} onPress={doPick}>Photo or video from your device</Pill><Pill style={{ width: '100%', alignItems: 'center', marginTop: 8 }} onPress={() => { send('Photo', 'photo', ''); dispatch({ type: 'SET', payload: { sheet: null } }); }}>Quick photo</Pill><Pill style={{ width: '100%', alignItems: 'center', marginTop: 8 }} onPress={() => { send('Video', 'video', ''); dispatch({ type: 'SET', payload: { sheet: null } }); }}>Quick video</Pill></Sheet> : null}
  </KeyboardAvoidingView>;
                                                 }

// ============ FRIENDS ============
function FriendsScreen() {
  const { state, dispatch } = useStore();
  const friends = state.users.filter(u => u.relation === 'friend' && !state.blocked.includes(u.id));
  const reqIn = state.users.filter(u => u.relation === 'incoming' && !state.blocked.includes(u.id));
  const reqOut = state.users.filter(u => u.relation === 'outgoing' && !state.blocked.includes(u.id));
  const openProfile = (id) => dispatch({ type: 'SET', payload: { profileSheetFor: id } });
  return <View><View style={styles.topbar}><TouchableOpacity style={styles.iconBtn} onPress={() => dispatch({ type: 'SET_SCREEN', screen: 'home' })}><Ionicons name="chevron-back" size={20} color={C.text} /></TouchableOpacity><Text style={styles.bold}>Friends</Text><View style={{ width: 38 }} /></View>
    <View style={styles.seg}>{['Friends', 'Requests', 'Find'].map(s => <TouchableOpacity key={s} style={[styles.segBtn, state.friendsSeg === s && styles.segBtnOn]} onPress={() => dispatch({ type: 'SET', payload: { friendsSeg: s } })}><Text style={styles.segText}>{s === 'Friends' ? `Friends ${friends.length}` : s === 'Requests' ? `Requests ${reqIn.length + reqOut.length}` : 'Find'}</Text></TouchableOpacity>)}</View>
    {state.friendsSeg === 'Friends' ? <View><TextInput style={styles.input} placeholder="Search friends" placeholderTextColor={C.muted} value={state.friendsQ} onChangeText={v => dispatch({ type: 'SET', payload: { friendsQ: v } })} />{friends.filter(u => u.name.toLowerCase().includes(state.friendsQ.toLowerCase()) || u.handle.toLowerCase().includes(state.friendsQ.toLowerCase())).map(u => <View key={u.id} style={[styles.rowBetween, styles.card]}><TouchableOpacity style={styles.row} onPress={() => openProfile(u.id)}><Avatar user={u} size={44} /><View><Text style={styles.bold}>{u.name}</Text><Text style={styles.muted}>@{u.handle}</Text></View></TouchableOpacity><View style={styles.row}><Pill onPress={() => { dispatch({ type: 'SET', payload: { tab: 'chat', screen: 'home', chatId: u.id } }); dispatch({ type: 'SET_UNREAD', id: u.id, n: 0 }); }}>Message</Pill><Pill variant="danger" onPress={() => dispatch({ type: 'SET', payload: { sheet: 'remove', profileSheetFor: u.id } })}>Remove</Pill></View></View>)}</View> : null}
    {state.friendsSeg === 'Requests' ? <View><Text style={styles.bold}>Received</Text>{reqIn.length ? reqIn.map(u => <View key={u.id} style={[styles.rowBetween, styles.card]}><View style={styles.row}><Avatar user={u} size={44} /><Text style={styles.bold}>{u.name}</Text></View><View style={styles.row}><Pill variant="primary" onPress={() => { dispatch({ type: 'SET_RELATION', id: u.id, relation: 'friend' }); showToast(dispatch, `You and ${u.name.split(' ')[0]} are friends`); }}>Accept</Pill><Pill onPress={() => dispatch({ type: 'SET_RELATION', id: u.id, relation: 'none' })}>Reject</Pill></View></View>) : <Text style={styles.muted}>No new requests</Text>}<Text style={[styles.bold, { marginTop: 12 }]}>Sent</Text>{reqOut.length ? reqOut.map(u => <View key={u.id} style={[styles.rowBetween, styles.card]}><View style={styles.row}><Avatar user={u} size={44} /><Text style={styles.bold}>{u.name}</Text><Text style={styles.muted}>Pending</Text></View><Pill onPress={() => { dispatch({ type: 'SET_RELATION', id: u.id, relation: 'none' }); showToast(dispatch, 'Request cancelled'); }}>Cancel</Pill></View>) : <Text style={styles.muted}>No sent requests</Text>}</View> : null}
    {state.friendsSeg === 'Find' ? <View><TextInput style={styles.input} placeholder="Search people" placeholderTextColor={C.muted} value={state.findQ} onChangeText={v => dispatch({ type: 'SET', payload: { findQ: v } })} /><Text style={styles.bold}>Suggested for you</Text>{state.users.filter(u => u.relation !== 'friend' && !state.blocked.includes(u.id) && (u.name.toLowerCase().includes(state.findQ.toLowerCase()) || u.handle.toLowerCase().includes(state.findQ.toLowerCase()))).map(u => <View key={u.id} style={[styles.rowBetween, styles.card]}><TouchableOpacity style={styles.row} onPress={() => openProfile(u.id)}><Avatar user={u} size={44} /><View><Text style={styles.bold}>{u.name}</Text><Text style={styles.muted}>@{u.handle} · {u.bio}</Text></View></TouchableOpacity>{u.relation === 'outgoing' ? <Pill onPress={() => dispatch({ type: 'SET_RELATION', id: u.id, relation: 'none' })}>Cancel</Pill> : u.relation === 'incoming' ? <Pill variant="primary" onPress={() => dispatch({ type: 'SET_RELATION', id: u.id, relation: 'friend' })}>Accept</Pill> : <Pill variant="primary" onPress={() => { dispatch({ type: 'SET_RELATION', id: u.id, relation: 'outgoing' }); showToast(dispatch, 'Friend request sent'); }}>Add</Pill>}</View>)}</View> : null}
  </View>;
}

// ============ PROFILE ============
function ProfileScreen() {
  const { state, dispatch } = useStore();
  const myPosts = state.posts.filter(p => p.userId === 'me');
  const photos = myPosts.filter(p => p.kind === 'photo'); const clips = myPosts.filter(p => p.kind === 'clip'); const stories = myPosts.filter(p => p.kind === 'story');
  const grid = state.profileSeg === 'Photos' ? photos : state.profileSeg === 'Clips' ? clips : stories;
  return <View>
    <View style={styles.topbar}><Text style={styles.bold}>Profile</Text><TouchableOpacity style={styles.iconBtn} onPress={() => dispatch({ type: 'SET', payload: { sheet: 'settings' } })}><Ionicons name="settings" size={20} color={C.text} /></TouchableOpacity></View>
    <View style={{ alignItems: 'center' }}><Avatar user={state.me} size={88} /><Text style={[styles.bold, { fontSize: 22, marginTop: 8 }]}>{state.me.name}</Text><Text style={styles.muted}>@{state.me.handle} · {state.isPublic ? 'Public' : 'Private'} profile</Text><Text style={{ textAlign: 'center', marginTop: 6 }}>{state.me.bio}</Text><Text style={[styles.bold, { marginTop: 8 }]}>{state.users.filter(u => u.relation === 'friend').length} Friends · {photos.length} Photos · {clips.length} Clips</Text><View style={[styles.row, { marginTop: 10 }]}><Pill onPress={() => dispatch({ type: 'SET', payload: { sheet: 'editProfile' } })}>Edit profile</Pill><Pill variant="primary" onPress={() => dispatch({ type: 'SET', payload: { screen: 'recap', recapMode: 'overview', recapDate: dayKey(Date.now()) } })}>Daily Recap</Pill></View></View>
    <View style={[styles.seg, { marginTop: 14 }]}>{['Photos', 'Clips', 'Story archive'].map(s => <TouchableOpacity key={s} style={[styles.segBtn, state.profileSeg === s && styles.segBtnOn]} onPress={() => dispatch({ type: 'SET', payload: { profileSeg: s } })}><Text style={styles.segText}>{s === 'Photos' ? 'REAL Photos' : s}</Text></TouchableOpacity>)}</View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 3, marginTop: 10 }}>{grid.map(p => <View key={p.id} style={{ width: (W - 28 - 6) / 3, aspectRatio: p.kind === 'clip' ? 9 / 14 : 1, borderRadius: 10, overflow: 'hidden', position: 'relative' }}><GradientMedia hue={p.hue} style={{ flex: 1 }}>{p.kind === 'clip' ? <View style={styles.playCenter}><Ionicons name="play" size={28} color="#fff" /></View> : null}</GradientMedia><Text style={{ position: 'absolute', bottom: 4, left: 6, color: '#fff', fontSize: 11 }}>{timeAgo(p.createdAt)}</Text>{p.kind === 'story' ? <Text style={{ position: 'absolute', top: 4, right: 6, color: '#fff', fontSize: 11 }}>{Date.now() - p.createdAt < 86400000 ? 'Active' : Math.floor((Date.now() - p.createdAt) / 86400000) + 'd ago'}</Text> : null}</View>)}</View>
  </View>;
}
function SettingsSheet() {
  const { state, dispatch } = useStore();
  const blockedUsers = state.blocked.map(id => state.users.find(u => u.id === id)).filter(Boolean);
  const updateTime = (k, field, v) => { const next = { ...state.settings[k], [field]: v }; if (next.to > next.from) next.alert = randAlert(next.from, next.to); dispatch({ type: 'SET_SETTING', k, payload: next }); scheduleNotifs(state, dispatch, next, k); };
  return <Sheet title="Settings" onClose={() => dispatch({ type: 'SET', payload: { sheet: null } })}>
    <View style={[styles.rowBetween, styles.card]}><View><Text style={styles.bold}>Public profile</Text><Text style={styles.muted}>Anyone can see your REALs and find you in Explore</Text></View><Switch value={state.isPublic} onValueChange={v => dispatch({ type: 'SET', payload: { isPublic: v } })} /></View>
    <Text style={[styles.bold, { marginVertical: 8 }]}>Daily notifications</Text>
    {['photo', 'clip', 'story'].map(k => { const s = state.settings[k]; return <View key={k} style={styles.card}><View style={styles.rowBetween}><Text style={[styles.bold, { color: TYPE_COLOR[k] }]}>{TYPE_LABEL[k]}</Text><Switch value={s.enabled} onValueChange={v => { dispatch({ type: 'SET_SETTING', k, payload: { enabled: v } }); scheduleNotifs(state, dispatch, { ...s, enabled: v }, k); }} trackColor={{ true: TYPE_COLOR[k] }} /></View><Text style={styles.muted}>Today's random alert: {s.alert}</Text><View style={[styles.row, { marginTop: 8, gap: 8 }]}><TextInput style={[styles.input, { flex: 1 }]} value={s.from} onChangeText={v => updateTime(k, 'from', v)} /><TextInput style={[styles.input, { flex: 1 }]} value={s.to} onChangeText={v => updateTime(k, 'to', v)} /></View><Pill style={{ marginTop: 8, alignItems: 'center' }} onPress={() => { dispatch({ type: 'SET', payload: { sheet: null } }); showToast(dispatch, `🔔 ${TYPE_LABEL[k]} — tap to open camera`, k); }}>Test</Pill></View>; })}
    <View style={[styles.rowBetween, styles.card]}><View><Text style={styles.bold}>Allow late posting</Text><Text style={styles.muted}>Post after you miss a daily alert</Text></View><Switch value={state.lateAllowed} onValueChange={v => dispatch({ type: 'SET', payload: { lateAllowed: v } })} /></View>
    <TouchableOpacity style={[styles.rowBetween, styles.card]} onPress={() => dispatch({ type: 'SET', payload: { sheet: 'blocked' } })}><Text style={styles.bold}>Blocked accounts</Text><Text style={styles.muted}>{blockedUsers.length} blocked ›</Text></TouchableOpacity>
    <Pill variant="danger" style={{ width: '100%', alignItems: 'center', paddingVertical: 13 }} onPress={() => { dispatch({ type: 'SET', payload: { sheet: null, screen: 'logout' } }); }}>Log out</Pill>
  </Sheet>;
}
async function scheduleNotifs(state, dispatch, nextSetting, key) {
  try { const { status } = await Notifications.getPermissionsAsync(); if (status !== 'granted') { const r = await Notifications.requestPermissionsAsync(); if (r.status !== 'granted') return; } await Notifications.cancelAllScheduledNotificationsAsync(); for (const k of ['photo', 'clip', 'story']) { const s = k === key ? nextSetting : state.settings[k]; if (!s.enabled) continue; const [hh, mm] = s.alert.split(':').map(Number); const d = new Date(); d.setHours(hh, mm, 0, 0); if (d < new Date()) d.setDate(d.getDate() + 1); await Notifications.scheduleNotificationAsync({ content: { title: TYPE_LABEL[k], body: 'Tap to open camera', data: { type: k } }, trigger: { date: d } }); } } catch {}
}

// ============ RECAP ============
function RecapScreen() {
  const { state, dispatch } = useStore();
  const dk = state.recapDate; const moments = state.posts.filter(p => p.userId === 'me' && dayKey(p.createdAt) === dk && !state.hiddenRecap.includes(p.id)).sort((a, b) => a.createdAt - b.createdAt);
  const allMoments = state.posts.filter(p => p.userId === 'me' && dayKey(p.createdAt) === dk);
  const isDeleted = !!state.deletedRecap[dk] && state.deletedRecap[dk] === allMoments.length;
  const d = new Date(dk + 'T12:00:00'); const weekday = d.toLocaleDateString('en-US', { weekday: 'long' }); const label = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  if (state.recapMode === 'timeline') return <View><View style={styles.topbar}><TouchableOpacity style={styles.iconBtn} onPress={() => dispatch({ type: 'SET', payload: { recapMode: 'overview' } })}><Ionicons name="chevron-back" size={20} color={C.text} /></TouchableOpacity><View><Text style={styles.bold}>Timeline</Text><Text style={styles.muted}>{weekday}, {label} · {moments.length} moments, oldest first</Text></View><View style={{ width: 38 }} /></View><View style={{ borderLeftWidth: 2, borderLeftColor: C.border, marginLeft: 8, paddingLeft: 16 }}>{moments.map(m => <View key={m.id} style={{ marginBottom: 18, position: 'relative' }}><View style={{ position: 'absolute', left: -23, top: 4, width: 12, height: 12, borderRadius: 6, backgroundColor: TYPE_COLOR[m.kind] }} /><Text style={styles.muted}>{hhmm(m.createdAt)}</Text><TouchableOpacity onPress={() => dispatch({ type: 'SET', payload: { momentSheetFor: m.id } })}><View style={[styles.media, { aspectRatio: 4 / 3, marginTop: 6 }]}><GradientMedia hue={m.hue} style={StyleSheet.absoluteFill}>{m.kind !== 'photo' ? <View style={styles.playCenter}><Ionicons name="play" size={40} color="#fff" /></View> : null}{m.kind === 'photo' ? <View style={styles.inset}><GradientMedia hue={(m.hue + 140) % 360} style={StyleSheet.absoluteFill} /></View> : null}</GradientMedia><View style={[styles.tag, { backgroundColor: TYPE_COLOR[m.kind] }]}><Text style={styles.tagText}>{m.kind.toUpperCase()}</Text></View></View></TouchableOpacity><Text>{m.late ? 'Late · ' : ''}{m.caption || m.kind}</Text></View>)}</View></View>;
  const days = [...new Set(state.posts.filter(p => p.userId === 'me').map(p => dayKey(p.createdAt)))].sort().reverse().filter(dd => { const ms = state.posts.filter(p => p.userId === 'me' && dayKey(p.createdAt) === dd && !state.hiddenRecap.includes(p.id)); const del = state.deletedRecap[dd]; return ms.length > 0 && !(del && del === state.posts.filter(p => p.userId === 'me' && dayKey(p.createdAt) === dd).length); });
  const dayRow = (dd) => { const ms = state.posts.filter(p => p.userId === 'me' && dayKey(p.createdAt) === dd && !state.hiddenRecap.includes(p.id)); const dt = new Date(dd + 'T12:00:00'); const today = dayKey(Date.now()); const yest = dayKey(Date.now() - 86400000); const lbl = dd === today ? 'Today' : dd === yest ? 'Yesterday' : dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); return <TouchableOpacity key={dd} style={[styles.card, styles.row, dd === dk && { borderColor: '#fff', borderWidth: 1 }]} onPress={() => dispatch({ type: 'SET', payload: { recapDate: dd, recapMode: 'overview' } })}><View style={styles.row}>{ms.slice(0, 3).map((m, i) => <View key={m.id} style={{ width: 34, height: 34, borderRadius: 17, overflow: 'hidden', marginLeft: i ? -10 : 0, borderWidth: 2, borderColor: C.s1 }}><GradientMedia hue={m.hue} style={{ flex: 1 }} /></View>)}</View><View style={{ flex: 1 }}><Text style={styles.bold}>{lbl}</Text><Text style={styles.muted}>{ms.length} moments · {ms.filter(m => m.kind === 'photo').length} photos · {ms.filter(m => m.kind === 'clip').length} clips · {ms.filter(m => m.kind === 'story').length} stories</Text></View><Text>›</Text></TouchableOpacity>; };
  let archive = null;
  if (state.recapSeg === 'Days') { const today = dayKey(Date.now()); const yest = dayKey(Date.now() - 86400000); archive = <View><Text style={styles.bold}>Today / Yesterday</Text>{days.filter(dd => dd === today || dd === yest).map(dayRow)}<Text style={[styles.bold, { marginTop: 10 }]}>Previous days</Text>{days.filter(dd => dd !== today && dd !== yest).map(dayRow)}</View>; }
  else if (state.recapSeg === 'Weeks') { const groups = {}; days.forEach(dd => { const dt = new Date(dd + 'T12:00:00'); const mon = new Date(dt); mon.setDate(dt.getDate() - ((dt.getDay() + 6) % 7)); const k = dayKey(mon); (groups[k] = groups[k] || []).push(dd); }); archive = <View>{Object.keys(groups).map(k => <View key={k}><Text style={styles.bold}>{k === dayKey(new Date(new Date().setDate(new Date().getDate() - ((new Date().getDay() + 6) % 7)))) ? 'This week' : 'Week of ' + new Date(k + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</Text>{groups[k].map(dayRow)}</View>)}</View>; }
  else { const months = [...new Set(days.map(dd => dd.slice(0, 7)))]; archive = <View>{months.map(m => <View key={m}><Text style={styles.bold}>{new Date(m + '-02').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</Text>{days.filter(dd => dd.startsWith(m)).map(dayRow)}</View>)}</View>; }
  return <View>
    <View style={styles.topbar}><TouchableOpacity style={styles.iconBtn} onPress={() => dispatch({ type: 'SET', payload: { screen: 'home' } })}><Ionicons name="chevron-back" size={20} color={C.text} /></TouchableOpacity><Text style={styles.bold}>Daily Recap</Text><View style={{ width: 38 }} /></View>
    {isDeleted ? <View style={styles.card}><Text>This recap was deleted. New moments will bring it back.</Text></View> : moments.length === 0 ? <View style={styles.card}><Text>No moments shared on this day.</Text>{dk === dayKey(Date.now()) ? <Pill variant="primary" style={{ marginTop: 10, alignItems: 'center' }} onPress={() => dispatch({ type: 'SET', payload: { tab: 'capture', screen: 'home', captureMode: 'photo' } })}>Capture a REAL</Pill> : null}</View> : <View style={[styles.card, { borderRadius: 24 }]}><View style={styles.row}><Avatar user={state.me} size={48} /><View><Text style={{ fontWeight: '800', fontSize: 18 }}>{weekday}</Text><Text style={styles.muted}>{label} · {state.me.name}</Text></View></View>
      <View style={{ flexDirection: 'row', gap: 4, aspectRatio: 4 / 3, marginTop: 12, borderRadius: 18, overflow: 'hidden' }}>{moments.length === 1 ? <View style={{ flex: 1 }}><GradientMedia hue={moments[0].hue} style={{ flex: 1 }} /></View> : moments.length === 2 ? moments.map(m => <View key={m.id} style={{ flex: 1 }}><GradientMedia hue={m.hue} style={{ flex: 1 }} /></View>) : <><View style={{ flex: 1.6 }}><GradientMedia hue={moments[0].hue} style={{ flex: 1 }} /></View><View style={{ flex: 1, gap: 4 }}>{moments.slice(1, 3).map((m, i) => <View key={m.id} style={{ flex: 1 }}><GradientMedia hue={m.hue} style={{ flex: 1 }}>{i === 1 && moments.length > 3 ? <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.5)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontWeight: '800' }}>+{moments.length - 3}</Text></View> : null}</GradientMedia></View>)}</View></>}<View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 4, backgroundColor: TYPE_COLOR[moments[0].kind] }} /></View>
      <View style={[styles.row, { gap: 12, marginTop: 12 }]}><Text style={{ color: '#fff', fontWeight: '700' }}>{moments.length} moment{moments.length > 1 ? 's' : ''}</Text><Text style={{ color: C.amber }}>{moments.filter(m => m.kind === 'photo').length} Photo{moments.filter(m => m.kind === 'photo').length !== 1 ? 's' : ''}</Text><Text style={{ color: C.pink }}>{moments.filter(m => m.kind === 'clip').length} Clip{moments.filter(m => m.kind === 'clip').length !== 1 ? 's' : ''}</Text><Text style={{ color: C.cyan }}>{moments.filter(m => m.kind === 'story').length} Stor{moments.filter(m => m.kind === 'story').length !== 1 ? 'ies' : 'y'}</Text></View>
      <Pill variant="primary" style={{ width: '100%', alignItems: 'center', marginTop: 12, paddingVertical: 12 }} onPress={() => dispatch({ type: 'SET', payload: { recapMode: 'timeline' } })}>View full recap</Pill>
      <Text style={[styles.muted, { marginTop: 12 }]}>Who can see this recap</Text><View style={[styles.row, { gap: 6 }]}>{['Private', 'Friends', 'Public'].map(v => <Chip key={v} label={v} active={state.recapVis === v.toLowerCase()} onPress={() => { dispatch({ type: 'SET', payload: { recapVis: v.toLowerCase() } }); showToast(dispatch, 'Recap visibility: ' + v.toLowerCase()); }} />)}</View>
      <View style={[styles.row, { marginTop: 12, gap: 8 }]}>{state.hiddenRecap.length ? <Pill onPress={() => dispatch({ type: 'RESTORE_HIDDEN' })}>Restore {state.hiddenRecap.length} hidden</Pill> : null}<Pill variant="danger" onPress={() => dispatch({ type: 'DELETE_RECAP', date: dk, count: allMoments.length })}>Delete recap</Pill></View></View>}
    <Text style={[styles.bold, { marginTop: 14 }]}>Archive</Text>
    <View style={[styles.seg, { marginVertical: 8 }]}>{['Days', 'Weeks', 'Months'].map(s => <TouchableOpacity key={s} style={[styles.segBtn, state.recapSeg === s && styles.segBtnOn]} onPress={() => dispatch({ type: 'SET', payload: { recapSeg: s } })}><Text style={styles.segText}>{s}</Text></TouchableOpacity>)}</View>
    <TextInput style={styles.input} placeholder="Jump to date YYYY-MM-DD" placeholderTextColor={C.muted} value={dk} onChangeText={v => { if (/^\d{4}-\d{2}-\d{2}$/.test(v)) dispatch({ type: 'SET', payload: { recapDate: v, recapMode: 'overview' } }); }} />
    {days.length ? archive : <Text style={styles.muted}>No past recaps yet</Text>}
  </View>;
}

// ============ SHEETS ============
function GlobalSheets() {
  const { state, dispatch } = useStore();
  if (state.sheet === 'settings') return <SettingsSheet />;
  if (state.sheet === 'editProfile') return <Sheet title="Edit profile" onClose={() => dispatch({ type: 'SET', payload: { sheet: null } })}><TextInput style={styles.input} value={state.me.name} onChangeText={v => dispatch({ type: 'UPDATE_ME', payload: { name: v } })} /><TextInput style={[styles.input, { marginTop: 8 }]} value={state.me.handle} onChangeText={v => dispatch({ type: 'UPDATE_ME', payload: { handle: v } })} /><TextInput style={[styles.input, { marginTop: 8, minHeight: 70 }]} multiline value={state.me.bio} onChangeText={v => dispatch({ type: 'UPDATE_ME', payload: { bio: v } })} /><Pill variant="primary" style={{ width: '100%', alignItems: 'center', marginTop: 10, paddingVertical: 12 }} onPress={() => { dispatch({ type: 'SET', payload: { sheet: null } }); showToast(dispatch, 'Profile updated'); }}>Save changes</Pill></Sheet>;
  if (state.sheet === 'blocked') { const list = state.blocked.map(id => state.users.find(u => u.id === id)).filter(Boolean); return <Sheet title="Blocked accounts" onClose={() => dispatch({ type: 'SET', payload: { sheet: 'settings' } })}>{list.length ? list.map(u => <View key={u.id} style={[styles.rowBetween, styles.card]}><View style={styles.row}><Avatar user={u} size={40} /><Text style={styles.bold}>{u.name}</Text></View><Pill onPress={() => dispatch({ type: 'UNBLOCK', id: u.id })}>Unblock</Pill></View>) : <Text style={styles.muted}>You haven't blocked anyone</Text>}</Sheet>; }
  if (state.sheet === 'remove' && state.profileSheetFor) { const u = state.users.find(x => x.id === state.profileSheetFor); return <Sheet title={`Remove ${u.name.split(' ')[0]}?`} onClose={() => dispatch({ type: 'SET', payload: { sheet: null } })}><Text style={styles.muted}>You'll stop seeing each other's REALs and chat.</Text><View style={[styles.row, { marginTop: 12 }]}><Pill style={{ flex: 1, alignItems: 'center' }} onPress={() => dispatch({ type: 'SET', payload: { sheet: null } })}>Keep</Pill><Pill variant="danger" style={{ flex: 1, alignItems: 'center' }} onPress={() => { dispatch({ type: 'SET_RELATION', id: u.id, relation: 'none' }); dispatch({ type: 'SET', payload: { sheet: null } }); showToast(dispatch, 'Friend removed'); }}>Remove</Pill></View></Sheet>; }
  if (state.sheet === 'chatMore' && state.chatId) { const u = state.users.find(x => x.id === state.chatId); return <Sheet title={u.name} onClose={() => dispatch({ type: 'SET', payload: { sheet: null } })}><Pill variant="danger" style={{ width: '100%', alignItems: 'center', paddingVertical: 12 }} onPress={() => { dispatch({ type: 'BLOCK', id: u.id }); dispatch({ type: 'SET', payload: { sheet: null, tab: 'chat' } }); showToast(dispatch, `${u.name} blocked`); }}>Block {u.name.split(' ')[0]}</Pill><Text style={styles.muted}>They can't message you or see your REALs.</Text><Text style={[styles.bold, { marginTop: 12 }]}>Report for</Text>{['Spam', 'Harassment', 'Inappropriate content', 'Fake account'].map(r => <Pill key={r} style={{ width: '100%', alignItems: 'center', marginTop: 6 }} onPress={() => { dispatch({ type: 'SET', payload: { sheet: null } }); showToast(dispatch, 'Report sent. Thanks for keeping REAL safe'); }}>Report - {r}</Pill>)}</Sheet>; }
  if (state.sheet === 'shareClip' && state.commentsFor) { const p = state.posts.find(x => x.id === state.commentsFor); return <Sheet title="Share Clip" onClose={() => dispatch({ type: 'SET', payload: { sheet: null } })}>{state.users.filter(u => u.relation === 'friend').map(u => <View key={u.id} style={[styles.rowBetween, styles.card]}><View style={styles.row}><Avatar user={u} size={40} /><Text style={styles.bold}>{u.name}</Text></View><Pill variant="primary" onPress={() => { dispatch({ type: 'ADD_CHAT_MSG', chatId: u.id, msg: { id: nid(), from: 'me', text: `🎬 Shared a Clip from @${state.users.find(x => x.id === p.userId)?.handle || state.me.handle}: ${p.caption}`, time: hhmm(Date.now()), status: 'sent', type: 'text', react: '', src: '' } }); dispatch({ type: 'SET', payload: { sheet: null } }); showToast(dispatch, `Clip sent to ${u.name.split(' ')[0]}`); }}>Send</Pill></View>)}</Sheet>; }
  if (state.sheet === 'viewers' && state.commentsFor) { const p = state.posts.find(x => x.id === state.commentsFor); return <Sheet title={`Viewed by ${p.viewers.length}`} onClose={() => dispatch({ type: 'SET', payload: { sheet: null } })}>{p.viewers.map(v => { const u = state.users.find(x => x.id === v.userId); return <View key={v.userId} style={[styles.row, styles.card]}><Avatar user={u} size={40} /><View><Text style={styles.bold}>{u.name}</Text><Text style={styles.muted}>{timeAgo(v.at)}</Text></View></View>; })}</Sheet>; }
  if (state.commentsFor) { const p = state.posts.find(x => x.id === state.commentsFor); const [txt, setTxt] = useState(''); return <Sheet title="Comments" onClose={() => dispatch({ type: 'SET', payload: { commentsFor: null } })}>{p.comments.length ? p.comments.map(c => { const u = c.userId === 'me' ? state.me : state.users.find(x => x.id === c.userId); return <View key={c.id} style={[styles.row, { marginBottom: 10 }]}><Avatar user={u} size={34} /><View><Text style={styles.bold}>{u.name}</Text><Text>{c.text}</Text></View></View>; }) : <Text style={styles.muted}>No comments yet</Text>}<View style={[styles.row, { marginTop: 10 }]}><TextInput style={[styles.input, { flex: 1 }]} placeholder="Add comment" placeholderTextColor={C.muted} value={txt} onChangeText={setTxt} /><Pill variant="primary" onPress={() => { if (!txt.trim()) return; dispatch({ type: 'ADD_COMMENT', postId: p.id, comment: { id: nid(), userId: 'me', text: txt.trim(), at: Date.now() } }); setTxt(''); }}>Post</Pill></View></Sheet>; }
  if (state.profileSheetFor) { const u = state.users.find(x => x.id === state.profileSheetFor); const uposts = state.posts.filter(p => p.userId === u.id); const frCount = state.users.filter(x => x.relation === 'friend').length; return <Sheet title={u.name} onClose={() => dispatch({ type: 'SET', payload: { profileSheetFor: null } })}><View style={{ alignItems: 'center' }}><Avatar user={u} size={88} /><Text style={[styles.bold, { fontSize: 20 }]}>{u.name}</Text><Text style={styles.muted}>@{u.handle} · {u.isPublic ? 'Public' : 'Private'}</Text><Text>{u.bio}</Text><Text style={[styles.bold, { marginTop: 8 }]}>{frCount} Friends · {uposts.length} REALs</Text></View>{u.relation === 'friend' ? <View style={[styles.row, { marginTop: 10 }]}><Pill style={{ flex: 1, alignItems: 'center' }} onPress={() => { dispatch({ type: 'SET', payload: { profileSheetFor: null, tab: 'chat', chatId: u.id } }); }}>Message</Pill><Pill variant="danger" style={{ flex: 1, alignItems: 'center' }} onPress={() => dispatch({ type: 'SET', payload: { sheet: 'remove' } })}>Remove</Pill></View> : u.relation === 'none' ? <Pill variant="primary" style={{ width: '100%', alignItems: 'center', marginTop: 10 }} onPress={() => { dispatch({ type: 'SET_RELATION', id: u.id, relation: 'outgoing' }); showToast(dispatch, 'Friend request sent'); }}>Add friend</Pill> : u.relation === 'outgoing' ? <Pill style={{ width: '100%', alignItems: 'center', marginTop: 10 }} onPress={() => dispatch({ type: 'SET_RELATION', id: u.id, relation: 'none' })}>Cancel request</Pill> : <Pill variant="primary" style={{ width: '100%', alignItems: 'center', marginTop: 10 }} onPress={() => dispatch({ type: 'SET_RELATION', id: u.id, relation: 'friend' })}>Accept</Pill>}{!u.isPublic && u.relation !== 'friend' ? <View style={{ alignItems: 'center', marginTop: 14 }}><Ionicons name="lock-closed" size={28} color={C.muted} /><Text style={styles.muted}>This profile is private. Add {u.name.split(' ')[0]} to see their REALs.</Text></View> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 3, marginTop: 12 }}>{uposts.filter(p => p.kind !== 'story').map(p => <View key={p.id} style={{ width: (W - 32 - 6) / 3, aspectRatio: p.kind === 'clip' ? 9 / 14 : 1, borderRadius: 10, overflow: 'hidden' }}><GradientMedia hue={p.hue} style={{ flex: 1 }}>{p.kind === 'clip' ? <View style={styles.playCenter}><Ionicons name="play" size={24} color="#fff" /></View> : null}</GradientMedia><Text style={{ position: 'absolute', bottom: 4, left: 6, color: '#fff', fontSize: 11 }}>{timeAgo(p.createdAt)}</Text></View>)}</View>}</Sheet>; }
  if (state.momentSheetFor) { const m = state.posts.find(x => x.id === state.momentSheetFor); const live = Date.now() - m.createdAt < 86400000; return <Sheet title={`${m.kind.toUpperCase()} · ${hhmm(m.createdAt)}`} onClose={() => dispatch({ type: 'SET', payload: { momentSheetFor: null } })}>{m.kind === 'story' ? <View><View style={[styles.media, styles.mediaPhoto]}><GradientMedia hue={m.hue} style={StyleSheet.absoluteFill} /></View><Text>{live ? `Story is live for ${Math.max(0, Math.ceil((86400000 - (Date.now() - m.createdAt)) / 3600000))}h more` : 'Story expired after 24h. Kept in your recap.'}</Text>{live ? <Pill variant="primary" style={{ width: '100%', alignItems: 'center', marginTop: 10 }} onPress={() => { dispatch({ type: 'SET', payload: { momentSheetFor: null, storyViewer: { list: state.posts.filter(p => p.kind === 'story' && p.userId === 'me').sort((a, b) => a.createdAt - b.createdAt), idx: 0 } } }); }}>Watch story</Pill> : null}</View> : <MemoPostCard post={m} onOpenProfile={(id) => { dispatch({ type: 'SET', payload: { momentSheetFor: null } }); if (id !== 'me') dispatch({ type: 'SET', payload: { profileSheetFor: id } }); }} />}<Pill variant="danger" style={{ width: '100%', alignItems: 'center', marginTop: 10 }} onPress={() => { dispatch({ type: 'HIDE_MOMENT', id: m.id }); dispatch({ type: 'SET', payload: { momentSheetFor: null } }); showToast(dispatch, 'Hidden from recap'); }}>Hide from recap</Pill></Sheet>; }
  return null;
}

// ============ ROOT ============
function AppInner() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const insets = useSafeAreaInsets();
  const [fontsLoaded] = useFonts({ BricolageGrotesque_400Regular, BricolageGrotesque_600SemiBold, BricolageGrotesque_800ExtraBold });
  useEffect(() => { (async () => { try { const saved = await AsyncStorage.getItem('real_settings'); if (saved) { const j = JSON.parse(saved); dispatch({ type: 'SET', payload: { settings: j.settings || state.settings, lateAllowed: j.lateAllowed ?? true, isPublic: j.isPublic ?? true } }); } } catch {} })(); }, []);
  useEffect(() => { AsyncStorage.setItem('real_settings', JSON.stringify({ settings: state.settings, lateAllowed: state.lateAllowed, isPublic: state.isPublic })).catch(() => {}); }, [state.settings, state.lateAllowed, state.isPublic]);
  useEffect(() => { const sub = Notifications.addNotificationResponseReceivedListener(r => { const t = r.notification.request.content.data?.type; if (t) dispatch({ type: 'SET', payload: { tab: 'capture', screen: 'home', captureMode: t } }); }); return () => sub.remove(); }, []);
  useEffect(() => { const t = setTimeout(() => { const fired = ['photo', 'clip', 'story'].find(k => statusOf(state, k).state === 'fired'); if (fired) showToast(dispatch, `🔔 ${TYPE_LABEL[fired]} — tap to open camera`, fired); }, 1500); return () => clearTimeout(t); }, []);
  useEffect(() => { (async () => { const { status } = await Notifications.getPermissionsAsync(); if (status !== 'granted') await Notifications.requestPermissionsAsync(); })(); }, []);
  const chatUnread = Object.values(state.unread).reduce((a, b) => a + b, 0);
  const reqCount = state.users.filter(u => u.relation === 'incoming' && !state.blocked.includes(u.id)).length;
  const fontFam = fontsLoaded ? 'BricolageGrotesque_800ExtraBold' : undefined;
  const renderContent = () => {
    if (state.screen === 'logout') return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}><Text style={[styles.logo, { fontSize: 54 }]}>REAL<Text style={{ color: C.amber }}>.</Text></Text><Text style={styles.muted}>Three moments a day. No filters.</Text><Pill variant="primary" style={{ width: '100%', alignItems: 'center', marginTop: 20, paddingVertical: 14 }} onPress={() => dispatch({ type: 'SET', payload: { screen: 'home', tab: 'home' } })}>Log in as Alex Rivera</Pill></View>;
    if (state.screen === 'friends') return <FriendsScreen />;
    if (state.screen === 'recap') return <RecapScreen />;
    if (state.tab === 'home') return <HomeScreen />;
    if (state.tab === 'clips') return <ClipsScreen />;
    if (state.tab === 'capture') return <CaptureScreen />;
    if (state.tab === 'chat') return <ChatScreen />;
    if (state.tab === 'profile') return <ProfileScreen />;
    return <HomeScreen />;
  };
  return <Store.Provider value={{ state, dispatch }}>
    <SafeAreaView style={[styles.container, { paddingTop: insets.top }]} edges={['top']}><StatusBar style="light" />
      <View style={{ flex: 1, paddingHorizontal: 14 }}>{renderContent()}</View>
      {state.screen !== 'logout' ? <View style={[styles.tabBar, { paddingBottom: insets.bottom + 6 }]}>{[['home', 'Home', 'home'], ['clips', 'Clips', 'play'], ['capture', 'Capture', 'camera'], ['chat', 'Chat', 'chatbubble'], ['profile', 'Profile', 'person']].map(([k, label, ic]) => { const active = state.tab === k && state.screen === 'home'; const badge = k === 'chat' ? chatUnread : k === 'home' ? reqCount : 0; return <TouchableOpacity key={k} style={styles.tabBtn} onPress={() => dispatch({ type: 'SET_TAB', tab: k })}><View><Ionicons name={ic} size={k === 'capture' ? 28 : 22} color={active ? '#fff' : C.muted} style={active ? { fontWeight: '800' } : null} />{badge ? <View style={[styles.badge, { position: 'absolute', top: -6, right: -10 }]}><Text style={{ fontSize: 10, fontWeight: '800', color: '#000' }}>{badge}</Text></View> : null}</View><Text style={{ fontSize: 11, color: active ? '#fff' : C.muted, fontWeight: active ? '700' : '400' }}>{label}</Text></TouchableOpacity>; })}</View> : null}
      <Toast /><GlobalSheets /><StoryViewer />
    </SafeAreaView>
  </Store.Provider>;
}
export default function App() { return <SafeAreaProvider><AppInner /></SafeAreaProvider>; }

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  logo: { fontSize: 26, fontWeight: '800', letterSpacing: -1, color: C.text },
  bold: { fontWeight: '700', color: C.text },
  muted: { color: C.muted, fontSize: 13 },
  small: { fontSize: 12, color: C.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.s1, alignItems: 'center', justifyContent: 'center' },
  dotPink: { position: 'absolute', top: 8, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: C.pink },
  badge: { minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.pink, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  pill: { borderRadius: 20, paddingVertical: 7, paddingHorizontal: 15, flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: C.s2 },
  pillText: { fontWeight: '600', fontSize: 13, color: C.text },
  chip: { borderWidth: 1, borderColor: C.border, borderRadius: 20, paddingVertical: 6, paddingHorizontal: 13 },
  chipText: { fontWeight: '600', fontSize: 13, color: C.text },
  seg: { flexDirection: 'row', backgroundColor: C.s1, borderRadius: 12, padding: 4, gap: 4 },
  segBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  segBtnOn: { backgroundColor: C.s2 },
  segText: { fontWeight: '600', color: C.text },
  card: { backgroundColor: C.s1, borderRadius: 18, padding: 14, marginBottom: 12 },
  input: { backgroundColor: C.s1, borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14, color: C.text, fontSize: 15 },
  av: { borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  avText: { color: '#fff', fontWeight: '600' },
  dot: { position: 'absolute', bottom: 0, right: 0, width: 11, height: 11, borderRadius: 5.5, backgroundColor: C.green, borderWidth: 2, borderColor: C.bg },
  momentCard: { flex: 1, backgroundColor: C.s1, borderRadius: 14, padding: 12, borderTopWidth: 3 },
  ring: { width: 60, height: 60, borderRadius: 30, padding: 3, alignItems: 'center', justifyContent: 'center' },
  media: { borderRadius: 22, overflow: 'hidden', marginTop: 10, position: 'relative', backgroundColor: C.s2 },
  mediaPhoto: { aspectRatio: 4 / 5 },
  mediaClip: { aspectRatio: 3 / 4 },
  inset: { position: 'absolute', top: 12, left: 12, width: '26%', aspectRatio: 3 / 4, borderRadius: 12, borderWidth: 2, borderColor: '#000', overflow: 'hidden' },
  tag: { position: 'absolute', top: 10, right: 10, paddingVertical: 3, paddingHorizontal: 8, borderRadius: 99 },
  tagText: { color: '#000', fontWeight: '800', fontSize: 11 },
  playCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,.6)', justifyContent: 'flex-end' },
  sheet: { maxWidth: 480, width: '100%', alignSelf: 'center', maxHeight: '86%', backgroundColor: C.s1, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16, paddingBottom: 24 },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: C.text, marginBottom: 12 },
  toast: { position: 'absolute', top: 12, left: 20, right: 20, backgroundColor: '#fff', borderRadius: 99, paddingVertical: 10, paddingHorizontal: 18, alignItems: 'center', zIndex: 100, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10 },
  toastText: { color: '#000', fontWeight: '700' },
  bubble: { maxWidth: '78%', paddingVertical: 10, paddingHorizontal: 13, borderRadius: 18, marginBottom: 4 },
  bubbleMe: { backgroundColor: C.myBubble, borderBottomRightRadius: 6, alignSelf: 'flex-end' },
  bubbleThem: { backgroundColor: C.s2, borderBottomLeftRadius: 6, alignSelf: 'flex-start' },
  tabBar: { flexDirection: 'row', justifyContent: 'space-around', borderTopWidth: 1, borderTopColor: C.border, paddingTop: 8, backgroundColor: C.bg },
  tabBtn: { alignItems: 'center', gap: 2, paddingHorizontal: 8 },
  rail: { position: 'absolute', right: 10, bottom: 24, gap: 14, alignItems: 'center' },
  viewfinder: { width: '100%', aspectRatio: 3 / 4, borderRadius: 26, overflow: 'hidden', backgroundColor: C.s2 },
  shutter: { width: 74, height: 74, borderRadius: 37, borderWidth: 4, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginTop: 14 },
  shutterInner: { width: 54, height: 54 },
});
