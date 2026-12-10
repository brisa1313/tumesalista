<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BloqueoMesa extends Model
{
    protected $table = 'bloqueo_mesa';
    protected $primaryKey = 'idbloqueo';
    public $timestamps = false;
    protected $fillable = ['idmesa', 'fecha', 'horainicio', 'horafin', 'motivo'];

    public function mesa() { return $this->belongsTo(Mesa::class, 'idmesa'); }
}
