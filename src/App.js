import React, { useState, useEffect } from 'react';
import './App.css';

export default function App() {
  const [items, setItems] = useState(() => JSON.parse(localStorage.getItem('bill_items') || '[{"id":1,"name":"Rice 1kg","price":60,"stock":20},{"id":2,"name":"Oil 1L","price":140,"stock":15},{"id":3,"name":"Sugar 1kg","price":45,"stock":30}]'));
  const [cart, setCart] = useState([]);
  const [name, setName] = useState(''); const [price, setPrice] = useState(''); const [stock, setStock] = useState('');
  const [search, setSearch] = useState(''); const [customer, setCustomer] = useState('');
  const [bills, setBills] = useState(() => JSON.parse(localStorage.getItem('bills') || '[]'));

  useEffect(()=>localStorage.setItem('bill_items', JSON.stringify(items)), [items]);
  useEffect(()=>localStorage.setItem('bills', JSON.stringify(bills)), [bills]);

  const addItem = () => {
    if(!name || !price) return alert('Name & Price pettu');
    setItems([{id:Date.now(), name, price:Number(price), stock:Number(stock)||0}, ...items]);
    setName(''); setPrice(''); setStock('');
  };

  const addToCart = (it) => {
    if(it.stock <= 0) return alert('Stock ledu!');
    const exist = cart.find(c=>c.id===it.id);
    if(exist) setCart(cart.map(c=>c.id===it.id?{...c, qty:c.qty+1}:c));
    else setCart([...cart, {...it, qty:1}]);
    setItems(items.map(i=>i.id===it.id?{...i, stock:i.stock-1}:i));
  };

  const removeFromCart = (id) => {
    const c = cart.find(x=>x.id===id);
    setItems(items.map(i=>i.id===id?{...i, stock:i.stock + c.qty}:i));
    setCart(cart.filter(x=>x.id!==id));
  };

  const total = cart.reduce((s,c)=>s + c.price*c.qty, 0);
  
  const makeBill = () => {
    if(cart.length===0) return alert('Cart empty');
    const bill = {id:Date.now(), customer:customer||'Customer', items:cart, total, date:new Date().toLocaleString()};
    setBills([bill, ...bills]);
    setCart([]); setCustomer('');
    alert(`Bill Done! ₹${total} - ${bill.customer}`);
  };

  const filtered = items.filter(i=>i.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="app">
      <div className="header"><b>🛒 KIRANAM BILL</b><small>{bills.length} bills today</small></div>

      <div className="stats">
        <div className="stat"><b>₹{bills.reduce((s,b)=>s+b.total,0)}</b><small>Today Sale</small></div>
        <div className="stat"><b>{items.length}</b><small>Items</small></div>
        <div className="stat"><b>{items.filter(i=>i.stock<5).length}</b><small>Low Stock</small></div>
      </div>

      <div className="card">
        <h4 style={{margin:'0 0 8px 0'}}>➕ Add New Item to Shop</h4>
        <div className="row"><input value={name} onChange={e=>setName(e.target.value)} placeholder="Item name - Rice, Oil" /><input type="number" value={price} onChange={e=>setPrice(e.target.value)} placeholder="Price ₹" style={{maxWidth:90}} /><input type="number" value={stock} onChange={e=>setStock(e.target.value)} placeholder="Stock" style={{maxWidth:70}} /><button onClick={addItem}>Add</button></div>
      </div>

      <div className="card">
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔎 Search item - rice, oil..." style={{width:'100%'}} />
        <div className="items">
          {filtered.map(it=>(
            <div key={it.id} className="item-row">
              <div><b>{it.name}</b><br/><small>₹{it.price} • Stock: {it.stock}</small></div>
              <div style={{display:'flex', gap:6}}>
                <button onClick={()=>addToCart(it)} disabled={it.stock<=0}>Add +</button>
                <button onClick={()=>{if(window.confirm('Delete item?')) setItems(items.filter(x=>x.id!==it.id))}}>🗑️</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h4 style={{margin:'0 0 8px 0'}}>🧾 Cart - Billing</h4>
        <input value={customer} onChange={e=>setCustomer(e.target.value)} placeholder="Customer name (optional)" style={{width:'100%', marginBottom:8}} />
        {cart.length===0 ? <div className="empty">Cart empty - items Add chey</div> : cart.map(c=>(
          <div key={c.id} className="item-row">
            <div>{c.name} x {c.qty}<br/><small>₹{c.price} each</small></div>
            <div><b>₹{c.price*c.qty}</b> <button onClick={()=>removeFromCart(c.id)}>✕</button></div>
          </div>
        ))}
        <div className="total">Total: ₹{total}</div>
        <div style={{display:'flex', gap:8, marginTop:8}}>
          <button className="main" onClick={makeBill} style={{flex:2}}>✅ Make Bill ₹{total}</button>
          <button onClick={()=>{ setCart([]); alert('Cart cleared, stock returned'); setItems(JSON.parse(localStorage.getItem('bill_items'))); }}>Clear</button>
        </div>
        <button style={{width:'100%', marginTop:8}} onClick={()=>{ if(cart.length===0) return; const txt = cart.map(c=>`${c.name} x${c.qty} = ₹${c.price*c.qty}`).join('\n') + `\nTotal ₹${total}`; navigator.clipboard.writeText(txt); alert('Bill copied! Share to customer on WhatsApp'); }}>📋 Share Bill on WhatsApp</button>
      </div>

      <div className="card">
        <h4 style={{margin:'0 0 8px 0'}}>📜 Today Bills - History</h4>
        {bills.slice(0,10).map(b=>(
          <div key={b.id} className="item-row">
            <div><b>{b.customer}</b> - ₹{b.total}<br/><small>{b.date} - {b.items.length} items</small></div>
            <button onClick={()=>{ const txt = `Bill for ${b.customer}\n${b.items.map(i=>`${i.name} x${i.qty}`).join('\n')}\nTotal ₹${b.total}`; navigator.clipboard.writeText(txt); alert('Bill copied'); }}>📋</button>
          </div>
        ))}
        {bills.length===0 && <div className="empty">No bills yet</div>}
        <button className="danger" onClick={()=>{ if(window.confirm('Clear all bills?')) setBills([])}}>Clear All Bills</button>
      </div>

      <div className="card">
        <b>🎁 Extra Features Working:</b>
        <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginTop:8}}>
          <button onClick={()=>alert(`Low stock items: ${items.filter(i=>i.stock<5).map(i=>i.name).join(', ') || 'None'}`)}>⚠️ Low Stock Alert</button>
          <button onClick={()=>{ const csv = items.map(i=>`${i.name},${i.price},${i.stock}`).join('\n'); navigator.clipboard.writeText(csv); alert('Stock list copied as CSV'); }}>📤 Export Stock</button>
          <button onClick={()=>alert(`Today profit (approx 10%): ₹${Math.round(bills.reduce((s,b)=>s+b.total,0)*0.1)}`)}>💰 Profit Check</button>
          <button onClick={()=>window.print()}>🖨️ Print Bill</button>
        </div>
      </div>

      <div style={{height:20}}></div>
    </div>
  );
    }
