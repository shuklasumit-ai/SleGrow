import { db } from "./db";
import { accounts, leads, quotes, leadCustomActivities, users, currencies, dashboardWidgets, leadStages } from "../shared/schema";
import { eq } from "drizzle-orm";

/**
 * Seed dashboard data for testing the dynamic dashboard
 */
async function seedDashboardData() {
  console.log('🌱 Starting dashboard data seeding...');

  try {
    // First, ensure we have a default currency
    let defaultCurrency = await db.select().from(currencies).where(eq(currencies.code, 'USD')).limit(1);
    let currencyId = 1;
    
    if (defaultCurrency.length === 0) {
      const insertedCurrency = await db.insert(currencies).values({
        name: 'US Dollar',
        code: 'USD',
        symbol: '$',
        isActive: true,
        isDefault: true,
        exchangeRate: 1.0,
      }).returning();
      currencyId = insertedCurrency[0].id;
    } else {
      currencyId = defaultCurrency[0].id;
    }

    // Ensure we have a test user
    let testUser = await db.select().from(users).limit(1);
    let userId = 1;
    
    if (testUser.length === 0) {
      const insertedUser = await db.insert(users).values({
        firstName: 'Test',
        lastName: 'User',
        email: 'test@company.com',
        hashedPassword: 'test',
        isActive: true,
      }).returning();
      userId = insertedUser[0].id;
    } else {
      userId = testUser[0].id;
    }

    // Create sample accounts
    const sampleAccounts = [
      { accountName: 'Acme Corp', industry: 'Technology', annualRevenue: 5000000 },
      { accountName: 'TechCo Ltd', industry: 'Software', annualRevenue: 2000000 },
      { accountName: 'NewStartup Inc', industry: 'SaaS', annualRevenue: 500000 },
      { accountName: 'BigCorp Industries', industry: 'Manufacturing', annualRevenue: 10000000 },
      { accountName: 'GreenTech Solutions', industry: 'CleanTech', annualRevenue: 1500000 },
    ];

    console.log('📊 Creating sample accounts...');
    const accountIds: number[] = [];
    for (const account of sampleAccounts) {
      const existing = await db.select().from(accounts).where(eq(accounts.accountName, account.accountName)).limit(1);
      if (existing.length === 0) {
        const inserted = await db.insert(accounts).values({
          ...account,
          isActive: true,
          createdBy: userId,
        }).returning();
        accountIds.push(inserted[0].id);
      } else {
        accountIds.push(existing[0].id);
      }
    }

    // Create sample leads
    const leadStagesList = ['new', 'contacted', 'qualified', 'demo_scheduled', 'proposal_sent', 'negotiation', 'won', 'lost'];
    const leadSources = ['website', 'referral', 'social', 'direct', 'email', 'trade_show'];
    
    console.log('👥 Creating sample leads...');
    const leadIds: number[] = [];
    for (let i = 0; i < 25; i++) {
      const accountId = accountIds[i % accountIds.length];
      const stage = leadStagesList[Math.floor(Math.random() * leadStagesList.length)];
      const source = leadSources[Math.floor(Math.random() * leadSources.length)];
      
      const inserted = await db.insert(leads).values({
        accountId,
        name: `Lead${i + 1} Person${i + 1}`,
        firstName: `Lead${i + 1}`,
        lastName: `Person${i + 1}`,
        email: `lead${i + 1}@test.com`,
        stage,
        source,
        estimatedValue: Math.floor(Math.random() * 100000) + 5000,
        isActive: Math.random() > 0.1, // 90% active
        createdBy: userId,
      }).returning();
      leadIds.push(inserted[0].id);
    }

    // Create sample quotes
    console.log('💰 Creating sample quotes...');
    for (let i = 0; i < 15; i++) {
      const status = Math.random() > 0.3 ? 'accepted' : Math.random() > 0.5 ? 'sent' : 'draft';
      const grandTotal = Math.floor(Math.random() * 50000) + 1000;
      
      await db.insert(quotes).values({
        leadId: leadIds[i % leadIds.length],
        quoteNumber: `QT-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}${String(new Date().getDate()).padStart(2, '0')}-${String(i + 1).padStart(3, '0')}`,
        title: `Quote ${i + 1}`,
        customerName: `Customer ${i + 1}`,
        customerEmail: `customer${i + 1}@test.com`,
        grandTotal,
        currencyId,
        status,
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        createdBy: userId,
      });
    }

    // Create sample activities
    console.log('📝 Creating sample activities...');
    const activityTitles = [
      'Follow up call scheduled',
      'Demo presentation completed',
      'Proposal sent to client',
      'Contract negotiation meeting',
      'Product demo scheduled',
      'Email campaign response',
      'Trade show follow-up',
      'Technical requirements review',
    ];

    for (let i = 0; i < 20; i++) {
      await db.insert(leadCustomActivities).values({
        leadId: leadIds[i % leadIds.length],
        activityTypeId: 1, // Assuming activity type exists
        title: activityTitles[i % activityTitles.length],
        description: `Activity description for ${activityTitles[i % activityTitles.length]}`,
        status: Math.random() > 0.3 ? 'completed' : 'pending',
        priority: Math.random() > 0.5 ? 'high' : 'medium',
        createdBy: userId,
      });
    }

    // Create dashboard widgets configuration
    console.log('🎛️ Creating dashboard widgets...');
    const widgetConfigs = [
      {
        name: 'revenue_stats',
        title: 'Total Revenue',
        description: 'Revenue from closed deals',
        category: 'stats',
        componentName: 'RevenueStatsWidget',
        queryType: 'revenue_metrics',
        isActive: true,
        displayOrder: 1,
        defaultConfig: { refreshInterval: 300 },
      },
      {
        name: 'leads_stats',
        title: 'Active Leads',
        description: 'Current active leads count',
        category: 'stats',
        componentName: 'LeadsStatsWidget',
        queryType: 'leads_metrics',
        isActive: true,
        displayOrder: 2,
        defaultConfig: { refreshInterval: 300 },
      },
      {
        name: 'quotes_stats',
        title: 'Quotes Sent',
        description: 'Number of quotes sent',
        category: 'stats',
        componentName: 'QuotesStatsWidget',
        queryType: 'quotes_metrics',
        isActive: true,
        displayOrder: 3,
        defaultConfig: { refreshInterval: 300 },
      },
      {
        name: 'conversion_stats',
        title: 'Conversion Rate',
        description: 'Lead to customer conversion rate',
        category: 'stats',
        componentName: 'ConversionStatsWidget',
        queryType: 'conversion_metrics',
        isActive: true,
        displayOrder: 4,
        defaultConfig: { refreshInterval: 300 },
      },
      {
        name: 'recent_activities',
        title: 'Recent Activities',
        description: 'Latest team activities',
        category: 'activities',
        componentName: 'RecentActivitiesWidget',
        queryType: 'recent_activities',
        isActive: true,
        displayOrder: 5,
        defaultConfig: { limit: 10, refreshInterval: 120 },
      },
      {
        name: 'leads_pipeline',
        title: 'Sales Pipeline',
        description: 'Lead distribution by stage',
        category: 'pipeline',
        componentName: 'LeadsPipelineWidget',
        queryType: 'pipeline_data',
        isActive: true,
        displayOrder: 6,
        defaultConfig: { refreshInterval: 300 },
      },
    ];

    for (const widgetConfig of widgetConfigs) {
      const existing = await db.select().from(dashboardWidgets).where(eq(dashboardWidgets.name, widgetConfig.name)).limit(1);
      if (existing.length === 0) {
        await db.insert(dashboardWidgets).values(widgetConfig);
      }
    }

    console.log('✅ Dashboard data seeding completed successfully!');
    console.log(`Created/verified:`);
    console.log(`- ${sampleAccounts.length} accounts`);
    console.log(`- 25 leads`);
    console.log(`- 15 quotes`);
    console.log(`- 20 activities`);
    console.log(`- ${widgetConfigs.length} dashboard widgets`);

  } catch (error) {
    console.error('❌ Error seeding dashboard data:', error);
    throw error;
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDashboardData()
    .then(() => {
      console.log('🎉 Seeding complete!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Seeding failed:', error);
      process.exit(1);
    });
}

export { seedDashboardData };