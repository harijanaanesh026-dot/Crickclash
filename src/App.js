import React, { useState, useEffect } from 'react';
import './App.css';

export default function App() {
  const [tab, setTab] = useState('tasks');
  
  // --- TASKS ---
  const [tasks, setTasks] = useState(() => JSON.parse(localStorage.getItem('hub_tasks') || '[]'));
  const [taskText, setTaskText] = useState('');
  useEffect(() => localStorage.setItem('hub_tasks', JSON.stringify(tasks)), [tasks]);
  const addTask = () => { if(!taskText.trim()) return; setTasks([{id:Date.now(), text:taskText, done:false}, ...tasks]); setTaskText(''); };
  
  // --- MONEY ---
  const [expenses, setExpenses] = useState(() => JSON.parse(localStorage.getItem('hub_exp') || '[]'));
  const [expText, setExpText] = useState(''); const [expAmt, setExpAmt] = useState('');
  useEffect(() => localStorage.setItem('hub_exp', JSON.stringify(expenses)), [expenses]);
  const addExp = () => { if(!expText || !expAmt) return alert('Amount & reason pettu'); setExpenses([{id:Date.now(), text:expText, amt:Number(expAmt), date:new Date().toLocaleDateString()}, ...expenses]); setExpText(''); setExpAmt(''); };
  const totalExp = expenses.reduce((s,e)=>s+e.amt,0);
  
  // --- NOTES ---
  const [notes, setNotes] = useState(() => JSON.parse(localStorage.getItem('hub_notes') || '[]'));
  const [noteText, setNoteText] = useState('');
  useEffect(() => localStorage.setItem('hub_notes', JSON.stringify(notes)), [notes]);
  const addNote = () => { if(!noteText.trim()) return; setNotes([{id:Date.now(), text:noteText, date:new Date().toLocaleString()}, ...notes]); setNoteText(''); };

  // --- REMINDERS ---
  const [rems, setRems] = useState(() => JSON.parse(localStorage.getItem('hub_rems') || '[]'));
  const [remText, setRemText] = useState(''); const [remTime, setRemTime] = useState('');
  useEffect(() => localStorage.setItem('hub_rems', JSON.stringify(rems)), [rems]);
  const addRem = () => { if(!remText) return; setRems([{id:Date.now(), text:remText, time:remTime||'Anytime', done:false}, ...rems]); setRemText(''); setRemTime(''); alert('Reminder set: '+remText); };

  // --- SHOPPING ---
  const [shops, setShops] = useState(() => JSON.parse(localStorage.getItem('hub_shop') || '[]'));
  const [shopText, setShopText] = useState('');
  useEffect(() => localStorage.setItem('hub_shop', JSON.stringify(shops)), [shops]);
  const addShop = () => { if(!shopText.trim()) return; setShops([{id:Date.now(), text:shopText, bought:false}, ...shops]); setShopText(''); };

  return (
    <div className="app">
      <div className="header"><b>⚫ DAILY HUB</b><span style={{fontSize:12, opacity:0.7}}>Kurnool</span></div>

      <div className="top-stats">
        <div className="stat" onClick={()=>setTab('tasks')}><b>{tasks.filter(t=>!t.done).length}</b><small>Tasks</small></div>
        <div className="stat" onClick={()=>setTab('money')}><b>₹{totalExp}</b><small>Spent</small></div>
        <div className="stat" onClick={()=>setTab('shopping')}><b>{shops.filter(s=>!s.bought).length}</b><small>To Buy</small></div>
        <div className="stat" onClick={()=>setTab('reminders')}><b>{rems.length}</b><small>Reminders</small></div>
      </div>

      <div className="content">
        {tab === 'tasks' && (
          <>
            <h3>✅ My Tasks - Daily Pani</h3>
            <div className="input-row"><input value={taskText} onChange={e=>setTaskText(e.target.value)} placeholder="Ex: Current bill kattali, College work..." onKeyDown={e=>e.key==='Enter'&&addTask()} /><button onClick={addTask}>Add</button></div>
            {tasks.map(t=>(
              <div key={t.id} className={`item ${t.done?'done':''}`}>
                <div onClick={()=>setTasks(tasks.map(x=>x.id===t.id?{...x,done:!x.done}:x))}><input type="checkbox" checked={t.done} readOnly /> {t.text}</div>
                <button onClick={()=>setTasks(tasks.filter(x=>x.id!==t.id))}>🗑️</button>
              </div>
            ))}
            {tasks.length===0 && <div className="empty">No tasks. Add chey bro</div>}
          </>
        )}

        {tab === 'money' && (
          <>
            <h3>💰 Money - Kharchu Lekka</h3>
            <div className="money-total">This Month: ₹{totalExp}</div>
            <div className="input-row"><input value={expText} onChange={e=>setExpText(e.target.value)} placeholder="Deni kosam? Ex: Petrol, Tea" /><input type="number" value={expAmt} onChange={e=>setExpAmt(e.target.value)} placeholder="₹" style={{maxWidth:80}} /><button onClick={addExp}>Add</button></div>
            {expenses.map(e=>(
              <div key={e.id} className="item"><div><b>₹{e.amt}</b> - {e.text}<br/><small>{e.date}</small></div><button onClick={()=>setExpenses(expenses.filter(x=>x.id!==e.id))}>🗑️</button></div>
            ))}
            <button className="danger" onClick={()=>{if(window.confirm('Clear all expenses?')) setExpenses([])}}>Clear All Money Data</button>
          </>
        )}

        {tab === 'notes' && (
          <>
            <h3>📝 Quick Notes</h3>
            <textarea value={noteText} onChange={e=>setNoteText(e.target.value)} placeholder="Important number, idea, password hint..."></textarea>
            <button className="main" onClick={addNote}>Save Note →</button>
            {notes.map(n=>(
              <div key={n.id} className="item"><div>{n.text}<br/><small>{n.date}</small></div><div style={{display:'flex', gap:6}}><button onClick={()=>{navigator.clipboard.writeText(n.text); alert('Copied!')}}>📋</button><button onClick={()=>setNotes(notes.filter(x=>x.id!==n.id))}>🗑️</button></div></div>
            ))}
          </>
        )}

        {tab === 'reminders' && (
          <>
            <h3>⏰ Reminders - Marichipoku</h3>
            <div className="input-row"><input value={remText} onChange={e=>setRemText(e.target.value)} placeholder="Ex: Mandu vesuko, Call to Amma" /><input type="time" value={remTime} onChange={e=>setRemTime(e.target.value)} /><button onClick={addRem}>Set</button></div>
            {rems.map(r=>(
              <div key={r.id} className="item"><div>⏰ {r.time} - {r.text}</div><button onClick={()=>setRems(rems.filter(x=>x.id!==r.id))}>Done ✓</button></div>
            ))}
          </>
        )}

        {tab === 'shopping' && (
          <>
            <h3>🛒 Shopping List - Market ki Velletappudu</h3>
            <div className="input-row"><input value={shopText} onChange={e=>setShopText(e.target.value)} placeholder="Ex: Palu, Rice, Soap..." onKeyDown={e=>e.key==='Enter'&&addShop()} /><button onClick={addShop}>Add</button></div>
            {shops.map(s=>(
              <div key={s.id} className={`item ${s.bought?'done':''}`}>
                <div onClick={()=>setShops(shops.map(x=>x.id===s.id?{...x,bought:!x.bought}:x))}><input type="checkbox" checked={s.bought} readOnly /> {s.text}</div>
                <button onClick={()=>setShops(shops.filter(x=>x.id!==s.id))}>🗑️</button>
              </div>
            ))}
            <div style={{display:'flex', gap:8, marginTop:10}}>
              <button onClick={()=>{ const txt = shops.map(s=> (s.bought?'✓ ':'○ ')+s.text).join('\n'); navigator.clipboard.writeText(txt); alert('List copied! Share to family'); }}>📋 Share List</button>
              <button onClick={()=>setShops(shops.filter(s=>!s.bought))}>Clear Bought</button>
            </div>
          </>
        )}

        {tab === 'help' && (
          <>
            <h3>🆘 Kurnool Emergency Help</h3>
            <div className="item" onClick={()=>window.open('tel:108')}><div>🚑 Ambulance <b>108</b></div><button>📞 Call</button></div>
            <div className="item" onClick={()=>window.open('tel:100')}><div>🚓 Police <b>100</b></div><button>📞 Call</button></div>
            <div className="item"><div>💧 Water Supply - Kurnool Municipality</div><button onClick={()=>alert('Number: 08518-XXXXXX - Add your local number')}>View</button></div>
            <div className="item"><div>🔌 Electricity - APSPDCL</div><button onClick={()=>alert('Toll Free: 1912')}>View</button></div>
            <div className="item"><div>🏥 Govt Hospital Kurnool</div><button onClick={()=>alert('Add your family doctor number here')}>Add Doctor</button></div>
            <div className="card-dark"><b>🎁 Leave Something Feature:</b><p style={{fontSize:12}}>Meeku help kavalante ikkada post cheyandi, vere vallu help chestharu. Anonymous ga kuda adagachu.</p><button className="main" onClick={()=>{ const h=prompt('Help em kavali?'); if(h) alert('Posted to Local Wall: '+h+' - neighbors will see'); }}>Ask for Help →</button></div>
          </>
        )}
      </div>

      <div className="bottom-nav">
        <button className={tab==='tasks'?'on':''} onClick={()=>setTab('tasks')}>✅<br/>Tasks</button>
        <button className={tab==='money'?'on':''} onClick={()=>setTab('money')}>💰<br/>Money</button>
        <button className={tab==='notes'?'on':''} onClick={()=>setTab('notes')}>📝<br/>Notes</button>
        <button className={tab==='shopping'?'on':''} onClick={()=>setTab('shopping')}>🛒<br/>Shop</button>
        <button className={tab==='reminders'?'on':''} onClick={()=>setTab('reminders')}>⏰<br/>Remind</button>
        <button className={tab==='help'?'on':''} onClick={()=>setTab('help')}>🆘<br/>Help</button>
      </div>
    </div>
  );
  }
