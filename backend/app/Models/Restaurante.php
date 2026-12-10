<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Restaurante extends Model
{
    protected $table = 'restaurante';
    protected $primaryKey = 'idrestaurante';
    public $timestamps = false;
    protected $guarded = ['idrestaurante'];

    public function mesas() { return $this->hasMany(Mesa::class, 'idrestaurante'); }
    public function horarios() { return $this->hasMany(Horario::class, 'idrestaurante')->orderBy('dia'); }
    public function platos() { return $this->hasMany(Plato::class, 'idrestaurante'); }
    public function promociones() { return $this->hasMany(Promocion::class, 'idrestaurante'); }
    public function reservas() { return $this->hasMany(Reserva::class, 'idrestaurante'); }
}
