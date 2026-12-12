-- Krono v1.0: schema (PRD section 7) plus the save_plan helper.

CREATE TABLE notes (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL DEFAULT 'dump' CHECK (kind IN ('dump','meeting')),
  raw_text   TEXT NOT NULL,
  summary    TEXT,
  questions  JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE todos (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  note_id    UUID REFERENCES notes(id) ON DELETE SET NULL,
  title      TEXT NOT NULL,
  requester  TEXT,
  priority   TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low','Medium','High','Urgent')),
  tags       TEXT[] NOT NULL DEFAULT '{}',
  reason     TEXT,
  approach   TEXT,
  steps      JSONB NOT NULL DEFAULT '[]', -- [{ "title": "", "done": false }]
  sort_order INT NOT NULL DEFAULT 0,
  done_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX notes_user_created_idx ON notes (user_id, created_at DESC);
CREATE INDEX todos_note_idx ON todos (note_id);
CREATE INDEX todos_user_open_idx ON todos (user_id) WHERE done_at IS NULL;

ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE todos ENABLE ROW LEVEL SECURITY;

CREATE POLICY owner_only ON notes FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY owner_only ON todos FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Saves an approved preview in one transaction: updates the note and replaces
-- its to-dos. SECURITY INVOKER, so RLS still applies to every statement.
-- p_todos: [{ title, requester, priority, tags: [], reason, approach, steps: [""] }]
CREATE FUNCTION save_plan(p_note_id UUID, p_summary TEXT, p_questions JSONB, p_todos JSONB)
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

  INSERT INTO todos (note_id, title, requester, priority, tags, reason, approach, steps, sort_order)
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
         t.ordinality - 1
    FROM jsonb_array_elements(p_todos) WITH ORDINALITY AS t(value, ordinality);
END;
$$;

REVOKE ALL ON FUNCTION save_plan(UUID, TEXT, JSONB, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION save_plan(UUID, TEXT, JSONB, JSONB) TO authenticated;
