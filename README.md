# tumesalista.pe

Plataforma de reservas de mesas para varios restaurantes. Proyecto final del curso **Desarrollo de Interfaces 2 (IDAT)**.
## Integrantes

| Nombre | GitHub |
|---|---|
| Brisaida Uceda | [@brisa1313](https://github.com/brisa1313) |
| Jhonatan Morzán | [@ross0311](https://github.com/ross0311) |

| Carpeta | Qué contiene |
|---|---|
| `frontend/` | App en React 18 (Create React App) con Redux Toolkit, Context + useReducer, React Router, Jest y Testing Library |
| `backend/` | API REST en Laravel 12 (basada en la API del curso `idatrestaurant2025`) con MySQL |
| `.github/workflows/ci.yml` | Integración continua con GitHub Actions: pruebas y build en cada push |

## Qué hace

**Comensal (sin cuenta):** elige restaurante, ve carta, precios y promociones, reserva fecha, hora y mesa en un plano,
deja DNI, nombres, apellidos, celular y correo, confirma por un recordatorio de WhatsApp (simulado) y en **Mis reservas**
(DNI + celular) puede **modificar** su reserva hasta 2 horas antes o cancelarla.

**Restaurante (usuario propio):** panel con
- **Reservas:** calendario, KPIs, actualización en tiempo real cada 15 s, **editar reserva** (fecha, hora, mesa, personas) validando cruces, confirmar, liberar mesa sin respuesta, marcar llegada o inasistencia.
- **Mesas y horario:** CRUD de mesas, **bloqueo de mesa por fecha y hora**, **horario de atención** por día.
- **Carta y precios**, **Promociones** y **Reportes** (días y horas pico, tipo de mesa, asistencia, fechas con más reservas, inasistencias).

Reglas contra reservas falsas: recordatorio 2 h antes, 15 min de tolerancia, 2 inasistencias en 90 días bloquean el DNI 30 días,
máximo 3 reservas activas por DNI y 1 por restaurante por día, garantía Yape de S/ 20 para 6 o más personas.

## Cómo cumple la rúbrica final

| Criterio | Dónde se ve |
|---|---|
| 1. Diseños de interacción avanzada (Figma) | Prototipo completo (pantallas 01–22) con componentes interactivos: botón, mesa, horario e interruptor con hover, clic y Smart Animate |
| 2. Prueba de usabilidad y optimización | Guía de pruebas con tareas C1–C5 y A1–A5, SUS y resultados. React.memo, useMemo, useCallback y React.lazy; el pie de página muestra el tiempo de cada respuesta de la API |
| 3. Entorno y componentes en React | `frontend/src`: `Components/` (layout, paginas, reserva, carta, admin, ui), `store/` (Redux), `context/` (Context + useReducer), `hooks/`, `api/`, `utils/` |
| 4. Interfaces dinámicas y consumo de APIs | Panel: CRUD de **mesas**, **platos**, **promociones** y **reservas**; bloqueos y horario. Vista del cliente: restaurantes, carta, precios y promociones traídos de la API |
| 5. Pruebas y validación de datos | Ningún formulario guarda campos vacíos o con solo espacios; no se repiten mesas, platos, promociones ni bloqueos (sin importar mayúsculas), ni dos reservas en la misma mesa y hora. Se valida en React y otra vez en Laravel, con mensajes en español. Pruebas: `src/__tests__/validaciones.test.jsx` y `backend/tests/Feature/ValidacionesTest.php` |

## Ejecutar en local

### 1. API (Laravel + XAMPP)
```bash
cd backend
composer install
cp .env.example .env        # DB_DATABASE=tumesalista, usuario root sin clave (XAMPP)
php artisan key:generate
# crear la base "tumesalista" en phpMyAdmin
php artisan migrate:fresh --seed
php artisan serve           # http://127.0.0.1:8000/api
```
Usuarios: `admin.nonna / nonna123`, `admin.norteno / norte123`, `admin.sakura / sakura123`, `admin.brasa / brasa123`.
Más detalles en `backend/README.md`.

### 2. Frontend
```bash
cd frontend
npm install
npm start                   # http://localhost:3000
```
`frontend/.env.development` define `REACT_APP_API_URL`. Con `REACT_APP_MODO=auto`, si la API no responde en 2,5 s la app
usa el **modo demostración**: un servidor simulado en el navegador con las mismas rutas, reglas y mensajes que Laravel.

## Pruebas
```bash
cd frontend && npm run test:ci   # Jest + Testing Library
cd backend  && php artisan test  # PHPUnit
```

## Publicar en Vercel
1. Subir este repositorio a GitHub.
2. En Vercel: *Add New → Project*, elegir el repositorio y en **Root Directory** poner `frontend`.
3. Vercel lee `frontend/vercel.json` y `.env.production` (`REACT_APP_MODO=demo`), así que la versión publicada funciona sin la API local.
4. Cada push a `main` vuelve a publicar; GitHub Actions corre las pruebas antes.
