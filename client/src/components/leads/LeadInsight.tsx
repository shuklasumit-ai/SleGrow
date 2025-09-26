import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import {
  Brain,
  X,
  Loader2,
  User,
  Building,
  Calendar,
  DollarSign,
  Target,
  Clock,
  Send,
  Lightbulb,
  MessageSquare
} from "lucide-react";
import { Lead } from "@/pages/Leads";
import { apiRequest } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/utils";

interface LeadInsightProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead;
  companyDetails?: any;
}

interface AIConfiguration {
  id: number;
  provider: string;
  model: string;
  isActive: boolean;
  isDefault: boolean;
}

export function LeadInsight({ isOpen, onClose, lead, companyDetails }: LeadInsightProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showPrompt, setShowPrompt] = useState(false);
  const [generatedPrompt, setGeneratedPrompt] = useState("");
  const [insights, setInsights] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  // Fetch AI Configuration
  const { data: aiConfigurations = [] } = useQuery<AIConfiguration[]>({
    queryKey: ["/api/growai/configurations"],
  });

  // Fetch contact information for this lead's company
  const { data: contactInfo } = useQuery({
    queryKey: [`/api/contacts?accountId=${lead.companyId}&email=${encodeURIComponent(lead.email)}`],
    select: (contacts: any[]) => {
      if (!contacts || contacts.length === 0) return null;
      // Find contact with matching email or primary contact
      const matchingContact = contacts.find((c: any) => c.email === lead.email);
      const primaryContact = contacts.find((c: any) => c.isPrimary);
      return matchingContact || primaryContact || contacts[0] || null;
    },
    enabled: !!lead.companyId && !!lead.email,
  });

  // Fetch lead progression tracking data to get current lead score
  const { data: leadProgressionData = [] } = useQuery({
    queryKey: [`/api/lead-progression/tracking/${lead.id}`],
    queryFn: async () => {
      if (!lead.id) return [];
      const response = await fetch(`/api/lead-progression/tracking/${lead.id}`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: !!lead.id,
  });

  // Fetch manual progression tracking data to get current lead score
  const { data: manualProgressionData = [] } = useQuery({
    queryKey: [`/api/manual-progression/lead-tracking`],
    queryFn: async () => {
      const response = await fetch(`/api/manual-progression/lead-tracking?leadId=${lead.id}`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: !!lead.id,
  });

  // Get active AI configuration
  const activeConfig = aiConfigurations.find(config => config.isActive && config.isDefault);

  // Get progression data and current lead score
  const getProgressionData = () => {
    // Check for configured progression first
    if (leadProgressionData && leadProgressionData.length > 0) {
      const progression = leadProgressionData[0];
      return {
        hasProgression: true,
        currentPhase: progression.phaseName || 'Unknown Phase',
        totalLeadScore: progression.totalLeadScore || 0,
        totalPhaseScore: progression.totalPhaseScore || 0,
        currentPoints: progression.currentPoints || 0
      };
    }
    
    // Check for manual progression
    if (manualProgressionData && manualProgressionData.length > 0) {
      const progression = manualProgressionData[0];
      return {
        hasProgression: true,
        currentPhase: progression.currentPhase?.name || 'Unknown Phase',
        totalLeadScore: progression.totalPoints || 0,
        totalPhaseScore: progression.currentPhasePoints || 0,
        currentPoints: progression.totalPoints || 0
      };
    }
    
    // No progression started
    return {
      hasProgression: false,
      currentPhase: 'Not Started',
      totalLeadScore: 0,
      totalPhaseScore: 0,
      currentPoints: 0
    };
  };

  // Generate AI prompt for lead analysis
  const generateLeadAnalysisPrompt = () => {
    const leadDuration = lead.createdAt 
      ? Math.ceil((new Date().getTime() - new Date(lead.createdAt).getTime()) / (1000 * 60 * 60 * 24))
      : 0;

    const progressionData = getProgressionData();
    const leadScore = progressionData.totalLeadScore;
    const stageInfo = progressionData.hasProgression 
      ? `${lead.currentStage ? lead.currentStage.name : 'New Lead'} (${progressionData.currentPhase})`
      : (lead.currentStage ? lead.currentStage.name : 'New Lead');
    const companyInfo = companyDetails ? `${companyDetails.accountName} (${companyDetails.industry || 'Unknown Industry'})` : lead.company || 'Unknown Company';
    const products = lead.associatedProducts && Array.isArray(lead.associatedProducts) && lead.associatedProducts.length > 0 
      ? lead.associatedProducts.map((p: any) => typeof p === 'string' ? p : p.name || 'Unknown Product').join(', ')
      : 'No products associated';

    // Use contact information when available, fallback to lead data
    const contactPosition = contactInfo?.title || lead.position || 'Not specified';
    const contactPhone = contactInfo?.phone || lead.phone || 'Not provided';
    const contactDepartment = contactInfo?.department ? ` (${contactInfo.department})` : '';
    const isPrimaryContact = contactInfo?.isPrimary ? ' (Primary Contact)' : '';
    const isDecisionMaker = contactInfo?.isDecisionMaker ? ' (Decision Maker)' : '';

    const prompt = `Please analyze the following lead and provide exactly 10 relevant insights in a numbered list format:

Lead Information:
- Lead Name: ${lead.leadName || lead.name}
- Contact Person: ${lead.name}${contactDepartment}${isPrimaryContact}${isDecisionMaker}
- Company: ${companyInfo}
- Position: ${contactPosition}
- Email: ${lead.email}
- Phone: ${contactPhone}
- Current Stage: ${stageInfo}
- Lead Value: ${lead.value ? formatCurrency(lead.value, companyDetails?.currency) : 'Not specified'}
- Source: ${lead.source || 'Unknown'}
- Duration: ${leadDuration} days since creation
- Lead Score: ${leadScore} points
- Products Involved: ${products}
- Expected Closure: ${lead.expectedClosureDate ? new Date(lead.expectedClosureDate).toLocaleDateString() : 'Not set'}

Please provide exactly 10 numbered insights that could help improve lead conversion, identify opportunities, or suggest next actions. Focus on actionable recommendations based on the lead data provided.`;

    return prompt;
  };

  // Generate insights mutation
  const generateInsightsMutation = useMutation({
    mutationFn: async (prompt: string) => {
      if (!activeConfig) {
        throw new Error("No active AI configuration found");
      }

      const response = await apiRequest("/api/growai/generate", {
        method: "POST",
        body: {
          configurationId: activeConfig.id,
          prompt: prompt,
          systemPrompt: "You are a CRM assistant specializing in lead analysis. Provide actionable insights in a clear, numbered list format.",
          contextData: {
            leadId: lead.id,
            leadName: lead.leadName || lead.name,
            company: lead.company,
            stage: lead.currentStage?.name,
            value: lead.value,
            source: lead.source
          }
        }
      });

      return response;
    },
    onSuccess: (data) => {
      // Parse the AI response to extract numbered insights
      const response = data.response || "";
      const lines = response.split('\n').filter(line => line.trim());
      const numberedInsights = lines.filter(line => /^\d+\./.test(line.trim()));
      
      if (numberedInsights.length > 0) {
        setInsights(numberedInsights);
      } else {
        // Fallback: try to extract insights from paragraphs
        const paragraphs = lines.filter(line => line.trim().length > 10);
        setInsights(paragraphs.slice(0, 10));
      }

      setIsGenerating(false);
      toast({
        title: "Insights Generated",
        description: "AI analysis completed successfully.",
      });

      // Invalidate interactions query to refresh history
      queryClient.invalidateQueries({ queryKey: ["/api/growai/interactions"] });
    },
    onError: (error: any) => {
      setIsGenerating(false);
      toast({
        title: "Failed to generate insights",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleGenerateInsights = () => {
    const prompt = generateLeadAnalysisPrompt();
    setGeneratedPrompt(prompt);
    setShowPrompt(true);
  };

  const handleSendPrompt = () => {
    setIsGenerating(true);
    setShowPrompt(false);
    generateInsightsMutation.mutate(generatedPrompt);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-1/2 bg-white shadow-xl z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
        <div className="flex items-center gap-2">
          <Brain className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-gray-900">Lead AI Insights</h2>
          <Badge variant="outline" className="text-blue-600 border-blue-200">
            {activeConfig?.provider} {activeConfig?.model}
          </Badge>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {/* Header Info Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <User className="h-4 w-4" />
                Lead Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium text-gray-700">Lead:</span>
                  <p>{lead.leadName || lead.name}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Contact:</span>
                  <p>{lead.name}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Company:</span>
                  <p>{companyDetails?.accountName || lead.company || 'Unknown'}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Stage:</span>
                  <Badge variant="outline">
                    {lead.currentStage?.name || 'New Lead'}
                  </Badge>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Value:</span>
                  <p>{lead.value ? formatCurrency(lead.value, companyDetails?.currency) : 'Not set'}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Duration:</span>
                  <p>
                    {lead.createdAt 
                      ? `${Math.ceil((new Date().getTime() - new Date(lead.createdAt).getTime()) / (1000 * 60 * 60 * 24))} days`
                      : 'Unknown'
                    }
                  </p>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Lead Score:</span>
                  <p className="font-semibold text-blue-600">
                    {getProgressionData().totalLeadScore} points
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* AI Configuration Check */}
          {!activeConfig && (
            <Card className="border-yellow-200 bg-yellow-50">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-yellow-800">
                  <Target className="h-4 w-4" />
                  <span className="text-sm font-medium">
                    No active AI configuration found. Please set up AI configuration first.
                  </span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Generate Insights Button */}
          {activeConfig && !insights.length && !isGenerating && (
            <Card>
              <CardContent className="pt-6 text-center">
                <Button 
                  onClick={handleGenerateInsights}
                  className="flex items-center gap-2"
                  disabled={!activeConfig}
                >
                  <Lightbulb className="h-4 w-4" />
                  Generate AI Insights
                </Button>
                <p className="text-sm text-gray-500 mt-2">
                  Get 10 relevant insights to improve lead conversion
                </p>
              </CardContent>
            </Card>
          )}

          {/* Prompt Preview */}
          {showPrompt && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  Prompt to be Sent
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="bg-gray-50 p-3 rounded text-sm max-h-60 overflow-y-auto">
                  <pre className="whitespace-pre-wrap font-mono text-xs">
                    {generatedPrompt}
                  </pre>
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleSendPrompt} className="flex items-center gap-2">
                    <Send className="h-4 w-4" />
                    Send to AI
                  </Button>
                  <Button variant="outline" onClick={() => setShowPrompt(false)}>
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Loading State */}
          {isGenerating && (
            <Card>
              <CardContent className="pt-6 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
                <p className="text-sm text-gray-600">Analyzing lead data and generating insights...</p>
              </CardContent>
            </Card>
          )}

          {/* Insights Display */}
          {insights.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-yellow-500" />
                  AI Insights Received
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {insights.map((insight, index) => (
                    <div key={index} className="flex gap-3">
                      <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">
                        {index + 1}
                      </div>
                      <p className="text-sm text-gray-700 flex-1">
                        {insight.replace(/^\d+\.\s*/, '')}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}