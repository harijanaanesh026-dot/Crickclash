import React, { useState } from 'react';
import './App.css';

function App() {
  const [profile] = useState({
    id: 'me', name: 'You', username: 'your_wall',
    photo: 'https://i.pravatar.cc/150?img=68',
    bio: 'My life on my Wall 🧱',
    interests: ['Music', 'Trips', 'Memories']
  });

  const [privacy, setPrivacy] = useState('friends');
  const [customization, setCustomization] = useState({
    background: '#fffbe6', theme: 'light', layout: 'grid'
  });

  const [wallPosts, setWallPosts] = useState([]);
  const [newPost, setNewPost] = useState({ type: 'text', content: '' });
  const [comments, setComments] = useState({});
  const [wallAdditions, setWallAdditions] = useState([]);

  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([
    { id: 1, name: 'Aarav', username: 'aarav_23', photo: 'https://i.pravatar.cc/150?img=12' }
  ]);
  const [discoverUsers] = useState([
    { id: 101, name: 'Sneha', username: 'sneha.wall', interests: ['Music'] },
    { id: 102, name: 'Vikram', username: 'vikram', interests: ['Trips'] }
  ]);

  const [notifications, setNotifications] = useState([{ id: 1, text: 'Welcome to Padosi Wall! 🧱' }]);
  const [sharedWalls, setSharedWalls] = useState([
    { id: 'sw1', title: 'Goa Trip 2025', members: ['You', 'Aarav'], posts: [] }
  ]);
  const [blockedUsers, setBlockedUsers] = useState([]);
  const myWallLink = `https://padosi.app/wall/${profile.username}`;

  const addToMyWall = () => {
    if (!newPost.content.trim()) return alert('Content enter chey');
    const post = { id: Date.now(), type: newPost.type, content: newPost.content, author: 'me', date: new Date().toISOString(), pinned: false, reactions: [] };
    setWallPosts([post, ...wallPosts]);
    setNewPost({ type: 'text', content: '' });
    setNotifications([{ id: Date.now(), text: `You added ${post.type} to your Wall` }, ...notifications]);
  };

  const acceptRequest = (id) => {
    const req = requests.find(r => r.id === id);
    setFriends([...friends, req]);
    setRequests(requests.filter(r => r.id !== id));
  };

  const addComment = (postId, text) => {
    if (!text.trim()) return;
    const updated = { ...comments }; if (!updated[postId]) updated[postId] = [];
    updated[postId].push({ id: Date.now(), text, user: 'You' }); setComments(updated);
  };

  const addReaction = (postId) => setWallPosts(wallPosts.map(p => p.id === postId ? { ...p, reactions: [...(p.reactions || []), '❤️'] } : p));
  const togglePin = (id) => setWallPosts(wallPosts.map(p => p.id === id ? { ...p, pinned: !p.pinned } : p));
  const blockUser = (userId) => { setBlockedUsers([...blockedUsers, userId]); setFriends(friends.filter(f => f.id !== userId)); };
  const reportContent = (postId) => alert(`Post ${postId} reported. Safety team will review.`);

  return (
    <div style={{ background: customization.background, minHeight: '100vh' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', background: '#fff', borderBottom: '1px solid #eee', position: 'sticky', top: 0, zIndex: 10 }}>
        <h2 style={{ margin: 0 }}>🧱 Padosi Wall</h2>
        <div style={{ display: 'flex', gap: 8 }}><button onClick={() => { navigator.clipboard.writeText(myWallLink); alert('Copied! ' + myWallLink); }}>🔗 Share My Wall</button><span>🔔 {notifications.length}</span></div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr 320px', gap: 16, padding: 16, maxWidth: 1400, margin: '0 auto' }}>
        <aside>
          <div className="card">
            <img src={profile.photo} width={80} height={80} style={{ borderRadius: '50%' }} alt="profile" />
            <h3 style={{ margin: '8px 0 0 0' }}>{profile.name}</h3><p style={{ margin: 0, color: '#666' }}>@{profile.username}</p><p>{profile.bio}</p>
            <p><b>Interests:</b> {profile.interests.join(', ')}</p>
            <select value={privacy} onChange={e => setPrivacy(e.target.value)} style={{ width: '100%', marginTop: 8 }}>
              <option value="public">🌍 Public</option><option value="friends">👥 Friends only</option><option value="selected">🔒 Selected people</option>
            </select>
          </div>
          <div className="card">
            <h4>🎨 Wall Customization</h4>
            <label>Theme: <select value={customization.theme} onChange={e => setCustomization({...customization, theme: e.target.value})}><option value="light">Light</option><option value="dark">Dark</option><option value="retro">Retro</option></select></label><br/>
            <label>Layout: <select value={customization.layout} onChange={e => setCustomization({...customization, layout: e.target.value})}><option value="grid">Grid</option><option value="list">List</option><option value="masonry">Masonry</option></select></label><br/>
            <label>BG: <input type="color" value={customization.background} onChange={e => setCustomization({...customization, background: e.target.value})} /></label>
          </div>
          <div className="card">
            <h4>👥 Friends ({friends.length})</h4>
            {friends.map(f => <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}><span>{f.name}</span><button onClick={() => blockUser(f.id)}>Block</button></div>)}
            <h4>Requests</h4>{requests.map(r => <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}><span>{r.name}</span><button onClick={() => acceptRequest(r.id)}>Accept</button></div>)}
          </div>
        </aside>

        <main>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>🧱 My Wall + ✨ Daily Drop</h3>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <select value={newPost.type} onChange={e => setNewPost({...newPost, type: e.target.value})}>
                <option value="text">Text</option><option value="photo">Photo</option><option value="video">Video</option><option value="music">Music</option><option value="question">Question</option><option value="poll">Poll</option>
              </select>
              <button onClick={addToMyWall} style={{ background: '#000', color: '#fff', flex: 1 }}>Add to Wall</button>
            </div>
            <textarea placeholder={`Write ${newPost.type}...`} value={newPost.content} onChange={e => setNewPost({...newPost, content: e.target.value})} style={{ width: '100%', height: 90 }} />
          </div>

          <div className="card" style={{ border: '2px dashed #ff6b6b' }}>
            <h3 style={{ marginTop: 0 }}>🎁 Leave Something</h3>
            <button onClick={() => setWallAdditions([{id: Date.now(), from: 'Aarav', type: 'message', content: 'Amazing wall bro! 🔥', anonymous: false, date: new Date().toISOString()}, ...wallAdditions])}>Test Friend Drop</button>
            <button onClick={() => setWallAdditions([{id: Date.now(), from: 'Anonymous', type: 'question', content: 'What is your fav song?', anonymous: true, date: new Date().toISOString()}, ...wallAdditions])} style={{ marginLeft: 8 }}>Test Anonymous Drop</button>
            {wallAdditions.map(a => (
              <div key={a.id} style={{ background: '#fff8f8', padding: 10, borderRadius: 8, marginTop: 10 }}>
                <small>{a.anonymous ? '🎁 Anonymous Drop' : `🎁 ${a.from}`} left {a.type}</small><p style={{ margin: '4px 0' }}>{a.content}</p>
                <button onClick={() => reportContent(a.id)}>Report</button>
              </div>
            ))}
          </div>

          <div>
            {wallPosts.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', color: '#888' }}><h3>Your Wall is empty</h3><p>Text, photo, video, music, question, poll - start posting! Pinned posts on top</p></div>
            ) : wallPosts.sort((a,b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)).map(post => (
              <div key={post.id} className="card" style={{ borderLeft: post.pinned ? '4px solid gold' : '1px solid #eee' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><small style={{ textTransform: 'uppercase', color: '#888' }}>{post.type} • {new Date(post.date).toLocaleString()} {post.pinned && '📌 PINNED'}</small><button onClick={() => reportContent(post.id)} style={{ fontSize: 10 }}>🛡️</button></div>
                <p style={{ fontSize: 16 }}>{post.content}</p>
                {post.type === 'poll' && <div style={{ background: '#f5f5f5', padding: 8, borderRadius: 8 }}>Poll: Yes / No</div>}
                <div style={{ display: 'flex', gap: 8 }}><button onClick={() => addReaction(post.id)}>❤️ {post.reactions?.length || 0}</button><button onClick={() => togglePin(post.id)}>{post.pinned ? 'Unpin' : '📌 Pin'}</button><button onClick={() => setWallPosts(wallPosts.filter(p => p.id !== post.id))}>Delete</button></div>
                <div style={{ marginTop: 10, borderTop: '1px solid #eee', paddingTop: 8 }}>
                  {(comments[post.id] || []).map(c => <div key={c.id} style={{ fontSize: 13, padding: '4px 0' }}><b>{c.user}:</b> {c.text}</div>)}
                  <input placeholder="💬 Comment / reply / @mention..." style={{ width: '100%', marginTop: 6 }} onKeyDown={e => { if(e.key === 'Enter') { addComment(post.id, e.target.value); e.target.value=''; } }} />
                </div>
              </div>
            ))}
          </div>
        </main>

        <aside>
          <div className="card">
            <h4 style={{ marginTop: 0 }}>🔎 Discover</h4>
            <input placeholder="Find people, Walls, interests..." style={{ width: '100%' }} />
            {discoverUsers.map(u => (
              <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
                <div><b>{u.name}</b><br/><small>@{u.username} • {u.interests[0]}</small></div><button onClick={() => setRequests([...requests, u])}>Connect</button>
              </div>
            ))}
          </div>
          <div className="card">
            <h4 style={{ marginTop: 0 }}>👥 Shared Wall</h4>
            <p style={{ fontSize: 11 }}>Multiple people → one Wall for Trips, Birthdays, Events, Groups, Memories</p>
            {sharedWalls.map(sw => <div key={sw.id} style={{ padding: 8, background: '#f5f5f5', borderRadius: 8, marginBottom: 8 }}><b>{sw.title}</b><br/><small>{sw.members.join(', ')}</small></div>)}
            <button onClick={() => { const t = prompt('Shared Wall name?'); if(t) setSharedWalls([...sharedWalls, { id: Date.now().toString(), title: t, members: ['You'], posts: [] }]); }} style={{ width: '100%' }}>+ Create Shared Wall</button>
          </div>
          <div className="card">
            <h4 style={{ marginTop: 0 }}>🔗 Share My Wall</h4>
            <p style={{ fontSize: 11, wordBreak: 'break-all', background: '#f9f9f9', padding: 8, borderRadius: 6 }}>{myWallLink}</p>
            <button onClick={() => { navigator.clipboard.writeText(myWallLink); alert('Link copied!'); }} style={{ flex: 1, width: '100%' }}>Copy Link - Visitors can connect</button>
          </div>
          <div className="card">
            <h4 style={{ marginTop: 0 }}>🔔 Live Activity</h4>
            {notifications.map(n => <div key={n.id} style={{ fontSize: 12, padding: '6px 0', borderBottom: '1px solid #f5f5f5' }}>• {n.text}</div>)}
          </div>
          <div className="card">
            <h4 style={{ marginTop: 0 }}>📸 Memories</h4>
            <p style={{ fontSize: 12 }}>Old posts, “On this day”, Personal memories</p><button style={{ width: '100%' }}>View Wall History</button>
            <h4>🏆 Weekly Highlights</h4><p style={{ fontSize: 11 }}>Interesting Walls, Best memories, Most active shared Walls. No appearance ranking.</p>
          </div>
          <div className="card">
            <h4 style={{ marginTop: 0 }}>🛡️ Safety + 🔒 Privacy</h4>
            <p style={{ fontSize: 12 }}>Privacy: {privacy}</p>
            <ul style={{ fontSize: 11, paddingLeft: 16 }}><li>Report content</li><li>Block users</li><li>Spam protection</li><li>Abuse prevention</li><li>Anonymous Drop privacy controls</li></ul>
            <button onClick={() => setBlockedUsers([])} style={{ width: '100%', fontSize: 11 }}>Clear Blocked ({blockedUsers.length})</button>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default App;
