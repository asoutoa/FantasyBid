import './globals.css';
import type { Metadata } from 'next';
export const metadata:Metadata={title:'FantasyBid · Subastas de tu liga',description:'Puja anónimamente por jugadores Fantasy entre amigos.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="es"><body>{children}</body></html>;}
