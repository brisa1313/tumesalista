<?php

namespace App\Http\Controllers;

use App\Models\Cliente;
use App\Models\Reserva;
use App\Services\ReglasReserva;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReservaController extends ApiController
{
    /** Listado de clase (se conserva para los ejercicios). */
    public function listado()
    {
        return response()->json(Reserva::sp_listareservas(), 200);
    }

    /** GET /admin/listareservas — el mismo procedimiento, solo con las reservas de su restaurante. */
    public function listadoAdmin(Request $request)
    {
        return response()->json(Reserva::sp_listareservas((int) $this->admin($request)->idrestaurante), 200);
    }

    /** POST /reservas — el comensal reserva sin cuenta (DNI + datos de contacto). */
    public function store(Request $request)
    {
        $d = $request->validate([
            'restauranteId' => 'required|integer|exists:restaurante,idrestaurante', 'mesaId' => 'required|integer',
            'fecha' => 'required|date_format:Y-m-d', 'hora' => ['required', 'regex:/^\d{2}:\d{2}$/'], 'personas' => 'required|integer|min:1|max:20', 'motivo' => 'nullable|string|max:150',
            'dni' => ['required', 'regex:/^\d{8}$/'], 'nombres' => 'required|string|min:2|max:100', 'apellidos' => 'required|string|min:2|max:100',
            'celular' => ['required', 'regex:/^9\d{8}$/'], 'correo' => 'required|email|max:100',
            'garantia' => 'nullable|array', 'garantia.operacion' => ['nullable', 'regex:/^\d{6,12}$/'],
        ], [
            'dni.regex' => 'El DNI tiene 8 dígitos.', 'celular.regex' => 'El celular tiene 9 dígitos y empieza con 9.',
        ]);
        if ($e = ReglasReserva::validarDni($d['dni'], $d['restauranteId'], $d['fecha'])) return $this->error(...$e);
        if ($e = ReglasReserva::validar($d['restauranteId'], $d['mesaId'], $d['fecha'], $d['hora'], $d['personas'])) return $this->error(...$e);
        if ($e = ReglasReserva::validarTamano($d['restauranteId'], $d['mesaId'], $d['personas'])) return $this->error(...$e);
        $garantia = $d['personas'] >= ReglasReserva::PERSONAS_GARANTIA;
        if ($garantia && empty($d['garantia']['operacion'])) {
            return $this->error('Para grupos de ' . ReglasReserva::PERSONAS_GARANTIA . ' o más personas se requiere la garantía por Yape.');
        }

        $reserva = DB::transaction(function () use ($d, $garantia) {
            $cliente = Cliente::updateOrCreate(['dni' => $d['dni']], ['nombres' => trim($d['nombres']), 'apellidos' => trim($d['apellidos']),
                'telefono' => $d['celular'], 'correo' => strtolower($d['correo']), 'fechasistema' => now()->toDateString()]);
            return Reserva::create([
                'idrestaurante' => $d['restauranteId'], 'cliente' => $cliente->idcliente, 'mesa' => $d['mesaId'],
                'fechareserva' => $d['fecha'], 'horainicio' => $d['hora'],
                'horafin' => ReglasReserva::aHora(ReglasReserva::aMin($d['hora']) + ReglasReserva::DURACION_MIN),
                'cantidadpersonas' => $d['personas'], 'motivo' => trim($d['motivo'] ?? ''), 'estado' => 'pendiente', 'fechasistema' => now()->toDateString(),
                'garantia_operacion' => $garantia ? $d['garantia']['operacion'] : null, 'garantia_monto' => $garantia ? ReglasReserva::MONTO_GARANTIA : null,
                'tipopago' => $garantia ? 'Garantía Yape' : 'En el local',
            ]);
        });
        return $this->ok($reserva->load('datosCliente')->aJson(), 'Reserva registrada', 201);
    }

    // ---------- Administrador ----------

    /** GET /admin/reservas?desde=&hasta= — todas las reservas de su restaurante (calendario y reportes). */
    public function index(Request $request)
    {
        $q = Reserva::with('datosCliente')->where('idrestaurante', $this->admin($request)->idrestaurante)
            ->when($request->query('desde'), fn ($q, $v) => $q->where('fechareserva', '>=', $v))
            ->when($request->query('hasta'), fn ($q, $v) => $q->where('fechareserva', '<=', $v))
            ->orderBy('fechareserva')->orderBy('horainicio');
        return response()->json($q->get()->map(fn ($r) => $r->aJson()));
    }

    /** PUT /admin/reservas/{id} — el restaurante cambia fecha, hora, mesa o personas. */
    public function update(Request $request, $id)
    {
        $r = Reserva::find($id);
        if (!$this->esPropio($request, $r)) return $this->error('Reserva no encontrada', 404);
        if (!in_array($r->estado, ['pendiente', 'confirmada'], true)) return $this->error('Solo se pueden modificar reservas pendientes o confirmadas.', 409);
        $d = $request->validate(['mesaId' => 'required|integer', 'fecha' => 'required|date_format:Y-m-d',
            'hora' => ['required', 'regex:/^\d{2}:\d{2}$/'], 'personas' => 'required|integer|min:1|max:20']);
        if ($e = ReglasReserva::validar($r->idrestaurante, $d['mesaId'], $d['fecha'], $d['hora'], $d['personas'], $r->idreserva)) return $this->error(...$e);
        $this->aplicarCambio($r, $d);
        return $this->ok($r->fresh('datosCliente')->aJson(), 'Reserva modificada');
    }

    /** PATCH /admin/reservas/{id}/estado — confirmar, llegó, no asistió, cancelar/liberar. */
    public function estado(Request $request, $id)
    {
        $r = Reserva::find($id);
        if (!$this->esPropio($request, $r)) return $this->error('Reserva no encontrada', 404);
        $d = $request->validate(['estado' => 'required|in:pendiente,confirmada,atendida,cancelada,no_asistio']);
        $r->update(['estado' => $d['estado'], 'estadoreserva' => in_array($d['estado'], Reserva::LIBRES, true) ? 0 : 1]);
        return $this->ok($r->fresh('datosCliente')->aJson(), 'Estado actualizado');
    }

    public function destroy(Request $request, $id)
    {
        $r = Reserva::find($id);
        if (!$this->esPropio($request, $r)) return $this->error('Reserva no encontrada', 404);
        if (!in_array($r->estado, Reserva::LIBRES, true)) return $this->error('Solo se eliminan reservas canceladas o no asistidas.', 409);
        $r->delete();
        return $this->ok(null, 'Reserva eliminada');
    }

    public function aplicarCambio(Reserva $r, array $d): void
    {
        $r->update(['mesa' => $d['mesaId'], 'fechareserva' => $d['fecha'], 'horainicio' => $d['hora'],
            'horafin' => ReglasReserva::aHora(ReglasReserva::aMin($d['hora']) + ReglasReserva::DURACION_MIN),
            'cantidadpersonas' => $d['personas']]);
    }
}
