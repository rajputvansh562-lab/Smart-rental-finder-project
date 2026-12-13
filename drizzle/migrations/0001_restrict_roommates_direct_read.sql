DROP POLICY IF EXISTS "Anyone can browse roommate profiles" ON public.roommates;

REVOKE SELECT ON public.roommates FROM anon;

CREATE POLICY "Members read own roommate profile, admins read all"
ON public.roommates
FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
);

CREATE INDEX IF NOT EXISTS roommates_user_id_idx ON public.roommates (user_id);