<?php

namespace App\Http\Controllers;

use App\Models\BloqueoMesa;
use App\Models\Mesa;
use App\Models\Reserva;
use App\Services\ReglasReserva;
use Illuminate\Http\Request;

/** Bloqueo de mesas por fecha y rango de horas (mantenimiento, evento privado...). */
class BloqueoController extends ApiController
{
    public static function bloqueoJson(BloqueoMesa $b): array
    {
        return ['id' => $b->idbloqueo, 'mesaId' => $b->idmesa, 'fecha' => substr((string) $b->fecha, 0, 10),
            'desde' => $b->horainicio, 'hasta' => $b->horafin, 'motivo' => $b->motivo];
    }

    public function index(Request $request)
    {
        $mesas = Mesa::where('idrestaurante', $this->admin($request)->idrestaurante)->pluck('idmesa');
        return response()->json(BloqueoMesa::whereIn('idmesa', $mesas)->where('fecha', '>=', ReglasReserva::momentoActual()->toDateString())
            ->orderBy('fecha')->orderBy('horainicio')->get()->map(fn ($b) => self::bloqueoJson($b)));
    }

    public function store(Request $request)
    {
        $d = $request->validate(['mesaId' => 'required|integer', 'fecha' => 'required|date_format:Y-m-d',
            'desde' => ['required', 'regex:/^\d{2}:\d{2}$/'], 'hasta' => ['required', 'regex:/^\d{2}:\d{2}$/'], 'motivo' => 'required|string|max:150']);
        $mesa = Mesa::find($d['mesaId']);
        if (!$this->esPropio($request, $mesa)) return $this->error('Mesa no encontrada', 404);
        if ($d['fecha'] < ReglasReserva::momentoActual()->toDateString()) return $this->error('La fecha ya pasó.');
        if (ReglasReserva::aMin($d['hasta']) <= ReglasReserva::aMin($d['desde'])) return $this->error('La hora final debe ser mayor que la inicial.');

        $ini = ReglasReserva::aMin($d['desde']);
        $fin = ReglasReserva::aMin($d['hasta']);
        // Unicidad: la mesa no puede tener dos bloqueos que se crucen el mismo día
        $repetido = BloqueoMesa::where('idmesa', $mesa->idmesa)->where('fecha', $d['fecha'])->get()
            ->first(fn ($b) => ReglasReserva::aMin(substr($b->horainicio, 0, 5)) < $fin && $ini < ReglasReserva::aMin(substr($b->horafin, 0, 5)));
        if ($repetido) {
            return $this->error('Esa mesa ya está bloqueada de ' . substr($repetido->horainicio, 0, 5) . ' a ' . substr($repetido->horafin, 0, 5) . ' ese día.', 422);
        }
        // Si hay reservas en ese rango, se avisa para que el restaurante las mueva primero
        $choques = ReglasReserva::reservasActivas($mesa->idmesa, $d['fecha'])
            ->filter(fn ($r) => ReglasReserva::aMin($r->horainicio) < $fin && $ini < ReglasReserva::aMin($r->horainicio) + ReglasReserva::DURACION_MIN);
        if ($choques->count()) {
            return $this->error("Hay {$choques->count()} reserva(s) en ese horario ({$choques->pluck('horainicio')->join(', ')}). Muévelas a otra mesa antes de bloquear.", 409,
                ['reservas' => $choques->pluck('idreserva')]);
        }
        $b = BloqueoMesa::create(['idmesa' => $mesa->idmesa, 'fecha' => $d['fecha'], 'horainicio' => $d['desde'], 'horafin' => $d['hasta'], 'motivo' => $d['motivo']]);
        return $this->ok(self::bloqueoJson($b), 'Mesa bloqueada', 201);
    }

    public function destroy(Request $request, $id)
    {
        $b = BloqueoMesa::with('mesa')->find($id);
        if (!$b || !$this->esPropio($request, $b->mesa)) return $this->error('Bloqueo no encontrado', 404);
        $b->delete();
        return $this->ok(null, 'Bloqueo eliminado');
    }
}
