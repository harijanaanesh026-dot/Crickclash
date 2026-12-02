import React, { useState, useEffect } from 'react';
import './App.css';

export default function App(){
  const [dark, setDark] = useState(()=>{ try{return localStorage.getItem('theme')==='dark'}catch{return false} });
  const [items, setItems] = useState(()=>{ try{return JSON.parse(localStorage.getItem('simple_items')||'[]')}catch{return []} });
  const [joined, setJoined] = useState(()=>{ try{return JSON.parse(localStorage.getItem('simple_joined')||'[]')}catch{return []} });
  const [showCreate, setShowCreate] = useState(false);
  const [text, setText] = useState('');
  const [type, setType] = useState('help');
  const [name] = useState('Anesh');

  useEffect(()=>{ try{localStorage.setItem('theme', dark?'dark':'light')}catch{} },[dark]);
  useEffect(()=>{ try{localStorage.setItem('simple_items', JSON.stringify(items))}catch{} },[items]);
  useEffect(()=>{ try{localStorage.setItem('simple_joined', JSON.stringify(joined))}catch{} },[joined]);

  const handleCreate = ()=>{
    if(!text.trim()) return;
    const newItem = {id:Date.now(), type:type, text:text.trim(), time:"now", count:0};
    setItems([newItem, ...items]);
    setText(''); setShowCreate(false);
  };

  const toggleJoin = (id)=>{
    const isJoined = joined.includes(id);
    if(isJoined){
      setJoined(joined.filter(j=>j!==id));
      setItems(items.map(i=> i.id===id ? {...i, count:Math.max(0,i.count-1)} : i));
    } else {
      setJoined([...joined, id]);
      setItems(items.map(i=> i.id===id ? {...i, count:i.count+1} : i));
      if(navigator.vibrate) navigator.vibrate(15);
    }
  };

  const getLabel = (t)=>{
    if(t==='help') return {icon:'🙋', q:'Help Kavala?', btn:'Nenu Chestha', color:'#ff6b35'};
    if(t==='event') return {icon:'📅', q:'Kaluddam?', btn:'Nenu Vastha', color:'#00c853'};
    return {icon:'❓', q:'Adagala?', btn:'Nenu Cheptha', color:'#2979ff'};
  };

  return (
    <div className={dark?'app dark':'app light'}>
      <div className="app-shell" style={{paddingBottom:'80px'}}>
        
        {/* TOP - Simple purpose */}
        <div className="topbar">
          <div>
            <div className="topbar-hi">Hi {name} 👋</div>
            <div className="topbar-date">Enduku use cheyali? Kindha chudu 👇</div>
          </div>
          <button className="icon-btn" onClick={()=>setDark(!dark)}>{dark?'☀️':'🌙'}</button>
        </div>

        {/* WHY USE - 3 boxes - 5 sec lo ardham */}
        <div className="page">
          
          <div className="why-box">
            <div className="why-title">🤔 Instagram enduku vadathav?</div>
            <div className="why-text">Timepass ki - Chusi scroll chesthav - Malli emi migaladu</div>
            <div className="why-vs">vs</div>
            <div className="why-title" style={{color:'var(--flame1)'}}>🔥 Idi enduku vadali?</div>
            <div className="why-text" style={{fontWeight:800, color:'var(--text)'}}>Pani avvali ante - Help kavali, kalavali, adagali ante</div>
          </div>

          <div className="how-grid">
            <div className="how-card"><span>🙋</span><b>Help Kavala?</b><p>React lo doubt? Help adugu, evaro chestharu</p></div>
            <div className="how-card"><span>📅</span><b>Kaluddam?</b><p>Cricket aadalana? Event pettu, vallu vastharu</p></div>
            <div className="how-card"><span>❓</span><b>Adagala?</b><p>Emaina doubt? Adugu, answer vasthundi</p></div>
          </div>

          <div className="section-label">Ippudu em jaruguthundi Kurnool lo • Real • No fake</div>

          {items.length===0 ? (
            <div className="card empty-card" style={{textAlign:'center', border:'2px dashed var(--flame2)'}}>
              <div style={{fontSize:36}}>🌱</div>
              <div style={{fontWeight:900, marginTop:8}}>Inka emi ledu - Nuvve modalu pettu</div>
              <div style={{fontSize:12, color:'var(--muted)', marginTop:6}}>Neeku em kavali? Help? Event? Doubt?<br/>Kindha + button nokku - 10 sec lo ayipothundi</div>
              <button className="btn-main" style={{marginTop:12}} onClick={()=>setShowCreate(true)}>Nenu Okati Pettana →</button>
            </div>
          ) : items.map(item=>{
            const l = getLabel(item.type);
            const isJ = joined.includes(item.id);
            return (
              <div key={item.id} className={`post-card ${isJ?'joined':''}`}>
                <div style={{display:'flex', gap:10, alignItems:'center'}}>
                  <div style={{width:44, height:44, borderRadius:14, background:`linear-gradient(135deg, ${l.color}, #ffb800)`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:22}}>{l.icon}</div>
                  <div>
                    <div style={{fontWeight:900, fontSize:13}}>{l.q}</div>
                    <div style={{fontSize:11, color:'var(--muted)'}}>{item.count} mandi {isJ?'kalisaru - nuvvu kuda': 'ready ga unnaru'} • {item.time}</div>
                  </div>
                </div>
                <div className="post-text" style={{fontSize:17, fontWeight:700, marginTop:12}}>{item.text}</div>
                <button className={isJ?'btn-joined':'btn-join'} style={{marginTop:10, fontSize:15, padding:'14px'}} onClick={()=>toggleJoin(item.id)}>
                  {isJ ? '✓ Ayipoyindi - Nenu Unna' : l.btn + ' → Tap chey'}
                </button>
                <div style={{fontSize:10, textAlign:'center', marginTop:6, color:'var(--muted)'}}>Tap cheste real ga connect avuthav - like kadu</div>
              </div>
            )
          })}

          <div className="card" style={{background:'var(--text)', color:'var(--bg-solid)', marginTop:16}}>
            <div style={{fontWeight:900, fontSize:14}}>Simple ga gurthu pettuko:</div>
            <div style={{fontSize:13, marginTop:8, lineHeight:1.6}}>
              • <b>Help kavala?</b> → Help adugu<br/>
              • <b>Kalavali anipisthunda?</b> → Event pettu<br/>
              • <b>Doubt unda?</b> → Question adugu<br/><br/>
              <span style={{opacity:0.8}}>Instagram lo scroll chesthav. Ikkada panulu avuthayi.</span>
            </div>
          </div>

          <div className="footer-thick">©️2026 Production By ANESH</div>
        </div>

        {showCreate && (
          <div className="sheet-bg" onClick={()=>setShowCreate(false)}>
            <div className="sheet" onClick={e=>e.stopPropagation()}>
              <div className="sheet-head"><b>Neeku em kavali?</b><button onClick={()=>setShowCreate(false)}>✕</button></div>
              
              <div style={{display:'flex', gap:8, marginBottom:14}}>
                {[
                  {id:'help', icon:'🙋', label:'Help Kavala?'},
                  {id:'event', icon:'📅', label:'Kaluddam?'},
                  {id:'question', icon:'❓', label:'Adagala?'},
                ].map(o=>(
                  <button key={o.id} className={type===o.id?'chip active':'chip'} style={{flex:1, padding:'12px', fontSize:12}} onClick={()=>setType(o.id)}>{o.icon}<br/>{o.label}</button>
                ))}
              </div>

              <div style={{fontSize:11, color:'var(--muted)', marginBottom:8}}>
                {type==='help' && 'Ex: React lo doubt undi, 1 hour help kavali'}
                {type==='event' && 'Ex: Cricket aadalana? 5pm ki Raj Vihar lo'}
                {type==='question' && 'Ex: Kurnool lo best biryani ekkada?'}
              </div>

              <textarea className="create-input" value={text} onChange={e=>setText(e.target.value)} placeholder={
                type==='help' ? 'Help em kavalo cheppu...' : 
                type==='event' ? 'Ekkada kaluddam, eppudu...' :
                'Em adagali anukuntunnav...'
              } style={{minHeight:'80px'}} />

              <button className="btn-main" onClick={handleCreate}>
                {type==='help' ? 'Help Adugu → Vallu Vastharu' : type==='event' ? 'Event Pettu → Vallu Vastharu' : 'Adugu → Answer Vasthundi'}
              </button>

              <div className="sheet-foot">Idi fake kadu - Nuvvu pettindi Kurnool lo andhariki kanipisthundi (real app ayithe) • Ippudu local ga save avuthundi</div>
            </div>
          </div>
        )}

        <div className="bottom-nav" style={{justifyContent:'center'}}>
          <button className="nav create-btn" style={{marginTop:'-10px'}} onClick={()=>setShowCreate(true)}>
            <span className="plus">+</span>
            <span style={{fontSize:10, marginTop:4, fontWeight:900}}>Em Kavali?</span>
          </button>
        </div>

        <div style={{position:'fixed', bottom:90, left:'50%', transform:'translateX(-50%)', background:'var(--text)', color:'var(--bg-solid)', padding:'6px 12px', borderRadius:'20px', fontSize:10, fontWeight:800, letterSpacing:'0.5px'}}>
          {items.length===0 ? '👇 + Nokkuko - Modalu pettu' : `${joined.length} pani ayyayi • ${items.length} unnayi`}
        </div>

      </div>
    </div>
  );
          }
