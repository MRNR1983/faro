# Checklist de publicación · Faro

Revisión: 14 dic 2026, 07:30–08:30 (hora de Estambul), branch `mejoras`. Probado en Chrome con servidor local, a 390 px y en escritorio. Sin deploy.

| # | Punto | Estado | Qué se hizo o por qué |
|---|---|---|---|
| 1 | Política de privacidad | Cumple | Nueva página `/[idioma]/privacidad` en es, en y pt. Describe los datos que se guardan, los servicios externos (sin nombrarlos), la cookie de idioma y el registro temporal de IP. |
| 2 | Términos y condiciones | Cumple | Nueva página `/[idioma]/terminos` en es, en y pt. Pie de página con enlaces a manifiesto, metodología, privacidad y términos en todas las páginas. |
| 3 | API y secretos | Cumple | `git grep` sin llaves en el repo ni en el historial reciente. Las llaves van en las variables de Vercel. Nuevo `.env.example` solo con nombres. Las llaves de Supabase que pasaron por el chat del 13 dic deben rotarse. |
| 4 | Forzar HTTPS | Cumple | Vercel redirige a HTTPS. Se agregó HSTS y encabezados de seguridad en `vercel.json`. La cookie de idioma va con `secure` en HTTPS. |
| 5 | Banner de cookies | No aplica | Solo hay una cookie necesaria (idioma) y no hay analítica. |
| 6 | Metadescripción y título | Cumple | `Base.astro` ahora tiene `meta description`, `canonical` y `hreflang` para es/en/pt. Modo TV con descripción y `noindex`. |
| 7 | Vista previa (Open Graph) | Cumple | La imagen por defecto era un archivo HTML con extensión `.png` (vista previa rota) y la de cada nota era SVG, que las redes no aceptan. Ahora `/og/{id}.png` genera PNG de 1200×630 con fuentes incluidas en el repo. Se agregaron `og:url`, `og:locale`, tamaño y tarjeta grande para X. |
| 8 | Favicon | Cumple | `public/favicon.svg`, enlazado en todas las páginas. |
| 9 | Sitemap y robots | Cumple | `/robots.txt` y `/sitemap.xml` dinámicos con el dominio real del deploy. El sitemap incluye las notas guardadas en Supabase en los 3 idiomas. |
| 10 | ALT en imágenes | Cumple | 0 imágenes sin `alt` en las 19 páginas revisadas. El QR tiene `aria-label`. |
| 11 | Comprimir imágenes | Cumple | El sitio no sirve imágenes pesadas; se borró el archivo roto `logo-disrupthings.png`. |
| 12 | Velocidad | Cumple con límite | Páginas del servidor sin imágenes. Límite: las fuentes de Google bloquean el primer pintado unos milisegundos; queda como propuesta. |
| 13 | Contraste | Cumple | Se cambiaron los grises de texto `#888`, `#777` y `#757575` (3.5 a 4.6:1) por `#666` (5.7:1). Bordes de campos a `#767676` (4.5:1). Se quitó `outline: none` para que se vea el foco del teclado. |
| 14 | Móvil 390 px | Cumple | 0 px de scroll horizontal en las 19 páginas. |
| 15 | Página 404 | Cumple | Nueva `404.astro` traducida. Rutas inexistentes, temas, entidades y fuentes sin datos ahora muestran esa página con estado 404. |
| 16 | Enlaces rotos | Cumple | Rastreo de 19 páginas internas: 0 enlaces rotos. |
| 17 | Validar formularios | Cumple | Servidor: solo links públicos `http/https` (bloquea localhost e IP privadas), texto mínimo de 80 caracteres, entre 1 y 10 afirmaciones de máximo 600 caracteres. Cliente: el aviso de texto corto decía "en desarrollo"; ya dice que falta texto. |
| 18 | Spam y abuso | Cumple con límite | Límite de 10 extracciones y 10 verificaciones cada 10 min por IP, con `Retry-After`. Límite: el contador vive en cada instancia del servidor, así que con mucho tráfico conviene un límite compartido. `/api/analizar` y `/api/generate` (versiones viejas que gastaban créditos y escribían en la base sin control) quedan solo para desarrollo. |
| 19 | Analítica | No aplica (decisión) | Sin analítica, por coherencia con el aviso de privacidad. Si se quiere medir, la opción sin cookies del hosting es la propuesta. |
| 20 | CTA claro | Cumple | Inicio: un botón principal por pestaña ("Extraer afirmaciones"). Nota: "Actualizar análisis" y compartir. 404: un solo botón a la primera plana. |

## Verificaciones previas (Google Fact Check)

Se había perdido al reorganizar el código: la consulta seguía corriendo, pero el resultado no se guardaba ni se mostraba, y solo buscaba con los primeros 100 caracteres de la noticia.

Ahora:
- Busca cada afirmación por separado (hasta 7), en el idioma de la nota.
- Al elegir afirmaciones aparece un aviso con las verificaciones previas encontradas.
- Se guardan en `analisis.previas` solo las de las afirmaciones elegidas.
- La nota muestra la sección "Ya verificado por otros" con verificador, calificación, fecha y enlace.
- Si no hay llave `GOOGLE_FACT_CHECK_API_KEY`, se omite sin error.

Probado: render de la sección con una nota de prueba. Falta probarlo con la llave real.

## Pendiente de Mauricio

1. En Vercel: `SUPABASE_SERVICE_ROLE_KEY` y `GOOGLE_FACT_CHECK_API_KEY` (Production y Preview). Revisar que existan `CRON_SECRET`, `DEEPSEEK_API_KEY` y `TAVILY_API_KEY`.
2. Rotar en Supabase la contraseña y la llave secreta que pasaron por el chat.
3. Revisar en vivo y hacer un solo deploy.

## Propuestas

| Propuesta | Calificación | Estado |
|---|---|---|
| Imagen OG en PNG con fuentes incluidas | 9 | Hecha |
| Cerrar endpoints viejos que gastaban créditos | 9 | Hecha |
| Validar URL pública en el servidor (evita que alguien use Faro para leer redes internas) | 9 | Hecha |
| Verificaciones previas por afirmación | 8 | Hecha |
| Límite de uso compartido entre instancias (tabla en Supabase) | 7 | Propuesta |
| Mensajes de error del API en los 3 idiomas | 6 | Propuesta |
| Fuentes servidas desde el propio sitio en lugar de Google Fonts | 6 | Propuesta |
| Borrar archivos de depuración de la raíz (`debug-deepseek.ts`, `debug-error.png`, `test-motor.ts`) | 5 | Propuesta |
| Analítica sin cookies del hosting | 4 | Propuesta |
