# Workspace de Tu Catálogo

Esta carpeta sirve para trabajar el catálogo de un negocio en
[Tu Catálogo](https://tucatalogo.co) con una IA: armar la página y
mantener productos, líneas, colecciones, blogs y pedidos al día.

## Skills

Usa las skills de [tucatalogo/skills](https://github.com/tucatalogo/skills)
(se instalan con `npx skills add tucatalogo/skills`):

- `armar-catalogo`: armar o rediseñar la página de un negocio.
- `tucatalogo-api`: leer o cambiar los datos reales del negocio.

Si no están instaladas, pide al usuario que corra ese comando antes de
seguir.

## Credenciales y configuración

- La api key va en `credentials/api-key.csv` (el CSV del portal, sin
  editar) o en `.env` (`TUCATALOGO_TENANT_ID`, `TUCATALOGO_API_KEY`). Ver
  [credentials/README.md](credentials/README.md).
- `TUCATALOGO_API_URL` cambia la API a la que se conecta. Si no está, se
  usa `https://api.tucatalogo.co`.
- Nunca leas en voz alta, imprimas ni copies la api key a otro archivo.

## Reglas

- Consultar (GET) corre libre. Crear, editar o borrar cambia datos reales:
  muestra el cambio y pide confirmación antes.
- Una pregunta a la vez cuando falte información del negocio.
- Textos para el cliente final: en español de Colombia, cortos y
  concretos, tuteando.
