import { useEffect,useRef,useState } from 'react'
import axios from 'axios'
import { Routes,Route,useLocation } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useAppStore } from './store/useAppStore'
import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import Dashboard from './pages/Dashboard'
import Documents from './pages/Documents'
import Chat from './pages/Chat'
import SettingsPage from './pages/Settings'
import { uploadDoc } from './lib/api'
import { toast, ToastContainer } from './lib/toast'
const prefersReducedMotion=()=>typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches
export default function App(){
 const [collapsed,setCollapsed]=useState(false); const [mobileMenuOpen,setMobileMenuOpen]=useState(false); const [uploadProgress,setUploadProgress]=useState<number|null>(null); const [scrolled,setScrolled]=useState(false); const [showBackToTop,setShowBackToTop]=useState(false); const progressRef=useRef<HTMLSpanElement>(null); const loc=useLocation(); const qc=useQueryClient(); const dark=useAppStore(s=>s.dark)
 const meta=loc.pathname==='/documents'?['Documents','Manage and explore your knowledge base']:loc.pathname==='/chat'?['AI Workspace','Ask questions. Discover insights.']:loc.pathname==='/settings'?['Settings','Configure your workspace']:['Overview','Your knowledge, organized and within reach']
 useEffect(()=>{
  let frame=0
  const updateScroll=()=>{
   if(frame)return
   frame=window.requestAnimationFrame(()=>{
    frame=0
    const top=window.scrollY
    const maxScroll=Math.max(1,document.documentElement.scrollHeight-window.innerHeight)
    setScrolled(top>8)
    setShowBackToTop(top>420)
    progressRef.current?.style.setProperty('transform',`scaleX(${Math.min(1,top/maxScroll)})`)
   })
  }
  window.addEventListener('scroll',updateScroll,{passive:true})
  window.addEventListener('resize',updateScroll)
  updateScroll()
  return ()=>{window.removeEventListener('scroll',updateScroll);window.removeEventListener('resize',updateScroll);if(frame)window.cancelAnimationFrame(frame)}
 },[])
 useEffect(()=>{if(window.scrollY>0)window.scrollTo({top:0,behavior:prefersReducedMotion()?'auto':'smooth'})},[loc.pathname])
 useEffect(()=>{
  if(prefersReducedMotion()||!('IntersectionObserver'in window))return
  let observer:IntersectionObserver|undefined
  const frame=window.requestAnimationFrame(()=>{
   const selectors='.dashboard-title-row,.dashboard-main .stat-card,.dashboard-main .activity-panel,.dashboard-main .conversations-panel,.dashboard-aside > *,.library-heading,.file-type-card,.documents-dropzone,.recent-files-section,.all-files-section,.library-aside > *,.settings-grid > *,.chat-main'
   const elements=Array.from(document.querySelectorAll<HTMLElement>(selectors))
   observer=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
     if(!entry.isIntersecting)return
     entry.target.classList.add('is-revealed')
     observer?.unobserve(entry.target)
    })
   },{threshold:.08,rootMargin:'0px 0px -24px 0px'})
   elements.forEach((element,index)=>{
    element.classList.add('scroll-reveal')
    element.style.setProperty('--reveal-delay',`${Math.min(index*45,225)}ms`)
    observer?.observe(element)
   })
  })
  return ()=>{window.cancelAnimationFrame(frame);observer?.disconnect()}
 },[loc.pathname])
 const upload=async(file?:File)=>{if(!file){const el=document.createElement('input');el.type='file';el.accept='.pdf,.docx,.txt';el.onchange=()=>{const selected=el.files?.[0];if(selected)void upload(selected)};el.click();return}try{setUploadProgress(0);await uploadDoc(file,setUploadProgress);await qc.invalidateQueries();toast('Document uploaded successfully')}catch(e:unknown){const data=axios.isAxiosError(e)?e.response?.data:undefined;const message=typeof data==='object'&&data!==null&&'detail'in data&&typeof data.detail==='string'?data.detail:undefined;toast(message||'Upload failed')}finally{setUploadProgress(null)}}
 const scrollToTop=()=>window.scrollTo({top:0,behavior:prefersReducedMotion()?'auto':'smooth'})
 return <div className={`app-shell ${dark?'dark':'light'}`}><div className="scroll-progress" aria-hidden="true"><span ref={progressRef}/></div><Sidebar collapsed={collapsed} onToggle={()=>setCollapsed(!collapsed)} mobileOpen={mobileMenuOpen} onClose={()=>setMobileMenuOpen(false)}/><main className="main-area"><Topbar title={meta[0]} subtitle={meta[1]} scrolled={scrolled} menuOpen={mobileMenuOpen} onMenu={()=>setMobileMenuOpen(open=>!open)}/><div className="page-content page-transition" key={loc.pathname}><Routes><Route path="/" element={<Dashboard onUpload={()=>void upload()}/>}/><Route path="/documents" element={<Documents onUpload={(file)=>upload(file)}/>}/><Route path="/chat" element={<Chat/>}/><Route path="/settings" element={<SettingsPage/>}/></Routes></div></main>{uploadProgress!==null&&<div className="upload-progress-toast" role="status"><span>Uploading document</span><strong>{uploadProgress}%</strong><div><i style={{transform:`scaleX(${uploadProgress/100})`}}/></div></div>}{showBackToTop&&<button className="back-to-top" onClick={scrollToTop} aria-label="Back to top"><span>↑</span></button>}<ToastContainer/></div>
}
