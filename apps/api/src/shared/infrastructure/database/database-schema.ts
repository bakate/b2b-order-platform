export const databaseSchemaSql = `
	create table if not exists products (
		id uuid primary key,
		sku text not null unique,
		name text not null,
		unit_price_cents integer not null check (unit_price_cents > 0),
		currency text not null,
		is_active boolean not null,
		created_at timestamptz not null
	);

	create table if not exists customers (
		id uuid primary key,
		company_name text not null,
		email text not null unique,
		password_hash text not null,
		created_at timestamptz not null
	);

	create table if not exists auth_sessions (
		id uuid primary key,
		customer_id uuid not null references customers(id) on delete cascade,
		token_hash text not null unique,
		expires_at timestamptz not null,
		created_at timestamptz not null
	);

	create table if not exists orders (
		id uuid primary key,
		customer_id uuid not null references customers(id) on delete restrict,
		status text not null,
		total_cents integer not null check (total_cents >= 0),
		currency text not null,
		created_at timestamptz not null
	);

	create table if not exists order_lines (
		id uuid primary key,
		order_id uuid not null references orders(id) on delete cascade,
		product_id uuid not null references products(id) on delete restrict,
		sku text not null,
		product_name text not null,
		quantity integer not null check (quantity > 0),
		unit_price_cents integer not null check (unit_price_cents > 0),
		line_total_cents integer not null check (line_total_cents > 0)
	);

	insert into products (id, sku, name, unit_price_cents, currency, is_active, created_at)
	values
		('11111111-1111-4111-8111-111111111111', 'COFFEE-1KG', 'Arabica coffee beans 1kg', 1890, 'EUR', true, now()),
		('22222222-2222-4222-8222-222222222222', 'TEA-200G', 'Green tea 200g', 950, 'EUR', true, now()),
		('33333333-3333-4333-8333-333333333333', 'CUPS-100', 'Compostable cups pack 100', 720, 'EUR', true, now())
	on conflict (sku) do nothing;
`;
