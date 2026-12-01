import React, { useState, useEffect } from 'react';
import './App.css';

const RESULTS = {
  F: { emoji:'🤝', en:{name:'Friends', msg:"Friendship at its best!"}, te:{name:'స్నేహితులు', msg:"స్నేహం అంటే ఇదే!"} },
  L: { emoji:'❤️', en:{name:'Love', msg:"What a match made in heaven!"}, te:{name:'ప్రేమ', msg:"జోడీ సూపర్!"} },
  A: { emoji:'🥰', en:{name:'Affection', msg:"So much warmth between you two!"}, te:{name:'ఆప్యాయత', msg:"ఇద్దరి మధ్య చాలా ఆప్యాయత!"} },
  M: { emoji:'💍', en:{name:'Marriage', msg:"Wedding bells are ringing!"}, te:{name:'పెళ్లి', msg:"పెళ్లి బాజాలు మోగుతున్నాయి!"} },
  E: { emoji:'⚔️', en:{name:'Enemies', msg:"Careful, sparks may fly!"}, te:{name:'శత్రువులు', msg:"జాగ్రత్త, గొడవలు రావచ్చు!"} },
  S: { emoji:'👫', en:{name:'Siblings', msg:"A bond like brother and sister!"}, te:{name:'తోబుట్టువులు', msg:"అన్నాచెల్లెళ్ల బంధం!"} },
};

const STR = {
  en:{
    title:"FLAMES", subtitle:"Friends · Love · Affection · Marriage · Enemies · Siblings",
    your:"Your name", their:"Their name", ph1:"e.g. Rama", ph2:"e.g. Sita",
    check:"Check FLAMES", remain:"Remaining letters", eliminated:"Eliminated in order",
    share:"Share result", tryAgain:"Try another pair", history:"History", clear:"Clear",
    err:"Please enter both names.", identicalNote:"Identical names → Siblings!", langBtn:"తెలుగు"
  },
  te:{
    title:"FLAMES", subtitle:"స్నేహం · ప్రేమ · ఆప్యాయత · పెళ్లి · శత్రుత్వం · తోబుట్టువులు",
    your:"నీ పేరు", their:"వాళ్ళ పేరు", ph1:"ఉదా: రాము", ph2:"ఉదా: సీత",
    check:"FLAMES చూడండి", remain:"మిగిలిన అక్షరాలు", eliminated:"తొలగిన క్రమం",
    share:"షేర్ చేయండి", tryAgain:"మరో జంటను ప్రయత్నించండి", history:"చరిత్ర", clear:"తొలగించు",
    err:"దయచేసి రెండు పేర్లను నమోదు చేయండి.", identicalNote:"ఒకే పేర్లు → తోబుట్టువులు!", langBtn:"English"
  }
};

export default function App(){
  const [lang, setLang] = useState(()=>{ try{return localStorage.getItem('fl_lang')||'en'}catch{return 'en'} });
  const [name1, setName1] = useState('');
  const [name2, setName2] = useState('');
  const [error, setError] = useState('');
  const [stage, setStage] = useState('idle');
  const [data, setData] = useState(null);
  const [animChips, setAnimChips] = useState({c1:[], c2:[]});
  const [animElim, setAnimElim] = useState([]);
  const [showFinal, setShowFinal] = useState(false);
  const [toast, setToast] = useState('');
  const [history, setHistory] = useState(()=>{ try{return JSON.parse(localStorage.getItem('fl_hist')||'[]')}catch{return []} });
  const t = STR[lang];

  useEffect(()=>{ try{localStorage.setItem('fl_lang', lang)}catch{} },[lang]);
  useEffect(()=>{ try{localStorage.setItem('fl_hist', JSON.stringify(history))}catch{} },[history]);

  const showToast = (msg)=>{ setToast(msg); setTimeout(()=>setToast(''), 2500); };
  const esc = (s)=> s.replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

  const getLetters = (s)=>{
    const arr = Array.from(s.toLowerCase());
    return arr.filter(ch=> /\p{L}/u.test(ch));
  };

  const compute = (a,b)=>{
    let orig1 = getLetters(a);
    let orig2 = getLetters(b);
    let used2 = Array(orig2.length).fill(false);
    let cancel1 = Array(orig1.length).fill(false);
    let cancel2 = Array(orig2.length).fill(false);
    for(let i=0;i<orig1.length;i++){
      for(let j=0;j<orig2.length;j++){
        if(!used2[j] && orig1[i]===orig2[j]){
          cancel1[i]=true; cancel2[j]=true; used2[j]=true; break;
        }
      }
    }
    let remaining = orig1.filter((_,i)=>!cancel1[i]).length + orig2.filter((_,i)=>!cancel2[i]).length;
    let list = ['F','L','A','M','E','S'];
    let elim = [];
    let idx = 0;
    let tmp = [...list];
    if(remaining>0){
      while(tmp.length>1){
        idx = (idx + remaining -1) % tmp.length;
        elim.push(tmp[idx]);
        tmp.splice(idx,1);
        if(idx>=tmp.length) idx=0;
      }
    } else {
      elim = ['F','L','A','M','E'];
      tmp = ['S'];
    }
    let winner = tmp[0];
    return {orig1, orig2, cancel1, cancel2, n:remaining, elim, winner};
  };

  const handleCheck = ()=>{
    if(!name1.trim() || !name2.trim()){ setError(t.err); return; }
    setError('');
    const res = compute(name1, name2);
    setData(res);
    setStage('chips');
    setAnimChips({c1: Array(res.orig1.length).fill(false), c2: Array(res.orig2.length).fill(false)});
    setAnimElim([]);
    setShowFinal(false);
    let allCancelled = [];
    res.cancel1.forEach((c,i)=>{ if(c) allCancelled.push({type:'c1', i}); });
    res.cancel2.forEach((c,i)=>{ if(c) allCancelled.push({type:'c2', i}); });
    allCancelled.forEach((item, k)=>{
      setTimeout(()=>{
        setAnimChips(prev=>{
          let n = {c1:[...prev.c1], c2:[...prev.c2]};
          if(item.type==='c1') n.c1[item.i]=true; else n.c2[item.i]=true;
          return n;
        });
      }, k*110);
    });
    setTimeout(()=>{
      setStage('elim');
      res.elim.forEach((letter, k)=>{
        setTimeout(()=>{ setAnimElim(prev=>[...prev, letter]); }, k*600);
      });
      setTimeout(()=>{
        setShowFinal(true);
        const entry = {a:name1.trim(), b:name2.trim(), res:res.winner, time:Date.now()};
        setHistory(h=>[entry, ...h].slice(0,8));
      }, res.elim.length*600 + 300);
    }, allCancelled.length*110 + 400);
  };

  const shareResult = async ()=>{
    if(!data) return;
    const resultName = lang==='te' ? RESULTS[data.winner].te.name : RESULTS[data.winner].en.name;
    const emoji = RESULTS[data.winner].emoji;
    const text = `${name1.trim()} + ${name2.trim()} = ${resultName} ${emoji} (FLAMES) \n${window.location.href}`;
    if(navigator.vibrate) navigator.vibrate(20);
    try{
      if(navigator.share){ await navigator.share({title:'FLAMES Result', text:text}); showToast(lang==='te'?'షేర్ చేసారు ✓':'Shared ✓'); return; }
      throw new Error();
    } catch{
      try{ await navigator.clipboard.writeText(text); showToast(lang==='te'?'కాపీ అయ్యింది! WhatsApp ఓపెన్ అవుతుంది':'Copied! Opening WhatsApp...'); }catch{ showToast('Opening WhatsApp...'); }
      setTimeout(()=>{ window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank'); }, 600);
    }
  };

  useEffect(()=>{
    if(data && stage!=='idle'){
      setAnimChips({c1: data.cancel1.map(c=>c), c2: data.cancel2.map(c=>c)});
      setAnimElim([...data.elim]);
      setShowFinal(true);
    }
  },[lang]);

  return (
    <div className="fl-root">
      <div className="fl-top">
        <div>
          <h1 className="fl-title">{t.title}</h1>
          <p className="fl-sub">{t.subtitle}</p>
        </div>
        <button className="fl-lang" onClick={()=>setLang(l=>l==='en'?'te':'en')}>{t.langBtn}</button>
      </div>

      <div className="fl-card">
        <label className="fl-label">{t.your}</label>
        <input className="fl-input" value={name1} onChange={e=>setName1(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleCheck()} placeholder={t.ph1} />
        <label className="fl-label" style={{marginTop:12}}>{t.their}</label>
        <input className="fl-input" value={name2} onChange={e=>setName2(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleCheck()} placeholder={t.ph2} />
        <button className="fl-btn" onClick={handleCheck}>{t.check}</button>
        {error && <div className="fl-error">{error}</div>}
      </div>

      {data && (
        <div className="fl-card">
          <div className="fl-chips">
            {data.orig1.map((ch,i)=>(<span key={'1-'+i} className={'fl-chip '+(animChips.c1[i]?'cancel':'')}>{esc(ch)}</span>))}
          </div>
          <div className="fl-chips">
            {data.orig2.map((ch,i)=>(<span key={'2-'+i} className={'fl-chip '+(animChips.c2[i]?'cancel':'')}>{esc(ch)}</span>))}
          </div>
          {stage!=='idle' && (<div className="fl-note">{t.remain}: {data.n} {data.n===0 && `• ${t.identicalNote}`}</div>)}
          <div className="fl-circles">
            {['F','L','A','M','E','S'].map(letter=>{
              const isElim = animElim.includes(letter);
              const isWin = showFinal && data.winner===letter;
              return <div key={letter} className={'fl-circle '+(isElim&&!isWin?'elim':'')+(isWin?' win':'')}>{letter}</div>
            })}
          </div>
          {showFinal && (
            <div className="fl-anim">
              <div className="fl-emoji">{RESULTS[data.winner].emoji}</div>
              <h2 className="fl-result-name">{lang==='te'?RESULTS[data.winner].te.name:RESULTS[data.winner].en.name}</h2>
              <p className="fl-msg">"{lang==='te'?RESULTS[data.winner].te.msg:RESULTS[data.winner].en.msg}"</p>
              <p className="fl-elim-order">{t.eliminated}: {data.elim.join(' → ')} → <b>{data.winner}</b></p>
              <div className="fl-row">
                <button className="fl-share" onClick={shareResult}><span>↗︎</span> {t.share}</button>
                <button className="fl-ghost" onClick={()=>{setName1('');setName2('');setData(null);setStage('idle');setShowFinal(false);}}>{t.tryAgain}</button>
              </div>
              <div style={{display:'flex',gap:'8px',marginTop:'12px'}}>
                <button onClick={()=>window.open(`https://wa.me/?text=${encodeURIComponent(`${name1} + ${name2} = ${RESULTS[data.winner].en.name} ${RESULTS[data.winner].emoji} - ${window.location.href}`)}`,'_blank')} style={{flex:1,background:'#25D366',color:'#fff',border:'none',borderRadius:'12px',padding:'10px',fontSize:'12px',fontWeight:'700'}}>WhatsApp</button>
                <button onClick={async()=>{ await navigator.clipboard.writeText(`${name1} + ${name2} = ${RESULTS[data.winner].en.name}`); showToast('Copied!'); }} style={{flex:1,background:'var(--card)',border:'1px solid var(--line)',borderRadius:'12px',padding:'10px',fontSize:'12px',fontWeight:'700',color:'var(--text)'}}>Copy</button>
              </div>
            </div>
          )}
        </div>
      )}

      {history.length>0 && (
        <div className="fl-card">
          <div className="fl-hist-head">
            <span className="fl-hist-title">{t.history}</span>
            <button className="fl-clear" onClick={()=>setHistory([])}>{t.clear}</button>
          </div>
          {history.map((h,i)=>(
            <div key={i} className="fl-hist-item">
              <span>{esc(h.a)} + {esc(h.b)}</span>
              <b>{RESULTS[h.res].emoji} {lang==='te'?RESULTS[h.res].te.name:RESULTS[h.res].en.name}</b>
            </div>
          ))}
        </div>
      )}

      {toast && <div className="fl-toast">{toast}</div>}

      <div className="fl-footer">
        <div className="fl-footer-line"></div>
        <p className="fl-footer-text">A Production By <span>ANESH</span></p>
        <p className="fl-footer-sub">www.crickclash.in • FLAMES • 2026</p>
      </div>
    </div>
  );
            }
