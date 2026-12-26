create table beacon.owner (
  id smallint primary key check(id=1), credential_epoch text
);
insert into beacon.owner(id) values(1);
create table beacon.session (
  digest text primary key, owner_id smallint not null default 1 references beacon.owner,
  epoch text not null, expires_at timestamptz not null, last_seen timestamptz not null default now(),
  revoked_at timestamptz
);
create index session_expiry on beacon.session(expires_at);
create table beacon.login_limit (
  bucket text primary key, start_at timestamptz not null default now(), attempts int not null check(attempts>=0)
);
create table beacon.audit_event (
  id uuid primary key default gen_random_uuid(), at timestamptz not null default now(),
  actor text not null, action text not null, target uuid, outcome text not null
);
create index audit_target on beacon.audit_event(target,at);
create table beacon.config_revision (
  kind text not null, revision int not null check(revision>0), settings jsonb not null,
  primary key(kind,revision)
);
insert into beacon.config_revision values('platform',1,'{"zone":"Asia/Kolkata"}');
create table beacon.policy_revision (
  purpose text not null, revision int not null check(revision>0), allowed boolean not null default false,
  expires_at timestamptz, primary key(purpose,revision)
);
insert into beacon.policy_revision values('paid',1,false,null);
create table beacon.budget_bucket (
  id uuid primary key default gen_random_uuid(), scope text not null, period_start timestamptz not null,
  currency char(3) not null, cap bigint not null default 0, spent bigint not null default 0, held bigint not null default 0,
  unique(scope,period_start), check(spent>=0 and held>=0 and spent+held<=cap)
);
create table beacon.reservation (
  attempt_key uuid primary key, bucket uuid not null references beacon.budget_bucket,
  maximum bigint not null check(maximum>=0), closed_at timestamptz
);
create index open_holds on beacon.reservation(bucket) where closed_at is null;
create table beacon.usage_event (
  attempt_key uuid primary key references beacon.reservation, provider text not null, model text not null,
  units bigint not null check(units>=0), cost bigint not null check(cost>=0), duration_ms int not null check(duration_ms>=0)
);
create table beacon.worker (
  id uuid primary key, beat timestamptz not null default now()
);
create table beacon.job_run (
  id uuid primary key default gen_random_uuid(), kind text not null check(kind='smoke'), domain_key uuid not null,
  state text not null default 'pending' check(state in ('pending','active','complete','failed')),
  due_at timestamptz not null default now(), deadline timestamptz not null default now()+interval '15 minutes',
  input_revision integer not null default 1, epoch int not null default 0 check(epoch between 0 and 3),
  lease_owner uuid, lease_until timestamptz, last_error text,
  unique(kind,domain_key)
);
create index pending_run on beacon.job_run(due_at) where state='pending';
create index active_lease on beacon.job_run(lease_until) where state='active';
create table beacon.outbox (
  event_key uuid primary key references beacon.job_run, topic text not null check(topic='smoke'),
  next_at timestamptz not null default now(), sent_at timestamptz, deliveries int not null default 0 check(deliveries>=0)
);
create index pending_events on beacon.outbox(next_at) where sent_at is null;
create table beacon.job_attempt (
  run_id uuid references beacon.job_run, ordinal int not null, worker_id uuid not null,
  started_at timestamptz not null default now(), result text not null default 'active', primary key(run_id,ordinal)
);
create table beacon.smoke_effect (
  run_id uuid primary key references beacon.job_run, at timestamptz not null default now()
);

revoke all on schema beacon from public;
grant usage on schema beacon to beacon_web, beacon_worker;
grant select on beacon.migration,beacon.worker,beacon.job_run,beacon.job_attempt,beacon.config_revision,beacon.policy_revision to beacon_web,beacon_worker;
grant insert on beacon.audit_event to beacon_web,beacon_worker;
grant select,update on beacon.owner to beacon_web;
grant select,insert,update,delete on beacon.session,beacon.login_limit to beacon_web;
grant insert on beacon.job_run,beacon.outbox to beacon_web;
grant select,insert,update,delete on beacon.worker to beacon_worker;
grant update on beacon.job_run to beacon_worker;
grant select,update on beacon.outbox to beacon_worker;
grant insert,update on beacon.job_attempt to beacon_worker;
grant insert,select on beacon.smoke_effect to beacon_worker;
