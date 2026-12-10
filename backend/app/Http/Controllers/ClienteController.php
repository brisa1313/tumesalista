<?php

namespace App\Http\Controllers;

use App\Models\Cliente;
use App\Models\Reserva;
use Illuminate\Http\Request;

/**
 * Clientes (comensales). Se registran solos al reservar (por DNI) y el restaurante también puede
 * registrarlos, listarlos, modificar sus datos de contacto y eliminarlos desde su panel.
 */
class ClienteController extends ApiController
{
    /** GET /clientes — listado de clase. */
    public function index()
    {
        return response()->json(Cliente::all(), 200);
    }

    // ---------- Administrador ----------

    /** Clientes que el restaurante puede ver: los que reservaron en él o los que registró desde su panel. */
    private function visibles(int $idr)
    {
        return Cliente::where(fn ($q) => $q->where('idrestaurante', $idr)
            ->orWhereIn('idcliente', Reserva::where('idrestaurante', $idr)->select('cliente')));
    }

    /** Reservas, inasistencias y última fecha de cada cliente en este restaurante (una sola consulta agrupada). */
    private function resumen(int $idr, ?int $idcliente = null)
    {
        return Reserva::where('idrestaurante', $idr)->when($idcliente, fn ($q) => $q->where('cliente', $idcliente))
            ->selectRaw("cliente, COUNT(*) AS n, SUM(CASE WHEN estado = 'no_asistio' THEN 1 ELSE 0 END) AS faltas, MAX(fechareserva) AS ultima")
            ->groupBy('cliente')->get()->keyBy('cliente');
    }

    private function clienteJson(Cliente $c, $resumen): array
    {
        $r = $resumen->get($c->idcliente);
        return ['id' => $c->idcliente, 'dni' => $c->dni, 'nombres' => $c->nombres, 'apellidos' => $c->apellidos, 'celular' => $c->telefono, 'correo' => $c->correo,
            'registrado' => substr((string) $c->fechasistema, 0, 10), 'reservas' => (int) ($r->n ?? 0), 'inasistencias' => (int) ($r->faltas ?? 0),
            'ultima' => $r ? substr((string) $r->ultima, 0, 10) : null];
    }

    public function listarAdmin(Request $request)
    {
        $idr = (int) $this->admin($request)->idrestaurante;
        $resumen = $this->resumen($idr);
        return response()->json($this->visibles($idr)->orderBy('apellidos')->orderBy('nombres')->get()->map(fn ($c) => $this->clienteJson($c, $resumen)));
    }

    private function validar(Request $request, ?int $ignorar = null): array
    {
        $d = $request->validate([
            'dni' => ['required', 'regex:/^\d{8}$/', 'unique:cliente,dni' . ($ignorar ? ",$ignorar,idcliente" : '')],
            'nombres' => 'required|string|min:2|max:100', 'apellidos' => 'required|string|min:2|max:100',
            'celular' => ['required', 'regex:/^9\d{8}$/'], 'correo' => 'required|email|max:100',
        ], [
            'dni.regex' => 'El DNI tiene 8 dígitos.', 'dni.unique' => 'Ya existe un cliente con ese DNI.',
            'celular.regex' => 'El celular tiene 9 dígitos y empieza con 9.',
        ]);
        return ['dni' => $d['dni'], 'nombres' => trim($d['nombres']), 'apellidos' => trim($d['apellidos']), 'telefono' => $d['celular'], 'correo' => strtolower(trim($d['correo']))];
    }

    /** POST /admin/clientes */
    public function store(Request $request)
    {
        $idr = (int) $this->admin($request)->idrestaurante;
        $c = Cliente::create($this->validar($request) + ['fechasistema' => now()->toDateString(), 'idrestaurante' => $idr]);
        return $this->ok($this->clienteJson($c, $this->resumen($idr, $c->idcliente)), 'Cliente registrado', 201);
    }

    /** PUT /admin/clientes/{id} */
    public function update(Request $request, $id)
    {
        $idr = (int) $this->admin($request)->idrestaurante;
        $c = $this->visibles($idr)->find($id);
        if (!$c) return $this->error('Cliente no encontrado', 404);
        $c->update($this->validar($request, $c->idcliente));
        return $this->ok($this->clienteJson($c->fresh(), $this->resumen($idr, $c->idcliente)), 'Cliente actualizado');
    }

    /** DELETE /admin/clientes/{id} — solo si no tiene reservas (no se pierde el historial). */
    public function destroy(Request $request, $id)
    {
        $c = $this->visibles((int) $this->admin($request)->idrestaurante)->find($id);
        if (!$c) return $this->error('Cliente no encontrado', 404);
        $n = Reserva::where('cliente', $c->idcliente)->count();
        if ($n) return $this->error("No se puede eliminar: el cliente tiene $n " . ($n === 1 ? 'reserva registrada' : 'reservas registradas') . '. Puedes modificar sus datos.');
        $c->delete();
        return $this->ok(null, 'Cliente eliminado');
    }
}
