<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Promocion extends Model
{
    protected $table = 'promocion';
    protected $primaryKey = 'idpromocion';
    public $timestamps = false;
    protected $fillable = ['idrestaurante', 'titulo', 'descripcion', 'etiqueta', 'dias', 'hasta', 'activa'];
    protected $casts = ['activa' => 'integer', 'idrestaurante' => 'integer'];
}
