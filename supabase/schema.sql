create extension if not exists pgcrypto;

create table if not exists public.auctions (
  id uuid primary key default gen_random_uuid(),
  player_name text not null check (char_length(player_name) between 2 and 80),
  seller_name text not null check (char_length(seller_name) between 2 and 50),
  seller_token_hash text not null,
  start_price bigint not null check (start_price > 0),
  min_increment bigint not null check (min_increment > 0),
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  highest_bid bigint,
  bid_count integer not null default 0
);
create table if not exists public.bids (
  id bigint generated always as identity primary key,
  auction_id uuid not null references public.auctions(id) on delete cascade,
  bidder_name text not null check (char_length(bidder_name) between 2 and 50),
  amount bigint not null check (amount > 0),
  created_at timestamptz not null default now()
);
create index if not exists idx_bids_recent on public.bids(auction_id,created_at desc);
alter table public.auctions enable row level security;
alter table public.bids enable row level security;
revoke all on public.auctions from anon,authenticated;
revoke all on public.bids from anon,authenticated;
-- Backend uses a Supabase secret API key mapped to service_role.
-- Explicit grants are required even when the role bypasses RLS.
grant usage on schema public to service_role;
grant select, insert, update on public.auctions to service_role;
grant select, insert on public.bids to service_role;
grant usage, select on sequence public.bids_id_seq to service_role;

create or replace function public.place_bid(p_auction_id uuid,p_bidder_name text,p_amount bigint)
returns void language plpgsql security invoker set search_path=public as $$
declare a public.auctions%rowtype;
begin
 select * into a from public.auctions where id=p_auction_id for update;
 if not found then raise exception 'SUBASTA_NO_ENCONTRADA'; end if;
 if a.ends_at<=now() then raise exception 'SUBASTA_FINALIZADA'; end if;
 if length(btrim(p_bidder_name))<2 or length(p_bidder_name)>50 then raise exception 'NOMBRE_INVALIDO'; end if;
 if p_amount<coalesce(a.highest_bid+a.min_increment,a.start_price) then raise exception 'PUJA_DEMASIADO_BAJA'; end if;
 insert into public.bids(auction_id,bidder_name,amount) values(p_auction_id,btrim(p_bidder_name),p_amount);
 update public.auctions set highest_bid=p_amount,bid_count=bid_count+1 where id=p_auction_id;
end; $$;
revoke all on function public.place_bid(uuid,text,bigint) from public,anon,authenticated;
grant execute on function public.place_bid(uuid,text,bigint) to service_role;


-- Accounts & verified bids (applied to the live Supabase project in Nov 2026)
create table if not exists public.profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 username text not null check (username ~ '^[a-z0-9_]{3,30}$'),
 created_at timestamptz not null default now()
);
create unique index if not exists profiles_username_unique on public.profiles(lower(username));
alter table public.profiles enable row level security;
revoke all on public.profiles from anon,authenticated;
grant select,insert on public.profiles to service_role;

create or replace function public.create_user_profile()
returns trigger language plpgsql security definer set search_path=public as $$
declare handle text;
begin
 handle := lower(btrim(coalesce(new.raw_user_meta_data->>'username','')));
 if handle !~ '^[a-z0-9_]{3,30}$' then raise exception 'INVALID_USERNAME'; end if;
 insert into public.profiles(user_id,username) values (new.id,handle);
 return new;
end; $$;
revoke all on function public.create_user_profile() from public,anon,authenticated;
drop trigger if exists on_fantasybid_user_created on auth.users;
create trigger on_fantasybid_user_created after insert on auth.users for each row execute function public.create_user_profile();

alter table public.auctions add column if not exists seller_user_id uuid references auth.users(id) on delete set null;
create index if not exists idx_auctions_seller_user_id on public.auctions(seller_user_id);
alter table public.bids add column if not exists bidder_user_id uuid references auth.users(id) on delete set null;
create index if not exists idx_bids_bidder_user_id on public.bids(bidder_user_id);

drop function if exists public.place_bid(uuid,text,bigint);
create or replace function public.place_bid(p_auction_id uuid,p_bidder_user_id uuid,p_amount bigint)
returns void language plpgsql security invoker set search_path=public as $$
declare a public.auctions%rowtype; verified_name text;
begin
 select * into a from public.auctions where id=p_auction_id for update;
 if not found then raise exception 'SUBASTA_NO_ENCONTRADA'; end if;
 if a.ends_at<=now() then raise exception 'SUBASTA_FINALIZADA'; end if;
 if a.seller_user_id=p_bidder_user_id then raise exception 'VENDEDOR_NO_PUEDE_PUJAR'; end if;
 select username into verified_name from public.profiles where user_id=p_bidder_user_id;
 if verified_name is null then raise exception 'CUENTA_NO_ENCONTRADA'; end if;
 if p_amount<coalesce(a.highest_bid+a.min_increment,a.start_price) then raise exception 'PUJA_DEMASIADO_BAJA'; end if;
 insert into public.bids(auction_id,bidder_user_id,bidder_name,amount)
 values(p_auction_id,p_bidder_user_id,verified_name,p_amount);
 update public.auctions set highest_bid=p_amount,bid_count=bid_count+1 where id=p_auction_id;
end; $$;
revoke all on function public.place_bid(uuid,uuid,bigint) from public,anon,authenticated;
grant execute on function public.place_bid(uuid,uuid,bigint) to service_role;


-- Migration 2026-11-29: in-app notifications, anti-sniping and public safe realtime.
create table if not exists public.notifications (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 auction_id uuid not null references public.auctions(id) on delete cascade,
 kind text not null check (kind in ('outbid','ending_soon','won','sold','unsold')),
 message text not null, created_at timestamptz not null default now(), read_at timestamptz
);
create index if not exists idx_notifications_user_created on public.notifications(user_id,created_at desc);
create unique index if not exists idx_notifications_singleton on public.notifications(user_id,auction_id,kind) where kind in ('ending_soon','won','sold','unsold');
alter table public.notifications enable row level security;
revoke all on public.notifications from anon,authenticated;
grant select,insert,update on public.notifications to service_role;
grant usage,select on sequence public.notifications_id_seq to service_role;
create index if not exists idx_auctions_ends_at on public.auctions(ends_at);

create or replace function public.place_bid(p_auction_id uuid,p_bidder_user_id uuid,p_amount bigint)
returns void language plpgsql security invoker set search_path=public as $$
declare a public.auctions%rowtype; verified_name text; prev_bidder uuid; next_end timestamptz;
begin
 select * into a from public.auctions where id=p_auction_id for update;
 if not found then raise exception 'SUBASTA_NO_ENCONTRADA'; end if;
 if a.ends_at<=now() then raise exception 'SUBASTA_FINALIZADA'; end if;
 if a.seller_user_id is null then raise exception 'SUBASTA_ANTIGUA_NO_DISPONIBLE'; end if;
 if a.seller_user_id=p_bidder_user_id then raise exception 'VENDEDOR_NO_PUEDE_PUJAR'; end if;
 select username into verified_name from public.profiles where user_id=p_bidder_user_id;
 if verified_name is null then raise exception 'CUENTA_NO_ENCONTRADA'; end if;
 if p_amount<coalesce(a.highest_bid+a.min_increment,a.start_price) then raise exception 'PUJA_DEMASIADO_BAJA'; end if;
 select bidder_user_id into prev_bidder from public.bids where auction_id=p_auction_id order by amount desc,id desc limit 1;
 next_end:=case when a.ends_at-now()<=interval '60 seconds' then greatest(a.ends_at,now()+interval '60 seconds') else a.ends_at end;
 insert into public.bids(auction_id,bidder_user_id,bidder_name,amount)
 values(p_auction_id,p_bidder_user_id,verified_name,p_amount);
 update public.auctions set highest_bid=p_amount,bid_count=bid_count+1,ends_at=next_end where id=p_auction_id;
 if prev_bidder is not null and prev_bidder<>p_bidder_user_id then
  insert into public.notifications(user_id,auction_id,kind,message)
  values(prev_bidder,p_auction_id,'outbid','Han superado tu oferta por '||a.player_name||'.');
 end if;
end $$;
revoke all on function public.place_bid(uuid,uuid,bigint) from public,anon,authenticated;
grant execute on function public.place_bid(uuid,uuid,bigint) to service_role;

create or replace function public.sync_auction_notifications(p_user_id uuid)
returns void language plpgsql security invoker set search_path=public as $$
begin
 insert into public.notifications(user_id,auction_id,kind,message)
 select p_user_id,a.id,'ending_soon','La subasta de '||a.player_name||' termina en menos de cinco minutos.'
 from public.auctions a
 where a.ends_at>now() and a.ends_at<=now()+interval '5 minutes'
 and (a.seller_user_id=p_user_id or exists(select 1 from public.bids b where b.auction_id=a.id and b.bidder_user_id=p_user_id))
 on conflict do nothing;
 insert into public.notifications(user_id,auction_id,kind,message)
 select p_user_id,a.id,case when a.highest_bid is null then 'unsold' else 'sold' end,
 case when a.highest_bid is null then 'Tu subasta de '||a.player_name||' terminó sin pujas.' else 'Tu subasta de '||a.player_name||' ha terminado.' end
 from public.auctions a where a.seller_user_id=p_user_id and a.ends_at<=now() on conflict do nothing;
 insert into public.notifications(user_id,auction_id,kind,message)
 select p_user_id,a.id,'won','Has ganado la subasta de '||a.player_name||'.'
 from public.auctions a
 join lateral(select b.bidder_user_id from public.bids b where b.auction_id=a.id order by b.amount desc,b.id desc limit 1) winning on true
 where a.ends_at<=now() and winning.bidder_user_id=p_user_id on conflict do nothing;
end $$;
revoke all on function public.sync_auction_notifications(uuid) from public,anon,authenticated;
grant execute on function public.sync_auction_notifications(uuid) to service_role;

create or replace function public.notify_auction_realtime()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 perform realtime.send(jsonb_build_object('auction_id',new.id,'bid_count',new.bid_count,'highest_bid',new.highest_bid,'ends_at',new.ends_at),
 'auction_changed','auction:'||new.id::text,false);
 return new;
end $$;
revoke all on function public.notify_auction_realtime() from public,anon,authenticated;
drop trigger if exists trg_notify_auction_realtime on public.auctions;
create trigger trg_notify_auction_realtime after update of highest_bid,ends_at on public.auctions
for each row execute function public.notify_auction_realtime();
