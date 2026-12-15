import { createRoot } from 'react-dom/client'
import { useEffect,useState } from 'react'
let notify:(s:string)=>void=()=>{}
export const toast=(s:string)=>notify(s)
export function ToastContainer(){const [message,setMessage]=useState('');useEffect(()=>{notify=setMessage;return()=>{notify=()=>{}}},[]);useEffect(()=>{if(!message)return;const t=setTimeout(()=>setMessage(''),3000);return()=>clearTimeout(t)},[message]);return message?<div className="toast">{message}</div>:null}
