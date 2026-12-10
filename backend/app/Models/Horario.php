<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Horario extends Model
{
    protected $table = 'horario';
    protected $primaryKey = 'idhorario';
    public $timestamps = false;
    protected $fillable = ['idrestaurante', 'dia', 'apertura', 'cierre', 'abierto'];
    protected $casts = ['dia' => 'integer', 'abierto' => 'integer'];
}
