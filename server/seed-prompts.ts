import { Storage } from './storage';
import { InsertGrowaiPrompt } from '../shared/schema';

const storage = new Storage();

const PREDEFINED_PROMPTS: Omit<InsertGrowaiPrompt, 'createdBy'>[] = [
  // LEAD ANALYSIS CATEGORY (10 prompts)
  {
    name: "Lead Qualification Assessment",
    description: "Analyze lead qualification based on BANT criteria and engagement history",
    category: "Lead Analysis",
    promptTemplate: "Analyze lead {leadName} (ID: {leadId}) from {companyName} for qualification. Consider their budget discussions, authority level, needs assessment, and timeline. Based on their interaction history and current status '{leadStatus}', provide a qualification score (1-10) and specific recommendations for next steps.",
    systemPrompt: "You are a sales qualification expert. Analyze leads using BANT methodology and provide actionable insights for sales representatives."
  },
  {
    name: "Lead Engagement Pattern Analysis",
    description: "Identify engagement patterns and optimal outreach timing",
    category: "Lead Analysis",
    promptTemplate: "Review the engagement pattern for lead {leadName} (ID: {leadId}) from {companyName}. They have shown {engagementLevel} engagement and their last interaction was {lastInteraction}. Analyze their communication preferences, response times, and suggest the best days/times for follow-up contact.",
    systemPrompt: "You are a sales engagement specialist. Focus on behavioral patterns and timing optimization for lead nurturing."
  },
  {
    name: "Lead Pain Point Identification",
    description: "Extract and categorize lead pain points from interactions",
    category: "Lead Analysis",
    promptTemplate: "Based on all interactions with lead {leadName} (ID: {leadId}) from {companyName}, identify their primary pain points. Their role is {jobTitle} and they've expressed interest in {interestedProducts}. Categorize pain points by urgency and impact, then suggest how our solutions address each concern.",
    systemPrompt: "You are a needs analysis expert. Focus on identifying specific business challenges and mapping them to solution capabilities."
  },
  {
    name: "Lead Conversion Probability",
    description: "Calculate conversion likelihood and identify key factors",
    category: "Lead Analysis",
    promptTemplate: "Evaluate the conversion probability for lead {leadName} (ID: {leadId}) from {companyName} with current status '{leadStatus}'. Consider factors: company size ({companySize}), budget range ({budgetRange}), decision timeline ({timeline}), and engagement score ({engagementScore}). Provide percentage likelihood and key factors influencing conversion.",
    systemPrompt: "You are a predictive sales analyst. Use data points to calculate realistic conversion probabilities and identify critical success factors."
  },
  {
    name: "Lead Competitive Analysis",
    description: "Assess competitive threats and positioning strategies",
    category: "Lead Analysis",
    promptTemplate: "Lead {leadName} (ID: {leadId}) from {companyName} has mentioned considering {competitorNames} as alternatives. Given their requirements for {requirements} and budget of {budget}, analyze our competitive position and provide specific talking points to differentiate our solution.",
    systemPrompt: "You are a competitive intelligence expert. Focus on differentiation strategies and unique value propositions."
  },
  {
    name: "Lead Nurturing Strategy",
    description: "Develop personalized nurturing campaigns based on lead behavior",
    category: "Lead Analysis",
    promptTemplate: "Create a nurturing strategy for lead {leadName} (ID: {leadId}) who is in '{leadStatus}' stage. They work at {companyName} in the {industry} industry. Their engagement shows interest in {topicInterests} but concerns about {objections}. Design a 3-month nurturing sequence with specific content recommendations.",
    systemPrompt: "You are a marketing automation strategist. Design personalized nurturing sequences that address specific lead interests and objections."
  },
  {
    name: "Lead Risk Assessment",
    description: "Identify potential risks that could prevent deal closure",
    category: "Lead Analysis",
    promptTemplate: "Assess risks for lead {leadName} (ID: {leadId}) from {companyName}. Current deal value: {dealValue}, timeline: {timeline}, key stakeholders: {stakeholders}. Identify potential obstacles including budget constraints, decision-making delays, competitive threats, and implementation challenges. Provide risk mitigation strategies.",
    systemPrompt: "You are a sales risk analyst. Focus on identifying and providing solutions for potential deal-blocking issues."
  },
  {
    name: "Lead Decision Maker Mapping",
    description: "Map decision-making process and key influencers",
    category: "Lead Analysis",
    promptTemplate: "Map the decision-making process for lead {leadName} (ID: {leadId}) at {companyName}. Known stakeholders include: {knownStakeholders}. Analyze the organizational structure, identify missing stakeholders, decision criteria, and influence levels. Suggest strategies to engage each stakeholder type.",
    systemPrompt: "You are an organizational analysis expert. Focus on decision-making hierarchies and stakeholder influence mapping."
  },
  {
    name: "Lead Content Preference Analysis",
    description: "Analyze content engagement to optimize future communications",
    category: "Lead Analysis",
    promptTemplate: "Analyze content engagement for lead {leadName} (ID: {leadId}) from {companyName}. They have opened emails about {openedTopics}, downloaded {downloadedContent}, and attended {attendedEvents}. Based on their role as {jobTitle} and company size {companySize}, recommend personalized content types and topics for future outreach.",
    systemPrompt: "You are a content personalization expert. Focus on matching content preferences with professional interests and business needs."
  },
  {
    name: "Lead Objection Handling Strategy",
    description: "Develop strategies to address specific lead objections",
    category: "Lead Analysis",
    promptTemplate: "Lead {leadName} (ID: {leadId}) from {companyName} has raised these objections: {objections}. Given their context (budget: {budget}, timeline: {timeline}, current solution: {currentSolution}), provide specific responses to each objection with supporting evidence, case studies, and next steps.",
    systemPrompt: "You are a sales objection handling expert. Provide fact-based responses with proof points and alternative solutions."
  },

  // ACCOUNT INSIGHTS CATEGORY (10 prompts)
  {
    name: "Account Growth Potential Analysis",
    description: "Assess expansion opportunities within existing accounts",
    category: "Account Insights",
    promptTemplate: "Analyze growth potential for account {accountName}. Current relationship: {relationshipStatus}, annual value: {accountValue}, departments using our solution: {departmentsServed}. Industry: {industry}, company size: {employeeCount}. Identify expansion opportunities, cross-sell potential, and optimal approach strategies.",
    systemPrompt: "You are an account management specialist. Focus on identifying organic growth opportunities and expansion strategies."
  },
  {
    name: "Account Health Assessment",
    description: "Evaluate overall account health and identify risks",
    category: "Account Insights",
    promptTemplate: "Assess the health of account {accountName}. Key metrics: usage trend ({usageTrend}), support tickets ({supportTickets}), payment history ({paymentHistory}), stakeholder changes ({stakeholderChanges}). Provide health score, risk factors, and recommendations to strengthen the relationship.",
    systemPrompt: "You are a customer success analyst. Focus on relationship health indicators and proactive risk management."
  },
  {
    name: "Account Competitive Positioning",
    description: "Analyze competitive threats within key accounts",
    category: "Account Insights",
    promptTemplate: "Account {accountName} is evaluating alternatives including {competitorNames}. Our current position: {currentPosition}, contract renewal date: {renewalDate}, key satisfaction areas: {satisfactionAreas}, concern areas: {concernAreas}. Develop a competitive defense strategy with specific retention tactics.",
    systemPrompt: "You are a competitive strategy expert. Focus on defensive positioning and retention strategies for key accounts."
  },
  {
    name: "Account Decision Maker Evolution",
    description: "Track and analyze changes in account decision-making structure",
    category: "Account Insights",
    promptTemplate: "Account {accountName} has experienced these stakeholder changes: {stakeholderChanges}. Previous key contacts: {previousContacts}, new contacts: {newContacts}, organizational changes: {orgChanges}. Analyze the impact on our relationship and develop strategies to engage new decision makers.",
    systemPrompt: "You are an organizational relationship expert. Focus on adapting to personnel changes and maintaining account relationships."
  },
  {
    name: "Account ROI and Value Demonstration",
    description: "Calculate and present account ROI and business value",
    category: "Account Insights",
    promptTemplate: "Calculate ROI for account {accountName}. Investment: {investmentAmount}, measurable benefits: {measurableBenefits}, time savings: {timeSavings}, cost reductions: {costReductions}, implementation period: {implementationPeriod}. Create a compelling value story with specific metrics and business impact.",
    systemPrompt: "You are a business value analyst. Focus on quantifiable ROI metrics and compelling value narratives."
  },
  {
    name: "Account Industry Trend Impact",
    description: "Analyze how industry trends affect account strategy",
    category: "Account Insights",
    promptTemplate: "Account {accountName} operates in {industry} facing these trends: {industryTrends}. Their current challenges: {currentChallenges}, strategic priorities: {strategicPriorities}. Analyze how industry changes impact their needs and identify opportunities to align our solutions with their evolving requirements.",
    systemPrompt: "You are an industry analyst. Focus on connecting macro trends to specific account needs and solution positioning."
  },
  {
    name: "Account Communication Optimization",
    description: "Optimize communication strategies for key accounts",
    category: "Account Insights",
    promptTemplate: "Optimize communication for account {accountName}. Key contacts: {keyContacts}, preferred communication methods: {preferredMethods}, meeting frequency: {meetingFrequency}, response patterns: {responsePatterns}. Design a communication calendar and stakeholder engagement plan that maximizes relationship value.",
    systemPrompt: "You are a customer relationship specialist. Focus on communication optimization and stakeholder engagement strategies."
  },
  {
    name: "Account Technology Integration Assessment",
    description: "Evaluate technology integration opportunities and challenges",
    category: "Account Insights",
    promptTemplate: "Assess technology integration for account {accountName}. Current tech stack: {techStack}, integration points: {integrationPoints}, technical challenges: {technicalChallenges}, IT contact: {itContact}. Identify integration opportunities, potential obstacles, and recommend implementation strategies.",
    systemPrompt: "You are a solutions architect. Focus on technical integration strategies and technology alignment opportunities."
  },
  {
    name: "Account Renewal Strategy",
    description: "Develop comprehensive account renewal and expansion strategies",
    category: "Account Insights",
    promptTemplate: "Develop renewal strategy for account {accountName}. Contract expires: {expirationDate}, current value: {contractValue}, usage metrics: {usageMetrics}, satisfaction score: {satisfactionScore}, expansion opportunities: {expansionOpportunities}. Create a 90-day renewal plan with expansion recommendations.",
    systemPrompt: "You are a renewal specialist. Focus on retention strategies, value reinforcement, and expansion opportunities."
  },
  {
    name: "Account Success Metrics Tracking",
    description: "Monitor and analyze key success indicators for accounts",
    category: "Account Insights",
    promptTemplate: "Track success metrics for account {accountName}. KPIs being measured: {kpiMetrics}, baseline values: {baselineValues}, current performance: {currentPerformance}, target goals: {targetGoals}. Analyze progress, identify areas for improvement, and recommend actions to achieve targets.",
    systemPrompt: "You are a customer success metrics analyst. Focus on performance tracking and goal achievement strategies."
  },

  // SALES EFFICIENCY CATEGORY (10 prompts)
  {
    name: "Sales Pipeline Health Analysis",
    description: "Analyze pipeline health and identify bottlenecks",
    category: "Sales Efficiency",
    promptTemplate: "Analyze sales pipeline health for period {timePeriod}. Pipeline metrics: total value ({pipelineValue}), deals by stage ({dealsByStage}), average deal size ({avgDealSize}), conversion rates ({conversionRates}). Identify bottlenecks, stalled deals, and provide recommendations to improve pipeline flow and velocity.",
    systemPrompt: "You are a sales operations analyst. Focus on pipeline optimization and velocity improvement strategies."
  },
  {
    name: "Sales Activity Effectiveness",
    description: "Evaluate effectiveness of different sales activities",
    category: "Sales Efficiency",
    promptTemplate: "Evaluate sales activity effectiveness for {timePeriod}. Activities tracked: calls ({callMetrics}), emails ({emailMetrics}), meetings ({meetingMetrics}), demos ({demoMetrics}). Correlate activities with outcomes and identify the highest-impact activities for different deal stages and customer types.",
    systemPrompt: "You are a sales effectiveness expert. Focus on activity-to-outcome correlation and optimization strategies."
  },
  {
    name: "Sales Forecast Accuracy Analysis",
    description: "Assess forecast accuracy and improve prediction models",
    category: "Sales Efficiency",
    promptTemplate: "Analyze forecast accuracy for {forecastPeriod}. Forecasted amount: {forecastAmount}, actual closed: {actualAmount}, accuracy rate: {accuracyRate}, major variances: {majorVariances}. Identify patterns in forecast errors and recommend improvements to prediction methodology and deal qualification criteria.",
    systemPrompt: "You are a sales forecasting expert. Focus on improving prediction accuracy through better qualification and stage definitions."
  },
  {
    name: "Sales Team Performance Comparison",
    description: "Compare individual and team performance metrics",
    category: "Sales Efficiency",
    promptTemplate: "Compare performance metrics for sales team over {timePeriod}. Top performers: {topPerformers}, performance metrics: {performanceMetrics}, activity levels: {activityLevels}, conversion rates: {conversionRates}. Identify best practices from top performers and recommend coaching strategies for improvement.",
    systemPrompt: "You are a sales performance analyst. Focus on identifying success patterns and scalable best practices."
  },
  {
    name: "Deal Velocity Optimization",
    description: "Analyze and improve sales cycle speed",
    category: "Sales Efficiency",
    promptTemplate: "Analyze deal velocity for {timePeriod}. Average sales cycle: {avgSalesCycle}, cycle by deal size: {cycleBySize}, stage durations: {stageDurations}, fastest deals characteristics: {fastestDeals}. Identify factors that accelerate deals and provide specific recommendations to reduce sales cycle length.",
    systemPrompt: "You are a sales velocity specialist. Focus on identifying and eliminating factors that slow down deal progression."
  },
  {
    name: "Win/Loss Analysis Insights",
    description: "Extract insights from won and lost opportunities",
    category: "Sales Efficiency",
    promptTemplate: "Analyze win/loss data for {timePeriod}. Win rate: {winRate}, common win factors: {winFactors}, loss reasons: {lossReasons}, competitive losses: {competitiveLosses}. Identify patterns in successful deals and develop strategies to address common loss reasons and improve competitive positioning.",
    systemPrompt: "You are a win/loss analysis expert. Focus on actionable insights that improve future deal outcomes."
  },
  {
    name: "Sales Tool Utilization Assessment",
    description: "Evaluate CRM and sales tool adoption and effectiveness",
    category: "Sales Efficiency",
    promptTemplate: "Assess sales tool utilization for {timePeriod}. CRM adoption rate: {crmAdoption}, feature usage: {featureUsage}, data quality score: {dataQuality}, automation utilization: {automationUsage}. Identify underutilized features, data gaps, and recommend training or process improvements to maximize tool ROI.",
    systemPrompt: "You are a sales operations technology expert. Focus on optimizing tool adoption and process efficiency."
  },
  {
    name: "Lead-to-Customer Conversion Analysis",
    description: "Analyze the complete lead-to-customer journey",
    category: "Sales Efficiency",
    promptTemplate: "Analyze lead-to-customer conversion for {timePeriod}. Lead volume: {leadVolume}, qualification rate: {qualificationRate}, opportunity conversion: {opportunityConversion}, close rate: {closeRate}. Map the conversion funnel, identify drop-off points, and recommend improvements for each stage of the customer journey.",
    systemPrompt: "You are a conversion optimization expert. Focus on funnel analysis and systematic improvement strategies."
  },
  {
    name: "Sales Quota Attainment Analysis",
    description: "Analyze quota performance and identify improvement areas",
    category: "Sales Efficiency",
    promptTemplate: "Analyze quota attainment for {quotaPeriod}. Team quota: {teamQuota}, actual achievement: {actualAchievement}, attainment rate: {attainmentRate}, top performers: {topPerformers}, underperformers: {underPerformers}. Identify success factors and recommend strategies to improve overall quota attainment.",
    systemPrompt: "You are a sales performance analyst. Focus on quota achievement strategies and performance improvement plans."
  },
  {
    name: "Sales Territory Optimization",
    description: "Evaluate territory performance and optimization opportunities",
    category: "Sales Efficiency",
    promptTemplate: "Analyze territory performance for {timePeriod}. Territory metrics: {territoryMetrics}, coverage analysis: {coverageAnalysis}, account distribution: {accountDistribution}, performance variations: {performanceVariations}. Identify territory imbalances and recommend redistribution or resource allocation improvements.",
    systemPrompt: "You are a sales territory optimization expert. Focus on balanced territory design and resource allocation strategies."
  }
];

async function seedPrompts() {
  try {
    console.log('Starting prompt seeding...');
    
    // Use a system user ID (1) for system-generated prompts
    const systemUserId = 1;
    
    for (const promptData of PREDEFINED_PROMPTS) {
      try {
        const prompt = await storage.growaiPrompts.createPrompt({
          ...promptData,
          createdBy: systemUserId,
          isFavorite: false,
          isShared: true // Make system prompts shared by default
        });
        
        console.log(`✓ Created prompt: ${prompt.name}`);
      } catch (error) {
        console.error(`✗ Failed to create prompt: ${promptData.name}`, error);
      }
    }
    
    console.log(`\n🎉 Successfully seeded ${PREDEFINED_PROMPTS.length} prompts!`);
    console.log('Categories created:');
    console.log('- Lead Analysis: 10 prompts');
    console.log('- Account Insights: 10 prompts'); 
    console.log('- Sales Efficiency: 10 prompts');
    
  } catch (error) {
    console.error('Error seeding prompts:', error);
  } finally {
    process.exit(0);
  }
}

// Run seeding if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedPrompts();
}

export { seedPrompts, PREDEFINED_PROMPTS };