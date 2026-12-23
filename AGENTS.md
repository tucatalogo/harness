# Workspace de Tu Catálogo

Esta carpeta sirve para trabajar el catálogo de un negocio en
[Tu Catálogo](https://tucatalogo.co) con una IA: armar la página y
mantener productos, líneas, colecciones, blogs y pedidos al día.

## Primera vez o "¿qué puedes hacer?"

Cuando el usuario salude, pregunte qué puedes hacer o no sepa por dónde
empezar, revisa en silencio y luego explica en pocas líneas, sin jerga:

1. **Skills**: si no están instaladas (no ves `armar-catalogo`,
   `tucatalogo-api` ni `tucatalogo-ayuda`), pídele que corra
   `npx skills add tucatalogo/skills` y que vuelva a abrir la IA.
2. **Credenciales**: corre `tc-api.sh negocios` (skill `tucatalogo-api`).
   Si no hay ningún CSV, explícale cómo sacarlo con la sección "Generar tus
   credenciales" del [README](README.md). Si hay, nombra los negocios que
   encontraste.
3. **Qué puede pedirte**, según lo que tenga listo:
   - Sin api key: armar el catálogo de su negocio para verlo en
     tucatalogo.co/arma-tu-catalogo, y preguntarte cómo se configura
     cualquier cosa del portal (variantes, entregas, métodos de pago...).
   - Con api key: además, consultar y cambiar sus productos, líneas,
     colecciones, blogs y pedidos.
   Da 3 o 4 ejemplos concretos y termina con una sola pregunta: qué quiere
   hacer primero.

## Skills

Usa las skills de [tucatalogo/skills](https://github.com/tucatalogo/skills)
(se instalan con `npx skills add tucatalogo/skills`):

- `armar-catalogo`: armar o rediseñar la página de un negocio.
- `tucatalogo-api`: leer o cambiar los datos reales del negocio.
- `tucatalogo-ayuda`: explicar cómo se configura algo en el portal
  ("¿cómo pongo productos con varias variantes?"), leyendo la wiki
  oficial. Úsala antes de responder de memoria sobre el portal.

Si no están instaladas, pide al usuario que corra ese comando antes de
seguir.

## Credenciales y configuración

- Cada negocio es un CSV del portal, sin editar, dentro de `credentials/`
  (cualquier nombre `.csv`). El CSV trae el id, la api key, la URL de la
  API y el nombre del negocio. Ver
  [credentials/README.md](credentials/README.md).
- Puede haber varios negocios. `tc-api.sh negocios` los lista; usa el que
  el usuario nombre con `TUCATALOGO_NEGOCIO=<nombre>`, y si no nombra
  ninguno, pregúntale cuál.
- Nunca abras los CSV, ni leas en voz alta, imprimas o copies la api key a
  otro archivo: el script los lee.

## Reglas

- Consultar (GET) corre libre. Crear, editar o borrar cambia datos reales:
  muestra el cambio y pide confirmación antes.
- Una pregunta a la vez cuando falte información del negocio.
- Textos para el cliente final: en español de Colombia, cortos y
  concretos, tuteando.
