<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Mesa extends Model
{
    protected $table = 'mesa';
    protected $primaryKey = 'idmesa';
    public $timestamps = false;
    protected $fillable = ['idrestaurante', 'codigoinventario', 'nombremessa', 'descripcionmesa', 'ubicacionmesa',
        'cantidadsillas', 'fecharegistro', 'usuario', 'estadouso', 'estadogeneral'];
    protected $casts = ['cantidadsillas' => 'integer', 'estadogeneral' => 'integer', 'estadouso' => 'integer'];

    public function bloqueos() { return $this->hasMany(BloqueoMesa::class, 'idmesa'); }
}
