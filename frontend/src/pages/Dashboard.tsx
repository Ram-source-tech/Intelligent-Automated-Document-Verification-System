import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight, FileText, Files, HardDrive, Layers,
  MessageCircle, MessagesSquare, RefreshCw, Sparkles, UploadCloud, WifiOff
} from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer,
  Tooltip, XAxis, YAxis
} from 'recharts'
import { getChats, getDocs, getHealth, getStats } from '../lib/api'
import StatCard from '../components/StatCard'

const formatSize=(bytes:number)=>bytes<1024?`${bytes} B`:bytes<1024*1024?`${(bytes/1024).toFixed(1)} KB`:`${(bytes/1024/1024).toFixed(1)} MB`
const formatDate=(value:string)=>new Date(value).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})
const activityForLastWeek=(docs:{created_at:string}[],chats:{created_at:string}[])=>{
 const dates=Array.from({length:7},(_,i)=>{const date=new Date();date.setHours(0,0,0,0);date.setDate(date.getDate()-(6-i));return date})
 const countOnDate=(items:{created_at:string}[],date:Date)=>items.filter(item=>new Date(item.created_at).toDateString()===date.toDateString()).length
 return dates.map(date=>({day:new Intl.DateTimeFormat(undefined,{weekday:'short'}).format(date),documents:countOnDate(docs,date),conversations:countOnDate(chats,date)}))
}

export default function Dashboard({onUpload}:{onUpload:()=>void}) {
 const stats=useQuery({queryKey:['stats'],queryFn:getStats})
 const docs=useQuery({queryKey:['documents'],queryFn:getDocs})
 const chats=useQuery({queryKey:['chats'],queryFn:getChats})
 const health=useQuery({queryKey:['health'],queryFn:getHealth,retry:0,refetchOnWindowFocus:true})
 const latest=docs.data?.[0]
 const activity=activityForLastWeek(docs.data||[],chats.data||[])
 const hasRecentActivity=activity.some(day=>day.documents||day.conversations)
 const retryConnection=()=>{void Promise.all([health.refetch(),stats.refetch(),docs.refetch(),chats.refetch()])}

 return <div className="dashboard-page">
  {health.isError&&<div className="api-offline-banner" role="alert">
   <span className="api-offline-icon"><WifiOff size={17}/></span>
   <div><b>Can't reach the DocuMind API</b><p>Start the backend and retry. Previously loaded data may be out of date.</p></div>
   <button className="api-retry-btn" onClick={retryConnection} disabled={health.isFetching||stats.isFetching||docs.isFetching||chats.isFetching}><RefreshCw size={14}/> Retry connection</button>
  </div>}
  <header className="dashboard-title-row">
   <div><span className="page-kicker">WORKSPACE / OVERVIEW</span><h2>AI Analysis Overview</h2><p>Your documents and conversations, in one place.</p></div>
   <div className="dashboard-title-actions"><Link to="/chat" className="outline-action"><MessageCircle size={16}/> Open AI workspace</Link><button className="primary-btn" onClick={onUpload}><UploadCloud size={16}/> Upload document</button></div>
  </header>
  <div className="dashboard-grid">
   <main className="dashboard-main">
    <div className="stats-grid">
     <StatCard label="Documents" value={stats.data?.documents??'—'} detail="In your library" icon={<Files size={18}/>} accent="violet"/>
     <StatCard label="Knowledge chunks" value={stats.data?.chunks??'—'} detail="Searchable text passages" icon={<Layers size={18}/>} accent="blue"/>
     <StatCard label="Conversations" value={stats.data?.conversations??'—'} detail="AI sessions" icon={<MessagesSquare size={18}/>} accent="green"/>
     <StatCard label="Storage used" value={stats.data?formatSize(stats.data.storage_bytes):'—'} detail="Workspace files" icon={<HardDrive size={18}/>} accent="orange"/>
    </div>
    <section className="panel activity-panel">
     <div className="panel-heading"><div><h3>Workspace activity</h3><p>Uploads and new conversations · last 7 days</p></div><Link to="/documents" className="subtle-link">View documents <ArrowUpRight size={14}/></Link></div>
     {docs.isLoading||chats.isLoading?<div className="dashboard-chart-loading" aria-label="Loading workspace activity"/>:docs.isError||chats.isError?<div className="dashboard-empty-inline">Activity could not be loaded. Check the API connection.</div>:hasRecentActivity?<div className="dashboard-chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={activity} margin={{top:8,right:8,left:-20,bottom:0}}><defs><linearGradient id="activityDocs" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2789a3" stopOpacity={.2}/><stop offset="95%" stopColor="#2789a3" stopOpacity={0}/></linearGradient></defs><CartesianGrid vertical={false} strokeDasharray="3 4" stroke="var(--line)"/><XAxis dataKey="day" tickLine={false} axisLine={false} tick={{fill:'var(--muted)',fontSize:10}}/><YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{fill:'var(--muted)',fontSize:10}}/><Tooltip contentStyle={{background:'var(--panel)',border:'1px solid var(--line)',borderRadius:8,color:'var(--text)',fontSize:11}}/><Legend iconType="circle" iconSize={7} wrapperStyle={{fontSize:10}}/><Area type="monotone" dataKey="documents" name="Documents" stroke="#2789a3" strokeWidth={2} fill="url(#activityDocs)" activeDot={{r:4}}/><Area type="monotone" dataKey="conversations" name="Conversations" stroke="#df7772" strokeWidth={2} fill="transparent" activeDot={{r:4}}/></AreaChart></ResponsiveContainer></div>:<div className="dashboard-empty-inline">Your activity will appear here as you add documents and start conversations.</div>}
    </section>
    <section className="panel conversations-panel">
     <div className="panel-heading"><div><h3>Recent conversations</h3><p>Continue where you left off</p></div><Link to="/chat" className="subtle-link">Open AI workspace <ArrowUpRight size={14}/></Link></div>
     {chats.isLoading?<div className="dashboard-empty-inline">Loading conversations…</div>:chats.isError?<div className="dashboard-empty-inline">Conversations could not be loaded.</div>:chats.data?.length?<div className="dashboard-conversation-list">{chats.data.slice(0,4).map(chat=><Link className="dashboard-conversation" to="/chat" key={chat.id}><span className="conversation-icon"><MessageCircle size={15}/></span><span className="conversation-title"><b>{chat.title}</b><small>{formatDate(chat.created_at)}</small></span><ArrowRight size={15}/></Link>)}</div>:<div className="dashboard-empty-inline">No conversations yet. Ask a question grounded in your documents.</div>}
    </section>
   </main>
   <aside className="dashboard-aside">
    <section className="panel document-status-panel">
     <div className="panel-heading"><div><h3>Document status</h3><p>Most recently added</p></div><Link to="/documents" className="panel-more" aria-label="View all documents"><ArrowUpRight size={16}/></Link></div>
     {docs.isLoading?<div className="dashboard-empty-inline">Loading documents…</div>:docs.isError?<div className="dashboard-empty-inline">Documents could not be loaded.</div>:latest?<><div className="dashboard-featured-file"><span className={`file-type-icon ${latest.file_type}`}><FileText size={20}/></span><div><b title={latest.filename}>{latest.filename}</b><small>{latest.file_type.toUpperCase()} · {formatSize(latest.size_bytes)}</small></div></div><div className="document-facts"><span>Added</span><b>{formatDate(latest.created_at)}</b></div><div className="document-facts"><span>Workspace chunks</span><b>{stats.data?.chunks??'—'}</b></div><Link to="/documents" className="document-open-link">Open document library <ArrowRight size={14}/></Link></>:<div className="dashboard-empty-card"><span className="empty-icon"><Files size={20}/></span><b>Your library is ready</b><p>Upload a PDF, DOCX or TXT file to get started.</p><button className="secondary-btn" onClick={onUpload}><UploadCloud size={15}/> Add a document</button></div>}
    </section>
    <section className="dashboard-assistant">
     <span className="assistant-spark"><Sparkles size={16}/></span><h3>Ask your documents</h3><p>Get answers grounded in your files, with source references to verify the details.</p><Link to="/chat">Start a conversation <ArrowRight size={14}/></Link>
    </section>
    <section className="panel latest-files-panel">
     <div className="panel-heading"><div><h3>Documents</h3><p>{stats.data?.documents??'—'} files in your library</p></div><Link to="/documents" className="panel-more" aria-label="Browse documents"><ArrowUpRight size={16}/></Link></div>
     {docs.isLoading?<div className="dashboard-empty-inline">Loading documents…</div>:docs.data?.length?<div className="latest-files-list">{docs.data.slice(0,4).map(doc=><Link to="/documents" className="latest-file-row" key={doc.id}><span className={`mini-file-icon ${doc.file_type}`}>{doc.file_type.toUpperCase()}</span><span><b title={doc.filename}>{doc.filename}</b><small>{formatDate(doc.created_at)} · {formatSize(doc.size_bytes)}</small></span><ArrowRight size={13}/></Link>)}</div>:<div className="dashboard-empty-inline">No documents uploaded yet.</div>}
    </section>
   </aside>
  </div>
 </div>
}
