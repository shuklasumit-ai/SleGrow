# Activity Templates Enhancement Implementation Plan
## Adding Actions with Points and Lead Progression Integration

### Current System Analysis

**Existing Structure:**
- Activity Templates have `templateData` JSONB field for custom reporting forms
- Templates linked to Activity Types with `isDefault` flag support
- Basic CRUD operations and template management in place
- Storage layer and API routes established

**Gap Analysis:**
- Missing: Actions within templates with point assignments
- Missing: Integration with Lead Progression Setup for flow configuration
- Missing: Default vs non-default template selection in progression flows
- Missing: Action-based scoring system for both manual and configured flows

## Enhancement Implementation Plan

### Phase 1: Database Schema Enhancement (Day 1)

#### 1.1 Add Activity Template Actions Table
```sql
-- New table for template actions with points
CREATE TABLE activity_template_actions (
  id SERIAL PRIMARY KEY,
  template_id INTEGER REFERENCES activity_templates(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  points INTEGER NOT NULL DEFAULT 0,
  is_required BOOLEAN DEFAULT false,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Index for performance
CREATE INDEX idx_template_actions_template_id ON activity_template_actions(template_id);
CREATE INDEX idx_template_actions_sort_order ON activity_template_actions(template_id, sort_order);
```

#### 1.2 Update Activity Templates Schema
```typescript
// Enhanced templateData structure
interface EnhancedTemplateData {
  // Existing form fields (preserved)
  fields: TemplateField[];
  layout?: LayoutConfig;
  
  // New action configuration
  actionConfig: {
    allowCustomActions: boolean; // Can users add custom actions?
    requireAllActions: boolean;  // Must all actions be completed?
    totalPossiblePoints: number; // Sum of all action points
  };
}
```

### Phase 2: Backend Enhancement (Day 2-3)

#### 2.1 Storage Layer Enhancement
**File: `server/storage/storage-activity-templates.ts`**

```typescript
// New methods to add:
async getTemplateWithActions(templateId: number): Promise<TemplateWithActions>
async createTemplateAction(templateId: number, action: InsertTemplateAction): Promise<TemplateAction>
async updateTemplateAction(actionId: number, updates: UpdateTemplateAction): Promise<TemplateAction>
async deleteTemplateAction(actionId: number): Promise<boolean>
async reorderTemplateActions(templateId: number, actionIds: number[]): Promise<boolean>
async getDefaultTemplateForActivityType(activityTypeId: number): Promise<Template | null>
async getAvailableTemplatesForProgression(activityTypeId: number): Promise<Template[]>
```

#### 2.2 API Routes Enhancement
**File: `server/routes/activity-templates-routes.ts`**

```typescript
// New routes to add:
GET    /api/activity-templates/:id/actions          // Get template actions
POST   /api/activity-templates/:id/actions          // Create new action
PUT    /api/activity-templates/actions/:actionId    // Update action
DELETE /api/activity-templates/actions/:actionId    // Delete action
PUT    /api/activity-templates/:id/actions/reorder  // Reorder actions

// Enhanced routes:
GET    /api/activity-templates/:id/complete         // Get template with actions and form data
GET    /api/activity-templates/for-progression/:activityTypeId // Templates available for progression setup
```

### Phase 3: Frontend Enhancement (Day 4-5)

#### 3.1 Enhanced Template Builder Component
**File: `client/src/components/activity-templates/TemplateBuilder.tsx`**

**Features:**
- Tabbed interface: "Form Fields" + "Actions & Points"
- Drag-and-drop action reordering
- Point assignment with validation
- Action requirement settings
- Real-time total points calculation

#### 3.2 Action Management Component
**File: `client/src/components/activity-templates/ActionManager.tsx`**

```typescript
interface ActionManagerProps {
  templateId: number;
  actions: TemplateAction[];
  onActionsChange: (actions: TemplateAction[]) => void;
}

// Features:
- Add/Edit/Delete actions
- Point assignment (1-100 range)
- Required action toggle
- Action reordering
- Total points display
```

#### 3.3 Template Selection for Progression Setup
**File: `client/src/components/lead-progression/TemplateSelector.tsx`**

```typescript
interface TemplateSelectorProps {
  activityTypeId: number;
  selectedTemplateId?: number;
  onTemplateSelect: (templateId: number) => void;
  showDefaultOnly?: boolean; // For manual flow
}

// Features:
- Display available templates for activity type
- Show default vs custom templates
- Preview template actions and points
- Template comparison view
```

### Phase 4: Lead Progression Integration (Day 6-7)

#### 4.1 Enhanced Lead Progression Setup
**Integration Points:**
1. When admin configures activities for phases, they select specific templates
2. Template selection shows available actions and total points
3. Admin can override template or create custom actions
4. Default templates automatically used for manual flow

#### 4.2 Activity Execution Enhancement
**File: `client/src/components/leads/ActivityExecutionModal.tsx`**

**Enhanced Features:**
- Load template actions dynamically
- Action completion checklist
- Point assignment per action (editable in manual flow)
- Progress tracking with visual indicators
- Total activity points calculation

### Phase 5: Template Management UI (Day 8)

#### 5.1 Enhanced Template List View
**Features:**
- Template cards showing action count and total points
- Default template badges
- Activity type grouping
- Template usage statistics

#### 5.2 Template Detail/Preview
**Features:**
- Combined view: form fields + actions
- Point distribution visualization
- Template effectiveness metrics
- Usage in progression flows indicator

## Implementation Steps

### Step 1: Database Schema Update
```bash
# Run database migration
npm run db:push
```

**Schema Changes:**
1. Create `activity_template_actions` table
2. Add indexes for performance
3. Update TypeScript types in `shared/schema.ts`

### Step 2: Backend Storage Enhancement
1. Update `ActivityTemplateStorage` class with action methods
2. Enhance existing template queries to include actions
3. Add validation for action points and requirements
4. Create transaction-based action management

### Step 3: API Routes Enhancement
1. Add action CRUD routes
2. Enhance template retrieval with actions
3. Add progression-specific template endpoints
4. Update error handling and validation

### Step 4: Frontend Component Development
1. Create `ActionManager` component
2. Enhance `TemplateBuilder` with actions tab
3. Build `TemplateSelector` for progression setup
4. Update existing template list and preview components

### Step 5: Lead Progression Integration
1. Update progression setup to use template selector
2. Enhance activity execution with action tracking
3. Add template override functionality
4. Implement point calculation logic

### Step 6: Testing and Validation
1. Test template creation with actions
2. Validate progression setup integration
3. Test activity execution with action completion
4. Verify point calculations

## Expected Outcomes

### For Administrators:
- Create comprehensive activity templates with defined actions and points
- Set up progression flows with specific template assignments
- Override templates for specific phase configurations
- Monitor template usage and effectiveness

### For Sales Personnel:
- Execute activities with structured action completion
- See point assignments and progress tracking
- Use default templates in manual flow
- Get consistent activity structure across flows

### System Benefits:
- Standardized activity execution across manual and configured flows
- Consistent point assignment and scoring mechanisms
- Foundation for intelligent behavior tracking
- Enhanced reporting and analytics capabilities

## Technical Requirements

### Database:
- Add `activity_template_actions` table
- Maintain referential integrity with CASCADE deletes
- Index optimization for template action queries

### Backend:
- Enhanced storage methods for action management
- Transaction support for bulk action operations
- Validation for point assignments and requirements

### Frontend:
- Responsive template builder interface
- Real-time point calculation
- Drag-and-drop action management
- Template selection with preview capabilities

### Integration:
- Seamless integration with lead progression setup
- Activity execution modal enhancement
- Point tracking and calculation system

## Success Metrics

1. **Template Completeness**: All activity types have default templates with actions
2. **Usage Adoption**: Progression flows configured with specific templates
3. **Point Consistency**: Action points properly assigned and calculated
4. **User Experience**: Intuitive template creation and management interface
5. **System Integration**: Smooth integration between templates and progression flows

This comprehensive enhancement will establish the foundation for intelligent behavior tracking while providing immediate value through structured activity management and consistent point assignment across all workflow types.