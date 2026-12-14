-- Creators: fitness creators who share Ascend with their followers. They are experts of kind 'creator' (calls optional),
-- get a short page at /c/<handle>, and earn 20% of each first paid month like any expert's referral.
-- Anyone who joins through a creator's or expert's link gets 7 free days instead of 3.

alter table public.experts drop constraint experts_kind_check,
  add constraint experts_kind_check check (kind in ('coach', 'dietitian', 'doctor', 'creator'));
alter table public.expert_applications drop constraint expert_applications_kind_check,
  add constraint expert_applications_kind_check check (kind in ('coach', 'dietitian', 'doctor', 'creator'));

alter table public.experts add column handle text unique check (handle ~ '^[a-z0-9_]{3,30}$');

-- Set by the server at signup (creditExpert); not granted to members.
alter table public.profiles add column trial_days smallint not null default 3 check (trial_days between 3 and 7);
