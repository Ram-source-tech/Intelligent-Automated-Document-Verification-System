import { useMemo,useState,type DragEvent } from 'react'
import { Link } from 'react-router-dom'
import { useMutation,useQuery,useQueryClient } from '@tanstack/react-query'
import {
  ArrowDownWideNarrow, ArrowUpRight, File, Files, FileText, FileType2,
  Filter, Grid2X2, List, Search, Trash2, UploadCloud, X, Eye, HardDrive
} from 'lucide-react'
import { deleteDoc,getDoc,getDocs,getStats,type Doc } from '../lib/api'
import { toast } from '../lib/toast'

const formatSize=(bytes:number)=>bytes<1024?`${bytes} B`:bytes<1024*1024?`${(bytes/1024).toFixed(1)} KB`:`${(bytes/1024/1024).toFixed(1)} MB`
const formatDate=(value:string)=>new Date(value).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})
const types=['pdf','docx','txt'] as const

export default function Documents({onUpload}:{onUpload:(file?:File)=>void}){
 const qc=useQueryClient()
 const q=useQuery({queryKey:['documents'],queryFn:getDocs})
 const stats=useQuery({queryKey:['stats'],queryFn:getStats})
 const [term,setTerm]=useState('')
 const [type,setType]=useState('all')
 const [sort,setSort]=useState('newest')
 const [view,setView]=useState<'grid'|'list'>('list')
 const [dragging,setDragging]=useState(false)
 const [preview,setPreview]=useState<{filename:string;text:string}|null>(null)
 const counts={pdf:q.data?.filter(d=>d.file_type==='pdf').length||0,docx:q.data?.filter(d=>d.file_type==='docx').length||0,txt:q.data?.filter(d=>d.file_type==='txt').length||0}
 const del=useMutation({mutationFn:deleteDoc,onSuccess:()=>{void qc.invalidateQueries();void qc.invalidateQueries({queryKey:['stats']});toast('Document deleted')},onError:()=>toast('Could not delete document')})
 const filtered=useMemo(()=>{const items=(q.data||[]).filter(d=>d.filename.toLowerCase().includes(term.toLowerCase())&&(type==='all'||d.file_type===type));return items.sort((a,b)=>{if(sort==='name-asc')return a.filename.localeCompare(b.filename);if(sort==='name-desc')return b.filename.localeCompare(a.filename);const first=new Date(a.created_at).getTime();const second=new Date(b.created_at).getTime();return sort==='oldest'?first-second:second-first})},[q.data,term,type,sort])
 const open=async(d:Doc)=>{try{const result=await getDoc(d.id);setPreview({filename:result.filename,text:result.text})}catch{toast('Could not load document preview')}}
 const dropFile=(event:DragEvent<HTMLDivElement>)=>{event.preventDefault();setDragging(false);const file=event.dataTransfer.files[0];if(file)onUpload(file)}

 return <div className="library-page">
  <header className="library-heading">
   <div><span className="page-kicker">WORKSPACE / FILES</span><h2>Project files</h2><p>Browse and manage the documents in your knowledge base.</p></div>
   <button className="primary-btn" onClick={()=>onUpload()}><UploadCloud size={16}/> Upload file</button>
  </header>
  <div className="library-layout">
   <main className="library-main">
    <div className="file-type-cards" aria-label="Filter by file type">
     <button className={`file-type-card ${type==='all'?'active':''}`} onClick={()=>setType('all')}><span className="type-card-icon all"><FilesIcon/></span><span><b>All files</b><small>{q.data?.length??'—'} documents</small></span><ArrowUpRight size={14}/></button>
     {types.map(fileType=><button className={`file-type-card ${type===fileType?'active':''}`} key={fileType} onClick={()=>setType(type===fileType?'all':fileType)}><span className={`type-card-icon ${fileType}`}><FileText size={17}/></span><span><b>{fileType.toUpperCase()}</b><small>{counts[fileType]} {counts[fileType]===1?'file':'files'}</small></span><ArrowUpRight size={14}/></button>)}
    </div>
    <div className={`documents-dropzone ${dragging?'dragging':''}`} onDragOver={event=>{event.preventDefault();setDragging(true)}} onDragLeave={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setDragging(false)}} onDrop={dropFile}>
     <span className="drop-icon"><UploadCloud size={19}/></span><div><b>{dragging?'Drop your file to upload':'Add files to your workspace'}</b><small>PDF, DOCX and TXT are supported · <button onClick={()=>onUpload()}>Browse files</button></small></div><button className="icon-button drop-upload-button" onClick={()=>onUpload()} aria-label="Browse files"><ArrowUpRight size={17}/></button>
    </div>
    <section className="recent-files-section">
     <div className="file-section-heading"><div><h3>Recently added</h3><p>Your latest documents</p></div><button className="text-link" onClick={()=>{setSort('newest');setType('all');setTerm('')}}>Reset view</button></div>
     {q.isLoading?<div className="recent-file-cards">{[1,2,3].map(key=><div className="recent-file-skeleton" key={key}/>)}</div>:q.isError?<div className="library-state"><FileType2 size={22}/><b>Could not load your files</b><span>Check your API connection and try again.</span><button className="secondary-btn" onClick={()=>void q.refetch()}>Retry</button></div>:q.data?.length?<div className="recent-file-cards">{q.data.slice(0,3).map(doc=><article className="recent-file-card" key={doc.id}><button className="recent-file-preview" onClick={()=>void open(doc)} aria-label={`Preview ${doc.filename}`}><span className={`file-type-icon ${doc.file_type}`}><FileText size={20}/></span><Eye size={14}/></button><b title={doc.filename}>{doc.filename}</b><small>{formatSize(doc.size_bytes)} <i/> {formatDate(doc.created_at)}</small></article>)}</div>:<div className="library-state"><File size={22}/><b>Your workspace is ready for files</b><span>Upload a PDF, DOCX or TXT document to begin.</span></div>}
    </section>
    <section className="all-files-section">
     <div className="file-section-heading"><div><h3>All files</h3><p>{filtered.length} {filtered.length===1?'document':'documents'}</p></div><div className="file-view-toggle"><button className={view==='list'?'active':''} onClick={()=>setView('list')} aria-label="List view"><List size={16}/></button><button className={view==='grid'?'active':''} onClick={()=>setView('grid')} aria-label="Grid view"><Grid2X2 size={15}/></button></div></div>
     <div className="files-toolbar"><label className="file-search"><Search size={16}/><input value={term} onChange={event=>setTerm(event.target.value)} placeholder="Search files..." aria-label="Search files"/></label><label className="file-filter"><Filter size={14}/><select value={type} onChange={event=>setType(event.target.value)} aria-label="Filter file type"><option value="all">All types</option><option value="pdf">PDF</option><option value="docx">DOCX</option><option value="txt">TXT</option></select></label><label className="file-filter sort-filter"><ArrowDownWideNarrow size={14}/><select value={sort} onChange={event=>setSort(event.target.value)} aria-label="Sort files"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="name-asc">Name A–Z</option><option value="name-desc">Name Z–A</option></select></label></div>
     {q.isLoading?<div className="file-table-loading">{[1,2,3,4].map(key=><div className="file-row-skeleton" key={key}/>)}</div>:q.isError?<div className="library-state"><b>Files are temporarily unavailable</b><button className="secondary-btn" onClick={()=>void q.refetch()}>Try again</button></div>:!filtered.length?<div className="library-state"><FileType2 size={22}/><b>{term||type!=='all'?'No matching files':'No files yet'}</b><span>{term||type!=='all'?'Adjust the search or file type filter.':'Upload a document to start building your library.'}</span></div>:view==='list'?<div className="file-table-wrap"><table className="file-table"><thead><tr><th>Filename</th><th>Type</th><th>Date added</th><th>Size</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{filtered.map(doc=><tr key={doc.id}><td><span className={`table-file-icon ${doc.file_type}`}><FileText size={16}/></span><b title={doc.filename}>{doc.filename}</b></td><td><span className={`file-type-label ${doc.file_type}`}>{doc.file_type.toUpperCase()}</span></td><td>{formatDate(doc.created_at)}</td><td>{formatSize(doc.size_bytes)}</td><td className="table-actions"><button className="icon-button" onClick={()=>void open(doc)} title="Preview" aria-label={`Preview ${doc.filename}`}><Eye size={15}/></button><button className="icon-button danger" onClick={()=>{if(confirm(`Delete ${doc.filename}?`))del.mutate(doc.id)}} title="Delete" aria-label={`Delete ${doc.filename}`}><Trash2 size={15}/></button></td></tr>)}</tbody></table></div>:<div className="document-grid library-card-grid">{filtered.map(doc=><article className="document-card" key={doc.id}><div className={`doc-visual ${doc.file_type}`}><FileText size={25}/><span>{doc.file_type.toUpperCase()}</span></div><div className="doc-info"><b title={doc.filename}>{doc.filename}</b><small>{formatSize(doc.size_bytes)} · {formatDate(doc.created_at)}</small></div><div className="doc-actions"><button className="icon-button" onClick={()=>void open(doc)} aria-label={`Preview ${doc.filename}`}><Eye size={15}/></button><button className="icon-button danger" onClick={()=>{if(confirm(`Delete ${doc.filename}?`))del.mutate(doc.id)}} aria-label={`Delete ${doc.filename}`}><Trash2 size={15}/></button></div></article>)}</div>}
    </section>
   </main>
   <aside className="library-aside">
    <section className="panel library-aside-section"><div className="panel-heading"><div><h3>Files</h3><p>By format</p></div><span className="panel-more"><Files size={15}/></span></div><div className="aside-type-list">{types.map(fileType=><button key={fileType} onClick={()=>setType(type===fileType?'all':fileType)} className={type===fileType?'active':''}><span className={`aside-type-icon ${fileType}`}><FileText size={15}/></span><span>{fileType.toUpperCase()}</span><b>{counts[fileType]}</b></button>)}</div></section>
    <section className="panel library-aside-section"><div className="panel-heading"><div><h3>Workspace storage</h3><p>Local document storage</p></div><span className="panel-more"><HardDrive size={15}/></span></div><div className="storage-total">{stats.data?formatSize(stats.data.storage_bytes):'—'}</div><div className="storage-caption">{stats.data?.documents??'—'} documents · {stats.data?.chunks??'—'} searchable passages</div><Link to="/settings" className="aside-settings-link">Storage details <ArrowUpRight size={14}/></Link></section>
    <section className="library-tip"><span className="assistant-spark"><FileText size={15}/></span><b>Make your files searchable</b><p>Ask DocuMind AI questions across your selected documents and follow the source references.</p><Link to="/chat">Open AI workspace <ArrowRightIcon/></Link></section>
   </aside>
  </div>
  {preview&&<div className="modal-backdrop" onClick={()=>setPreview(null)}><div className="preview-modal" onClick={event=>event.stopPropagation()}><div className="modal-head"><div><b>{preview.filename}</b><small>Extracted text · original file pages are not rendered</small></div><button className="icon-button" onClick={()=>setPreview(null)} aria-label="Close preview"><X size={17}/></button></div><pre>{preview.text||'No text available.'}</pre></div></div>}
 </div>
}

function FilesIcon(){return <File size={17}/>}
function ArrowRightIcon(){return <ArrowUpRight size={14}/>}
