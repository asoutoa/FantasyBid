import './globals.css';
import type {Metadata} from 'next';
import RegisterSW from '@/components/RegisterSW';
export const metadata:Metadata={
 title:'FantasyBid · Subastas de tu liga',
 description:'Subastas Fantasy: pujas en tiempo real, prórroga y notificaciones.',
 applicationName:'FantasyBid',
 appleWebApp:{capable:true,title:'FantasyBid',statusBarStyle:'black-translucent'},
 icons:{icon:'/icon.svg',apple:[{url:'/pwa-192.png',sizes:'192x192',type:'image/png'}]}
};
export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="es"><body>{children}<RegisterSW/></body></html>;
}
