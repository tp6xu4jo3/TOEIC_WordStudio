create table public.word_progress(
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 word_key text not null check(length(word_key) between 1 and 300),
 card_errors integer not null default 0 check(card_errors>=0),
 quiz_errors integer not null default 0 check(quiz_errors>=0),
 hard boolean not null default false,
 batches uuid[] not null default '{}' check(cardinality(batches)<=8),
 primary key(user_id,word_key)
);
alter table public.word_progress enable row level security;
revoke all on public.word_progress from public,anon,authenticated;
grant select,insert,update on public.word_progress to authenticated;
create policy own_read on public.word_progress for select to authenticated using ((select auth.uid())=user_id);
create policy own_add on public.word_progress for insert to authenticated with check ((select auth.uid())=user_id);
create policy own_edit on public.word_progress for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create function public.save_study(p_owner uuid,p_batch uuid,p_changes jsonb) returns void
language plpgsql security invoker set search_path='' as $$
begin
 if (select auth.uid()) is distinct from p_owner or p_owner is null or p_batch is null or jsonb_array_length(p_changes)>1000 then
  raise exception 'invalid batch';
 end if;
 insert into public.word_progress as cur(user_id,word_key,card_errors,quiz_errors,hard,batches)
 select p_owner,d.k,d.c,d.q,coalesce(d.h,false),array[p_batch]
 from jsonb_to_recordset(p_changes) as d(k text,c int,q int,h boolean)
 where d.c between 0 and 100000 and d.q between 0 and 100000 and (d.c+d.q>0 or d.h is not null)
 order by d.k
 on conflict(user_id,word_key) do update set
 card_errors=cur.card_errors+excluded.card_errors,
 quiz_errors=cur.quiz_errors+excluded.quiz_errors,
 hard=coalesce((select x.h from jsonb_to_recordset(p_changes) as x(k text,h boolean) where x.k=excluded.word_key),cur.hard),
 batches=array_prepend(p_batch,cur.batches[1:7])
 where not(p_batch=any(cur.batches));
end $$;
revoke execute on function public.save_study(uuid,uuid,jsonb) from public,anon;
grant execute on function public.save_study(uuid,uuid,jsonb) to authenticated;
