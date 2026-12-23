-- Выполнить целиком в SQL Editor своего проекта. Повторный запуск сохраняет данные.
begin;
create schema if not exists apteka;
revoke all on schema apteka from public, anon, authenticated;
create table if not exists apteka.accounts(login text primary key,name text,salt text,hash bytea);
create table if not exists apteka.sessions(token text primary key,login text,expires bigint);
create table if not exists apteka.records(id serial primary key,owner text,kind text,data text);
create table if not exists apteka.cart(login text,product integer,count integer,primary key(login,product));
create table if not exists apteka.orders(id serial primary key,login text,items text,total bigint,created bigint);
grant usage on schema apteka to service_role;
grant select,insert,update,delete on apteka.accounts,apteka.sessions,apteka.records,apteka.cart,apteka.orders to service_role;
grant usage on sequence apteka.records_id_seq,apteka.orders_id_seq to service_role;

-- Только сервер вызывает эту функцию. Запросы с ключом браузера запрещены.
create or replace function public.apteka_shop(op text,payload jsonb)
returns jsonb language plpgsql security invoker set search_path = pg_catalog
as $$
declare
 who text := payload->>'login';
 item_id int;
 qty int;
 entry record;
 result jsonb;
 basket jsonb;
 snapshot jsonb;
 cents numeric := 0;
begin
 if op='ping' then return jsonb_build_object('ok',true); end if;
 if op in ('init','set_cart','checkout','update','delete','insert') then
   -- Та же блокировка, что и при прямом подключении из database.js.
   perform pg_advisory_xact_lock(18742653);
 end if;
 case op
 when 'init' then
   insert into apteka.accounts values('admin','Администратор',payload->>'salt',decode(payload->>'hash','hex')) on conflict do nothing;
   if found then
     insert into apteka.records(owner,kind,data)
       select 'admin',s.key,r.value::text from jsonb_each(payload->'seed') s
       cross join lateral jsonb_array_elements(s.value) r;
   end if;
 when 'account' then
   select jsonb_build_object('name',name,'salt',salt,'hash',encode(hash,'hex')) into result from apteka.accounts where login=who;
 when 'register' then
   insert into apteka.accounts values(who,payload->>'name',payload->>'salt',decode(payload->>'hash','hex')) on conflict do nothing;
   if not found then return jsonb_build_object('conflict','Логин уже занят'); end if;
 when 'session' then
   select jsonb_build_object('login',a.login,'name',a.name) into result from apteka.sessions s join apteka.accounts a using(login)
   where s.token=payload->>'token' and s.expires>extract(epoch from now())*1000;
 when 'logout' then delete from apteka.sessions where token=payload->>'token';
 when 'login' then
   delete from apteka.sessions where expires<=extract(epoch from now())*1000 or token=payload->>'old';
   insert into apteka.sessions values(payload->>'token',who,(payload->>'expires')::bigint);
 when 'orders' then
   select coalesce(jsonb_agg(to_jsonb(o) order by id desc),'[]') into result from apteka.orders o where who='admin' or login=who;
 when 'list' then
   select coalesce(jsonb_agg(data::jsonb||jsonb_build_object('id',id) order by id desc),'[]') into result
   from apteka.records where owner='admin' and kind=payload->>'kind';
 when 'insert' then
   insert into apteka.records(owner,kind,data) values('admin',payload->>'kind',(payload->'row')::text) returning id into item_id;
   result:=jsonb_build_object('id',item_id);
 when 'update','delete' then
   item_id:=(payload->>'id')::int;
   select data::jsonb into result from apteka.records where id=item_id and kind=payload->>'kind' and owner='admin' for update;
   if not found then return to_jsonb(404); end if;
   if op='delete' then delete from apteka.records where id=item_id;
   else
     if payload->>'kind'='medicines' and (result->'quantity') is distinct from (payload->'previousQuantity') then
       return jsonb_build_object('conflict','Остаток изменился. Откройте запись заново.');
     end if;
     update apteka.records set data=(payload->'row')::text where id=item_id;
   end if;
   result:=to_jsonb(204);
 when 'cart','set_cart','checkout' then
   if op='set_cart' then
     item_id:=(payload->>'id')::int;
     qty:=(payload->>'count')::int;
     if qty=0 then delete from apteka.cart where login=who and product=item_id;
     elsif qty>0 and exists(select from apteka.records where id=item_id and kind='medicines' and (data::jsonb->>'quantity')::int>=qty) then
       insert into apteka.cart values(who,item_id,qty) on conflict(login,product) do update set count=excluded.count;
     else return jsonb_build_object('conflict','Недостаточно товара на складе');
     end if;
   end if;
   select coalesce(jsonb_agg(coalesce(r.data::jsonb,'{"name":"Товар удалён","price":0,"quantity":0}'::jsonb)
     || jsonb_build_object('id',c.product,'count',c.count) order by c.product),'[]') into basket
     from apteka.cart c left join apteka.records r on r.id=c.product and r.kind='medicines' where c.login=who;
   if op<>'checkout' then return basket; end if;
   if basket='[]'::jsonb then return jsonb_build_object('conflict','Корзина пуста'); end if;
   -- Сначала проверяем весь заказ. До окончания проверок не списываем ни одну позицию.
   select jsonb_agg(value-'category'-'quantity' order by ordinality) into snapshot from jsonb_array_elements(basket) with ordinality;
   if snapshot is distinct from (payload->'items') then return jsonb_build_object('conflict','Состав корзины или цены изменились. Проверьте заказ.'); end if;
   for entry in select * from jsonb_to_recordset(basket) as t(quantity int,count int,price numeric) loop
     if entry.count>entry.quantity then return jsonb_build_object('conflict','Изменились остатки. Проверьте количество.'); end if;
     cents:=cents+round(entry.price*100)*entry.count;
   end loop;
   if cents>9007199254740991 then return jsonb_build_object('conflict','Слишком большая сумма заказа'); end if;
   update apteka.records r set data=jsonb_set(r.data::jsonb,'{quantity}',to_jsonb((r.data::jsonb->>'quantity')::int-c.count))::text
     from apteka.cart c where c.login=who and r.id=c.product;
   insert into apteka.orders(login,items,total,created) values(who,snapshot::text,cents,(extract(epoch from now())*1000)::bigint) returning id into item_id;
   delete from apteka.cart where login=who;
   result:=jsonb_build_object('id',item_id,'total',cents);
 else raise exception 'Unknown operation';
 end case;
 return coalesce(result,'null'::jsonb);
end;
$$;
revoke execute on function public.apteka_shop(text,jsonb) from public,anon,authenticated;
grant execute on function public.apteka_shop(text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
