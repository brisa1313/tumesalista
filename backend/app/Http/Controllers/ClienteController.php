<?php

namespace App\Http\Controllers;

use App\Models\Cliente;

/** Listado de clase. Los clientes se registran automáticamente al reservar (por DNI). */
class ClienteController extends Controller
{
    public function index()
    {
        return response()->json(Cliente::all(), 200);
    }
}
