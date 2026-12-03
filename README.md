# FantasyBid

[Abre FantasyBid](https://fantasybid-eight.vercel.app): publica subastas de jugadores Fantasy, comparte el enlace y recibe pujas de tus amigos. Las ofertas son ficticias; no hay pagos ni transferencias.

## Qué hace

- Mercado público. Crear y pujar requiere una cuenta de correo y contraseña. Al entrar desde un enlace compartido, vuelves a la subasta.
- Cada vendedor puede consultar quién ha pujado y moderar sus propias subastas. Un administrador puede cancelar subastas sin borrar el historial.
- «Mis subastas» reúne ventas y participación. Los nombres de los pujadores solo los ve el vendedor.
- Notificaciones dentro de la app, pujas en directo y prórroga si alguien puja en los últimos 60 segundos.
- Instalable desde el navegador. La pantalla sin conexión no muestra datos de subastas.

## Desarrollo local

Requisitos: Node.js 24 LTS, npm y un proyecto de Supabase de desarrollo separado de producción.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Abre <http://localhost:3000>. Configura en `.env.local`:

| Variable | Uso |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto Supabase de desarrollo |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave pública de cliente |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave secreta de servidor; nunca se publica ni se comparte |

En un proyecto Supabase **nuevo y vacío**, instala primero `supabase/schema.sql` y luego `supabase/migrations/20261129_seller_moderation.sql`. Comprueba los permisos y las operaciones con cuentas y subastas ficticias antes de usarlo. No ejecutes el esquema base de nuevo sobre un proyecto existente. Configura la URL del sitio y la lista de redirecciones de correo para cada entorno; en desarrollo, permite `http://localhost:3000/cuenta` solo en el proyecto de pruebas.

## Estructura

| Ruta | Contenido |
| --- | --- |
| `app/` | Next.js: mercado, subastas, cuenta y rutas de API |
| `components/` | Notificaciones y registro de la PWA |
| `lib/` | Auth, acceso a datos y validación compartida |
| `public/` | Service worker y archivos públicos |
| `supabase/` | Esquema base y migraciones incrementales |
| `docs/` | Notas de mantenimiento: [moderación](docs/moderation.md) |

## Comprobaciones y publicación

- `npm run lint`: comprueba tipos.
- `npm test`: prueba los destinos de regreso al iniciar sesión.
- `npm run build`: compila para producción. Puede verificarse con variables ficticias como las de CI, sin acceso a datos reales.

La rama de producción es `main` en GitHub. Las variables reales se administran en Vercel o Supabase, no en Git. Antes de publicar, revisa el commit, compílalo y prueba en un entorno separado. Después, comprueba el mercado, el detalle público y que el dominio publicado corresponde al commit esperado. Los cambios de aplicación no aplican migraciones de Supabase automáticamente.
