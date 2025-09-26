import { BaseWidgetContainer, BaseWidgetProps } from "./BaseWidget";
import { useQuery } from "@tanstack/react-query";
import { 
  Mail, 
  Phone, 
  Calendar, 
  FileText, 
  MessageSquare,
  Activity
} from "lucide-react";

interface ActivityData {
  id: number;
  type: string;
  title: string;
  time: string;
  user: {
    name: string;
    avatar?: string;
  };
  lead?: {
    name: string;
    company: string;
  };
}

const activityIcons = {
  email: Mail,
  call: Phone,
  meeting: Calendar,
  quote: FileText,
  note: MessageSquare,
  activity: Activity,
};

const activityColors = {
  email: "bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-400",
  call: "bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-400",
  meeting: "bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-400",
  quote: "bg-orange-100 dark:bg-orange-900 text-orange-700 dark:text-orange-400",
  note: "bg-gray-100 dark:bg-gray-900 text-gray-700 dark:text-gray-400",
  activity: "bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-400",
};

export function RecentActivitiesWidget({ 
  widgetId, 
  config,
  className,
}: BaseWidgetProps) {
  const limit = config?.limit || 10;
  
  const { data: activities, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/dashboard/activities', { limit }],
    refetchInterval: 2 * 60 * 1000, // Refresh every 2 minutes
  });

  return (
    <BaseWidgetContainer
      widgetId={widgetId}
      title="Recent Activities"
      description="Latest team activities"
      isLoading={isLoading}
      error={error?.message}
      onRefresh={refetch}
      className={className}
    >
      <div className="space-y-0">
        {activities && activities.length > 0 ? (
          activities.map((activity: ActivityData) => {
            const Icon = activityIcons[activity.type as keyof typeof activityIcons] || Activity;
            const colorClass = activityColors[activity.type as keyof typeof activityColors] || activityColors.activity;

            return (
              <div
                key={activity.id}
                className="flex items-start space-x-4 p-4 border-b border-border last:border-0"
              >
                <div className={`p-2 rounded-full ${colorClass} shrink-0`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-foreground">{activity.title}</p>
                    <p className="text-xs text-muted-foreground">{activity.time}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-muted-foreground">by</span>
                    <span className="text-sm font-medium text-foreground">{activity.user.name}</span>
                  </div>
                  {activity.lead && (
                    <div className="flex items-center space-x-1">
                      <span className="text-sm font-medium text-foreground">{activity.lead.name}</span>
                      <span className="text-xs text-muted-foreground">•</span>
                      <span className="text-sm text-muted-foreground">{activity.lead.company}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="flex items-center justify-center py-8 text-center">
            <div className="space-y-2">
              <Activity className="h-8 w-8 text-muted-foreground mx-auto" />
              <p className="text-sm text-muted-foreground">No recent activities</p>
            </div>
          </div>
        )}
      </div>
    </BaseWidgetContainer>
  );
}