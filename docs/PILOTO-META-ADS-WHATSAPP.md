# Piloto de dos asesores: Meta Ads → WhatsApp → CRM

El CRM admite un número oficial compartido o números oficiales separados por asesor. Para
la modalidad de dos números, ambos deben estar registrados en WhatsApp Business Platform y
ser accesibles con el token de Meta configurado para la app.

## Qué hace la integración

1. Meta envía el mensaje entrante al webhook
   `https://TU-DOMINIO/api/v1/whatsapp/webhook`.
2. El backend verifica la firma `X-Hub-Signature-256` con el App Secret de Meta.
3. Si el primer mensaje incluye la referencia del anuncio (`source_id`), busca ese ID en
   `WHATSAPP_ADVISOR_BY_AD_ID`. Si no hay una referencia válida, usa
   `WHATSAPP_ADVISOR_BY_PHONE_NUMBER_ID` para asignar el número oficial receptor a su asesor.
   Solo si ambos mapeos faltan o no son válidos, usa el reparto existente entre asesores activos.
4. Guarda el lead, el mensaje, el Phone Number ID receptor y los datos de atribución.
5. El asesor inicia sesión y atiende sus conversaciones desde **Conversaciones → Bandeja
   WhatsApp · piloto Meta Ads**. Gerencia y administración pueden ver todas las conversaciones.
6. Al responder, el CRM envía el mensaje desde el mismo número oficial que recibió la conversación.

La atribución se guarda en el mensaje entrante. No todos los mensajes posteriores incluyen
los datos de referencia del anuncio.

## Requisitos

- Uno o dos números de WhatsApp Business Platform/Cloud API registrados y habilitados en Meta.
- Para dos asesores con números separados, agrega ambos números a las cuentas de WhatsApp
  correspondientes y confirma que el token permanente configurado puede enviar desde ambos.
- Una app de Meta con WhatsApp configurado y suscrita al webhook de mensajes (`messages`).
- Backend desplegado en una URL pública con HTTPS y accesible desde internet. `localhost`,
  una IP de red local o la URL de Vite no sirven como callback de Meta.
- Un asesor por cada anuncio/campaña que se quiera asignar automáticamente. Cada persona
  debe tener una cuenta backend con rol `ASESOR`, el correo que se mapeará y
  `whatsappActivo=true`.
- Variables de entorno configuradas en el servidor; nunca pegues tokens ni secretos en el
  chat, en el frontend o en Git.
- Para un despliegue compartido, configura una contraseña de PostgreSQL y un `JWT_SECRET`
  aleatorios, ambos únicos. El backend no debe arrancar en el perfil normal si falta el
  secreto JWT.
- En una base nueva alojada, crea la primera cuenta administrador con
  `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_NAME` y `BOOTSTRAP_ADMIN_PASSWORD` (mínimo 12
  caracteres). Tras iniciar y confirmar esa cuenta, elimina la variable de contraseña de
  bootstrap del entorno. Las cuentas y datos ficticios del catálogo solo se cargan en el
  perfil local.
- Para registrar asesores desde la pantalla de acceso, configura además el código privado
  `ARACA_ADVISOR_INVITE_CODE`. La cuenta pública de registro solo permite crear clientes o
  asesores; las cuentas de gerencia/administración no se crean mediante registro público.

## Probar la aplicación en la red local

En el equipo que ejecuta la aplicación:

1. Inicia el backend con el perfil `local` y el frontend escuchando en el puerto `5173`.
   El frontend detecta automáticamente el nombre/IP del equipo para llamar al backend en
   `:8080`, por lo que todos los dispositivos deben estar en la misma red.
2. Desde el navegador del asesor abre `http://IP-DEL-EQUIPO:5173`. La IP puede cambiar al
   reconectar la red; consulta la dirección IPv4 del adaptador activo.
3. Para verificar la interfaz, el catálogo local incluye cuentas demostrativas:
   - Asesora demo: `asesora.demo@example.invalid` / `asesora-demo-local`
   - Gerencia demo: `gerencia.demo@example.invalid` / `solo-demo-local`
4. Estas cuentas y contraseñas son **solo para la base local de demostración**. No las uses
   en una base compartida ni en producción. Para probar con asesores reales, configura
   `ARACA_ADVISOR_INVITE_CODE` en el backend y registra a cada asesor con su propio correo,
   contraseña y número. Comparte el código de invitación por un canal privado, no en este
   documento.
5. Si los otros dispositivos no abren la página, revisa que estén en la misma red y que el
   Firewall de Windows permita conexiones entrantes privadas a los puertos `5173` y `8080`.

El perfil local persiste datos en un archivo H2 del proyecto; no es una base multiusuario
segura para producción y no vuelve el webhook accesible desde internet. Meta no puede
conectarse a esta dirección LAN.

## Datos que debes pedir a cada asesor

- Nombre completo.
- Correo exacto con el que iniciará sesión en el CRM.
- Confirmación de que su cuenta tiene rol `ASESOR` y WhatsApp habilitado.
- Qué campañas/anuncios debe atender (para mapear cada ID de anuncio a su correo).
- Quién será el suplente si no está disponible.

El número personal del asesor **no es necesario** para esta modalidad. El cliente escribe al
número oficial compartido. Si se quisiera conectar números personales de asesores, sería otra
arquitectura y no es lo que implementa este piloto.

## Configurar Meta

1. En Meta Business Manager, configura la cuenta de WhatsApp Business y el número oficial.
   Completa la verificación y los requisitos comerciales que solicite Meta.
2. En la app de Meta, configura WhatsApp Cloud API y conserva de forma segura:
   - el token de acceso de WhatsApp;
   - el `Phone Number ID` de cada número oficial conectado;
   - el App Secret de la app;
   - un token de verificación propio, largo y aleatorio.
   Para dos asesores, confirma que la app/token tenga permiso de mensajería para ambos números.
3. En **Webhooks**, selecciona `whatsapp_business_account`, indica la URL pública con la ruta
   `/api/v1/whatsapp/webhook` y usa el mismo token de verificación configurado en el backend.
   Suscribe el campo `messages`.
4. Asocia/suscribe la app a la cuenta de WhatsApp Business correspondiente y confirma que
   Meta muestre el webhook como verificado.
5. En la campaña de Meta Ads, usa el objetivo/formato que abre una conversación de WhatsApp
   y selecciona el número oficial conectado. Publica o usa el flujo de prueba de Meta.

## Configurar el backend

Copia `.env.example` a `.env` si ejecutas Docker Compose localmente y completa los valores
sin comillas ni espacios alrededor del `=`:

```dotenv
WHATSAPP_META_TOKEN=token_de_acceso
WHATSAPP_META_APP_SECRET=app_secret_de_meta
WHATSAPP_META_GRAPH_API_VERSION=v22.0
# Opcional: número por defecto para conversaciones antiguas o sin Phone Number ID entrante.
WHATSAPP_META_PHONE_NUMBER_ID=id_del_numero_por_defecto
WHATSAPP_META_VERIFY_TOKEN=un_token_aleatorio_largo
WHATSAPP_ADVISOR_BY_AD_ID=ID_ANUNCIO_1=asesor1@araca.com,ID_ANUNCIO_2=asesor2@araca.com
WHATSAPP_ADVISOR_BY_PHONE_NUMBER_ID=PHONE_NUMBER_ID_1=asesor1@araca.com,PHONE_NUMBER_ID_2=asesor2@araca.com
```

`WHATSAPP_ADVISOR_BY_AD_ID` usa **IDs de anuncios**, no nombres de campañas. En Ads Manager,
copia el ID del anuncio y asígnalo al correo exacto del asesor. Puedes incluir varios pares,
separados por comas. `WHATSAPP_ADVISOR_BY_PHONE_NUMBER_ID` se usa como respaldo para
mensajes que no traen referencia de anuncio. Evita comas o signos `=` en los valores.
Para la configuración de dos números, usa el correo de cada cuenta `ASESOR` y confirma que
cada anuncio abre el número que corresponde al asesor asignado en los dos mapeos.

Reinicia/recrea el backend después de cambiar variables de entorno. Para un despliegue distinto
a Docker Compose, configura las mismas variables en el servicio backend. No uses valores de
ejemplo ni el verify token por defecto en producción.

## Prueba de extremo a extremo

1. Comprueba que cada asesor puede iniciar sesión en el frontend con su cuenta backend.
2. Desde una campaña de prueba o el flujo de prueba de Meta, envía un mensaje al número
   oficial; no basta con escribir directamente al endpoint desde un navegador.
3. Revisa **Conversaciones** con la sesión del asesor al que se mapeó el ID del anuncio.
   Deben aparecer el contacto, el mensaje y, cuando Meta lo envíe, el ID/titular/texto/enlace
   del anuncio.
4. Comprueba que otro asesor no ve esa conversación. Gerencia/administración sí puede verla.
5. Responde desde la bandeja y confirma que el cliente recibe el mensaje en WhatsApp.
6. Prueba también un anuncio sin mapeo de ID: debe asignarse al asesor dueño del número
   receptor; si ese Phone Number ID tampoco está mapeado, cae al reparto entre asesores activos.

Si no aparece el lead, revisa los logs del backend, la suscripción `messages`, la URL HTTPS,
la firma y los IDs de anuncio. Un webhook rechazado por falta de App Secret o por firma
incorrecta debe corregirse en la configuración; no desactives la validación para hacer pasar
la prueba.

## Límites importantes del piloto

- El endpoint de envío manda mensajes de texto. Esta versión no implementa plantillas
  aprobadas ni verifica automáticamente la ventana de atención de WhatsApp; responde durante
  la ventana permitida por Meta y sigue las políticas vigentes de la plataforma.
- La asignación depende de que Meta incluya `referral.source_id` en el mensaje inicial, de que
  el ID esté mapeado y de que el correo corresponda a un asesor habilitado; el Phone Number ID
  receptor funciona como respaldo para asignar.
- Para enviar desde dos números, los dos deben estar autorizados para el mismo token de acceso
  de Meta configurado. La prueba debe confirmar la recepción y la respuesta en cada número.
- Cada asesor autenticado ve en el CRM únicamente los clientes asignados a su cuenta;
  gerencia y administración pueden ver la cartera completa.
- No prueba el flujo real hasta tener número, credenciales, webhook HTTPS público y una
  campaña/número de prueba activos. Un build correcto por sí solo no confirma la conexión.
- El modelo actual identifica clientes por número de teléfono; eventos de Meta sin número
  compatible no se podrán asociar como un lead normal.

## Endpoints del CRM

- Verificación y recepción Meta: `GET/POST /api/v1/whatsapp/webhook`.
- Bandeja autenticada: `GET /api/v1/whatsapp/conversations`.
- Respuesta autenticada: `POST /api/v1/whatsapp/send/{clienteId}` con
  `{ "message": "Hola, ¿en qué puedo ayudarte?" }`.

El detalle técnico de arquitectura está en [`GUIA-DEL-PROYECTO.md`](./GUIA-DEL-PROYECTO.md).
