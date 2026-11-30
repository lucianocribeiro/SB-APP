# Supabase · MyIVA

Scripts de esquema, RLS y utilidades. **No commitear contraseñas ni service role keys.**

- Altas / reset de login: usar `public.asegurar_usuario(mail, password, nombre, rol)` solo desde el SQL Editor o un canal seguro (1Password, etc.), nunca con la clave hardcodeada en un `.sql` del repo.
- Rotación: Authentication → Users en el dashboard de Supabase, o `admin_set_password` desde la app (admin).
- `SUPABASE_SERVICE_ROLE_KEY` y URLs van en variables de entorno (Vercel / local), no en git.

## Parche auditoría 2026-11-26 (SUP-01 / SUP-02 / SUP-07)

Correr **`parche_auditoria_sup01_02_07.sql`** en el SQL Editor.

- Cierra el agujero de `asegurar_usuario` (crear admins / cambiar claves sin login).
- El trigger de alta ya no toma rol/nombre del signup.
- **No rota ni cambia contraseñas de nadie.** Los usuarios de prod siguen igual.
- No hace falta pedirles que cambien clave ni mail.

Después (opcional, dashboard): Authentication → Attack Protection → habilitar *Leaked password protection* (SUP-06).

## Parche auditoría 2026-11-30 (SEG-02 / SEG-04 / SEG-07)

Correr **`parche_auditoria_2026-11-30.sql`** en el SQL Editor.

- Lectura de `clientes`, `apocrifos`, `config` y `perfiles`, y los buckets `ddjj` / `crudos`: sólo usuarios con perfil **activo**.
  Una cuenta creada por registro público (queda inactiva) o un usuario dado de baja ya no ve nada.
- Los usuarios activos no notan ningún cambio.
- Se borró `acceso_pruebas.sql` (abría toda la base al rol anónimo). El parche también borra sus políticas por si se corrió alguna vez.

### SEG-01: rotar contraseñas (manual, urgente)

Las contraseñas de los usuarios que figuraban en los `fix_login_*.sql` / `mails_reales_equipo.sql` quedaron en el historial de git.
Hay que cambiarlas, empezando por **sistemas** y los administradores:

- Desde la app (Configuración → Usuarios y roles, como admin) o en el SQL Editor con
  `select public.admin_set_password('<mail>', '<clave temporal>', true);` — el usuario la cambia en el próximo ingreso.
- La clave temporal se pasa por un canal seguro, nunca en un `.sql` del repo.
- Dashboard → Authentication → Attack Protection → habilitar *Leaked password protection*.
