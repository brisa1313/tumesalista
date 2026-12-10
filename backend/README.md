# API tumesalista.pe (Laravel 12 + MySQL)

Backend de la plataforma de reservas. Basado en el proyecto de clase `idatrestaurant2025`
(se mantienen las tablas `cliente`, `mesa`, `platos`, `reserva`, `horario`) y ampliado con
restaurantes, usuarios administradores, bloqueos de mesa, promociones y el CRUD completo de reservas.

## Instalación (XAMPP en Windows)
1. Inicia **Apache** y **MySQL** en XAMPP. En phpMyAdmin crea una base de datos vacía llamada `tumesalista` (cotejamiento `utf8mb4_general_ci`).
2. Copia la carpeta `tumesalista-api` a cualquier lugar (por ejemplo `C:\proyectos`). Abre una terminal dentro de ella.
3. Si no existe la carpeta `vendor`: `composer install`
4. Configura el entorno:
   ```bash
   copy .env.example .env        # en Mac/Linux: cp .env.example .env
   php artisan key:generate
   ```
5. Crea las tablas y los datos de demostración (4 restaurantes, mesas, cartas y ~5 meses de reservas):
   ```bash
   php artisan migrate:fresh --seed
   ```
6. Inicia la API: `php artisan serve` → **http://127.0.0.1:8000/api** (prueba: http://127.0.0.1:8000/api/test)

> ¿Prefieres usarla dentro de `htdocs` como en clase? También funciona: la URL sería
> `http://localhost:8081/tumesalista-api/public/api` y debes poner esa dirección en el `.env` de React.

## Usuarios de restaurante
| Usuario | Contraseña | Restaurante |
|---|---|---|
| admin.nonna | nonna123 | La Nonna Trattoria |
| admin.norteno | norte123 | Sabor Norteño |
| admin.sakura | sakura123 | Sakura Nikkei |
| admin.brasa | brasa123 | Brasa & Leña |

Las contraseñas se guardan cifradas (bcrypt). El login devuelve un **token**; el front lo envía en
`Authorization: Bearer <token>` y en la BD solo se guarda su hash.

## Endpoints
**Públicos (comensal, sin cuenta)**
| Método | Ruta | Uso |
|---|---|---|
| GET | `/restaurantes`, `/restaurantes/{id}` | Restaurantes con mesas y horario |
| GET | `/restaurantes/{id}/platos`, `/restaurantes/{id}/promociones` | Carta y promociones vigentes |
| GET | `/restaurantes/{id}/ocupacion?fecha=` | Turnos, mesas ocupadas y bloqueos del día (sin datos personales) |
| POST | `/reservas` | Crear reserva (DNI, nombres, apellidos, celular, correo) |
| POST | `/mis-reservas` | Ver mis reservas con `{dni, celular}` |
| PUT | `/mis-reservas/{id}` | **Modificar** fecha, hora, mesa o personas (hasta 2 h antes) |
| PATCH | `/mis-reservas/{id}/estado` | Confirmar o cancelar (respuesta al recordatorio) |
| POST | `/login` | Login del restaurante → token |

**Administrador** (`/admin/*`, requieren token; solo datos de su restaurante)
| Método | Ruta | Uso |
|---|---|---|
| GET / PUT / PATCH / DELETE | `/admin/reservas`, `/admin/reservas/{id}`, `/admin/reservas/{id}/estado` | Ver, **modificar**, cambiar estado, eliminar |
| GET / POST / PUT / DELETE | `/admin/mesas`, `/admin/mesas/{id}` | **CRUD de mesas** |
| GET / POST / DELETE | `/admin/bloqueos`, `/admin/bloqueos/{id}` | **Bloquear mesa** por fecha y horas |
| PUT | `/admin/horario` | **Horario de atención** por día |
| POST / PUT / DELETE | `/admin/platos/...` | Carta y precios |
| GET / POST / PUT / DELETE | `/admin/promociones/...` | Promociones |

Las rutas de los ejercicios de clase siguen disponibles en modo lectura: `/listarplatos`, `/clientes`, `/listareservas`.

## Reglas que valida el servidor (`app/Services/ReglasReserva.php`)
- Cada reserva ocupa la mesa **90 min**; no se aceptan cruces en la misma mesa (también al modificar).
- Solo se reserva dentro del **horario** del día (último turno: 90 min antes del cierre) y en fechas futuras.
- La mesa debe estar activa, tener capacidad y **no estar bloqueada** en ese rango.
- No se puede bloquear una mesa, bajarle la capacidad ni darla de baja si tiene reservas futuras que se verían afectadas.
- DNI con **2 inasistencias** en 90 días: bloqueado 30 días. Máximo 3 reservas activas por DNI y 1 por restaurante por día.
- Grupos de 6+ personas: garantía por Yape (n.° de operación).
- El comensal solo modifica hasta **2 h antes**; después, solo el restaurante.
- Límite de peticiones en `/reservas` y `/login` (contra reservas masivas o ataques de contraseña).

## Pruebas automáticas
```bash
php artisan test
```
14 pruebas (PHPUnit) sobre login, permisos por restaurante, cruces, horario, bloqueos, CRUD de mesas,
modificación de reservas y bloqueo por inasistencias. Usan SQLite en memoria: no tocan tu base MySQL.
