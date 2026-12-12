-- Krono: user-managed categories. One category per to-do, used for grouping
-- and filtering, with or without the AI.

CREATE TABLE categories (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 40),
  color      TEXT NOT NULL DEFAULT 'slate'
             CHECK (color IN ('slate','red','orange','amber','green','teal','sky','indigo','violet','pink')),
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Lets todos reference (id, user_id), so a to-do can only use its owner's categories.
  UNIQUE (id, user_id)
);

CREATE UNIQUE INDEX categories_user_name_idx ON categories (user_id, lower(btrim(name)));

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY owner_only ON categories FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

ALTER TABLE todos ADD COLUMN category_id UUID;
ALTER TABLE todos
  ADD CONSTRAINT todos_category_owner_fk
  FOREIGN KEY (category_id, user_id) REFERENCES categories (id, user_id)
  ON DELETE SET NULL (category_id);
CREATE INDEX todos_category_idx ON todos (category_id);

-- Starter categories; users rename or delete them freely.
CREATE FUNCTION seed_default_categories(p_user UUID)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO categories (user_id, name, color, sort_order)
  SELECT p_user, d.name, d.color, d.ord
    FROM (VALUES
      ('SAP', 'sky', 0),
      ('iDempiere/ERP', 'indigo', 1),
      ('Jaspersoft', 'amber', 2),
      ('PostgreSQL', 'teal', 3),
      ('n8n', 'pink', 4),
      ('Reverse engineering', 'violet', 5)
    ) AS d(name, color, ord)
  ON CONFLICT DO NOTHING;
$$;
REVOKE ALL ON FUNCTION seed_default_categories(UUID) FROM PUBLIC, anon, authenticated;

-- Existing users get the starters once.
SELECT seed_default_categories(id) FROM auth.users;

-- New users get them at sign-up.
CREATE FUNCTION handle_new_user_categories()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM seed_default_categories(NEW.id);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION handle_new_user_categories() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created_categories
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user_categories();

-- save_plan now also stores category_id. Ids the user cannot see are dropped
-- (RLS on categories), so a bad id never fails the whole save.
CREATE OR REPLACE FUNCTION save_plan(p_note_id UUID, p_summary TEXT, p_questions JSONB, p_todos JSONB)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  UPDATE notes
     SET summary = p_summary, questions = COALESCE(p_questions, '[]'::jsonb)
   WHERE id = p_note_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'note % not found', p_note_id USING ERRCODE = 'P0002';
  END IF;

  DELETE FROM todos WHERE note_id = p_note_id;

  INSERT INTO todos (note_id, title, requester, priority, tags, reason, approach, steps, sort_order, category_id)
  SELECT p_note_id,
         t.value->>'title',
         NULLIF(t.value->>'requester', ''),
         COALESCE(t.value->>'priority', 'Medium'),
         COALESCE(ARRAY(SELECT jsonb_array_elements_text(t.value->'tags')), '{}'),
         NULLIF(t.value->>'reason', ''),
         NULLIF(t.value->>'approach', ''),
         COALESCE(
           (SELECT jsonb_agg(jsonb_build_object('title', s.value, 'done', false) ORDER BY s.ordinality)
              FROM jsonb_array_elements_text(t.value->'steps') WITH ORDINALITY AS s(value, ordinality)),
           '[]'::jsonb),
         t.ordinality - 1,
         (SELECT c.id FROM categories c
           WHERE c.id::text = NULLIF(t.value->>'category_id', ''))
    FROM jsonb_array_elements(p_todos) WITH ORDINALITY AS t(value, ordinality);
END;
$$;
