# FantasyBid

Aplicación web para subastas de jugadores de Fantasy entre amigos. Los compradores introducen su nombre (sin registro), ven el importe de todas las pujas, pero solo el vendedor conoce quién puja.

## Requisitos

- Next.js 15 y Node.js 20 o superior
- Un proyecto de Supabase
- Cuenta de Vercel para publicar

## Configuración

1. En Supabase > SQL Editor, ejecuta `supabase/schema.sql`.
2. En Supabase > Settings > API Keys, copia la clave secreta del servidor (legacy `service_role` o `sb_secret_...`). No uses la clave pública en la variable secreta.
3. En Vercel, importa este repositorio desde GitHub.
4. Configura las variables de entorno:
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://qgblhvxkamdecgqkiuzv.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY` = clave secreta de API de Supabase (solo servidor, nunca en GitHub).
5. Despliega desde Vercel.

## Prueba

- Crea una subasta de 1 minuto.
- Guarda el enlace de vendedor de la URL que contiene `?seller=...` y no lo compartas.
- Comparte solo el enlace público de la subasta.
- Abre la subasta en distintos móviles; las pujas se sincronizan cada 4-5 segundos.

## Seguridad y limitaciones del MVP

- No hay contraseñas ni cuentas. **Los nombres no están verificados**, y una persona puede suplantar a otra. Úsalo solo entre amigos para importes virtuales.
- Quien conozca el enlace secreto del vendedor puede consultar las identidades de los compradores.
- Las tablas están protegidas con RLS y solo las API del servidor pueden leer/escribir los nombres.
- Las pujas se validan de forma atómica en PostgreSQL y se rechazan tras el fin de la subasta.
- Las subastas del mercado son públicas (no existen ligas privadas todavía).
- No hay protección contra bots/rate limiting: no está listo para lanzamiento comercial.
- No se integra ni transfiere jugadores en ningún Fantasy.
- Los datos se muestran en la moneda virtual del Fantasy; no se admiten pagos reales.
