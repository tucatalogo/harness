# Harness de Tu Catálogo

Una carpeta lista para abrir con tu IA (Claude Code, Codex, Cursor u otra)
y trabajar el catálogo de tu negocio en [Tu Catálogo](https://tucatalogo.co):
armar la página, subir productos, ordenar líneas y revisar pedidos,
hablándole a la IA.

## Empezar

1. **Clona** esta carpeta:

   ```bash
   git clone https://github.com/tucatalogo/harness.git
   cd harness
   ```

2. **Instala las skills**:

   ```bash
   npx skills add tucatalogo/skills
   ```

3. **Pon tu api key**: descarga el CSV del portal y cópialo, sin
   editarlo, a la carpeta `credentials/`. Cómo sacarlo:
   [credentials/README.md](credentials/README.md). Si manejas varios
   negocios, pon un CSV por cada uno.

4. **Abre tu IA** en esta carpeta y pídele, por ejemplo:
   - "Revisa que mi api key funcione."
   - "Muéstrame las líneas de mi catálogo."
   - "Arma el catálogo de una panadería en Medellín."
   - "¿Cómo pongo un producto con varias tallas y colores?"

Para armar un catálogo de prueba no necesitas api key.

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
