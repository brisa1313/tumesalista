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

// CRUD de clientes desde el panel y procedimiento almacenado Listareservas
class ClientesApiTest extends TestCase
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

    private array $ana = ['dni' => '45678912', 'nombres' => 'Ana', 'apellidos' => 'Torres Paz', 'celular' => '987654321', 'correo' => 'ana@correo.pe'];

    public function test_crud_completo_de_clientes(): void
    {
        $id = $this->api('POST', '/admin/clientes', $this->ana)->assertCreated()->json('data.id');
        $this->api('GET', '/admin/clientes')->assertOk()->assertJsonFragment(['dni' => '45678912', 'reservas' => 0]);
        $this->api('PUT', "/admin/clientes/$id", ['celular' => '912345678'] + $this->ana)->assertOk()->assertJsonPath('data.celular', '912345678');
        $this->api('DELETE', "/admin/clientes/$id")->assertOk();
        $this->api('GET', '/admin/clientes')->assertOk()->assertJsonCount(0);
    }

    public function test_cliente_vacio_o_dni_repetido_se_rechaza(): void
    {
        $this->api('POST', '/admin/clientes', ['dni' => '', 'nombres' => ' ', 'apellidos' => '', 'celular' => '', 'correo' => ''])
            ->assertStatus(422)->assertJsonValidationErrors(['dni', 'nombres', 'apellidos', 'celular', 'correo']);
        $this->api('POST', '/admin/clientes', $this->ana)->assertCreated();
        $this->api('POST', '/admin/clientes', ['nombres' => 'Otra'] + $this->ana)->assertStatus(422)->assertJsonPath('errors.dni.0', 'Ya existe un cliente con ese DNI.');
    }

    public function test_no_se_elimina_un_cliente_con_reservas_y_el_listado_trae_nombres(): void
    {
        $r = $this->postJson('/api/reservas', ['restauranteId' => $this->resto->idrestaurante, 'mesaId' => 1, 'fecha' => '2026-12-09', 'hora' => '20:00', 'personas' => 2] + $this->ana)->assertCreated();
        $id = $this->api('GET', '/admin/clientes')->assertOk()->assertJsonPath('0.reservas', 1)->json('0.id');
        $this->api('DELETE', "/admin/clientes/$id")->assertStatus(422)->assertJsonPath('message', 'No se puede eliminar: el cliente tiene 1 reserva registrada. Puedes modificar sus datos.');
        $this->api('GET', '/admin/listareservas')->assertOk()->assertJsonFragment(['nombres' => 'Ana', 'nombremessa' => 'Mesa 1', 'restaurante' => 'Nonna']);
        $this->getJson('/api/listareservas')->assertOk()->assertJsonCount(1);
    }
}
