import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Target, DollarSign, Calendar, User, Edit, Eye, MoreVertical } from "lucide-react";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import type { Opportunity } from "@shared/schema";

interface OpportunityCardProps {
  opportunity: Opportunity;
  onEdit: (opportunity: Opportunity) => void;
  onView: (opportunity: Opportunity) => void;
  onDelete?: (opportunity: Opportunity) => void;
}

export function OpportunityCard({ opportunity, onEdit, onView, onDelete }: OpportunityCardProps) {
  const getStageColor = (stage: string) => {
    const colors = {
      prospecting: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      qualification: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      proposal: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
      negotiation: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      closed_won: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      closed_lost: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    };
    return colors[stage as keyof typeof colors] || colors.prospecting;
  };

  const formatCurrency = (amount: number) => {
    // Currency sanctity rule: NO hardcoded symbols, use actual currency or none
    if (!opportunity.currency) {
      // No currency symbol if currency info unavailable - per currency sanctity rule
      return new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(amount);
    }
    
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: opportunity.currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date: Date | string | null) => {
    if (!date) return null;
    return new Date(date).toLocaleDateString();
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
        <div className="flex items-start space-x-3">
          <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
            <Target className="h-5 w-5 text-green-600 dark:text-green-400" />
          </div>
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg font-semibold truncate">
              {opportunity.name}
            </CardTitle>
            <div className="flex flex-wrap gap-2 mt-2">
              <Badge className={getStageColor(opportunity.stage || 'prospecting')}>
                {opportunity.stage || 'prospecting'}
              </Badge>
              {opportunity.probability !== null && (
                <Badge variant="outline">
                  {opportunity.probability}% probability
                </Badge>
              )}
            </div>
          </div>
        </div>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onView(opportunity)}>
              <Eye className="h-4 w-4 mr-2" />
              View Details
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onEdit(opportunity)}>
              <Edit className="h-4 w-4 mr-2" />
              Edit Opportunity
            </DropdownMenuItem>
            {onDelete && (
              <DropdownMenuItem 
                onClick={() => onDelete(opportunity)}
                className="text-red-600 dark:text-red-400"
              >
                Delete Opportunity
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center text-lg font-semibold text-green-600 dark:text-green-400">
            <DollarSign className="h-5 w-5 mr-1" />
            {formatCurrency(opportunity.value)}
          </div>
        </div>

        {opportunity.description && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {opportunity.description}
          </p>
        )}
        
        {opportunity.expectedCloseDate && (
          <div className="flex items-center text-sm text-muted-foreground">
            <Calendar className="h-4 w-4 mr-2" />
            Expected Close: {formatDate(opportunity.expectedCloseDate)}
          </div>
        )}

        {opportunity.source && (
          <div className="text-sm text-muted-foreground">
            <span className="font-medium">Source:</span> {opportunity.source}
          </div>
        )}

        {opportunity.nextSteps && (
          <div className="text-sm text-muted-foreground">
            <span className="font-medium">Next Steps:</span> {opportunity.nextSteps}
          </div>
        )}
        
        <div className="flex space-x-2 pt-3">
          <Button 
            variant="outline" 
            size="sm" 
            className="flex-1"
            onClick={() => onView(opportunity)}
          >
            <Eye className="h-4 w-4 mr-2" />
            View
          </Button>
          <Button 
            variant="default" 
            size="sm" 
            className="flex-1"
            onClick={() => onEdit(opportunity)}
          >
            <Edit className="h-4 w-4 mr-2" />
            Edit
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}