-- FantasyBid: moderation schema + permissions (incremental, non-destructive)
create table if not exists public.app_admins(user_id uuid primary key references auth.users(id) on delete cascade,granted_at timestamptz not null default now());
alter table public.app_admins enable row level security;
revoke all on public.app_admins from anon,authenticated;
grant select on public.app_admins to service_role;
-- La cancelación y la anulación limpian las notificaciones anteriores.
grant delete on table public.notifications to service_role;
insert into public.app_admins(user_id) select user_id from public.profiles where username='souto' on conflict do nothing;
alter table public.auctions add column if not exists cancelled_at timestamptz,add column if not exists cancel_reason text;
alter table public.bids add column if not exists voided_at timestamptz,add column if not exists voided_by uuid references auth.users(id) on delete set null,add column if not exists void_reason text;
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check(kind in ('outbid','ending_soon','won','sold','unsold','bid_removed','auction_cancelled','result_updated'));
CREATE OR REPLACE FUNCTION public.cancel_seller_auction(p_auction_id uuid, p_seller_id uuid, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare a public.auctions%rowtype;
begin
 select * into a from public.auctions where id=p_auction_id for update;
 if not found then raise exception 'SUBASTA_NO_ENCONTRADA'; end if;
 if a.seller_user_id is distinct from p_seller_id and not exists(select 1 from public.app_admins where user_id=p_seller_id) then raise exception 'NO_AUTORIZADO'; end if;
 if a.cancelled_at is not null then raise exception 'SUBASTA_CANCELADA'; end if;
 if length(btrim(coalesce(p_reason,''))) not between 5 and 250 then raise exception 'MOTIVO_INVALIDO'; end if;
 update public.auctions set cancelled_at=now(),cancel_reason=btrim(p_reason) where id=p_auction_id;
 delete from public.notifications where auction_id=p_auction_id and kind in ('ending_soon','won','sold','unsold');
 insert into public.notifications(user_id,auction_id,kind,message)
 select distinct b.bidder_user_id,p_auction_id,'auction_cancelled',
  'La subasta de '||a.player_name||' ha sido cancelada. Motivo: '||btrim(p_reason)
 from public.bids b where b.auction_id=p_auction_id and b.bidder_user_id is not null;
end; $function$;

CREATE OR REPLACE FUNCTION public.void_seller_bid(p_auction_id uuid, p_bid_id bigint, p_seller_id uuid, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare a public.auctions%rowtype;
 b public.bids%rowtype;
 new_high bigint;
 new_count integer;
begin
 select * into a from public.auctions where id=p_auction_id for update;
 if not found then raise exception 'SUBASTA_NO_ENCONTRADA'; end if;
 if a.seller_user_id is distinct from p_seller_id then raise exception 'NO_AUTORIZADO'; end if;
 if a.cancelled_at is not null then raise exception 'SUBASTA_CANCELADA'; end if;
 if length(btrim(coalesce(p_reason,''))) not between 5 and 250 then raise exception 'MOTIVO_INVALIDO'; end if;
 select * into b from public.bids where id=p_bid_id and auction_id=p_auction_id for update;
 if not found or b.voided_at is not null then raise exception 'PUJA_NO_ENCONTRADA'; end if;
 update public.bids set voided_at=now(),voided_by=p_seller_id,void_reason=btrim(p_reason)
  where id=p_bid_id;
 select max(amount),count(*) into new_high,new_count from public.bids
  where auction_id=p_auction_id and voided_at is null;
 update public.auctions set highest_bid=new_high,bid_count=new_count where id=p_auction_id;
 -- A previously announced winner or result can no longer be relied upon.
 delete from public.notifications where auction_id=p_auction_id and kind in ('won','sold','unsold');
 if b.bidder_user_id is not null then
  insert into public.notifications(user_id,auction_id,kind,message)
  values (b.bidder_user_id,p_auction_id,'bid_removed',
    'El vendedor anuló una de tus pujas por '||a.player_name||'. Motivo: '||btrim(p_reason));
 end if;
 if a.ends_at<=now() then
  insert into public.notifications(user_id,auction_id,kind,message)
  select distinct other.bidder_user_id,p_auction_id,'result_updated',
   'Se ha corregido el resultado de la subasta de '||a.player_name||'.'
  from public.bids other where other.auction_id=p_auction_id
   and other.bidder_user_id is not null
   and other.bidder_user_id is distinct from b.bidder_user_id;
 end if;
end; $function$;

CREATE OR REPLACE FUNCTION public.place_bid(p_auction_id uuid, p_bidder_user_id uuid, p_amount bigint)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare a public.auctions%rowtype;
 verified_name text; prev_bidder uuid; next_end timestamptz;
begin
 select * into a from public.auctions where id=p_auction_id for update;
 if not found then raise exception 'SUBASTA_NO_ENCONTRADA'; end if;
 if a.cancelled_at is not null then raise exception 'SUBASTA_CANCELADA'; end if;
 if a.ends_at<=now() then raise exception 'SUBASTA_FINALIZADA'; end if;
 if a.seller_user_id is null then raise exception 'SUBASTA_ANTIGUA_NO_DISPONIBLE'; end if;
 if a.seller_user_id=p_bidder_user_id then raise exception 'VENDEDOR_NO_PUEDE_PUJAR'; end if;
 select username into verified_name from public.profiles where user_id=p_bidder_user_id;
 if verified_name is null then raise exception 'CUENTA_NO_ENCONTRADA'; end if;
 if p_amount<coalesce(a.highest_bid+a.min_increment,a.start_price) then raise exception 'PUJA_DEMASIADO_BAJA'; end if;
 select bidder_user_id into prev_bidder from public.bids
  where auction_id=p_auction_id and voided_at is null order by amount desc,id desc limit 1;
 next_end:=case when a.ends_at-now()<=interval '60 seconds'
  then greatest(a.ends_at,now()+interval '60 seconds') else a.ends_at end;
 insert into public.bids(auction_id,bidder_user_id,bidder_name,amount)
 values(p_auction_id,p_bidder_user_id,verified_name,p_amount);
 update public.auctions set highest_bid=p_amount,bid_count=bid_count+1,ends_at=next_end where id=p_auction_id;
 if prev_bidder is not null and prev_bidder<>p_bidder_user_id then
  insert into public.notifications(user_id,auction_id,kind,message)
  values(prev_bidder,p_auction_id,'outbid','Han superado tu oferta por '||a.player_name||'.');
 end if;
end $function$;

CREATE OR REPLACE FUNCTION public.sync_auction_notifications(p_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
 insert into public.notifications(user_id,auction_id,kind,message)
 select p_user_id,a.id,'ending_soon','La subasta de '||a.player_name||' termina en menos de cinco minutos.'
 from public.auctions a
 where a.cancelled_at is null and a.ends_at>now() and a.ends_at<=now()+interval '5 minutes'
  and (a.seller_user_id=p_user_id or exists(select 1 from public.bids b where b.auction_id=a.id and b.bidder_user_id=p_user_id and b.voided_at is null))
 on conflict do nothing;
 insert into public.notifications(user_id,auction_id,kind,message)
 select p_user_id,a.id,case when a.highest_bid is null then 'unsold' else 'sold' end,
 case when a.highest_bid is null then 'Tu subasta de '||a.player_name||' terminó sin pujas.' else 'Tu subasta de '||a.player_name||' ha terminado.' end
 from public.auctions a where a.seller_user_id=p_user_id and a.ends_at<=now() and a.cancelled_at is null
 on conflict do nothing;
 insert into public.notifications(user_id,auction_id,kind,message)
 select p_user_id,a.id,'won','Has ganado la subasta de '||a.player_name||'.'
 from public.auctions a
 join lateral(select b.bidder_user_id from public.bids b where b.auction_id=a.id and b.voided_at is null order by b.amount desc,b.id desc limit 1) winning on true
 where a.ends_at<=now() and a.cancelled_at is null and winning.bidder_user_id=p_user_id
 on conflict do nothing;
end $function$;

CREATE OR REPLACE FUNCTION public.notify_auction_realtime()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
 perform realtime.send(jsonb_build_object('auction_id',new.id,'bid_count',new.bid_count,'highest_bid',new.highest_bid,'ends_at',new.ends_at,'cancelled',new.cancelled_at is not null),
  'auction_changed','auction:'||new.id::text,false);
 return new;
end $function$;

revoke all on function public.cancel_seller_auction(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.cancel_seller_auction(uuid,uuid,text) to service_role;
revoke all on function public.void_seller_bid(uuid,bigint,uuid,text) from public,anon,authenticated;
grant execute on function public.void_seller_bid(uuid,bigint,uuid,text) to service_role;
revoke all on function public.place_bid(uuid,uuid,bigint) from public,anon,authenticated;
grant execute on function public.place_bid(uuid,uuid,bigint) to service_role;
revoke all on function public.sync_auction_notifications(uuid) from public,anon,authenticated;
grant execute on function public.sync_auction_notifications(uuid) to service_role;
revoke all on function public.notify_auction_realtime() from public,anon,authenticated;
drop trigger if exists trg_notify_auction_realtime on public.auctions;
create trigger trg_notify_auction_realtime after update of highest_bid,bid_count,ends_at,cancelled_at on public.auctions for each row execute function public.notify_auction_realtime();
