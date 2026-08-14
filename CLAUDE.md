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
| `treat-portrait` | fotografías grandes sin texto encima (carrusel de Meli, §3.10) | calidez fotográfica leve, sin el oscurecido fuerte de `treat-hero` |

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

🔴 **NO hay registro de usuarios.** Solo la administradora tiene cuenta.

- **Administradora:** única cuenta del sistema. Publica reseñas, oculta comentarios.
  Se crea manualmente vía SQL en Supabase.
- **Visitante anónimo:** lee, descarga la reseña como imagen, copia el link,
  **comenta eligiendo un alias**, y califica película y reseña. Sin cuenta, sin correo,
  sin contraseña.

### 3.2 Modelo de datos

```sql
-- 🔒 Única cuenta del sistema. Sin políticas de escritura para nadie.
-- Solo se escribe desde el SQL Editor de Supabase.
admins
  user_id       uuid PK  -- FK -> auth.users.id
  created_at    timestamptz

reviews
  id                uuid PK
  slug              text UNIQUE
  admin_id          uuid FK -> admins.user_id
  display_name      text            -- alias o nombre real, elegido por reseña
  media_type        text ('libro' | 'pelicula')
  title             text
  author            text            -- 🆕 autor del libro o director de la película
  cover_image_url   text
  admin_rating      int CHECK (1-5)
  review_text       text            -- sin límite de caracteres
  status            text ('draft' | 'published')
  published_at      timestamptz NULL
  created_at        timestamptz
  updated_at        timestamptz

-- 🆕 Sin user_id: los votos son anónimos.
ratings
  id            uuid PK
  review_id     uuid FK -> reviews.id ON DELETE CASCADE
  target_type   text ('pelicula' | 'resena')
  score         int CHECK (1-5)
  voter_token   text     -- UUID generado en el navegador y guardado en localStorage
  ip_hash       text     -- SHA-256 de (IP + salt del servidor). NO reversible
  created_at    timestamptz
  updated_at    timestamptz
  UNIQUE (review_id, voter_token, target_type)

-- 🆕 Sin user_id: alias libre elegido por el visitante.
comments
  id            uuid PK
  review_id     uuid FK -> reviews.id ON DELETE CASCADE
  alias         text CHECK (length between 2 and 30)
  content       text CHECK (length between 1 and 2000)  -- SOLO TEXTO
  is_hidden     boolean DEFAULT false   -- moderación manual de la administradora
  ip_hash       text     -- antispam. NO reversible
  voter_token   text NULL  -- 🆕 (0005) mismo token que en `ratings`. Solo para
                           -- emparejar en el servidor un comentario con la
                           -- puntuación que esa misma persona le dio a la obra
                           -- y mostrarla junto al alias. NUNCA se expone tal
                           -- cual a otros visitantes ni se selecciona en
                           -- consultas que lleguen a un componente cliente —
                           -- solo el número resultante (la puntuación) sale
                           -- del servidor. Nullable: comentarios previos a la
                           -- migración no lo tienen.
  created_at    timestamptz
```

**Vista de agregados** `review_stats`: review_id, avg_movie_rating, count_movie_ratings,
avg_review_rating, count_review_ratings, comment_count.

**Slug:** slugify (sin acentos, minúsculas, guiones) + sufijo corto aleatorio si ya existe.

⚠️ **Limitación aceptada del voto anónimo:** `voter_token` vive en localStorage y se pierde
al limpiar el navegador; `ip_hash` no sirve como identificador fiable porque los operadores
móviles en Ecuador comparten IP entre miles de usuarios (CGNAT). **No se puede garantizar
un voto por persona.** Frena el doble clic accidental, no a alguien decidido. Las
calificaciones son orientativas, no datos exactos — no construir funcionalidad que dependa
de su precisión.

⚠️ **El alias no es identidad.** Dos visitantes pueden usar el mismo alias. No usarlo nunca
como clave ni para atribuir historial.

### 3.3 Flujo de publicación (solo admin)
1. Login → dashboard admin (**protegido en servidor**, no solo ocultando UI)
2. Nueva reseña → elige alias/nombre real, tipo, título, sube portada
3. Califica 1-5
4. Escribe la reseña (sin límite)
5. Guarda como `draft` → previsualiza → **Publicar** cambia `status` y setea `published_at`
6. En la página pública: **Descargar como imagen** y **Copiar link**

### 3.4 Flujo de interacción (visitantes anónimos)

- **Leer, descargar PNG, copiar link:** sin ninguna barrera.
- **Calificar:** elige 1-5 estrellas para la película y/o para la reseña. Se guarda con el
  `voter_token` del navegador. Si ya votó, actualiza su voto (upsert).
- **Comentar:** escribe alias + texto, resuelve el CAPTCHA, envía. Si el filtro de
  moderación da positivo, se rechaza y **se le devuelve su texto** con un mensaje claro.
- **Admin:** puede ocultar cualquier comentario (`is_hidden = true`).

### 3.5 Descarga como imagen
`html-to-image` sobre el nodo DOM de la tarjeta ya renderizada. Sin backend.

⚠️ **Requisitos técnicos** (si no, la imagen sale en blanco o rota):
- Las portadas deben servirse desde Supabase Storage con **CORS habilitado** y el `<img>` debe
  llevar `crossOrigin="anonymous"`, o el canvas se contamina y la exportación falla.
- Fuentes ya cargadas antes de capturar (`document.fonts.ready`).
- Ver sección 4.4: el CSP debe permitir `data:` en `img-src`.

---

### 3.6 Decisiones de producto confirmadas

| Decisión | Valor |
|---|---|
| Naturaleza del proyecto | **Personal** (de la administradora), no institucional |
| Cuentas de lectores | **NO existen.** Solo la administradora tiene cuenta |
| Identidad al comentar | **Alias libre**, escrito en el momento. Sin verificación |
| Comentarios | **Solo texto.** Sin imágenes, archivos ni enlaces |
| Moderación | Motor de reglas con **bloqueo directo**. Sin cola de revisión |
| Alcance del filtro | **Solo comentarios.** NO aplica al texto de la administradora |

⚠️ **Comentarios solo texto es una decisión de seguridad deliberada.** Elimina: subida de
archivos maliciosos, abuso de almacenamiento, contenido ilegal alojado y moderación de
imágenes. No añadir subida de imágenes sin reevaluar todo esto.

#### Elementos de diseno reconvertidos
Tres piezas asumian cuentas de usuario. Resueltas asi:
- **"Mi Club"** -> pagina `/mi-club`, perfil publico de Meli (3.9)
- **"Unete al club"** -> pagina `/unete` con enlaces a redes sociales (3.9)
- **"Actividad del club"** -> sigue valido: muestra alias de comentarios recientes,
  no usuarios registrados

### 3.7 Moderación de comentarios

🔴 **Moderación ≠ seguridad.** Un filtro de palabras no protege contra SQLi, XSS ni acceso
no autorizado a la base de datos (ver §4.2 y §4.5). Son problemas distintos.

**Motor de reglas en el servidor**, en `src/lib/moderation.ts`.
🔴 **Se ejecuta SOLO sobre comentarios de visitantes.** El texto de la reseña que escribe
la administradora NO pasa por el filtro — puede necesitar citar lenguaje fuerte
legítimamente (p. ej. una reseña de *El club de la pelea*).

**Capa 1 — Normalización previa** (sin esto el filtro es trivial de evadir):
- minúsculas
- quitar tildes y diacríticos
- leetspeak: `3→e`, `0→o`, `1→i`/`l`, `4→a`, `@→a`, `$→s`, `5→s`
- colapsar repetidos (`hoooola` → `hola`)
- colapsar separadores intercalados (`t-o-n-t-o` → `tonto`)

**Capa 2 — Coincidencia por palabra completa**, nunca por subcadena, para evitar falsos
positivos con palabras inocentes que contienen otra dentro.

**Capa 3 — Bloqueo directo.** El comentario NO se guarda. Se devuelve un error al cliente.

⚠️ **UX obligatoria en el rechazo:** el texto que escribió el usuario debe conservarse en
el formulario junto a un mensaje claro. Si se borra, alguien que escribió tres párrafos y
cayó en un falso positivo lo pierde todo. El bloqueo es duro, la experiencia no.

**Heurísticas adicionales:** URLs (no permitidas), exceso de mayúsculas, comentario
repetido idéntico, longitud fuera de rango.

**Última capa siempre humana:** la administradora puede ocultar cualquier comentario ya
publicado (`is_hidden`).

**Descartado:** moderación con IA de terceros — latencia por comentario, costo variable y
una transferencia internacional de datos adicional que declarar.

### 3.7b Antispam 🔴 CRÍTICO SIN CUENTAS

Sin registro no hay cuenta que bloquear, así que estas defensas dejan de ser opcionales:

| Medida | Detalle |
|---|---|
| **CAPTCHA** | Cloudflare Turnstile — gratuito y sin rastreo de usuarios |
| **Rate limiting por IP** | Comentarios: máx. 3/min y 20/hora por IP |
| **Campo trampa (honeypot)** | Input oculto que los bots rellenan y los humanos no |
| **Tiempo mínimo** | Rechazar envíos en menos de ~3 segundos desde la carga |

⚠️ La política RLS de INSERT en `comments` debe permitir el rol `anon`. Eso significa que
**estas medidas son la única barrera** entre un bot y la base de datos. Sin ellas, el sitio
se llena de spam en cuestión de días.

### 3.8 Protección de datos (LOPDP Ecuador)

Aplica la Ley Orgánica de Protección de Datos Personales (R.O. Suplemento 459, 26 mayo 2021)
y su Reglamento General (Decreto Ejecutivo No. 904).

✅ **Al no haber registro de usuarios, la carga se reduce drásticamente.** No se tratan
correos, contraseñas ni historial por persona.

**Datos que se tratan:**
| Dato | Finalidad | Visible |
|---|---|---|
| Alias del comentario | Identidad pública | ✅ Sí |
| Texto del comentario | Contenido del sitio | ✅ Sí |
| `ip_hash` | Antispam y rate limiting | ❌ Nunca |
| `voter_token` | Evitar voto duplicado | ❌ Nunca |
| Correo de la administradora | Su autenticación | ❌ Nunca |

⚠️ **La IP es dato personal** bajo la LOPDP aunque se almacene hasheada. Debe declararse:
finalidad (antispam), base de licitud (interés legítimo) y plazo de conservación.

⚠️ **El alias puede volverse dato personal** si alguien escribe su nombre real. Advertirlo
en el formulario: *"No incluyas datos personales tuyos ni de terceros."*

**Encargados / transferencia internacional:**
- Supabase — base de datos y almacenamiento
- Vercel Inc. (EE.UU.) — alojamiento
- Upstash — rate limiting (IPs temporales)
- Cloudflare — Turnstile (CAPTCHA)

**Pendiente antes del lanzamiento público:**
- [ ] Política de privacidad publicada y enlazada (breve — no hay cuentas)
- [ ] Aviso en el formulario de comentarios sobre no incluir datos personales
- [ ] Procedimiento para solicitar eliminación de un comentario
- [ ] Plazo de conservación de `ip_hash` (sugerido: 30 días, luego purga)
- [ ] Términos de uso con normas de la comunidad
- [ ] Aviso de cookies (las estrictamente necesarias no requieren consentimiento)

⚠️ Proyecto **personal**. Responsable del tratamiento: la administradora como persona
natural. Verificar con criterio legal si aplica la excepción por actividad personal o
doméstica — un sitio público con comentarios de terceros probablemente no califica.

### 3.9 Paginas "Mi Club" y "Unete al club"

Reemplazan a los elementos del sidebar que asumian cuentas de usuario.
**Ambas son publicas y no requieren cuenta.**

#### `/mi-club` — Perfil de Meli
Espacio intimo pero abierto. Un mini-perfil publico donde Meli elige que contar.

Contenido:
- **Hero con carrusel de fotografias profesionales de Meli** (ver 3.10)
- Su historia — lo que ella decida compartir
- Que es este proyecto
- Su vision, su deseo, su proposito y su objetivo

Tono: cercano, personal, tipo blog. Es la seccion que le da alma al sitio: el resto son
resenas, esto es la persona detras.

#### `/unete` — Comunidad en redes
Pagina minima. Dos iconos grandes: Instagram y Facebook.

**URLs PENDIENTES** — las cuentas estan por crear. Dejar constantes nombradas en
`src/lib/social.ts` con valor `null` y que los iconos se muestren deshabilitados hasta
que existan. NO inventar enlaces.

Enlaces externos con `rel="noopener noreferrer"` y `target="_blank"`.

### 3.10 Carrusel de fotos de Meli

Basado en la mecanica de un carrusel de referencia aportado por el usuario. Se conserva
**la mecanica**, se descarta **la estetica** (era de paleta brillante y figuras recortadas).

#### Se conserva
- **Tres posiciones visibles + una oculta detras:** centro (grande, nitido), izquierda y
  derecha (pequenas, desenfocadas), y una cuarta detras del centro.
- **650ms con `cubic-bezier(0.4, 0, 0.2, 1)`** en transform, filter, opacity y posicion.
  Encaja con la directriz de transiciones lentas y suaves.
- **Bloqueo antianimacion:** ignorar clics mientras dura la transicion.
- **Texto fantasma gigante detras** del carrusel.
- **Capa de grano** (SVG fractalNoise, baseFrequency 0.9, numOctaves 4, opacidad total
  ~0.03-0.05). Aporta textura de pelicula antigua y refuerza la estetica.
- **Precarga** de todas las imagenes al montar.
- **Adaptacion movil** por breakpoint.

#### Se descarta y se sustituye
| Del original | Por que no | Sustituto |
|---|---|---|
| Fondo que cambia a naranja/verde/rosa/azul | Rompe por completo la paleta | Fondo `ink` fijo; cambia solo un resplandor calido sutil detras de la foto activa |
| Imagenes de un sitio de Figma ajeno | Material de terceros y servidor no controlado | Fotos propias de Meli en `public/images/meli/` |
| `objectFit: contain` + `objectPosition: bottom` + `scale(1.68)` | Pensado para figuras recortadas sobre fondo transparente; deforma un retrato | Marco `rounded-card`, `object-cover`, escala del centro ~1.15 |
| Fuente Anton via Google Fonts | Prohibido por 2.1 (CSP + html-to-image). Es tipografia de cartel | `font-display` (Playfair) ya cargada |
| Texto fantasma blanco opacidad 1 | Demasiado contraste | `text-cream` a opacidad ~0.06 |
| Botones circulares con borde blanco 2px | No coincide con el sistema | `border-line`, hover a `gold/40`, igual que el carrusel de resenas |
| Relacion de aspecto `0.6/1` | Muy estrecha para un retrato | ~`3/4` |

**Reutilizar el componente de flechas del carrusel de resenas**, no crear otro distinto.

**PENDIENTE:** las fotografias de Meli. Hasta tenerlas, el carrusel usa el placeholder
de `AtmosphericImage`.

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

🔴 **Trampa que costó una hora de diagnóstico:** `NEXT_PUBLIC_SUPABASE_URL` debe ser **solo**
la URL base del proyecto (`https://xxxxx.supabase.co`), **sin ningún sufijo de ruta**. Poner
`/rest/v1/` al final (fácil de copiar por error desde el panel de Supabase, donde esa ruta
aparece junto a la URL base en la sección de API) rompe la autenticación: el cliente de Auth
compone internamente su propia ruta sobre esa base (`.../auth/v1/token?...`), y con el sufijo
de más termina pidiendo una URL que no existe. El síntoma es un 404 de Supabase,
`"Invalid path specified in request URL"` — pero como el login lo traduce siempre al mensaje
genérico **"Credenciales incorrectas"** (§3.1, nunca revelar cuál de los dos campos falló), la
causa real queda completamente enmascarada. Si el login falla con credenciales que sabes que
son correctas, esto es lo primero que hay que revisar, antes que la cuenta o la contraseña.
**Verificar esto también al configurar las variables de entorno en Vercel** — es el mismo
error si se copia mal ahí.

🔴 **Trampa de Vercel "Sensitive" + lectura a nivel de módulo (confirmado en producción,
corregido y verificado con `npm run build` local simulando el entorno sin las variables):**
marcar una variable como **"Sensitive"** en Vercel (Project Settings → Environment Variables)
hace que solo esté disponible **en tiempo de petición, no durante el build**. Si el código la
lee en la **evaluación del módulo** — `const secret = requireEnv("X", process.env.X)` a nivel
de archivo, fuera de cualquier función — el build falla con `Falta la variable de entorno X`
aunque la variable exista en el proyecto de Vercel, porque el build la ve vacía. El síntoma es
un stack trace tipo `at module evaluation (archivo.ts:N)`, que apunta al `import` que
desencadenó la carga del módulo, no a dónde se usa la variable.

**Regla:** toda variable **privada** (sin prefijo `NEXT_PUBLIC_`) se lee **dentro de la
función que la usa**, nunca en el ámbito del módulo — así se resuelve en tiempo de petición,
que es cuando de verdad hace falta y cuando Vercel ya la tiene disponible aunque esté marcada
sensible. Aplica siempre, esté o no marcada como sensible hoy: nada impide que alguien la
marque así después, y el patrón lazy no cuesta nada cuando no lo es. Las `NEXT_PUBLIC_*` son
la excepción — Next.js las necesita en build para inyectarlas en el bundle del navegador, así
que esas sí siguen leyéndose donde estén, a nivel de módulo si hace falta.

Ejemplo del patrón, con memoización para no reconstruir el cliente en cada llamada
(`src/lib/rateLimit.ts`, `src/lib/turnstile/verify.ts`):
```ts
let redis: Redis | undefined;
function getRedis(): Redis {
  if (!redis) {
    redis = new Redis({
      url: requireEnv("UPSTASH_REDIS_REST_URL", process.env.UPSTASH_REDIS_REST_URL),
      token: requireEnv("UPSTASH_REDIS_REST_TOKEN", process.env.UPSTASH_REDIS_REST_TOKEN),
    });
  }
  return redis;
}
```
`src/lib/ipHash.ts` ya seguía este patrón desde el principio (`getSalt()` dentro de
`hashIp()`) — fue la referencia para corregir los otros tres.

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
| `reviews` | SELECT público **solo si `status='published'`** (o si `is_admin()`). INSERT/UPDATE/DELETE solo `is_admin()`. |
| `ratings` | SELECT público. 🔴 INSERT/UPDATE permitido al rol `anon`. |
| `comments` | SELECT público si `is_hidden = false`. 🔴 INSERT permitido al rol `anon`. UPDATE/DELETE solo `is_admin()`. |

🔴 **`ratings` y `comments` aceptan escrituras anónimas por diseño.** RLS por sí sola no
puede distinguir un bot de una persona. Las defensas reales son CAPTCHA, rate limiting y
honeypot (§3.7b) — RLS aquí solo limita *qué* se puede escribir, no *quién*.

⚠️ **Nunca aceptar `ip_hash` desde el cliente.** Se calcula siempre en el servidor a partir
de la IP real de la petición. Un cliente que lo envíe podría suplantar o evadir límites.

**IDOR:** nunca aceptar `user_id` desde el cliente — siempre derivarlo del token en servidor
(`auth.uid()` en RLS, o `supabase.auth.getUser()` en Route Handlers). Verificado en dos capas:
RLS en la base + chequeo en el servidor.

**Rutas de admin:** proteger en el servidor (middleware + verificación en Server Component).
Ocultar el enlace en la UI **no es protección**.

**SQLi:** el cliente de Supabase parametriza automáticamente. Prohibido `.rpc()` con SQL
construido por concatenación y prohibido pasar input de usuario a funciones `raw`.

🔴 **RLS es a nivel de FILA, no de columna** — hallazgo real de la auditoría final, confirmado
con curl directo antes de corregirlo. Las políticas de SELECT de `ratings`/`comments` son
`using (true)` (pública) o `is_hidden = false or is_admin()`: correctas para decidir qué FILAS
se ven, pero no impiden pedir cualquier COLUMNA de esas filas — incluidas `voter_token` e
`ip_hash`, marcadas "❌ Nunca visible" en §3.8, directo por REST con la publishable key pública,
sin pasar por el código de la app. `0007_restrict_sensitive_columns.sql` cierra esto con un
`REVOKE`/`GRANT` de columna (Postgres, no una policy) para `anon`/`authenticated`, y dos
funciones `SECURITY DEFINER` (mismo patrón que `is_admin()` de arriba) que hacen la
correlación voto↔comentario adentro de la base y devuelven solo el resultado derivado:
`get_my_rating` (reemplaza el filtro por `voter_token` de `InteractiveStarRating.tsx`) y
`get_comments_with_scores` (reemplaza el `SELECT voter_token` de `resena/[slug]/page.tsx` y
del panel de admin) — replica la regla de visibilidad de `comments_select_visible_or_admin`
adentro de la función, con cuidado: al ser `SECURITY DEFINER` salta RLS por completo, así que
si esa condición quedara mal copiada expondría comentarios ocultos.

⚠️ **El `REVOKE`/`GRANT` es una lista blanca, no una lista negra** — se revoca el `SELECT` de
`ratings`/`comments` completas para `anon`/`authenticated` primero, y recién después se otorga
`SELECT` columna por columna sobre las que sí deben ser públicas. Se eligió así (en vez de
revocar puntualmente solo `voter_token`/`ip_hash`, dejando el resto de la tabla como estaba) por
lo que pasa con el futuro: **toda columna nueva que se agregue a `ratings` o `comments` nace SIN
acceso para anon/authenticated** hasta que alguien la sume explícitamente al `grant select (...)`
de `0007_restrict_sensitive_columns.sql` — fail-closed por defecto, no fail-open. Si mañana
`SELECT *` desde el navegador deja de traer una columna que se acaba de agregar, **este es el
motivo**, no un bug. Consecuencia verificable: el error real al probar esto como `anon` es
`permission denied for table ratings` (no "for column voter_token") — la tabla no tiene ningún
`SELECT` propio, todo lo que se ve viene de los grants de columna explícitos.

🔴 **Regresión encontrada y corregida en `0008_fix_rating_upsert.sql`:** el REVOKE de arriba
rompió `submitRating` — `INSERT ... ON CONFLICT (review_id, voter_token, target_type) DO UPDATE`
(así arma `supabase-js` el upsert) exige `SELECT` sobre las columnas del conflicto, y
`voter_token` es una de ellas. No era el problema de `RETURNING` que se sospechaba primero
(confirmado con curl: fallaba también con `Prefer: return=minimal`). El upsert de `ratings` pasó
a la función `upsert_rating` (tabla de abajo) — mismo motivo que `get_my_rating`/
`get_comments_with_scores`: correr con privilegios completos para poder hacer internamente lo
que `anon`/`authenticated` ya no pueden. `comments` no tuvo este problema — su INSERT no usa
`ON CONFLICT`, confirmado con curl.

#### Inventario de funciones `SECURITY DEFINER`

Las cuatro funciones del proyecto que saltan RLS — conviene tenerlas todas en un solo sitio,
exactamente por lo que hace `SECURITY DEFINER`: corren con los permisos de quien las creó, no
de quien las llama, así que un descuido en cualquiera de ellas es un descuido con permisos de
superusuario sobre esa consulta puntual. Ninguna llegó a este archivo sin haber sido probada
en vivo (curl directo, con y sin sesión) contra el proyecto real.

| Función | Parámetros del cliente | Qué hace | Por qué necesita saltar RLS |
|---|---|---|---|
| `is_admin()` | Ninguno | `select exists(select 1 from admins where user_id = auth.uid())` | Sin DEFINER, leer `admins` para responder esto dispararía la propia RLS de `admins` dentro de su propia evaluación — recursión. `auth.uid()` sale de la sesión de quien llama, no de un parámetro: no hay nada que un llamador pueda mandar para alterar el resultado. |
| `get_my_rating(p_review_id uuid, p_target_type text, p_voter_token text)` | Los 3, cualquier valor | Devuelve el `score` (o `null`) de la fila que matchea los 3 — nunca `voter_token` ni `ip_hash`. | El `REVOKE` de columna de arriba le saca a `anon`/`authenticated` el `SELECT` sobre `voter_token` — sin DEFINER, ni siquiera esta comparación interna podría leerlo. |
| `get_comments_with_scores(p_review_id uuid)` | 1, cualquier UUID | Comentarios de esa reseña (respetando `is_hidden = false or is_admin()`) + `movie_score`/`review_score` correlacionados por `voter_token` — ese valor nunca sale de la función. | Mismo motivo: necesita leer `voter_token` de `comments` y `ratings` para correlacionar, columna que `anon`/`authenticated` ya no puede leer directo. |
| `upsert_rating(p_review_id uuid, p_target_type text, p_score int, p_voter_token text, p_ip_hash text)` | Los 5, cualquier valor | Valida `target_type in ('pelicula','resena')` y `score between 1 and 5` con `raise exception` (mensaje claro, `0009`) antes de intentar nada; después `INSERT ... ON CONFLICT (review_id, voter_token, target_type) DO UPDATE` sobre `ratings`. | `ON CONFLICT DO UPDATE` exige `SELECT` sobre las columnas del conflicto (`voter_token` incluida) — requisito de Postgres, no elegido por este proyecto. Sin DEFINER, ni el propio INSERT puede resolver si hay conflicto. |

**Respuestas puntuales a lo que se auditó de cada una:**

- **`search_path` fijado en las 4** — `set search_path = public` en todas, confirmado por grep
  sobre los 4 archivos de migración que las definen. Sin esto, alguien con permiso de crear
  objetos en algún schema que aparezca antes que `public` en el `search_path` de la sesión
  podría crear una tabla/función con el mismo nombre y secuestrar la referencia — con
  `SECURITY DEFINER`, eso corre con los permisos elevados de la función real, no del atacante.
  Fijarlo cierra esa puerta.

- **`upsert_rating` valida `score`/`target_type` en su propio cuerpo desde `0009`** —
  antes (`0008`) confiaba por completo en los `CHECK` de la tabla (`target_type in
  ('pelicula','resena')`, `score between 1 and 5`, `0001_schema.sql`), que ya era seguro (un
  `CHECK` de tabla se aplica siempre, `SECURITY DEFINER` salta RLS, no restricciones de columna)
  pero no amigable: un valor inválido daba el error crudo de Postgres por la violación del
  `CHECK` en vez de un mensaje claro. `0009` reescribió la función en `plpgsql` (hacía falta
  para `IF`/`RAISE`; antes era `sql` plano) y agregó dos `IF ... RAISE EXCEPTION` al principio,
  con el nombre del parámetro y el valor recibido en el mensaje. El `CHECK` de la tabla sigue
  ahí sin tocar — esto es un mensaje temprano, no un reemplazo. La app ya valida antes con Zod
  (`ratingInputSchema`) así que en el uso normal nunca llega a disparar el `RAISE`, pero alguien
  que invoque el RPC directo ahora ve `target_type inválido: ... (debe ser pelicula o resena)` o
  `score inválido: ... (debe ser un entero entre 1 y 5)` en vez del genérico de Postgres —
  verificado con curl directo contra ambos casos.

- **¿Alguien puede escribir con el `voter_token` de otra persona vía `upsert_rating`?** Sí, en
  el sentido literal — la función no verifica "dueño" del token, porque no hay forma de probar
  posesión de un token en este diseño de voto anónimo (§3.2 ya lo advierte explícitamente: "no
  se puede garantizar un voto por persona"). **Pero esto no es nuevo ni lo introdujo esta
  función:** `ratings_insert_public`/`ratings_update_public` ya eran `with check (true)` desde
  `0001_schema.sql` — cualquiera podía escribir un `POST /rest/v1/ratings` directo con
  cualquier `voter_token` inventado desde antes de que existiera esta migración. `upsert_rating`
  hereda exactamente el mismo modelo de confianza, no lo amplía. Si acaso, cerrar la fuga de
  lectura de `voter_token` (§4.2 arriba) hace este ataque *más* difícil que antes: ya no hay
  forma de *descubrir* el token de otra persona vía la API — antes sí la había.

- **Hallazgo adicional, fuera de las 5 preguntas — corregido y verificado en
  `0009_hide_comments_of_unpublished_reviews.sql`:** ni `comments_select_visible_or_admin` (la
  policy original) ni `get_comments_with_scores` revisaban el `status` de la reseña dueña del
  comentario, solo `is_hidden`. Si una reseña se publicó, acumuló comentarios, y después se
  volvió a borrador ("Volver a borrador"), sus comentarios seguían siendo legibles por
  `review_id` para cualquiera, no solo para la admin — vía la policy original (ya así desde
  `0001_schema.sql`, esto no lo cambió `0007`) o vía esta función. No era una regresión de
  `0007`/`0008`, era un comportamiento que ya existía desde el esquema original.

  `0009` cierra los dos caminos con la misma condición (`is_admin() or (is_hidden = false and
  exists (select 1 from reviews r where r.id = review_id and r.status = 'published'))`):
  `ALTER POLICY` sobre `comments_select_visible_or_admin` (mismo nombre, mismo `FOR SELECT`,
  solo cambia el `USING`) y `create or replace function` sobre `get_comments_with_scores`.

  Verificado en vivo contra el proyecto real, con `web-1` (que ya tenía un comentario
  publicado): despublicada vía "Volver a borrador" → `GET .../comments?review_id=eq...` como
  `anon` devuelve `[]`, `POST .../rpc/get_comments_with_scores` como `anon` devuelve `[]`, el
  panel de admin (logueada) lo sigue mostrando en "Moderación de comentarios". Republicada vía
  "Publicar" → ambos caminos vuelven a devolver el comentario tal cual estaba.

### 4.3 Storage 🆕
Bucket `covers`:
- Políticas: INSERT/UPDATE/DELETE solo si `is_admin()`. SELECT público.
- Límite de tamaño de archivo: **2 MB** (`MAX_COVER_BYTES`, `src/lib/reviewSchema.ts`) y allowlist
  de MIME types (`image/jpeg`, `image/png`, `image/webp`).
- Habilitar CORS para el dominio oficial (necesario para la exportación PNG).

🔴 **Este límite de 2 MB tiene que ser ≤ el `bodySizeLimit` de Server Actions en
`next.config.ts`**, o una portada válida (dentro del límite del bucket) nunca llega a subirse:
Next.js corta el body de la petición ANTES de que nuestra validación la vea. Next.js recorta a
1 MB por defecto — menos que los 2 MB de acá —, así que esto no es opcional, hay que subirlo
explícitamente (`experimental.serverActions.bodySizeLimit`, ver `next.config.ts`; configurado
en `3mb`: los 2 MB de portada más margen para el resto del formulario y el overhead de
multipart/form-data). Si algún día se sube `MAX_COVER_BYTES`, revisar este valor también.

🆕 **Compresión automática en el cliente** (`src/lib/compressImage.ts`, usada desde
`ReviewForm.tsx`): una foto de cámara (5-15 MB) se redimensiona a ~1200px en su lado mayor y se
recodifica a WebP (o JPEG si el navegador no sabe codificar WebP — Canvas cae a PNG en ese caso
y se detecta por el `blob.type` real, nunca se asume) con calidad ~0.85, con
`createImageBitmap(file, { imageOrientation: "from-image" })` para respetar la rotación EXIF de
la cámara. El resultado reemplaza al archivo original en el `<input>` (vía `DataTransfer`) antes
de enviar. Es comodidad, no seguridad — si falla (formato raro, navegador viejo) se sigue con el
archivo original tal cual, y **la validación del servidor (`reviewStorage.ts`) sigue intacta**:
alguien puede saltarse el JS y mandar un archivo grande directamente. WebP ya estaba en la
allowlist de MIME types del bucket desde el principio (arriba) — no hizo falta tocar la política.

### 4.4 CORS, rate limiting y cabeceras

**CORS:** el backend solo acepta el dominio oficial. Nota: si usas Server Actions en vez de
Route Handlers, Next.js ya aplica protección same-origin; CORS aplica sobre todo a los
Route Handlers.

**Rate limiting** (Upstash), por IP y por usuario autenticado — ✅ los 4 implementados
(`src/lib/rateLimit.ts`):
| Endpoint | Límite sugerido | Implementado como |
|---|---|---|
| Comentarios | 3/min + 20/hora por IP (§3.7b, más estricto que el 5/min original de acá) | `commentsPerMinuteLimit` + `commentsPerHourLimit` |
| Ratings | 20/min por IP | `ratingsPerMinuteLimit` |
| 🆕 Login / signup / reset | 5/min por IP | `loginPerMinuteLimit` |
| 🆕 Subida de portadas | 10/hora por admin (por `user.id`, no por IP) | `coverUploadPerHourLimit` |

**Cabeceras** en `next.config.js`: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`,
`X-Frame-Options: DENY`, `Referrer-Policy`, `Strict-Transport-Security`.

⚠️ **CSP en Next.js — dos trampas conocidas (implementado y verificado en `src/proxy.ts`):**
1. Next.js inyecta scripts inline; un CSP estricto rompe la app. Usar **nonce generado en
   proxy** (Next 16 renombró `middleware.ts` → `proxy.ts`) en vez de `'unsafe-inline'` para
   `script-src`. El nonce solo se puede inyectar en renderizado **dinámico** — toda página sin
   consulta a Supabase (que ya fuerza dinámico via `cookies()`) necesita su propio
   `export const dynamic = "force-dynamic"` (`/mi-club`, `/unete`, `/sobre-nosotros`,
   `/creditos`, `/admin/login`), si no queda prerenderizada en build time sin nonce que
   inyectar y sus propios scripts quedan bloqueados. Un `<Script>` de terceros (Turnstile)
   tampoco recibe el nonce automáticamente — hay que pasárselo a mano vía el prop `nonce`,
   leyendo `(await headers()).get("x-nonce")` en el Server Component.
2. 🔴 **`style-src` con nonce rompe la app entera, no solo la exportación a PNG** — esto es
   más grave de lo que sugiere la redacción original de este punto. Confirmado en vivo: con
   nonce en `style-src` (aunque se agregue `'unsafe-inline'` como respaldo), el navegador
   **ignora ese `'unsafe-inline'`** apenas detecta el nonce en la misma directiva — no es
   redundante, es el comportamiento real. React aplica el prop `style` vía la CSSOM en cada
   render (no solo `html-to-image` al exportar), así que esto rompe con errores de consola en
   **cualquier página** con un `style={{...}}` en algún componente (`AtmosphericImage`,
   `MeliCarousel`, `ExportCard`...), no únicamente al descargar. No existe nonce para un
   atributo `style="..."` inline — ninguna versión de la spec de CSP lo soporta, así que la
   única solución real es dejar `style-src` **sin nonce**: `style-src 'self' 'unsafe-inline'`
   (+ `style-src-attr 'unsafe-inline'` explícito). El nonce se reserva para `script-src`, que es
   donde de verdad protege contra XSS. Probar la descarga **y cualquier página con estilos
   calculados en JSX** después de aplicar el CSP — no alcanza con probar solo el botón de
   descarga.

### 4.5 Validación y sanitización

- **Servidor:** Zod en todos los inputs, sin excepción — reseña, comentario, rating, perfil,
  y los parámetros de las rutas dinámicas.
- **Cliente:** React escapa texto por defecto. **No usar `dangerouslySetInnerHTML`.**
  🆕 El vector real de XSS son los **comentarios**, no el texto de la reseña — validar y
  renderizar como texto plano.
- 🆕 Si más adelante quieres formato enriquecido en las reseñas: `react-markdown` +
  `rehype-sanitize`. Nunca HTML crudo.

✅ **Auditado.** Zod en servidor en las 6 acciones de escritura (login, crear/editar reseña,
comentar, calificar, ocultar/eliminar comentario/reseña) y en los parámetros de ruta/consulta
(`src/lib/paramsSchema.ts`: `idSchema`, `slugSchema`, `reviewSortSchema`, `pageParamSchema`,
`commentFilterSchema`) — estos últimos con `.catch()` a un valor por defecto en vez de
rechazar, porque un `?orden=` o `?pagina=` inventado siempre tuvo un comportamiento seguro por
defecto, y con `.safeParse()` + `notFound()`/error para `id`/`slug`, que si no tienen el formato
correcto no pueden matchear ninguna fila real. Cero `dangerouslySetInnerHTML`/`innerHTML`/`eval`
en todo el proyecto (verificado por grep). Probado en vivo con
`<script>alert('xss')</script>` como alias, contenido de comentario y término de búsqueda: se
muestra como texto literal en los tres casos, cero ejecución. Búsqueda usa `.rpc()` con el
término como parámetro tipado (`0006_search_reviews.sql`), nunca concatenado en SQL.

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
- ✅ **Resuelto** — Edición de reseña ya publicada: los ratings y comentarios de la comunidad
  se conservan. `/admin/resena/[id]/editar` hace `UPDATE` sobre la fila existente, nunca
  `DELETE` + `INSERT`, así que la FK `review_id` de `ratings`/`comments` nunca se rompe.
  `updated_at` lo pone solo el trigger de `0001_schema.sql`. "Volver a borrador" tampoco
  borra `published_at` — queda como registro de cuándo se publicó por última vez.
- ¿Los comentarios permiten respuestas anidadas? Asumido que no (lista plana). Cambiarlo
  después implica migración.
