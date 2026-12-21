# ALMI Desktop

Aplicación Electron que abre `https://almi.esemtia.net/` y muestra `src/error.html`
cuando no puede cargar la web. Incluye registro de eventos con `electron-log` y
actualizaciones con `electron-updater`.

## Requisitos

- Node.js 22 o superior.
- npm.
- Para generar los paquetes Linux, preferiblemente compilar en Linux.
- Una cuenta de GitHub y un repositorio público para distribuir las actualizaciones.

## Logo de la aplicación

Coloca el archivo `logo.png` en `assets/logo.png` (ruta desde la raíz del proyecto). Se utiliza como icono de la ventana y como imagen de `error.html`. Antes de compilar, el script `npm run icons` genera `assets/logo.ico` a partir del PNG para el instalador de Windows; Linux utiliza directamente el PNG.

## Preparación

1. Edita `package.json` y cambia `TU_USUARIO_GITHUB` y `TU_REPOSITORIO` por los
   datos del repositorio donde publicarás las releases.
2. Instala dependencias:

   ```bash
   npm install
   ```

3. Ejecuta en modo desarrollo:

   ```bash
   npm start
   ```

## Compilar

Windows (genera instalador `.exe` NSIS y archivo `.zip`):

```bash
npm run dist:win
```

Linux (genera `.deb`, `.AppImage` y `.zip`):

```bash
npm run dist:linux
```

Los resultados aparecen en `dist/`. Asegúrate de haber colocado previamente `assets/logo.png`.

## Publicar actualizaciones

La configuración usa GitHub Releases. Para publicar una versión:

1. Incrementa `version` en `package.json` (por ejemplo, `1.0.1`).
2. Haz commit y push.
3. Crea y sube una etiqueta con el mismo número:

   ```bash
   git tag v1.0.1
   git push origin v1.0.1
   ```

4. GitHub Actions compilará Windows y Linux y publicará los artefactos y los
   manifiestos de actualización.

En local también puedes publicar si defines `GH_TOKEN` con un token que tenga
permisos para crear releases:

```bash
# PowerShell
$env:GH_TOKEN="TU_TOKEN"
npm run dist:win -- --publish always

# Linux
GH_TOKEN="TU_TOKEN" npm run dist:linux -- --publish always
```

## Cómo funcionan las actualizaciones

- Cuando hay una versión nueva, la aplicación muestra una notificación del
  sistema y el icono de la ventana en la barra de tareas indica el progreso de
  la descarga. Al terminar, ofrece reiniciar para instalarla.
- **Windows:** `electron-updater` instala las actualizaciones mediante el instalador
  NSIS `.exe`. El `.zip` es una distribución manual/portable y no es el canal de
  autoactualización de Windows.
- **Linux AppImage:** `electron-updater` puede reemplazar la AppImage que se está
  ejecutando. El usuario debe tener permisos de escritura sobre el archivo AppImage.
- **Linux DEB:** `electron-updater` descarga e instala el nuevo paquete `.deb`.
  La instalación requiere autorización del sistema (por ejemplo, `pkexec` y un
  agente de autenticación Polkit). No configures reglas `sudoers` sin contraseña.
- **Linux ZIP:** es un paquete manual; no es un objetivo de autoactualización.

Importante: `electron-updater` soporta Windows NSIS y Linux AppImage/DEB. La
compatibilidad de actualización no se extiende automáticamente a los ZIP.
En Linux, el formato DEB puede necesitar que esté instalado `pkexec` y que la
sesión gráfica tenga un agente Polkit activo.

## Registros

Los logs de `electron-log` se guardan en la carpeta de logs estándar de Electron
para el usuario actual. Puedes abrirlos desde la aplicación de archivos del sistema
buscando la carpeta `logs` dentro del directorio de datos de ALMI Desktop.

## Seguridad

La web se carga sin habilitar Node.js en el renderer. Se usa `contextIsolation`,
un preload mínimo y los enlaces externos HTTP/HTTPS se abren en el navegador
predeterminado.
