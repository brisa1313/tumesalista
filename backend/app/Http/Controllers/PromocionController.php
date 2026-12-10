<?php

namespace App\Http\Controllers;

use App\Models\Promocion;
use App\Services\ReglasReserva;
use Illuminate\Http\Request;

class PromocionController extends ApiController
{
    public static function promoJson(Promocion $p): array
    {
        return ['id' => $p->idpromocion, 'restauranteId' => $p->idrestaurante, 'titulo' => $p->titulo, 'descripcion' => $p->descripcion,
            'etiqueta' => $p->etiqueta, 'dias' => $p->dias, 'hasta' => substr((string) $p->hasta, 0, 10), 'activa' => (bool) $p->activa];
    }

    public function index(Request $request)
    {
        return response()->json(Promocion::where('idrestaurante', $this->admin($request)->idrestaurante)->orderByDesc('idpromocion')->get()->map(fn ($p) => self::promoJson($p)));
    }

    private function validar(Request $request): array
    {
        return $request->validate(['titulo' => 'required|string|min:3|max:100', 'descripcion' => 'nullable|string|max:200',
            'etiqueta' => 'required|string|max:20', 'dias' => 'required|string|max:60',
            'hasta' => 'required|date_format:Y-m-d|after_or_equal:' . ReglasReserva::momentoActual()->toDateString(), 'activa' => 'required|boolean'],
            ['hasta.after_or_equal' => 'La fecha de vigencia no puede estar en el pasado.']);
    }

    public function store(Request $request)
    {
        $d = $this->validar($request);
        if ($this->tituloRepetido($this->admin($request)->idrestaurante, $d['titulo'])) return $this->repetido();
        $p = Promocion::create(['idrestaurante' => $this->admin($request)->idrestaurante, 'descripcion' => $d['descripcion'] ?? ''] + $d);
        return $this->ok(self::promoJson($p), 'Promoción publicada', 201);
    }

    public function update(Request $request, $id)
    {
        $p = Promocion::find($id);
        if (!$this->esPropio($request, $p)) return $this->error('Promoción no encontrada', 404);
        $d = $this->validar($request);
        if ($this->tituloRepetido($p->idrestaurante, $d['titulo'], $p->idpromocion)) return $this->repetido();
        $p->update(['descripcion' => $d['descripcion'] ?? ''] + $d);
        return $this->ok(self::promoJson($p->fresh()), 'Promoción actualizada');
    }

    // Unicidad: no puede haber dos promociones con el mismo título en un restaurante
    private function tituloRepetido(int $idr, string $titulo, ?int $ignorar = null): bool
    {
        return Promocion::where('idrestaurante', $idr)->whereRaw('LOWER(TRIM(titulo)) = ?', [mb_strtolower(trim($titulo))])
            ->when($ignorar, fn ($q) => $q->where('idpromocion', '!=', $ignorar))->exists();
    }

    private function repetido()
    {
        return $this->error('Ya tienes una promoción con ese título.', 422, ['titulo' => ['Ya tienes una promoción con ese título.']]);
    }

    public function destroy(Request $request, $id)
    {
        $p = Promocion::find($id);
        if (!$this->esPropio($request, $p)) return $this->error('Promoción no encontrada', 404);
        $p->delete();
        return $this->ok(null, 'Promoción eliminada');
    }
}
