-- RSVPs only through rsvp_event / cancel_rsvp. Each locks the event row, so
-- two people taking the last spot cannot both succeed. (The existing
-- event_rsvps triggers keep enforcing capacity and rsvp_count as well.)

revoke insert, delete on public.event_rsvps from authenticated;

create function private.rsvp_event(p_event_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_event public.events;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  select * into v_event from public.events where id = p_event_id for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if exists (select 1 from public.event_rsvps where event_id = p_event_id and user_id = v_user) then
    return jsonb_build_object('status', 'already_going', 'spots_left', v_event.capacity - v_event.rsvp_count);
  end if;
  if v_event.starts_at < now() then
    return jsonb_build_object('status', 'started');
  end if;
  if v_event.rsvp_count >= v_event.capacity then
    return jsonb_build_object('status', 'full', 'spots_left', 0);
  end if;
  insert into public.event_rsvps (event_id, user_id) values (p_event_id, v_user);
  return jsonb_build_object('status', 'going', 'spots_left', v_event.capacity - v_event.rsvp_count - 1);
end;
$$;

create function private.cancel_rsvp(p_event_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_event public.events;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  select * into v_event from public.events where id = p_event_id for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  delete from public.event_rsvps where event_id = p_event_id and user_id = v_user;
  if not found then
    return jsonb_build_object('status', 'not_going', 'spots_left', v_event.capacity - v_event.rsvp_count);
  end if;
  return jsonb_build_object('status', 'cancelled', 'spots_left', v_event.capacity - v_event.rsvp_count + 1);
end;
$$;

revoke all on function private.rsvp_event(uuid) from public, anon;
revoke all on function private.cancel_rsvp(uuid) from public, anon;
grant execute on function private.rsvp_event(uuid) to authenticated;
grant execute on function private.cancel_rsvp(uuid) to authenticated;

create function public.rsvp_event(p_event_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.rsvp_event(p_event_id);
$$;

create function public.cancel_rsvp(p_event_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.cancel_rsvp(p_event_id);
$$;

revoke all on function public.rsvp_event(uuid) from public, anon;
revoke all on function public.cancel_rsvp(uuid) from public, anon;
grant execute on function public.rsvp_event(uuid) to authenticated;
grant execute on function public.cancel_rsvp(uuid) to authenticated;

-- Live "spots left" on open event lists.
alter publication supabase_realtime add table public.events;
