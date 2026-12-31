# Credenciales

Aquí va la api key de tu negocio (o de tus negocios). Esta carpeta está en `.gitignore`:
nada de lo que pongas aquí se sube a GitHub (salvo este README).

## Sacar la api key

1. Entra al portal donde administras tu negocio (en Tu Catálogo,
   [portal.tucatalogo.co](https://portal.tucatalogo.co)).
2. Ve a **Configuración → API Keys** y toca **Nueva api key**. Tu plan
   debe incluir API (en Tu Catálogo, Pro o Premium).
3. Ponle un nombre, elige cuándo vence, marca los permisos, créala y toca
   **Descargar**. Se baja un archivo `api-key-<negocio>-<prefijo>.csv`.

La api key solo se muestra una vez. Si no la descargaste, revócala y crea
otra. Solo puede hacer lo que marcaste en los permisos, y no se cambian
después: si te falta uno, crea otra. Para cambiar la página de tu catálogo
marca los de los grupos **Ver la página del catálogo** y **Editar la página
del catálogo**.

## Guardarla

Copia el CSV descargado a esta carpeta, sin editarlo ni cambiarle el
nombre:

```
credentials/api-key-mi-negocio-ab12.csv
```

Eso es todo. El CSV ya trae la URL de la API, así que sirve igual si tu
negocio está en tucatalogo.co o en otra plataforma construida sobre Tu
Catálogo.

## Varios negocios

Pon un CSV por negocio en esta misma carpeta y dile a la IA en cuál
trabajar, por ejemplo: "muéstrame las líneas de Titín". Si no le dices, te
pregunta.

## Si dice que el CSV no trae la URL de la API

Es un CSV de una versión anterior del portal. Crea una api key nueva y
descarga su CSV.

Más detalle en la guía de la skill:
[credenciales](https://github.com/tucatalogo/skills/blob/main/skills/tucatalogo-api/references/credenciales.md).
