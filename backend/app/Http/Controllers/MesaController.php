<?php

namespace App\Http\Controllers;

use App\Models\Mesa;
use App\Models\Reserva;
use App\Services\ReglasReserva;
use Illuminate\Http\Request;

/** CRUD de mesas del restaurante del administrador. */
class MesaController extends ApiController
{
    public static function mesaJson(Mesa $m): array
    {
        return ['id' => $m->idmesa, 'nombre' => $m->nombremessa, 'capacidad' => $m->cantidadsillas, 'zona' => $m->ubicacionmesa,
            'descripcion' => $m->descripcionmesa, 'codigo' => $m->codigoinventario, 'activa' => (bool) $m->estadogeneral];
    }

    private function reglas(): array
    {
        return ['nombre' => 'required|string|max:30', 'capacidad' => 'required|integer|min:1|max:20',
            'zona' => 'required|string|max:100', 'descripcion' => 'nullable|string|max:150'];
    }

    public function index(Request $request)
    {
        return response()->json(Mesa::where('idrestaurante', $this->admin($request)->idrestaurante)->orderBy('idmesa')->get()->map(fn ($m) => self::mesaJson($m)));
    }

    public function store(Request $request)
    {
        $d = $request->validate($this->reglas());
        $idr = $this->admin($request)->idrestaurante;
        if (Mesa::where('idrestaurante', $idr)->whereRaw('LOWER(TRIM(nombremessa)) = ?', [mb_strtolower(trim($d['nombre']))])->exists()) {
            return $this->error('Ya existe una mesa con ese nombre.', 422, ['nombre' => ['Ya existe una mesa con ese nombre.']]);
        }
        $mesa = Mesa::create(['idrestaurante' => $idr, 'nombremessa' => $d['nombre'], 'cantidadsillas' => $d['capacidad'],
            'ubicacionmesa' => $d['zona'], 'descripcionmesa' => $d['descripcion'] ?? '',
            'codigoinventario' => 'R' . $idr . '-' . now()->format('ymdHis'), 'fecharegistro' => now()->toDateString(),
            'usuario' => $this->admin($request)->idusuario]);
        return $this->ok(self::mesaJson($mesa), 'Mesa registrada correctamente', 201);
    }

    /** Reservas futuras activas de una mesa (para no dejarlas huérfanas). */
    private function futuras(Mesa $mesa)
    {
        return Reserva::where('mesa', $mesa->idmesa)->where('fechareserva', '>=', ReglasReserva::momentoActual()->toDateString())
            ->whereIn('estado', ['pendiente', 'confirmada'])->get();
    }

    public function update(Request $request, $id)
    {
        $mesa = Mesa::find($id);
        if (!$this->esPropio($request, $mesa)) return $this->error('Mesa no encontrada', 404);
        $d = $request->validate($this->reglas() + ['activa' => 'sometimes|boolean']);
        if (Mesa::where('idrestaurante', $mesa->idrestaurante)->whereRaw('LOWER(TRIM(nombremessa)) = ?', [mb_strtolower(trim($d['nombre']))])->where('idmesa', '!=', $mesa->idmesa)->exists()) {
            return $this->error('Ya existe una mesa con ese nombre.', 422, ['nombre' => ['Ya existe una mesa con ese nombre.']]);
        }
        $grandes = $this->futuras($mesa)->filter(fn ($r) => $r->cantidadpersonas > $d['capacidad']);
        if ($grandes->count()) {
            return $this->error("No puedes bajar la capacidad: hay {$grandes->count()} reserva(s) futura(s) de más de {$d['capacidad']} personas en esta mesa. Muévelas primero.", 409);
        }
        if (array_key_exists('activa', $d) && !$d['activa'] && $this->futuras($mesa)->count()) {
            return $this->error('La mesa tiene reservas futuras. Muévelas o cancélalas antes de desactivarla.', 409);
        }
        $mesa->update(['nombremessa' => $d['nombre'], 'cantidadsillas' => $d['capacidad'], 'ubicacionmesa' => $d['zona'],
            'descripcionmesa' => $d['descripcion'] ?? '', 'estadogeneral' => array_key_exists('activa', $d) ? (int) $d['activa'] : $mesa->estadogeneral]);
        return $this->ok(self::mesaJson($mesa->fresh()), 'Mesa actualizada');
    }

    /** Baja lógica: la mesa deja de reservarse pero se conserva el historial para los reportes. */
    public function destroy(Request $request, $id)
    {
        $mesa = Mesa::find($id);
        if (!$this->esPropio($request, $mesa)) return $this->error('Mesa no encontrada', 404);
        $n = $this->futuras($mesa)->count();
        if ($n) return $this->error("La mesa tiene $n reserva(s) futura(s). Muévelas o cancélalas antes de eliminarla.", 409);
        $mesa->update(['estadogeneral' => 0]);
        return $this->ok(self::mesaJson($mesa->fresh()), 'Mesa dada de baja');
    }
}
