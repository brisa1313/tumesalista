<?php

namespace App\Http\Controllers;

use App\Models\Horario;
use App\Services\ReglasReserva;
use Illuminate\Http\Request;

/** Horario de atención por día de la semana. */
class HorarioController extends ApiController
{
    public function update(Request $request)
    {
        $d = $request->validate(['dias' => 'required|array|size:7', 'dias.*.dia' => 'required|integer|between:1,7',
            'dias.*.apertura' => ['required', 'regex:/^\d{2}:\d{2}$/'], 'dias.*.cierre' => ['required', 'regex:/^\d{2}:\d{2}$/'],
            'dias.*.abierto' => 'required|boolean']);
        foreach ($d['dias'] as $x) {
            if ($x['abierto'] && ReglasReserva::aMin($x['cierre']) - ReglasReserva::aMin($x['apertura']) < ReglasReserva::DURACION_MIN) {
                return $this->error('Cada día abierto debe tener al menos 90 minutos de atención (dura una reserva).');
            }
        }
        $idr = $this->admin($request)->idrestaurante;
        foreach ($d['dias'] as $x) {
            Horario::updateOrCreate(['idrestaurante' => $idr, 'dia' => $x['dia']],
                ['apertura' => $x['apertura'], 'cierre' => $x['cierre'], 'abierto' => (int) $x['abierto']]);
        }
        $horario = Horario::where('idrestaurante', $idr)->orderBy('dia')->get()
            ->map(fn ($h) => ['dia' => $h->dia, 'apertura' => $h->apertura, 'cierre' => $h->cierre, 'abierto' => (bool) $h->abierto]);
        return $this->ok($horario, 'Horario actualizado. Las reservas ya hechas se mantienen.');
    }
}
