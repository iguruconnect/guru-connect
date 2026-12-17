-- GURU CONNECT PERMANENT REGISTRATION + ADMIN DELETE FIX
-- Run ONCE in Supabase SQL Editor. Safe to re-run.
-- Installs the verified Student/Tutor registration RPC and permanent Admin delete RPC.

begin;

-- Persist the selected tutor membership plan so public tutor search can rank Premium tutors accurately.
alter table public.tutor_profiles add column if not exists payment_plan text not null default 'regular_free';

create or replace function public.gc_register_verified_profile(
  p_user_id uuid, p_role text, p_data jsonb
) returns jsonb
language plpgsql security definer set search_path=public,auth as $$
declare
  v_role text := lower(trim(coalesce(p_role,'')));
  v_count integer;
  v_student public.student_profiles;
  v_tutor public.tutor_profiles;
begin
  if auth.uid() is null then raise exception 'Authenticated Supabase session is required'; end if;
  if auth.uid() <> p_user_id then raise exception 'Registration user mismatch'; end if;
  if v_role not in ('student','tutor') then raise exception 'Registration role must be student or tutor'; end if;

  update public.profiles set role=v_role, full_name=nullif(trim(coalesce(p_data->>'name','')),''),
    email=lower(trim(coalesce(p_data->>'email',''))), phone=nullif(trim(coalesce(p_data->>'phone','')),'')
    where id=p_user_id;
  get diagnostics v_count=row_count;
  if v_count=0 then
    insert into public.profiles(id,role,full_name,email,phone) values(
      p_user_id,v_role,nullif(trim(coalesce(p_data->>'name','')),''),
      lower(trim(coalesce(p_data->>'email',''))),nullif(trim(coalesce(p_data->>'phone','')),'')
    );
  end if;

  if v_role='student' then
    update public.student_profiles set
      name=p_data->>'name', course=p_data->>'course', stream=p_data->>'stream', standard=p_data->>'std',
      subject=p_data->>'subject', learning_requirement=p_data->>'learning_requirement', year=p_data->>'std',
      semester='', college=p_data->>'college', division=p_data->>'division', roll_number=p_data->>'roll',
      email=lower(trim(coalesce(p_data->>'email',''))), phone=p_data->>'phone', location=p_data->>'location',
      address='', mode='', teaching_mode='', languages='', availability='', member_since=p_data->>'registration_date',
      record_no='', data_source='registration', about_me=p_data->>'about_me',
      achievement_photos=coalesce(p_data->'achievement_photos','[]'::jsonb),
      helpline_plan=coalesce(p_data->>'helpline_plan',''), helpline_status=coalesce(p_data->>'helpline_status',''),
      helpline_course=coalesce(p_data->>'helpline_course',''), helpline_subject=coalesce(p_data->>'helpline_subject',''),
      helpline_subject_count=coalesce((nullif(p_data->>'helpline_subject_count',''))::integer,0),
      helpline_amount=coalesce((nullif(p_data->>'helpline_amount',''))::numeric,0),
      privacy=coalesce(p_data->'privacy','{}'::jsonb), photo_url=nullif(trim(coalesce(p_data->>'photo_url','')),''),
      is_illustrative=false, registration_status='registered'
    where user_id=p_user_id;
    get diagnostics v_count=row_count;
    if v_count=0 then
      insert into public.student_profiles (
        user_id,name,course,stream,standard,subject,learning_requirement,year,semester,
        college,division,roll_number,email,phone,location,address,mode,teaching_mode,
        languages,availability,member_since,record_no,data_source,about_me,achievement_photos,
        helpline_plan,helpline_status,helpline_course,helpline_subject,helpline_subject_count,
        helpline_amount,privacy,photo_url
      ) values (
        p_user_id,p_data->>'name',p_data->>'course',p_data->>'stream',p_data->>'std',
        p_data->>'subject',p_data->>'learning_requirement',p_data->>'std','',
        p_data->>'college',p_data->>'division',p_data->>'roll',
        lower(trim(coalesce(p_data->>'email',''))),p_data->>'phone',p_data->>'location','',
        '','','','',p_data->>'registration_date','registration',p_data->>'about_me',
        coalesce(p_data->'achievement_photos','[]'::jsonb),coalesce(p_data->>'helpline_plan',''),
        coalesce(p_data->>'helpline_status',''),coalesce(p_data->>'helpline_course',''),
        coalesce(p_data->>'helpline_subject',''),coalesce((nullif(p_data->>'helpline_subject_count',''))::integer,0),
        coalesce((nullif(p_data->>'helpline_amount',''))::numeric,0),coalesce(p_data->'privacy','{}'::jsonb),
        nullif(trim(coalesce(p_data->>'photo_url','')),'')
      );
      update public.student_profiles set is_illustrative=false, registration_status='registered' where user_id=p_user_id;
    end if;
    select * into v_student from public.student_profiles where user_id=p_user_id limit 1;
    return jsonb_build_object('ok',true,'role','student','profile',to_jsonb(v_student));
  else
    update public.tutor_profiles set
      name=p_data->>'name', subject=p_data->>'subject', stream='', experience=p_data->>'experience',
      qualification=p_data->>'qualification', college=p_data->>'tutor_college', teaching_college=p_data->>'teaching_college',
      address=p_data->>'address', price=p_data->>'rate_hour', about_me=p_data->>'about_me',
      payment_plan=case when p_data->>'payment_plan' in ('premium_200','premium_verified_300','special_premium_6000') then p_data->>'payment_plan' else 'regular_free' end,
      photo_url=nullif(trim(coalesce(p_data->>'photo_url','')),''), verified=false, paid_status='PENDING', rating=null,
      review_count=0, students_taught='', teaching_mode='', location=p_data->>'location', languages='', availability='',
      teaching_since=p_data->>'registration_date', is_illustrative=false, registration_status='registered'
    where user_id=p_user_id;
    get diagnostics v_count=row_count;
    if v_count=0 then
      insert into public.tutor_profiles(
        user_id,name,subject,stream,experience,qualification,college,teaching_college,address,price,about_me,photo_url,
        verified,paid_status,rating,review_count,students_taught,teaching_mode,location,languages,availability,teaching_since,
        is_illustrative,registration_status,payment_plan
      ) values(
        p_user_id,p_data->>'name',p_data->>'subject','',p_data->>'experience',p_data->>'qualification',p_data->>'tutor_college',
        p_data->>'teaching_college',p_data->>'address',p_data->>'rate_hour',p_data->>'about_me',
        nullif(trim(coalesce(p_data->>'photo_url','')),''),false,'PENDING',null,0,'','','',p_data->>'location','','',
        p_data->>'registration_date',false,'registered',
        case when p_data->>'payment_plan' in ('premium_200','premium_verified_300','special_premium_6000') then p_data->>'payment_plan' else 'regular_free' end
      );
    end if;
    select * into v_tutor from public.tutor_profiles where user_id=p_user_id limit 1;
    return jsonb_build_object('ok',true,'role','tutor','profile',to_jsonb(v_tutor));
  end if;
end;
$$;

revoke all on function public.gc_register_verified_profile(uuid,text,jsonb) from public;
grant execute on function public.gc_register_verified_profile(uuid,text,jsonb) to authenticated;

create or replace function public.gc_admin_delete_user(p_user_id uuid)
returns jsonb language plpgsql security definer set search_path=public,auth as $$
declare
  caller uuid:=auth.uid(); target_role text;
begin
  if caller is null then raise exception 'Staff/Admin authentication is required.'; end if;
  if not exists(select 1 from public.profiles where id=caller and lower(coalesce(role,'')) in ('admin','staff','administrator'))
     and lower(coalesce((select email from auth.users where id=caller),''))<>'guruconnect.in@gmail.com' then
    raise exception 'Only an authorized Staff/Admin can delete users.';
  end if;
  if p_user_id is null then raise exception 'User ID is required.'; end if;
  select lower(role) into target_role from public.profiles where id=p_user_id;
  if target_role is null then
    if exists(select 1 from auth.users where id=p_user_id) then target_role='unknown'; else raise exception 'User account was not found.'; end if;
  end if;
  if target_role not in ('student','tutor','unknown') then raise exception 'Only Student/Tutor accounts can be deleted.'; end if;

  -- Remove the role rows and canonical profile first. Auth deletion then removes the account itself.
  delete from public.tutor_profiles where user_id=p_user_id;
  delete from public.student_profiles where user_id=p_user_id;
  delete from public.profiles where id=p_user_id;
  delete from auth.users where id=p_user_id;

  if exists(select 1 from auth.users where id=p_user_id) then
    raise exception 'Supabase Auth account could not be deleted. Check foreign-key dependencies on auth.users.';
  end if;
  return jsonb_build_object('ok',true,'deleted',true,'user_id',p_user_id,'role',target_role);
end;
$$;

revoke all on function public.gc_admin_delete_user(uuid) from public;
grant execute on function public.gc_admin_delete_user(uuid) to authenticated;

notify pgrst,'reload schema';
commit;
