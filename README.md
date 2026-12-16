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

3. **Pon tu api key** en `credentials/api-key.csv`. Cómo sacarla:
   [credentials/README.md](credentials/README.md).

4. **Abre tu IA** en esta carpeta y pídele, por ejemplo:
   - "Revisa que mi api key funcione."
   - "Muéstrame las líneas de mi catálogo."
   - "Arma el catálogo de una panadería en Medellín."

Para armar un catálogo de prueba no necesitas api key.

## Configuración

Copia `.env.example` a `.env` si quieres cambiar algo:

| Variable | Para qué | Por defecto |
|---|---|---|
| `TUCATALOGO_API_URL` | API a la que se conecta | `https://api.tucatalogo.co` |
| `TUCATALOGO_TENANT_ID` | Id de tu negocio, en vez del CSV | del CSV |
| `TUCATALOGO_API_KEY` | Tu api key, en vez del CSV | del CSV |
| `TUCATALOGO_CREDENTIALS` | Ruta del CSV | `credentials/api-key.csv` |

`credentials/` y `.env` nunca se suben a GitHub.

## Licencia

[MIT](LICENSE).
