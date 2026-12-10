<?php

namespace App\Http\Controllers;

use App\Models\Plato;
use Illuminate\Http\Request;

/** Carta del restaurante. Se mantienen los nombres de columnas de clase (nombreplato, categoria, estadoplato). */
class PlatoController extends ApiController
{
    public const CATEGORIAS = ['Entradas', 'Platos de fondo', 'Postres', 'Bebidas', 'Bebidas con alcohol'];

    public static function platoJson(Plato $p): array
    {
        return ['id' => $p->idplato, 'restauranteId' => $p->idrestaurante, 'nombre' => $p->nombreplato, 'descripcion' => $p->descripcion,
            'categoria' => $p->categoria, 'precio' => (float) $p->precio, 'disponible' => (bool) $p->estadoplato];
    }

    /** Listado de clase (todas las cartas). */
    public function listado()
    {
        return response()->json(Plato::all(), 200);
    }

    private function validar(Request $request)
    {
        return $request->validate(['nombre' => 'required|string|min:3|max:100', 'descripcion' => 'nullable|string|max:200',
            'categoria' => 'required|in:' . implode(',', self::CATEGORIAS), 'precio' => 'required|numeric|gt:0|max:9999',
            'disponible' => 'required|boolean']);
    }

    private function datos(array $d): array
    {
        return ['nombreplato' => trim($d['nombre']), 'descripcion' => $d['descripcion'] ?? '', 'categoria' => $d['categoria'],
            'precio' => round($d['precio'], 2), 'estadoplato' => (int) $d['disponible']];
    }

    public function store(Request $request)
    {
        $d = $this->validar($request);
        $idr = $this->admin($request)->idrestaurante;
        if (Plato::where('idrestaurante', $idr)->whereRaw('LOWER(TRIM(nombreplato)) = ?', [mb_strtolower(trim($d['nombre']))])->exists()) {
            return $this->error('Ese plato ya está en la carta.', 422, ['nombre' => ['Ese plato ya está en la carta.']]);
        }
        $p = Plato::create(['idrestaurante' => $idr] + $this->datos($d));
        return $this->ok(self::platoJson($p), 'Plato registrado correctamente', 201);
    }

    public function update(Request $request, $id)
    {
        $p = Plato::find($id);
        if (!$this->esPropio($request, $p)) return $this->error('Plato no encontrado', 404);
        $d = $this->validar($request);
        if (Plato::where('idrestaurante', $p->idrestaurante)->whereRaw('LOWER(TRIM(nombreplato)) = ?', [mb_strtolower(trim($d['nombre']))])->where('idplato', '!=', $p->idplato)->exists()) {
            return $this->error('Ese plato ya está en la carta.', 422, ['nombre' => ['Ese plato ya está en la carta.']]);
        }
        $p->update($this->datos($d));
        return $this->ok(self::platoJson($p->fresh()), 'Plato actualizado');
    }

    public function destroy(Request $request, $id)
    {
        $p = Plato::find($id);
        if (!$this->esPropio($request, $p)) return $this->error('Plato no encontrado', 404);
        $p->delete();
        return $this->ok(null, 'Plato eliminado correctamente');
    }
}
