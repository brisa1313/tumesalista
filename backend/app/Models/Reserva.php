<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class Reserva extends Model
{
    protected $table = 'reserva';
    protected $primaryKey = 'idreserva';
    public $timestamps = false;
    protected $fillable = ['idrestaurante', 'cliente', 'mesa', 'fechareserva', 'horainicio', 'horafin', 'cantidadpersonas',
        'motivo', 'tipopago', 'garantia_operacion', 'garantia_monto', 'estado', 'fechasistema', 'usuario', 'estadoreserva'];
    protected $casts = ['cantidadpersonas' => 'integer', 'mesa' => 'integer', 'cliente' => 'integer', 'idrestaurante' => 'integer'];

    // Estados que ya no ocupan la mesa
    public const LIBRES = ['cancelada', 'no_asistio'];

    public function datosCliente() { return $this->belongsTo(Cliente::class, 'cliente', 'idcliente'); }
    public function datosMesa() { return $this->belongsTo(Mesa::class, 'mesa', 'idmesa'); }

    // Formato que consume el front (mismos nombres que usaba la app con localStorage)
    public function aJson(): array
    {
        $c = $this->datosCliente;
        return [
            'id' => $this->idreserva, 'restauranteId' => $this->idrestaurante, 'mesaId' => $this->mesa,
            'fecha' => substr((string) $this->fechareserva, 0, 10), 'hora' => $this->horainicio, 'horaFin' => $this->horafin,
            'personas' => $this->cantidadpersonas, 'estado' => $this->estado, 'motivo' => $this->motivo,
            'garantia' => $this->garantia_operacion ? ['monto' => (float) $this->garantia_monto, 'operacion' => $this->garantia_operacion] : null,
            'dni' => $c?->dni, 'nombres' => $c?->nombres, 'apellidos' => $c?->apellidos, 'celular' => $c?->telefono, 'correo' => $c?->correo,
        ];
    }

    /** Listado de clase con el procedimiento almacenado Listareservas (une reserva, cliente y mesa). */
    public static function sp_listareservas(?int $idrestaurante = null)
    {
        if (DB::getDriverName() === 'mysql') return DB::select('CALL Listareservas(?)', [$idrestaurante]);
        // SQLite (pruebas automáticas): misma consulta que el procedimiento
        return DB::table('reserva as r')->join('cliente as c', 'c.idcliente', '=', 'r.cliente')->join('mesa as m', 'm.idmesa', '=', 'r.mesa')
            ->join('restaurante as re', 're.idrestaurante', '=', 'r.idrestaurante')
            ->when($idrestaurante, fn ($q) => $q->where('r.idrestaurante', $idrestaurante))
            ->select('r.idreserva', 're.nombre as restaurante', 'r.fechareserva', 'r.horainicio', 'r.horafin', 'c.dni', 'c.nombres', 'c.apellidos', 'c.telefono',
                'm.nombremessa', 'm.ubicacionmesa', 'r.cantidadpersonas', 'r.motivo', 'r.tipopago', 'r.estado')
            ->orderByDesc('r.fechareserva')->orderByDesc('r.horainicio')->get()->all();
    }
}
