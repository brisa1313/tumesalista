<?php

namespace Database\Seeders;

use App\Models\Cliente;
use App\Models\Horario;
use App\Models\Mesa;
use App\Models\Plato;
use App\Models\Promocion;
use App\Models\Reserva;
use App\Models\Restaurante;
use App\Models\UsuarioAdmin;
use App\Services\ReglasReserva as RR;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Datos de demostración de tumesalista.pe.
 * Ejecutar:  php artisan migrate:fresh --seed
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $hoy = RR::momentoActual()->startOfDay();
        $restaurantes = [
            ['nonna', 'La Nonna Trattoria', 'Italiana', 'Miraflores', '#8E1825', 'Pastas frescas y pizzas a la leña.', 'Av. Larco 812, Miraflores', '01 445 1290', '987112334', 'reservas@lanonna.pe', '@lanonna.pe',
                [[2, 'Ventana'], [2, 'Ventana'], [4, 'Salón'], [4, 'Salón'], [4, 'Salón'], [6, 'Terraza'], [6, 'Terraza'], [8, 'Privado'], [10, 'Privado']],
                ['admin.nonna', 'nonna123', 'Giulia Rossi'], ['12:00', '23:00', [1, 2, 3, 4, 5, 6, 7]]],
            ['norteno', 'Sabor Norteño', 'Criolla', 'Barranco', '#3D2722', 'Cabrito, arroz con pato y ceviche de mero.', 'Jr. Grau 245, Barranco', '01 247 3388', '955410220', 'hola@sabornorteno.pe', '@sabornorteno',
                [[2, 'Barra'], [4, 'Salón'], [4, 'Salón'], [6, 'Salón'], [6, 'Patio'], [10, 'Patio'], [8, 'Salón']],
                ['admin.norteno', 'norte123', 'Martín Aguilar'], ['12:00', '22:30', [2, 3, 4, 5, 6, 7]]],
            ['sakura', 'Sakura Nikkei', 'Nikkei', 'San Isidro', '#C8D9EC', 'Makis, tiraditos y cocina fusión.', 'Calle Las Begonias 430, San Isidro', '01 421 6070', '944870115', 'contacto@sakuranikkei.pe', '@sakura.nikkei',
                [[2, 'Barra sushi'], [2, 'Barra sushi'], [2, 'Barra sushi'], [4, 'Salón'], [4, 'Salón'], [6, 'Privado'], [8, 'Privado'], [10, 'Privado']],
                ['admin.sakura', 'sakura123', 'Kenji Tanaka'], ['12:30', '23:00', [1, 2, 3, 4, 5, 6]]],
            ['brasa', 'Brasa & Leña', 'Parrillas', 'Surco', '#FFEDAD', 'Cortes a la parrilla y pollo a la brasa.', 'Av. Primavera 1550, Surco', '01 372 9014', '966302781', 'reservas@brasaylena.pe', '@brasaylena',
                [[4, 'Salón'], [4, 'Salón'], [4, 'Salón'], [6, 'Terraza'], [6, 'Terraza'], [8, 'Terraza'], [12, 'Familiar']],
                ['admin.brasa', 'brasa123', 'Rocío Vargas'], ['12:00', '23:30', [1, 2, 3, 4, 5, 6, 7]]],
        ];

        $cartas = [
            'nonna' => [['Entradas', 'Bruschetta clásica', 'Pan de masa madre, tomate, albahaca y aceite de oliva.', 22], ['Entradas', 'Burrata con pesto', 'Burrata cremosa, tomates cherry y pesto de la casa.', 38],
                ['Platos de fondo', 'Fettuccine Alfredo', 'Pasta fresca en salsa de mantequilla y parmesano.', 46], ['Platos de fondo', 'Pizza Margherita', 'Masa a la leña, mozzarella fior di latte y albahaca.', 42],
                ['Platos de fondo', 'Lasagna de la Nonna', 'Ragú de carne cocido 6 horas y bechamel.', 52], ['Postres', 'Tiramisú', 'Receta tradicional con café y mascarpone.', 24], ['Bebidas', 'Limonada de hierbabuena', 'Jarra de 1 litro.', 18], ['Bebidas con alcohol', 'Vino tinto de la casa', 'Copa de 150 ml.', 24], ['Bebidas con alcohol', 'Vino blanco Pinot Grigio', 'Copa de 150 ml.', 26], ['Bebidas con alcohol', 'Chianti Clásico', 'Botella de 750 ml.', 95], ['Bebidas con alcohol', 'Sangría de la Nonna', 'Jarra de 1 litro con frutas de estación.', 58]],
            'norteno' => [['Entradas', 'Ceviche de mero', 'Leche de tigre, camote glaseado y choclo.', 48], ['Entradas', 'Causa de cangrejo', 'Papa amarilla, palta y pulpa de cangrejo.', 34],
                ['Platos de fondo', 'Seco de cabrito', 'Con frejoles a la norteña y arroz.', 56], ['Platos de fondo', 'Arroz con pato', 'Pato confitado y arroz verde al culantro.', 54],
                ['Postres', 'King Kong de manjar', 'Galleta, manjar blanco y dulce de piña.', 16], ['Bebidas', 'Chicha morada', 'Jarra de 1 litro.', 16], ['Bebidas con alcohol', 'Chicha de jora', 'Jarra de 1 litro, receta norteña.', 22], ['Bebidas con alcohol', 'Cusqueña rubia', 'Botella de 620 ml.', 15], ['Bebidas con alcohol', 'Cusqueña negra', 'Botella de 620 ml.', 16]],
            'sakura' => [['Entradas', 'Gyozas de cerdo', '6 unidades con salsa ponzu.', 28], ['Entradas', 'Tiradito nikkei', 'Pesca del día, salsa acevichada y ajonjolí.', 42],
                ['Platos de fondo', 'Maki acevichado', '10 cortes de langostino y palta.', 39], ['Platos de fondo', 'Ramen tonkotsu', 'Caldo de cerdo, chashu y huevo marinado.', 45],
                ['Postres', 'Mochi de lúcuma', '3 unidades.', 20], ['Bebidas', 'Té verde helado', 'Vaso de 500 ml.', 12], ['Bebidas con alcohol', 'Sake caliente', 'Tokkuri de 180 ml.', 32], ['Bebidas con alcohol', 'Sake frío premium', 'Botella de 300 ml.', 55], ['Bebidas con alcohol', 'Cerveza Asahi Super Dry', 'Botella de 330 ml.', 18], ['Bebidas con alcohol', 'Cerveza Sapporo Premium', 'Lata de 355 ml.', 18], ['Bebidas con alcohol', 'Cerveza Kirin Ichiban', 'Botella de 330 ml.', 18]],
            'brasa' => [['Entradas', 'Anticuchos de corazón', 'Con papa dorada y choclo.', 32], ['Entradas', 'Chorizo parrillero', 'Con chimichurri de la casa.', 26],
                ['Platos de fondo', 'Pollo a la brasa (1/4)', 'Papas fritas y ensalada.', 29], ['Platos de fondo', 'Bife de chorizo 400 g', 'Con guarnición a elección.', 79],
                ['Platos de fondo', 'Parrilla familiar', 'Para 4: cortes, chorizo, pollo y guarniciones.', 189], ['Postres', 'Suspiro limeño', 'Clásico de la casa.', 18], ['Bebidas', 'Jarra de maracuyá', '1 litro.', 18], ['Bebidas con alcohol', 'Sangría', 'Jarra de 1 litro.', 55], ['Bebidas con alcohol', 'Cerveza nacional', 'Botella de 620 ml.', 14], ['Bebidas con alcohol', 'Pisco sour', 'Clásico, con pisco quebranta.', 26]],
        ];
        $promos = [
            'nonna' => [['Martes de pasta', 'Todas las pastas con descuento.', '-20%', 'Martes', 45, 1], ['Pizza 2x1', 'En pizzas clásicas, solo en salón.', '2x1', 'Lunes a jueves', 20, 1]],
            'norteno' => [['Almuerzo norteño', 'Entrada + fondo + chicha.', 'S/ 45', 'Martes a viernes', 30, 1]],
            'sakura' => [['Happy hour de makis', 'Segundo maki a mitad de precio de 17:00 a 19:00.', '-50%', 'Lunes a viernes', 25, 1]],
            'brasa' => [['Domingo familiar', 'Parrilla familiar + jarra gratis.', 'Jarra gratis', 'Domingos', 60, 1], ['Combo pareja', '1/2 pollo + papas + 2 bebidas.', 'S/ 59', 'Todos los días', 15, 0]],
        ];

        $ids = [];
        foreach ($restaurantes as [$slug, $nombre, $tipo, $distrito, $color, $desc, $dir, $tel, $wsp, $correo, $redes, $mesas, $admin, $horario]) {
            $r = Restaurante::create(compact('slug', 'nombre', 'tipo', 'distrito', 'color') + ['descripcion' => $desc, 'direccion' => $dir,
                'telefono' => $tel, 'whatsapp' => $wsp, 'correo' => $correo, 'redes' => $redes]);
            $ids[$slug] = $r->idrestaurante;
            UsuarioAdmin::create(['idrestaurante' => $r->idrestaurante, 'usuario' => $admin[0], 'clave' => Hash::make($admin[1]), 'nombre' => $admin[2]]);
            foreach (range(1, 7) as $dia) {
                Horario::create(['idrestaurante' => $r->idrestaurante, 'dia' => $dia, 'apertura' => $horario[0], 'cierre' => $horario[1], 'abierto' => (int) in_array($dia, $horario[2])]);
            }
            foreach ($mesas as $i => [$cap, $zona]) {
                Mesa::create(['idrestaurante' => $r->idrestaurante, 'codigoinventario' => strtoupper($slug) . '-' . ($i + 1), 'nombremessa' => 'Mesa ' . ($i + 1),
                    'ubicacionmesa' => $zona, 'cantidadsillas' => $cap, 'fecharegistro' => $hoy->toDateString()]);
            }
            foreach ($cartas[$slug] as [$cat, $n, $d, $p]) {
                Plato::create(['idrestaurante' => $r->idrestaurante, 'categoria' => $cat, 'nombreplato' => $n, 'descripcion' => $d, 'precio' => $p]);
            }
            foreach ($promos[$slug] as [$t, $d, $e, $dias, $vig, $act]) {
                Promocion::create(['idrestaurante' => $r->idrestaurante, 'titulo' => $t, 'descripcion' => $d, 'etiqueta' => $e, 'dias' => $dias,
                    'hasta' => $hoy->copy()->addDays($vig)->toDateString(), 'activa' => $act]);
            }
        }

        $this->historial($ids, $hoy);
    }

    /** ~5 meses de reservas con picos de almuerzo y cena, para que los reportes tengan datos. */
    private function historial(array $ids, Carbon $hoy): void
    {
        mt_srand(2026);
        $nombres = ['Lucía', 'Carlos', 'Ana', 'Jorge', 'Rosa', 'Pedro', 'Andrea', 'Diego', 'Valeria', 'Miguel', 'Camila', 'Luis', 'Sofía', 'José', 'María', 'Renzo'];
        $apellidos = ['Torres', 'Quispe', 'Rojas', 'Silva', 'Medina', 'Ramos', 'Paz', 'Flores', 'Castillo', 'Huamán', 'Vargas', 'Chávez', 'Mendoza', 'Salazar'];
        $pesoHora = ['13:00' => 6, '13:30' => 7, '14:00' => 5, '12:30' => 3, '14:30' => 3, '19:30' => 4, '20:00' => 7, '20:30' => 6, '21:00' => 4];
        $r = fn () => mt_rand() / mt_getrandmax();
        $elegir = function (array $pesos) use ($r) { $x = $r() * array_sum($pesos); foreach ($pesos as $k => $p) { if (($x -= $p) < 0) return $k; } return array_key_last($pesos); };
        $clientes = [];
        $cliente = function () use (&$clientes, $nombres, $apellidos, $hoy) {
            // reutiliza clientes frecuentes (como en la vida real)
            if (count($clientes) > 40 && mt_rand(0, 2) === 0) return $clientes[array_rand($clientes)];
            do { $dni = (string) mt_rand(40000000, 79999999); } while (isset($clientes[$dni]));
            $n = $nombres[array_rand($nombres)];
            $c = Cliente::create(['dni' => $dni, 'nombres' => $n, 'apellidos' => $apellidos[array_rand($apellidos)] . ' ' . $apellidos[array_rand($apellidos)],
                'telefono' => '9' . str_pad((string) mt_rand(0, 99999999), 8, '0', STR_PAD_LEFT),
                'correo' => strtolower(iconv('UTF-8', 'ASCII//TRANSLIT', $n)) . $dni . '@correo.pe', 'fechasistema' => $hoy->toDateString()]);
            return $clientes[$dni] = $c->idcliente;
        };

        $ri = 0;
        foreach ($ids as $idr) {
            $mesas = Mesa::where('idrestaurante', $idr)->orderBy('cantidadsillas')->get();
            for ($d = -150; $d <= 10; $d++) {
                $fecha = $hoy->copy()->addDays($d)->toDateString();
                $turnos = RR::turnos($idr, $fecha);
                if (!$turnos) continue;
                $pesos = array_combine($turnos, array_map(fn ($h) => $pesoHora[$h] ?? 1, $turnos));
                $dow = Carbon::parse($fecha)->isoWeekday();
                $base = in_array($dow, [5, 6]) ? 7 : ($dow === 7 ? 6 : ($dow === 1 ? 2 : 3));
                $total = max(0, (int) round($base + $ri - 1 + ($r() * 3 - 1) + ($d > 0 ? -2 : 0)));
                $ocupadas = [];
                for ($i = 0; $i < $total; $i++) {
                    $hora = $elegir($pesos);
                    $tipo = $elegir($dow === 7 ? [3, 3, 4] : [5, 3, 2]);
                    $personas = $tipo === 0 ? ($r() < .8 ? 2 : 1) : ($tipo === 1 ? 3 + (int) round($r()) : 5 + (int) floor($r() * 4));
                    $mesa = $mesas->first(fn ($m) => $m->cantidadsillas >= $personas && !collect($ocupadas[$m->idmesa] ?? [])->contains(fn ($h) => RR::seCruzan($h, $hora)));
                    if (!$mesa) continue;
                    $ocupadas[$mesa->idmesa][] = $hora;
                    $x = $r();
                    $estado = $d < 0 ? ($x < .08 ? 'cancelada' : ($x < .15 ? 'no_asistio' : 'atendida')) : ($r() < .6 ? 'confirmada' : 'pendiente');
                    Reserva::create(['idrestaurante' => $idr, 'cliente' => $cliente(), 'mesa' => $mesa->idmesa, 'fechareserva' => $fecha,
                        'horainicio' => $hora, 'horafin' => RR::aHora(RR::aMin($hora) + RR::DURACION_MIN), 'cantidadpersonas' => $personas,
                        'estado' => $estado, 'estadoreserva' => in_array($estado, Reserva::LIBRES) ? 0 : 1, 'fechasistema' => $fecha]);
                }
            }
            $ri++;
        }

        // Horarios llenos desde ya (próximos 10 días): el almuerzo de las 13:30 copado en todas las mesas
        // y, viernes y sábado, las mesas grandes a las 19:30. Así el comensal ve horarios tachados.
        foreach ($ids as $idr) {
            $mesas = Mesa::where('idrestaurante', $idr)->get();
            for ($d = 0; $d <= 10; $d++) {
                $fecha = $hoy->copy()->addDays($d)->toDateString();
                $turnos = RR::turnos($idr, $fecha);
                $dow = Carbon::parse($fecha)->isoWeekday();
                $llenar = [['13:30', fn ($m) => true]];
                if (in_array($dow, [5, 6])) $llenar[] = ['19:30', fn ($m) => $m->cantidadsillas >= 6];
                foreach ($llenar as [$hora, $filtro]) {
                    if (!in_array($hora, $turnos)) continue;
                    foreach ($mesas->filter($filtro) as $mesa) {
                        if (RR::reservasActivas($mesa->idmesa, $fecha)->contains(fn ($x) => RR::seCruzan(substr($x->horainicio, 0, 5), $hora))) continue;
                        $personas = $mesa->cantidadsillas >= 6 ? $mesa->cantidadsillas - 1 : $mesa->cantidadsillas;
                        Reserva::create(['idrestaurante' => $idr, 'cliente' => $cliente(), 'mesa' => $mesa->idmesa, 'fechareserva' => $fecha,
                            'horainicio' => $hora, 'horafin' => RR::aHora(RR::aMin($hora) + RR::DURACION_MIN), 'cantidadpersonas' => $personas,
                            'estado' => 'confirmada', 'estadoreserva' => 1, 'fechasistema' => $hoy->toDateString()]);
                    }
                }
            }
        }

        // Cliente de demostración con 2 inasistencias recientes: su DNI aparece bloqueado
        $pedro = Cliente::create(['dni' => '45678912', 'nombres' => 'Pedro', 'apellidos' => 'Ramos Díaz', 'telefono' => '911222333',
            'correo' => 'pedro.ramos@correo.pe', 'fechasistema' => $hoy->toDateString()]);
        foreach ([-12, -5] as $d) {
            $fecha = $hoy->copy()->addDays($d)->toDateString();
            $mesa = Mesa::where('idrestaurante', $ids['nonna'])->get()->first(fn ($m) => !RR::reservasActivas($m->idmesa, $fecha)->contains(fn ($x) => RR::seCruzan($x->horainicio, '16:30')));
            Reserva::create(['idrestaurante' => $ids['nonna'], 'cliente' => $pedro->idcliente, 'mesa' => $mesa->idmesa, 'fechareserva' => $fecha,
                'horainicio' => '16:30', 'horafin' => '18:00', 'cantidadpersonas' => 2, 'estado' => 'no_asistio', 'estadoreserva' => 0, 'fechasistema' => $fecha]);
        }
    }
}
