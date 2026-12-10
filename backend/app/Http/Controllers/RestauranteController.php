<?php

namespace App\Http\Controllers;

use App\Models\Horario;
use App\Models\Mesa;
use App\Models\Plato;
use App\Models\Promocion;
use App\Models\Reserva;
use App\Models\Restaurante;
use App\Models\BloqueoMesa;
use App\Services\ReglasReserva;
use Illuminate\Http\Request;

/** Rutas públicas para el comensal (no devuelven datos personales). */
class RestauranteController extends ApiController
{
    public static function restauranteJson(Restaurante $r): array
    {
        return [
            'id' => $r->idrestaurante, 'slug' => $r->slug, 'nombre' => $r->nombre, 'tipo' => $r->tipo, 'distrito' => $r->distrito,
            'descripcion' => $r->descripcion, 'direccion' => $r->direccion, 'telefono' => $r->telefono, 'whatsapp' => $r->whatsapp,
            'correo' => $r->correo, 'redes' => $r->redes, 'color' => $r->color,
            'horario' => $r->horarios->map(fn ($h) => ['dia' => $h->dia, 'apertura' => $h->apertura, 'cierre' => $h->cierre, 'abierto' => (bool) $h->abierto])->values(),
            'mesas' => $r->mesas->where('estadogeneral', 1)->values()->map(fn ($m) => MesaController::mesaJson($m)),
        ];
    }

    public function index()
    {
        return response()->json(Restaurante::with(['horarios', 'mesas'])->where('estado', 1)->get()->map(fn ($r) => self::restauranteJson($r)));
    }

    public function show($id)
    {
        $r = Restaurante::with(['horarios', 'mesas'])->find($id);
        return $r ? response()->json(self::restauranteJson($r)) : $this->error('Restaurante no encontrado', 404);
    }

    public function platos($id)
    {
        return response()->json(Plato::where('idrestaurante', $id)->orderBy('idplato')->get()->map(fn ($p) => PlatoController::platoJson($p)));
    }

    public function promociones($id)
    {
        $hoy = ReglasReserva::momentoActual()->toDateString();
        return response()->json(Promocion::where('idrestaurante', $id)->where('activa', 1)->where('hasta', '>=', $hoy)->get()->map(fn ($p) => PromocionController::promoJson($p)));
    }

    /**
     * Ocupación de un día SIN datos personales: qué mesas están tomadas a qué hora y qué bloqueos hay.
     * El front la usa para pintar horarios y mesas disponibles.
     */
    public function ocupacion(Request $request, $id)
    {
        $fecha = $request->query('fecha', ReglasReserva::momentoActual()->toDateString());
        $reservas = Reserva::where('idrestaurante', $id)->where('fechareserva', $fecha)->whereNotIn('estado', Reserva::LIBRES)
            ->get(['idreserva', 'mesa', 'horainicio']);
        $mesas = Mesa::where('idrestaurante', $id)->pluck('idmesa');
        $bloqueos = BloqueoMesa::whereIn('idmesa', $mesas)->where('fecha', $fecha)->get();
        return response()->json([
            'fecha' => $fecha,
            'turnos' => ReglasReserva::turnos((int) $id, $fecha),
            'ocupadas' => $reservas->map(fn ($r) => ['id' => $r->idreserva, 'mesaId' => $r->mesa, 'hora' => $r->horainicio])->values(),
            'bloqueos' => $bloqueos->map(fn ($b) => BloqueoController::bloqueoJson($b))->values(),
        ]);
    }

    /** Conteo de reservas activas de hoy por restaurante (para las tarjetas del comensal). */
    public function resumenHoy()
    {
        $hoy = ReglasReserva::momentoActual()->toDateString();
        return response()->json(Reserva::where('fechareserva', $hoy)->whereNotIn('estado', Reserva::LIBRES)
            ->selectRaw('idrestaurante, count(*) as total')->groupBy('idrestaurante')->pluck('total', 'idrestaurante'));
    }
}
