-- Persist QA Sentinel's visual inspection separately from human team notes.
ALTER TABLE cc_snips ADD COLUMN inspection TEXT NOT NULL DEFAULT '';
