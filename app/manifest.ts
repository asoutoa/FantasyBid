import type {MetadataRoute} from 'next';
export default function manifest():MetadataRoute.Manifest{
 return {name:'FantasyBid',short_name:'FantasyBid',description:'Subastas privadas de jugadores de Fantasy',start_url:'/',display:'standalone',background_color:'#101711',theme_color:'#b9fc6c',icons:[{src:'/icon.svg',sizes:'any',type:'image/svg+xml',purpose:'any'}]};
}
