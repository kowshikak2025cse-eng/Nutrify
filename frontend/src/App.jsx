import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Activity, Apple, ArrowDownRight, ArrowRight, Bell, ChefHat, CircleHelp, ClipboardList, Flame, HeartPulse, LayoutDashboard, LogOut, Menu, Plus, Search, ShieldCheck, Sparkles, Users, Utensils, X } from 'lucide-react';
import api, { getUserFromToken, localDateString } from './api';

const blankFood = { name:'', category:'Fruits', image:'', servingSize:100, servingUnit:'g', calories:0, protein:0, carbs:0, fats:0, fiber:0, sugar:0, saturatedFat:0, cholesterol:0, sodium:0, potassium:0, vitaminC:0, calcium:0, iron:0, foodType:'Vegetarian' };
const today = new Date().toISOString().slice(0,10);
function isSameTrackDate(trackDate, selectedDate) {
  if (!trackDate || !selectedDate) return false;

  const value = String(trackDate);

  // ISO format: 2026-12-09
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10) === selectedDate;
  }

  // Existing format: 9/12/2026 (day/month/year)
  const [day, month, year] = value.split('/').map(Number);

  const selected = new Date(`${selectedDate}T00:00:00`);

  return (
    day === selected.getDate() &&
    month === selected.getMonth() + 1 &&
    year === selected.getFullYear()
  );
}
function App() {
  const navigate = useNavigate();
  const [token, setToken] = useState(localStorage.getItem('nutrify_token') || '');
  const [user, setUser] = useState(() => getUserFromToken(localStorage.getItem('nutrify_token') || ''));
  const [page, setPage] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [foods, setFoods] = useState([]);
  const [users, setUsers] = useState([]);
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedDate, setSelectedDate] = useState(today);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name:'', Age:'', email:'', password:'', height:'', weight:'', role:'user' });
  const [foodForm, setFoodForm] = useState(blankFood);
  const [quantity, setQuantity] = useState({});

  const isAdmin = user?.role === 'admin';
  const displayName = user?.email?.split('@')[0] || 'there';

  const flash = (message, isError = false) => {
    setNotice(isError ? '' : message); setError(isError ? message : '');
    window.setTimeout(() => { setNotice(''); setError(''); }, 4000);
  };

  async function loadFoods() {
    const response = await api.get('/foods/foods');
    setFoods(Array.isArray(response.data) ? response.data : []);
  }
  async function loadTracks() {
    if (!user?.id) return;
    const response = await api.get(`/tracks/mytrack/${user.id}`);
    setTracks(Array.isArray(response.data) ? response.data : []);
  }
  async function loadUsers() {
    const response = await api.get('/users/users');
    setUsers(Array.isArray(response.data) ? response.data : []);
  }
  async function refreshData() {
    if (!token || !user) return;
    setLoading(true); setError('');
    try {
      await loadFoods();
      await loadTracks();
      if (user.role === 'admin') await loadUsers();
    } catch (err) {
      const message = err.response?.data?.message || 'Could not load data. Check that your backend is running.';
      if (err.response?.status === 401) flash(message, true); else flash(message, true);
    } finally { setLoading(false); }
  }
  useEffect(() => { refreshData(); }, [token, user?.id, user?.role]);

  async function handleAuth(event) {
    event.preventDefault(); setLoading(true); setError('');
    try {
      if (authMode === 'register') {
        await api.post('/users/register', { ...authForm, Age:Number(authForm.Age), height:Number(authForm.height), weight:Number(authForm.weight) });
        flash('Account created. Please sign in.'); setAuthMode('login');
      } else {
        const response = await api.post('/users/login', { email:authForm.email, password:authForm.password });
        if (!response.data?.Token) throw new Error(response.data?.message || 'Login failed');
        const newToken = response.data.Token; const decoded = getUserFromToken(newToken);
        if (!decoded?.id || !decoded?.role) throw new Error('The login token did not contain the expected user details.');
        localStorage.setItem('nutrify_token', newToken); setToken(newToken); setUser(decoded); setPage('dashboard');
      }
    } catch (err) { flash(err.response?.data?.message || err.message || 'Something went wrong.', true); }
    finally { setLoading(false); }
  }
  function logout() { localStorage.removeItem('nutrify_token'); setToken(''); setUser(null); setFoods([]); setTracks([]); setUsers([]); setPage('dashboard'); }

  async function addToTrack(food) {
    const amount = Number(quantity[food._id] || 1);
    if (!Number.isFinite(amount) || amount <= 0) return flash('Enter a valid quantity.', true);
    try {
      await api.post('/tracks/addfoodTrack', { userId:user.id, foodId:food._id, date:localDateString(), quantity:amount });
      await loadTracks(); flash(`${food.name} added to your tracker.`);
    } catch (err) { flash(err.response?.data?.message || 'Could not add this food.', true); }
  }
  async function addFood(event) {
    event.preventDefault();
    try {
      const payload = { ...foodForm, servingSize:Number(foodForm.servingSize) };
      ['calories','protein','carbs','fats','fiber','sugar','saturatedFat','cholesterol','sodium','potassium','vitaminC','calcium','iron'].forEach(k => payload[k] = Number(payload[k]));
      await api.post('/foods/addNewDish', payload); await loadFoods(); setFoodForm(blankFood); flash('New food added successfully.'); setPage('foods');
    } catch (err) { flash(err.response?.data?.message || 'Could not add food. Check all required fields.', true); }
  }

const todayTracks = useMemo(
  () => tracks.filter(t => isSameTrackDate(t.date, selectedDate)),
  [tracks, selectedDate]
);


 const trackRows = todayTracks.map(track => ({
  ...track,
  food: typeof track.foodId === 'object'
    ? track.foodId
    : foods.find(f => f._id === track.foodId)
}));
const filteredFoods = foods.filter(food =>
    `${food.name || ''} ${food.category || ''}`
        .toLowerCase()
        .includes(search.toLowerCase())
);
const totals = trackRows.reduce(
  (sum, track) => {
    const food = track.food || {};

    return {
      calories: sum.calories + (Number(food.calories) || 0),
      protein: sum.protein + (Number(food.protein) || 0),
      carbs: sum.carbs + (Number(food.carbs) || 0),
      fats: sum.fats + (Number(food.fats) || 0)
    };
  },
  { calories: 0, protein: 0, carbs: 0, fat: 0 }
);

  if (!token || !user) return <AuthScreen mode={authMode} setMode={setAuthMode} form={authForm} setForm={setAuthForm} onSubmit={handleAuth} loading={loading} error={error} notice={notice} />;

  const userNav = [ ['dashboard','Overview',LayoutDashboard], ['foods','Explore food',Apple], ['tracker','My tracker',ClipboardList] ];
  const adminNav = [ ['dashboard','Overview',LayoutDashboard], ['users','Users',Users], ['foods','Food database',Apple], ['add-food','Add food',Plus] ];
  const navItems = isAdmin ? adminNav : userNav;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="brand"><span className="brand-mark"><Apple size={22}/></span><span>Nutrify<span className="brand-dot">.</span><small>WELLNESS, SIMPLIFIED</small></span><button className="mobile-close icon-button" onClick={() => setMobileOpen(false)}><X/></button></div>
      <div className="side-label">WORKSPACE</div>
      <nav className="side-nav">{navItems.map(([id,label,Icon]) => <button key={id} className={`nav-item ${page===id?'active':''}`} onClick={() => {setPage(id);setMobileOpen(false);}}><Icon size={18}/><span>{label}</span>{id==='add-food' && <span className="nav-plus">+</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><span className="help-icon"><HeartPulse size={19}/></span><strong>Small steps matter.</strong><p>Build healthy habits, one meal at a time.</p></div><div className="profile-mini"><div className="avatar">{displayName[0]?.toUpperCase()}</div><div className="profile-copy"><strong>{displayName}</strong><span>{isAdmin?'Administrator':'Member'}</span></div><button className="icon-button logout-button" title="Log out" onClick={logout}><LogOut size={18}/></button></div></div>
    </aside>
    {mobileOpen && <button className="scrim" onClick={() => setMobileOpen(false)} aria-label="Close menu"/>}
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu icon-button" onClick={() => setMobileOpen(true)}><Menu/></button><div><span className="eyebrow">{isAdmin?'ADMIN CONSOLE':'YOUR WELLNESS SPACE'}</span><h1>{pageTitle(page,isAdmin)}</h1></div></div><div className="topbar-right"><span className="date-pill">{new Date().toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</span><button className="notification icon-button" title="Notifications"><Bell size={19}/><i/></button><div className="top-avatar">{displayName[0]?.toUpperCase()}</div></div></header>
      <div className="content-wrap">
        {(notice || error) && <div className={`toast ${error?'toast-error':''}`}>{notice || error}<button onClick={() => {setNotice('');setError('')}}><X size={15}/></button></div>}
        {loading && <div className="loading-line"><span/> Loading your workspace…</div>}
        {page==='dashboard' && (isAdmin ? <AdminDashboard users={users} foods={foods} onAdd={() => setPage('add-food')}/> : <UserDashboard name={displayName} totals={totals} tracks={trackRows} foods={foods} onExplore={() => setPage('foods')} onTracker={() => setPage('tracker')}/>)}
        {page==='foods' && <FoodExplorer foods={filteredFoods} search={search} setSearch={setSearch} quantity={quantity} setQuantity={setQuantity} onAdd={addToTrack} isAdmin={isAdmin} onAddFood={() => setPage('add-food')}/>}
        {page==='tracker' && <Tracker rows={trackRows} totals={totals} selectedDate={selectedDate} setSelectedDate={setSelectedDate} foods={foods}/>}
        {page==='users' && isAdmin && <UsersPage users={users}/>}
        {page==='add-food' && isAdmin && <AddFoodPage form={foodForm} setForm={setFoodForm} onSubmit={addFood}/>}
      </div>
      <footer className="footer">© {new Date().getFullYear()} Nutrify <span>Made for healthier everyday choices</span></footer>
    </main>
  </div>;
}

function pageTitle(page,isAdmin) { return ({dashboard:isAdmin?'Admin overview':'Your dashboard',foods:isAdmin?'Food database':'Explore foods',tracker:'My food tracker',users:'Registered users','add-food':'Add a new food'})[page] || 'Nutrify'; }

function AuthScreen({mode,setMode,form,setForm,onSubmit,loading,error,notice}) {
  const registering = mode==='register';
  const update = e => setForm({...form,[e.target.name]:e.target.value});
  return <div className="auth-layout"><section className="auth-visual"><div className="auth-brand"><span className="brand-mark"><Apple/></span>Nutrify<span className="brand-dot">.</span></div><div className="auth-message"><span className="eyebrow light">A HEALTHIER YOU STARTS HERE</span><h1>Eat well.<br/><em>Live well.</em></h1><p>Your everyday companion for mindful eating, balanced nutrition and better habits.</p><div className="auth-stats"><div><strong>01</strong><span>Track your meals</span></div><div><strong>02</strong><span>Know your nutrients</span></div><div><strong>03</strong><span>Build better habits</span></div></div></div><div className="auth-orbit orbit-one"/><div className="auth-orbit orbit-two"/><div className="auth-leaf">✳</div></section>
    <section className="auth-panel"><div className="auth-form-wrap"><div className="mobile-auth-brand"><span className="brand-mark"><Apple/></span>Nutrify<span className="brand-dot">.</span></div><span className="eyebrow">WELCOME {registering?'ABOARD':'BACK'}</span><h2>{registering?'Create your account':'Welcome back'}</h2><p className="muted">{registering?'Enter your details to start your wellness journey.':'Sign in to continue your wellness journey.'}</p>
      {(error||notice) && <div className={`form-alert ${error?'toast-error':''}`}>{error||notice}</div>}
      <form onSubmit={onSubmit} className="auth-form">
        {registering && <><Field label="Full name"><input name="name" value={form.name} onChange={update} placeholder="Your name" minLength="3" required/></Field><div className="form-grid"><Field label="Age"><input type="number" name="Age" value={form.Age} onChange={update} min="16" placeholder="Age" required/></Field><Field label="Height (cm)"><input type="number" name="height" value={form.height} onChange={update} placeholder="e.g. 165" required/></Field></div><Field label="Weight (kg)"><input type="number" name="weight" value={form.weight} onChange={update} placeholder="e.g. 60" required/></Field></>}
        <Field label="Email address"><input type="email" name="email" value={form.email} onChange={update} placeholder="you@example.com" required/></Field>
        <Field label="Password"><input type="password" name="password" value={form.password} onChange={update} placeholder="At least 8 characters" minLength="8" required/></Field>
        {registering && <Field label="Account type"><select name="role" value={form.role} onChange={update}><option value="user">User</option><option value="admin">Admin</option></select><small className="field-note">For a real deployment, admin accounts should be created by an existing administrator, not through public registration.</small></Field>}
        <button className="primary-button auth-submit" disabled={loading}>{loading?'Please wait…':registering?'Create account':'Sign in'} <ArrowRight size={17}/></button>
      </form><p className="auth-switch">{registering?'Already have an account?':'New to Nutrify?'} <button onClick={() => setMode(registering?'login':'register')}>{registering?'Sign in':'Create an account'}</button></p><div className="secure-note"><ShieldCheck size={15}/> Your account details are protected</div>
    </div></section></div>;
}
function Field({label,children}) { return <label className="field"><span>{label}</span>{children}</label>; }

function UserDashboard({name,totals,tracks,foods,onExplore,onTracker}) {
  const calorieGoal=2000; const progress=Math.min(100,totals.calories/calorieGoal*100);
  return <><section className="welcome-row"><div><span className="eyebrow">{new Date().toLocaleDateString('en-IN',{weekday:'long',month:'long',day:'numeric'})}</span><h2>Good day, {name} <span className="wave">✦</span></h2><p>Every mindful choice adds up. Here's your nutrition snapshot.</p></div><button className="secondary-button" onClick={onExplore}><Plus size={17}/> Log a meal</button></section>
    <section className="hero-card"><div className="hero-copy"><span className="hero-tag"><Sparkles size={14}/> DAILY WELLNESS</span><h2>Make every meal<br/>a <em>good choice.</em></h2><p>Discover foods, understand your nutrition and keep your wellness journey moving.</p><button className="hero-button" onClick={onExplore}>Explore foods <ArrowRight size={16}/></button></div><div className="hero-art"><div className="hero-circle circle-back"/><div className="hero-circle circle-front"><span>🥑</span></div><span className="floating-leaf leaf-a">✳</span><span className="floating-leaf leaf-b">✦</span><span className="art-caption">FRESH • BALANCED • YOU</span></div></section>
    <div className="section-heading"><div><span className="eyebrow">TODAY AT A GLANCE</span><h3>Your nutrition summary</h3></div><button className="text-button" onClick={onTracker}>View tracker <ArrowRight size={15}/></button></div>
    <section className="stats-grid"><div className="stat-card calorie-card"><div className="stat-top"><span className="stat-icon orange"><Flame size={19}/></span><span className="stat-label">Calories consumed</span></div><div className="stat-value">{Math.round(totals.calories)} <small>kcal</small></div><div className="progress-track"><span style={{width:`${progress}%`}}/></div><div className="stat-foot"><span>{Math.round(progress)}% of sample 2,000 kcal reference</span><span>{tracks.length} meals</span></div></div><MetricCard label="Protein" value={totals.protein} unit="g" icon="◈" color="green"/><MetricCard label="Carbs" value={totals.carbs} unit="g" icon="⌁" color="purple"/><MetricCard label="Fats" value={totals.fats} unit="g" icon="◉" color="yellow"/></section>
    <div className="section-heading recent-heading"><div><span className="eyebrow">YOUR FOOD DIARY</span><h3>Recently tracked</h3></div><button className="text-button" onClick={onTracker}>See all <ArrowRight size={15}/></button></div>
    <section className="recent-list">{tracks.length ? tracks.slice(0,4).map((row,i)=><FoodTrackRow key={row._id||i} row={row}/>) : <EmptyState icon={<Utensils/>} title="Your food diary is empty" text="Explore the food library and add your first meal." action="Explore foods" onClick={onExplore}/>}</section>
    <section className="tip-banner"><span className="tip-icon"><HeartPulse size={20}/></span><div><strong>A gentle reminder</strong><p>Nutrition is about consistency, not perfection. Focus on balanced meals and habits that feel good.</p></div><Sparkles className="tip-sparkle" size={22}/></section>
  </>;
}
function MetricCard({label,value,unit,icon,color}) { return <div className="stat-card"><div className="stat-top"><span className={`stat-icon ${color}`}>{icon}</span><span className="stat-label">{label}</span></div><div className="stat-value">{Math.round(value)} <small>{unit}</small></div><div className="metric-foot">Total from your tracked foods</div></div>; }
function AdminDashboard({users,foods,onAdd}) { return <><section className="welcome-row"><div><span className="eyebrow">NUTRIFY MANAGEMENT</span><h2>Welcome, administrator <span className="wave">✦</span></h2><p>Keep your food library organised and your community in view.</p></div><button className="primary-button" onClick={onAdd}><Plus size={17}/> Add new food</button></section><div className="admin-banner"><div><span className="hero-tag"><ShieldCheck size={14}/> ADMIN WORKSPACE</span><h2>Healthy communities<br/>start with <em>good data.</em></h2><p>Manage your members and maintain the food database from one place.</p></div><div className="admin-banner-icon"><Users size={72}/></div></div><section className="stats-grid admin-stats"><div className="stat-card"><span className="stat-icon green"><Users/></span><div className="stat-value">{users.length}</div><span className="stat-label">Registered users</span></div><div className="stat-card"><span className="stat-icon orange"><Apple/></span><div className="stat-value">{foods.length}</div><span className="stat-label">Food items</span></div><div className="stat-card"><span className="stat-icon purple"><Activity/></span><div className="stat-value">{users.filter(u=>u.role==='admin').length}</div><span className="stat-label">Administrators</span></div><div className="stat-card"><span className="stat-icon yellow"><ChefHat/></span><div className="stat-value">{new Set(foods.map(f=>f.category)).size}</div><span className="stat-label">Food categories</span></div></section><div className="section-heading"><div><span className="eyebrow">DATABASE PREVIEW</span><h3>Recently added foods</h3></div><button className="text-button" onClick={onAdd}>Add food <ArrowRight size={15}/></button></div><div className="food-grid">{foods.slice(0,3).map(food=><FoodCard key={food._id} food={food} admin/>)}</div></>; }

function FoodExplorer({foods,search,setSearch,quantity,setQuantity,onAdd,isAdmin,onAddFood}) { return <><div className="page-intro"><div><span className="eyebrow">FOOD LIBRARY</span><h2>{isAdmin?'Manage your food collection':'Find something nourishing'}</h2><p>{isAdmin?'Browse the foods available to Nutrify members.':'Explore the food library and add meals to your daily tracker.'}</p></div>{isAdmin&&<button className="primary-button" onClick={onAddFood}><Plus size={17}/> Add food</button>}</div><div className="search-bar"><Search size={19}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by food name or category…"/><span>{foods.length} items</span></div>{foods.length?<div className="food-grid">{foods.map(food=><FoodCard key={food._id} food={food} quantity={quantity[food._id]||1} setQuantity={v=>setQuantity({...quantity,[food._id]:v})} onAdd={()=>onAdd(food)} admin={isAdmin}/>)}</div>:<EmptyState icon={<Search/>} title="No foods found" text="Try a different food name or category."/>}</>; }
function FoodCard({food,quantity=1,setQuantity,onAdd,admin=false}) { return <article className="food-card"><div className="food-image-wrap">{food.image?<img src={food.image} alt={food.name} onError={e=>{e.currentTarget.style.display='none';}}/>:<div className="food-placeholder"><Apple size={34}/></div>}<span className="category-chip">{food.category}</span></div><div className="food-card-body"><div className="food-title-row"><h3>{food.name}</h3><span className="food-type">{food.foodType==='Vegetarian'?'● Veg':'● Non-veg'}</span></div><p className="serving">Per {food.servingSize||100}{food.servingUnit||'g'} serving</p><div className="food-calories"><Flame size={16}/><strong>{food.calories}</strong><span>kcal</span></div><div className="macro-row"><span><b>{food.protein}g</b> protein</span><span><b>{food.carbs}g</b> carbs</span><span><b>{food.fats}g</b> fats</span></div>{!admin&&<div className="food-action"><label className="quantity-control"><span>Qty</span><input type="number" min="0.1" step="0.1" value={quantity} onChange={e=>setQuantity(e.target.value)}/></label><button className="add-button" onClick={onAdd}><Plus size={16}/> Add</button></div>}</div></article>; }

function Tracker({rows,totals,selectedDate,setSelectedDate,foods}) { return <><div className="page-intro"><div><span className="eyebrow">YOUR FOOD DIARY</span><h2>Track your daily nutrition</h2><p>Review the foods you've added and their nutrition totals.</p></div><label className="date-select">Choose date<input type="date" value={selectedDate} onChange={e=>setSelectedDate(e.target.value)}/></label></div><section className="stats-grid tracker-stats"><div className="stat-card"><span className="stat-label">Calories</span><div className="stat-value">{Math.round(totals.calories)} <small>kcal</small></div></div><MetricCard label="Protein" value={totals.protein} unit="g" icon="◈" color="green"/><MetricCard label="Carbs" value={totals.carbs} unit="g" icon="⌁" color="purple"/><MetricCard label="Fats" value={totals.fats} unit="g" icon="◉" color="yellow"/></section><div className="section-heading"><div><span className="eyebrow">MEALS & SNACKS</span><h3>{rows.length} tracked item{rows.length===1?'':'s'}</h3></div></div><section className="recent-list">{rows.length?rows.map((row,i)=><FoodTrackRow key={row._id||i} row={row}/>):<EmptyState icon={<ClipboardList/>} title="Nothing tracked for this date" text="Choose today or another date, then add foods from Explore food."/>}</section></>; }
function FoodTrackRow({row}) { const food=typeof row.food==='object'?row.food:null; return <div className="track-row"><div className="track-thumb">{food?.image?<img src={food.image} alt=""/>:<Apple size={21}/>}</div><div className="track-food-copy"><strong>{food?.name||'Food item'}</strong><span>{food?.category||'Tracked food'} · Quantity {row.quantity}</span></div><div className="track-nutrition"><strong>{Math.round((food?.calories||0)*Number(row.quantity||1))} kcal</strong><span>{Math.round((food?.protein||0)*Number(row.quantity||1))}g protein</span></div></div>; }
function UsersPage({users}) { return <><div className="page-intro"><div><span className="eyebrow">COMMUNITY</span><h2>Your registered members</h2><p>View the accounts registered in the Nutrify application.</p></div><span className="count-pill"><Users size={15}/>{users.length} accounts</span></div><div className="table-card"><div className="table-scroll"><table><thead><tr><th>MEMBER</th><th>EMAIL</th><th>AGE</th><th>HEIGHT</th><th>WEIGHT</th><th>ROLE</th></tr></thead><tbody>{users.map(u=><tr key={u._id}><td><div className="table-person"><span className="avatar">{u.name?.[0]?.toUpperCase()||'U'}</span><strong>{u.name}</strong></div></td><td>{u.email}</td><td>{u.Age??'—'}</td><td>{u.height?`${u.height} cm`:'—'}</td><td>{u.weight?`${u.weight} kg`:'—'}</td><td><span className={`role-pill ${u.role==='admin'?'role-admin':''}`}>{u.role}</span></td></tr>)}</tbody></table></div>{!users.length&&<p className="table-empty">No users found.</p>}</div></>; }
const foodFields=[['name','Food name','text'],['image','Image URL','url'],['servingSize','Serving size','number'],['servingUnit','Serving unit','text'],['calories','Calories (kcal)','number'],['protein','Protein (g)','number'],['carbs','Carbs (g)','number'],['fats','Fats (g)','number'],['fiber','Fiber (g)','number'],['sugar','Sugar (g)','number'],['saturatedFat','Saturated fat (g)','number'],['cholesterol','Cholesterol (mg)','number'],['sodium','Sodium (mg)','number'],['potassium','Potassium (mg)','number'],['vitaminC','Vitamin C (mg)','number'],['calcium','Calcium (mg)','number'],['iron','Iron (mg)','number']];
function AddFoodPage({form,setForm,onSubmit}) { const update=e=>setForm({...form,[e.target.name]:e.target.value}); return <><div className="page-intro"><div><span className="eyebrow">FOOD DATABASE</span><h2>Add a new food item</h2><p>Enter the food details and nutritional values to add it to the library.</p></div></div><form className="add-food-form" onSubmit={onSubmit}><div className="form-section-title"><span className="form-section-icon"><Apple size={18}/></span><div><h3>Food information</h3><p>Basic details shown in the food library.</p></div></div><div className="food-form-grid">{foodFields.map(([name,label,type])=><Field key={name} label={label}><input name={name} type={type} min={type==='number'?'0':undefined} step={type==='number'?'any':undefined} value={form[name]} onChange={update} required/></Field>)}<Field label="Category"><select name="category" value={form.category} onChange={update}>{['Grains','Fruits','Indian Dishes','Vegetables','Nuts','Protein','Diary'].map(v=><option key={v}>{v}</option>)}</select></Field><Field label="Food type"><select name="foodType" value={form.foodType} onChange={update}><option>Vegetarian</option><option>Non-Vegetarian</option></select></Field></div><div className="form-actions"><span>All fields are required by your current backend schema.</span><button className="primary-button"><Plus size={17}/> Save food item</button></div></form></>; }
function EmptyState({icon,title,text,action,onClick}) { return <div className="empty-state"><span className="empty-icon">{icon}</span><h3>{title}</h3><p>{text}</p>{action&&<button className="secondary-button" onClick={onClick}>{action} <ArrowRight size={15}/></button>}</div>; }

export default App;
