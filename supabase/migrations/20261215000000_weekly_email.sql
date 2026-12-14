-- The weekly report email, on by default for members with an email address; off from its stop link or from Me.
alter table public.profiles add column weekly_email boolean not null default true;
grant update (weekly_email) on public.profiles to authenticated;

-- Every hour, ask the app to send the reports that are due (Sunday from 6 pm in each member's time zone).
-- reminder_sends is the once-a-week lock. app_url and cron_secret are the same Vault secrets as meal-reminders.
select cron.schedule(
  'weekly-report',
  '0 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'app_url') || '/api/cron/weekly',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    )
  );
  $$
);
