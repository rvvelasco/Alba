# alba

Tu día, en orden.

Aplicación personal en español para móvil, tableta y escritorio. React y TypeScript con Vite, Dexie sobre IndexedDB, TipTap, Lucide, Geist y Workbox. El cliente funciona sin servidor de aplicación. La versión publicada usa Supabase para autenticación y sincronización privada.

## GitHub Pages

[Usar alba](https://rvvelasco.github.io/Alba/)

El código fuente está en `main`. GitHub Pages sirve la raíz de `gh-pages`, que contiene la versión compilada para la ruta `/Alba/`. La dirección distingue entre mayúsculas y minúsculas. La instalación, los avisos y la caché de la aplicación usan esa misma ruta.

Para actualizar la publicación desde una copia limpia de `main` en Linux o macOS, ejecuta `npm ci`, `npm run build:pages` y publica el contenido de `dist-pages/`, incluido `.nojekyll`, en la raíz de `gh-pages`. Un cambio en el código fuente por sí solo no actualiza el sitio.

El sitio sirve la aplicación y la clave pública de Supabase. El acceso a los datos exige una sesión del propietario. El almacenamiento local pertenece al origen del navegador. No publiques copias JSON ni credenciales en ninguna rama. Otros proyectos servidos desde el mismo dominio de GitHub Pages comparten el origen, por lo que conviene mantener todos ellos bajo tu control.

## Primer uso

1. Abre la aplicación en un navegador normal. La primera carga necesita conexión. En la edición privada, ingresá el correo y el código inicial, elegí una contraseña de al menos 12 caracteres y usala en los demás dispositivos. Si se ofrece **Incorporar mis datos**, aceptá en cada dispositivo que contenga tareas personales. La importación omite los ejemplos, conserva la copia anterior y evita duplicar los elementos con el mismo identificador. En modo local se incluyen ejemplos con fechas de la semana actual.
2. Entra en **Más → Configuración** o pulsa el avatar. Cambia tu nombre, la zona horaria y el tema. El botón **Eliminar datos de ejemplo** conserva los elementos que hayas creado. Las ediciones de ejemplos siguen formando parte de la demostración. Duplica primero los que quieras conservar.
3. Pulsa **+** y escribe un título. Prueba «Entregar informe el viernes a las 18:00». Antes de guardar puedes corregir la fecha y la hora o pulsar **Ignorar**. También se reconocen hoy, mañana, pasado mañana, días de la semana, fechas numéricas y «en 3 días». Una tarea sin fecha aparece en la bandeja.
4. Para destacar hasta tres tareas, abre los puntos de **Prioridades**. Desliza una fila hacia la derecha para completar o hacia la izquierda para ver opciones. También puedes mantener pulsado el título. Para cambiar el orden manual, arrastra desde el círculo o usa Subir y Bajar. En Inicio, desliza la semana o toca la fecha para desplazarte.
5. El botón de amanecer en Inicio ofrece la revisión de la mañana. Por la noche cambia al cierre del día. Ambos están siempre disponibles en Más o en Configuración. El modo enfoque permite elegir una tarea y un temporizador opcional. Cerrar la sesión de enfoque termina el temporizador.
6. En Agenda, toca una fecha para consultarla y pulsa otra vez o usa **+** para crear un evento. Deja la hora vacía para un evento de todo el día. En escritorio puedes arrastrar eventos en el mes y tareas entre columnas del tablero de proyecto. En móvil usa el formulario de edición para ajustar fecha y estado.
7. En Notas, prueba el menú **/**, los atajos Markdown y los iconos para fijar, marcar como favorita y organizar por carpeta, etiquetas, tarea y proyecto. El contenido se guarda al escribir. Los formularios de tareas y eventos requieren pulsar Guardar.
8. En Hábitos, configura los días y el objetivo diario. Pulsa un día pasado del historial para corregir su cumplimiento.

En escritorio, Ctrl o Cmd + K abre la búsqueda. N crea una tarea, F2 cambia el título desde la lista, Ctrl o Cmd + Z deshace acciones recientes y ? muestra los atajos.

## Datos y copias

Sin configuración externa, los datos se guardan en el navegador y quedan separados por dispositivo, perfil y dirección web. Esta modalidad no pide una contraseña propia. Usa un perfil privado de tu dispositivo y evita trabajar en varias pestañas al mismo tiempo. Si borras los datos del sitio, puedes perder la información. Al instalar en iPhone es posible que el icono de inicio use su propio almacenamiento.

**Configuración → Datos y avisos → JSON** descarga la copia completa, incluida la papelera y las preferencias. Guarda ese archivo en un lugar privado. Para cambiar de navegador, dominio o modalidad, exporta antes de cambiar y restaura después en el destino. Restaurar sustituye los datos actuales. CSV resume los elementos y MD guarda las notas en Markdown. Solo JSON sirve para restaurar.

Los recordatorios sin hora usan las 09:00 de la zona elegida. Las tareas recurrentes crean la siguiente al completar la anterior. Las citas recurrentes se muestran según la vista consultada. Al editar una repetición posterior puedes cambiar solo esa fecha o abrir la serie original.

## Ejecutar y desplegar

Usa Node.js 24 y npm. Desde el directorio que contiene package.json ejecuta los siguientes comandos.

```sh
npm ci
npm run build
npm run preview -- --port 4174 --strictPort
```

Abre http://localhost:4174 en ese equipo. Para desarrollo con recarga en caliente usa `npm run dev`. La caché sin conexión se instala en la compilación de producción.

Para un dominio estable publica **solo el contenido de dist/** en la raíz de un alojamiento estático con HTTPS. En un servicio de compilación usa `npm ci && npm run build` y el directorio de salida `dist`. No publiques archivos .env. Sirve sw.js, index.html y manifest.webmanifest con revalidación. Cierra todas las ventanas de alba y vuelve a abrirla para activar una actualización pendiente. La caché del programa y la base IndexedDB están separadas.

- **iPhone y iPad**. Abre el dominio en Safari, pulsa Compartir y elige Añadir a pantalla de inicio. Activa Abrir como app si aparece.
- **Android**. En Chrome, menú → Instalar aplicación o Añadir a pantalla de inicio.
- **Escritorio**. En Chrome o Edge usa el icono de instalación o el menú del navegador.

La vista previa de Cloud depende de la disponibilidad y autenticación del entorno. Para uso diario conviene un dominio HTTPS estable. Haz la copia JSON antes de cambiar de dirección.

## Acceso privado y sincronización opcional

1. Crea un proyecto Supabase. En Authentication crea tu usuario de correo y contraseña desde el panel de administración y desactiva los registros nuevos y el acceso anónimo. La aplicación solo incluye inicio de sesión.
2. En SQL Editor ejecuta una vez [server/schema.sql](server/schema.sql). Define las tablas y las políticas de propietario. Un usuario autenticado solo puede acceder a sus filas.
3. Copia .env.example a .env.pages.local para GitHub Pages o a .env.local para todos los entornos y configura VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY con la URL y la clave pública de tu proyecto. Si usas un proveedor de alojamiento, define esas variables en el entorno de compilación. Nunca incluyas una clave de servicio o privada en variables VITE_.
4. Vuelve a compilar y publicar. Inicia sesión y espera el estado **Sincronizado** en Configuración. Para importar datos locales, usá la opción Incorporar mis datos en el primer inicio de sesión de cada navegador. La restauración JSON reemplaza toda la cuenta.
5. Verifica con otro dispositivo. El cliente guarda en IndexedDB y comprueba la revisión remota al recuperar conexión y cada 10 segundos con la ventana visible. Las ediciones en elementos distintos se combinan automáticamente. Si ambos dispositivos cambian el mismo elemento, elegí qué versión preferís para ese conflicto. El cierre de sesión conserva la caché local por usuario en el dispositivo.

La sincronización usa una instantánea por cuenta, pensada para uso personal. El despliegue privado se probó con una cuenta temporal en dos sesiones independientes. En esta instalación dedicada, [server/lock-signups.sql](server/lock-signups.sql) impide nuevas altas en Auth después de crear la cuenta. No lo apliques a proyectos compartidos. Solo el administrador puede volver a habilitar nuevas altas retirando ese bloqueo.

## Avisos con la aplicación cerrada

Dentro de alba los avisos funcionan con la página activa. El navegador puede suspender pestañas. Para notificaciones en segundo plano necesitas permisos del sistema, Supabase y un proceso programado en un servidor de confianza.

1. Genera un par VAPID con `npx web-push generate-vapid-keys`. Añade solo la pública a VITE_VAPID_PUBLIC_KEY y vuelve a compilar.
2. Guarda en el servidor SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY y VAPID_CONTACT. El contacto debe ser una dirección mailto válida. No uses el prefijo VITE_ para esos secretos.
3. En el servidor instala las dependencias del proyecto con `npm ci` y programa `node server/notify.mjs` cada minuto desde el directorio raíz con Node 24. El servicio envía el título del aviso y admite los destinos web push de Chrome, Firefox y Safari incluidos en el script. Revisa los registros del proceso.
4. En cada dispositivo, activa Notificaciones del dispositivo en Configuración y concede permiso. En iOS se necesita una aplicación añadida a la pantalla de inicio con soporte web push. Comprueba el envío con una tarea de prueba antes de depender de los avisos.

## Verificación

`npm test` prueba el modelo de fechas, cambios horarios, recurrencias y excepciones. Para las pruebas de interfaz deja la compilación servida en el puerto 4174 y ejecuta `npm run test:ui` en otra terminal. Los scripts usan Chromium en /usr/bin/chromium. Puedes cambiarlo con CHROMIUM y elegir otro servidor con URL. Las capturas se escriben en tests/screens.

Se comprobaron siete tamaños de ventana entre 320 × 568 y 1440 × 900, gestos táctiles emulados, altura reducida para el teclado, texto largo, temas, formularios, restauración, recarga sin conexión y requisitos de instalación de Chromium. Queda por comprobar el teclado real, la vibración y la instalación en dispositivos físicos, además de la entrega push en segundo plano. La prueba de sincronización usa tests/cloud.mjs con una cuenta descartable y las variables ALBA_TEST_EMAIL, ALBA_TEST_PASSWORD y URL.
