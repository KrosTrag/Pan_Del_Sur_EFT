# Pan del Sur — Evaluación Final Transversal

Pan del Sur es una aplicación web que reúne una tienda para clientes y un panel de administración para la panadería. Desde la tienda se puede consultar el catálogo, armar un carrito y confirmar una compra. Desde el panel se pueden administrar usuarios, productos y categorías, registrar devoluciones con reposición de stock y consultar las ventas de un período.

**Asignatura:** Desarrollo Fullstack II (DSY1104)  
**Integrantes:** Alejandrina Farias y Anthony Romero  
**Modalidad:** ejecución local

## Qué puedes hacer en la página

Al iniciar sesión, el menú muestra las opciones correspondientes al rol de la cuenta.

| Rol | Funciones |
|---|---|
| **Cliente** | Consultar productos, precios y stock. Agregar productos al carrito, ajustar cantidades y confirmar la compra. La aplicación informa el número y el total de la boleta. |
| **Vendedor** | Consultar el catálogo y ver el detalle de las órdenes, incluidos sus productos, cantidades y totales. |
| **Administrador** | Crear, consultar, editar y eliminar usuarios, categorías y productos. Gestionar boletas, registrar devoluciones por línea y consultar el reporte de ventas. |

El proyecto también conserva los módulos de **órdenes de producción, ingredientes, control de calidad y trazabilidad**. Esos módulos guardan sus datos en el navegador. Los usuarios, las sesiones, las categorías, los productos, las boletas y sus detalles se gestionan mediante los servicios conectados a MySQL.

## Cómo se comunica la aplicación

```text
React y Vite (:5173)
  └── Gateway (:8080)
      ├── Identidad (:8081)   ── MySQL
      └── Operaciones (:8082) ── MySQL
```

| Carpeta | Tecnología y responsabilidad |
|---|---|
| [`frontend/`](frontend/) | React y Vite. Contiene las pantallas, los formularios y el cliente HTTP de la aplicación. |
| [`gateway/`](gateway/) | Spring Cloud Gateway. Recibe las solicitudes del frontend y dirige cada una al servicio correspondiente. |
| [`identidad-service/`](identidad-service/) | Spring Boot. Gestiona usuarios, inicio y renovación de sesión, y emisión de JWT. |
| [`pan-del-sur-backend/`](pan-del-sur-backend/) | Spring Boot. Gestiona catálogo, boletas, compras, devoluciones y reportes. Aquí se encuentran los scripts SQL. |

Vite redirige las solicitudes de la API al Gateway durante la ejecución local. El Gateway expone **alias públicos** y los traduce a las rutas internas. Por ejemplo:

| Solicitud pública | Ruta interna | Servicio |
|---|---|---|
| `POST /api/v1/sesion/login` | `POST /api/v1/auth/login` | Identidad |
| `GET /api/v1/administracion/usuarios` | `GET /api/v1/usuarios` | Identidad |
| `GET /api/v1/catalogo/productos` | `GET /api/v1/productos` | Operaciones |
| `GET /api/v1/catalogo/categorias` | `GET /api/v1/categorias` | Operaciones |
| `GET /api/v1/ventas/ordenes` | `GET /api/v1/boletas` | Operaciones |

La autenticación usa JWT. Los servicios verifican los permisos según el rol. Como parte de la evaluación, se comprobó que un Cliente autenticado recibe **HTTP 403** al intentar consultar el listado de Usuarios mediante el Gateway.

## Requisitos para ejecutar el proyecto

- **JDK 21**, con `JAVA_HOME` configurado.
- **Node.js 24 y npm**.
- **MySQL Server 8.4**, activo en `localhost:3306`.
- **PowerShell** para los comandos de esta guía. Puedes usar MySQL Workbench para ejecutar los scripts SQL.
- **Git**, si prefieres clonar el repositorio.

```powershell
git clone https://github.com/KrosTrag/Pan_Del_Sur_EFT.git
Set-Location .\Pan_Del_Sur_EFT
```

### 1. Preparar la base de datos

Para una instalación nueva, conéctate a MySQL con una cuenta administradora y ejecuta los scripts en este orden:

1. [`01_crear_base.sql`](pan-del-sur-backend/sql/01_crear_base.sql). Crea la base `pan_del_sur` y concede permisos a `pan_del_sur_app`. Antes de ejecutarlo, reemplaza `CAMBIA_ESTA_CONTRASENA_ANTES_DE_EJECUTAR` en una **copia local** por la contraseña que asignarás a la cuenta. Si la cuenta ya existe, el script conserva su contraseña actual.
2. [`02_esquema_y_datos.sql`](pan-del-sur-backend/sql/02_esquema_y_datos.sql). Selecciona primero `pan_del_sur` como esquema activo en Workbench y luego ejecuta el archivo completo. Si estás trabajando en una pestaña SQL, puedes ejecutar `USE pan_del_sur;` en esa misma pestaña antes del script.

La carga inicial deja **6 tablas, 2 categorías, 6 productos, 3 cuentas demo y 0 boletas**. Mantén fuera del repositorio la copia que contiene la contraseña real de MySQL.

### 2. Arrancar Identidad, Operaciones y Gateway

Abre PowerShell en la raíz del repositorio. Verifica que `"$env:JAVA_HOME"` apunte a tu JDK 21 y que `java -version` muestre Java 21. Luego ejecuta el bloque completo:

```powershell
$raiz = (Get-Location).Path

$claveDb = Read-Host 'Contraseña MySQL de pan_del_sur_app' -AsSecureString
$env:PAN_DEL_SUR_DB_PASSWORD = [System.Net.NetworkCredential]::new('', $claveDb).Password
Remove-Variable claveDb

$bytesJwt = New-Object byte[] 32
$generadorJwt = [System.Security.Cryptography.RandomNumberGenerator]::Create()

try {
    $generadorJwt.GetBytes($bytesJwt)
    $env:PAN_DEL_SUR_JWT_SECRET = [Convert]::ToBase64String($bytesJwt)
} finally {
    $generadorJwt.Dispose()
    Remove-Variable bytesJwt, generadorJwt
}

Start-Process powershell.exe -WorkingDirectory "$raiz\identidad-service" `
    -ArgumentList '-NoExit', '-Command', '.\mvnw.cmd spring-boot:run'

Start-Process powershell.exe -WorkingDirectory "$raiz\pan-del-sur-backend" `
    -ArgumentList '-NoExit', '-Command', '.\mvnw.cmd spring-boot:run'

Start-Process powershell.exe -WorkingDirectory "$raiz\gateway" `
    -ArgumentList '-NoExit', '-Command', '.\mvnw.cmd spring-boot:run'
```

El bloque abre una ventana para cada servicio. Identidad y Operaciones heredan la contraseña de MySQL y el **mismo secreto JWT**. Espera a que estén activos en los puertos **8081**, **8082** y **8080** antes de abrir la página.

### 3. Arrancar el frontend

Abre otra terminal en la raíz del repositorio y ejecuta:

```powershell
Set-Location .\frontend
npm.cmd ci
npm.cmd run dev -- --port 5173 --strictPort
```

Abre **[Pan del Sur](http://127.0.0.1:5173)** en el navegador. Mantén abiertas las cuatro terminales durante la demostración. Para detener un servicio, pulsa `Ctrl+C` en su terminal.

## Cuentas de demostración

Estas cuentas se crean con la carga inicial y sirven para probar cada rol en una instalación local.

| Rol | Correo | Contraseña demo |
|---|---|---|
| Administrador | `pandelsur.admin.demo@duoc.cl` | `PanDemoAdmin2026!` |
| Vendedor | `pandelsur.vendedor.demo@profesor.duoc.cl` | `PanDemoVentas2026!` |
| Cliente | `pandelsur.cliente.demo@gmail.com` | `PanDemoCliente2026!` |

## Recorrido de demostración

1. Ingresa como **Cliente**, abre **Tienda**, agrega un producto al carrito y confirma la compra. La página muestra el número de boleta y el total.
2. Ingresa como **Administrador**, abre **Boletas** y selecciona **Editar detalles** en la boleta creada. Indica la cantidad en la línea del producto y pulsa **Registrar devolución**.
3. Comprueba el stock en **Tienda**. Luego, en **Reportes → Reporte de ventas**, consulta el período que incluye la compra y la devolución.

En la prueba del **7 de diciembre de 2026**, la **boleta #8** registró dos panes amasados a $1.500 cada uno. Se devolvió una unidad y el stock subió de 2.498 a 2.499. El reporte del día mostró **$3.000 brutos**, **$1.500 en devoluciones** y **$1.500 netos**.

## Documentos de la entrega

| Documento | Qué contiene y cuándo consultarlo |
|---|---|
| `ERS_Pan_del_Sur_EFT.docx` | Especificación de requisitos del software. Define el alcance, los roles, los requisitos y los criterios de verificación. Sirve para revisar qué pide y qué cubre el proyecto. |
| `Manual_de_Usuario_Pan_del_Sur_EFT.docx` | Guía de instalación y uso con capturas. Explica cómo preparar MySQL, arrancar los servicios, ingresar con las cuentas demo y usar las pantallas por rol. |
| `Cobertura_Testing_Pan_del_Sur_EFT.docx` | Resultados de las pruebas automatizadas y manuales. Incluye cobertura del frontend, ejecución de pruebas del backend, instalación en una base de prueba, accesos demo y flujos verificados. |
| `Documentacion_APIs_e_Integracion_Pan_del_Sur_EFT.docx` | Arquitectura e integración entre frontend, Gateway, Identidad y Operaciones. Incluye evidencia de compra, devolución, reposición de stock, reporte, CRUD y control de acceso. |
| `Documentacion_APIs_Pan_del_Sur_EFT.xlsx` | Catálogo de endpoints. Detalla los métodos HTTP, alias públicos, rutas internas, roles, parámetros, respuestas y evidencias Swagger. |

## Pruebas

Ejecuta cada comando desde la carpeta correspondiente.

| Carpeta | Comando | Resultado registrado |
|---|---|---|
| `frontend/` | `npm.cmd test` | **27 pruebas aprobadas** con Jasmine y Karma. Cobertura de líneas de **72,69 %**. |
| `pan-del-sur-backend/` | `.\mvnw.cmd clean test` | **7 pruebas aprobadas**. |
| `identidad-service/` | `.\mvnw.cmd test` | **1 prueba aprobada** de carga del contexto. |

Las pruebas de arranque automatizadas del backend usan H2 en memoria. En una comprobación aparte con MySQL, se importaron el esquema y los datos en `pan_del_sur_prueba`, se inició Identidad y Operaciones con `ddl-auto=validate` y se verificaron los tres accesos demo.

También se verificó el CRUD de **Usuarios** y **Categorías** desde React con **GET 200**, **POST 201**, **PUT 200** y **DELETE 204**.
