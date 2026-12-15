import { NavLink } from 'react-router-dom'
import { BrainCircuit, LayoutDashboard, Files, MessageSquare, Settings, PanelLeftClose } from 'lucide-react'
import { Link } from 'react-router-dom'
export default function Sidebar({collapsed,onToggle,mobileOpen,onClose}:{collapsed:boolean;onToggle:()=>void;mobileOpen:boolean;onClose:()=>void}) {
 const links=[['/','Overview',LayoutDashboard],['/documents','Documents',Files],['/chat','AI Workspace',MessageSquare],['/settings','Settings',Settings]] as const
 const nav=(mobile=false)=><nav>{links.map(([to,label,Icon])=><NavLink key={to} to={to} end={to==='/'} title={label} onClick={onClose} className={({isActive})=>isActive?'nav-link active':'nav-link'}><Icon size={18}/>{(!collapsed||mobile)&&<span>{label}</span>}</NavLink>)}</nav>
 return <>
  {mobileOpen&&<button className="drawer-backdrop" onClick={onClose} aria-label="Close navigation menu"/>}
  <aside className={`sidebar ${collapsed?'collapsed':''} ${mobileOpen?'mobile-open':''}`}><div className="brand"><div className="brand-mark"><BrainCircuit size={21}/></div>{(!collapsed||mobileOpen)&&<div><b>documind</b><small>DOCUMENT INTELLIGENCE</small></div>}</div><div className="side-label">{(!collapsed||mobileOpen)&&'WORKSPACE'}</div>{nav(mobileOpen)}<div className="side-bottom"><div className="user-avatar">DM</div>{(!collapsed||mobileOpen)&&<div className="user-meta"><b>My workspace</b><small>Local account</small></div>}<button className="icon-button collapse-btn" onClick={onToggle} title="Toggle sidebar"><PanelLeftClose size={17}/></button></div></aside>
  <nav className="mobile-nav" aria-label="Primary navigation">{links.slice(0,3).map(([to,label,Icon])=><NavLink key={to} to={to} end={to==='/'} className={({isActive})=>`mobile-nav-link ${isActive?'active':''}`}><Icon size={19}/><span>{label==='AI Workspace'?'Ask':label}</span></NavLink>)}<Link to="/settings" className={`mobile-nav-link ${location.pathname==='/settings'?'active':''}`}><Settings size={19}/><span>Settings</span></Link></nav>
 </>
}
