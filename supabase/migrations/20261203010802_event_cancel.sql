-- Cancelling an event keeps the row and marks it cancelled. People who
-- RSVP'd still see it (as "Cancelled"); nobody can RSVP to it any more.
-- (Capacity can never drop below current RSVPs: check rsvp_count <= capacity.)
alter table public.events add column cancelled_at timestamptz;
grant update (cancelled_at) on public.events to authenticated;

create or replace function private.rsvp_event(p_event_id uuid)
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
  if v_event.cancelled_at is not null then
    return jsonb_build_object('status', 'event_cancelled');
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
