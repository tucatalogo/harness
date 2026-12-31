# Harness de Tu Catálogo

Una carpeta lista para abrir con tu IA (Claude Code, Codex, Cursor u otra)
y trabajar el catálogo de tu negocio en [Tu Catálogo](https://tucatalogo.co):
armar la página, subir productos, ordenar líneas, revisar pedidos y cambiar
la página de tu catálogo,
hablándole a la IA.

## Qué necesitas

| Qué | Para qué |
|---|---|
| Una IA que trabaje en carpetas (Claude Code, Codex, Cursor u otra) | Hablarle en vez de usar comandos |
| [Node.js](https://nodejs.org) 20.12 o más nuevo | Instalar las skills y hacer cambios en tu tienda |
| [Git](https://git-scm.com), solo en Windows | Trae Bash, que usan las skills. En Mac y Linux ya viene |
| Las skills de Tu Catálogo | Que la IA sepa usar tu catálogo (paso 2) |
| Una api key | Solo para ver o cambiar los datos de tu tienda (paso 3) |

## Empezar

1. **Descarga esta carpeta.** Sin terminal:
   [descargar ZIP](https://github.com/tucatalogo/harness/archive/refs/heads/main.zip)
   y descomprímela. Con git:

   ```bash
   git clone https://github.com/tucatalogo/harness.git
   cd harness
   ```

2. **Instala las skills:**

   ```bash
   npx skills add tucatalogo/skills
   ```

3. **Pon tu api key** en la carpeta `credentials/` (ver
   [Generar tus credenciales](#generar-tus-credenciales)). Para armar un
   catálogo de prueba o preguntar cómo se configura algo no la necesitas.

4. **Abre tu IA** en esta carpeta y pregúntale "¿qué puedes hacer?". Si no
   pusiste api key, la primera vez te pregunta si tu tienda está en
   tucatalogo.co o es un ecommerce a la medida con dominio propio, para
   usar la wiki que te corresponde. También puedes pedirle directo, por
   ejemplo:
   - "Revisa que mi api key funcione."
   - "Muéstrame las líneas de mi catálogo."
   - "Pon un carrusel de Navidad de primero en mi catálogo."
   - "Arma el catálogo de una panadería en Medellín."
   - "¿Cómo pongo un producto con varias tallas y colores?"

## Generar tus credenciales

La api key le permite a tu IA leer y cambiar los datos de tu negocio. Se
saca del portal donde administras tu página:

1. **Entra a tu portal.** Si tu negocio está en tucatalogo.co, es
   [portal.tucatalogo.co](https://portal.tucatalogo.co). Si está en otra
   plataforma construida sobre Tu Catálogo, es el portal de esa
   plataforma (normalmente `portal.` seguido del dominio de tu página).
2. Ve a **Configuración → API Keys** y toca **Nueva api key**. Tu plan
   debe incluir API (en tucatalogo.co, desde Pro).
3. Llena el formulario:
   - **Nombre**: algo que la reconozcas, ej. "IA en mi computador".
   - **Vencimiento**: cuándo deja de funcionar. Si dudas, 90 días.
   - **Permisos**: lo que la IA podrá hacer. Para que solo consulte,
     elige los de ver; para que también cree o edite, elige esos. Después
     no se pueden cambiar: si te faltó uno, crea otra api key.
4. Toca **Crear api key** y luego **Descargar**. Se baja un archivo
   `api-key-<tu-negocio>-<prefijo>.csv`.
5. **Copia ese archivo, sin editarlo ni cambiarle el nombre, a la carpeta
   `credentials/`** de esta carpeta. Listo: el archivo ya dice a qué
   negocio y a qué plataforma conectarse.

Cuidados:

- La api key solo se muestra una vez. Si cerraste sin descargarla,
  revócala en la misma pantalla y crea otra.
- Tiene como máximo los permisos del usuario que la crea.
- No la pegues en el chat ni la subas a ningún lado. `credentials/` nunca
  se sube a GitHub.
- **Varios negocios**: pon un CSV por cada uno en `credentials/` y dile a
  la IA en cuál trabajar ("muéstrame las líneas de Titín").

Más detalle, incluidos los CSV descargados antes de diciembre de 2026:
[credentials/README.md](credentials/README.md).

## Cambios en tu tienda y su historial

`scripts/record-change` hace un cambio en tu tienda y deja anotado qué
cambió. Dos palabras que vas a ver:

- **Stack**: la plataforma, por ejemplo `tucatalogo`.
- **Tenant**: tu tienda dentro de esa plataforma.

Funciona en dos pasos:

1. **Muestra el cambio**, sin tocar nada:

   ```bash
   node scripts/record-change/main.js --title "Cambio de precio: Pan integral" PUT /api/products/12/prices '{"price":9000}'
   ```

   > ## ✏️ Cambio de precio: Pan integral
   >
   > | Producto | Campo | Antes | Después |
   > |---|---|---|---|
   > | Pan integral | Precio | 8.000 | 9.000 |
   >
   > Todavía no se ha cambiado nada.

2. **Lo hace**, si repites el comando con `--yes` al final.

También cambia **la página de tu catálogo**, la que armas con bloques:
`tunegocio.tucatalogo.co` o, en un ecommerce a la medida, `tutienda.com/go`
(no la página de inicio). Antes de aprobar ves cómo queda, bloque por bloque:
qué es nuevo, qué cambia, qué se mueve y qué se quita.

Puede llevar varios cambios a la vez si son del mismo tipo, por ejemplo el
precio de 40 productos. Todas las opciones:
`node scripts/record-change/main.js --help`.

Cada cambio queda en un archivo con la fecha, lo que había antes, lo que
quedó y si funcionó:

```
workflow/<id-del-tenant>/2026-12-27-1530-updated-product-pan-integral.md
```

- Solo se anotan los cambios hechos con `record-change`, no los que haces
  en el portal.
- `workflow/` (historial) y `assets/` (imágenes y archivos de cada tenant)
  se quedan en tu computador: nunca se suben a GitHub.
- De los blogs no se guarda cómo estaba el contenido, porque la API no
  deja leerlo.

Para modificar el script, cada archivo de `scripts/record-change/` tiene
una tarea:

| Archivo | Qué hace |
|---|---|
| `main.js` | Los pasos, en orden |
| `input.js` | Lee lo que se pidió y lo valida |
| `change.js` | Identifica qué se cambia y compara el antes y el después |
| `catalog.js` | La página del catálogo: la lee, la valida y muestra cómo queda |
| `tenant.js` | Identifica el tenant y el stack |
| `api.js` | Habla con la API, a través de la skill `tucatalogo-api` |
| `preview.js` | Lo que ves antes de aprobar y al terminar |
| `record.js` | El archivo que queda en `workflow/` |

## Configuración

No hace falta: el CSV trae todo, incluida la URL de la API de tu
plataforma. Si quieres cambiar algo, copia `.env.example` a `.env`:

| Variable | Para qué | Por defecto |
|---|---|---|
| `TUCATALOGO_NEGOCIO` | Negocio a usar si hay varios CSV | la IA te pregunta |
| `TUCATALOGO_CREDENTIALS` | Usar solo este CSV | todos los de `credentials/` |
| `TUCATALOGO_TENANT_ID` | Id de tu negocio, en vez del CSV | del CSV |
| `TUCATALOGO_API_KEY` | Tu api key, en vez del CSV | del CSV |
| `TUCATALOGO_API_URL` | API, solo si el CSV no la trae | `https://api.tucatalogo.co` |

`credentials/` y `.env` nunca se suben a GitHub.

## Licencia

[MIT](LICENSE).
