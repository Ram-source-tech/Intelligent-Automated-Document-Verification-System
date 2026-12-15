import { create } from 'zustand'
type State = { dark:boolean; selectedIds:number[]; toggleTheme:()=>void; toggleDoc:(id:number)=>void; setSelected:(ids:number[])=>void }
const savedTheme = typeof localStorage !== 'undefined' ? localStorage.getItem('documind-theme') : null
export const useAppStore = create<State>((set)=>({
 dark:savedTheme==='dark',
 selectedIds:[],
 toggleTheme:()=>set(s=>{
  const dark=!s.dark
  localStorage.setItem('documind-theme',dark?'dark':'light')
  return {dark}
 }),
 toggleDoc:(id)=>set(s=>({selectedIds:s.selectedIds.includes(id)?s.selectedIds.filter(x=>x!==id):[...s.selectedIds,id]})),
 setSelected:(ids)=>set({selectedIds:ids})
}))
