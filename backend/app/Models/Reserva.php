<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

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

    // Se conserva el listado de clase (antes era el procedimiento almacenado Listareservas)
    public static function sp_listareservas()
    {
        return self::query()->join('cliente', 'idcliente', '=', 'reserva.cliente')->join('mesa', 'idmesa', '=', 'reserva.mesa')
            ->select('fechareserva', 'nombres', 'nombremessa', 'horainicio', 'motivo', 'tipopago')->get();
    }
}
