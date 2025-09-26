-- Enhanced Activity Template Actions Migration
-- Add new columns for action grouping and business logic

ALTER TABLE activity_template_actions 
ADD COLUMN action_type TEXT NOT NULL DEFAULT 'process',
ADD COLUMN action_group_id TEXT,
ADD COLUMN group_selection_type TEXT DEFAULT 'single';

-- Add check constraints for validation
ALTER TABLE activity_template_actions 
ADD CONSTRAINT chk_action_type CHECK (action_type IN ('process', 'outcome'));

ALTER TABLE activity_template_actions 
ADD CONSTRAINT chk_group_selection_type CHECK (group_selection_type IN ('single', 'multiple', 'required_single'));

-- Create index for action groups
CREATE INDEX IF NOT EXISTS idx_template_actions_group ON activity_template_actions(template_id, action_group_id);

COMMENT ON COLUMN activity_template_actions.action_type IS 'Type of action: process (must be done) or outcome (result of activity)';
COMMENT ON COLUMN activity_template_actions.action_group_id IS 'Groups mutually exclusive actions together';
COMMENT ON COLUMN activity_template_actions.group_selection_type IS 'How many actions can be selected from group: single, multiple, required_single';