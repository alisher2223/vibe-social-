alter table public.reports
  drop constraint if exists reports_no_self_report;
alter table public.reports
  add constraint reports_no_self_report
  check (reported_user_id is null or reported_user_id <> reporter_id);
