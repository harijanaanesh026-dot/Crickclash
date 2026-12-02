import React, { useState, useEffect } from 'react';
import './App.css';

// ONLY participation - No consumption features like Reels, infinite scroll, likes count
const TODAY_SEED = [
  {id:1, type:"question", community:"Kurnool Coders", who:"Arjun asks", text:"Who is free for 1 hour coding help today? React doubt", action:"Reply to Help", actionType:"reply", replies:2, time:"1h ago", joined:false},
  {id:2, type:"event", community:"Cricket Ground", who:"Event today", text:"Cricket at 5pm - Need 2 more players", action:"Join Event", actionType:"join", replies:4, time:"2h ago", joined:false},
  {id:3, type:"poll", community:"College Connect", who:"Priya asks", text:"Weekend hackathon - are you in?", action:"Vote Now", actionType:"vote", opts:[{t:"Yes, in", v:5},{t:"Maybe", v:2},{t:"No", v:1}], time:"3h ago", joined:false},
  {id:4, type:"help", community:"Indie Music", who:"Sneha needs", text:"Need a guitarist for tomorrow open mic", action:"Offer Help", actionType:"reply", replies:1, time:"4h ago", joined:false},
];

const COMMUNITIES_SEED = [
  {id:1, name:"Kurnool Coders", members:1, active:"2 active now", color:"#ff6b35"},
  {id:2, name:"Cricket KNL", members:1, active:"5 playing today", color:"#00c853"},
];

export default function App(){
  const [dark, setDark] = useState(()=>{ try{return localStorage.getItem('theme')==='dark'}catch{return false} });
  const [step, setStep] = useState('today'); // today = Open App default
  const [items, setItems] = useState(()=>{ try{return JSON.parse(localStorage.getItem('participation_items')||'null') || TODAY_SEED}catch{return TODAY_SEED} });
  const [communities, setCommunities] = useState(()=>{ try{return JSON.parse(localStorage.getItem('participation_comms')||'null') || COMMUNITIES_SEED}catch{return COMMUNITIES_SEED} });
  const [myActions, setMyActions] = useState(()=>{ try{return JSON.parse(localStorage.getItem('my_actions')||'[]')}catch{return []} });
  const [connections, setConnections] = useState(()=>{ try{return JSON.parse(localStorage.getItem('connections')||'0')}catch{return 0} });
  const [showCreate, setShowCreate] = useState(false);
  const [newText, setNewText] = useState('');
  const [newType, setNewType] = useState('question');
  const [profile] = useState({name:"Anesh", loc:"Kurnool"});

  useEffect(()=>{ try{localStorage.setItem('theme', dark?'dark':'light')}catch{} },[dark]);
  useEffect(()=>{ try{localStorage.setItem('participation_items', JSON.stringify(items))}catch{} },[items]);
  useEffect(()=>{ try{localStorage.setItem('participation_comms', JSON.stringify(communities))}catch{} },[communities]);
  useEffect(()=>{ try{localStorage.setItem('my_actions', JSON.stringify(myActions))}catch{} },[myActions]);
  useEffect(()=>{ try{localStorage.setItem('connections', JSON.stringify(connections))}catch{} },[connections]);

  // Step 3: Join / Reply / Create = PARTICIPATION
  const handleAction = (id)=>{
    const item = items.find(i=>i.id===id);
    if(!item) return;
    const already = myActions.includes(id);
    if(already){
      setMyActions(myActions.filter(a=>a!==id));
      setItems(items.map(i=> i.id===id ? {...i, joined:false, replies:i.replies?i.replies-1:i.replies} : i));
      setConnections(c=>Math.max(0,c-1));
    } else {
      setMyActions([...myActions, id]);
      setItems(items.map(i=> i.id===id ? {...i, joined:true, replies:(i.replies||0)+1} : i));
      setConnections(c=>c+1);
      if(navigator.vibrate) navigator.vibrate(20);
      // After join -> Connect step
      setTimeout(()=>{ setStep('connected') }, 800);
    }
  };

  const handleVote = (itemId, optIdx)=>{
    setItems(items.map(it=>{
      if(it.id!==itemId || !it.opts) return it;
      const newOpts = it.opts.map((o,i)=> i===optIdx ? {...o, v:o.v+1} : o);
      return {...newOpts, opts:newOpts, joined:true};
    }));
    if(!myActions.includes(itemId)){
      setMyActions([...myActions, itemId]);
      setConnections(c=>c+1);
    }
  };

  const handleCreate = ()=>{
    if(!newText.trim()) return;
    const newItem = {
      id:Date.now(), type:newType, community:communities[0].name, who:"You asked", text:newText.trim(),
      action: newType==='event'?"Join Event": newType==='question'?"Reply to Help": newType==='help'?"Offer Help":"Vote Now",
      actionType: newType==='poll'?"vote":"reply", replies:0, time:"now", joined:false,
      opts: newType==='poll'? [{t:"Yes", v:1},{t:"No", v:0}] : null
    };
    setItems([newItem, ...items]);
    setNewText(''); setShowCreate(false);
    setStep('today'); // Come back later flow - back to Today
  };

  const todayItems = items;
  const myParticipations = items.filter(i=>myActions.includes(i.id));

  return (
    <div className={dark?'app dark':'app light'}>
      <div className="app-shell">
        <div className="topbar">
          <div>
            <div className="topbar-hi">Today • {new Date().toLocaleDateString('en-IN',{weekday:'short', day:'numeric'})}</div>
            <div className="topbar-date">Open → See → Join → Connect → Come back later • {profile.loc}</div>
          </div>
          <button className="icon-btn" onClick={()=>setDark(!dark)}>{dark?'☀️':'🌙'}</button>
        </div>

        {/* JOURNEY INDICATOR */}
        <div className="journey">
          <div className={step==='today'?'j-step active':'j-step'}>Open<br/><b>App</b></div>
          <div className="j-line"></div>
          <div className={step==='today'?'j-step active':'j-step'}>Today<br/><b>See</b></div>
          <div className="j-line"></div>
          <div className={myActions.length>0?'j-step active':'j-step'}>Join /<br/><b>Reply</b></div>
          <div className="j-line"></div>
          <div className={connections>0?'j-step active':'j-step'}>Connect<br/><b>People</b></div>
          <div className="j-line"></div>
          <div className="j-step">Come<br/><b>Back</b></div>
        </div>

        {/* STEP 1 & 2: TODAY - See something interesting */}
        {step==='today' && (
          <div className="page">
            <div className="section-label">STEP 1-2: TODAY • SEE SOMETHING INTERESTING • No scrolling, only doing</div>
            
            <div className="big-rule">
              <div>Instagram = content consumption ❌</div>
              <div><b>Our app = participation ✅</b></div>
              <div className="small">Beat Instagram not with more features, but with participation</div>
            </div>

            <div className="section-title">What's happening today? <span className="seeall">{todayItems.length} to join • Real</span></div>

            {todayItems.length===0 ? (
              <div className="card empty-card">
                <div style={{fontSize:32}}>🌱</div>
                <div style={{fontWeight:800, marginTop:8}}>Nothing today - You create first</div>
                <div style={{fontSize:12, color:'var(--muted)'}}>No fake feed. Create something real for others to join.</div>
                <button className="btn-main" onClick={()=>setShowCreate(true)}>Create Something →</button>
              </div>
            ) : todayItems.map(item=>(
              <div key={item.id} className={`post-card ${item.joined?'joined':''}`}>
                <div className="post-head">
                  <div className="avatar" style={{background:item.community==='Kurnool Coders'?'#ff6b35':'#2979ff'}}>{item.community[0]}</div>
                  <div><div className="post-name">{item.who} in {item.community}</div><div className="post-time">{item.time} • {item.replies} joined • Real</div></div>
                </div>
                <div className="post-text" style={{fontSize:16, fontWeight:600}}>{item.text}</div>
                
                {item.opts && (
                  <div className="poll">
                    {item.opts.map((o,i)=>{
                      const total = item.opts.reduce((s,x)=>s+x.v,0) || 1;
                      const pct = Math.round((o.v/total)*100);
                      return <button key={i} className="poll-opt" onClick={()=>handleVote(item.id,i)}><div className="poll-bar" style={{width:`${pct}%`}}></div><span>{o.t}</span><span>{pct}%</span></button>
                    })}
                  </div>
                )}

                <div className="post-actions" style={{marginTop:12}}>
                  <button className={item.joined?'btn-joined':'btn-join'} style={{width:'100%', padding:'12px', fontSize:14}} onClick={()=>handleAction(item.id)}>
                    {item.joined ? '✓ Joined • Connected' : item.action + ' →'}
                  </button>
                </div>
                <div className="participation-hint">Tap to {item.actionType} = Real participation, not like</div>
              </div>
            ))}

            <div className="footer-thick">©️2026 Production By ANESH</div>
          </div>
        )}

        {/* STEP 3-4: CONNECTED */}
        {step==='connected' && (
          <div className="page">
            <div className="card success-card">
              <div style={{fontSize:48, textAlign:'center'}}>🤝</div>
              <div style={{fontSize:20, fontWeight:900, textAlign:'center', marginTop:10}}>You Participated!</div>
              <div style={{fontSize:13, textAlign:'center', color:'var(--muted)', marginTop:6}}>Instagram lo like chesthav, ikkada real ga join ayyav</div>
              <div className="stats">
                <div><b>{connections}</b><br/><span>Connections</span></div>
                <div><b>{myActions.length}</b><br/><span>Joined</span></div>
                <div><b>{myParticipations.length}</b><br/><span>Active</span></div>
              </div>
              <button className="btn-main" onClick={()=>setStep('today')}>See What's Next Today →</button>
              <button className="btn-ghost" onClick={()=>setStep('my')}>My Participations →</button>
            </div>

            <div className="section-title">You Joined</div>
            {myParticipations.map(item=>(
              <div key={item.id} className="post-card joined">
                <div className="post-name">✓ {item.text}</div>
                <div className="post-time">Connected with {item.replies} people in {item.community} • {item.time}</div>
                <div style={{marginTop:8, fontSize:12, color:'var(--muted)'}}>Next: Meet at {item.community} • Real-life action</div>
              </div>
            ))}

            <div className="card">
              <div style={{fontWeight:800}}>Why this beats Instagram?</div>
              <div style={{fontSize:13, marginTop:8, lineHeight:1.5, color:'var(--muted)'}}>
                Instagram: See → Scroll → Like → Repeat (consumption)<br/>
                <b style={{color:'var(--text)'}}>Our app: Today → See → Join → Connect → Come back (participation)</b><br/><br/>
                Instagram lo 100 posts chusthav, emi jaragadu.<br/>
                Ikkada 1 join = 1 real connection.
              </div>
            </div>

            <div className="footer-thick">©️2026 Production By ANESH</div>
          </div>
        )}

        {/* MY PARTICIPATIONS */}
        {step==='my' && (
          <div className="page">
            <div className="section-title">My Participation <span className="seeall">{myActions.length} real actions</span></div>
            {myParticipations.length===0 ? <div className="empty">No joins yet. Go to Today and join something real.</div> : myParticipations.map(item=>(
              <div key={item.id} className="post-card"><div className="post-name">You → {item.text}</div><div className="post-time">{item.community} • {item.time}</div><button className="ghost" onClick={()=>handleAction(item.id)}>Leave</button></div>
            ))}

            <div className="section-title">My Communities</div>
            {communities.map(c=>(
              <div key={c.id} className="comm-card"><div className="comm-top"><b>{c.name}</b><span className="comm-cat">{c.active}</span></div><div className="comm-meta">{c.members} real • Participation only</div></div>
            ))}

            <div className="card" style={{marginTop:20, background:'var(--text)', color:'var(--bg)'}}>
              <div style={{fontWeight:900}}>STEP 5: COME BACK LATER</div>
              <div style={{fontSize:12, marginTop:6, opacity:.8}}>Content changes every day. New people to connect. No infinite scroll. Real reason to return.</div>
              <button className="btn-main" style={{background:'var(--bg)', color:'var(--text)', marginTop:10}} onClick={()=>setStep('today')}>Back to Today →</button>
            </div>

            <div className="footer-thick">©️2026 Production By ANESH</div>
          </div>
        )}

        {/* CREATE - PARTICIPATION ONLY */}
        {showCreate && (
          <div className="sheet-bg" onClick={()=>setShowCreate(false)}>
            <div className="sheet" onClick={e=>e.stopPropagation()}>
              <div className="sheet-head"><b>Create for Participation</b><span>Not content, but action</span><button onClick={()=>setShowCreate(false)}>✕</button></div>
              <div className="chips">
                {[
                  {id:'question', label:'Ask for help', icon:'🙋'},
                  {id:'event', label:'Create event', icon:'📅'},
                  {id:'poll', label:'Ask opinion', icon:'📊'},
                  {id:'help', label:'Offer help', icon:'🤝'},
                ].map(o=>(
                  <button key={o.id} className={newType===o.id?'chip active':'chip'} onClick={()=>setNewType(o.id)}>{o.icon} {o.label}</button>
                ))}
              </div>
              <textarea className="create-input" value={newText} onChange={e=>setNewText(e.target.value)} placeholder={newType==='event'?'Cricket at 5pm, need 2 players...': newType==='question'?'Who can help with...':'What do you need help with?'} />
              <button className="btn-main" onClick={handleCreate}>Create → Others can Join →</button>
              <div className="sheet-foot">This is participation, not content. People join, not like. • No Reels • No infinite scroll • Real</div>
            </div>
          </div>
        )}

        {/* BOTTOM NAV - Journey based */}
        <div className="bottom-nav">
          <button className={step==='today'?'nav active':'nav'} onClick={()=>setStep('today')}><span>☀️</span><span>Today</span></button>
          <button className={step==='connected'?'nav active':'nav'} onClick={()=>setStep('connected')}><span>🤝</span><span>Joined ({myActions.length})</span></button>
          <button className="nav create-btn" onClick={()=>setShowCreate(true)}><span className="plus">+</span></button>
          <button className={step==='my'?'nav active':'nav'} onClick={()=>setStep('my')}><span>👤</span><span>My</span></button>
          <button className="nav" onClick={()=>{ if(window.confirm('Clear all real data?')){ localStorage.clear(); window.location.reload(); } }}><span>↺</span><span>Reset</span></button>
        </div>
      </div>
    </div>
  );
          }
