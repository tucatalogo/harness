# Harness de Tu Catálogo

Una carpeta lista para abrir con tu IA (Claude Code, Codex, Cursor u otra)
y trabajar el catálogo de tu negocio en [Tu Catálogo](https://tucatalogo.co):
armar la página, subir productos, ordenar líneas y revisar pedidos,
hablándole a la IA.

## Empezar

1. **Descarga esta carpeta.** Sin terminal:
   [descargar ZIP](https://github.com/tucatalogo/harness/archive/refs/heads/main.zip)
   y descomprímela. Con git:

   ```bash
   git clone https://github.com/tucatalogo/harness.git
   cd harness
   ```

2. **Instala las skills** (necesitas [Node.js](https://nodejs.org)):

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
