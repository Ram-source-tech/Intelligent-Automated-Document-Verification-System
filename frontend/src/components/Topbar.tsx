import { Search, Sun, Moon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
export default function Topbar({title,subtitle,scrolled,menuOpen,onMenu}:{title:string;subtitle:string;scrolled:boolean;menuOpen:boolean;onMenu:()=>void}) {
 const {dark,toggleTheme}=useAppStore();const navigate=useNavigate()
 return <header className={`topbar ${scrolled?'scrolled':''}`}><button className={`icon-button menu-button ${menuOpen?'is-open':''}`} onClick={onMenu} aria-label={menuOpen?'Close navigation':'Open navigation'} aria-expanded={menuOpen}><span className="hamburger-lines"><i/><i/><i/></span></button><div className="topbar-heading"><div className="eyebrow">WORKSPACE <span>/ {title.toUpperCase()}</span></div><h1>{title}</h1><p>{subtitle}</p></div><div className="top-actions"><button className="search-pill" onClick={()=>navigate('/documents')} aria-label="Search documents"><Search size={16}/><span>Search documents</span></button><button className="icon-button" onClick={toggleTheme} title="Toggle theme" aria-label="Toggle theme">{dark?<Sun size={18}/>:<Moon size={18}/>}</button></div></header>
}
