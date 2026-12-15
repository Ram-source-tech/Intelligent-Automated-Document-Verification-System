import { useEffect,useState,type ReactNode } from 'react'
export default function StatCard({label,value,detail,icon,accent}:{label:string;value:string|number;detail:string;icon:ReactNode;accent:string}) {
 const [displayValue,setDisplayValue]=useState<string|number>(typeof value==='number'?0:value)
 useEffect(()=>{
  if(typeof value!=='number'||(typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)){setDisplayValue(value);return}
  let start:number|undefined
  let frame=0
  const tick=(time:number)=>{
   if(start===undefined)start=time
   const progress=Math.min(1,(time-start)/650)
   const eased=1-Math.pow(1-progress,3)
   setDisplayValue(Math.round(value*eased))
   if(progress<1)frame=window.requestAnimationFrame(tick)
  }
  frame=window.requestAnimationFrame(tick)
  return ()=>window.cancelAnimationFrame(frame)
 },[value])
 return <div className="stat-card"><div className="stat-top"><span>{label}</span><div className={`stat-icon ${accent}`}>{icon}</div></div><strong>{displayValue}</strong><small>{detail}</small></div>
}
