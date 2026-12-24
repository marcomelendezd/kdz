# KDZ

Editor y simulador de esquemas eléctricos de fuerza, maniobra y PLC para Windows.

![KDZ con un marcha-paro](docs/captura.png)

## Qué hace

- Biblioteca de aparatos por apartados, con buscador y bloques ya cableados.
- Simulación con multímetro de tensión e intensidad, que explica por qué algo no funciona.
- Ejercicios que se corrigen solos y averías para practicar.
- Varias hojas, numeración de hilos y exportación a PDF con cajetín y listas.
- Formato propio `.kdz`, e importación y exportación de archivos de CADe SIMU.
- Funciona sin internet.

## Instalar

Descarga `KDZ-instalador.exe` desde el apartado **Releases** de este repositorio. Es para Windows de 64 bits y no necesita permisos de administrador.

El instalador no está firmado, así que Windows puede avisar de que el editor es desconocido.

## Desarrollo

Hace falta [Node.js](https://nodejs.org) 22 o posterior.

```bash
npm install
npm start       # abre KDZ
npm test        # comprobación rápida
npm run dist    # crea dist/KDZ-instalador.exe (en Windows)
```

| Carpeta | Contenido |
|---|---|
| `src/main.js`, `src/preload.js` | Programa de escritorio (Electron) |
| `src/web/js/catalogo.js` | Aparatos |
| `src/web/js/motor.js`, `corriente.js` | Simulación |
| `src/web/js/editor.js`, `dibujo.js` | Lienzo y edición |
| `src/web/js/cadesimu.js`, `formato.js` | Archivos `.cad` y `.kdz` |
| `src/web/js/plano.js` | Exportación a PDF |
| `src/web/js/ejercicios.js`, `averias.js`, `bloques.js` | Prácticas y bloques |

El formato `.kdz` está descrito en [FORMATO.txt](src/web/FORMATO.txt).

## Publicar una versión

1. Cambia `version` en `package.json` y sube el cambio.
2. En GitHub, entra en **Actions > Publicar versión** y pulsa **Run workflow**.
3. GitHub compila el instalador y deja la versión en borrador. Pruébalo y pulsa **Publish release**.

Las copias instaladas desde esas versiones avisan cuando hay una nueva. Para que funcione, el repositorio tiene que ser público.

## Licencia

Todos los derechos reservados. Los componentes de terceros conservan sus licencias, recogidas en [LICENCIAS.txt](src/web/LICENCIAS.txt).

KDZ es un proyecto independiente, sin relación con CADe SIMU ni con su autor.
