import React, { useState, useEffect, useRef } from 'react';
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
    err:"Please enter both names.", identicalNote:"Identical names → Siblings!",
    langBtn:"తెలుగు"
  },
  te:{
    title:"FLAMES", subtitle:"స్నేహం · ప్రేమ · ఆప్యాయత · పెళ్లి · శత్రుత్వం · తోబుట్టువులు",
    your:"నీ పేరు", their:"వాళ్ళ పేరు", ph1:"ఉదా: రాము", ph2:"ఉదా: సీత",
    check:"FLAMES చూడండి", remain:"మిగిలిన అక్షరాలు", eliminated:"తొలగిన క్రమం",
    share:"షేర్ చేయండి", tryAgain:"మరో జంటను ప్రయత్నించండి", history:"చరిత్ర", clear:"తొలగించు",
    err:"దయచేసి రెండు పేర్లను నమోదు చేయండి.", identicalNote:"ఒకే పేర్లు → తోబుట్టువులు!",
    langBtn:"English"
  }
};

export default function App(){
  const [lang, setLang] = useState(()=>{ try{return localStorage.getItem('fl_lang')||'en'}catch{return 'en'} });
  const [name1, setName1] = useState('');
  const [name2, setName2] = useState('');
  const [error, setError] = useState('');
  const [stage, setStage] = useState('idle'); // idle, chips, result
  const [data, setData] = useState(null); // {letters1, letters2, cancelled, n, eliminatedOrder, winner}
  const [animChips, setAnimChips] = useState({c1:[], c2:[]});
  const [animElim, setAnimElim] = useState([]);
  const [showFinal, setShowFinal] = useState(false);
  const [history, setHistory] = useState(()=>{ try{return JSON.parse(localStorage.getItem('fl_hist')||'[]')}catch{return []} });
  const t = STR[lang];

  useEffect(()=>{ try{localStorage.setItem('fl_lang', lang)}catch{} },[lang]);
  useEffect(()=>{ try{localStorage.setItem('fl_hist', JSON.stringify(history))}catch{} },[history]);

  const esc = (s)=> s.replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

  const getLetters = (s)=>{
    // keep only unicode letters
    const arr = Array.from(s.toLowerCase());
    return arr.filter(ch=> /\p{L}/u.test(ch));
  };

  const compute = (a,b)=>{
    let l1 = getLetters(a);
    let l2 = getLetters(b);
    let c1 = [...l1], c2 = [...l2];
    let cancelled1 = new Set(), cancelled2 = new Set();

    // one-to-one cancel
    for(let i=0;i<c1.length;){
      let ch = c1[i];
      let j = c2.indexOf(ch);
      if(j!==-1){
        cancelled1.add(i);
        cancelled2.add(j);
        c1.splice(i,1);
        c2.splice(j,1);
        // adjust sets: complex, so recompute differently - use marks array
        // simpler: redo with frequency approach for animation
        // For accurate animation, we need to track original indices
        // So we re-implement with original arrays
        break;
      } else i++;
    }
    // Better accurate one-to-one:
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
      elim = ['F','L','A','M','E']; // S wins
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

    // Animate chips 110ms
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
        // save history
        const entry = {a:name1.trim(), b:name2.trim(), res:res.winner, time:Date.now()};
        setHistory(h=>[entry, ...h].slice(0,8));
      }, res.elim.length*600 + 300);
    }, allCancelled.length*110 + 400);
  };

  const shareResult = async ()=>{
    if(!data) return;
    const resultName = lang==='te' ? RESULTS[data.winner].te.name : RESULTS[data.winner].en.name;
    const text = `${name1.trim()} + ${name2.trim()} = ${resultName} ${RESULTS[data.winner].emoji} (FLAMES) ${window.location.href}`;
    try{
      if(navigator.share){ await navigator.share({text}); }
      else throw new Error();
    } catch{
      try{ await navigator.clipboard.writeText(text); }catch{}
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    }
  };

  // re-render on lang change without animation
  useEffect(()=>{
    if(data && stage!=='idle'){
      // instant show
      setAnimChips({c1: data.cancel1.map(c=>c), c2: data.cancel2.map(c=>c)});
      setAnimElim([...data.elim]);
      setShowFinal(true);
    }
  },[lang]);

  return (
    <div className="fl-root">
      <style>{`
        :root{ --bg:#fff7f2; --card:#ffffff; --text:#2b1d1a; --muted:#8a746d; --accent:#e8512f; --line:#f1d9cf; --chip:#fde6dc; padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); }
        @media (prefers-color-scheme: dark){ :root{ --bg:#1c1412; --card:#2a1d1a; --text:#f8ece7; --muted:#b49a92; --accent:#ff7a59; --line:#43302b; --chip:#3a2822; } }
        :root[data-theme="dark"]{ --bg:#1c1412; --card:#2a1d1a; --text:#f8ece7; --muted:#b49a92; --accent:#ff7a59; --line:#43302b; --chip:#3a2822; }
        body{margin:0;background:var(--bg);color:var(--text);font-family:system-ui,-apple-system,"Segoe UI","Noto Sans Telugu",sans-serif;-webkit-font-smoothing:antialiased}
        .fl-root{max-width:460px;margin:0 auto;padding:18px 16px 40px;min-height:100vh}
        .fl-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}
        .fl-title{font-size:2.4rem;letter-spacing:.2em;font-weight:900;color:var(--accent);margin:0;line-height:1}
        .fl-sub{font-size:11px;color:var(--muted);margin:6px 0 0;letter-spacing:.3px}
        .fl-lang{border:1px solid var(--line);background:var(--card);color:var(--text);border-radius:20px;padding:7px 14px;font-size:12px;font-weight:700}
        .fl-card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px;margin-bottom:14px}
        .fl-label{font-size:12px;font-weight:700;color:var(--muted);margin-bottom:6px;display:block}
        .fl-input{width:100%;background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:13px 14px;font-size:16px;color:var(--text);box-sizing:border-box;outline:none}
        .fl-input:focus{outline:2px solid var(--accent);outline-offset:0px}
        .fl-btn{width:100%;background:var(--accent);color:#fff;border:none;border-radius:12px;padding:14px;font-size:15px;font-weight:800;margin-top:14px}
        .fl-btn:active{transform:scale(.98)}
        .fl-error{color:var(--accent);font-size:12px;margin-top:8px;font-weight:600}
        .fl-chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
        .fl-chip{background:var(--chip);border:1px solid var(--line);border-radius:20px;padding:5px 10px;font-size:13px;font-weight:600;transition:.25s}
        .fl-chip.cancel{text-decoration:line-through;opacity:.35;transform:scale(.85)}
        .fl-note{font-size:13px;color:var(--muted);margin:12px 0 6px;animation:fadeIn .4s}
        @keyframes fadeIn{from{opacity:0}to{opacity:1}}
        .fl-circles{display:flex;gap:8px;justify-content:center;margin:16px 0}
        .fl-circle{width:38px;height:38px;border-radius:50%;border:1.5px solid var(--line);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;transition:.4s;background:var(--card);color:var(--text)}
        .fl-circle.elim{opacity:.3;text-decoration:line-through;transform:scale(.8)}
        .fl-circle.win{background:var(--accent);color:#fff;border-color:var(--accent);transform:scale(1.2)}
        .fl-emoji{font-size:48px;text-align:center;margin:16px 0 4px}
        .fl-result-name{font-size:1.9rem;font-weight:900;color:var(--accent);text-align:center;margin:0}
        .fl-msg{font-style:italic;text-align:center;color:var(--muted);font-size:14px;margin:6px 0 14px}
        .fl-elim-order{font-size:12px;color:var(--muted);text-align:center;margin-bottom:14px}
        .fl-row{display:flex;gap:10px}
        .fl-ghost{flex:1;background:transparent;border:1px solid var(--line);border-radius:12px;padding:12px;font-size:13px;font-weight:700;color:var(--text)}
        .fl-share{flex:1;background:var(--accent);color:#fff;border:none;border-radius:12px;padding:12px;font-size:13px;font-weight:800}
        .fl-hist-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
        .fl-hist-title{font-size:14px;font-weight:800}
        .fl-clear{border:none;background:transparent;color:var(--accent);font-size:12px;font-weight:700}
        .fl-hist-item{display:flex;justify-content:space-between;padding:8px 0;border-bottom:0.5px solid var(--line);font-size:13px}
        .fl-hist-item b{color:var(--accent)}
        .fl-anim{animation:slideUp .5s ease}
        @keyframes slideUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
      `}</style>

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
            {data.orig1.map((ch,i)=>(
              <span key={'1-'+i} className={'fl-chip '+(animChips.c1[i]?'cancel':'')}>{esc(ch)}</span>
            ))}
          </div>
          <div className="fl-chips">
            {data.orig2.map((ch,i)=>(
              <span key={'2-'+i} className={'fl-chip '+(animChips.c2[i]?'cancel':'')}>{esc(ch)}</span>
            ))}
          </div>

          {stage!=='idle' && (
            <div className="fl-note">
              {t.remain}: {data.n} {data.n===0 && `• ${t.identicalNote}`}
            </div>
          )}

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
                <button className="fl-share" onClick={shareResult}>{t.share}</button>
                <button className="fl-ghost" onClick={()=>{setName1('');setName2('');setData(null);setStage('idle');setShowFinal(false);}}>{t.tryAgain}</button>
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
    </div>
  );
                                                                                            }
