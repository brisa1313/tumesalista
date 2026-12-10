<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\BloqueoController;
use App\Http\Controllers\ClienteController;
use App\Http\Controllers\HorarioController;
use App\Http\Controllers\MesaController;
use App\Http\Controllers\MisReservasController;
use App\Http\Controllers\PlatoController;
use App\Http\Controllers\PromocionController;
use App\Http\Controllers\ReservaController;
use App\Http\Controllers\RestauranteController;
use App\Http\Middleware\TokenAdmin;
use Illuminate\Support\Facades\Route;

/*
| API de tumesalista.pe  —  base: http://127.0.0.1:8000/api
| Públicas: las usa el comensal (sin cuenta).
| /admin/*: requieren el token que devuelve /login y solo tocan datos del restaurante del usuario.
*/

Route::get('/test', fn () => 'api funcionando');

// ---------- Públicas (comensal) ----------
Route::get('/restaurantes', [RestauranteController::class, 'index']);
Route::get('/restaurantes/{id}', [RestauranteController::class, 'show']);
Route::get('/restaurantes/{id}/platos', [RestauranteController::class, 'platos']);
Route::get('/restaurantes/{id}/promociones', [RestauranteController::class, 'promociones']);
Route::get('/restaurantes/{id}/ocupacion', [RestauranteController::class, 'ocupacion']); // ?fecha=YYYY-MM-DD
Route::get('/resumen-hoy', [RestauranteController::class, 'resumenHoy']);

Route::post('/reservas', [ReservaController::class, 'store'])->middleware('throttle:20,1'); // límite contra reservas masivas

Route::post('/mis-reservas', [MisReservasController::class, 'index']);                 // { dni, celular }
Route::put('/mis-reservas/{id}', [MisReservasController::class, 'update']);            // modificar (hasta 2 h antes)
Route::patch('/mis-reservas/{id}/estado', [MisReservasController::class, 'estado']);   // confirmar / cancelar

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

// ---------- Administrador del restaurante ----------
Route::middleware(TokenAdmin::class)->prefix('admin')->group(function () {
    Route::get('/yo', [AuthController::class, 'yo']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/reservas', [ReservaController::class, 'index']);
    Route::put('/reservas/{id}', [ReservaController::class, 'update']);
    Route::patch('/reservas/{id}/estado', [ReservaController::class, 'estado']);
    Route::delete('/reservas/{id}', [ReservaController::class, 'destroy']);

    Route::get('/mesas', [MesaController::class, 'index']);
    Route::post('/mesas', [MesaController::class, 'store']);
    Route::put('/mesas/{id}', [MesaController::class, 'update']);
    Route::delete('/mesas/{id}', [MesaController::class, 'destroy']);

    Route::get('/bloqueos', [BloqueoController::class, 'index']);
    Route::post('/bloqueos', [BloqueoController::class, 'store']);
    Route::delete('/bloqueos/{id}', [BloqueoController::class, 'destroy']);

    Route::put('/horario', [HorarioController::class, 'update']);

    Route::post('/platos', [PlatoController::class, 'store']);
    Route::put('/platos/{id}', [PlatoController::class, 'update']);
    Route::delete('/platos/{id}', [PlatoController::class, 'destroy']);

    Route::get('/clientes', [ClienteController::class, 'listarAdmin']);
    Route::post('/clientes', [ClienteController::class, 'store']);
    Route::put('/clientes/{id}', [ClienteController::class, 'update']);
    Route::delete('/clientes/{id}', [ClienteController::class, 'destroy']);
    Route::get('/listareservas', [ReservaController::class, 'listadoAdmin']); // procedimiento almacenado Listareservas

    Route::get('/promociones', [PromocionController::class, 'index']);
    Route::post('/promociones', [PromocionController::class, 'store']);
    Route::put('/promociones/{id}', [PromocionController::class, 'update']);
    Route::delete('/promociones/{id}', [PromocionController::class, 'destroy']);
});

// ---------- Rutas de los ejercicios de clase (solo lectura) ----------
// /listareservas usa el procedimiento almacenado Listareservas (todas las reservas)
Route::get('/listarplatos', [PlatoController::class, 'listado']);
Route::get('/clientes', [ClienteController::class, 'index']);
Route::get('/listareservas', [ReservaController::class, 'listado']);
