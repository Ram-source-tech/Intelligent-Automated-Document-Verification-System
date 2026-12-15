import axios from 'axios'
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api' })
export type Doc = { id:number; filename:string; file_type:string; size_bytes:number; created_at:string }
export type Stats = { documents:number; conversations:number; chunks:number; storage_bytes:number }
export type Source = { document_id:number; filename:string; page:number; excerpt:string; score:number }
export type ChatSession = { id:number; title:string; created_at:string }
export const getDocs = async () => (await api.get<Doc[]>('/documents')).data
export const getStats = async () => (await api.get<Stats>('/stats')).data
export const uploadDoc = async (file:File,onProgress?:(percent:number)=>void) => { const body = new FormData(); body.append('file',file); return (await api.post<Doc>('/documents',body,{onUploadProgress:event=>{if(event.total)onProgress?.(Math.round(event.loaded*100/event.total))}})).data }
export const deleteDoc = async (id:number) => api.delete(`/documents/${id}`)
export const getDoc = async (id:number) => (await api.get<{id:number;filename:string;file_type:string;text:string}>(`/documents/${id}`)).data
export const askQuestion = async (question:string, document_ids:number[], session_id?:number) => (await api.post<{answer:string;session_id:number;sources:Source[]}>('/ask',{question,document_ids,session_id})).data
export const getChats = async () => (await api.get<ChatSession[]>('/chats')).data
export const getChat = async (id:number) => (await api.get<{id:number;title:string;messages:{id:number;role:string;content:string;sources:Source[]}[]}>(`/chats/${id}`)).data
export const getHealth = async () => (await api.get<{status:string;service:string}>('/health')).data
export const getConfig = async () => (await api.get<{ollama_enabled:boolean;model:string|null}>('/config')).data
