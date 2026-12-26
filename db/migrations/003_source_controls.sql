-- Preserve historical rows and deny activation without an operator reference.
alter table beacon.source_policy add constraint documented_scope
  check (approval_ref ~ '[^[:space:]]' and isfinite(reviewed_at) and isfinite(expires_at));
alter table beacon.source_evidence add column live boolean not null default false;
alter table beacon.source_run add column transport text
  check (transport in ('live','fixture'));
create or replace view beacon.usable_source_evidence as
 select e.id,e.item_id,e.revision_key,e.published_at,e.updated_at,e.observed_at,e.expires_at,
        i.source_id,i.namespace,i.native_id,i.canonical_url,i.policy_revision,e.live
 from beacon.source_evidence e join beacon.source_item i on i.id=e.item_id
 join beacon.source s on s.id=i.source_id
 join lateral (select * from beacon.source_policy p where p.source_id=i.source_id order by revision desc limit 1) p on true
 where s.enabled and p.revision=i.policy_revision and p.revoked_at is null and p.collection and p.storage
 and p.zero_cost and p.reviewed_at<=now() and p.expires_at>now() and e.expires_at>now();

-- A revocation cannot be undone by changing or deleting the most recent row.
create function beacon.guard_source_policy() returns trigger language plpgsql as $$
begin
  if tg_op='DELETE' or (tg_op='UPDATE' and (
     old.revoked_at is not null or new.revoked_at is null or
     (to_jsonb(old)-'revoked_at') is distinct from (to_jsonb(new)-'revoked_at'))) then
    raise exception 'Insert a new source policy revision instead';
  end if;
  perform 1 from beacon.source where id=new.source_id for update;
  insert into beacon.audit_event(actor,action,outcome)
    values ('operator',case when new.revoked_at is null then 'source.grant_recorded' else 'source.revoked' end,
            new.source_id || '/' || new.revision);
  return new;
end;
$$;
create trigger guard_source_policy before insert or update or delete on beacon.source_policy
  for each row execute function beacon.guard_source_policy();

-- Operational updates must never override an operator's enabled flag or cadence.
revoke update on beacon.source from beacon_worker;
grant update (next_due,hold_until,quota_remaining,last_success,last_state,last_reason,verified,
  completed_through,window_start,window_end,cursor,checkpoint_revision,window_policy,cursor_reset,gaps)
  on beacon.source to beacon_worker;
