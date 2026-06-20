# Documento de Requerimientos de Producto (PRD)
## POS/KDS Híbrido Multi-Tenant

### 1. Resumen Ejecutivo
Desarrollo de una plataforma web híbrida POS/KDS (Point of Sale / Kitchen Display System) diseñada para optimizar y sincronizar el flujo de trabajo operativo en la industria de restaurantes. El sistema conecta en tiempo real a meseros, cocinas/barras y administradores/dueños. 

El proyecto adopta una arquitectura de software limpia orientada a servicios, estructurada nativamente para **Multi-Tenancy (SaaS)** a través del aislamiento lógico por restaurante, pero optimizada inicialmente para su despliegue ágil con un cliente piloto. La interfaz de usuario destaca por su riguroso minimalismo, alto contraste visual en pantallas táctiles y tiempos de respuesta instantáneos. Durante la fase de desarrollo, el backend operará mediante una simulación local robusta (State Provider / API Mocks) con la integración y migración a Supabase completamente dispuesta para un enganche final sin fricciones.

---

### 2. User Stories
* **Story 1: Acceso Rápido del Personal Operativo (Mesero/Cocina)**
  * *Como* Mesero del restaurante,
  * *Quiero* ingresar al sistema digitando un código PIN de 4 dígitos en una pantalla táctil limpia sin usar correos ni contraseñas extensas,
  * *Para* poder acceder a la toma de órdenes de inmediato y evitar demoras frente al cliente.
  * *Edge Case:* Si el PIN es incorrecto, el sistema debe emitir una retroalimentación visual clara sin revelar información sensible, permitiendo reintentar instantáneamente.

* **Story 2: Personalización de Comandas con Modificadores**
  * *Como* Mesero,
  * *Quiero* seleccionar modificadores específicos (ej. leche de almendras, sin cebolla, término medio) y agregar notas personalizadas al seleccionar un platillo del menú,
  * *Para* enviar instrucciones precisas y personalizadas a la cocina, evitando errores de comunicación en la preparación.
  * *Edge Case:* Si un ingrediente o modificador está agotado (Sold Out), el sistema debe deshabilitar la opción en tiempo real para evitar que se ordene.

* **Story 3: Sincronización y Visualización de Cocina (KDS)**
  * *Como* Cocinero o Barista,
  * *Quiero* visualizar en tiempo real un tablero Kanban de comandas activas organizadas por columnas (Pendiente ➔ Preparando ➔ Listo) y marcar los ítems en su estado correspondiente,
  * *Para* organizar de manera óptima el flujo de trabajo de la cocina y notificar instantáneamente al mesero que la orden está lista para entrega.
  * *Edge Case:* Cuando un ítem pasa a "Listo", debe disparar un evento de sonido o animación sutil para alertar al mesero de que el plato está listo para su servicio.

* **Story 4: Visualización y Cierre de Cuenta (Cajero/Admin)**
  * *Como* Cajero o Administrador,
  * *Quiero* ver la matriz de mesas activas con su estatus de ocupación e importes acumulados, con la capacidad de generar la pre-cuenta y registrar el pago de la mesa (`paid`),
  * *Para* poder facturar el consumo, liberar la mesa (`empty`) y registrar los ingresos del restaurante de manera precisa.
  * *Edge Case:* Si una orden tiene ítems marcados como pendientes en la cocina, el sistema debe alertar al cajero antes de cerrar la cuenta para evitar cobros de platos no preparados.

* **Story 5: Gestión y Métricas del Restaurante (Owner)**
  * *Como* Dueño del restaurante,
  * *Quiero* acceder a un panel administrativo exclusivo protegido por credenciales robustas donde pueda ver métricas en tiempo real de ventas totales del día, agregar o modificar platillos, configurar modificadores y gestionar el personal (roles y PINs),
  * *Para* tener control absoluto sobre la rentabilidad, administración del personal y oferta gastronómica sin depender de terceros.

* **Story 6: Control de Flujo de Caja y Cortes X / Z (Cajero/Admin)**
  * *Como* Cajero o Administrador,
  * *Quiero* abrir una sesión de caja indicando un saldo de apertura, realizar retiros/ingresos durante el turno (Corte X) y emitir un reporte final de Cierre de Caja (Corte Z),
  * *Para* garantizar que el efectivo auditado coincida con las comandas cobradas en pesos mexicanos (`$ MXN`) y cerrar la jornada de forma limpia.
  * *Edge Case:* Si el cajero ingresa una cantidad en caja que difiere del balance esperado, el sistema debe registrar automáticamente la diferencia (`difference`) y alertar al Administrador sin impedir físicamente el cierre.

* **Story 7: Auditoría y Prevención de Fraude (Owner)**
  * *Como* Dueño del restaurante,
  * *Quiero* que cualquier anulación de platillos pendientes o reembolsos de comanda requiera obligatoriamente la autorización mediante PIN de un perfil `admin` o `owner`,
  * *Para* evitar fraudes internos y mantener una bitácora detallada de cancelaciones con justificación en pesos mexicanos.
  * *Edge Case:* Si una anulación se realiza, debe grabarse en un registro de auditoría inmutable el ID del mesero solicitante, el ID del administrador autorizador, el monto reembolsado y el motivo detallado.

---

### 3. Arquitectura Técnica

#### Ecosistema Tecnológico
* **Frontend:** Next.js 14 (App Router, React Server Components) estilizado con Tailwind CSS y componentes accesibles de shadcn/ui.
* **Backend Simulado:** Provider de estado local persistente y Mock API Routes para desarrollo e iteración local de alta velocidad.
* **Backend de Producción:** Supabase (Auth, PostgreSQL DB, Realtime Websockets, RLS) para almacenamiento y mensajería en tiempo real.

#### Definición de Base de Datos (PostgreSQL / Supabase SQL)
A continuación se detalla el esquema relacional multi-tenant optimizado, incluyendo la tabla intermedia para modificadores seleccionados y los estados operativos extendidos:

```sql
-- Habilitar extensión UUID si no está activa
create extension if not exists "uuid-ossp";

-- 1. Restaurantes (Tenants)
create table public.restaurants (
    id uuid default uuid_generate_v4() primary key,
    name text not null,
    subdomain text unique,
    is_active boolean default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Usuarios
create table public.users (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    name text not null,
    role text not null check (role in ('owner', 'admin', 'waiter', 'kitchen')),
    pin_hash text, -- Cifrado con algoritmo ligero/seguro para personal operativo
    email text, -- Utilizado para dueños y administradores
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Categorías de Menú
create table public.menu_categories (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    name text not null,
    is_active boolean default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Ítems del Menú
create table public.menu_items (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    category_id uuid references public.menu_categories(id) on delete cascade not null,
    name text not null,
    base_price numeric(10, 2) not null,
    is_available boolean default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. Modificadores de Ítems
create table public.item_modifiers (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    item_id uuid references public.menu_items(id) on delete cascade not null,
    modifier_name text not null,
    extra_price numeric(10, 2) default 0.00 not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. Mesas
create table public.tables (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    table_number text not null,
    current_status text not null check (current_status in ('empty', 'occupied', 'dirty')),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique(restaurant_id, table_number)
);

-- 7. Órdenes (Comandas Globales de Mesa)
create table public.orders (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    table_id uuid references public.tables(id) on delete cascade not null,
    waiter_id uuid references public.users(id) on delete set null,
    status text not null check (status in ('open', 'paid', 'cancelled')),
    total_amount numeric(10, 2) default 0.00 not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 8. Ítems de la Orden (Flujo del KDS)
create table public.order_items (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    order_id uuid references public.orders(id) on delete cascade not null,
    item_id uuid references public.menu_items(id) on delete cascade not null,
    notes text,
    status text not null check (status in ('pending', 'preparing', 'ready', 'served')),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 9. Modificadores Seleccionados para el Ítem de la Orden (Tabla Intermedia)
create table public.order_item_modifiers (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    order_item_id uuid references public.order_items(id) on delete cascade not null,
    modifier_id uuid references public.item_modifiers(id) on delete cascade not null,
    price_at_sale numeric(10, 2) not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 10. Sesiones de Caja (Control del Efectivo y Cortes X / Z)
create table public.cash_sessions (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    opened_by uuid references public.users(id) on delete set null not null,
    closed_by uuid references public.users(id) on delete set null,
    opening_balance numeric(10, 2) not null,
    expected_balance numeric(10, 2) default 0.00 not null,
    closing_balance numeric(10, 2),
    difference numeric(10, 2) default 0.00,
    status text not null check (status in ('open', 'closed')),
    opened_at timestamp with time zone default timezone('utc'::text, now()) not null,
    closed_at timestamp with time zone,
    z_report_data jsonb -- Bitácora consolidada de venta por categorías, meseros e importes finales
);

-- 11. Bitácora de Auditoría Antifraude
create table public.audit_logs (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    performed_by uuid references public.users(id) on delete set null not null, -- Empleado solicitante
    authorized_by uuid references public.users(id) on delete set null, -- Admin/Propietario que autorizó con PIN
    action_type text not null check (action_type in ('item_cancelled', 'order_refunded', 'price_modified', 'cash_drawer_opened_manually')),
    details jsonb not null, -- Contiene justificación, montos reembolsados y plato
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
```

---

### 4. Diseño y Estilo
* **Minimalismo UI/UX Extremo:** Interfaz libre de bordes redundantes, sombras pesadas o decoraciones tipográficas. Espaciado amplio y enfoque táctil-primero (Touch-First) con áreas interactivas de al menos `48px` de altura/ancho.
* **Paleta de Colores Curada (Alto Contraste):**
  * Fondos limpios en modo oscuro (`bg-zinc-950`, `text-zinc-50`) y modo claro (`bg-white`, `text-zinc-900`).
  * Estados semánticos de alta luminosidad HSL:
    * **Verde (Listo / Pagado / Activo):** HSL(142, 76%, 36%) / `bg-emerald-600`
    * **Naranja (En preparación / Ocupado):** HSL(24, 94%, 50%) / `bg-orange-500`
    * **Rojo (Sold out / Error / Cancelado):** HSL(0, 84%, 60%) / `bg-red-600`
    * **Gris (Vacío / Pendiente):** `bg-zinc-800` o `bg-zinc-100`
* **Navegación Intuitiva:** 
  * Menú operativo estructurado mediante pestañas superiores de tamaño gigante para categorías.
  * Hojas deslizantes inferiores (Drawers) nativas de `shadcn/ui` para la selección interactiva de modificadores sin recargas de página.
  * Botones flotantes gigantes (FAB) para acciones urgentes de envío y cobro.

---

### 5. Protocolos de Seguridad
* **Seguridad en Tránsito:** Tráfico cifrado mediante HTTPS. Los pines viajan en los headers o cuerpo de peticiones POST de forma segura y efímera.
* **Gestión de Autenticación Híbrida:**
  * **Dueños/Admin:** Inicio de sesión clásico con correo y contraseña vía Supabase Auth (JWT con expiración de 7 días).
  * **Personal Operativo (Meseros/Cocina):** Login rápido basado en PIN de 4 dígitos. Durante la simulación local, el estado de sesión persistirá en un Provider local con opción a deslogueo manual (Opción B elegida). En producción, un middleware de Next.js validará el PIN contra un servicio seguro en backend para evitar exponer los hashes en el cliente.
* **Políticas a Nivel de Fila (RLS) en Supabase:**
  * Todas las tablas tienen RLS activo.
  * El personal de mesa solo puede insertar en `orders`/`order_items`/`order_item_modifiers` y actualizar el estado de sus respectivas mesas (`occupied`).
  * Cocina solo posee permisos de lectura de comandas y actualización del estado de preparación de los ítems de cocina.
  * Solo los administradores y dueños (`owner`) tienen permisos CRUD completos sobre `menu_items`, `item_modifiers`, `users` y `restaurants`.
  * **RLS para Sesión de Caja:** Las sesiones de caja (`cash_sessions`) solo pueden ser visualizadas y cerradas por los cajeros asignados, administradores o dueños del restaurante en el que están registrados (`restaurant_id`).

* **Protocolos Antifraude y Firma de Auditoría:**
  * Toda cancelación de platillos (`cancelled`) en comanda requiere el envío del PIN de un usuario con rol `admin` o `owner`.
  * La base de datos guarda una relación inmutable en `audit_logs` que asocia el PIN/ID autorizador con la merma reportada.
  * Se implementará la lógica de **Bloqueo Lógico de Mesa** (`locked_by`) en frontend para evitar colisiones de concurrencia cuando varios dispositivos mesero intentan modificar comandas en la misma mesa simultáneamente.

---

### 6. Fase 1 (MVP) - Sprint Inicial (Semana 1)
* [ ] **Configuración e Inicialización:** Estructura base de Next.js 14 con Tailwind CSS y componentes de `shadcn/ui`.
* [ ] **Simulador de Base de Datos y Autenticación:** 
  * Diseñar un `DatabaseProvider` local en React que inicialice y mantenga en memoria (o localStorage) las tablas simuladas basadas en el esquema relacional multi-tenant.
  * Implementar la pantalla táctil de teclado numérico (PIN Pad) para meseros/cocina y la persistencia de sesión tipo B.
* [ ] **Flujo del Mesero (POS):**
  * Vista de cuadrícula interactiva de mesas con indicativos cromáticos de estado.
  * Selección de platillos con Drawer inferior para elegir modificadores y notas adicionales.
  * Envío de comanda en tiempo real modificando el estado simulado.
* [ ] **Flujo del Cocinero (KDS):**
  * Pantalla de comandas activas organizada tipo Kanban (Pendiente ➔ Preparando ➔ Listo).
  * Funcionalidad para mover platos de estado con actualización instantánea.
* [ ] **Flujo del Administrador / Dashboard:**
  * Vista de métricas clave acumuladas de venta diaria.
  * Panel CRUD para categorías de menú, platillos, modificadores e ingresos.
* [ ] **Preparación para Supabase:**
  * Crear la estructura de conexión abstracta (`supabaseClient.ts` / API Routes) lista para sustituir el proveedor simulado por peticiones reales al integrarse a producción.

---

### 7. Fase 2 - Sprint de Analítica, Concurrencia y Caja (Sprint 2)
* [ ] **Sesiones de Caja (Cortes X/Z):**
  * Implementar el estado global y persistencia para `cash_sessions` en el context local.
  * Formulario seguro para apertura de caja con saldo inicial en pesos mexicanos (`$ MXN`).
  * Vista interactiva de Corte X (balance parcial sin reiniciar) y Corte Z (cierre final de turno con desglose y bloqueo de caja).
* [ ] **Bitácora de Auditoría Antifraude:**
  * Crear modal de confirmación con PIN administrativo al intentar anular un plato del KDS o comanda activa.
  * Guardar justificación de merma en el arreglo `audit_logs` con ID del mesero y administrador autorizador.
  * Renderizar en el Panel Admin el feed histórico de auditoría inmutable en color terracota/HSL de alta visibilidad.
* [ ] **Soporte Concurrente y Bloqueo de Mesas:**
  * Incorporar la bandera de edición exclusiva en caliente para simular conflictos multidispositivo.
  * Alertas visuales suaves si una mesa está siendo cobrada por el cajero mientras un mesero intenta agregar platillos.