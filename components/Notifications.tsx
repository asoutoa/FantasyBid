'use client';
import {useCallback,useEffect,useState} from 'react';
import Link from 'next/link';
import {authClient,authHeader} from '@/lib/auth-client';
type Notice={id:number;auction_id:string;kind:string;message:string;created_at:string;read_at:string|null};
export default function Notifications(){
 const [user,setUser]=useState<string|null>(null),[notices,setNotices]=useState<Notice[]>([]),[open,setOpen]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState('');
 useEffect(()=>{const api=authClient();api.auth.getSession().then(({data})=>setUser(data.session?.user.id||null));const {data}=api.auth.onAuthStateChange((_e,s)=>setUser(s?.user.id||null));return()=>data.subscription.unsubscribe()},[]);
 const refresh=useCallback(async()=>{if(!user){setNotices([]);return}try{
  const r=await fetch('/api/notifications',{headers:await authHeader(),cache:'no-store'});
  if(!r.ok)throw Error('No se pudieron consultar las notificaciones.');
  const data=await r.json();setNotices(data.notifications||[]);setError('');
 }catch(e){setError(e instanceof Error?e.message:'Error')};},[user]);
 useEffect(()=>{refresh();const timer=setInterval(refresh,20000);return()=>clearInterval(timer)},[refresh]);
 if(!user)return null;
 const unread=notices.filter(n=>!n.read_at).length;
 async function markAll(){
  const ids=notices.filter(n=>!n.read_at).map(n=>n.id);if(!ids.length)return;
  setLoading(true);
  try{const r=await fetch('/api/notifications',{method:'PATCH',headers:{...await authHeader(),'Content-Type':'application/json'},body:JSON.stringify({ids})});if(!r.ok)throw Error('No se pudieron marcar como leídas.');setNotices(v=>v.map(n=>({...n,read_at:n.read_at||new Date().toISOString()})));setError('')}
  catch(e){setError(e instanceof Error?e.message:'Error')}finally{setLoading(false)}
 }
 return <div className="notifications"><button className="secondary" onClick={()=>setOpen(v=>!v)} aria-expanded={open} aria-label={'Notificaciones'+(unread?' sin leer: '+unread:'')}>🔔 {unread>0&&<span className="notice-count">{unread}</span>}</button>
 {open&&<div className="notifications-panel"><div className="row between"><strong>Notificaciones</strong><button className="link" disabled={loading||!unread} onClick={markAll}>Marcar leídas</button></div>
 {error&&<div className="error">{error}</div>}
 {notices.length===0?<p>No tienes notificaciones.</p>:notices.slice(0,20).map(n=><Link onClick={()=>setOpen(false)} className={'notice-item '+(!n.read_at?'notice-new':'')} href={'/subasta/'+n.auction_id} key={n.id}><span>{n.message}</span><small className="muted">{new Date(n.created_at).toLocaleString('es-ES')}</small></Link>)}
 <div className="muted">Avisos dentro de FantasyBid; no se envían al móvil cuando está cerrado.</div></div>}</div>;
}
