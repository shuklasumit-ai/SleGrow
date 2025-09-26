import { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  HelpCircle, 
  BookOpen, 
  Target, 
  TrendingUp, 
  Users, 
  Settings, 
  CheckCircle2,
  ArrowRight,
  Lightbulb,
  AlertTriangle,
  Info,
  FileText,
  Layout,
  Image,
  Table,
  Type,
  Eye,
  Download,
  Edit,
  Copy
} from 'lucide-react';

export function Help() {
  const [activeSection, setActiveSection] = useState<string>('overview');

  const navigationItems = [
    { id: 'overview', label: 'Help Overview', icon: HelpCircle },
    { id: 'lead-progression', label: 'Lead Progression', icon: Target },
    { id: 'lead-scoring', label: 'Lead Scoring', icon: TrendingUp },
    { id: 'activity-templates', label: 'Activity Templates & Actions', icon: Settings },
    { id: 'proposal-management', label: 'Proposal Management', icon: FileText },
  ];

  return (
    <AppLayout title="Help">
      <TooltipProvider>
        <div className="space-y-4 sm:space-y-6 w-full overflow-hidden">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-brand-blue" />
              <div>
                <h1 className="text-brand-blue font-semibold">Help & Documentation</h1>
                <p className="text-gray-600 text-xs sm:text-sm lg:text-base mt-1">
                  Comprehensive guides for the system's CRM features
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
            {/* Navigation Sidebar */}
            <div className="w-full lg:w-64 flex-shrink-0">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Help Topics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {navigationItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Tooltip key={item.id}>
                        <TooltipTrigger asChild>
                          <Button
                            variant={activeSection === item.id ? "default" : "ghost"}
                            className="w-full justify-start text-xs"
                            onClick={() => setActiveSection(item.id)}
                          >
                            <Icon className="h-4 w-4 mr-2" />
                            <span className="truncate">{item.label}</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="right" className="max-w-xs">
                          <p>{item.label}</p>
                        </TooltipContent>
                      </Tooltip>
                    );
                  })}
                </CardContent>
              </Card>
            </div>

          {/* Content Area */}
          <div className="flex-1 min-w-0">
            {activeSection === 'overview' && <OverviewContent />}
            {activeSection === 'lead-progression' && <LeadProgressionContent />}
            {activeSection === 'lead-scoring' && <LeadScoringContent />}
            {activeSection === 'activity-templates' && <ActivityTemplatesContent />}
            {activeSection === 'proposal-management' && <ProposalManagementContent />}
          </div>
        </div>
        </div>
      </TooltipProvider>
    </AppLayout>
  );
}

function OverviewContent() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-brand-blue" />
          Help Overview
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <p className="text-gray-600 text-sm">
          Welcome to the system's CRM Help Center. This section provides comprehensive guidance for using 
          our advanced lead management, progression features, and professional proposal creation system.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-brand-blue/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <Target className="h-8 w-8 text-brand-blue" />
                <div>
                  <h3 className="font-medium text-sm">Lead Progression</h3>
                  <p className="text-xs text-gray-600">Systematic lead workflow management</p>
                </div>
              </div>
              <p className="text-xs text-gray-600 mb-3">
                Learn how to set up and manage structured lead progression through phases, stages, and activities.
              </p>
              <Badge variant="secondary" className="text-xs">Core Feature</Badge>
            </CardContent>
          </Card>

          <Card className="border-green-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <TrendingUp className="h-8 w-8 text-green-600" />
                <div>
                  <h3 className="font-medium text-sm">Lead Scoring</h3>
                  <p className="text-xs text-gray-600">Intelligent lead prioritization system</p>
                </div>
              </div>
              <p className="text-xs text-gray-600 mb-3">
                Understand the three types of scoring and how they impact lead management and sales efficiency.
              </p>
              <Badge variant="secondary" className="text-xs">Advanced Feature</Badge>
            </CardContent>
          </Card>

          <Card className="border-purple-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <Settings className="h-8 w-8 text-purple-600" />
                <div>
                  <h3 className="font-medium text-sm">Activity Templates</h3>
                  <p className="text-xs text-gray-600">Structured activity workflow system</p>
                </div>
              </div>
              <p className="text-xs text-gray-600 mb-3">
                Learn how to create and manage activity templates with process and outcome actions for lead progression.
              </p>
              <Badge variant="secondary" className="text-xs">Professional Feature</Badge>
            </CardContent>
          </Card>

          <Card className="border-orange-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <FileText className="h-8 w-8 text-orange-600" />
                <div>
                  <h3 className="font-medium text-sm">Proposal Management</h3>
                  <p className="text-xs text-gray-600">Professional proposal creation system</p>
                </div>
              </div>
              <p className="text-xs text-gray-600 mb-3">
                Create stunning proposals with templates, multi-page layouts, and dynamic content elements.
              </p>
              <Badge variant="secondary" className="text-xs">Enterprise Feature</Badge>
            </CardContent>
          </Card>
        </div>

        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription className="[&_p]:leading-relaxed text-[12px]">
            These help guides cover the core Lead Management features including Lead Progression, Lead Scoring, 
            Activity Templates, and comprehensive Proposal Management system. More documentation will be available in future updates.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}

function LeadProgressionContent() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-brand-blue" />
            Lead Progression System
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="font-medium mb-2 text-sm">What is Lead Progression?</h3>
            <p className="text-gray-600 text-xs mb-4">
              Lead Progression is a structured workflow system that guides leads through predefined phases and stages 
              from initial contact to closure. It provides a systematic approach to nurture leads, track their journey, 
              and ensure consistent sales processes across your organization.
            </p>
          </div>

          <div>
            <h3 className="font-medium mb-3 text-sm">Key Benefits</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                "Standardize Sales Process",
                "Track Lead Journey", 
                "Improve Conversion Rates",
                "Activity Management",
                "Performance Measurement",
                "Team Coordination"
              ].map((benefit) => (
                <div key={benefit} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  <span className="text-xs">{benefit}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-medium mb-3 text-sm">System Structure</h3>
            <div className="space-y-4">
              <div className="border rounded-lg p-4">
                <h4 className="font-medium text-brand-blue mb-2 text-sm">5 Predefined Phases</h4>
                <div className="space-y-2">
                  {[
                    { name: "Discovery Phase", desc: "Initial contact and information gathering" },
                    { name: "Prospect Phase", desc: "Detailed needs analysis and relationship building" },
                    { name: "Nurture Phase", desc: "Ongoing relationship development and education" },
                    { name: "Negotiation Phase", desc: "Proposal presentation and contract discussions" },
                    { name: "Closure Phase", desc: "Final decision making and contract signing" }
                  ].map((phase, index) => (
                    <div key={phase.name} className="flex items-start gap-3">
                      <Badge variant="outline" className="text-xs">{index + 1}</Badge>
                      <div>
                        <p className="font-medium text-xs">{phase.name}</p>
                        <p className="text-xs text-gray-600">{phase.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-purple-600" />
            Quick Start Guide (45 minutes)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <Lightbulb className="h-4 w-4" />
            <AlertDescription className="text-xs">
              Follow these steps to quickly set up Lead Progression and Scoring for your organization.
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <div className="border rounded-lg p-4">
              <h3 className="font-medium mb-3 text-sm">Phase 1: Basic Setup (15 minutes)</h3>
              <div className="space-y-2">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium">Create Lead Stages</p>
                    <p className="text-xs text-gray-600">Add basic stages: New Lead, Qualified, In Progress, Closed</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium">Set Up Activity Types</p>
                    <p className="text-xs text-gray-600">Create: Phone Call, Email, Meeting, Demo, Follow-up</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="border rounded-lg p-4">
              <h3 className="font-medium mb-3 text-sm">Phase 2: Configure Progression (20 minutes)</h3>
              <div className="space-y-2">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium">Map Stages to Phases</p>
                    <p className="text-xs text-gray-600">Assign stages to each of the 5 phases with point thresholds</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium">Create Phase Activities</p>
                    <p className="text-xs text-gray-600">Add 2-3 activities per phase with scoring</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="border rounded-lg p-4">
              <h3 className="font-medium mb-3 text-sm">Phase 3: Test & Launch (10 minutes)</h3>
              <div className="space-y-2">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium">Create Test Lead</p>
                    <p className="text-xs text-gray-600">Run through complete progression to verify setup</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium">Train Your Team</p>
                    <p className="text-xs text-gray-600">Brief sales team on new progression workflow</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-brand-blue/5 p-4 rounded-lg">
            <h4 className="font-medium text-brand-blue mb-2 text-sm">Need Help?</h4>
            <p className="text-xs text-gray-600">
              If you need assistance with setup or have questions about specific features, 
              contact your system administrator or refer to the detailed sections below.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Detailed Setup Instructions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-4">
            {[
              {
                step: 1,
                title: "Configure Lead Stages",
                path: "Settings → Master Data Setup → Lead Stages",
                desc: "Create stages that will be used across different phases"
              },
              {
                step: 2,
                title: "Set Up Phase-Stage Mapping", 
                path: "Settings → Lead Progression Setup → Stage Config",
                desc: "Assign appropriate stages to each phase with scoring thresholds"
              },
              {
                step: 3,
                title: "Create Activities",
                path: "Settings → Lead Progression Setup → Activities", 
                desc: "Define specific activities for each phase with dependencies"
              },
              {
                step: 4,
                title: "Configure Activity Actions",
                path: "Activity Setup → Actions & Scoring",
                desc: "Set up specific actions within activities with point values"
              },
              {
                step: 5,
                title: "Test the Flow",
                path: "Create Test Lead",
                desc: "Verify progression works correctly with sample data"
              }
            ].map((item) => (
              <div key={item.step} className="flex gap-4 p-3 border rounded-lg">
                <Badge className="bg-brand-blue">{item.step}</Badge>
                <div className="flex-1">
                  <h4 className="font-medium text-sm">{item.title}</h4>
                  <p className="text-xs text-brand-blue mb-1">{item.path}</p>
                  <p className="text-xs text-gray-600">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function LeadScoringContent() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-green-600" />
            Lead Scoring System
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="font-medium mb-2 text-sm">What is Lead Scoring?</h3>
            <p className="text-gray-600 text-xs mb-4">
              Lead Scoring is a numerical system that ranks leads based on their engagement level, qualification criteria, 
              and progress through the sales funnel. It helps prioritize leads and allocate resources effectively.
            </p>
          </div>

          <div>
            <h3 className="font-medium mb-3 text-sm">Three Types of Scoring</h3>
            <div className="space-y-4">
              <div className="border rounded-lg p-4 bg-blue-50">
                <h4 className="font-medium text-brand-blue mb-2 text-sm">1. Total Lead Score</h4>
                <p className="text-xs text-gray-700 mb-2">
                  <strong>Definition:</strong> Sum of scores from all completed activities across all phases
                </p>
                <p className="text-xs text-gray-600 mb-2">
                  <strong>Purpose:</strong> Overall lead qualification and engagement level
                </p>
                <div className="bg-white p-2 rounded text-xs">
                  <strong>Example:</strong> Discovery (20 pts) + Prospect (15 pts) + Nurture (10 pts) = 45 points total
                </div>
              </div>

              <div className="border rounded-lg p-4 bg-green-50">
                <h4 className="font-medium text-green-600 mb-2 text-sm">2. Total Phase Score</h4>
                <p className="text-xs text-gray-700 mb-2">
                  <strong>Definition:</strong> Score from activities completed within the current phase only
                </p>
                <p className="text-xs text-gray-600 mb-2">
                  <strong>Purpose:</strong> Measure progress within the current phase
                </p>
                <div className="bg-white p-2 rounded text-xs">
                  <strong>Example:</strong> Lead in Negotiation Phase completed 3 activities = 30 phase points
                </div>
              </div>

              <div className="border rounded-lg p-4 bg-orange-50">
                <h4 className="font-medium text-orange-600 mb-2 text-sm">3. Lead Stage Score</h4>
                <p className="text-xs text-gray-700 mb-2">
                  <strong>Definition:</strong> Minimum points required to transition between stages
                </p>
                <p className="text-xs text-gray-600 mb-2">
                  <strong>Purpose:</strong> Control stage advancement and ensure quality progression
                </p>
                <div className="bg-white p-2 rounded text-xs">
                  <strong>Example:</strong> "New Lead" to "Qualified" requires 25 points minimum
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Impact on Lead Management
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <h4 className="font-medium text-sm">Lead Prioritization</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Badge className="bg-red-100 text-red-800">High (80+)</Badge>
                  <span className="text-xs">Immediate attention</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-yellow-100 text-yellow-800">Medium (40-79)</Badge>
                  <span className="text-xs">Regular follow-up</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-gray-100 text-gray-800">Low (0-39)</Badge>
                  <span className="text-xs">Automated nurturing</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-medium text-sm">Stage Transitions</h4>
              <div className="space-y-2 text-xs text-gray-600">
                <div>• Discovery → Prospect: 25-30 points</div>
                <div>• Prospect → Nurture: 50-60 points</div>
                <div>• Nurture → Negotiation: 75-85 points</div>
                <div>• Negotiation → Closure: 100+ points</div>
              </div>
            </div>
          </div>

          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              Leads cannot advance to the next stage without meeting minimum score requirements. 
              This ensures consistent qualification standards across your sales team.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}

function ActivityTemplatesContent() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-purple-600" />
            Activity Templates & Actions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="font-medium mb-2 text-sm">What are Activity Templates?</h3>
            <p className="text-gray-600 text-xs mb-4">
              Activity Templates are structured workflows that define specific activities with detailed actions and scoring mechanisms. 
              They standardize how activities are performed, ensure consistency across your sales team, and provide intelligent 
              point-based tracking for lead progression.
            </p>
          </div>

          <div>
            <h3 className="font-medium mb-3 text-sm">Key Benefits</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                "Standardized Activity Workflows",
                "Intelligent Point-Based Scoring", 
                "Process and Outcome Tracking",
                "Template Reusability",
                "Enhanced Lead Progression",
                "Team Performance Measurement"
              ].map((benefit) => (
                <div key={benefit} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                  <span className="text-xs">{benefit}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-medium mb-3 text-sm">Core Components</h3>
            <div className="space-y-3 sm:space-y-4">
              <div className="border rounded-lg p-3 sm:p-4 bg-blue-50">
                <h4 className="font-medium text-brand-blue mb-2 text-sm">Activity Templates</h4>
                <p className="text-xs text-gray-700 mb-2">
                  Pre-defined activity structures (Phone Call, Meeting, Demo, Email, Follow-up) that serve as blueprints for consistent execution.
                </p>
                <div className="text-xs text-gray-600 break-words">
                  <strong>Example:</strong> "Default Phone Call Template" includes call preparation, execution, and follow-up steps
                </div>
              </div>

              <div className="border rounded-lg p-3 sm:p-4 bg-green-50">
                <h4 className="font-medium text-green-600 mb-2 text-sm">Process Actions</h4>
                <p className="text-xs text-gray-700 mb-2">
                  Specific tasks that must be completed during the activity. All process actions are additive for scoring.
                </p>
                <div className="text-xs text-gray-600 break-words">
                  <strong>Example:</strong> Prepare call agenda (5 pts) + Attempt phone call (5 pts) + Update CRM (3 pts) = 13 total process points
                </div>
              </div>

              <div className="border rounded-lg p-3 sm:p-4 bg-purple-50">
                <h4 className="font-medium text-purple-600 mb-2 text-sm">Outcome Actions</h4>
                <p className="text-xs text-gray-700 mb-2">
                  Mutually exclusive results of the activity. Only one outcome action can be selected, and the highest point value is used.
                </p>
                <div className="text-xs text-gray-600 break-words">
                  <strong>Example:</strong> Call answered with need (15 pts) OR Call not answered with voicemail (2 pts) - only one selected
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Enhanced Scoring System
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-medium mb-3 text-sm">Intelligent Point Calculation</h3>
            <div className="border rounded-lg p-3 sm:p-4 bg-yellow-50">
              <h4 className="font-medium text-orange-600 mb-2 text-sm">Enhanced Formula</h4>
              <p className="text-xs text-gray-700 mb-2">
                <strong>Total Points = Sum of ALL Process Action Points + MAXIMUM Single Outcome Action Points</strong>
              </p>
              <div className="bg-white p-3 rounded text-xs space-y-1">
                <div><strong>Process Actions:</strong> All completed actions are additive</div>
                <div><strong>Outcome Actions:</strong> Only one outcome possible per activity (mutually exclusive)</div>
                <div><strong>Example:</strong> Process (15 pts) + Best Outcome (15 pts) = 30 total activity points</div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-medium mb-3 text-sm">Required vs Optional Actions</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="border rounded-lg p-3">
                <h4 className="font-medium text-xs mb-2">Required Actions</h4>
                <p className="text-xs text-gray-600 mb-2">
                  Must be completed before activity can be marked as finished. Enforces quality standards.
                </p>
                <Badge variant="outline" className="text-xs border-orange-300 text-orange-700">Required</Badge>
              </div>
              <div className="border rounded-lg p-3">
                <h4 className="font-medium text-xs mb-2">Optional Actions</h4>
                <p className="text-xs text-gray-600 mb-2">
                  Can be completed for additional points but not mandatory for activity completion.
                </p>
                <Badge variant="secondary" className="text-xs">Optional</Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-blue-600" />
            Default System Activity Templates
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-medium mb-2 text-sm">Pre-Built Activity Templates</h3>
            <p className="text-gray-600 text-xs mb-4">
              The system comes with professionally designed default activity templates that cover the most common sales 
              activities. These templates are ready to use and can be customized to match your specific business processes.
            </p>
          </div>

          <div className="space-y-4">
            <div className="border rounded-lg p-4 bg-blue-50">
              <h4 className="font-medium text-blue-700 mb-2 text-sm flex items-center gap-2">
                <span className="inline-block w-2 h-2 bg-blue-600 rounded-full"></span>
                Email Template (20 Points Total)
              </h4>
              <div className="space-y-2 text-xs">
                <div className="bg-white p-3 rounded">
                  <p className="font-medium text-gray-700 mb-1">Process Actions (8 Points):</p>
                  <ul className="text-gray-600 space-y-1">
                    <li>• Research recipient and personalize content (3 points)</li>
                    <li>• Compose and send professional email (5 points)</li>
                  </ul>
                </div>
                <div className="bg-white p-3 rounded">
                  <p className="font-medium text-gray-700 mb-1">Outcome Actions (Choose One - 12 Points Max):</p>
                  <ul className="text-gray-600 space-y-1">
                    <li>• Email replied with positive interest (12 points)</li>
                    <li>• Email opened but no response (6 points)</li>
                    <li>• Email delivered but not opened (2 points)</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="border rounded-lg p-4 bg-purple-50">
              <h4 className="font-medium text-purple-700 mb-2 text-sm flex items-center gap-2">
                <span className="inline-block w-2 h-2 bg-purple-600 rounded-full"></span>
                Phone Call Template (25 Points Total)
              </h4>
              <div className="space-y-2 text-xs">
                <div className="bg-white p-3 rounded">
                  <p className="font-medium text-gray-700 mb-1">Process Actions (10 Points):</p>
                  <ul className="text-gray-600 space-y-1">
                    <li>• Prepare call agenda and research prospect (5 points)</li>
                    <li>• Attempt phone call and record outcome (5 points)</li>
                  </ul>
                </div>
                <div className="bg-white p-3 rounded">
                  <p className="font-medium text-gray-700 mb-1">Outcome Actions (Choose One - 15 Points Max):</p>
                  <ul className="text-gray-600 space-y-1">
                    <li>• Call answered with interest/need identified (15 points)</li>
                    <li>• Call answered but no immediate interest (8 points)</li>
                    <li>• Call not answered with voicemail left (2 points)</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="border rounded-lg p-4 bg-green-50">
              <h4 className="font-medium text-green-700 mb-2 text-sm flex items-center gap-2">
                <span className="inline-block w-2 h-2 bg-green-600 rounded-full"></span>
                Meeting Template (35 Points Total)
              </h4>
              <div className="space-y-2 text-xs">
                <div className="bg-white p-3 rounded">
                  <p className="font-medium text-gray-700 mb-1">Process Actions (15 Points):</p>
                  <ul className="text-gray-600 space-y-1">
                    <li>• Schedule meeting and send calendar invitation (3 points)</li>
                    <li>• Prepare meeting agenda and materials (5 points)</li>
                    <li>• Conduct meeting and take detailed notes (7 points)</li>
                  </ul>
                </div>
                <div className="bg-white p-3 rounded">
                  <p className="font-medium text-gray-700 mb-1">Outcome Actions (Choose One - 20 Points Max):</p>
                  <ul className="text-gray-600 space-y-1">
                    <li>• Meeting held with clear next steps identified (20 points)</li>
                    <li>• Meeting held but needs follow-up discussion (12 points)</li>
                    <li>• Meeting cancelled/rescheduled (5 points)</li>
                    <li>• No-show from prospect (0 points)</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="border rounded-lg p-4 bg-orange-50">
              <h4 className="font-medium text-orange-700 mb-2 text-sm flex items-center gap-2">
                <span className="inline-block w-2 h-2 bg-orange-600 rounded-full"></span>
                Demo Template (40 Points Total)
              </h4>
              <div className="space-y-2 text-xs">
                <div className="bg-white p-3 rounded">
                  <p className="font-medium text-gray-700 mb-1">Process Actions (18 Points):</p>
                  <ul className="text-gray-600 space-y-1">
                    <li>• Prepare demo environment and materials (5 points)</li>
                    <li>• Customize demo for prospect's use case (8 points)</li>
                    <li>• Conduct live demo presentation (5 points)</li>
                  </ul>
                </div>
                <div className="bg-white p-3 rounded">
                  <p className="font-medium text-gray-700 mb-1">Outcome Actions (Choose One - 22 Points Max):</p>
                  <ul className="text-gray-600 space-y-1">
                    <li>• Demo completed with immediate purchase interest (22 points)</li>
                    <li>• Demo completed with follow-up required (15 points)</li>
                    <li>• Demo completed but neutral response (8 points)</li>
                    <li>• Demo cancelled or rescheduled (3 points)</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-medium mb-3 text-sm">Activity Type Integration</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border rounded-lg p-3">
                <h4 className="font-medium text-xs mb-2">Default Template Assignment</h4>
                <p className="text-xs text-gray-600 mb-2">
                  Each activity type automatically uses its default template when activities are created through lead progression.
                </p>
                <div className="space-y-1 text-xs text-gray-500">
                  <div>• Email → Email Template (20 pts)</div>
                  <div>• Phone Call → Phone Call Template (25 pts)</div>
                  <div>• Meeting → Meeting Template (35 pts)</div>
                  <div>• Demo → Demo Template (40 pts)</div>
                </div>
              </div>
              <div className="border rounded-lg p-3">
                <h4 className="font-medium text-xs mb-2">Customization Options</h4>
                <p className="text-xs text-gray-600 mb-2">
                  Default templates can be modified or replaced with custom templates to match your business needs.
                </p>
                <div className="space-y-1 text-xs text-gray-500">
                  <div>• Edit existing process actions</div>
                  <div>• Modify point values and requirements</div>
                  <div>• Add custom form fields</div>
                  <div>• Create new outcome scenarios</div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <h4 className="font-medium text-amber-800 mb-2 text-sm flex items-center gap-2">
              <Info className="h-4 w-4" />
              Point Customization & Best Practices
            </h4>
            <div className="space-y-2 text-xs text-amber-700">
              <p>
                <strong>Customizable Points:</strong> All point values shown above are default suggestions. Users can modify 
                points for any process or outcome action to match their business priorities and sales methodology.
              </p>
              <p>
                <strong>Best Practice:</strong> Start with default templates and customize them based on your team's actual 
                workflow patterns. This ensures consistent scoring while adapting to your specific sales process requirements.
              </p>
              <p>
                <strong>Flexibility:</strong> Default templates provide a foundation, but the system allows complete customization 
                of actions, points, form fields, and requirements to suit any sales process.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Template Building Process
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <h3 className="font-medium mb-3 text-sm">Step-by-Step Guide</h3>
            {[
              {
                step: 1,
                title: "Create Activity Type",
                path: "Settings → Master Data Setup → Activity Types", 
                desc: "Define the type of activity (Phone Call, Meeting, Demo, etc.) with color coding and icons"
              },
              {
                step: 2,
                title: "Create Activity Template",
                path: "Activity Templates → Create New Template",
                desc: "Set up the basic template structure, name, description, and associate with activity type"
              },
              {
                step: 3,
                title: "Build Template Structure",
                path: "Template Builder → Form Fields Tab",
                desc: "Design custom form fields for data collection using sections, rows, and field properties"
              },
              {
                step: 4,
                title: "Configure Actions & Points",
                path: "Template Builder → Actions & Points Tab",
                desc: "Add process and outcome actions with point values, required flags, and descriptions"
              },
              {
                step: 5,
                title: "Template Settings",
                path: "Template Builder → Settings Tab",
                desc: "Configure activation status, default template settings, and template visibility"
              },
              {
                step: 6,
                title: "Integration with Lead Progression",
                path: "Settings → Lead Progression Setup → Stage Configuration",
                desc: "Assign required activities to specific lead stages for automated workflow enforcement"
              }
            ].map((item) => (
              <div key={item.step} className="flex gap-3 sm:gap-4 p-3 border rounded-lg">
                <Badge className="bg-purple-600 flex-shrink-0">{item.step}</Badge>
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-xs">{item.title}</h4>
                  <p className="text-xs text-purple-600 mb-1 break-words">{item.path}</p>
                  <p className="text-xs text-gray-600 break-words">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <Alert className="mt-6">
            <Lightbulb className="h-4 w-4" />
            <AlertDescription className="[&_p]:leading-relaxed text-[12px]">
              <strong>Pro Tip:</strong> Start with the provided default templates (Phone Call, Meeting) and customize them 
              to match your specific business processes before creating entirely new templates.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Template Management & Usage
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-medium mb-3 text-sm">Template States</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="border rounded-lg p-3 bg-green-50">
                <h4 className="font-medium text-green-600 text-xs mb-1">Active Templates</h4>
                <p className="text-xs text-gray-600">Available for activity creation and execution</p>
              </div>
              <div className="border rounded-lg p-3 bg-blue-50">
                <h4 className="font-medium text-brand-blue text-xs mb-1">Default Templates</h4>
                <p className="text-xs text-gray-600">Automatically selected for new activities of specific types</p>
              </div>
              <div className="border rounded-lg p-3 bg-gray-50 sm:col-span-2 lg:col-span-1">
                <h4 className="font-medium text-gray-600 text-xs mb-1">Inactive Templates</h4>
                <p className="text-xs text-gray-600">Temporarily disabled but can be reactivated</p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-medium mb-3 text-sm">Business Impact</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                <div>
                  <h4 className="font-medium text-xs">Consistent Process Execution</h4>
                  <p className="text-xs text-gray-600">All team members follow the same structured approach for activities</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                <div>
                  <h4 className="font-medium text-xs">Automated Lead Progression</h4>
                  <p className="text-xs text-gray-600">Points from completed activities automatically advance leads through stages</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                <div>
                  <h4 className="font-medium text-xs">Performance Measurement</h4>
                  <p className="text-xs text-gray-600">Track team efficiency and activity completion rates with detailed analytics</p>
                </div>
              </div>
            </div>
          </div>

          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription className="[&_p]:leading-relaxed text-[12px]">
              Activity Templates with required activities will prevent lead stage advancement until all mandatory 
              activities are completed, ensuring quality control in your sales process.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}

function ProposalManagementContent() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-orange-600" />
            Proposal Management System
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="font-medium mb-2 text-sm">What is Proposal Management?</h3>
            <p className="text-gray-600 text-xs mb-4">
              The Proposal Management System is a comprehensive solution for creating professional, customizable proposals 
              with dynamic templates, multi-page layouts, and rich content elements. It streamlines the proposal creation 
              process while maintaining brand consistency and professional presentation standards.
            </p>
          </div>

          <div>
            <h3 className="font-medium mb-3 text-sm">Key Benefits</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                "Professional Template System",
                "Multi-Page Layout Support", 
                "Dynamic Content Elements",
                "Brand Consistency",
                "Lead Integration",
                "PDF Generation & Export"
              ].map((benefit) => (
                <div key={benefit} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                  <span className="text-xs">{benefit}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-medium mb-3 text-sm">System Components</h3>
            <div className="space-y-4">
              <div className="border rounded-lg p-4 bg-orange-50">
                <h4 className="font-medium text-orange-600 mb-2 text-sm">Proposal Templates</h4>
                <p className="text-xs text-gray-700 mb-2">
                  Pre-designed template components including cover pages, content sections, terms pages, and signature blocks.
                </p>
                <div className="text-xs text-gray-600 break-words">
                  <strong>Components:</strong> Cover Page, Content Section, Table, Terms & Conditions, Signature Page
                </div>
              </div>

              <div className="border rounded-lg p-4 bg-blue-50">
                <h4 className="font-medium text-brand-blue mb-2 text-sm">Multi-Page System</h4>
                <p className="text-xs text-gray-700 mb-2">
                  Create complex proposals with multiple pages, each containing different content layouts and elements.
                </p>
                <div className="text-xs text-gray-600 break-words">
                  <strong>Features:</strong> Page Navigation, Header/Footer Management, Page Properties, Dynamic Layout
                </div>
              </div>

              <div className="border rounded-lg p-4 bg-green-50">
                <h4 className="font-medium text-green-600 mb-2 text-sm">Content Elements</h4>
                <p className="text-xs text-gray-700 mb-2">
                  Rich content blocks including text, images, tables, and custom fields that can be dynamically populated.
                </p>
                <div className="text-xs text-gray-600 break-words">
                  <strong>Elements:</strong> Text Blocks, Image Galleries, Data Tables, Field Variables, Custom Components
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Layout className="h-5 w-5 text-purple-600" />
            Creating Proposal Templates
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="font-medium mb-3 text-sm">Template Creation Process</h3>
            <div className="space-y-4">
              <div className="border rounded-lg p-4">
                <h4 className="font-medium text-brand-blue mb-2 text-sm flex items-center gap-2">
                  <span className="inline-block w-6 h-6 bg-brand-blue text-white text-xs rounded-full flex items-center justify-center">1</span>
                  Choose Template Type
                </h4>
                <p className="text-xs text-gray-700 mb-2">
                  Select from available template types: Cover Page, Content Section, Table, Terms & Conditions, or Signature Page.
                </p>
                <div className="bg-gray-50 p-3 rounded text-xs">
                  <strong>Navigation:</strong> Proposals → Templates → Create Template → Select Type
                </div>
              </div>

              <div className="border rounded-lg p-4">
                <h4 className="font-medium text-brand-blue mb-2 text-sm flex items-center gap-2">
                  <span className="inline-block w-6 h-6 bg-brand-blue text-white text-xs rounded-full flex items-center justify-center">2</span>
                  Design Layout & Content
                </h4>
                <p className="text-xs text-gray-700 mb-2">
                  Use the visual template builder to design your layout with drag-and-drop elements and customizable content.
                </p>
                <div className="bg-gray-50 p-3 rounded text-xs space-y-1">
                  <div><strong>Tools Available:</strong> Visual Editor, Grid Layout Manager, Element Properties</div>
                  <div><strong>Elements:</strong> Text, Images, Tables, Field Variables, Custom HTML</div>
                </div>
              </div>

              <div className="border rounded-lg p-4">
                <h4 className="font-medium text-brand-blue mb-2 text-sm flex items-center gap-2">
                  <span className="inline-block w-6 h-6 bg-brand-blue text-white text-xs rounded-full flex items-center justify-center">3</span>
                  Configure Dynamic Fields
                </h4>
                <p className="text-xs text-gray-700 mb-2">
                  Add dynamic field placeholders that will automatically populate with lead and account data when used.
                </p>
                <div className="bg-gray-50 p-3 rounded text-xs">
                  <strong>Available Fields:</strong> Lead Name, Company, Contact Info, Custom Fields, Pricing Data
                </div>
              </div>

              <div className="border rounded-lg p-4">
                <h4 className="font-medium text-brand-blue mb-2 text-sm flex items-center gap-2">
                  <span className="inline-block w-6 h-6 bg-brand-blue text-white text-xs rounded-full flex items-center justify-center">4</span>
                  Save & Activate Template
                </h4>
                <p className="text-xs text-gray-700 mb-2">
                  Save your template and activate it for use in proposal creation. Set template permissions and categories.
                </p>
                <div className="bg-gray-50 p-3 rounded text-xs">
                  <strong>Options:</strong> Active/Inactive Status, Category Assignment, Usage Permissions
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Edit className="h-5 w-5 text-blue-600" />
            Creating Proposals from Templates
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="font-medium mb-3 text-sm">Proposal Creation Workflow</h3>
            <div className="space-y-4">
              <div className="border rounded-lg p-4 bg-blue-50">
                <h4 className="font-medium text-blue-700 mb-2 text-sm flex items-center gap-2">
                  <span className="inline-block w-6 h-6 bg-blue-600 text-white text-xs rounded-full flex items-center justify-center">1</span>
                  Start New Proposal
                </h4>
                <div className="space-y-2 text-xs">
                  <p className="text-gray-700">Navigate to Proposals → Create New Proposal</p>
                  <div className="bg-white p-3 rounded">
                    <p className="font-medium text-gray-700 mb-1">Required Information:</p>
                    <ul className="text-gray-600 space-y-1">
                      <li>• Select associated lead/account</li>
                      <li>• Enter proposal title and description</li>
                      <li>• Set proposal value and currency</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="border rounded-lg p-4 bg-green-50">
                <h4 className="font-medium text-green-700 mb-2 text-sm flex items-center gap-2">
                  <span className="inline-block w-6 h-6 bg-green-600 text-white text-xs rounded-full flex items-center justify-center">2</span>
                  Select & Arrange Templates
                </h4>
                <div className="space-y-2 text-xs">
                  <p className="text-gray-700">Choose from available templates and arrange them in your preferred order</p>
                  <div className="bg-white p-3 rounded">
                    <p className="font-medium text-gray-700 mb-1">Template Organization:</p>
                    <ul className="text-gray-600 space-y-1">
                      <li>• Add multiple template components</li>
                      <li>• Reorder pages using drag-and-drop</li>
                      <li>• Configure page-specific settings</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="border rounded-lg p-4 bg-purple-50">
                <h4 className="font-medium text-purple-700 mb-2 text-sm flex items-center gap-2">
                  <span className="inline-block w-6 h-6 bg-purple-600 text-white text-xs rounded-full flex items-center justify-center">3</span>
                  Customize Content
                </h4>
                <div className="space-y-2 text-xs">
                  <p className="text-gray-700">Edit template content to match specific proposal requirements</p>
                  <div className="bg-white p-3 rounded">
                    <p className="font-medium text-gray-700 mb-1">Customization Options:</p>
                    <ul className="text-gray-600 space-y-1">
                      <li>• Edit text content and formatting</li>
                      <li>• Upload custom images and logos</li>
                      <li>• Modify tables and pricing data</li>
                      <li>• Update dynamic field values</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="border rounded-lg p-4 bg-orange-50">
                <h4 className="font-medium text-orange-700 mb-2 text-sm flex items-center gap-2">
                  <span className="inline-block w-6 h-6 bg-orange-600 text-white text-xs rounded-full flex items-center justify-center">4</span>
                  Preview & Finalize
                </h4>
                <div className="space-y-2 text-xs">
                  <p className="text-gray-700">Review the complete proposal before saving or sending</p>
                  <div className="bg-white p-3 rounded">
                    <p className="font-medium text-gray-700 mb-1">Final Steps:</p>
                    <ul className="text-gray-600 space-y-1">
                      <li>• Use preview mode to review layout</li>
                      <li>• Check all dynamic fields are populated</li>
                      <li>• Save as draft or mark as ready to send</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Template Features & Elements
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-medium mb-3 text-sm">Available Template Elements</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border rounded-lg p-3">
                <h4 className="font-medium text-blue-600 mb-2 text-sm flex items-center gap-2">
                  <Type className="h-4 w-4" />
                  Text Elements
                </h4>
                <p className="text-xs text-gray-600 mb-2">
                  Rich text blocks with formatting options, dynamic field insertion, and content placeholders.
                </p>
                <div className="text-xs text-gray-500">
                  Headers, paragraphs, lists, formatted text
                </div>
              </div>

              <div className="border rounded-lg p-3">
                <h4 className="font-medium text-green-600 mb-2 text-sm flex items-center gap-2">
                  <Image className="h-4 w-4" />
                  Image Elements
                </h4>
                <p className="text-xs text-gray-600 mb-2">
                  Image placeholders with automatic sizing, positioning controls, and upload functionality.
                </p>
                <div className="text-xs text-gray-500">
                  Logos, charts, product images, signatures
                </div>
              </div>

              <div className="border rounded-lg p-3">
                <h4 className="font-medium text-purple-600 mb-2 text-sm flex items-center gap-2">
                  <Table className="h-4 w-4" />
                  Table Elements
                </h4>
                <p className="text-xs text-gray-600 mb-2">
                  Dynamic tables for pricing, line items, specifications, and structured data presentation.
                </p>
                <div className="text-xs text-gray-500">
                  Pricing tables, product specs, comparisons
                </div>
              </div>

              <div className="border rounded-lg p-3">
                <h4 className="font-medium text-orange-600 mb-2 text-sm flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  Field Variables
                </h4>
                <p className="text-xs text-gray-600 mb-2">
                  Dynamic placeholders that automatically populate with lead, account, and custom field data.
                </p>
                <div className="text-xs text-gray-500">
                  Names, addresses, prices, dates, custom data
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-medium mb-3 text-sm">Template Types & Use Cases</h3>
            <div className="space-y-3">
              <div className="border rounded-lg p-3 bg-blue-50">
                <h4 className="font-medium text-blue-700 mb-1 text-sm">Cover Page Templates</h4>
                <p className="text-xs text-gray-600">Professional first page with company branding, proposal title, and client information.</p>
              </div>

              <div className="border rounded-lg p-3 bg-green-50">
                <h4 className="font-medium text-green-700 mb-1 text-sm">Content Section Templates</h4>
                <p className="text-xs text-gray-600">Main content pages with service descriptions, project details, and value propositions.</p>
              </div>

              <div className="border rounded-lg p-3 bg-purple-50">
                <h4 className="font-medium text-purple-700 mb-1 text-sm">Table Templates</h4>
                <p className="text-xs text-gray-600">Structured data presentation for pricing, timelines, specifications, and comparisons.</p>
              </div>

              <div className="border rounded-lg p-3 bg-orange-50">
                <h4 className="font-medium text-orange-700 mb-1 text-sm">Terms & Conditions Templates</h4>
                <p className="text-xs text-gray-600">Legal and contractual terms, payment conditions, and service agreements.</p>
              </div>

              <div className="border rounded-lg p-3 bg-gray-50">
                <h4 className="font-medium text-gray-700 mb-1 text-sm">Signature Page Templates</h4>
                <p className="text-xs text-gray-600">Final page with signature blocks, contact information, and next steps.</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-green-600" />
            Proposal Management & Export
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-medium mb-3 text-sm">Proposal Status Management</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-3">
                <h4 className="font-medium text-sm">Status Options</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-orange-100 text-orange-800 text-xs">Draft</Badge>
                    <span className="text-xs">Work in progress, not yet sent</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-blue-100 text-blue-800 text-xs">Sent</Badge>
                    <span className="text-xs">Delivered to client for review</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-green-100 text-green-800 text-xs">Accepted</Badge>
                    <span className="text-xs">Approved by client</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-red-100 text-red-800 text-xs">Rejected</Badge>
                    <span className="text-xs">Declined by client</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-medium text-sm">Management Actions</h4>
                <div className="space-y-2 text-xs text-gray-600">
                  <div className="flex items-center gap-2">
                    <Edit className="h-3 w-3" />
                    <span>Edit proposal content and settings</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Eye className="h-3 w-3" />
                    <span>Preview proposal before sending</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Download className="h-3 w-3" />
                    <span>Generate PDF for client delivery</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Copy className="h-3 w-3" />
                    <span>Duplicate proposal for variations</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-medium mb-3 text-sm">Export & Delivery Options</h3>
            <div className="border rounded-lg p-4 bg-green-50">
              <h4 className="font-medium text-green-600 mb-2 text-sm">PDF Generation</h4>
              <p className="text-xs text-gray-700 mb-2">
                Generate professional PDF documents with proper formatting, page breaks, and all content elements.
              </p>
              <div className="bg-white p-3 rounded text-xs space-y-1">
                <div><strong>Features:</strong> Multi-page layout preservation, image quality optimization, print-ready formatting</div>
                <div><strong>Options:</strong> Page size selection, margin settings, header/footer inclusion</div>
              </div>
            </div>
          </div>

          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription className="text-xs">
              Proposals automatically link to their associated leads and accounts, providing complete context and tracking 
              throughout the sales process. All proposal activities are tracked in the lead history.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-blue-600" />
            Quick Start Guide (30 minutes)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <Lightbulb className="h-4 w-4" />
            <AlertDescription className="text-xs">
              Follow these steps to quickly set up proposal templates and create your first professional proposal.
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <div className="border rounded-lg p-4">
              <h3 className="font-medium mb-3 text-sm">Phase 1: Template Setup (15 minutes)</h3>
              <div className="space-y-2">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium">Create Cover Page Template</p>
                    <p className="text-xs text-gray-600">Design a professional cover page with your branding and dynamic fields</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium">Create Content Section Template</p>
                    <p className="text-xs text-gray-600">Build main content pages with service descriptions and value propositions</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium">Create Pricing Table Template</p>
                    <p className="text-xs text-gray-600">Design pricing and line item tables with dynamic data fields</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="border rounded-lg p-4">
              <h3 className="font-medium mb-3 text-sm">Phase 2: First Proposal (10 minutes)</h3>
              <div className="space-y-2">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium">Select Lead/Account</p>
                    <p className="text-xs text-gray-600">Choose the lead or account for your first proposal</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium">Add Templates</p>
                    <p className="text-xs text-gray-600">Select and arrange your created templates in logical order</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium">Customize Content</p>
                    <p className="text-xs text-gray-600">Edit specific content and verify dynamic fields are populated</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="border rounded-lg p-4">
              <h3 className="font-medium mb-3 text-sm">Phase 3: Review & Export (5 minutes)</h3>
              <div className="space-y-2">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium">Preview Proposal</p>
                    <p className="text-xs text-gray-600">Use preview mode to review the complete proposal layout</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium">Generate PDF</p>
                    <p className="text-xs text-gray-600">Export the proposal as a professional PDF for client delivery</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-orange-50 p-4 rounded-lg">
            <h4 className="font-medium text-orange-600 mb-2 text-sm">Best Practices</h4>
            <ul className="text-xs text-gray-600 space-y-1">
              <li>• Use consistent branding across all template types</li>
              <li>• Include dynamic fields for client personalization</li>
              <li>• Test templates with sample data before using with clients</li>
              <li>• Organize templates by category for easy selection</li>
              <li>• Regularly update templates based on client feedback</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

