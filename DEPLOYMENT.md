# Despliegue EsyRent (Vercel + Render/Railway + Supabase)

## Arquitectura

| Componente | Servicio | URL ejemplo |
|------------|----------|-------------|
| Frontend Angular | Vercel | `https://esy-rent.vercel.app` |
| Backend Spring Boot | Railway | `https://esyrent-api.up.railway.app` |
| PostgreSQL | Supabase | `db.xxxxx.supabase.co:5432` |
| Archivos (imágenes) | Disco en Railway **o** Supabase Storage | Ver sección imágenes |

---

## Por qué no se ven las imágenes

1. **Rutas absolutas de Windows** en BD (`C:\...\uploads\...`) — corregido: ahora se guarda solo el nombre del archivo y se sirve por **`GET /files/{id}/content`**.
2. **`<img>` no envía header Authorization** — el front añade `?token=...` en la URL (ya implementado).
3. **En Railway el disco es efímero**: al redesplegar se pierden archivos en `uploads/`. Para producción estable usa **Supabase Storage** (recomendado abajo).

### Probar en local

1. Reinicia backend y `ng serve`.
2. Sube de nuevo una imagen a una propiedad (archivos viejos pueden tener ruta absoluta rota).
3. En DevTools → Network, la imagen debe pedir:  
   `http://localhost:8080/files/123/content?token=...`

---

## 1. Supabase (base de datos)

1. Crea proyecto en [supabase.com](https://supabase.com).
2. **Project Settings → Database** → copia **Connection string** (URI, modo Transaction o Session).
3. Usuario: `postgres`, contraseña la que definiste, host `db.<ref>.supabase.co`, puerto `5432`, SSL `require`.

Ejemplo JDBC:

```text
jdbc:postgresql://db.abcdefgh.supabase.co:5432/postgres?sslmode=require
```

---

## 2. Render (backend con Docker)

Render **no tiene runtime Java**. Elige **Docker** como lenguaje/entorno.

1. Repo del backend debe incluir `Dockerfile` (ya en la raíz del proyecto).
2. **New → Web Service** → conecta el repo.
3. **Language:** `Docker` (no Node).
4. **Dockerfile path:** `./Dockerfile` (por defecto).
5. Deja vacíos Build Command y Start Command (los define el Dockerfile).
6. **Environment** (mismas variables que Railway):

| Variable | Valor |
|----------|--------|
| `SPRING_PROFILES_ACTIVE` | `supabase` |
| `DATABASE_URL` | JDBC Supabase |
| `DATABASE_USERNAME` | `postgres` |
| `DATABASE_PASSWORD` | … |
| `JWT_SECRET` | … |
| `CORS_ALLOWED_ORIGINS` | URL del front en Vercel/Render |
| `FILE_STORAGE_PATH` | `uploads` |

7. URL del servicio: `https://tu-api.onrender.com` → ponla en `environment.prod.ts`.

**Plan free:** el servicio se duerme; el primer request puede tardar ~1 min.

**Health check (opcional):** path `/actuator/health` si Actuator está habilitado.

---

## 2b. Railway (backend, alternativa)

1. Conecta el repo `EsyRent` (carpeta backend).
2. **Build**: `mvn -DskipTests package`
3. **Start**: `java -jar target/esyrent-0.0.1-SNAPSHOT.jar`
4. Variables de entorno:

| Variable | Valor |
|----------|--------|
| `SPRING_PROFILES_ACTIVE` | `supabase` |
| `DATABASE_URL` | JDBC de Supabase (arriba) |
| `DATABASE_USERNAME` | `postgres` |
| `DATABASE_PASSWORD` | tu contraseña Supabase |
| `JWT_SECRET` | string largo aleatorio (mín. 32 chars) |
| `CORS_ALLOWED_ORIGINS` | `https://tu-app.vercel.app` (sin barra final) |
| `FILE_STORAGE_PATH` | `uploads` |
| `PORT` | Railway lo inyecta solo |

5. Genera dominio público → copia URL (`https://xxx.up.railway.app`).

**Nota imágenes en Railway:** los archivos en `uploads/` se borran al redeploy. Para entrega académica puede bastar; para producción usa Supabase Storage.

### Supabase Storage (recomendado para imágenes)

1. En Supabase: **Storage** → bucket `esyrent-files` → **Public**.
2. Sube manualmente o (fase 2) integra upload desde el backend guardando URL pública en `storage_path`:
   `https://<ref>.supabase.co/storage/v1/object/public/esyrent-files/<archivo>`
3. El frontend ya soporta URLs `https://` en `storagePath` sin pasar por el API.

---

## 3. Vercel (frontend)

1. Importa repo `esyFront`.
2. **Build command:** `npm run build`
3. **Output directory:** `dist/esyFront/browser` (Angular 17+ application builder)
4. Variable de entorno (opcional si usas `environment.prod.ts`):

| Variable | Valor |
|----------|--------|
| — | Edita `src/environments/environment.prod.ts` → `apiUrl: 'https://TU-RAILWAY.up.railway.app'` |

5. `vercel.json` ya incluye rewrite SPA.

6. Redespliega después de cambiar `apiUrl`.

---

## 4. Checklist post-despliegue

- [ ] Login funciona (CORS + JWT).
- [ ] Marketplace / propiedades cargan datos.
- [ ] Subir imagen y verla en detalle (nuevo upload).
- [ ] Solicitud → aprobar → contrato → pago (tenant).

---

## Variables sensibles

No subas a Git:

- `application-local.properties` con contraseñas (usa `.gitignore`).
- Contraseñas de correo en `application.properties` — en prod usa variables de entorno.

---

## Perfiles Spring

| Perfil | Uso |
|--------|-----|
| `local` | Postgres en tu PC |
| `supabase` | Postgres Supabase + variables env |
| `prod` | Igual que supabase, alias producción |

Activa con: `SPRING_PROFILES_ACTIVE=supabase`
