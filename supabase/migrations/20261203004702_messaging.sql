-- Messaging (Batch 4C): 1000-character limit, start / list / mark-read RPCs.
-- Conversations are already unique per (buyer, store); messages cannot be
-- edited or deleted (no grants), only marked read by the recipient.

alter table public.messages
  add constraint messages_body_max_1000 check (char_length(body) <= 1000);

-- Open (or create) the signed-in buyer's conversation with a store.
-- SECURITY INVOKER: RLS still blocks messaging your own store.
create function public.start_conversation(p_store_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  select id into v_id from public.conversations
  where buyer_id = (select auth.uid()) and store_id = p_store_id;
  if v_id is null then
    insert into public.conversations (store_id) values (p_store_id)
    on conflict (buyer_id, store_id) do nothing
    returning id into v_id;
    if v_id is null then
      select id into v_id from public.conversations
      where buyer_id = (select auth.uid()) and store_id = p_store_id;
    end if;
  end if;
  return v_id;
end;
$$;
revoke all on function public.start_conversation(uuid) from public, anon;
grant execute on function public.start_conversation(uuid) to authenticated;

-- The signed-in user's conversations (as buyer or as store owner), newest
-- first, with the last message and how many are unread.
create function public.my_conversations()
returns table (
  id uuid,
  store_id uuid,
  store_name text,
  store_image text,
  buyer_id uuid,
  buyer_name text,
  i_am_seller boolean,
  last_message text,
  last_message_at timestamptz,
  last_sender_id uuid,
  unread integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    c.id,
    s.id,
    s.name,
    s.image_url,
    c.buyer_id,
    (select pp.display_name from private.get_public_profiles(array[c.buyer_id]) pp),
    s.owner_id = (select auth.uid()),
    m.body,
    coalesce(m.created_at, c.created_at),
    m.sender_id,
    (select count(*) from public.messages u
      where u.conversation_id = c.id
        and u.sender_id <> (select auth.uid())
        and u.read_at is null)::integer
  from public.conversations c
  join public.stores s on s.id = c.store_id
  left join lateral (
    select body, created_at, sender_id from public.messages
    where conversation_id = c.id
    order by created_at desc
    limit 1
  ) m on true
  order by coalesce(m.created_at, c.created_at) desc;
$$;
revoke all on function public.my_conversations() from public, anon;
grant execute on function public.my_conversations() to authenticated;

-- Mark everything the other person sent in a conversation as read.
create function public.mark_conversation_read(p_conversation_id uuid)
returns integer
language sql
security invoker
set search_path = ''
as $$
  with updated as (
    update public.messages set read_at = now()
    where conversation_id = p_conversation_id
      and sender_id <> (select auth.uid())
      and read_at is null
    returning 1
  )
  select count(*)::integer from updated;
$$;
revoke all on function public.mark_conversation_read(uuid) from public, anon;
grant execute on function public.mark_conversation_read(uuid) to authenticated;
