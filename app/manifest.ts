import type {MetadataRoute} from 'next';
export default function manifest():MetadataRoute.Manifest{
 return {
  name:'FantasyBid',short_name:'FantasyBid',description:'Subastas de jugadores de Fantasy',
  id:'/',start_url:'/',scope:'/',display:'standalone',background_color:'#101711',theme_color:'#b9fc6c',
  icons:[
   {src:'/pwa-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
   {src:'/pwa-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
   {src:'/icon.svg',sizes:'any',type:'image/svg+xml',purpose:'any'}
  ]
 };
}
