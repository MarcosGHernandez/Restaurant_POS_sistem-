# Sistema POS/KDS Hibrido para Restaurantes (Multi-Tenant)

Este proyecto es una plataforma web hibrida de Punto de Venta (POS) y Sistema de Pantalla de Cocina (KDS) diseñada para optimizar y sincronizar el flujo operativo de restaurantes. Conecta en tiempo real a meseros, cocinas/barras, cajeros y administradores/propietarios.

El sistema esta construido con una arquitectura multi-tenant (aislamiento logico por restaurante) y cuenta con un motor de base de datos local relacional simulado para desarrollo rapido y modo offline, junto con un modulo de conexion listo para Supabase en produccion.

## Tabla de Contenidos
- Modulos del Sistema
- Stack Tecnologico
- Estructura del Proyecto
- Base de Datos y Modelos
- Seguridad y Prevencion de Fraude
- Credenciales de Prueba (Entorno de Desarrollo)
- Instrucciones de Instalacion y Uso
- Migracion a Supabase (Produccion)

## Modulos del Sistema

### 1. Control de Acceso (Login por PIN)
- Pantalla de inicio de sesion optimizada para pantallas tactiles.
- Acceso inmediato mediante PIN de 4 digitos para el personal operativo.
- Restriccion de roles segun el PIN ingresado.

### 2. Punto de Venta (POS - Point of Sale)
- Cuadricula interactiva de mesas con indicador visual de estado (Vacio, Ocupado, Sucio).
- Visualizacion del menu organizada por pestañas de categorias.
- Personalizacion de comandas mediante un drawer inferior para añadir modificadores (ingredientes extra, especificaciones) y notas especiales para la cocina.
- Gestion de cuentas de mesa, visualizacion de importes acumulados y registro de pagos.
- Control de caja: Apertura de sesion, registro de entradas/salidas de efectivo, parciales (Corte X) y Cierre de Caja definitivo (Corte Z).

### 3. Pantalla de Cocina (KDS - Kitchen Display System)
- Tablero Kanban en tiempo real con columnas de estado: Pendiente, Preparando, Listo y Servido.
- Agrupacion inteligente de items identicos para optimizar la produccion en cocina.
- Alertas sonoras al recibir nuevos pedidos o al completar platos.
- Filtro de pedidos por categorias de preparacion (ej. Cocina, Barra).

### 4. Panel de Administracion
- Dashboard con metricas clave de venta diaria y estado de las sesiones de caja.
- Administracion de Catalogo: CRUD completo de categorias de menu, platillos y modificadores con precios adicionales.
- Gestion de Personal: Altas, bajas y edicion de usuarios (meseros, cocineros, cajeros, administradores) con asignacion de PIN.
- Bitacora de Auditoria: Registro detallado e inmutable de cancelaciones, reembolsos y ajustes autorizados por administradores.

## Stack Tecnologico
- Frontend: Next.js 14 (App Router)
- Estilos: Tailwind CSS
- Iconos: Lucide React
- Estado Global: React Context (DatabaseContext con persistencia en localStorage)
- Backend y DB (Desarrollo): Simulador Relacional en Memoria / LocalStorage
- Backend y DB (Produccion): Supabase (PostgreSQL, Auth, Realtime, RLS)

## Estructura del Proyecto

- `src/app/page.tsx`: Pantalla de login por PIN Pad.
- `src/app/pos/page.tsx`: Modulo completo de punto de venta, mesas, comandas y caja.
- `src/app/kds/page.tsx`: Modulo de pantalla de cocina y barras con flujo Kanban.
- `src/app/admin/page.tsx`: Panel administrativo con metricas, catalogos, usuarios y auditoria.
- `src/context/DatabaseContext.tsx`: Motor relacional simulado que gestiona el estado, las transacciones y la persistencia local.
- `src/lib/supabaseClient.ts`: Abstraccion de conexion para Supabase.
- `src/types/database.ts`: Definiciones de interfaces de TypeScript para el modelo de datos.

## Base de Datos y Modelos

El esquema de base de datos relacional detallado en SQL para PostgreSQL/Supabase es el siguiente:

```sql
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
    role text not null check (role in ('owner', 'admin', 'waiter', 'kitchen', 'cashier')),
    pin_hash text,
    email text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Categorias de Menu
create table public.menu_categories (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    name text not null,
    is_active boolean default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Items del Menu
create table public.menu_items (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    category_id uuid references public.menu_categories(id) on delete cascade not null,
    name text not null,
    base_price numeric(10, 2) not null,
    is_available boolean default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. Modificadores de Items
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
    locked_by uuid references public.users(id) on delete set null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique(restaurant_id, table_number)
);

-- 7. Ordenes (Comandas Globales de Mesa)
create table public.orders (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    table_id uuid references public.tables(id) on delete cascade not null,
    waiter_id uuid references public.users(id) on delete set null,
    status text not null check (status in ('open', 'paid', 'cancelled')),
    total_amount numeric(10, 2) default 0.00 not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 8. Items de la Orden (Flujo del KDS)
create table public.order_items (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    order_id uuid references public.orders(id) on delete cascade not null,
    item_id uuid references public.menu_items(id) on delete cascade not null,
    notes text,
    status text not null check (status in ('pending', 'preparing', 'ready', 'served', 'cancelled')),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 9. Modificadores Seleccionados para el Item de la Orden (Tabla Intermedia)
create table public.order_item_modifiers (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    order_item_id uuid references public.order_items(id) on delete cascade not null,
    modifier_id uuid references public.item_modifiers(id) on delete cascade not null,
    price_at_sale numeric(10, 2) not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 10. Sesiones de Caja (Cortes X / Z)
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
    z_report_data jsonb
);

-- 11. Bitacora de Auditoria Antifraude
create table public.audit_logs (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    performed_by uuid references public.users(id) on delete set null not null,
    authorized_by uuid references public.users(id) on delete set null,
    action_type text not null check (action_type in ('item_cancelled', 'order_refunded', 'price_modified', 'cash_drawer_opened_manually')),
    details jsonb not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
```

## Seguridad y Prevencion de Fraude

1. **Aislamiento Multi-Tenant**: Toda consulta y operacion sobre la base de datos filtra estrictamente por el identificador del restaurante (`restaurant_id`).
2. **Autorizacion por PIN Administrativo**: Acciones sensibles (ej. cancelacion de items en preparacion, devoluciones o descuentos) requieren la introduccion en caliente del PIN de un usuario con rol `admin` o `owner`.
3. **Bloqueo Logico de Mesa**: Para evitar que multiples meseros editen o cobren la misma comanda al mismo tiempo, el sistema cuenta con un campo `locked_by` en la mesa.
4. **Firma de Auditoria**: Toda cancelacion y apertura de cajon manual queda registrada en `audit_logs`, especificando el usuario que realizo la accion, la autorizacion administrativa y los detalles economicos de la operacion.

## Credenciales de Prueba (Entorno de Desarrollo)

Para iniciar sesion en el entorno local simulado, se han preconfigurado los siguientes usuarios con sus respectivos PINs pre-hasheados en SHA-256:

- **Mesero**: PIN `11111`
- **Cocina**: PIN `22222`
- **Administrador**: PIN `33333`
- **Dueño (Owner)**: PIN `44444`
- **Cajero**: PIN `55555`

*(Nota: En produccion, estos pines se almacenan de forma segura y se validan en el servidor sin exponer sus hashes al cliente).*

## Instrucciones de Instalacion y Uso

### Prerrequisitos
- Node.js (Version 18 o superior recomendada)
- npm o yarn

### Instalacion
1. Clona el repositorio:
   ```bash
   git clone https://github.com/MarcosGHernandez/Restaurant_POS_sistem-.git
   cd Restaurant_POS_sistem-
   ```

2. Instala las dependencias del proyecto:
   ```bash
   npm install
   ```

3. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```

4. Abre tu navegador e ingresa a `http://localhost:3000`.

## Migracion a Supabase (Produccion)

Cuando desees conectar la aplicacion a una instancia real de Supabase, sigue estos pasos:

1. Crea un proyecto en Supabase (https://supabase.com).
2. Ejecuta el esquema SQL (ubicado en este documento o en `prd.md`) desde el SQL Editor de tu panel de Supabase.
3. Habilita la replicacion en tiempo real (Replication -> supabase_realtime) para las tablas `orders`, `order_items` y `order_item_modifiers` para habilitar el funcionamiento reactivo del KDS y POS.
4. Crea un archivo `.env.local` en la raiz del proyecto con las siguientes variables:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key-aqui
   NEXT_PUBLIC_USE_SUPABASE=true
   ```
5. Reinicia el servidor de Next.js para aplicar los cambios de entorno. El sistema alternara automaticamente al cliente de Supabase.
