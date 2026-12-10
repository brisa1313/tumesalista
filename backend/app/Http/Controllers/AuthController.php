<?php

namespace App\Http\Controllers;

use App\Models\UsuarioAdmin;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends ApiController
{
    public function login(Request $request)
    {
        $datos = $request->validate(['usuario' => 'required|string', 'clave' => 'required|string']);
        $admin = UsuarioAdmin::where('usuario', strtolower(trim($datos['usuario'])))->where('estado', 1)->first();
        if (!$admin || !Hash::check($datos['clave'], $admin->clave)) {
            return $this->error('Usuario o contraseña incorrectos.', 401);
        }
        $token = Str::random(60);
        $admin->update(['api_token' => hash('sha256', $token)]); // en la BD solo se guarda el hash
        return $this->ok([
            'token' => $token,
            'admin' => ['usuario' => $admin->usuario, 'nombre' => $admin->nombre, 'restauranteId' => $admin->idrestaurante],
        ], 'Bienvenido');
    }

    public function logout(Request $request)
    {
        $this->admin($request)->update(['api_token' => null]);
        return $this->ok(null, 'Sesión cerrada');
    }

    public function yo(Request $request)
    {
        $a = $this->admin($request);
        return $this->ok(['usuario' => $a->usuario, 'nombre' => $a->nombre, 'restauranteId' => $a->idrestaurante]);
    }
}
