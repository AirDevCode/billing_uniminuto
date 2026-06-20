# Proyecto de facturacion con JWT

Este proyecto toma como base el esquema de [billing_bd.sql](/Users/isabelrojas/Documents/personal/Uniminuto/store/billing_bd.sql) y construye una app sencilla con:

- Backend en Node.js + Express
- Autenticacion con `jsonwebtoken`
- Lectura directa del dump `billing_bd.sql` para poblar clientes, productos y ventas
- Frontend en HTML, CSS y JavaScript vanilla

## Flujo implementado

1. El cliente inicia sesion con email y password almacenados en la tabla `clients`.
2. El backend genera un JWT y lo devuelve al frontend.
3. El frontend guarda el token y lo envia en las rutas protegidas.
4. El usuario autenticado puede ver productos y crear una factura.
5. Al facturar, la app actualiza en memoria la informacion derivada de `sales`, `sales_detail` y `products`.

## Instalacion

1. Copia `.env.example` a `.env` y define `JWT_SECRET`.
2. Instala dependencias con `npm install`.
3. Ejecuta `npm start`.
4. Abre `http://localhost:3000`.

## Usuario de prueba del dump

- Email: `manu@gmail.com`
- Password: `ManuGi31`

## Nota

La tabla `clients` del dump guarda passwords en texto plano. Para respetar el esquema original, el login compara directamente ese valor. Si quieres, en el siguiente paso puedo ayudarte a conectarlo a MySQL real y migrarlo a passwords hasheadas con `bcrypt`.
