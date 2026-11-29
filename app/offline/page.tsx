import Link from 'next/link';
export default function Offline(){return <main className="wrap"><div className="brand">fantasy<span>bid.</span></div><div className="panel"><h1>Sin conexión</h1><p>Necesitas internet para consultar las pujas actualizadas.</p><Link href="/" className="button primary">Volver a intentar</Link></div></main>}
