-- CRITICAL SECURITY FIX
-- 1. emis_attendance_records: drop the USING(true) SELECT policy — it exposed every
--    staff member's attendance (incl. signature payloads) to all signed-in users.
drop policy if exists "Staff select attendance" on public.emis_attendance_records;

-- 2. emis_qr_tokens: drop the USING(true) SELECT policy — it exposed HMAC-signed
--    token secrets to all signed-in users, enabling forged attendance QR codes.
drop policy if exists "Authenticated read tokens" on public.emis_qr_tokens;

-- 3. Deduplicate emis_qr_locations: two identical public-read policies existed.
drop policy if exists "qr_loc_read" on public.emis_qr_locations;