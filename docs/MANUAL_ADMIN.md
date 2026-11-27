# Manual de Administración — Academia Nexa IA

Este manual detalla todas las operaciones diarias que puedes realizar como administrador desde el **Panel de Administración (`/admin`)** para gestionar contenidos, alumnos, facturación, correos automáticos y consultas comerciales.

---

## 1. Acceso al Panel de Administración

1. Entra en `/login` desde el navegador.
2. Inicia sesión con una cuenta con rol `ADMIN`:
   - **Correo:** `admin@academia-ia.local` (o tu cuenta `ADMIN` de producción)
   - **Contraseña:** la configurada en tu gestor de secretos o en `SEED_ADMIN_PASSWORD` dentro de `.env`.
3. En la barra superior derecha pulsa el botón **Panel Admin** (o navega directamente a `/admin`).

> **Control de acceso:** las cuentas de alumno (`STUDENT`) no pueden abrir `/admin`; si lo intentan, el sistema las redirige automáticamente a `/campus`.

En la cabecera del panel dispones también de dos accesos rápidos:

- **Ver Aula Virtual:** para comprobar cómo ven los alumnos el curso en `/campus`.
- **Abrir Mailpit:** abre la bandeja SMTP local (`http://localhost:8025`) para revisar correos enviados en pruebas.

---

## 2. Panel de Indicadores (KPIs)

En la parte superior verás cinco tarjetas con métricas en tiempo real extraídas directamente de PostgreSQL:

| Indicador                | Qué mide                                                                      |
| :----------------------- | :---------------------------------------------------------------------------- |
| **Facturación total**    | Importe acumulado de todos los pedidos confirmados (`PAID`), IVA incluido.    |
| **Alumnos matriculados** | Total de estudiantes con matrícula activa en el curso.                        |
| **Progreso medio**       | Porcentaje medio de módulos completados entre todos los alumnos matriculados. |
| **Diplomas emitidos**    | Número de certificados PDF oficiales generados al alcanzar el 100 %.          |
| **Consultas sin leer**   | Mensajes nuevos recibidos desde el formulario de contacto de la web pública.  |

---

## 3. Gestión de Módulos, Vídeos y PDFs (Pestaña `Módulos y MinIO`)

Todo cambio que realices en esta pestaña se refleja de inmediato tanto en la página de venta (`/`) como en el Aula Virtual (`/campus`).

### 3.1 Crear un nuevo módulo

1. Pulsa **Nuevo módulo** arriba a la derecha.
2. Completa los campos obligatorios:
   - **Título del módulo** y **Duración** en formato `MM:SS` (ej. `24:30`).
   - **Etiqueta de herramientas** (ej. `ChatGPT · n8n · Webhooks`).
   - **Resumen corto** (aparece en listados) y **Descripción completa**.
   - **Puntos clave:** escribe **un punto por línea**.
   - **Título e instrucciones del ejercicio práctico**.
3. Pulsa **Guardar módulo**. Se asignará automáticamente el siguiente número correlativo.

### 3.2 Editar, publicar/ocultar o eliminar módulos

- **Editar:** actualiza cualquier texto o duración en el modal de edición y guarda.
- **Ocultar / Publicar:** usa **Ocultar** si estás grabando una lección nueva y aún no quieres mostrarla al público ni exigirla para el 100 % del diploma. Cuando esté lista, pulsa **Publicar**.
- **Eliminar:** borra definitivamente el módulo y su progreso asociado tras confirmar el aviso.

### 3.3 Subir o reemplazar el vídeo de un módulo (MinIO S3)

1. Dentro de la tarjeta del módulo, localiza el recuadro **Vídeo en MinIO**.
2. Pulsa **Subir MP4** y selecciona un archivo `.mp4` o `.webm` de tu equipo.
3. Recomendaciones prácticas para vídeos:
   - Formato **MP4 (H.264 + audio AAC)** con `faststart` activado para que empiece a reproducirse al instante sin descargar todo el archivo.
   - Resolución recomendada **1080p o 720p** manteniendo un tamaño ágil.
4. Una vez subido, verás el nuevo nombre de archivo junto al icono de vídeo.

### 3.4 Añadir o eliminar manuales PDF

1. En el recuadro **Manuales PDF**, pulsa **+ Añadir PDF**.
2. Introduce un **Título visible** para el alumno, una **Descripción breve** y selecciona el archivo `.pdf`.
3. Para retirar un documento antiguo, pulsa el icono de **papelera** a su derecha (se borra tanto de la base de datos como del almacenamiento privado MinIO).

---

## 4. Seguimiento de Alumnos y Diplomas (Pestaña `Alumnos`)

1. Utiliza el buscador superior para localizar rápidamente a cualquier estudiante por **nombre** o **correo electrónico**.
2. En cada fila verás:
   - Fecha de matrícula.
   - Barra de progreso visual y conteo exacto (ej. `7/8 · 88 %`).
   - Estado del diploma: **En curso** o etiqueta verde **Verificado**.
3. Al hacer clic en **Verificado**, se abrirá en una pestaña nueva la página pública `/verify/<uuid>` del alumno, útil si un estudiante te pide comprobar su enlace de certificación.
4. **Exportar Alumnos CSV:** descarga un archivo `alumnos-academia-nexa-ia.csv` codificado en UTF-8 con BOM y separado por `;` para abrirlo directamente con tildes correctas en Microsoft Excel.

---

## 5. Control de Ventas y Facturación (Pestaña `Ventas y Facturación`)

1. Muestra el histórico de pedidos ordenado del más reciente al más antiguo:
   - Fecha, nombre y correo del comprador.
   - Desglose fiscal automático en España: **24,79 € base imponible + 5,20 € IVA (21 %) = 29,99 €**.
   - Estado del pedido (`PAID`, `PENDING`, `REFUNDED`, `FAILED`).
   - Identificador de sesión de Stripe (`cs_live_...` o `cs_test_...`) para conciliar cada cobro con tu panel de Stripe.
2. **Exportar Ventas CSV:** descarga `ventas-academia-nexa-ia.csv` listo para enviar a tu asesoría o gestoría al cierre de trimestre.

> **Gestión de devoluciones (garantía de 15 días):** los reembolsos económicos se ejecutan siempre desde el **Dashboard de Stripe** buscando por el correo del cliente o su `Stripe Session ID`, garantizando que el dinero vuelva a la tarjeta original de forma segura.

---

## 6. Automatizaciones, Correos y Consultas Web (Pestaña `Emails, Automatizaciones y Contacto`)

### 6.1 Automatizaciones transaccionales

Puedes activar o pausar con un clic los flujos automáticos opcionales:

- **`WELCOME`:** correo de bienvenida con enlace al Aula Virtual tras confirmarse el pago.
- **`RECOVERY`:** recordatorio de continuidad.
- **`DIPLOMA`:** envío automático del Diploma PDF como archivo adjunto al completar el 100 %.

_(Los correos críticos de seguridad como el restablecimiento de contraseña y la confirmación de compra se envían siempre aunque pauses campañas)._

### 6.2 Buzón de Consultas Web

- Muestra todos los mensajes enviados desde el formulario de contacto de la página principal.
- Las consultas nuevas aparecen resaltadas con la etiqueta **Nuevo**.
- Tras responder al usuario desde tu cliente de correo habitual, pulsa **Marcar como leído** para mantener el contador de pendientes limpio.

### 6.3 Registro de Emails Enviados (`EmailLog`)

- Permite auditar si cada correo transaccional fue entregado (`SENT`) o falló (`FAILED`), mostrando fecha, destinatario, tipo y asunto.
- En entorno local, pulsa **Abrir Mailpit** para previsualizar el diseño HTML de cada correo y comprobar el adjunto del diploma.

---

## 7. Rutina de Gestión Semanal Recomendada

1. Revisar el contador de **Consultas sin leer** y responder a posibles compradores.
2. Comprobar la pestaña **Emails** para confirmar que todos los envíos figuran como `SENT`.
3. Al final de cada mes o trimestre, descargar **Exportar Ventas CSV** para contabilidad.
4. Si actualizas algún manual o lección, verificar en **Ver Aula Virtual** que el nuevo PDF se descarga y el vídeo se reproduce correctamente.
