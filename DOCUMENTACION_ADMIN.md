# Manual de Administración — Academia Nexa IA

Esta guía explica paso a paso cómo gestionar tu academia online desde el **Panel de Administración** sin necesidad de conocimientos técnicos ni soporte externo.

---

## 1. Cómo acceder al Panel de Administración

1. Abre tu navegador y entra en `http://localhost:3000/login` (o en tu dominio de producción `/login`).
2. Introduce tus credenciales de administrador:
   - **Correo:** `admin@academia-ia.local` (o el correo de tu cuenta `ADMIN`)
   - **Contraseña:** la definida en `SEED_ADMIN_PASSWORD` dentro de tu `.env` (o tu contraseña de producción).
3. Una vez dentro, pulsa el botón **Panel Admin** en la parte superior derecha (o entra directamente en `/admin`).

> **Importante:** Por seguridad, solo los usuarios con rol `ADMIN` pueden ver `/admin`. Los alumnos que intenten entrar serán redirigidos automáticamente a su Aula Virtual.

---

## 2. Qué ves en la parte superior (Indicadores clave)

En la cabecera del panel encontrarás un resumen en tiempo real:
- **Facturación total:** Suma de todos los pagos confirmados por Stripe (29,99 € por matrícula).
- **Alumnos matriculados:** Total de estudiantes con acceso activo al curso.
- **Progreso medio:** Porcentaje medio de módulos completados por tus alumnos.
- **Diplomas emitidos:** Número de certificados oficiales en PDF generados y verificables.
- **Consultas sin leer:** Mensajes recibidos desde el formulario de contacto de la web pública.

---

## 3. Cómo gestionar los módulos, vídeos y manuales PDF

En la primera pestaña (**Módulos y MinIO**) puedes controlar todo el contenido del curso:

### Editar un módulo existente
1. Localiza el módulo en la lista y pulsa **Editar**.
2. Modifica el título, duración (`MM:SS`), resumen, puntos clave (uno por línea) o el ejercicio práctico.
3. Pulsa **Guardar módulo**. El cambio se verá al instante tanto en la página de venta como en el Aula Virtual.

### Publicar u ocultar un módulo
- Usa el botón **Ocultar** si estás preparando una actualización y no quieres que los alumnos lo vean todavía. Pulsa **Publicar** para volver a mostrarlo.

### Crear o eliminar un módulo
- Pulsa **Nuevo módulo** arriba a la derecha para añadir una lección adicional al temario.
- Pulsa **Eliminar** si deseas borrar un módulo de forma definitiva.

### Subir o cambiar el vídeo de una clase (MinIO S3)
1. Dentro de la tarjeta del módulo, en el recuadro **Vídeo en MinIO**, pulsa **Subir MP4**.
2. Selecciona el archivo `.mp4` o `.webm` de tu ordenador.
3. El archivo se sube automáticamente al almacenamiento privado; los alumnos lo reproducirán mediante enlaces temporales seguros que caducan a los 15 minutos.

### Añadir o eliminar manuales PDF descargables
1. En el recuadro **Manuales PDF**, pulsa **+ Añadir PDF**.
2. Escribe un título claro, una breve descripción y adjunta el archivo `.pdf`.
3. Para quitar un manual antiguo, pulsa el icono de papelera junto a su nombre.

---

## 4. Cómo hacer seguimiento a los alumnos y verificar diplomas

1. Entra en la pestaña **Alumnos**.
2. Utiliza el buscador para filtrar por nombre o correo electrónico.
3. En la columna **Progreso** verás cuántos módulos ha completado cada estudiante (por ejemplo, `7/8`).
4. Cuando un alumno alcanza el `100 %`, aparece la etiqueta verde **Verificado**. Al pulsarla se abre la página pública de autenticidad (`/verify/<código>`) que el alumno puede compartir en LinkedIn o su CV.
5. Para descargar el listado completo en Excel, pulsa **Exportar Alumnos CSV**.

---

## 5. Cómo consultar tus ventas y exportar facturación

1. Entra en la pestaña **Ventas y Facturación**.
2. Verás cada pedido con:
   - Fecha de compra y datos del alumno.
   - Desglose fiscal automático en España (**24,79 € base imponible + 5,20 € IVA 21 % = 29,99 €**).
   - Estado del pago (`PAID` cuando Stripe ha confirmado el cobro).
   - Identificador de sesión de Stripe para conciliar con tu cuenta bancaria.
3. Pulsa **Exportar Ventas CSV** para entregarle el archivo directamente a tu gestoría.

---

## 6. Correos automáticos, Mailpit y consultas de contacto

En la pestaña **Emails, Automatizaciones y Contacto**:
- **Automatizaciones:** Puedes activar o pausar con un clic el email de bienvenida tras la compra o el envío automático del Diploma PDF adjunto.
- **Buzón de Consultas Web:** Lee las dudas que los visitantes envían desde el formulario de la portada y márcalas como leídas cuando las hayas respondido.
- **Registro de Emails Enviados:** Comprueba si cada correo transaccional se ha entregado correctamente (`SENT`).
- **Abrir Mailpit (solo en pruebas locales):** El botón azul **Abrir Mailpit** arriba a la derecha te lleva a `http://localhost:8025` para visualizar el diseño exacto de cada email y comprobar los diplomas PDF adjuntos sin enviar correos reales al exterior.

