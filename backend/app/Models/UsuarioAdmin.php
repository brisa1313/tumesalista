<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UsuarioAdmin extends Model
{
    protected $table = 'usuario_admin';
    protected $primaryKey = 'idusuario';
    public $timestamps = false;
    protected $guarded = ['idusuario'];
    protected $hidden = ['clave', 'api_token'];   // nunca se envían al front

    public function restaurante() { return $this->belongsTo(Restaurante::class, 'idrestaurante'); }
}
