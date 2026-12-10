import { hoyISO, sumarDias, diaSemana, aHora, aMinutos } from '../../utils/fechas'
import { REGLAS, turnosDelDia, seCruzan } from '../../utils/reglas'

// Datos de demostración: los mismos que crea el seeder de Laravel (DatabaseSeeder.php)
const R = [
  ['nonna', 'La Nonna Trattoria', 'Italiana', 'Miraflores', '#8E1825', 'Pastas frescas y pizzas a la leña.', 'Av. Larco 812, Miraflores', '01 445 1290', '987112334', 'reservas@lanonna.pe', '@lanonna.pe',
    [[2, 'Ventana'], [2, 'Ventana'], [4, 'Salón'], [4, 'Salón'], [4, 'Salón'], [6, 'Terraza'], [6, 'Terraza'], [8, 'Privado'], [10, 'Privado']], ['admin.nonna', 'nonna123', 'Giulia Rossi'], ['12:00', '23:00', [1, 2, 3, 4, 5, 6, 7]]],
  ['norteno', 'Sabor Norteño', 'Criolla', 'Barranco', '#3D2722', 'Cabrito, arroz con pato y ceviche de mero.', 'Jr. Grau 245, Barranco', '01 247 3388', '955410220', 'hola@sabornorteno.pe', '@sabornorteno',
    [[2, 'Barra'], [4, 'Salón'], [4, 'Salón'], [6, 'Salón'], [6, 'Patio'], [10, 'Patio'], [8, 'Salón']], ['admin.norteno', 'norte123', 'Martín Aguilar'], ['12:00', '22:30', [2, 3, 4, 5, 6, 7]]],
  ['sakura', 'Sakura Nikkei', 'Nikkei', 'San Isidro', '#C8D9EC', 'Makis, tiraditos y cocina fusión.', 'Calle Las Begonias 430, San Isidro', '01 421 6070', '944870115', 'contacto@sakuranikkei.pe', '@sakura.nikkei',
    [[2, 'Barra sushi'], [2, 'Barra sushi'], [2, 'Barra sushi'], [4, 'Salón'], [4, 'Salón'], [6, 'Privado'], [8, 'Privado'], [10, 'Privado']], ['admin.sakura', 'sakura123', 'Kenji Tanaka'], ['12:30', '23:00', [1, 2, 3, 4, 5, 6]]],
  ['brasa', 'Brasa & Leña', 'Parrillas', 'Surco', '#FFEDAD', 'Cortes a la parrilla y pollo a la brasa.', 'Av. Primavera 1550, Surco', '01 372 9014', '966302781', 'reservas@brasaylena.pe', '@brasaylena',
    [[4, 'Salón'], [4, 'Salón'], [4, 'Salón'], [6, 'Terraza'], [6, 'Terraza'], [8, 'Terraza'], [12, 'Familiar']], ['admin.brasa', 'brasa123', 'Rocío Vargas'], ['12:00', '23:30', [1, 2, 3, 4, 5, 6, 7]]],
]
const CARTAS = {
  nonna: [['Entradas', 'Bruschetta clásica', 'Pan de masa madre, tomate, albahaca y aceite de oliva.', 22], ['Entradas', 'Burrata con pesto', 'Burrata cremosa, tomates cherry y pesto de la casa.', 38],
    ['Platos de fondo', 'Fettuccine Alfredo', 'Pasta fresca en salsa de mantequilla y parmesano.', 46], ['Platos de fondo', 'Pizza Margherita', 'Masa a la leña, mozzarella fior di latte y albahaca.', 42],
    ['Platos de fondo', 'Lasagna de la Nonna', 'Ragú de carne cocido 6 horas y bechamel.', 52], ['Postres', 'Tiramisú', 'Receta tradicional con café y mascarpone.', 24], ['Bebidas', 'Limonada de hierbabuena', 'Jarra de 1 litro.', 18], ['Bebidas con alcohol', 'Vino tinto de la casa', 'Copa de 150 ml.', 24], ['Bebidas con alcohol', 'Vino blanco Pinot Grigio', 'Copa de 150 ml.', 26], ['Bebidas con alcohol', 'Chianti Clásico', 'Botella de 750 ml.', 95], ['Bebidas con alcohol', 'Sangría de la Nonna', 'Jarra de 1 litro con frutas de estación.', 58]],
  norteno: [['Entradas', 'Ceviche de mero', 'Leche de tigre, camote glaseado y choclo.', 48], ['Entradas', 'Causa de cangrejo', 'Papa amarilla, palta y pulpa de cangrejo.', 34],
    ['Platos de fondo', 'Seco de cabrito', 'Con frejoles a la norteña y arroz.', 56], ['Platos de fondo', 'Arroz con pato', 'Pato confitado y arroz verde al culantro.', 54],
    ['Postres', 'King Kong de manjar', 'Galleta, manjar blanco y dulce de piña.', 16], ['Bebidas', 'Chicha morada', 'Jarra de 1 litro.', 16], ['Bebidas con alcohol', 'Chicha de jora', 'Jarra de 1 litro, receta norteña.', 22], ['Bebidas con alcohol', 'Cusqueña rubia', 'Botella de 620 ml.', 15], ['Bebidas con alcohol', 'Cusqueña negra', 'Botella de 620 ml.', 16]],
  sakura: [['Entradas', 'Gyozas de cerdo', '6 unidades con salsa ponzu.', 28], ['Entradas', 'Tiradito nikkei', 'Pesca del día, salsa acevichada y ajonjolí.', 42],
    ['Platos de fondo', 'Maki acevichado', '10 cortes de langostino y palta.', 39], ['Platos de fondo', 'Ramen tonkotsu', 'Caldo de cerdo, chashu y huevo marinado.', 45],
    ['Postres', 'Mochi de lúcuma', '3 unidades.', 20], ['Bebidas', 'Té verde helado', 'Vaso de 500 ml.', 12], ['Bebidas con alcohol', 'Sake caliente', 'Tokkuri de 180 ml.', 32], ['Bebidas con alcohol', 'Sake frío premium', 'Botella de 300 ml.', 55], ['Bebidas con alcohol', 'Cerveza Asahi Super Dry', 'Botella de 330 ml.', 18], ['Bebidas con alcohol', 'Cerveza Sapporo Premium', 'Lata de 355 ml.', 18], ['Bebidas con alcohol', 'Cerveza Kirin Ichiban', 'Botella de 330 ml.', 18]],
  brasa: [['Entradas', 'Anticuchos de corazón', 'Con papa dorada y choclo.', 32], ['Entradas', 'Chorizo parrillero', 'Con chimichurri de la casa.', 26],
    ['Platos de fondo', 'Pollo a la brasa (1/4)', 'Papas fritas y ensalada.', 29], ['Platos de fondo', 'Bife de chorizo 400 g', 'Con guarnición a elección.', 79],
    ['Platos de fondo', 'Parrilla familiar', 'Para 4: cortes, chorizo, pollo y guarniciones.', 189], ['Postres', 'Suspiro limeño', 'Clásico de la casa.', 18], ['Bebidas', 'Jarra de maracuyá', '1 litro.', 18], ['Bebidas con alcohol', 'Sangría', 'Jarra de 1 litro.', 55], ['Bebidas con alcohol', 'Cerveza nacional', 'Botella de 620 ml.', 14], ['Bebidas con alcohol', 'Pisco sour', 'Clásico, con pisco quebranta.', 26]],
}
const PROMOS = {
  nonna: [['Martes de pasta', 'Todas las pastas con descuento.', '-20%', 'Martes', 45, true], ['Pizza 2x1', 'En pizzas clásicas, solo en salón.', '2x1', 'Lunes a jueves', 20, true]],
  norteno: [['Almuerzo norteño', 'Entrada + fondo + chicha.', 'S/ 45', 'Martes a viernes', 30, true]],
  sakura: [['Happy hour de makis', 'Segundo maki a mitad de precio de 17:00 a 19:00.', '-50%', 'Lunes a viernes', 25, true]],
  brasa: [['Domingo familiar', 'Parrilla familiar + jarra gratis.', 'Jarra gratis', 'Domingos', 60, true], ['Combo pareja', '1/2 pollo + papas + 2 bebidas.', 'S/ 59', 'Todos los días', 15, false]],
}

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const elegir = (r, pesos) => { let x = r() * pesos.reduce((a, b) => a + b, 0); const i = pesos.findIndex((p) => (x -= p) < 0); return i < 0 ? pesos.length - 1 : i }

export function datosIniciales() {
  const hoy = hoyISO()
  const db = { restaurantes: [], mesas: [], admins: [], horarios: [], platos: [], promos: [], bloqueos: [], reservas: [], seq: 1 }
  const id = () => db.seq++
  R.forEach(([slug, nombre, tipo, distrito, color, descripcion, direccion, telefono, whatsapp, correo, redes, mesas, admin, horario], i) => {
    const rid = i + 1
    db.restaurantes.push({ id: rid, slug, nombre, tipo, distrito, color, descripcion, direccion, telefono, whatsapp, correo, redes })
    db.admins.push({ usuario: admin[0], clave: admin[1], nombre: admin[2], restauranteId: rid })
    for (let d = 1; d <= 7; d++) db.horarios.push({ restauranteId: rid, dia: d, apertura: horario[0], cierre: horario[1], abierto: horario[2].includes(d) })
    mesas.forEach(([capacidad, zona], k) => db.mesas.push({ id: id(), restauranteId: rid, nombre: `Mesa ${k + 1}`, capacidad, zona, descripcion: '', codigo: `${slug.toUpperCase()}-${k + 1}`, activa: true }))
    CARTAS[slug].forEach(([categoria, n, d, precio]) => db.platos.push({ id: id(), restauranteId: rid, nombre: n, descripcion: d, categoria, precio, disponible: true }))
    PROMOS[slug].forEach(([titulo, d, etiqueta, dias, vig, activa]) => db.promos.push({ id: id(), restauranteId: rid, titulo, descripcion: d, etiqueta, dias, hasta: sumarDias(hoy, vig), activa }))
  })

  // ~5 meses de historial con picos de almuerzo y cena
  const r = rng(2026)
  const NOMBRES = ['Lucía', 'Carlos', 'Ana', 'Jorge', 'Rosa', 'Pedro', 'Andrea', 'Diego', 'Valeria', 'Miguel', 'Camila', 'Luis', 'Sofía', 'José', 'María', 'Renzo']
  const APELLIDOS = ['Torres', 'Quispe', 'Rojas', 'Silva', 'Medina', 'Ramos', 'Paz', 'Flores', 'Castillo', 'Huamán', 'Vargas', 'Chávez', 'Mendoza', 'Salazar']
  const PESO = { '13:00': 6, '13:30': 7, '14:00': 5, '12:30': 3, '14:30': 3, '19:30': 4, '20:00': 7, '20:30': 6, '21:00': 4 }
  db.restaurantes.forEach((resto, ri) => {
    const mesas = db.mesas.filter((m) => m.restauranteId === resto.id).sort((a, b) => a.capacidad - b.capacidad)
    const horario = db.horarios.filter((h) => h.restauranteId === resto.id)
    for (let d = -150; d <= 10; d++) {
      const fecha = sumarDias(hoy, d)
      const turnos = turnosDelDia(horario, fecha)
      if (!turnos.length) continue
      const pesos = turnos.map((h) => PESO[h] ?? 1)
      const dow = diaSemana(fecha)
      const base = dow === 5 || dow === 6 ? 7 : dow === 7 ? 6 : dow === 1 ? 2 : 3
      const total = Math.max(0, Math.round(base + ri - 1 + (r() * 3 - 1) + (d > 0 ? -2 : 0)))
      for (let i = 0; i < total; i++) {
        const hora = turnos[elegir(r, pesos)]
        const tipo = elegir(r, dow === 7 ? [3, 3, 4] : [5, 3, 2])
        const personas = tipo === 0 ? (r() < 0.8 ? 2 : 1) : tipo === 1 ? 3 + Math.round(r()) : 5 + Math.floor(r() * 4)
        const mesa = mesas.find((m) => m.capacidad >= personas && !db.reservas.some((x) => x.mesaId === m.id && x.fecha === fecha && seCruzan(x.hora, hora)))
        if (!mesa) continue
        const x = r()
        const estado = d < 0 ? (x < 0.08 ? 'cancelada' : x < 0.15 ? 'no_asistio' : 'atendida') : r() < 0.6 ? 'confirmada' : 'pendiente'
        const nom = NOMBRES[Math.floor(r() * NOMBRES.length)]
        const dni = String(40000000 + Math.floor(r() * 39999999))
        db.reservas.push({ id: id(), restauranteId: resto.id, mesaId: mesa.id, fecha, hora, horaFin: aHora(aMinutos(hora) + REGLAS.DURACION_MIN), personas, estado, motivo: '', garantia: null,
          dni, nombres: nom, apellidos: `${APELLIDOS[Math.floor(r() * 14)]} ${APELLIDOS[Math.floor(r() * 14)]}`,
          celular: '9' + String(Math.floor(r() * 1e8)).padStart(8, '0'), correo: `${nom.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}${dni}@correo.pe` })
      }
    }
  })
  // Horarios llenos desde ya (próximos 10 días): el almuerzo de las 13:30 copado en todas las mesas
  // y, viernes y sábado, las mesas grandes a las 19:30. Así el comensal ve horarios tachados (igual que el seeder).
  let k = 0
  db.restaurantes.forEach((resto) => {
    const mesas = db.mesas.filter((m) => m.restauranteId === resto.id)
    const horario = db.horarios.filter((h) => h.restauranteId === resto.id)
    for (let d = 0; d <= 10; d++) {
      const fecha = sumarDias(hoy, d)
      const turnos = turnosDelDia(horario, fecha)
      const llenar = [['13:30', () => true]]
      if ([5, 6].includes(diaSemana(fecha))) llenar.push(['19:30', (m) => m.capacidad >= 6])
      for (const [hora, filtro] of llenar) {
        if (!turnos.includes(hora)) continue
        for (const mesa of mesas.filter(filtro)) {
          if (db.reservas.some((x) => x.mesaId === mesa.id && x.fecha === fecha && !['cancelada', 'no_asistio'].includes(x.estado) && seCruzan(x.hora, hora))) continue
          const nom = NOMBRES[k % NOMBRES.length], dni = String(30000000 + k * 7919)
          db.reservas.push({ id: id(), restauranteId: resto.id, mesaId: mesa.id, fecha, hora, horaFin: aHora(aMinutos(hora) + REGLAS.DURACION_MIN),
            personas: mesa.capacidad >= 6 ? mesa.capacidad - 1 : mesa.capacidad, estado: 'confirmada', motivo: '', garantia: null,
            dni, nombres: nom, apellidos: `${APELLIDOS[k % 14]} ${APELLIDOS[(k * 5) % 14]}`, celular: '9' + String(10000000 + k * 104729).slice(-8),
            correo: `${nom.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}${dni}@correo.pe` })
          k++
        }
      }
    }
  })
  // Cliente de demostración con 2 inasistencias recientes: su DNI aparece bloqueado
  ;[-12, -5].forEach((d) => {
    const fecha = sumarDias(hoy, d)
    const mesa = db.mesas.filter((m) => m.restauranteId === 1).find((m) => !db.reservas.some((x) => x.mesaId === m.id && x.fecha === fecha && seCruzan(x.hora, '16:30')))
    db.reservas.push({ id: id(), restauranteId: 1, mesaId: mesa.id, fecha, hora: '16:30', horaFin: '18:00', personas: 2, estado: 'no_asistio', motivo: '', garantia: null,
      dni: '45678912', nombres: 'Pedro', apellidos: 'Ramos Díaz', celular: '911222333', correo: 'pedro.ramos@correo.pe' })
  })
  return db
}
