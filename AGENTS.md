# Guía de mantenimiento de FantasyBid

- Continúa en este repositorio y usa commits pequeños y descriptivos. No reescribas el historial ni reviertas cambios de otra persona sin autorización.
- Localiza primero el flujo en `app/`; conserva los permisos de servidor y la privacidad de los pujadores. El cliente no debe decidir quién es administrador ni acceder a credenciales privilegiadas.
- Conserva las subastas y pujas moderadas en el historial. Prueba crear, pujar y cancelar con datos ficticios en un entorno separado, no en producción.
- Ejecuta `npm ci`, `npm run lint`, `npm test` y `npm run build` antes de entregar cambios. Usa las variables ficticias de CI para una compilación aislada.
- No leas ni publiques credenciales del servidor. No copies datos, sesiones ni tokens de producción a pruebas, commits o informes.
- Los cambios de esquema van en `supabase/migrations/`. Distingue entre escribir una migración y aplicarla; no ejecutes SQL de escritura en un entorno compartido sin autorización específica.
- Para un despliegue autorizado, comprueba proyecto, rama y commit antes y después. Distingue comprobaciones locales, de vista previa y de producción.
