
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Mail, 
  Phone, 
  Calendar, 
  FileText, 
  MessageSquare 
} from "lucide-react";

interface Activity {
  id: string;
  type: 'email' | 'call' | 'meeting' | 'quote' | 'note';
  title: string;
  description: string;
  date: string;
  user: {
    name: string;
    avatar?: string;
  };
  lead: {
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
};

const activityColors = {
  email: "bg-blue-100 text-blue-700",
  call: "bg-green-100 text-green-700",
  meeting: "bg-purple-100 text-purple-700",
  quote: "bg-orange-100 text-orange-700",
  note: "bg-gray-100 text-gray-700",
};

interface RecentActivityProps {
  activities: Activity[];
}

export function RecentActivity({ activities }: RecentActivityProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Activity</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="space-y-0">
          {activities.map((activity) => {
            const Icon = activityIcons[activity.type];
            const colorClass = activityColors[activity.type];

            return (
              <div
                key={activity.id}
                className="flex items-start space-x-4 p-4 border-b last:border-0"
              >
                <div className={`p-2 rounded-full ${colorClass} shrink-0`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{activity.title}</p>
                    <p className="text-muted-foreground">{activity.date}</p>
                  </div>
                  <p className="text-muted-foreground">
                    {activity.description}
                  </p>
                  <div className="flex items-center mt-1">
                    <span className="font-medium">{activity.lead.name}</span>
                    <span className="mx-1 text-muted-foreground">•</span>
                    <span className="text-muted-foreground">{activity.lead.company}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
