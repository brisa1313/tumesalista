<?php

namespace App\Http\Middleware;

use App\Models\UsuarioAdmin;
use Closure;
use Illuminate\Http\Request;

/**
 * Protege las rutas /api/admin/*: exige "Authorization: Bearer <token>" obtenido en /api/login.
 * Deja al administrador en $request->attributes->get('admin') para que cada controlador
 * solo trabaje con los datos de SU restaurante.
 */
class TokenAdmin
{
    public function handle(Request $request, Closure $next)
    {
        $token = $request->bearerToken();
        $admin = $token ? UsuarioAdmin::where('api_token', hash('sha256', $token))->where('estado', 1)->first() : null;
        if (!$admin) {
            return response()->json(['success' => false, 'message' => 'Sesión no válida. Vuelve a iniciar sesión.'], 401);
        }
        $request->attributes->set('admin', $admin);
        return $next($request);
    }
}
