<?php

namespace Tests\Feature;

use App\Models\Horario;
use App\Models\Mesa;
use App\Models\Restaurante;
use App\Models\UsuarioAdmin;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

// Criterio 5 de la rúbrica: datos vacíos/nulos y unicidad en todos los formularios del panel
class ValidacionesTest extends TestCase
{
    use RefreshDatabase;

    private string $token;
    private Restaurante $resto;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow(Carbon::parse('2026-12-07 10:00', 'America/Lima'));
        $this->resto = Restaurante::create(['slug' => 'nonna', 'nombre' => 'Nonna', 'tipo' => 'X', 'distrito' => 'Lima', 'descripcion' => '',
            'direccion' => '', 'telefono' => '', 'whatsapp' => '', 'correo' => 'n@x.pe']);
        foreach (range(1, 7) as $d) Horario::create(['idrestaurante' => $this->resto->idrestaurante, 'dia' => $d, 'apertura' => '12:00', 'cierre' => '23:00', 'abierto' => 1]);
        Mesa::create(['idrestaurante' => $this->resto->idrestaurante, 'codigoinventario' => 'n-1', 'nombremessa' => 'Mesa 1', 'ubicacionmesa' => 'Salón', 'cantidadsillas' => 4, 'fecharegistro' => '2026-12-01']);
        UsuarioAdmin::create(['idrestaurante' => $this->resto->idrestaurante, 'usuario' => 'admin.nonna', 'clave' => Hash::make('clave123'), 'nombre' => 'Admin']);
        $this->token = $this->postJson('/api/login', ['usuario' => 'admin.nonna', 'clave' => 'clave123'])->json('data.token');
    }

    private function api(string $metodo, string $ruta, array $datos = [])
    {
        return $this->withToken($this->token)->json($metodo, "/api$ruta", $datos);
    }

    public function test_campos_vacios_se_rechazan_con_mensaje_en_espanol(): void
    {
        $this->api('POST', '/admin/mesas', ['nombre' => '   ', 'capacidad' => null, 'zona' => ''])
            ->assertStatus(422)->assertJsonValidationErrors(['nombre', 'capacidad', 'zona'])
            ->assertJsonPath('errors.nombre.0', 'El campo nombre es obligatorio.');
        $this->api('POST', '/admin/platos', ['nombre' => '', 'precio' => '', 'categoria' => 'Postres', 'disponible' => true])
            ->assertStatus(422)->assertJsonValidationErrors(['nombre', 'precio']);
        $this->api('POST', '/admin/promociones', ['titulo' => '', 'etiqueta' => '', 'dias' => 'Lunes', 'hasta' => '2026-12-20', 'activa' => true])
            ->assertStatus(422)->assertJsonValidationErrors(['titulo', 'etiqueta']);
        $this->api('POST', '/admin/bloqueos', ['mesaId' => null, 'fecha' => '2026-12-10', 'desde' => '18:00', 'hasta' => '20:00', 'motivo' => ''])
            ->assertStatus(422)->assertJsonValidationErrors(['mesaId', 'motivo']);
        $this->postJson('/api/login', ['usuario' => '', 'clave' => ''])->assertStatus(422)->assertJsonValidationErrors(['usuario', 'clave']);
        $this->postJson('/api/reservas', [])->assertStatus(422)->assertJsonValidationErrors(['dni', 'nombres', 'apellidos', 'celular', 'correo']);
    }

    public function test_no_se_repiten_mesas_aunque_cambien_mayusculas(): void
    {
        $this->api('POST', '/admin/mesas', ['nombre' => ' mesa 1 ', 'capacidad' => 2, 'zona' => 'Terraza'])
            ->assertStatus(422)->assertJsonPath('message', 'Ya existe una mesa con ese nombre.');
        $this->api('POST', '/admin/mesas', ['nombre' => 'Mesa 2', 'capacidad' => 2, 'zona' => 'Terraza'])->assertStatus(201);
    }

    public function test_no_se_repiten_platos_ni_al_editar(): void
    {
        $plato = fn ($n) => ['nombre' => $n, 'precio' => 30, 'categoria' => 'Postres', 'disponible' => true, 'descripcion' => ''];
        $this->api('POST', '/admin/platos', $plato('Tiramisú'))->assertStatus(201);
        $id = $this->api('POST', '/admin/platos', $plato('Panna cotta'))->assertStatus(201)->json('data.id');
        $this->api('POST', '/admin/platos', $plato('TIRAMISÚ'))->assertStatus(422);
        $this->api('PUT', "/admin/platos/$id", $plato('tiramisú'))->assertStatus(422)->assertJsonValidationErrors(['nombre']);
    }

    public function test_no_se_repiten_promociones(): void
    {
        $promo = ['titulo' => 'Martes de pasta', 'etiqueta' => '-20%', 'dias' => 'Martes', 'hasta' => '2026-12-31', 'activa' => true];
        $this->api('POST', '/admin/promociones', $promo)->assertStatus(201);
        $this->api('POST', '/admin/promociones', ['titulo' => 'martes de pasta '] + $promo)
            ->assertStatus(422)->assertJsonPath('message', 'Ya tienes una promoción con ese título.');
    }

    public function test_no_se_bloquea_dos_veces_la_misma_mesa_en_el_mismo_horario(): void
    {
        $mesa = Mesa::first()->idmesa;
        $b = ['mesaId' => $mesa, 'fecha' => '2026-12-11', 'desde' => '18:00', 'hasta' => '22:00', 'motivo' => 'Mantenimiento'];
        $this->api('POST', '/admin/bloqueos', $b)->assertStatus(201);
        $this->api('POST', '/admin/bloqueos', ['desde' => '20:00', 'hasta' => '23:00'] + $b)
            ->assertStatus(422)->assertJsonPath('message', 'Esa mesa ya está bloqueada de 18:00 a 22:00 ese día.');
        $this->api('POST', '/admin/bloqueos', ['desde' => '22:00', 'hasta' => '23:00'] + $b)->assertStatus(201);
    }
}
