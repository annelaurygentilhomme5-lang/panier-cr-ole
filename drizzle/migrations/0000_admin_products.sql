create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read their own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  price_htg integer not null check (price_htg between 0 and 100000000),
  stock integer not null default 0 check (stock between 0 and 1000000),
  image_path text,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on column public.products.code is 'Names the built-in artwork of the original products; null for products added by the admin.';
create index products_position_idx on public.products (position, created_at, id);

grant select on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;

create policy "Visitors read products" on public.products
  for select to anon using (true);
create policy "Signed-in users read products" on public.products
  for select to authenticated using (true);
create policy "Admins add products" on public.products
  for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins edit products" on public.products
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete products" on public.products
  for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger products_touch_updated_at before update on public.products
  for each row execute function public.touch_updated_at();

insert into public.products (code, name, price_htg, stock, position) values
  ('dessin', 'Flower Pencil Drawing', 5000, 100, 1),
  ('cils', 'Service Barbie Lashes', 600, 100, 2),
  ('cafe', 'Gou Peyi M Café', 250, 100, 3),
  ('chips', 'Bananito Chips Plantain', 50, 100, 4);

insert into public.user_roles (user_id, role)
values ('093d7df3-a0e0-4375-b35e-b7715494263d', 'admin')
on conflict (user_id, role) do nothing;

create policy "Admins see product photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'produits' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins add product photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'produits' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins replace product photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'produits' and (select public.has_role((select auth.uid()), 'admin')))
  with check (bucket_id = 'produits' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete product photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'produits' and (select public.has_role((select auth.uid()), 'admin')));