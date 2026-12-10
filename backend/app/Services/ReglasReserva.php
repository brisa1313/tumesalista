<?php

namespace App\Services;

use App\Models\BloqueoMesa;
use App\Models\Cliente;
use App\Models\Horario;
use App\Models\Mesa;
use App\Models\Reserva;
use Carbon\Carbon;

/**
 * Reglas de negocio de las reservas (las mismas que src/utils/reglas.js en React).
 * El servidor siempre vuelve a validar: el front ayuda al usuario, la API protege los datos.
 */
class ReglasReserva
{
    public const DURACION_MIN = 90;          // cada reserva ocupa la mesa 90 minutos
    public const INTERVALO_MIN = 30;         // turnos cada 30 minutos
    public const MAX_INASISTENCIAS = 2;      // con 2 inasistencias (90 días) se bloquea el DNI
    public const DIAS_BLOQUEO = 30;
    public const MAX_ACTIVAS_POR_DNI = 3;
    public const PERSONAS_GARANTIA = 6;
    public const MONTO_GARANTIA = 20;
    public const MIN_ANTES_CAMBIO_CLIENTE = 120; // el comensal puede modificar hasta 2 h antes

    public static function aMin(string $hhmm): int
    {
        [$h, $m] = array_map('intval', explode(':', $hhmm));
        return $h * 60 + $m;
    }

    public static function aHora(int $min): string
    {
        return sprintf('%02d:%02d', intdiv($min, 60), $min % 60);
    }

    public static function momentoActual(): Carbon
    {
        return Carbon::now(config('app.timezone'));
    }

    /** Minutos que faltan para una fecha/hora (negativo si ya pasó). */
    public static function minutosPara(string $fecha, string $hora): int
    {
        $inicio = Carbon::parse("$fecha $hora", config('app.timezone'));
        return (int) floor((self::momentoActual()->diffInSeconds($inicio, false)) / 60);
    }

    /** Horario del restaurante para una fecha (1 = lunes ... 7 = domingo). */
    public static function horarioDe(int $idrestaurante, string $fecha): ?Horario
    {
        $dia = Carbon::parse($fecha)->isoWeekday();
        return Horario::where('idrestaurante', $idrestaurante)->where('dia', $dia)->first();
    }

    /** Turnos posibles de un día según su horario: desde la apertura hasta (cierre - 90 min). */
    public static function turnos(int $idrestaurante, string $fecha): array
    {
        $h = self::horarioDe($idrestaurante, $fecha);
        if (!$h || !$h->abierto) return [];
        $out = [];
        for ($t = self::aMin($h->apertura); $t + self::DURACION_MIN <= self::aMin($h->cierre); $t += self::INTERVALO_MIN) {
            $out[] = self::aHora($t);
        }
        return $out;
    }

    public static function reservasActivas(int $idmesa, string $fecha, ?int $ignorarId = null)
    {
        return Reserva::where('mesa', $idmesa)->where('fechareserva', $fecha)
            ->whereNotIn('estado', Reserva::LIBRES)
            ->when($ignorarId, fn ($q) => $q->where('idreserva', '!=', $ignorarId))->get();
    }

    /** ¿Dos rangos de 90 min se cruzan? */
    public static function seCruzan(string $horaA, string $horaB): bool
    {
        return abs(self::aMin($horaA) - self::aMin($horaB)) < self::DURACION_MIN;
    }

    /** ¿La mesa tiene un bloqueo que se cruza con [hora, hora + 90)? */
    public static function bloqueoQueCruza(int $idmesa, string $fecha, string $hora): ?BloqueoMesa
    {
        $ini = self::aMin($hora);
        $fin = $ini + self::DURACION_MIN;
        return BloqueoMesa::where('idmesa', $idmesa)->where('fecha', $fecha)->get()
            ->first(fn ($b) => self::aMin($b->horainicio) < $fin && $ini < self::aMin($b->horafin));
    }

    /** Estado del DNI: inasistencias de los últimos 90 días y bloqueo. */
    public static function estadoDni(string $dni): array
    {
        $cliente = Cliente::where('dni', $dni)->first();
        if (!$cliente) return ['bloqueado' => false, 'faltas' => 0];
        $hoy = self::momentoActual()->toDateString();
        $faltas = Reserva::where('cliente', $cliente->idcliente)->where('estado', 'no_asistio')
            ->where('fechareserva', '>=', Carbon::parse($hoy)->subDays(90)->toDateString())
            ->orderByDesc('fechareserva')->get();
        if ($faltas->count() >= self::MAX_INASISTENCIAS) {
            $hasta = Carbon::parse($faltas->first()->fechareserva)->addDays(self::DIAS_BLOQUEO)->toDateString();
            if ($hasta >= $hoy) return ['bloqueado' => true, 'hasta' => $hasta, 'faltas' => $faltas->count()];
        }
        return ['bloqueado' => false, 'faltas' => $faltas->count()];
    }

    /**
     * Valida que una reserva (nueva o modificada) se pueda hacer.
     * Devuelve null si todo está bien, o [mensaje, codigoHttp] si no.
     */
    public static function validar(int $idrestaurante, int $idmesa, string $fecha, string $hora, int $personas, ?int $ignorarId = null): ?array
    {
        if (!preg_match('/^\d{2}:\d{2}$/', $hora)) return ['La hora no es válida.', 422];
        $hoy = self::momentoActual()->toDateString();
        if ($fecha < $hoy) return ['No se puede reservar en una fecha pasada.', 422];

        if (!in_array($hora, self::turnos($idrestaurante, $fecha), true)) {
            $h = self::horarioDe($idrestaurante, $fecha);
            return [!$h || !$h->abierto ? 'El restaurante no atiende ese día.' : "Ese día se atiende de {$h->apertura} a {$h->cierre} (la última reserva es 90 min antes del cierre).", 422];
        }
        if ($fecha === $hoy && self::minutosPara($fecha, $hora) < 0) return ['Esa hora ya pasó.', 422];

        $mesa = Mesa::where('idmesa', $idmesa)->where('idrestaurante', $idrestaurante)->first();
        if (!$mesa || !$mesa->estadogeneral) return ['La mesa no existe o fue dada de baja.', 422];
        if ($mesa->cantidadsillas < $personas) return ["{$mesa->nombremessa} es para {$mesa->cantidadsillas} personas.", 422];

        if (self::reservasActivas($idmesa, $fecha, $ignorarId)->contains(fn ($r) => self::seCruzan($r->horainicio, $hora))) {
            return ['Esa mesa ya está ocupada en ese horario.', 409];
        }
        if ($b = self::bloqueoQueCruza($idmesa, $fecha, $hora)) {
            return ["La mesa está bloqueada de {$b->horainicio} a {$b->horafin} ({$b->motivo}).", 409];
        }
        return null;
    }

    /**
     * Mesa adecuada al tamaño del grupo (mejora de la ronda 2): el comensal no ocupa una mesa grande para pocas personas.
     * Se permiten mesas de hasta 2 sillas más que el grupo; si el restaurante no tiene ninguna así, la más pequeña que alcance.
     */
    public static function limiteSillas(int $idrestaurante, int $personas): int
    {
        $menor = Mesa::where('idrestaurante', $idrestaurante)->where('estadogeneral', 1)->where('cantidadsillas', '>=', $personas)->min('cantidadsillas');
        return max($personas + 2, (int) $menor);
    }

    public static function validarTamano(int $idrestaurante, int $idmesa, int $personas): ?array
    {
        $mesa = Mesa::find($idmesa);
        if ($mesa && $mesa->cantidadsillas > self::limiteSillas($idrestaurante, $personas)) {
            return ["{$mesa->nombremessa} es para {$mesa->cantidadsillas} personas: elige una mesa más adecuada para {$personas}.", 422];
        }
        return null;
    }

    /** Reglas extra por DNI (solo para reservas que hace el comensal). */
    public static function validarDni(string $dni, int $idrestaurante, string $fecha, ?int $ignorarId = null): ?array
    {
        $estado = self::estadoDni($dni);
        if ($estado['bloqueado']) {
            return ["Este DNI tiene {$estado['faltas']} inasistencias recientes y no puede reservar hasta el " . Carbon::parse($estado['hasta'])->format('d/m/Y') . '.', 403];
        }
        $cliente = Cliente::where('dni', $dni)->first();
        if (!$cliente) return null;
        $futuras = Reserva::where('cliente', $cliente->idcliente)->where('fechareserva', '>=', self::momentoActual()->toDateString())
            ->whereNotIn('estado', [...Reserva::LIBRES, 'atendida'])
            ->when($ignorarId, fn ($q) => $q->where('idreserva', '!=', $ignorarId))->get();
        if (!$ignorarId && $futuras->count() >= self::MAX_ACTIVAS_POR_DNI) {
            return ["Ya tienes {$futuras->count()} reservas activas. Cancela alguna en \"Mis reservas\" para hacer otra.", 409];
        }
        if ($futuras->contains(fn ($r) => $r->idrestaurante === $idrestaurante && substr((string) $r->fechareserva, 0, 10) === $fecha)) {
            return ['Ya tienes una reserva en este restaurante para ese día.', 409];
        }
        return null;
    }
}
