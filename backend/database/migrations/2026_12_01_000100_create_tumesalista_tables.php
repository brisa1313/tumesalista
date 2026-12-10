<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Base de datos de tumesalista.pe
 * Se mantienen los nombres de la BD de clase (cliente, mesa, platos, reserva, horario)
 * y se agregan restaurantes, usuarios administradores, bloqueos de mesa y promociones.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('restaurante', function (Blueprint $t) {
            $t->id('idrestaurante');
            $t->string('slug', 30)->unique();          // identificador corto: nonna, norteno...
            $t->string('nombre', 100);
            $t->string('tipo', 50);
            $t->string('distrito', 60);
            $t->string('descripcion', 200);
            $t->string('direccion', 150);
            $t->string('telefono', 20);
            $t->string('whatsapp', 20);
            $t->string('correo', 100);
            $t->string('redes', 60)->nullable();
            $t->string('color', 7)->default('#8E1825');
            $t->tinyInteger('estado')->default(1);
        });

        Schema::create('usuario_admin', function (Blueprint $t) {
            $t->id('idusuario');
            $t->foreignId('idrestaurante')->constrained('restaurante', 'idrestaurante');
            $t->string('usuario', 50)->unique();
            $t->string('clave');                        // hash bcrypt, nunca texto plano
            $t->string('nombre', 100);
            $t->string('api_token', 64)->nullable()->unique(); // token de sesión (hash sha256)
            $t->tinyInteger('estado')->default(1);
        });

        // Horario de atención por día (1 = lunes ... 7 = domingo)
        Schema::create('horario', function (Blueprint $t) {
            $t->id('idhorario');
            $t->foreignId('idrestaurante')->constrained('restaurante', 'idrestaurante')->cascadeOnDelete();
            $t->tinyInteger('dia');
            $t->string('apertura', 5)->default('12:00');
            $t->string('cierre', 5)->default('23:00');
            $t->tinyInteger('abierto')->default(1);
            $t->unique(['idrestaurante', 'dia']);
        });

        Schema::create('mesa', function (Blueprint $t) {
            $t->id('idmesa');
            $t->foreignId('idrestaurante')->constrained('restaurante', 'idrestaurante');
            $t->string('codigoinventario', 20);
            $t->string('nombremessa', 30);             // mismo nombre de columna que la BD de clase
            $t->string('descripcionmesa', 150)->default('');
            $t->string('ubicacionmesa', 100);          // zona: Ventana, Salón, Terraza...
            $t->integer('cantidadsillas');
            $t->date('fecharegistro');
            $t->integer('usuario')->default(1);
            $t->tinyInteger('estadouso')->default(1);
            $t->tinyInteger('estadogeneral')->default(1); // 0 = dada de baja
            $t->unique(['idrestaurante', 'nombremessa']);
        });

        // Bloqueos: mantenimiento, evento privado, etc. La mesa no se puede reservar en ese rango
        Schema::create('bloqueo_mesa', function (Blueprint $t) {
            $t->id('idbloqueo');
            $t->foreignId('idmesa')->constrained('mesa', 'idmesa')->cascadeOnDelete();
            $t->date('fecha');
            $t->string('horainicio', 5);
            $t->string('horafin', 5);
            $t->string('motivo', 150);
        });

        Schema::create('cliente', function (Blueprint $t) {
            $t->id('idcliente');
            $t->string('dni', 8)->unique();
            $t->string('nombres', 100);
            $t->string('apellidos', 100)->default('');
            $t->string('telefono', 20);
            $t->string('correo', 100);
            $t->date('fechasistema');
            $t->integer('usuario')->default(1);
            $t->tinyInteger('estadocliente')->default(1);
            $t->unsignedBigInteger('idrestaurante')->nullable(); // restaurante que lo registró desde el panel (null = se registró al reservar)
        });

        Schema::create('reserva', function (Blueprint $t) {
            $t->id('idreserva');
            $t->foreignId('idrestaurante')->constrained('restaurante', 'idrestaurante');
            $t->foreignId('cliente')->constrained('cliente', 'idcliente');
            $t->foreignId('mesa')->constrained('mesa', 'idmesa');
            $t->date('fechareserva');
            $t->string('horainicio', 5);
            $t->string('horafin', 5);
            $t->integer('cantidadpersonas');
            $t->string('motivo', 200)->default('');
            $t->string('tipopago', 50)->default('En el local');
            $t->string('garantia_operacion', 12)->nullable();
            $t->decimal('garantia_monto', 6, 2)->nullable();
            $t->string('estado', 15)->default('pendiente'); // pendiente, confirmada, atendida, cancelada, no_asistio
            $t->date('fechasistema');
            $t->integer('usuario')->default(1);
            $t->tinyInteger('estadoreserva')->default(1);
            $t->index(['idrestaurante', 'fechareserva']);
        });

        Schema::create('platos', function (Blueprint $t) {
            $t->id('idplato');
            $t->foreignId('idrestaurante')->constrained('restaurante', 'idrestaurante');
            $t->string('nombreplato', 100);
            $t->string('descripcion', 200)->default('');
            $t->string('categoria', 50);
            $t->decimal('precio', 8, 2);
            $t->tinyInteger('estadoplato')->default(1);  // 1 disponible, 0 agotado
            $t->unique(['idrestaurante', 'nombreplato']);
        });

        Schema::create('promocion', function (Blueprint $t) {
            $t->id('idpromocion');
            $t->foreignId('idrestaurante')->constrained('restaurante', 'idrestaurante');
            $t->string('titulo', 100);
            $t->string('descripcion', 200)->default('');
            $t->string('etiqueta', 20);
            $t->string('dias', 60)->default('Todos los días');
            $t->date('hasta');
            $t->tinyInteger('activa')->default(1);
        });

        // Procedimiento almacenado de clase: une reserva, cliente y mesa y devuelve nombres en lugar de códigos.
        // p_restaurante = NULL lista todos los restaurantes. (Solo MySQL; en las pruebas con SQLite el modelo usa una consulta equivalente.)
        if (DB::getDriverName() === 'mysql') {
            DB::unprepared('DROP PROCEDURE IF EXISTS Listareservas');
            DB::unprepared(<<<'SQL'
CREATE PROCEDURE Listareservas(IN p_restaurante INT)
BEGIN
    SELECT r.idreserva, re.nombre AS restaurante, r.fechareserva, r.horainicio, r.horafin,
           c.dni, c.nombres, c.apellidos, c.telefono, m.nombremessa, m.ubicacionmesa,
           r.cantidadpersonas, r.motivo, r.tipopago, r.estado
    FROM reserva r
    INNER JOIN cliente c ON c.idcliente = r.cliente
    INNER JOIN mesa m ON m.idmesa = r.mesa
    INNER JOIN restaurante re ON re.idrestaurante = r.idrestaurante
    WHERE p_restaurante IS NULL OR r.idrestaurante = p_restaurante
    ORDER BY r.fechareserva DESC, r.horainicio DESC;
END
SQL);
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'mysql') DB::unprepared('DROP PROCEDURE IF EXISTS Listareservas');
        foreach (['promocion', 'platos', 'reserva', 'cliente', 'bloqueo_mesa', 'mesa', 'horario', 'usuario_admin', 'restaurante'] as $tabla) {
            Schema::dropIfExists($tabla);
        }
    }
};
