insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('rescue-images','rescue-images',false,2097152,array['image/jpeg']);
create policy own_image_upload on storage.objects for insert to authenticated
 with check(bucket_id='rescue-images' and my_role()='PROVIDER' and (storage.foldername(name))[1]=auth.uid()::text and storage.extension(name)='jpg');
create policy listing_images on storage.objects for select to authenticated
 using(bucket_id='rescue-images' and ((storage.foldername(name))[1]=auth.uid()::text or exists(select from food_listings where storage.objects.name=any(photos))));
