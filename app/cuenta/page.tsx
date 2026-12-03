'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {authClient} from '@/lib/auth-client';
import {loginDestination} from '@/lib/login-return';
export default function Cuenta(){
 const router=useRouter(),[mode,setMode]=useState<'login'|'signup'>('login'),[username,setUsername]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 useEffect(()=>{authClient().auth.getSession().then(({data})=>{if(data.session)router.replace(loginDestination(location.search))})},[router]);
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();setBusy(true);setError('');setMessage('');
  try{
   const api=authClient();
   const result=mode==='login'
    ?await api.auth.signInWithPassword({email:email.trim().toLowerCase(),password})
    :await api.auth.signUp({email:email.trim().toLowerCase(),password,options:{data:{username:username.toLowerCase().trim()},emailRedirectTo:location.origin+'/cuenta'}});
   if(result.error)throw result.error;
   if(result.data.session){router.replace(loginDestination(location.search));router.refresh()}
   else setMessage('Cuenta creada. Comprueba tu correo y confirma la dirección; después inicia sesión. Si no recibes el correo, comprueba spam.');
  }catch(e){setError(e instanceof Error?e.message:'Error de autenticación')}
  finally{setBusy(false)}
 }
 return <main className="wrap"><header className="header"><Link href="/"><div className="brand">fantasy<span>bid.</span></div></Link><span className="pill">CUENTA</span></header><h1>{mode==='login'?'Entrar':'Crear cuenta'}</h1><p>Tu identidad está ligada a un usuario único. Solo el vendedor puede consultar quién ha pujado.</p>
 <div className="tabs"><button className={mode==='login'?'primary':'secondary'} onClick={()=>{setMode('login');setError('');setMessage('')}}>Iniciar sesión</button><button className={mode==='signup'?'primary':'secondary'} onClick={()=>{setMode('signup');setError('');setMessage('')}}>Registrarse</button></div>
 <form className="panel" onSubmit={submit}>
 {mode==='signup'&&<div className="field"><label htmlFor="account-username">Nombre de usuario único</label><input id="account-username" required minLength={3} maxLength={30} pattern="[a-zA-Z0-9_]{3,30}" autoComplete="username" placeholder="Ej. pablo_10" value={username} onChange={e=>setUsername(e.target.value)}/><div className="muted">De 3 a 30 caracteres: letras, números y guion bajo. Después no se podrá cambiar en este MVP.</div></div>}
 <div className="field"><label htmlFor="account-email">Correo electrónico</label><input id="account-email" required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></div>
 <div className="field"><label htmlFor="account-password">Contraseña</label><input id="account-password" required type="password" minLength={8} autoComplete={mode==='login'?'current-password':'new-password'} value={password} onChange={e=>setPassword(e.target.value)}/></div>
 <button className="primary full" disabled={busy} style={{marginTop:18}}>{busy?'Procesando…':mode==='login'?'Entrar':'Crear cuenta'}</button>
 </form>{error&&<div className="error">{error}</div>}{message&&<div className="ok">{message}</div>}
 <Link href="/" className="link">← Volver al mercado</Link></main>;
}
