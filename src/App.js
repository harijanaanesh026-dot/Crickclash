// PART 1 - SETUP + AUTH
import React, { useState, useEffect, createContext, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, Image, FlatList, Modal } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { CameraView, useCameraPermissions } from 'expo-camera';

const AuthContext = createContext();
const useAuth = () => useContext(AuthContext);

// DEMO DB - Phone lo save avthundi, refresh ayina potadhu
const store = {
  get: async (k, def) => { try { const v = await AsyncStorage.getItem(k); return v ? JSON.parse(v) : def } catch { return def } },
  set: async (k, v) => await AsyncStorage.setItem(k, JSON.stringify(v))
};

// PART 2 - HOME + NAVIGATION
function HomeScreen({ user, posts, setTab, onReact, onComment }) {
  const [commentText, setCommentText] = useState({});
  const [realTimeLeft, setRealTimeLeft] = useState(120);
  const [reelsTimeLeft, setReelsTimeLeft] = useState(120);

  useEffect(() => {
    const t = setInterval(() => {
      setRealTimeLeft(p => p > 0 ? p - 1 : 0);
      setReelsTimeLeft(p => p > 0 ? p - 1 : 0);
    }, 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <ScrollView style={s.container}>
      <Text style={s.logo}>REAL<Text style={{color:'#FF5A00'}}> • </Text><Text style={s.tag}>Live Real. Share Real.</Text></Text>

      {/* REAL NOTIFICATION CARD */}
      <View style={s.notifCard}>
        <Text style={s.notifTitle}>⚡ It's REAL time!</Text>
        <Text style={s.notifSub}>Capture your moment - {Math.floor(realTimeLeft/60)}:{String(realTimeLeft%60).padStart(2,'0')} left</Text>
        <TouchableOpacity style={s.btn} onPress={() => setTab('CAPTURE')}><Text style={s.btnTxt}>Open REAL Camera →</Text></TouchableOpacity>
      </View>

      {/* REELS NOTIFICATION CARD */}
      <View style={[s.notifCard, {backgroundColor:'#1A0A1A'}]}>
        <Text style={s.notifTitle}>🎬 It's REAL REELS time!</Text>
        <Text style={s.notifSub}>Create your real video - {Math.floor(reelsTimeLeft/60)}:{String(reelsTimeLeft%60).padStart(2,'0')} left</Text>
        <TouchableOpacity style={[s.btn,{backgroundColor:'#A855F7'}]} onPress={() => setTab('REELS')}><Text style={s.btnTxt}>Open REELS Camera →</Text></TouchableOpacity>
      </View>

      <Text style={s.sec}>Friends REAL Moments</Text>
      {posts.length === 0 && <Text style={s.muted}>Inka posts levu. Capture nundi first REAL post chey!</Text>}
      {posts.map(p => (
        <View key={p.id} style={s.card}>
          <View style={s.row}><Text style={s.avatar}>👤</Text><View><Text style={s.name}>{p.username}</Text><Text style={s.muted}>{p.time}</Text></View></View>
          {p.image && <Image source={{uri: p.image}} style={s.postImg} />}
          <Text style={s.caption}>{p.caption}</Text>
          <View style={s.row}>
            <TouchableOpacity onPress={() => onReact(p.id, '❤️')} style={s.chip}><Text>❤️ {p.reactions?.['❤️']||0}</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => onReact(p.id, '🔥')} style={s.chip}><Text>🔥 {p.reactions?.['🔥']||0}</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => onReact(p.id, '😂')} style={s.chip}><Text>😂 {p.reactions?.['😂']||0}</Text></TouchableOpacity>
          </View>
          <TextInput placeholder="Comment..." placeholderTextColor="#888" style={s.input} value={commentText[p.id]||''} onChangeText={t => setCommentText({...commentText, [p.id]: t})} />
          <TouchableOpacity style={s.smallBtn} onPress={() => { if(commentText[p.id]){ onComment(p.id, commentText[p.id]); setCommentText({...commentText, [p.id]:''}) } }}><Text style={s.btnTxt}>Comment</Text></TouchableOpacity>
          {p.comments?.map((c,i) => <Text key={i} style={s.comment}>💬 {c}</Text>)}
        </View>
      ))}
    </ScrollView>
  );
        }

// PART 3 - CAPTURE & REELS
function CaptureScreen({user,mode='REAL'}){
  const [perm,reqPerm]=useCameraPermissions(); const [facing,setFacing]=useState('front'); const [camera,setCamera]=useState(null);
  const [photo,setPhoto]=useState(null); const [recording,setRecording]=useState(false); const [timer,setTimer]=useState(0);
  useEffect(()=>{ if(!perm) reqPerm(); },[]);
  if(!perm) return <View style={styles.center}><Text style={styles.white}>Camera permission aduguthundi...</Text></View>;
  if(!perm.granted) return <View style={styles.center}><Text style={styles.white}>Camera permission ivvu</Text><TouchableOpacity style={styles.btn} onPress={reqPerm}><Text style={styles.btnText}>Allow Camera</Text></TouchableOpacity></View>;
  const takePhoto=async()=>{ if(camera){ const p=await camera.takePictureAsync(); setPhoto(p.uri); } };
  const startVideo=async()=>{ if(camera){ setRecording(true); setTimer(0); const iv=setInterval(()=>setTimer(t=>t+1),1000); const v=await camera.recordAsync({maxDuration:30}); clearInterval(iv); setRecording(false); setPhoto(v.uri); } };
  const postNow=async()=>{ if(!photo) return Alert.alert('Error','Mundhu capture chey'); Alert.alert('Posted!','Nee REAL post success'); setPhoto(null); };
  return(
    <View style={{flex:1,backgroundColor:'#000'}}>
      {photo ? <><Image source={{uri:photo}} style={{flex:1}}/><View style={styles.row}><TouchableOpacity style={styles.btn} onPress={()=>setPhoto(null)}><Text style={styles.btnText}>RETAKE</Text></TouchableOpacity><TouchableOpacity style={[styles.btn,{backgroundColor:'green'}]} onPress={postNow}><Text style={styles.btnText}>POST</Text></TouchableOpacity></View></>
      : <><CameraView style={{flex:1}} facing={facing} ref={setCamera}/><Text style={styles.timerCenter}>{mode} • {timer}s {recording?'● REC':''}</Text>
      <View style={styles.camRow}><TouchableOpacity style={styles.btn} onPress={()=>setFacing(facing==='front'?'back':'front')}><Text style={styles.btnText}>Flip</Text></TouchableOpacity><TouchableOpacity style={[styles.btn,{backgroundColor:'red'}]} onPress={takePhoto}><Text style={styles.btnText}>PHOTO</Text></TouchableOpacity><TouchableOpacity style={styles.btn} onPress={recording?()=>camera.stopRecording():startVideo}><Text style={styles.btnText}>{recording?'STOP':'VIDEO'}</Text></TouchableOpacity></View></>}
    </View>
  );
}
function ReelsScreen(){
  const [reels,setReels]=useState([]);
  useEffect(()=>{ (async()=>{ const {data}=await supabase.from('reels').select('*,profiles(username)').order('created_at',{ascending:false}); setReels(data||[]); })(); },[]);
  return <FlatList data={reels} pagingEnabled vertical showsVerticalScrollIndicator={false} keyExtractor={i=>i.id} renderItem={({item})=>(
    <View style={{height:600,backgroundColor:'#000',justifyContent:'flex-end',padding:15}}>{item.video_url ? <Video source={{uri:item.video_url}} style={{position:'absolute',top:0,left:0,right:0,bottom:0}} resizeMode="cover" shouldPlay isLooping/> : <Text style={styles.white}>No video</Text>}<Text style={styles.white}>@{item.profiles?.username}</Text><Text style={styles.white}>{item.caption}</Text><Text style={styles.react}>❤️ 🔥 💬 ↗️</Text></View>
  )} ListEmptyComponent={<Text style={styles.empty}>No Reels yet</Text>}/>;
        }

// PART 4 - FRIENDS & PROFILE
function FriendsScreen({user}){
  const [search,setSearch]=useState(''); const [users,setUsers]=useState([]); const [requests,setRequests]=useState([]);
  const searchUsers=async()=>{ const {data}=await supabase.from('profiles').select('*').ilike('username',`%${search}%`).neq('id',user.id); setUsers(data||[]); };
  const sendReq=async(toId)=>{ const {error}=await supabase.from('friendships').insert({requester_id:user.id,addressee_id:toId,status:'pending'}); Alert.alert(error?error.message:'Request Sent!'); };
  return <ScrollView style={styles.bg}><Text style={styles.title}>REAL CONNECTIONS</Text><View style={styles.row}><TextInput style={[styles.input,{flex:1}]} placeholder="Search users" value={search} onChangeText={setSearch} placeholderTextColor="#888"/><TouchableOpacity style={styles.btn} onPress={searchUsers}><Text style={styles.btnText}>Search</Text></TouchableOpacity></View>{users.map(u=><View key={u.id} style={styles.card}><Text style={styles.user}>@{u.username}</Text><TouchableOpacity style={styles.btn} onPress={()=>sendReq(u.id)}><Text style={styles.btnText}>Add Friend</Text></TouchableOpacity></View>)}</ScrollView>;
}
function ProfileScreen({user}){
  const [profile,setProfile]=useState(null); const [myPosts,setMyPosts]=useState([]);
  useEffect(()=>{ (async()=>{ const {data}=await supabase.from('profiles').select('*').eq('id',user.id).single(); setProfile(data); const {data:p}=await supabase.from('real_posts').select('*').eq('user_id',user.id).order('created_at',{ascending:false}); setMyPosts(p||[]); })(); },[]);
  return <ScrollView style={styles.bg}><View style={styles.center}><Text style={styles.logo}>@{profile?.username||'...'}</Text><Text style={styles.white}>{profile?.display_name} • {profile?.bio||'Live Real. Share Real.'}</Text><Text style={styles.white}>Friends: 0 • Posts: {myPosts.length}</Text><TouchableOpacity style={styles.btn} onPress={async()=>await supabase.auth.signOut()}><Text style={styles.btnText}>Logout</Text></TouchableOpacity></View><Text style={styles.title}>My REAL Posts</Text>{myPosts.map(p=><Image key={p.id} source={{uri:p.media_url}} style={styles.postImg}/>)}</ScrollView>;
}

// PART 5 - MAIN + STYLES
function MemoriesScreen({user}){
  const [mem,setMem]=useState([]);
  useEffect(()=>{ (async()=>{ const {data}=await supabase.from('real_posts').select('*').eq('user_id',user.id).order('created_at',{ascending:false}); setMem(data||[]); })(); },[]);
  return <ScrollView style={styles.bg}><Text style={styles.title}>📅 Memories - Calendar</Text>{mem.map(m=><View key={m.id} style={styles.card}><Text style={styles.white}>{new Date(m.created_at).toDateString()}</Text>{m.media_url && <Image source={{uri:m.media_url}} style={styles.postImg}/>}</View>)}{mem.length===0 && <Text style={styles.empty}>No memories yet</Text>}</ScrollView>;
}
export default function App(){
  const [user,setUser]=useState(null);
  useEffect(()=>{ supabase.auth.getSession().then(({data})=>setUser(data.session?.user||null)); const {data:lis}=supabase.auth.onAuthStateChange((_,s)=>setUser(s?.user||null)); return()=>lis.subscription.unsubscribe(); },[]);
  if(!user) return <AuthScreen/>;
  return(
    <NavigationContainer><Tab.Navigator screenOptions={{headerShown:false,tabBarStyle:{backgroundColor:'#000'},tabBarActiveTintColor:'#FF6B00'}}>
      <Tab.Screen name="HOME">{()=> <HomeScreen user={user}/>}</Tab.Screen>
      <Tab.Screen name="REELS" component={ReelsScreen}/>
      <Tab.Screen name="CAPTURE">{()=> <CaptureScreen user={user}/>}</Tab.Screen>
      <Tab.Screen name="FRIENDS">{()=> <FriendsScreen user={user}/>}</Tab.Screen>
      <Tab.Screen name="PROFILE">{()=> <ProfileScreen user={user}/>}</Tab.Screen>
    </Tab.Navigator></NavigationContainer>
  );
}
const styles=StyleSheet.create({
  bg:{flex:1,backgroundColor:'#000',padding:10}, center:{flex:1,backgroundColor:'#000',justifyContent:'center',alignItems:'center',padding:20},
  logo:{fontSize:48,fontWeight:'900',color:'#FF6B00'}, tag:{color:'#fff',marginBottom:20}, white:{color:'#fff'}, title:{color:'#fff',fontSize:20,fontWeight:'700',marginVertical:10},
  input:{backgroundColor:'#1a1a1a',color:'#fff',padding:14,borderRadius:12,marginBottom:12,width:'100%'}, btn:{backgroundColor:'#FF6B00',padding:14,borderRadius:12,alignItems:'center',margin:5}, btnText:{color:'#fff',fontWeight:'700'},
  link:{color:'#FF6B00',marginTop:10}, card:{backgroundColor:'#111',padding:12,borderRadius:14,marginBottom:12}, user:{color:'#fff',fontWeight:'700'}, caption:{color:'#ddd',marginTop:6},
  postImg:{width:'100%',height:300,borderRadius:12,marginTop:8}, row:{flexDirection:'row',gap:10,alignItems:'center'}, react:{fontSize:24,marginRight:12},
  notifCard:{backgroundColor:'#FF6B00',padding:14,borderRadius:14,marginBottom:10}, notifTitle:{color:'#fff',fontWeight:'700'}, timer:{color:'#fff',fontSize:18,fontWeight:'800'}, empty:{color:'#888',textAlign:'center',marginTop:30},
  camRow:{flexDirection:'row',justifyContent:'space-around',padding:20,backgroundColor:'#000'}, timerCenter:{color:'#fff',textAlign:'center',fontSize:18,padding:10}
});
