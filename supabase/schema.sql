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
