# Pan del Sur · Frontend EVA 3

Aplicación React con Vite, React Router y Bootstrap. Integra el catálogo,
los usuarios y las ventas con la API de Spring Boot.

## Ejecutar en Windows

1. Instala Node.js y npm si todavía no están disponibles.
2. Arranca el backend en el puerto `8080` siguiendo su README.
3. Abre PowerShell en esta carpeta, donde está `package.json`.
4. Instala las dependencias y arranca Vite:

   ```powershell
   npm.cmd ci
   npm.cmd run dev
   ```

5. Abre http://127.0.0.1:5173/ e inicia sesión con una cuenta demo y la
   contraseña configurada al instalar el backend.

El proxy de `vite.config.js` reenvía las peticiones `/api` desde Vite
al backend local en `127.0.0.1:8080`.

## Navegación por rol

- Administrador: tienda, categorías, productos e ingredientes, usuarios,
  boletas y módulos internos de producción.
- Vendedor: consulta de productos y órdenes de venta.
- Cliente: tienda y cotizador.

## Compilar

Desde esta carpeta, ejecuta:

```powershell
npm.cmd run build
```

La compilación se genera en `dist/`.