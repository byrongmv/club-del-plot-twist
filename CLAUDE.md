# CLUB DEL PLOT TWIST — Plan Maestro del Proyecto
> v3 — auditada + entorno real confirmado. Colocar en la raíz del proyecto como `CLAUDE.md`.
> Claude Code lo lee automáticamente al iniciar sesión en esa carpeta.

---

## 0. Resumen

**Nombre:** El Club del Plot Twist
**Qué es:** Plataforma de reseñas de libros y películas donde **solo la administradora publica reseñas**.
La comunidad interactúa: comenta, califica la película (1-5 ⭐) y califica la reseña en sí (1-5 ⭐).
El protagonista no es la película — es la voz de quien reseña.

**Identidad visual:** dark academia + lujo cinematográfico + sala de lectura acogedora.

**Stack:**
- Next.js 14+ (App Router) + TypeScript
- Tailwind CSS
- Supabase (Postgres + Auth + Storage)
- Zod para validación
- Upstash Redis + `@upstash/ratelimit`
- `html-to-image` para exportar la reseña como PNG
- Deploy: Vercel + Supabase Cloud

---

## 1. FASE 0 — Configuración inicial (PowerShell) ✅ HECHO

**Ubicación real del proyecto:**
`C:\Users\byron\OneDrive\Desktop\El Club del Plot Twist\app`

```powershell
cd "$env:USERPROFILE\OneDrive\Desktop\El Club del Plot Twist\app"
npm run dev
```

⚠️ El Escritorio está sincronizado con OneDrive. Funciona, pero si `npm install` falla con
`EPERM: operation not permitted`, pausar la sincronización de OneDrive (ícono de nube en la
barra de tareas → Pausar sincronización) y repetir el comando.

La carpeta contenedora lleva el nombre de la web; el proyecto Next.js vive en la subcarpeta
`app/` (sin espacios) para evitar problemas con herramientas de CLI.

### Entorno confirmado (actualizar si cambia)
| Elemento | Valor |
|---|---|
| Next.js | **16.3.0** (App Router + Turbopack) |
| Tailwind CSS | **v4** (vía `@tailwindcss/postcss`) |
| TypeScript | sí |
| Estructura | `src/` + alias `@/*` |
| Puerto de desarrollo | **3001** (el 3000 está ocupado por otro proceso) |
| Git | repositorio ya inicializado dentro de `app/` |

⚠️ **El puerto 3001 debe usarse consistentemente** en: Redirect URLs de Supabase Auth,
configuración de CORS y allowlist de dominios en desarrollo.

📄 `create-next-app` generó un `AGENTS.md` automáticamente. No estorba, no borrarlo.
El `CLAUDE.md` (este archivo) es el que lee Claude Code como memoria del proyecto.

## 2. FASE 1 — Sistema de diseño

### 2.1 Tokens — YA IMPLEMENTADOS

🔴 **Tailwind v4 no usa `tailwind.config.js` para el tema.** La configuración vive en el CSS
mediante la directiva `@theme`. No crear ni editar `tailwind.config.js` para colores o fuentes.

**`src/app/globals.css`** (contenido completo, no agregar nada del template original):

```css
@import "tailwindcss";

@theme {
  /* Superficies */
  --color-ink: #120f0d;        /* fondo principal */
  --color-sidebar: #0d0c0b;    /* sidebar, más oscuro */
  --color-surface: #1a1613;    /* tarjetas elevadas */
  --color-line: #2a241f;       /* bordes finos */

  /* Texto */
  --color-cream: #f1e9dd;      /* texto principal */
  --color-sand: #b8ac9c;       /* texto secundario */

  /* Acentos */
  --color-gold: #c9a876;       /* dorado champán */
  --color-parchment: #e8dcc8;  /* botón primario */

  /* Tipografía */
  --font-display: var(--font-playfair), Georgia, serif;
  --font-body: var(--font-inter), system-ui, sans-serif;

  /* Radios */
  --radius-card: 14px;
  --radius-soft: 10px;
}

body {
  background: var(--color-ink);
  color: var(--color-cream);
}
```

**Clases disponibles:** `bg-ink` · `bg-sidebar` · `bg-surface` · `border-line` · `text-cream` ·
`text-sand` · `text-gold` · `bg-parchment` · `font-display` · `font-body` · `rounded-card` ·
`rounded-soft`

**Fuentes:** cargadas con `next/font/google` en `src/app/layout.tsx` (Playfair Display + Inter),
expuestas como variables CSS `--font-playfair` y `--font-inter` en el `<html>`.

⚠️ **No usar `@import` de Google Fonts ni `<link>` a fonts.googleapis.com.** `next/font` sirve
las fuentes desde el propio dominio, lo cual es necesario para dos cosas del plan:
el CSP estricto de la Fase 3 y la exportación a PNG con `html-to-image`.

### 2.2 Orden de construcción de componentes
Con datos mock, sin backend:
1. Sidebar + tarjeta "Únete al club"
2. Header (buscador + avatar)
3. Hero con overlay oscuro
4. **Tarjeta de reseña** ← la más importante: se reutiliza para la exportación a PNG
5. Tarjeta "Recomendación del club"
6. Panel "Actividad del club"

### 2.3 Restricción de diseño para la Fase 2
La tarjeta de reseña debe construirse **sin `background-image` en CSS y sin fuentes externas
dentro del nodo capturado**. `html-to-image` no captura confiablemente ninguna de las dos.
Usar `<img>` real para la portada y esperar `document.fonts.ready` antes de capturar.

### 2.4 Arquitectura de imágenes (intercambiables)

🎯 **Objetivo:** poder cambiar cualquier imagen editando UNA línea, sin tocar componentes.
Plan: empezar con stock gratuito (Unsplash/Pexels) → sustituir por fotografía propia donde
convenga, sin refactorizar nada.

#### Registro central — `src/lib/images.ts`

Única fuente de verdad. Cada entrada:

```ts
export type ImageAsset = {
  src: string;          // ruta local (/images/...) o URL remota
  alt: string;          // descriptivo, en español
  credit?: string;      // "Foto de X en Unsplash" — requerido para stock
  treatment?: Treatment; // filtro atmosférico, ver abajo
  focal?: string;       // object-position, ej. "center 30%"
};

export const IMAGES = {
  heroBackground: { ... },
  bookCardBackground: { ... },
  movieCardBackground: { ... },
  recommendationCover: { ... },
  reviewCovers: { ... },
  avatars: { ... },
} satisfies Record<string, ImageAsset | Record<string, ImageAsset>>;
```

Los componentes **nunca** llevan rutas de imagen escritas a mano. Siempre `IMAGES.loQueSea`.

#### Tratamientos atmosféricos

Las fotos vendrán de fuentes distintas y se verán dispares. Los filtros las unifican.
Definir en `globals.css` como clases utilitarias:

| Tratamiento | Uso | Efecto aproximado |
|---|---|---|
| `treat-hero` | fondo del hero | oscurecer fuerte, calidez alta, contraste medio |
| `treat-card` | fondos de tarjetas grandes | oscurecer medio, calidez media |
| `treat-cover` | portadas y pósters | leve calidez, mantener legibilidad |
| `treat-avatar` | fotos de usuarios | mínimo, solo unificar temperatura |

Implementados con `filter: brightness() contrast() saturate() sepia()` y una capa
de overlay cálido en `::after` cuando haga falta más calidez de la que da `sepia`.

⚠️ Los valores exactos se calibran **al final**, cuando todas las imágenes reales estén
puestas. Empezar con valores conservadores.

#### Componente wrapper — `src/components/ui/AtmosphericImage.tsx`

Envuelve `next/image` y aplica automáticamente el tratamiento, el `object-position` focal
y el `alt`. Recibe un `ImageAsset` completo, no props sueltas.

Debe manejar el caso de imagen faltante mostrando un gradiente placeholder, para que
durante el desarrollo nada se rompa si un archivo aún no existe.

⚠️ **Compatibilidad con `html-to-image` (§3.5):** en la tarjeta de reseña, las portadas
deben renderizarse con `crossOrigin="anonymous"` y probablemente `unoptimized` para evitar
que el canvas se contamine al exportar el PNG. Verificar la exportación después de
integrar imágenes reales.

#### Carpetas

```
public/images/
  hero/          fondo del hero
  cards/         fondos de "Libros" y "Películas"
  covers/        portadas y pósters de ejemplo (mock)
  avatars/       fotos de usuarios (mock)
```

#### Dominios remotos

`next.config.ts` debe declarar `remotePatterns` para los hosts que se usen:
`images.unsplash.com`, `images.pexels.com`, `covers.openlibrary.org`, `image.tmdb.org`.
Sin esto, `next/image` rechaza las URLs externas.

#### Créditos
Unsplash y Pexels no exigen atribución legalmente, pero el campo `credit` queda registrado
para poder añadir una página de créditos si se decide. No borrar ese dato al sustituir
imágenes.

#### 🆕 Fuentes de portadas reales (relevante para la Fase 2)
- **Libros:** Open Library Covers API — `https://covers.openlibrary.org/b/isbn/{ISBN}-L.jpg`
- **Películas:** TMDB API (requiere API key gratuita, va en variable de entorno del servidor)

Esto permitirá que en el panel de administración se busque el título y se traiga la portada
automáticamente, en vez de subirla a mano.

## 3. FASE 2 — Funcionalidad y arquitectura

### 3.1 Roles
- **Administradora:** único rol que publica reseñas. Se crea **manualmente vía SQL** en Supabase.
- **Usuario registrado:** comenta, califica película y califica reseña.
- **Visitante anónimo:** lee, descarga la reseña como imagen, copia el link. Sin cuenta no comenta ni califica.

### 3.2 Modelo de datos

```sql
-- Perfiles públicos. NO contiene el rol (ver tabla admins).
profiles
  id            uuid PK  -- = auth.users.id
  alias         text
  avatar_url    text
  created_at    timestamptz

-- 🔒 CORREGIDO: el rol vive aquí, aislado.
-- Sin políticas RLS de INSERT/UPDATE/DELETE para nadie.
-- Solo se escribe desde el SQL Editor de Supabase.
admins
  user_id       uuid PK  -- FK -> auth.users.id
  created_at    timestamptz

reviews
  id                uuid PK
  slug              text UNIQUE
  admin_id          uuid FK -> profiles.id
  display_name      text            -- alias o nombre real, elegido por reseña
  media_type        text ('libro' | 'pelicula')
  title             text
  cover_image_url   text
  admin_rating      int CHECK (1-5)
  review_text       text            -- sin límite de caracteres
  status            text ('draft' | 'published')  -- 🆕 evita publicación accidental
  published_at      timestamptz NULL
  created_at        timestamptz
  updated_at        timestamptz

ratings
  id            uuid PK
  review_id     uuid FK -> reviews.id ON DELETE CASCADE
  user_id       uuid FK -> profiles.id
  target_type   text ('pelicula' | 'resena')
  score         int CHECK (1-5)
  created_at    timestamptz
  updated_at    timestamptz
  UNIQUE (review_id, user_id, target_type)

comments
  id            uuid PK
  review_id     uuid FK -> reviews.id ON DELETE CASCADE
  user_id       uuid FK -> profiles.id
  content       text CHECK (length between 1 and 2000)
  is_hidden     boolean DEFAULT false   -- 🆕 moderación (soft delete por la admin)
  created_at    timestamptz
```

🆕 **Vista de agregados** para no recalcular promedios en cada request:
```sql
review_stats (VIEW)
  review_id, avg_movie_rating, count_movie_ratings,
  avg_review_rating, count_review_ratings, comment_count
```

🆕 **Slug:** generar con slugify (sin acentos, minúsculas, guiones) + sufijo corto aleatorio
si ya existe. Nunca derivarlo solo del título.

### 3.3 Flujo de publicación (solo admin)
1. Login → dashboard admin (**protegido en servidor**, no solo ocultando UI)
2. Nueva reseña → elige alias/nombre real, tipo, título, sube portada
3. Califica 1-5
4. Escribe la reseña (sin límite)
5. Guarda como `draft` → previsualiza → **Publicar** cambia `status` y setea `published_at`
6. En la página pública: **Descargar como imagen** y **Copiar link**

### 3.4 Flujo de interacción
- Cualquiera (sin login): leer, descargar PNG, copiar link.
- Logueado: comentar, calificar película, calificar reseña. Los ratings son **upsert** — repetir
  actualiza el voto, no lo duplica (garantizado por el UNIQUE).
- Admin: puede ocultar comentarios (`is_hidden = true`).

### 3.5 Descarga como imagen
`html-to-image` sobre el nodo DOM de la tarjeta ya renderizada. Sin backend.

⚠️ **Requisitos técnicos** (si no, la imagen sale en blanco o rota):
- Las portadas deben servirse desde Supabase Storage con **CORS habilitado** y el `<img>` debe
  llevar `crossOrigin="anonymous"`, o el canvas se contamina y la exportación falla.
- Fuentes ya cargadas antes de capturar (`document.fonts.ready`).
- Ver sección 4.4: el CSP debe permitir `data:` en `img-src`.

---

## 4. FASE 3 — Seguridad (5 capas)

### 4.1 Gestión de secretos
- `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` → públicas **por diseño**.
  Su seguridad depende **enteramente de RLS**, no de ocultarlas.
- `SUPABASE_SERVICE_ROLE_KEY` → 🔴 **no usar en la aplicación en absoluto.** Ignora RLS por
  completo. Solo desde tu máquina para migraciones y para crear la admin.
- `.env.local` en `.gitignore` (Next.js ya lo incluye por defecto — verificar).
- Generar `.env.example` sin valores reales.

⚠️ **Corrección importante:** **Supabase no soporta restricción por dominio/referrer HTTP para
la anon key** (a diferencia de Google Maps o Firebase). Configurar Site URL y Redirect URLs en
Auth → URL Configuration solo limita los redirects de autenticación, no las llamadas a la API.
La defensa real es RLS + rate limiting + CAPTCHA en signup.

🆕 Activar **Turnstile o hCaptcha** en Supabase Auth (Auth → Settings → Bot protection) para
prevenir registros masivos automatizados.

### 4.2 RLS y prevención de IDOR

Activar RLS en las 4 tablas. Políticas base:

```sql
-- Función helper. SECURITY DEFINER evita la recursión infinita de RLS
-- (política que consulta una tabla que a su vez tiene RLS).
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$ select exists (select 1 from admins where user_id = auth.uid()) $$;
```

| Tabla | Política |
|---|---|
| `admins` | Ninguna política de escritura. SELECT solo para el propio usuario. |
| `profiles` | SELECT público. UPDATE solo `auth.uid() = id`. |
| `reviews` | SELECT público **solo si `status='published'`** (o si `is_admin()`). INSERT/UPDATE/DELETE solo `is_admin()`. |
| `ratings` | SELECT público. INSERT/UPDATE solo si `auth.uid() = user_id`. 🆕 UPDATE necesario para el upsert. |
| `comments` | SELECT público si `is_hidden = false`. INSERT si `auth.uid() = user_id`. UPDATE/DELETE: autor o `is_admin()`. |

**IDOR:** nunca aceptar `user_id` desde el cliente — siempre derivarlo del token en servidor
(`auth.uid()` en RLS, o `supabase.auth.getUser()` en Route Handlers). Verificado en dos capas:
RLS en la base + chequeo en el servidor.

**Rutas de admin:** proteger en el servidor (middleware + verificación en Server Component).
Ocultar el enlace en la UI **no es protección**.

**SQLi:** el cliente de Supabase parametriza automáticamente. Prohibido `.rpc()` con SQL
construido por concatenación y prohibido pasar input de usuario a funciones `raw`.

### 4.3 Storage 🆕
Bucket `covers`:
- Políticas: INSERT/UPDATE/DELETE solo si `is_admin()`. SELECT público.
- Límite de tamaño de archivo (ej. 2 MB) y allowlist de MIME types (`image/jpeg`, `image/png`, `image/webp`).
- Habilitar CORS para el dominio oficial (necesario para la exportación PNG).

### 4.4 CORS, rate limiting y cabeceras

**CORS:** el backend solo acepta el dominio oficial. Nota: si usas Server Actions en vez de
Route Handlers, Next.js ya aplica protección same-origin; CORS aplica sobre todo a los
Route Handlers.

**Rate limiting** (Upstash), por IP y por usuario autenticado:
| Endpoint | Límite sugerido |
|---|---|
| Comentarios | 5/min por usuario |
| Ratings | 20/min por usuario |
| 🆕 Login / signup / reset | 5/min por IP |
| 🆕 Subida de portadas | 10/hora por admin |

**Cabeceras** en `next.config.js`: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`,
`X-Frame-Options: DENY`, `Referrer-Policy`, `Strict-Transport-Security`.

⚠️ **CSP en Next.js — dos trampas conocidas:**
1. Next.js inyecta scripts inline; un CSP estricto rompe la app. Usar **nonce generado en
   middleware** en vez de `'unsafe-inline'` para `script-src`.
2. `html-to-image` necesita `img-src 'self' data: blob:` y `style-src` que permita inline,
   o la exportación PNG falla en silencio. Probar la descarga **después** de aplicar el CSP.

### 4.5 Validación y sanitización

- **Servidor:** Zod en todos los inputs, sin excepción — reseña, comentario, rating, perfil,
  y los parámetros de las rutas dinámicas.
- **Cliente:** React escapa texto por defecto. **No usar `dangerouslySetInnerHTML`.**
  🆕 El vector real de XSS son los **comentarios**, no el texto de la reseña — validar y
  renderizar como texto plano.
- 🆕 Si más adelante quieres formato enriquecido en las reseñas: `react-markdown` +
  `rehype-sanitize`. Nunca HTML crudo.

---

## 5. Orden de ejecución

1. ~~**Fase 0** — carpeta + proyecto Next.js~~ ✅ hecho
2. ~~Tokens de diseño (§2.1)~~ ✅ hecho
3. **Fase 1** — componentes con datos mock
4. Proyecto en Supabase + migraciones (§3.2) + RLS desde el inicio (§4.2)
5. **Fase 2** — auth + CRUD de reseñas/comentarios/ratings + exportación PNG
6. **Fase 3** — capas restantes de seguridad
7. Deploy a Vercel + variables de entorno
8. **Pruebas de humo obligatorias:**
   - [ ] Crear reseña como admin, publicar, ver pública
   - [ ] Un `draft` NO es visible sin login
   - [ ] Usuario normal intenta insertar en `reviews` → debe fallar
   - [ ] 🔴 Usuario normal intenta insertarse en `admins` → debe fallar
   - [ ] Calificar dos veces → actualiza, no duplica
   - [ ] Descargar PNG **con el CSP ya activo**
   - [ ] F12 → ninguna llave privada expuesta
   - [ ] Cambiar un ID en la URL → no expone datos ajenos

---

## Decisiones abiertas
- Registro de usuarios: asumido email + contraseña. Alternativas: Google OAuth o magic link.
- Edición de reseña ya publicada: definir si los ratings de la comunidad se conservan o se
  resetean. Recomendación: conservarlos, y registrar `updated_at` visible.
- ¿Los comentarios permiten respuestas anidadas? Asumido que no (lista plana). Cambiarlo
  después implica migración.
