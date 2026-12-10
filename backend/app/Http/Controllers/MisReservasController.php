<?php

namespace App\Http\Controllers;

use App\Models\Cliente;
use App\Models\Reserva;
use App\Services\ReglasReserva;
use Illuminate\Http\Request;

/**
 * El comensal no tiene cuenta: se identifica con DNI + celular.
 * Puede ver, reconfirmar, cancelar y MODIFICAR sus reservas (hasta 2 h antes).
 */
class MisReservasController extends ApiController
{
    private function cliente(Request $request): ?Cliente
    {
        $d = $request->validate(['dni' => ['required', 'regex:/^\d{8}$/'], 'celular' => ['required', 'regex:/^9\d{8}$/']]);
        return Cliente::where('dni', $d['dni'])->where('telefono', $d['celular'])->first();
    }

    private function propia(Request $request, $id): ?Reserva
    {
        $c = $this->cliente($request);
        return $c ? Reserva::with('datosCliente')->where('idreserva', $id)->where('cliente', $c->idcliente)->first() : null;
    }

    public function index(Request $request)
    {
        $c = $this->cliente($request);
        if (!$c) return response()->json(['reservas' => [], 'estadoDni' => ['bloqueado' => false, 'faltas' => 0]]);
        $reservas = Reserva::with('datosCliente')->where('cliente', $c->idcliente)->orderByDesc('fechareserva')->orderByDesc('horainicio')->get();
        return response()->json(['reservas' => $reservas->map(fn ($r) => $r->aJson()), 'estadoDni' => ReglasReserva::estadoDni($c->dni)]);
    }

    public function update(Request $request, $id)
    {
        $r = $this->propia($request, $id);
        if (!$r) return $this->error('Reserva no encontrada', 404);
        if (!in_array($r->estado, ['pendiente', 'confirmada'], true)) return $this->error('Esta reserva ya no se puede modificar.', 409);
        if (ReglasReserva::minutosPara(substr((string) $r->fechareserva, 0, 10), $r->horainicio) < ReglasReserva::MIN_ANTES_CAMBIO_CLIENTE) {
            return $this->error('Solo puedes modificar tu reserva hasta 2 horas antes. Comunícate con el restaurante.', 403);
        }
        $d = $request->validate(['mesaId' => 'required|integer', 'fecha' => 'required|date_format:Y-m-d',
            'hora' => ['required', 'regex:/^\d{2}:\d{2}$/'], 'personas' => 'required|integer|min:1|max:20']);
        if ($d['personas'] >= ReglasReserva::PERSONAS_GARANTIA && !$r->garantia_operacion) {
            return $this->error('Para 6 o más personas se requiere garantía: haz una nueva reserva o llama al restaurante.', 409);
        }
        if ($e = ReglasReserva::validarDni($r->datosCliente->dni, $r->idrestaurante, $d['fecha'], $r->idreserva)) return $this->error(...$e);
        if ($e = ReglasReserva::validar($r->idrestaurante, $d['mesaId'], $d['fecha'], $d['hora'], $d['personas'], $r->idreserva)) return $this->error(...$e);
        if ($e = ReglasReserva::validarTamano($r->idrestaurante, $d['mesaId'], $d['personas'])) return $this->error(...$e);
        (new ReservaController())->aplicarCambio($r, $d);
        $r->update(['estado' => 'pendiente']); // el cambio se vuelve a reconfirmar con el recordatorio
        return $this->ok($r->fresh('datosCliente')->aJson(), 'Reserva modificada');
    }

    /** Responder al recordatorio: confirmada o cancelada. */
    public function estado(Request $request, $id)
    {
        $r = $this->propia($request, $id);
        if (!$r) return $this->error('Reserva no encontrada', 404);
        $d = $request->validate(['estado' => 'required|in:confirmada,cancelada']);
        if (!in_array($r->estado, ['pendiente', 'confirmada'], true)) return $this->error('Esta reserva ya no se puede cambiar.', 409);
        $r->update(['estado' => $d['estado'], 'estadoreserva' => $d['estado'] === 'cancelada' ? 0 : 1]);
        return $this->ok($r->fresh('datosCliente')->aJson(), $d['estado'] === 'confirmada' ? 'Asistencia confirmada' : 'Reserva cancelada');
    }
}
