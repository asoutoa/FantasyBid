# Moderación de FantasyBid

- El creador autenticado puede cancelar sus subastas y anular pujas de sus subastas.
- La cuenta `souto` está incluida en `public.app_admins` por identificador de usuario y puede cancelar cualquier subasta.
- Las cancelaciones son lógicas (`cancelled_at`) y las pujas anuladas conservan su registro (`voided_at`, `void_reason`, `voided_by`).
- Las ofertas y el ganador se recalculan tras cada anulación.
- Los permisos se comprueban en funciones PostgreSQL tras validar el JWT en las rutas Next.js.
- Las subastas canceladas desaparecen del mercado y siguen accesibles desde los enlaces anteriores.
- No se borran filas históricas.
