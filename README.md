# FantasyBid

Subastas de jugadores de Fantasy entre amigos. Requiere **cuenta de correo y contraseña** tanto para publicar como para pujar. Los nombres de los pujadores son privados para todos salvo el vendedor autenticado.

## Stack
- Next.js 15 / React 19 / TypeScript
- Supabase Auth + Postgres con RLS
- Vercel

## Variables de entorno (Vercel)
- `NEXT_PUBLIC_SUPABASE_URL`: URL de tu proyecto
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: clave pública para el navegador
- `SUPABASE_SERVICE_ROLE_KEY`: clave secreta para rutas del servidor (jamás `NEXT_PUBLIC_`)

## Esquema
- Ejecuta `supabase/schema.sql` en un proyecto nuevo.
- El proyecto existente ya tiene aplicadas las migraciones de usuarios y pujas verificadas.

## Funcionamiento
1. Regístrate con correo, contraseña y nombre de usuario único; confirma el correo si Supabase lo solicita.
2. Inicia sesión, crea un jugador en subasta y comparte el enlace.
3. Cada participante inicia sesión para pujar. El servidor usa el UID verificado en Supabase Auth y toma el nombre de `public.profiles`, nunca de un campo libre.
4. Si eres el propietario, verás todas las identidades de los pujadores en la subasta desde cualquier dispositivo en el que inicies sesión.

## Limitaciones del MVP
- No hay transferencias automáticas ni pagos reales.
- Las subastas antiguas, sin propietario autenticado, mantienen temporalmente el enlace de vendedor original.
- Usuarios autenticados pueden crear cuentas falsas; se verifica la posesión de la cuenta, no la identidad real de una persona.
- El mercado sigue siendo público; aún faltan ligas privadas, rate limiting y controles antiabuso.
- El enlace de invitación por sí solo permite ver la subasta, pero no pujar sin cuenta.
