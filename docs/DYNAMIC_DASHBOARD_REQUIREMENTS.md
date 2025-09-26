# Dynamic Dashboard Implementation Requirements

## Project Overview
Transform the current hardcoded dashboard (`/dashboard` route) into a dynamic, database-driven system with personalized widget-based components. All existing visual elements and layout will be preserved while making data dynamic and user-customizable.

## Current Dashboard Structure Analysis
### Existing Components:
1. **Stats Overview Section**: 4 StatCards displaying:
   - Total Revenue ($124,500)
   - Active Leads (145)
   - Quotes Sent (38) 
   - Conversion Rate (24%)

2. **Charts Section**: Tabbed interface with:
   - Revenue Overview (LineChart)
   - Leads Overview (BarChart) 
   - Conversion Overview (LineChart)
   - Lead Sources (PieChart)

3. **Pipeline and Activities Section**:
   - LeadsPipeline visualization
   - Recent Activities list

## Implementation Requirements

### 1. Widget Architecture
- **Convert each dashboard section into independent widget components**
- **Widget Types to Create**:
  - `RevenueStatsWidget`: Total Revenue StatCard
  - `LeadsStatsWidget`: Active Leads StatCard  
  - `QuotesStatsWidget`: Quotes Sent StatCard
  - `ConversionStatsWidget`: Conversion Rate StatCard
  - `RevenueChartWidget`: Revenue overview charts (Line/Bar)
  - `LeadsChartWidget`: Leads analysis charts
  - `ConversionChartWidget`: Conversion tracking charts
  - `LeadSourcesWidget`: Lead sources pie chart
  - `LeadsPipelineWidget`: Pipeline visualization
  - `RecentActivitiesWidget`: Activities timeline

### 2. Database Schema Requirements
Create new tables in `shared/schema.ts`:

#### Dashboard Widgets Configuration
```typescript
dashboardWidgets = pgTable("dashboard_widgets", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(), // Widget identifier
  title: text("title").notNull(), // Display title
  description: text("description"),
  category: text("category").notNull(), // "stats", "charts", "pipeline", "activities"
  componentName: text("component_name").notNull(), // React component name
  defaultConfig: jsonb("default_config"), // Default widget configuration
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});
```

#### User Dashboard Preferences
```typescript
userDashboardPreferences = pgTable("user_dashboard_preferences", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  widgetId: integer("widget_id").references(() => dashboardWidgets.id).notNull(),
  isVisible: boolean("is_visible").default(true),
  position: integer("position").default(0), // Widget order
  config: jsonb("config"), // User-specific widget configuration
  gridPosition: jsonb("grid_position"), // {row: number, col: number, width: number, height: number}
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
```

#### Dashboard Analytics Data Cache
```typescript
dashboardAnalytics = pgTable("dashboard_analytics", {
  id: serial("id").primaryKey(),
  metricType: text("metric_type").notNull(), // "revenue", "leads", "conversion", etc.
  timeframe: text("timeframe").notNull(), // "daily", "weekly", "monthly", "yearly"
  date: date("date").notNull(),
  value: numeric("value", { precision: 15, scale: 2 }).notNull(),
  metadata: jsonb("metadata"), // Additional metric data
  calculatedAt: timestamp("calculated_at").defaultNow(),
});
```

### 3. Dynamic Data Calculation Logic
Create backend services for real-time analytics:

#### Revenue Analytics
- Total Revenue: Sum from successful quotes/deals
- Revenue Trends: Month-over-month comparison
- Revenue by Period: Weekly/Monthly/Quarterly breakdowns

#### Leads Analytics  
- Active Leads Count: Leads in "active" stages
- Lead Conversion Rate: (Won Leads / Total Leads) * 100
- Leads by Stage: Pipeline distribution
- Lead Sources: Origin tracking and counts

#### Activity Analytics
- Recent Activities: Last 10 activities from activity logs
- Activity Trends: Activities by type and time
- User Activity Performance: Team member statistics

#### Quote Analytics
- Quotes Sent: Count of generated quotes
- Quote Conversion Rate: Quotes to Won Deals ratio
- Average Quote Value: Revenue metrics

### 4. Widget Component Architecture

#### Base Widget Interface
```typescript
interface BaseWidgetProps {
  widgetId: string;
  config?: Record<string, any>;
  isEditable?: boolean;
  onConfigChange?: (config: Record<string, any>) => void;
}

interface WidgetData {
  isLoading: boolean;
  data: any;
  error?: string;
  lastUpdated: Date;
}
```

#### Widget Container System
- `WidgetContainer`: Wrapper component handling loading, errors, configuration
- `WidgetGrid`: Layout manager for widget positioning
- `WidgetEditor`: Configuration interface for widget customization

### 5. User Personalization Features

#### Widget Visibility Control
- Toggle widgets on/off per user
- Maintain personal dashboard preferences
- Default configuration for new users

#### Widget Configuration Options
- Chart type selection (Line, Bar, Pie)
- Time period filters (Weekly, Monthly, Quarterly, Yearly)
- Data source filtering
- Display format preferences

#### Layout Customization
- Drag-and-drop widget repositioning
- Resizable widget containers
- Grid-based layout system
- Save/restore layout preferences

### 6. API Endpoints Required

#### Dashboard Configuration
- `GET /api/dashboard/widgets` - Available widgets list
- `GET /api/dashboard/preferences/:userId` - User preferences
- `PUT /api/dashboard/preferences/:userId` - Update preferences
- `POST /api/dashboard/reset/:userId` - Reset to defaults

#### Analytics Data
- `GET /api/analytics/revenue` - Revenue statistics
- `GET /api/analytics/leads` - Lead statistics  
- `GET /api/analytics/conversion` - Conversion metrics
- `GET /api/analytics/activities` - Activity data
- `GET /api/analytics/pipeline` - Pipeline data

#### Real-time Updates
- WebSocket connections for live data updates
- Automatic refresh intervals per widget type
- Manual refresh capability

### 7. Implementation Phases

#### Phase 1: Database Schema and Backend APIs
1. Create dashboard widget tables
2. Implement analytics calculation services
3. Create API endpoints for data fetching
4. Set up user preference management

#### Phase 2: Widget Component Development
1. Create base widget architecture
2. Convert existing dashboard sections to widgets
3. Implement widget container system
4. Add loading and error states

#### Phase 3: User Personalization
1. Implement widget visibility controls
2. Add configuration interfaces
3. Create preference persistence
4. Add layout customization

#### Phase 4: Advanced Features
1. Real-time data updates
2. Export/import dashboard configurations
3. Team dashboard templates
4. Advanced filtering and drill-down

### 8. Data Integrity and Performance

#### Caching Strategy
- Redis cache for frequently accessed analytics
- Automatic cache invalidation on data changes
- Optimized database queries with proper indexing

#### Error Handling
- Graceful degradation for widget failures
- Fallback to cached data when live data unavailable
- User-friendly error messages and retry mechanisms

#### Security Considerations
- User-level data access controls
- Sanitized configuration inputs
- Secure API endpoints with proper authentication

### 9. Testing Requirements

#### Unit Tests
- Widget component functionality
- Analytics calculation accuracy
- User preference management

#### Integration Tests
- End-to-end dashboard loading
- Widget configuration persistence
- Real-time data updates

#### Performance Tests
- Dashboard load times with multiple widgets
- Database query optimization
- Memory usage with real-time updates

### 10. Success Criteria

#### Functional Requirements
✅ All existing dashboard elements converted to widgets
✅ Dynamic data from database calculations
✅ User personalization fully functional
✅ Performance maintains current response times
✅ Zero disruption to other system functionality

#### Technical Requirements
✅ Modular widget architecture
✅ Scalable for future widget additions
✅ Clean separation of concerns
✅ Comprehensive error handling
✅ Mobile-responsive design maintained

## Development Tracking

### Current Status: Requirements Documentation Complete
### Next Steps:
1. Begin Phase 1: Database schema implementation
2. Create analytics calculation services
3. Implement API endpoints
4. Start widget component development

### Notes:
- Maintain existing visual design and layout
- Preserve all current functionality during transition
- Ensure backward compatibility during development
- Focus on performance and user experience