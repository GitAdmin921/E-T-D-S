import React,{useEffect,useMemo,useState} from "react";
import {Activity,AlertTriangle,Bell,Building2,CheckCircle2,Cpu,LayoutDashboard,LogOut,MapPinned,Menu,Moon,Network,RefreshCw,Search,Settings,ShieldCheck,Sun,Wifi,WifiOff,X,Zap,BrainCircuit,ArrowUpRight,Clock3,Radio} from "lucide-react";
import {Area,AreaChart,CartesianGrid,ResponsiveContainer,Tooltip,XAxis,YAxis} from "recharts";
import {api,clearToken,login,token,wsUrl} from "./api";
import {makePreviewData,nextPreviewReadings} from './previewData';
import {formatTime,mergeReadings} from './telemetry';
import MeterDashboard from './MeterDashboard';
const AssetMap=React.lazy(()=>import('./AssetMap'));

const staticPreview=import.meta.env.VITE_STATIC_PREVIEW==='true';
const previewMode=staticPreview||new URLSearchParams(window.location.search).get('preview')==='1';
import OperationsOverview from './OperationsOverview';
import WorkspaceHeader from './WorkspaceHeader';

function Login({done}) {
 const [u,setU]=useState("admin"),[p,setP]=useState(""),[err,setErr]=useState(""),[busy,setBusy]=useState(false);
 async function submit(e){e.preventDefault();setBusy(true);setErr("");try{done(await login(u,p));}catch(x){setErr(x.message);}finally{setBusy(false);}}
 return <div className="login"><section className="loginHero"><div className="logo"><Zap/> ETDS</div><span className="eyebrow">SMART GRID INTELLIGENCE</span><h1>Powering a more<br/><em>aware network.</em></h1><p>One connected view across devices, distribution zones and electrical events.</p><div className="orb"><Zap size={34}/></div><small>DETECT · VERIFY · ALERT · PROTECT</small></section><form className="loginForm" onSubmit={submit}><span className="eyebrow">SECURE WORKSPACE</span><h2>Welcome back</h2><p>Sign in to your ETDS control center.</p><label>Username<input value={u} onChange={e=>setU(e.target.value)}/></label><label>Password<input type="password" value={p} onChange={e=>setP(e.target.value)}/></label>{err&&<div className="error">{err}</div>}<button className="primary" disabled={busy}>{busy?"Signing in…":"Sign in securely"}</button><small>Use the administrator credentials configured for your backend.</small><button type="button" className="previewLink" onClick={()=>{window.location.search='?preview=1'}}>Explore sample dashboard</button></form></div>
}
function Metric({title,value,icon:Icon,tone,sub}){return <article className="metric"><div className={"metricIcon "+tone}><Icon size={19}/></div><span>{title}</span><strong>{value??"—"}</strong><small>{sub}</small></article>}
function App(){
 const [auth,setAuth]=useState(previewMode||!!token()),[user,setUser]=useState(previewMode?{username:"preview",role:"local preview"}:null),[theme,setTheme]=useState(localStorage.getItem("etds_theme")||"dark"),[page,setPage]=useState("Overview"),[mobile,setMobile]=useState(false),[live,setLive]=useState(false),[toast,setToast]=useState(""),[search,setSearch]=useState("");
 const [d,setD]=useState(()=>previewMode?makePreviewData():{summary:{},devices:[],alerts:[],telemetry:[]});
 const [selectedMeter,setSelectedMeter]=useState('');
 useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem("etds_theme",theme)},[theme]);
 async function refresh(){if(previewMode){setToast("Sample data refreshed");return;}try{const [summary,devices,alerts,telemetry]=await Promise.all([api("/api/dashboard/summary"),api("/api/devices"),api("/api/alerts"),api("/api/telemetry?limit=500")]);setD(old=>({summary,devices,alerts,telemetry:mergeReadings(old.telemetry,telemetry).slice(0,500)}));}catch(e){setToast(e.message);}}
 useEffect(()=>{if(!auth||previewMode)return;api("/api/auth/me").then(setUser).then(refresh).catch(()=>{clearToken();setAuth(false);});},[auth]);
 useEffect(()=>{if(!auth||previewMode)return;const timer=setInterval(refresh,30000);return()=>clearInterval(timer);},[auth]);
 useEffect(()=>{if(!auth||previewMode)return;let ws,timer,stop=false;const connect=()=>{if(stop)return;ws=new WebSocket(wsUrl());ws.onopen=()=>{ws.send(JSON.stringify({type:"auth",token:token()}));};ws.onclose=(event)=>{setLive(false);if(event.code===4401){clearToken();setAuth(false);return;}if(!stop)timer=setTimeout(connect,2500)};ws.onerror=()=>ws.close();ws.onmessage=e=>{
   let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.type==="connected"){setLive(true);refresh();return;}
   if(m.type==="telemetry"&&m.device_id&&m.readings){
     setD(old=>({...old,telemetry:mergeReadings([m],old.telemetry).slice(0,500),
       devices:old.devices.map(d=>d.device_id===m.device_id?{...d,last_seen:new Date().toISOString()}:d)}));
   }
   if(m.type==="alert"){refresh();setToast("New ETDS alert received");}
 };};connect();return()=>{stop=true;clearTimeout(timer);ws?.close()};},[auth]);
 useEffect(()=>{if(!previewMode)return;const timer=setInterval(()=>setD(old=>({
   ...old,telemetry:mergeReadings(nextPreviewReadings(old.devices),old.telemetry).slice(0,500),
   devices:old.devices.map(d=>({...d,last_seen:new Date().toISOString()}))
 })),5000);return()=>clearInterval(timer);},[]);
 const chartMeter=selectedMeter||d.devices[0]?.device_id;
 const chart=useMemo(()=>d.telemetry.filter(r=>r.device_id===chartMeter&&Number.isFinite(r.readings?.current?.value))
   .slice(0,30).reverse().map(r=>({time:formatTime(r.timestamp),current:r.readings.current.value})),[d.telemetry,chartMeter]);
 function openMeter(id){if(id)setSelectedMeter(id);setPage('Meters');}
 function navigate(name){
   if(name===page){window.scrollTo({top:0,behavior:'smooth'});return;}
   setPage(name);
 }
 function showMeterPanel(id){
   if(id)setSelectedMeter(id);
   document.getElementById('live-meter-monitoring')?.scrollIntoView({behavior:'smooth',block:'start'});
 }
 useEffect(()=>{window.scrollTo(0,0);},[page]);
 async function act(id,action){if(previewMode){setD(old=>{const alerts=old.alerts.map(a=>a.id===id?{...a,status:action==='resolve'?'resolved':'acknowledged'}:a);return {...old,alerts,summary:{...old.summary,open_alerts:alerts.filter(a=>a.status==='open').length}}});setToast('Sample alert updated');return;}try{await api(`/api/alerts/${id}/${action}`,{method:"POST"});refresh();setToast("Alert updated");}catch(e){setToast(e.message);}}
 const nav=[["Overview",LayoutDashboard],["Live map",MapPinned],["Substations",Building2],["Societies",Network],["Meters & devices",Cpu],["AI intelligence",BrainCircuit],["Alerts",Bell],["Analytics",Activity],["Settings",Settings]];
 if(!auth||!user)return <Login done={u=>{setUser(u);setAuth(true)}}/>;
 const devices=d.devices.filter(x=>(x.device_id+x.name+(x.location_label||"")).toLowerCase().includes(search.toLowerCase()));
 return <div className="operationsShell">
 <WorkspaceHeader page={page} onPage={navigate} preview={previewMode} standalone={staticPreview} live={live} summary={d.summary} user={user}
   theme={theme} onTheme={()=>setTheme(t=>t==="dark"?"light":"dark")} onRefresh={refresh}
   onExit={()=>{if(previewMode){window.location.search="";return;}clearToken();setAuth(false);setUser(null)}}/>
 <main>
 {page==="Overview"?<>
   <OperationsOverview data={d} chart={chart} preview={previewMode} selectedId={chartMeter}
     onSelect={setSelectedMeter} onMeter={openMeter} onMonitor={showMeterPanel}
     onPage={name=>setPage(name==='Meters & devices'?'Meters':name)}/>
   <div id="live-meter-monitoring"><MeterDashboard embedded data={d} preview={previewMode} live={live} onRegistered={refresh}
     selectedId={selectedMeter} onSelect={setSelectedMeter} onMap={()=>setPage('Live map')}/></div>
 </>:page==="Meters"?<MeterDashboard data={d} preview={previewMode} live={live} onRegistered={refresh} selectedId={selectedMeter} onSelect={setSelectedMeter} registry onMap={()=>setPage('Live map')}/>:
 page==="Live map"?<React.Suspense fallback={<div className="sceneLoading">Loading geographic map…</div>}>
   <AssetMap devices={d.devices} telemetry={d.telemetry} alerts={d.alerts} preview={previewMode} selectedId={selectedMeter} onSelect={setSelectedMeter} onMeter={id=>{setSelectedMeter(id);setPage('Meters')}}/>
 </React.Suspense>:
 page==="3D district"?<OperationsOverview data={d} chart={chart} preview={previewMode} selectedId={chartMeter}
   onSelect={setSelectedMeter} onMeter={openMeter} onMonitor={openMeter}
   onPage={name=>setPage(name==='Meters & devices'?'Meters':name)}/>:<div className="content">
 <div className="pageHead"><div><span className="eyebrow">DISTRIBUTION MONITORING / {page.toUpperCase()}</span>
 <h1>{page}</h1><p>Monitor distribution assets, telemetry and events.</p></div></div>
 {page==="Alerts"&&<AlertPanel alerts={d.alerts} act={act}/>}
 {!["Alerts"].includes(page)&&<OperationalModule page={page} data={d} live={live}/> }
 </div>}<footer>ETDS / Grid Intelligence</footer></main>{toast&&<div className="toast"><CheckCircle2 size={17}/>{toast}<button onClick={()=>setToast("")}><X size={14}/></button></div>}</div>;
}
function OperationalModule({page,data,live}){
 const [health,setHealth]=useState('Checking API…');
 useEffect(()=>{if(page!=='Settings')return;api('/api/health').then(v=>setHealth(v.status==='ok'?'Connected · API healthy':'API returned an unexpected status')).catch(e=>setHealth('Unavailable · '+e.message));},[page]);
 const devices=data.devices||[],alerts=data.alerts||[],telemetry=data.telemetry||[];
 const locations=[...new Set(devices.map(d=>d.location_label).filter(Boolean))];
 const activeAlerts=alerts.filter(a=>a.status!=='resolved');
 if(page==='Societies')return <div className="moduleGrid">{locations.length?locations.map(name=>{const members=devices.filter(d=>d.location_label===name);const issues=activeAlerts.filter(a=>members.some(d=>d.device_id===a.device_id));return <section className="panel moduleCard" key={name}><span className="eyebrow">REGISTERED LOCATION</span><h2>{name}</h2><div className="moduleStats"><b>{members.length}</b><small>registered devices</small><b>{issues.length}</b><small>active alerts</small></div><div className="caps">{members.map(d=><span key={d.device_id}>{d.device_id}</span>)}</div></section>;}):<section className="panel"><h2>No societies or locations registered</h2><p>Assign a location label when registering meters to build this view.</p></section>}</div>;
 if(page==='Substations'){const stations=devices.filter(d=>String(d.asset_type||'').toLowerCase()==='substation'||String(d.device_type||'').toLowerCase().includes('substation'));return <section className="panel"><div className="panelHead"><div><h3>Substation registry</h3><p>Assets explicitly registered as substations</p></div><Building2/></div>{stations.length?<div className="tableWrap"><table><thead><tr><th>ASSET ID</th><th>NAME</th><th>LOCATION</th><th>LAST REPORT</th></tr></thead><tbody>{stations.map(d=><tr key={d.device_id}><td>{d.device_id}</td><td>{d.name}</td><td>{d.location_label||'Unassigned'}</td><td>{d.last_seen?new Date(d.last_seen).toLocaleString():'No telemetry'}</td></tr>)}</tbody></table></div>:<div className="empty"><Building2/><b>No substations registered</b><small>Register an authorized substation telemetry node with asset type “substation”.</small></div>}</section>;}
 if(page==='Analytics'){const counts=[{label:'Devices',value:devices.length},{label:'Reporting now',value:data.summary?.reporting_devices??0},{label:'Stored readings loaded',value:telemetry.length},{label:'Active alerts',value:activeAlerts.length}];return <><div className="moduleGrid">{counts.map(x=><article className="metric" key={x.label}><span>{x.label}</span><strong>{x.value}</strong><small>Live backend data</small></article>)}</div><section className="panel"><div className="panelHead"><div><h3>Recent telemetry by device</h3><p>Latest stored sample in the current dashboard window</p></div><Activity/></div>{devices.length?<div className="tableWrap"><table><thead><tr><th>DEVICE</th><th>LOCATION</th><th>LAST READING</th><th>MEASUREMENTS</th></tr></thead><tbody>{devices.map(d=>{const r=telemetry.find(x=>x.device_id===d.device_id);return <tr key={d.device_id}><td>{d.device_id}</td><td>{d.location_label||'—'}</td><td>{r?new Date(r.timestamp).toLocaleString():'No reading'}</td><td>{r?Object.entries(r.readings||{}).map(([k,v])=>`${k}: ${v.value} ${v.unit}`).join(' · '):'—'}</td></tr>;})}</tbody></table></div>:<div className="empty">No device data available yet.</div>}</section></>;}
 if(page==='AI intelligence')return <><section className="panel"><div className="panelHead"><div><h3>Detection intelligence</h3><p>Transparent event rules evaluated on incoming meter telemetry</p></div><BrainCircuit/></div><div className="moduleGrid"><article className="metric"><span>Active theft/tamper reports</span><strong>{activeAlerts.filter(a=>['theft_suspected','tamper_event'].includes(a.category)).length}</strong><small>Device-reported flags</small></article><article className="metric"><span>Critical alerts</span><strong>{activeAlerts.filter(a=>a.severity==='critical').length}</strong><small>Require verification</small></article><article className="metric"><span>Other active alerts</span><strong>{activeAlerts.filter(a=>!['theft_suspected','tamper_event'].includes(a.category)).length}</strong><small>Telemetry rule events</small></article></div><p className="moduleNote">This release uses explainable threshold and device-flag rules, not a trained AI model. A device-reported flag is an indication to verify, not proof of theft. ETDS is monitoring-only and does not disconnect or control electricity.</p></section><section className="panel"><h3>Recent detection events</h3>{activeAlerts.length?activeAlerts.slice(0,30).map(a=><div className="alertRow" key={a.id}><div className={"alertIcon "+a.severity}><AlertTriangle size={17}/></div><div className="alertText"><b>{a.title}</b><span>{a.device_id} · {a.description}</span><small>{new Date(a.created_at).toLocaleString()}</small></div></div>):<div className="empty">No active detection events.</div>}</section></>;
 if(page==='Settings')return <section className="panel"><div className="panelHead"><div><h3>System connection</h3><p>Backend and live stream status</p></div><Settings/></div><div className="settingsRows"><div><span>REST API</span><b>{health}</b></div><div><span>Live WebSocket</span><b>{live?'Connected':'Disconnected'}</b></div><div><span>Database</span><b>Managed by backend configuration</b></div><div><span>Authentication</span><b>Administrator session</b></div></div><p className="moduleNote">Secrets and database credentials are managed on the backend host. They are never editable or displayed in this browser.</p></section>;
 return <section className="panel"><h2>{page}</h2><p>Live ETDS workspace module.</p></section>;
}
function DevicePanel({devices,onAll,search,setSearch}){return <section className="panel"><div className="panelHead"><div><h3>Device registry</h3><p>Registered devices and discovered capabilities</p></div>{onAll&&<button className="textBtn" onClick={onAll}>View all <ArrowUpRight size={14}/></button>}</div>{setSearch&&<div className="search"><Search size={16}/><input placeholder="Search device, ID or location…" value={search} onChange={e=>setSearch(e.target.value)}/></div>}{!devices.length?<div className="empty"><Cpu/><b>No devices registered yet</b><small>Register a compatible device through the protected API.</small></div>:<div className="tableWrap"><table><thead><tr><th>DEVICE</th><th>TYPE</th><th>CAPABILITIES</th><th>LOCATION</th><th>STATUS</th></tr></thead><tbody>{devices.map(x=><tr key={x.device_id}><td><b>{x.device_id}</b><small>{x.name}</small></td><td>{x.device_type}</td><td><div className="caps">{(x.capabilities||[]).map(c=><span key={c}>{c}</span>)}</div></td><td>{x.location_label||"Not assigned"}</td><td><span className={x.last_seen?"onlineText":"offlineText"}>● {x.last_seen?"Reported":"No data"}</span></td></tr>)}</tbody></table></div>}</section>}
function AlertPanel({alerts,act}){return <section className="panel"><div className="panelHead"><div><h3>Event intelligence</h3><p>Alerts generated from incoming telemetry</p></div><span className="tag neutral">{alerts.filter(a=>a.status==="open").length} OPEN</span></div>{!alerts.length?<div className="empty"><ShieldCheck/><b>No alerts to review</b><small>Events will appear when readings match configured rules.</small></div>:alerts.map(a=><div className="alertRow" key={a.id}><div className={"alertIcon "+a.severity}><AlertTriangle size={17}/></div><div className="alertText"><b>{a.title}</b><span>{a.device_id} · {a.description}</span><small>{new Date(a.created_at).toLocaleString()} · {a.category}</small></div><div className="alertButtons"><em className={a.severity}>{a.severity}</em>{a.status!=="resolved"&&<button className="textBtn" onClick={()=>act(a.id,a.status==="open"?"acknowledge":"resolve")}>{a.status==="open"?"Acknowledge":"Resolve"}</button>}</div></div>)}</section>}
function MapPanel({devices}){return <section className="panel"><div className="panelHead"><div><h3>ETDS network map</h3><p>Illustrative asset view pending registered GIS coordinates</p></div><MapPinned/></div><div className="map"><div className="mapHub"><Zap/><small>ETDS NODE</small></div>{devices.slice(0,12).map((d,i)=><div className={"pin p"+i%8} key={d.device_id} title={d.device_id}><i/><small>{d.device_id}</small></div>)}<div className="mapKey">● Reporting　 ● No data　 ● Alert</div></div><p className="note">This is a schematic network canvas, not a geographic or physical radar system. Use authorized GIS coordinates for real asset locations.</p></section>}
export default App;
