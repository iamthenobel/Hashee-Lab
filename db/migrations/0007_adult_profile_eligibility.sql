-- Review existing profiles before applying. NOT VALID preserves existing rows
-- but enforces the constraint on new inserts and updates. This does not prevent
-- Neon Auth from creating an identity or independently verify a declared age.
BEGIN;
ALTER TABLE public.user_profiles ADD CONSTRAINT user_profiles_adult_age
  CHECK (age IS NOT NULL AND age >= 18 AND age <= 120) NOT VALID;
COMMIT;
-- After reviewing and correcting existing records, validate separately:
-- ALTER TABLE public.user_profiles VALIDATE CONSTRAINT user_profiles_adult_age;
