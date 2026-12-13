-- Expert profile photos are public: members and the public expert page show them. Only the server uploads.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('expert-photos', 'expert-photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']);
