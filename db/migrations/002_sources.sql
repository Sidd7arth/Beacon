create table beacon.source (
  id text primary key,
  enabled boolean not null default true,
  cadence_seconds int not null check(cadence_seconds>=3600),
  next_due timestamptz,
  hold_until timestamptz,
  quota_remaining int,
  last_success timestamptz,
  last_state text,
  last_reason text,
  verified boolean not null default false,
  completed_through bigint,
  window_start bigint,
  window_end bigint,
  cursor int,
  checkpoint_revision int not null default 0,
  window_policy int,
  cursor_reset boolean not null default false,
  gaps int not null default 0
);
insert into beacon.source(id,cadence_seconds) values
 ('hacker_news',3600),('github',3600),('stack_exchange',3600),
 ('yc_rfs',86400),('reddit',3600),('x',3600),('product_hunt',86400);

-- Only the operator using the migration role can authorize collection.
create table beacon.source_policy (
  source_id text references beacon.source, revision int check(revision>0),
  approval_ref text not null, reviewed_at timestamptz not null, expires_at timestamptz not null,
  scope text not null, collection boolean not null, storage boolean not null,
  zero_cost boolean not null, retention_seconds int not null check(retention_seconds>0),
  daily_requests int not null check(daily_requests>0),
  revoked_at timestamptz,
  primary key(source_id,revision), check(expires_at>reviewed_at)
);
create table beacon.discovery_slot (
  slot timestamptz primary key, coalesced_hours int not null check(coalesced_hours>=0)
);
create table beacon.source_run (
  id uuid primary key default gen_random_uuid(),
  source_id text not null references beacon.source,
  slot timestamptz not null references beacon.discovery_slot,
  state text not null, reason text,
  policy_revision int, requested int not null default 0, pages int not null default 0,
  seen int not null default 0, revisions int not null default 0, removed int not null default 0,
  epoch int not null default 0, lease_until timestamptz,
  due_at timestamptz not null,
  deadline timestamptz not null,
  checked_removals boolean not null default false,
  unique(source_id,slot)
);
create unique index source_run_active on beacon.source_run(source_id) where state in ('pending','running');
create table beacon.source_quota (
  source_id text references beacon.source, day date,
  requests int not null check(requests>=0), primary key(source_id,day)
);
create table beacon.source_item (
  id uuid primary key default gen_random_uuid(), source_id text not null references beacon.source,
  namespace text not null, native_id text not null, canonical_url text not null,
  policy_revision int not null, last_checked timestamptz not null,
  unique(source_id,namespace,native_id)
);
create index source_item_recheck on beacon.source_item(source_id,last_checked,id);
create table beacon.source_evidence (
  id uuid primary key default gen_random_uuid(), item_id uuid not null references beacon.source_item on delete cascade,
  revision_key text not null, published_at timestamptz not null, updated_at timestamptz not null,
  observed_at timestamptz not null, expires_at timestamptz not null,
  unique(item_id,revision_key)
);
create index source_evidence_expiry on beacon.source_evidence(expires_at);
-- Events use internal IDs only. Upsert events disappear on withdrawal.
create table beacon.source_event (
  id uuid primary key default gen_random_uuid(), source_id text not null references beacon.source,
  item_id uuid not null, evidence_id uuid references beacon.source_evidence on delete cascade,
  kind text not null check(kind in ('revision','withdrawal')),
  at timestamptz not null
);
create unique index evidence_revision_event on beacon.source_event(evidence_id) where evidence_id is not null;
create view beacon.usable_source_evidence as
 select e.*, i.source_id, i.namespace, i.native_id, i.canonical_url, i.policy_revision
 from beacon.source_evidence e join beacon.source_item i on i.id=e.item_id
 join beacon.source s on s.id=i.source_id
 join lateral (select * from beacon.source_policy p where p.source_id=i.source_id order by revision desc limit 1) p on true
 where s.enabled and p.revision=i.policy_revision and p.revoked_at is null and p.collection and p.storage
 and p.zero_cost and p.reviewed_at<=now() and p.expires_at>now() and e.expires_at>now();

create view beacon.source_health_policy as
 select distinct on (source_id) source_id,revision,scope,reviewed_at,expires_at,revoked_at,collection,storage,zero_cost
 from beacon.source_policy order by source_id,revision desc;
grant select on beacon.source,beacon.source_run,beacon.source_health_policy to beacon_web;
grant select,update on beacon.source to beacon_worker;
grant select on beacon.source_policy to beacon_worker;
grant select,insert,update on beacon.discovery_slot,beacon.source_run,beacon.source_quota to beacon_worker;
grant select,insert,update,delete on beacon.source_item,beacon.source_evidence to beacon_worker;
grant select,insert,delete on beacon.source_event to beacon_worker;
grant select on beacon.usable_source_evidence to beacon_worker;
