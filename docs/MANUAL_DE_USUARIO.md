# Manual de usuario · Sistema de Posgrado UTN FRLP

> **Versión 1.0** · diciembre de 2026 · Desarrollo de Software, UTN FRLP.
> Las capturas son de la versión 0.5 (Core). En la 1.0 las pantallas son las mismas: lo nuevo es el botón "Graduar" y el cartel de maqueta.

## Índice

1. [Qué es el sistema](#1-qué-es-el-sistema)
2. [Instalación](#2-instalación)
3. [Roles](#3-roles)
4. [Estados del legajo](#4-estados-del-legajo)
5. [Aspirante, paso a paso](#5-aspirante-paso-a-paso)
6. [Coordinador, paso a paso](#6-coordinador-paso-a-paso)
7. [Emails del sistema](#7-emails-del-sistema)
8. [Seguimiento: qué ve el aspirante en cada estado](#8-seguimiento-qué-ve-el-aspirante-en-cada-estado)
9. [Pantallas en construcción](#9-pantallas-en-construcción)
10. [Problemas frecuentes](#10-problemas-frecuentes)

## 1. Qué es el sistema

El sistema reemplaza el trámite en papel de la Secretaría de Posgrado: el aspirante se preinscribe y sube su documentación por la web, y la coordinación la revisa, la aprueba y le da seguimiento hasta que el alumno se gradúa.

La versión 1.0 cubre el **Core**: preinscripción, documentación, revisión, aprobación, matrícula, graduación y baja. Las pantallas del módulo especializado (legajo académico, planilla docente y estadísticas) todavía son maquetas: ver la [sección 9](#9-pantallas-en-construcción).

## 2. Instalación

### Qué necesitás

| Herramienta | Para qué |
|---|---|
| Git | Bajar el código |
| Docker Desktop, con Docker Compose v2 | Levantar todo con un solo comando |

Con eso alcanza. Para trabajar en el código fuera de Docker hacen falta Node.js 22.22 o más nuevo y uv: está explicado en el [README](../README.md#cómo-levantar-el-proyecto).

### Levantarlo

```bash
git clone https://github.com/EnzoMascena/postgrados_frlpGRUPO.git
cd postgrados_frlpGRUPO
cp .env.example .env        # en PowerShell: Copy-Item .env.example .env
docker compose up --build
```

La primera vez tarda unos minutos, porque arma las imágenes. Levanta cuatro servicios: la base de datos (PostgreSQL 16), MailHog, el back y el front. Al arrancar, el back crea las tablas y carga datos de prueba: 3 carreras, 3 cohortes, un coordinador y 11 legajos en distintos estados.

### Dónde está cada cosa

| Qué | Dirección |
|---|---|
| El sistema | http://localhost:3000 |
| Formulario de preinscripción | http://localhost:3000/inscripcion |
| Ingreso de la coordinación | http://localhost:3000/login |
| MailHog: los emails que manda el sistema | http://localhost:8025 |
| Documentación de la API (Swagger) | http://localhost:8000/api/docs |

En esta instalación de prueba los emails no salen a internet: todos llegan a MailHog, aunque el aspirante haya puesto una casilla real.

### Usuario de prueba

| Email | Contraseña | Rol |
|---|---|---|
| `admin@fenix.test` | `Admin1234!` | Coordinador |

Son datos de prueba de la cátedra, no una clave real.

### Apagarlo y empezar de cero

| Para | Comando |
|---|---|
| Apagar, sin perder los datos | `docker compose down` |
| Volver a levantarlo | `docker compose up -d` |
| Borrar todo y volver a los datos de prueba | `docker compose down -v` y después `docker compose up --build` |

## 3. Roles

| Rol | Cómo entra | Qué hace en la versión 1.0 |
|---|---|---|
| **Aspirante** | No tiene usuario ni contraseña. Usa el formulario público y después un link personal que le llega por email | Se preinscribe, sube los PDFs, envía a revisión, corrige lo que le observan y sigue su trámite |
| **Coordinador** | Con email y contraseña, en `/login` | Revisa, observa, aprueba, rechaza, matricula, gradúa y da de baja. Abre y cierra el período de inscripción y exporta los inscriptos a Excel |
| **Sistema** | Nadie: es una tarea automática | Todos los días a las 3:00 pasa a Vencido los legajos aprobados que llevan 30 días sin matricularse, y les avisa a los coordinadores |
| Docente, CPR y Administrador | Existen en el sistema, pero todavía no tienen pantallas | Son del módulo especializado |

Cada acción la puede hacer un solo rol. Si otro lo intenta, el sistema responde "No tenés permiso para esta acción". Cada cambio de estado queda anotado en el historial del legajo, con la fecha, quién lo hizo y el comentario, si hubo.

## 4. Estados del legajo

El camino normal es **Borrador → Pendiente → En revisión → Completado → Activo → Graduado**.

| Estado | Qué significa | Qué puede pasar después |
|---|---|---|
| Borrador | El aspirante completó el formulario y está subiendo los PDFs | El aspirante lo envía y pasa a Pendiente |
| Pendiente | Lo envió y espera que lo revisen | El coordinador lo pasa a En revisión |
| En revisión | El coordinador lo está mirando | Observar (pasa a Observado), Aprobar (Completado) o Rechazar (Rechazado) |
| Observado | Hay algo para corregir, y el aspirante lo recibió por email | El aspirante corrige, reenvía y vuelve a Pendiente |
| Completado | Aprobado: tiene número de legajo y 30 días para matricularse | El coordinador lo matricula y pasa a Activo. Si pasan 30 días, el sistema lo pasa a Vencido |
| Activo | Es alumno de la cohorte | El coordinador lo gradúa (Graduado) o lo da de baja (Baja) |
| Rechazado, Vencido, Baja y Graduado | Son estados finales | Nada: no se pueden deshacer |

En el detalle de cada legajo solo aparecen los botones de las acciones que se pueden hacer en ese estado. Por ejemplo, "Graduar" aparece solo en los legajos Activos.

## 5. Aspirante, paso a paso

El aspirante no tiene usuario ni contraseña: entra con el link que le llega por email.

### 5.1. Inscribirse

En http://localhost:3000/inscripcion completás tus datos, elegís una o dos carreras y, si querés, pedís beca. Al tocar "Guardar y continuar con la documentación" se crea tu preinscripción.

![Formulario de preinscripción](guia/aspirante-01-formulario.jpg)

### 5.2. Recibir el link

Te llega un email con tu código de seguimiento y el botón "Continuar mi preinscripción". El link vence a los 60 días.

![Email con el link de seguimiento](guia/aspirante-02-email-link.jpg)

### 5.3. Ver tu preinscripción

Con el link entrás a "Mi preinscripción", donde ves el estado, qué documentos te faltan y tus datos.

![Página de seguimiento](guia/aspirante-03-seguimiento.jpg)

### 5.4. Subir los PDFs

En cada documento tocás "Seleccionar archivo PDF". Solo se aceptan PDF de hasta 5 MB. Si subís otro del mismo tipo, reemplaza al anterior.

![Subida de documentos, con un error y dos cargados](guia/aspirante-04-subir-pdfs.jpg)

### 5.5. Enviar a revisión

Cuando tenés todos los documentos obligatorios, "Enviar a revisión" se habilita y te pide confirmar antes de mandar.

![Confirmación de envío](guia/aspirante-05-enviar.jpg)

Al confirmar, la página pasa a Pendiente, te avisa "Recibimos tu preinscripción" y te llega un email con tu código de seguimiento. Desde ese momento ya no podés cambiar tus datos ni tus documentos, salvo que te pidan una corrección.

![Preinscripción enviada](guia/aspirante-05b-enviado.jpg)

### 5.6. Recuperar el link

Si perdiste el email, en la parte de arriba del formulario escribís tu email y tocás "Enviarme el link". Te llega un link nuevo, que también dura 60 días. Los anteriores siguen andando hasta que vencen.

La pantalla responde lo mismo aunque el email no esté inscripto: así nadie puede averiguar quién se preinscribió.

![Recuperar el link](guia/aspirante-06-recuperar-link.png)

Por qué llega un link nuevo y no el mismo, y qué pasa si entrás con un link vencido: [sección 8.4](#84-si-perdiste-el-link-o-se-venció).

### 5.7. Ver una observación y corregir

Si la Secretaría te pide algo, lo ves arriba de todo, en amarillo.

![Legajo con observaciones](guia/aspirante-07-observado.png)

Si lo que hay que corregir es un dato, tocás "Editar mis datos", lo cambiás y guardás. Si es un documento, subís el PDF nuevo en su lugar.

![Editar mis datos](guia/aspirante-07b-editar-datos.jpg)

Cuando terminaste, tocás "Reenviar corrección" y confirmás: vuelve a Pendiente y te llega el email "Recibimos tu corrección".

![Reenviar la corrección](guia/aspirante-07c-reenviar.jpg)

### 5.8. Ver la aprobación

Cuando te aprueban, ves tu número de legajo y la fecha límite para matricularte.

![Legajo aprobado](guia/aspirante-08-aprobado.jpg)

## 6. Coordinador, paso a paso

### 6.1. Entrar

En http://localhost:3000/login entrás con tu email y contraseña. En la instalación de prueba: `admin@fenix.test` / `Admin1234!`. La sesión dura 8 horas.

![Login](guia/coordinador-01-login.png)

### 6.2. Ver el dashboard

Arriba ves los totales de la cohorte y, abajo, todos los inscriptos con su estado y cuántos documentos subieron.

![Dashboard](guia/coordinador-02-dashboard.jpg)

### 6.3. Buscar y filtrar

Buscás por DNI (con o sin puntos) o por apellido (3 letras como mínimo), y combinás los filtros de estado, carrera y beca.

![Búsqueda por apellido](guia/coordinador-03-buscar.png)

### 6.4. Abrir y cerrar el período

Con el interruptor "Período de inscripción", arriba a la derecha, abrís o cerrás la inscripción de la cohorte. Al cerrarla podés poner la fecha de la próxima apertura, y el formulario se la muestra al aspirante.

![Cerrar la inscripción](guia/coordinador-04-periodo.jpg)

### 6.5. Abrir un legajo

En el dashboard tocás "Ver legajo" y ves los datos, las carreras y la beca, los documentos, el historial y las acciones que se pueden hacer en ese estado.

![Detalle del legajo](guia/coordinador-05-detalle.jpg)

### 6.6. Ver un PDF

En "Documentación" tocás "Ver" al lado del documento, y el PDF se abre en una ventana sin salir del legajo.

![Vista previa de un PDF](guia/coordinador-06-ver-pdf.jpg)

### 6.7. Pasar a revisión

En un legajo Pendiente tocás "Pasar a revisión". Queda En revisión y el cambio se anota en el historial.

![Legajo pasado a revisión](guia/coordinador-07-revisar.jpg)

### 6.8. Observar

Si falta algo, tocás "Observar" y escribís qué tiene que corregir, con 5 caracteres como mínimo. Al aspirante le llega por email y el legajo queda Observado.

![Observar el legajo](guia/coordinador-08-observar.jpg)

### 6.9. Rechazar

En un legajo En revisión tocás "Rechazar". Podés dejar un comentario, que es opcional, y confirmás. El legajo queda Rechazado, se cierra y al aspirante le llega un email. No se puede deshacer.

### 6.10. Aprobar

Tocás "Aprobar" y confirmás. Se asigna el número de legajo, con el formato `AA-CCC-SSS`, y el aspirante recibe un email con 30 días para matricularse.

![Confirmar la aprobación](guia/coordinador-09-aprobar.jpg)

Al confirmar, el número de legajo aparece arriba y en el aviso, y el legajo queda Completado.

![Legajo aprobado](guia/coordinador-09b-aprobado.jpg)

### 6.11. Matricular

Cuando el aspirante se matricula, en el legajo Completado tocás "Matricular" y confirmás: pasa a Activo.

![Confirmar la matrícula](guia/coordinador-10-matricular.jpg)

Si en 30 días no se matricula, el sistema pasa el legajo a Vencido solo y les avisa a los coordinadores por email.

### 6.12. Graduar

Cuando el alumno terminó la carrera, en el legajo Activo tocás "Graduar" y confirmás. El legajo queda Graduado, que es su estado final. No se manda email.

Lo dispara el coordinador, y no el sistema, porque los datos para decidir si alguien terminó (el trabajo final y las materias aprobadas) son del módulo especializado, que todavía no está hecho. El motivo está en el [ADR-008](../adr/ADR-008-graduar-lo-dispara-la-coordinadora.md).

### 6.13. Dar de baja

En un legajo Activo tocás "Dar de baja". Podés dejar un comentario, que es opcional, y confirmás. El alumno deja de estar activo y el legajo queda en Baja. No se puede deshacer.

### 6.14. Exportar a Excel

Con la búsqueda y los filtros que quieras, tocás "Exportar" y se baja `inscriptos-cohorte2026-AAAA-MM-DD.xlsx`, con los mismos legajos que muestra la tabla.

![Botón Exportar del dashboard](guia/coordinador-11-exportar.jpg)

## 7. Emails del sistema

El sistema manda 6 emails: cinco le llegan al aspirante y uno a los coordinadores. Al aspirante le llegan al email principal que puso en el formulario, no al alternativo. En la instalación de prueba no salen a internet: se ven en MailHog, en http://localhost:8025.

| Email | Cuándo sale | A quién | Asunto | Qué trae |
|---|---|---|---|---|
| Link de seguimiento | Al guardar el formulario de preinscripción y cada vez que se pide el link con "Enviarme el link" | Aspirante | Tu preinscripción al Posgrado UTN FRLP | El código de seguimiento y el botón "Continuar mi preinscripción", con un link nuevo que vence a los 60 días |
| Confirmación de envío | Al tocar "Enviar a revisión" (pasa de Borrador a Pendiente) | Aspirante | Recibimos tu preinscripción | El código de seguimiento, las carreras y la cohorte |
| Confirmación de corrección | Al tocar "Reenviar corrección" (pasa de Observado a Pendiente) | Aspirante | Recibimos tu preinscripción | Lo mismo que el de envío, pero el título dice "Recibimos tu corrección" |
| Observación | Cuando el coordinador toca "Observar" | Aspirante | Tu legajo tiene observaciones | El comentario del coordinador y el botón "Pedir el link para corregir". No trae el link de seguimiento (ver la [sección 8.4](#84-si-perdiste-el-link-o-se-venció)) |
| Aprobación | Cuando el coordinador toca "Aprobar" | Aspirante | Tu legajo fue aprobado | El número de legajo (`AA-CCC-SSS`), las carreras y la fecha límite para matricularse: 30 días desde la aprobación |
| Rechazo | Cuando el coordinador toca "Rechazar" | Aspirante | Resultado de tu preinscripción | El motivo, si el coordinador escribió uno |
| Vencimiento | Cuando la tarea de las 3:00 pasa a Vencido un legajo Completado con 30 días sin matricularse | Cada coordinador activo | Venció una reserva de vacante | Apellido y nombre del aspirante, número de legajo y fecha de aprobación |

Los de envío y corrección son el mismo email (`confirmacion_envio`) con dos textos: por eso son 6 emails y 7 filas. Pasar a revisión, Matricular, Graduar y Dar de baja no mandan email.

Si el servidor de correo falla, el cambio de estado igual se guarda: el email no se reintenta y la falla queda en el log del back.

En MailHog el logo de la UTN no se ve, porque va adjunto dentro del email y MailHog no lo muestra. En un cliente de correo real sí aparece.

### 7.1. Link de seguimiento

![Email con el link de seguimiento](guia/emails-01-link.png)

### 7.2. Confirmación de envío

![Email de confirmación de envío](guia/emails-02-envio.png)

### 7.3. Observación

![Email de observación](guia/emails-03-observacion.png)

### 7.4. Confirmación de corrección

![Email de confirmación de corrección](guia/emails-04-correccion.png)

### 7.5. Aprobación

![Email de aprobación](guia/emails-05-aprobacion.png)

### 7.6. Rechazo

![Email de rechazo](guia/emails-06-rechazo.png)

### 7.7. Vencimiento, a los coordinadores

![Email de vencimiento a los coordinadores](guia/emails-07-vencimiento.png)

## 8. Seguimiento: qué ve el aspirante en cada estado

En "Mi preinscripción", la página a la que entra con su link, el aspirante ve arriba a la derecha el código de seguimiento y una etiqueta con el estado. Debajo, un aviso de color le dice qué le toca hacer: azul si va bien y tiene que esperar, amarillo si tiene que corregir algo, verde si lo aprobaron y rojo si el trámite terminó sin aprobarse.

### 8.1. El aviso de cada estado

| Estado | Color | Lo que dice el aviso |
|---|---|---|
| Borrador | Azul | **Tu preinscripción está guardada.** Subí tus documentos y enviá a revisión. |
| Pendiente y En revisión | Azul | **Recibimos tu preinscripción.** La Secretaría la está revisando. Te avisamos por email cuando haya novedades. Es el mismo aviso en los dos estados: la diferencia se ve en la etiqueta de arriba |
| Observado | Amarillo | **Tu legajo tiene observaciones.** Muestra el comentario del coordinador y abajo: Corregí lo que te pedimos y volvé a enviar. |
| Completado | Verde | **¡Aprobado!** Tu número de legajo es … Tenés hasta el … para matricularte; después se libera la vacante. Si esa fecha ya pasó y el sistema todavía no lo venció, dice que el plazo venció y que le escriba a la Secretaría |
| Activo | Verde | **Ya sos estudiante.** Tu matrícula está confirmada. Tu número de legajo es … |
| Graduado | Verde | **Ya te graduaste.** ¡Felicitaciones! Completaste la carrera. |
| Rechazado | Rojo | **Tu preinscripción no fue aceptada.** Te mandamos un email con el resultado. Si tenés dudas, escribile a la Secretaría de Posgrado. |
| Vencido | Rojo | **Venció el plazo para matricularte.** Pasaron 30 días desde la aprobación y se liberó la vacante. Si querés seguir, escribile a la Secretaría de Posgrado. |
| Baja | Rojo | **Tu legajo está dado de baja.** Si creés que es un error, escribile a la Secretaría de Posgrado. |

### 8.2. Qué puede hacer en cada estado

El aspirante solo puede cambiar algo en **Borrador** y en **Observado**. En los demás estados la Secretaría ya tiene el legajo, así que la página es de solo lectura.

| Estado | Editar sus datos | Subir o reemplazar PDFs | Enviar |
|---|---|---|---|
| Borrador | Sí, con "Editar mis datos" | Sí | "Enviar a revisión", cuando están todos los documentos obligatorios |
| Observado | Sí, con "Editar mis datos" | Sí | "Reenviar corrección", también con todos los obligatorios |
| Pendiente, En revisión, Completado, Activo, Graduado, Rechazado, Vencido y Baja | No | No | No |

En todos los estados puede ver sus datos, sus carreras y los PDFs que subió, con "Ver". Cuando no se puede cambiar nada, el botón "Editar mis datos" y "Enviar" no aparecen, y la documentación dice "Tu legajo ya no está en Borrador ni Observado: la documentación no se puede cambiar". Si igual intenta cambiar algo, por ejemplo desde otra pestaña que quedó abierta, el back lo rechaza.

Mientras está editando sus datos, el botón de enviar se esconde: primero guarda o cancela.

### 8.3. Capturas

Borrador: puede subir los PDFs y editar sus datos.

![Seguimiento en Borrador](guia/seguimiento-01-borrador.png)

Pendiente: ya no puede cambiar nada.

![Seguimiento en Pendiente](guia/seguimiento-02-pendiente.png)

Observado: ve el comentario del coordinador y puede corregir y reenviar.

![Seguimiento en Observado](guia/seguimiento-03-observado.png)

Completado: ve su número de legajo y la fecha límite para matricularse.

![Seguimiento en Completado](guia/seguimiento-04-completado.png)

Graduado:

![Seguimiento en Graduado](guia/seguimiento-05-graduado.png)

Rechazado:

![Seguimiento en Rechazado](guia/seguimiento-06-rechazado.png)

### 8.4. Si perdiste el link o se venció

El link de seguimiento es la única forma de entrar: el aspirante no tiene usuario ni contraseña. Cada link vence a los **60 días** de haberse enviado. Si lo perdió o se le venció, pide uno nuevo:

1. Entra a http://localhost:3000/inscripcion. Arriba de todo está la tarjeta **"¿Ya empezaste tu preinscripción?"**, que aparece aunque la inscripción esté cerrada.
2. Escribe el email con el que se inscribió y toca **"Enviarme el link"**.
3. La pantalla responde "Si hay una preinscripción con ese email, te enviamos un link para continuar.", exista o no el email: así nadie puede averiguar quién se preinscribió.
4. Le llega el email de link de seguimiento ([7.1](#71-link-de-seguimiento)) con un link nuevo, que dura otros 60 días. Si tiene más de una preinscripción con ese email, el link es de la más reciente.

Los links anteriores siguen andando hasta que vencen. Se pueden pedir hasta 10 links por hora desde la misma conexión.

Si entra con un link vencido o mal copiado, ve "Este link no es válido" y el botón "Pedir un link nuevo", que lo lleva a esa tarjeta con el cursor ya en el campo del email. El botón "Pedir el link para corregir" del email de observación hace lo mismo.

![Link vencido o inválido](guia/seguimiento-07-link-invalido.png)

**Por qué el sistema manda un link nuevo y no reenvía el mismo.** El link lleva un código secreto al azar (el token). En la base no se guarda ese código, sino su hash (SHA-256): una huella que sirve para comprobar si un link es válido, pero con la que no se puede reconstruir el código. El link completo existe una sola vez, en el email que se mandó, así que el sistema no tiene de dónde sacarlo para reenviarlo y la única opción es generar otro. La ventaja es que, aunque alguien lea la base de datos, no puede armar ningún link para entrar a un legajo ajeno. Por eso tampoco el email de observación trae el link, sino el botón para pedirlo. La decisión está en el [ADR-005](../adr/ADR-005-link-de-seguimiento.md).

## 9. Pantallas en construcción

En el menú de la izquierda, **Legajo académico**, **Estadísticas** y **Planilla** dicen "(demo)". Son del módulo especializado y muestran datos de ejemplo: no leen la base y lo que se cambia ahí no se guarda. Arriba de cada una hay un cartel amarillo que dice "Maqueta con datos de ejemplo".

## 10. Problemas frecuentes

| Qué pasa | Por qué y qué hacer |
|---|---|
| "Inscripción cerrada" al abrir el formulario | El coordinador cerró el período. Si cargó la fecha de la próxima apertura, aparece en ese mismo cartel |
| "Ya existe una preinscripción con este DNI para la cohorte actual" | Ya te preinscribiste. Para seguir con esa preinscripción, pedí el link con "Enviarme el link" ([5.6](#56-recuperar-el-link)) |
| "El link no es válido o venció. Pedí uno nuevo con tu email" | Cada link dura 60 días desde que te llegó. Pedí uno nuevo con "Enviarme el link" ([5.6](#56-recuperar-el-link)) |
| "Solo se aceptan archivos en formato PDF" o "El archivo es demasiado grande. Máximo permitido: 5MB" | Subí el documento en PDF, de hasta 5 MB. Si es un escaneo pesado, bajale la resolución |
| "Enviar a revisión" no se habilita | Falta algún documento obligatorio. En "Mi preinscripción" figura cuáles faltan |
| "Llegaste al límite de 10 envíos por hora" | Para evitar abusos, el formulario y el pedido de link aceptan 10 envíos por hora desde la misma conexión. Esperá el tiempo que indica el mensaje |
| No llega el email | En la instalación de prueba, los emails no salen a internet: están en MailHog, en http://localhost:8025 |
| "Email o contraseña incorrectos" | Revisá los dos datos. En la instalación de prueba: `admin@fenix.test` / `Admin1234!` |
| "Tu sesión venció o no es válida. Volvé a iniciar sesión" | La sesión del coordinador dura 8 horas. Volvé a entrar en `/login` |
| No aparece el botón de una acción en el legajo | Esa acción no corresponde al estado del legajo. Fijate en la tabla de la [sección 4](#4-estados-del-legajo) |
| El sistema no levanta, o un puerto está ocupado | Está en la sección "Si algo falla" del [README](../README.md#si-algo-falla) |
