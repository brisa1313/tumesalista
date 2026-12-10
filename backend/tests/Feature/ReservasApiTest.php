<?php

namespace Tests\Feature;

use App\Models\BloqueoMesa;
use App\Models\Cliente;
use App\Models\Horario;
use App\Models\Mesa;
use App\Models\Reserva;
use App\Models\Restaurante;
use App\Models\UsuarioAdmin;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ReservasApiTest extends TestCase
{
    use RefreshDatabase;

    private Restaurante $resto;
    private Restaurante $otro;

    protected function setUp(): void
    {
        parent::setUp();
        // "Hoy" fijo: lunes 7 de diciembre de 2026, 10:00 en Lima
        Carbon::setTestNow(Carbon::parse('2026-12-07 10:00', 'America/Lima'));
        $this->resto = $this->crearRestaurante('nonna', 'admin.nonna');
        $this->otro = $this->crearRestaurante('brasa', 'admin.brasa');
    }

    private function crearRestaurante(string $slug, string $usuario): Restaurante
    {
        $r = Restaurante::create(['slug' => $slug, 'nombre' => ucfirst($slug), 'tipo' => 'X', 'distrito' => 'Lima', 'descripcion' => '',
            'direccion' => '', 'telefono' => '', 'whatsapp' => '', 'correo' => "$slug@x.pe"]);
        foreach (range(1, 7) as $d) Horario::create(['idrestaurante' => $r->idrestaurante, 'dia' => $d, 'apertura' => '12:00', 'cierre' => '23:00', 'abierto' => $d !== 7 ? 1 : 0]);
        foreach ([[2, 'Ventana'], [4, 'Salón'], [8, 'Privado']] as $i => [$cap, $zona]) {
            Mesa::create(['idrestaurante' => $r->idrestaurante, 'codigoinventario' => "$slug-$i", 'nombremessa' => 'Mesa ' . ($i + 1),
                'ubicacionmesa' => $zona, 'cantidadsillas' => $cap, 'fecharegistro' => '2026-12-01']);
        }
        UsuarioAdmin::create(['idrestaurante' => $r->idrestaurante, 'usuario' => $usuario, 'clave' => Hash::make('clave123'), 'nombre' => 'Admin']);
        return $r;
    }

    private function mesa(Restaurante $r, int $n): Mesa
    {
        return Mesa::where('idrestaurante', $r->idrestaurante)->where('nombremessa', "Mesa $n")->first();
    }

    private function token(string $usuario = 'admin.nonna'): string
    {
        return $this->postJson('/api/login', ['usuario' => $usuario, 'clave' => 'clave123'])->json('data.token');
    }

    private function reservar(array $cambios = [])
    {
        return $this->postJson('/api/reservas', array_merge([
            'restauranteId' => $this->resto->idrestaurante, 'mesaId' => $this->mesa($this->resto, 2)->idmesa,
            'fecha' => '2026-12-08', 'hora' => '20:00', 'personas' => 3,
            'dni' => '70123456', 'nombres' => 'Ana', 'apellidos' => 'Ríos', 'celular' => '987123456', 'correo' => 'ana@correo.pe',
        ], $cambios));
    }

    public function test_login_correcto_e_incorrecto(): void
    {
        $this->postJson('/api/login', ['usuario' => 'admin.nonna', 'clave' => 'mala'])->assertStatus(401);
        $this->postJson('/api/login', ['usuario' => 'admin.nonna', 'clave' => 'clave123'])
            ->assertOk()->assertJsonPath('data.admin.restauranteId', $this->resto->idrestaurante)->assertJsonMissingPath('data.admin.clave');
    }

    public function test_rutas_admin_exigen_token(): void
    {
        $this->getJson('/api/admin/reservas')->assertStatus(401);
        $this->withToken('token-falso')->getJson('/api/admin/mesas')->assertStatus(401);
    }

    public function test_crea_reserva_y_evita_cruce_en_la_misma_mesa(): void
    {
        $this->reservar()->assertCreated()->assertJsonPath('data.estado', 'pendiente')->assertJsonPath('data.horaFin', '21:30');
        // Otra persona, misma mesa, 60 min después: se cruza (la reserva dura 90 min)
        $this->reservar(['dni' => '71234567', 'celular' => '912345678', 'hora' => '21:00'])->assertStatus(409);
        // 90 min después sí se puede
        $this->reservar(['dni' => '71234567', 'celular' => '912345678', 'hora' => '21:30'])->assertCreated();
    }

    public function test_respeta_horario_capacidad_y_fecha(): void
    {
        $this->reservar(['fecha' => '2026-12-13'])->assertStatus(422)->assertJsonPath('message', 'El restaurante no atiende ese día.'); // domingo cerrado
        $this->reservar(['hora' => '22:00'])->assertStatus(422);              // menos de 90 min antes del cierre
        $this->reservar(['personas' => 6])->assertStatus(422);                // mesa de 4
        $this->reservar(['fecha' => '2026-12-01'])->assertStatus(422);        // fecha pasada
        $this->reservar(['dni' => '123'])->assertStatus(422)->assertJsonValidationErrors('dni');
    }

    public function test_mesa_bloqueada_no_se_puede_reservar(): void
    {
        $t = $this->token();
        $mesa = $this->mesa($this->resto, 2);
        $this->withToken($t)->postJson('/api/admin/bloqueos', ['mesaId' => $mesa->idmesa, 'fecha' => '2026-12-08', 'desde' => '19:00', 'hasta' => '22:00', 'motivo' => 'Evento privado'])
            ->assertCreated();
        $this->reservar()->assertStatus(409)->assertJsonPath('message', 'La mesa está bloqueada de 19:00 a 22:00 (Evento privado).');
        // la ocupación pública muestra el bloqueo sin datos personales
        $this->getJson("/api/restaurantes/{$this->resto->idrestaurante}/ocupacion?fecha=2026-12-08")->assertJsonCount(1, 'bloqueos');
    }

    public function test_no_bloquea_si_hay_reservas_en_ese_rango(): void
    {
        $this->reservar()->assertCreated();
        $this->withToken($this->token())->postJson('/api/admin/bloqueos', ['mesaId' => $this->mesa($this->resto, 2)->idmesa, 'fecha' => '2026-12-08', 'desde' => '20:30', 'hasta' => '22:00', 'motivo' => 'X'])
            ->assertStatus(409);
    }

    public function test_admin_modifica_reserva_y_se_revalida(): void
    {
        $id = $this->reservar()->json('data.id');
        $otraId = $this->reservar(['dni' => '71234567', 'celular' => '912345678', 'mesaId' => $this->mesa($this->resto, 3)->idmesa, 'personas' => 7,
            'garantia' => ['operacion' => '12345678']])->assertCreated()->json('data.id');
        $t = $this->token();
        // mover a la Mesa 3 a la misma hora choca con la otra reserva
        $this->withToken($t)->putJson("/api/admin/reservas/$id", ['mesaId' => $this->mesa($this->resto, 3)->idmesa, 'fecha' => '2026-12-08', 'hora' => '20:00', 'personas' => 3])
            ->assertStatus(409);
        // cambiar hora y personas en su misma mesa: OK (no choca consigo misma)
        $this->withToken($t)->putJson("/api/admin/reservas/$id", ['mesaId' => $this->mesa($this->resto, 2)->idmesa, 'fecha' => '2026-12-09', 'hora' => '13:00', 'personas' => 4])
            ->assertOk()->assertJsonPath('data.fecha', '2026-12-09')->assertJsonPath('data.hora', '13:00')->assertJsonPath('data.personas', 4);
        $this->assertNotNull($otraId);
    }

    public function test_admin_no_toca_datos_de_otro_restaurante(): void
    {
        $id = $this->reservar()->json('data.id');
        $t = $this->token('admin.brasa');
        $this->withToken($t)->patchJson("/api/admin/reservas/$id/estado", ['estado' => 'cancelada'])->assertStatus(404);
        $this->withToken($t)->putJson('/api/admin/mesas/' . $this->mesa($this->resto, 1)->idmesa, ['nombre' => 'X', 'capacidad' => 2, 'zona' => 'X'])->assertStatus(404);
        $this->withToken($t)->getJson('/api/admin/reservas')->assertJsonCount(0);
    }

    public function test_crud_de_mesas_protege_reservas_futuras(): void
    {
        $t = $this->token();
        $nueva = $this->withToken($t)->postJson('/api/admin/mesas', ['nombre' => 'Mesa 9', 'capacidad' => 6, 'zona' => 'Terraza'])->assertCreated()->json('data.id');
        $this->withToken($t)->postJson('/api/admin/mesas', ['nombre' => 'Mesa 9', 'capacidad' => 2, 'zona' => 'X'])->assertStatus(422); // nombre repetido

        $this->reservar(['mesaId' => $nueva, 'personas' => 5])->assertCreated();
        $this->withToken($t)->putJson("/api/admin/mesas/$nueva", ['nombre' => 'Mesa 9', 'capacidad' => 4, 'zona' => 'Terraza'])->assertStatus(409);
        $this->withToken($t)->deleteJson("/api/admin/mesas/$nueva")->assertStatus(409);
        $this->withToken($t)->putJson("/api/admin/mesas/$nueva", ['nombre' => 'Mesa 9 VIP', 'capacidad' => 8, 'zona' => 'Terraza'])->assertOk()->assertJsonPath('data.nombre', 'Mesa 9 VIP');
    }

    public function test_horario_se_actualiza_y_cerrar_un_dia_impide_reservar(): void
    {
        $dias = collect(range(1, 7))->map(fn ($d) => ['dia' => $d, 'apertura' => '13:00', 'cierre' => '22:00', 'abierto' => $d !== 2])->all(); // cierra martes
        $this->withToken($this->token())->putJson('/api/admin/horario', ['dias' => $dias])->assertOk();
        $this->reservar()->assertStatus(422); // 2026-12-08 es martes
        $this->reservar(['fecha' => '2026-12-09', 'hora' => '13:00'])->assertCreated();
    }

    public function test_comensal_modifica_hasta_dos_horas_antes(): void
    {
        $id = $this->reservar()->json('data.id');
        $cred = ['dni' => '70123456', 'celular' => '987123456'];
        $this->postJson('/api/mis-reservas', $cred)->assertJsonCount(1, 'reservas');
        $this->postJson('/api/mis-reservas', ['dni' => '70123456', 'celular' => '900000000'])->assertJsonCount(0, 'reservas'); // celular incorrecto
        $this->putJson("/api/mis-reservas/$id", $cred + ['mesaId' => $this->mesa($this->resto, 2)->idmesa, 'fecha' => '2026-12-08', 'hora' => '13:30', 'personas' => 2])
            ->assertOk()->assertJsonPath('data.hora', '13:30');

        Carbon::setTestNow(Carbon::parse('2026-12-08 12:00', 'America/Lima')); // falta 1 h 30 min
        $this->putJson("/api/mis-reservas/$id", $cred + ['mesaId' => $this->mesa($this->resto, 2)->idmesa, 'fecha' => '2026-12-08', 'hora' => '20:00', 'personas' => 2])
            ->assertStatus(403);
        $this->patchJson("/api/mis-reservas/$id/estado", $cred + ['estado' => 'cancelada'])->assertOk()->assertJsonPath('data.estado', 'cancelada');
    }

    public function test_dni_con_dos_inasistencias_queda_bloqueado(): void
    {
        $c = Cliente::create(['dni' => '45678912', 'nombres' => 'Pedro', 'apellidos' => 'Ramos', 'telefono' => '911222333', 'correo' => 'p@x.pe', 'fechasistema' => '2026-11-01']);
        foreach (['2026-11-20', '2026-12-02'] as $f) {
            Reserva::create(['idrestaurante' => $this->resto->idrestaurante, 'cliente' => $c->idcliente, 'mesa' => $this->mesa($this->resto, 1)->idmesa,
                'fechareserva' => $f, 'horainicio' => '20:00', 'horafin' => '21:30', 'cantidadpersonas' => 2, 'estado' => 'no_asistio', 'fechasistema' => $f]);
        }
        $this->reservar(['dni' => '45678912', 'celular' => '911222333'])->assertStatus(403);
    }

    public function test_grupos_grandes_requieren_garantia(): void
    {
        $mesa8 = $this->mesa($this->resto, 3)->idmesa;
        $this->reservar(['mesaId' => $mesa8, 'personas' => 6])->assertStatus(422);
        $this->reservar(['mesaId' => $mesa8, 'personas' => 6, 'garantia' => ['operacion' => '01234567']])->assertCreated()->assertJsonPath('data.garantia.monto', 20);
    }

    public function test_el_comensal_no_puede_ocupar_una_mesa_demasiado_grande(): void
    {
        // 2 personas no pueden reservar la mesa de 8 (mejora de la ronda 2)
        $this->reservar(['personas' => 2, 'mesaId' => $this->mesa($this->resto, 3)->idmesa])
            ->assertStatus(422)->assertJsonPath('message', 'Mesa 3 es para 8 personas: elige una mesa más adecuada para 2.');
        // pero sí la de 2 o la de 4
        $this->reservar(['personas' => 2, 'mesaId' => $this->mesa($this->resto, 2)->idmesa])->assertCreated();
    }

    public function test_se_guarda_el_motivo_de_la_reserva(): void
    {
        $this->reservar(['motivo' => 'Aniversario: mesa tranquila'])->assertCreated()->assertJsonPath('data.motivo', 'Aniversario: mesa tranquila');
        $this->reservar(['dni' => '71234567', 'celular' => '912345678', 'motivo' => str_repeat('x', 151)])->assertStatus(422);
    }
}
