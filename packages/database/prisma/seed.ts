import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding SCTF database...');

  // --- Roles ---
  const roles = await Promise.all([
    prisma.rol.upsert({
      where: { codigo: 'ADMIN_FLOTA' },
      update: {},
      create: {
        codigo: 'ADMIN_FLOTA',
        nombre: 'Administrador de Flota',
        descripcion: 'Acceso total al sistema: gestión de usuarios, configuración y auditoría.',
      },
    }),
    prisma.rol.upsert({
      where: { codigo: 'OPERADOR_DESPACHO' },
      update: {},
      create: {
        codigo: 'OPERADOR_DESPACHO',
        nombre: 'Operador de Despacho',
        descripcion: 'Gestión operativa: viajes, mantenimiento, finanzas y telemetría.',
      },
    }),
    prisma.rol.upsert({
      where: { codigo: 'MECANICO_TALLER' },
      update: {},
      create: {
        codigo: 'MECANICO_TALLER',
        nombre: 'Mecánico de Taller',
        descripcion: 'Registro de mantenimientos y actualización de estado de vehículos.',
      },
    }),
  ]);

  console.log(`Roles creados: ${roles.map((r) => r.codigo).join(', ')}`);

  // --- Permisos ---
  const permisosData = [
    { codigo: 'vehiculos.leer', descripcion: 'Consultar vehículos' },
    { codigo: 'vehiculos.crear', descripcion: 'Crear vehículos' },
    { codigo: 'vehiculos.editar', descripcion: 'Editar vehículos' },
    { codigo: 'viajes.leer', descripcion: 'Consultar viajes' },
    { codigo: 'viajes.crear', descripcion: 'Crear viajes' },
    { codigo: 'viajes.editar', descripcion: 'Editar viajes' },
    { codigo: 'viajes.cerrar', descripcion: 'Cerrar viajes financieramente' },
    { codigo: 'viajes.reabrir', descripcion: 'Reabrir viajes cerrados' },
    { codigo: 'telemetria.leer', descripcion: 'Consultar telemetría' },
    { codigo: 'telemetria.ingestar', descripcion: 'Ingestar datos de telemetría' },
    { codigo: 'mantenimiento.leer', descripcion: 'Consultar mantenimientos' },
    { codigo: 'mantenimiento.crear', descripcion: 'Registrar mantenimientos' },
    { codigo: 'finanzas.leer', descripcion: 'Consultar finanzas' },
    { codigo: 'finanzas.editar', descripcion: 'Editar gastos e ingresos' },
    { codigo: 'finanzas.cerrar', descripcion: 'Cerrar financieramente' },
    { codigo: 'usuarios.gestionar', descripcion: 'Gestionar usuarios y roles' },
    { codigo: 'auditoria.leer', descripcion: 'Consultar auditoría' },
    { codigo: 'configuracion.editar', descripcion: 'Editar configuración del sistema' },
  ];

  const permisos = await Promise.all(
    permisosData.map((p) =>
      prisma.permiso.upsert({
        where: { codigo: p.codigo },
        update: {},
        create: p,
      }),
    ),
  );

  console.log(`Permisos creados: ${permisos.length}`);

  // --- Asignar todos los permisos a ADMIN_FLOTA ---
  const adminRol = roles.find((r) => r.codigo === 'ADMIN_FLOTA')!;
  await Promise.all(
    permisos.map((p) =>
      prisma.rolPermiso.upsert({
        where: { rolId_permisoId: { rolId: adminRol.id, permisoId: p.id } },
        update: {},
        create: { rolId: adminRol.id, permisoId: p.id },
      }),
    ),
  );

  // --- Asignar permisos operativos a OPERADOR_DESPACHO ---
  const operadorRol = roles.find((r) => r.codigo === 'OPERADOR_DESPACHO')!;
  const operadorPermisos = permisos.filter(
    (p) => !p.codigo.startsWith('usuarios.') && p.codigo !== 'configuracion.editar',
  );
  await Promise.all(
    operadorPermisos.map((p) =>
      prisma.rolPermiso.upsert({
        where: { rolId_permisoId: { rolId: operadorRol.id, permisoId: p.id } },
        update: {},
        create: { rolId: operadorRol.id, permisoId: p.id },
      }),
    ),
  );

  // --- Asignar permisos limitados a MECANICO_TALLER ---
  const mecanicoRol = roles.find((r) => r.codigo === 'MECANICO_TALLER')!;
  const mecanicoPermisos = permisos.filter((p) =>
    ['vehiculos.leer', 'mantenimiento.leer', 'mantenimiento.crear', 'telemetria.leer'].includes(
      p.codigo,
    ),
  );
  await Promise.all(
    mecanicoPermisos.map((p) =>
      prisma.rolPermiso.upsert({
        where: { rolId_permisoId: { rolId: mecanicoRol.id, permisoId: p.id } },
        update: {},
        create: { rolId: mecanicoRol.id, permisoId: p.id },
      }),
    ),
  );

  console.log('Permisos asignados a roles.');

  // --- Usuario administrador por defecto ---
  const adminUser = await prisma.usuario.upsert({
    where: { email: 'admin@sctf.local' },
    update: {},
    create: {
      email: 'admin@sctf.local',
      nombre: 'Administrador SCTF',
      passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$placeholder', // Reemplazar en producción
    },
  });

  await prisma.usuarioRol.upsert({
    where: { usuarioId_rolId: { usuarioId: adminUser.id, rolId: adminRol.id } },
    update: {},
    create: { usuarioId: adminUser.id, rolId: adminRol.id },
  });

  console.log(`Usuario admin creado: ${adminUser.email}`);

  // Categorías de gastos necesarias para registrar movimientos desde una base nueva.
  for (const category of [
    { nombre: 'Combustible', tipo: 'VARIABLE' },
    { nombre: 'Peaje', tipo: 'VARIABLE' },
    { nombre: 'Alimentación', tipo: 'VARIABLE' },
    { nombre: 'Seguro', tipo: 'FIJO' },
    { nombre: 'Impuesto Vehicular', tipo: 'FIJO' },
  ]) {
    await prisma.categoriaGasto.upsert({
      where: { nombre: category.nombre },
      update: {},
      create: category,
    });
  }

  // --- Conductor de prueba ---
  const conductor = await prisma.conductor.upsert({
    where: { identificacion: 'DOC-001' },
    update: {},
    create: {
      nombre: 'Juan Pérez',
      identificacion: 'DOC-001',
      licencia: 'B1-12345',
      vencimientoLicencia: new Date('2027-12-31'),
    },
  });

  // --- Vehículo de prueba (placa tiene unique index parcial, usamos findFirst + create) ---
  let vehiculo = await prisma.vehiculo.findFirst({ where: { placa: 'ABC-123', activo: true } });
  if (!vehiculo) {
    vehiculo = await prisma.vehiculo.create({
      data: {
        placa: 'ABC-123',
        marca: 'Toyota',
        modelo: 'Hilux',
        tipo: 'CAMIONETA',
        anio: 2024,
        odometroInicialKm: 0,
        odometroActualKm: 15000.5,
        estado: 'DISPONIBLE',
        conductorId: conductor.id,
      },
    });
  }

  // --- Dispositivo de prueba (MOBILE_GPS) ---
  let dispositivo = await prisma.dispositivo.findUnique({ where: { serie: 'MOBILE-001' } });
  if (!dispositivo) {
    dispositivo = await prisma.dispositivo.create({
      data: {
        tipoFuente: 'MOBILE_GPS',
        fabricante: 'SCTF',
        modelo: 'Mobile App',
        serie: 'MOBILE-001',
        // Development-only key: sctf_dev_device_key (SHA-256; rotate outside local environments).
        credencialHash: '0720c7bdbfd62fd34c274da8164a9c270b0a1836aee473de17ad12e4b8e22d98',
        vehiculoId: vehiculo.id,
        conductorId: conductor.id,
      },
    });
  }

  console.log(`Datos de prueba: vehículo ${vehiculo.placa}, conductor ${conductor.nombre}, dispositivo ${dispositivo.serie}`);

  console.log('Seed completado exitosamente.');
}

main()
  .catch((e) => {
    console.error('Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
