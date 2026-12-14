-- Form check replays, so a past check plays back on any phone: "<user id>/<check id>" is the video and
-- "<user id>/<check id>.json" the pose in each frame and the stills at the moments to fix. Private: uploaded through
-- one-time signed URLs and read through short-lived signed URLs the server makes for the check's owner.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('form-checks', 'form-checks', false, 52428800, array['video/*', 'application/json']);
