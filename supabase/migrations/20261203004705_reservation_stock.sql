-- A reservation cannot ask for more than the current stock.
-- (Reserving does not change stock; see PLAN.md: Reserve is under review.)
create function private.reservations_check_stock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_stock integer;
begin
  select stock into v_stock from public.products where id = new.product_id;
  if v_stock is null then
    raise exception 'product not found' using errcode = 'P0002';
  end if;
  if new.quantity > v_stock then
    raise exception 'only % left', v_stock using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.reservations_check_stock() from public, anon, authenticated;

create trigger reservations_check_stock before insert on public.reservations
  for each row execute function private.reservations_check_stock();
