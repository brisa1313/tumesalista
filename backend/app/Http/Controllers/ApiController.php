<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

/** Base: respuestas con el mismo formato que en clase { success, message, data }. */
abstract class ApiController extends Controller
{
    protected function ok($data = null, string $message = 'OK', int $code = 200)
    {
        return response()->json(['success' => true, 'message' => $message, 'data' => $data], $code);
    }

    protected function error(string $message, int $code = 422, $errors = null)
    {
        return response()->json(array_filter(['success' => false, 'message' => $message, 'errors' => $errors], fn ($v) => $v !== null), $code);
    }

    protected function admin(Request $request) { return $request->attributes->get('admin'); }

    /** El recurso debe ser del restaurante del administrador. */
    protected function esPropio(Request $request, $modelo): bool
    {
        return $modelo && (int) $modelo->idrestaurante === (int) $this->admin($request)->idrestaurante;
    }
}
