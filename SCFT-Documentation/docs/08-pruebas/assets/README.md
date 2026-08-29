# Assets de Prueba — SCTF

> **Fase:** 08. Pruebas
> **Versión:** 1.0
> **Propósito:** Fixtures, helpers y datos compartidos para todas las capas de prueba

---

## 1. Estructura de Directorios

```
docs/08-pruebas/
├── test-strategy.md          # Estrategia de pruebas
├── mapeo-ca-tc.md            # Mapeo CA↔TC
├── assets/
│   ├── fixtures/             # Datos de prueba canónicos
│   │   ├── 01-usuarios.json
│   │   ├── 02-flota.json
│   │   ├── 03-viajes.json
│   │   ├── 04-finanzas.json
│   │   ├── 05-telemetria.json
│   │   └── 06-mantenimiento.json
│   ├── helpers/              # Funciones auxiliares
│   │   ├── api-helpers.md
│   │   ├── db-helpers.md
│   │   └── telemetry-helpers.md
│   └── seeds/                # Scripts de inicialización
│       ├── seed-completo.sql
│       └── seed-telemetria.sql
```

---

## 2. Fixtures Canónicos

### 2.1 Usuarios (`01-usuarios.json`)

```json
{
  "usuarios": [
    {
      "id": 1,
      "email": "admin@sctf.test",
      "nombre": "Administrador Test",
      "password": "Admin123!",
      "roles": ["ADMIN_FLOTA"],
      "activo": true
    },
    {
      "id": 2,
      "email": "despacho@sctf.test",
      "nombre": "Operador Despacho Test",
      "password": "Despacho123!",
      "roles": ["OPERADOR_DESPACHO"],
      "activo": true
    },
    {
      "id": 3,
      "email": "finanzas@sctf.test",
      "nombre": "Gestor Financiero Test",
      "password": "Finanzas123!",
      "roles": ["GESTOR_FINANCIERO"],
      "activo": true
    },
    {
      "id": 4,
      "email": "conductor@sctf.test",
      "nombre": "Conductor Test",
      "password": "Conductor123!",
      "roles": ["CONDUCTOR"],
      "activo": true
    },
    {
      "id": 5,
      "email": "mecanico@sctf.test",
      "nombre": "Mecánico Test",
      "password": "Mecanico123!",
      "roles": ["MECANICO"],
      "activo": true
    },
    {
      "id": 99,
      "email": "inactivo@sctf.test",
      "nombre": "Usuario Inactivo",
      "password": "Inactivo123!",
      "roles": ["OPERADOR_DESPACHO"],
      "activo": false
    }
  ],
  "permisos": {
    "ADMIN_FLOTA": [
      "vehiculos.crear", "vehiculos.leer", "vehiculos.actualizar",
      "conductores.crear", "conductores.leer", "conductores.actualizar",
      "viajes.crear", "viajes.leer", "viajes.actualizar",
      "gastos.crear", "gastos.leer", "gastos.aprobar",
      "reportes.leer", "reportes.exportar",
      "alertas.leer", "alertas.atender",
      "usuarios.crear", "usuarios.leer", "usuarios.actualizar",
      "config.leer", "config.actualizar"
    ],
    "OPERADOR_DESPACHO": [
      "vehiculos.leer",
      "conductores.leer",
      "viajes.crear", "viajes.leer", "viajes.actualizar",
      "monitoreo.leer",
      "alertas.leer", "alertas.atender"
    ],
    "GESTOR_FINANCIERO": [
      "vehiculos.leer",
      "viajes.leer",
      "gastos.crear", "gastos.leer", "gastos.aprobar",
      "gastos_fijos.crear", "gastos_fijos.leer",
      "reportes.leer", "reportes.exportar"
    ],
    "CONDUCTOR": [
      "viajes.leer",
      "mantenimientos.crear"
    ],
    "MECANICO": [
      "vehiculos.leer",
      "mantenimientos.crear", "mantenimientos.leer",
      "planes.leer"
    ]
  }
}
```

### 2.2 Flota (`02-flota.json`)

```json
{
  "vehiculos": [
    {
      "id": 100,
      "placa": "ABC-123",
      "marca": "Toyota",
      "modelo": "Hilux",
      "tipo": "Camioneta",
      "anio": 2022,
      "odometroInicialKm": 0,
      "odometroActualKm": 45000.5,
      "estado": "DISPONIBLE",
      "conductorId": null
    },
    {
      "id": 101,
      "placa": "DEF-456",
      "marca": "Chevrolet",
      "modelo": "N300",
      "tipo": "Campero",
      "anio": 2021,
      "odometroInicialKm": 0,
      "odometroActualKm": 78000.0,
      "estado": "EN_RUTA",
      "conductorId": 4
    },
    {
      "id": 102,
      "placa": "GHI-789",
      "marca": "Hyundai",
      "modelo": "HD78",
      "tipo": "Bus",
      "anio": 2020,
      "odometroInicialKm": 0,
      "odometroActualKm": 120000.0,
      "estado": "EN_MANTENIMIENTO",
      "conductorId": null
    },
    {
      "id": 103,
      "placa": "JKL-012",
      "marca": "Renault",
      "modelo": "Kangoo",
      "tipo": "Furgoneta",
      "anio": 2023,
      "odometroInicialKm": 0,
      "odometroActualKm": 15000.0,
      "estado": "FUERA_SERVICIO",
      "conductorId": null
    }
  ],
  "conductores": [
    {
      "id": 4,
      "nombre": "Carlos Conductor",
      "identificacion": "1234567890",
      "licencia": "B1-12345",
      "vencimientoLicencia": "2027-12-31",
      "telefono": "3001234567",
      "activo": true
    },
    {
      "id": 5,
      "nombre": "María Conductor",
      "identificacion": "0987654321",
      "licencia": "B1-67890",
      "vencimientoLicencia": "2026-06-30",
      "telefono": "3009876543",
      "activo": true
    },
    {
      "id": 6,
      "nombre": "Pedro Licenciado",
      "identificacion": "5555555555",
      "licencia": "B1-11111",
      "vencimientoLicencia": "2025-01-15",
      "telefono": "3005555555",
      "activo": true
    }
  ],
  "dispositivos": [
    {
      "id": 500,
      "fabricante": "Queclink",
      "modelo": "GV300",
      "serie": "QCK-001",
      "vehiculoId": 100,
      "activo": true
    },
    {
      "id": 501,
      "fabricante": "CalAmp",
      "modelo": "LMU-5530",
      "serie": "CLM-001",
      "vehiculoId": 101,
      "activo": true
    },
    {
      "id": 502,
      "fabricante": "Queclink",
      "modelo": "GV300",
      "serie": "QCK-002",
      "vehiculoId": null,
      "activo": false
    }
  ]
}
```

### 2.3 Viajes (`03-viajes.json`)

```json
{
  "viajes": [
    {
      "id": 1000,
      "vehiculoId": 100,
      "conductorId": 4,
      "origen": "Bogotá",
      "destino": "Medellín",
      "fechaInicio": "2026-08-27T08:00:00Z",
      "fechaFinPrevista": "2026-08-27T18:00:00Z",
      "fechaFinReal": null,
      "estado": "PROGRAMADO",
      "kmInicial": 45000.5,
      "kmFinal": null,
      "fleteBruto": 1500000,
      "cierreFinanciero": null
    },
    {
      "id": 1001,
      "vehiculoId": 101,
      "conductorId": 4,
      "origen": "Cali",
      "destino": "Barranquilla",
      "fechaInicio": "2026-08-25T06:00:00Z",
      "fechaFinPrevista": "2026-08-26T06:00:00Z",
      "fechaFinReal": "2026-08-26T05:45:00Z",
      "estado": "FINALIZADO",
      "kmInicial": 78000.0,
      "kmFinal": 78350.0,
      "fleteBruto": 2500000,
      "cierreFinanciero": null
    },
    {
      "id": 1002,
      "vehiculoId": 100,
      "conductorId": 4,
      "origen": "Barranquilla",
      "destino": "Santa Marta",
      "fechaInicio": "2026-08-20T10:00:00Z",
      "fechaFinPrevista": "2026-08-20T14:00:00Z",
      "fechaFinReal": "2026-08-20T13:30:00Z",
      "estado": "FINALIZADO",
      "kmInicial": 44500.0,
      "kmFinal": 44650.0,
      "fleteBruto": 800000,
      "cierreFinanciero": "2026-08-21T09:00:00Z"
    }
  ]
}
```

### 2.4 Finanzas (`04-finanzas.json`)

```json
{
  "categoriasGasto": [
    { "id": 1, "nombre": "Combustible", "tipo": "VARIABLE" },
    { "id": 2, "nombre": "Peaje", "tipo": "VARIABLE" },
    { "id": 3, "nombre": "Alimentación", "tipo": "VARIABLE" },
    { "id": 4, "nombre": "Flete Tercero", "tipo": "VARIABLE" },
    { "id": 10, "nombre": "Seguro", "tipo": "FIJO" },
    { "id": 11, "nombre": "Impuesto Vehicular", "tipo": "FIJO" },
    { "id": 12, "nombre": "Depreciación", "tipo": "FIJO" }
  ],
  "gastos": [
    {
      "id": 2000,
      "viajeId": 1001,
      "categoriaId": 1,
      "valor": 350000,
      "fechaGasto": "2026-08-25",
      "descripcion": "Carga completo Barranquilla",
      "estado": "REGISTRADO"
    },
    {
      "id": 2001,
      "viajeId": 1001,
      "categoriaId": 2,
      "valor": 45000,
      "fechaGasto": "2026-08-25",
      "descripcion": "Peaje hipódromo",
      "estado": "REGISTRADO"
    }
  ],
  "gastosFijos": [
    {
      "id": 3000,
      "vehiculoId": 100,
      "categoriaId": 10,
      "concepto": "SEGURO",
      "valorPeriodo": 350000,
      "periodicidad": "MENSUAL",
      "vigenteDesde": "2026-01-01",
      "vigenteHasta": null,
      "activo": true
    },
    {
      "id": 3001,
      "vehiculoId": null,
      "categoriaId": 11,
      "concepto": "IMPUESTO",
      "valorPeriodo": 800000,
      "periodicidad": "ANUAL",
      "vigenteDesde": "2026-01-01",
      "vigenteHasta": "2026-12-31",
      "activo": true
    }
  ],
  "reglasImputacion": [
    {
      "id": 900,
      "nombre": "Distribución por kilómetros",
      "metodo": "KM",
      "parametros": { "factor": 1.0 },
      "version": 1,
      "activa": true
    }
  ]
}
```

### 2.5 Telemetría (`05-telemetria.json`)

```json
{
  "loteValido": {
    "tramas": [
      {
        "idMensaje": "MSG-001-VALIDO",
        "tDispositivo": "2026-08-27T14:30:00Z",
        "lat": 4.7110,
        "lng": -74.0721,
        "velocidadKmh": 65.5,
        "rumbo": 180,
        "odometroKm": 45050.3
      },
      {
        "idMensaje": "MSG-002-VALIDO",
        "tDispositivo": "2026-08-27T14:30:30Z",
        "lat": 4.7120,
        "lng": -74.0725,
        "velocidadKmh": 70.0,
        "rumbo": 185,
        "odometroKm": 45050.8
      }
    ]
  },
  "loteDuplicado": {
    "tramas": [
      {
        "idMensaje": "MSG-001-VALIDO",
        "tDispositivo": "2026-08-27T14:30:00Z",
        "lat": 4.7110,
        "lng": -74.0721,
        "velocidadKmh": 65.5,
        "rumbo": 180,
        "odometroKm": 45050.3
      }
    ]
  },
  "loteInvalido": {
    "tramas": [
      {
        "idMensaje": "MSG-INVALIDO-001",
        "tDispositivo": "2026-08-27T14:30:00Z",
        "lat": 999.0,
        "lng": -74.0721,
        "velocidadKmh": 65.5
      }
    ]
  },
  "loteFueraDeSecuencia": {
    "tramas": [
      {
        "idMensaje": "MSG-FUERA-SEC-001",
        "tDispositivo": "2026-08-27T14:00:00Z",
        "lat": 4.7100,
        "lng": -74.0700,
        "velocidadKmh": 50.0
      }
    ]
  },
  "posicionActual": {
    "vehiculoId": 100,
    "lat": 4.7120,
    "lng": -74.0725,
    "tDispositivo": "2026-08-27T14:30:30Z",
    "velocidadKmh": 70.0
  }
}
```

### 2.6 Mantenimiento (`06-mantenimiento.json`)

```json
{
  "planes": [
    {
      "id": 300,
      "vehiculoId": 100,
      "nombreTarea": "Cambio de aceite",
      "intervaloKm": 5000,
      "intervaloDias": null,
      "umbralAlertaPct": 80,
      "proximoVencimientoKm": 45000,
      "proximoVencimientoFecha": null,
      "activo": true
    },
    {
      "id": 301,
      "vehiculoId": 100,
      "nombreTarea": "Revisión técnicas",
      "intervaloKm": null,
      "intervaloDias": 365,
      "umbralAlertaPct": 80,
      "proximoVencimientoKm": null,
      "proximoVencimientoFecha": "2027-01-15",
      "activo": true
    }
  ],
  "mantenimientos": [
    {
      "id": 400,
      "planId": 300,
      "vehiculoId": 100,
      "realizadoEn": "2026-08-01T10:00:00Z",
      "kmAlMomento": 40000.0,
      "tipo": "Cambio de aceite",
      "observaciones": "Aceite 15W-40, filtro nuevo",
      "registradoPor": 5
    }
  ]
}
```

---

## 3. Helpers

### 3.1 API Helpers (`api-helpers.md`)

```typescript
// Autenticación
async function login(email: string, password: string): Promise<string> {
  const res = await request.post('/auth/login').send({ email, password });
  return res.body.token;
}

// Headers con autenticación
function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}` };
}

// Headers de dispositivo
function deviceHeaders(deviceKey: string) {
  return { 'X-Device-Key': deviceKey };
}

// Crear viaje canónico
async function crearViaje(token: string, overrides?: Partial<ViajeCrear>) {
  const viaje = {
    vehiculoId: 100,
    conductorId: 4,
    origen: 'Bogotá',
    destino: 'Medellín',
    fechaInicio: new Date().toISOString(),
    fleteBruto: 1500000,
    ...overrides
  };
  return request.post('/viajes')
    .set(authHeaders(token))
    .send(viaje);
}
```

### 3.2 DB Helpers (`db-helpers.md`)

```sql
-- Limpiar datos de prueba
TRUNCATE TABLE auditoria, imputaciones, gastos, viajes, 
  mensajes_telemetria, posiciones, dispositivos, vehiculos, 
  conductores, usuarios CASCADE;

-- Insertar vehículo canónico
INSERT INTO vehiculos (id, placa, marca, modelo, tipo, anio, 
  odometro_inicial_km, odometro_actual_km, estado, activo)
VALUES (100, 'ABC-123', 'Toyota', 'Hilux', 'Camioneta', 2022, 
  0, 45000.5, 'DISPONIBLE', true);

-- Insertar viaje programado
INSERT INTO viajes (id, vehiculo_id, conductor_id, origen, destino,
  fecha_inicio, estado, km_inicial, flete_bruto, activo)
VALUES (1000, 100, 4, 'Bogotá', 'Medellín', 
  '2026-08-27T08:00:00Z', 'PROGRAMADO', 45000.5, 1500000, true);

-- Verificar integridad referencial
SELECT COUNT(*) AS viajes_huerfanos
FROM viajes v
LEFT JOIN vehiculos vh ON v.vehiculo_id = vh.id
WHERE vh.id IS NULL;
```

### 3.3 Telemetry Helpers (`telemetry-helpers.md`)

```typescript
// Generar trama GPS válida
function generarTrama(overrides?: Partial<TramaTelemetria>) {
  return {
    idMensaje: `MSG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    tDispositivo: new Date().toISOString(),
    lat: 4.7110 + (Math.random() - 0.5) * 0.01,
    lng: -74.0721 + (Math.random() - 0.5) * 0.01,
    velocidadKmh: 50 + Math.random() * 40,
    rumbo: Math.floor(Math.random() * 360),
    ...overrides
  };
}

// Generar lote de tramas
function generarLote(cantidad: number, overrides?: Partial<TramaTelemetria>) {
  return {
    tramas: Array.from({ length: cantidad }, () => generarTrama(overrides))
  };
}

// Esperar procesamiento asíncrono
async function esperarProcesamiento(ms: number = 2000) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
```

---

## 4. Seeds

### 4.1 Seed Completo (`seed-completo.sql`)

```sql
-- Usuarios
INSERT INTO usuarios (id, email, nombre, password_hash, activo) VALUES
  (1, 'admin@sctf.test', 'Administrador Test', '$argon2id$...', true),
  (2, 'despacho@sctf.test', 'Operador Despacho Test', '$argon2id$...', true),
  (3, 'finanzas@sctf.test', 'Gestor Financiero Test', '$argon2id$...', true),
  (4, 'conductor@sctf.test', 'Conductor Test', '$argon2id$...', true),
  (5, 'mecanico@sctf.test', 'Mecánico Test', '$argon2id$...', true),
  (99, 'inactivo@sctf.test', 'Usuario Inactivo', '$argon2id$...', false);

-- Roles
INSERT INTO roles (id, nombre, activo) VALUES
  (1, 'ADMIN_FLOTA', true),
  (2, 'OPERADOR_DESPACHO', true),
  (3, 'GESTOR_FINANCIERO', true),
  (4, 'CONDUCTOR', true),
  (5, 'MECANICO', true);

-- Asignar roles
INSERT INTO usuario_rol (usuario_id, rol_id) VALUES
  (1, 1), (2, 2), (3, 3), (4, 4), (5, 5);

-- Vehículos
INSERT INTO vehiculos (id, placa, marca, modelo, tipo, anio, 
  odometro_inicial_km, odometro_actual_km, estado, activo) VALUES
  (100, 'ABC-123', 'Toyota', 'Hilux', 'Camioneta', 2022, 0, 45000.5, 'DISPONIBLE', true),
  (101, 'DEF-456', 'Chevrolet', 'N300', 'Campero', 2021, 0, 78000.0, 'EN_RUTA', true),
  (102, 'GHI-789', 'Hyundai', 'HD78', 'Bus', 2020, 0, 120000.0, 'EN_MANTENIMIENTO', true),
  (103, 'JKL-012', 'Renault', 'Kangoo', 'Furgoneta', 2023, 0, 15000.0, 'FUERA_SERVICIO', true);

-- Conductores
INSERT INTO conductores (id, nombre, identificacion, licencia, 
  vencimiento_licencia, telefono, activo) VALUES
  (4, 'Carlos Conductor', '1234567890', 'B1-12345', '2027-12-31', '3001234567', true),
  (5, 'María Conductor', '0987654321', 'B1-67890', '2026-06-30', '3009876543', true);

-- Categorías de gasto
INSERT INTO categorias_gasto (id, nombre, tipo, activo) VALUES
  (1, 'Combustible', 'VARIABLE', true),
  (2, 'Peaje', 'VARIABLE', true),
  (3, 'Alimentación', 'VARIABLE', true),
  (10, 'Seguro', 'FIJO', true),
  (11, 'Impuesto Vehicular', 'FIJO', true);

-- Dispositivos
INSERT INTO dispositivos (id, fabricante, modelo, serie, api_key_hash, 
  vehiculo_id, activo) VALUES
  (500, 'Queclink', 'GV300', 'QCK-001', '$argon2id$...', 100, true),
  (501, 'CalAmp', 'LMU-5530', 'CLM-001', '$argon2id$...', 101, true);
```

---

## 5. Uso en CI/CD

```yaml
# .github/workflows/test.yml (ejemplo)
steps:
  - name: Seed database
    run: psql -f docs/08-pruebas/assets/seeds/seed-completo.sql
    
  - name: Run unit tests
    run: npm run test:unit
    
  - name: Run integration tests
    run: npm run test:integration
    
  - name: Run E2E tests
    run: npm run test:e2e
```