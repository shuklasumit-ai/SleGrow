import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, Rocket, Settings } from "lucide-react";

export default function FormBuilder() {
  return (
    <AppLayout title="Form Builder">
      <div className="flex items-center justify-center min-h-[70vh]">
        <Card className="w-full max-w-lg text-center">
          <CardHeader className="pb-4">
            <div className="mx-auto mb-4 p-3 bg-blue-50 dark:bg-blue-950 rounded-full w-fit">
              <Rocket className="h-8 w-8 text-blue-600 dark:text-blue-400" />
            </div>
            <CardTitle className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              Webform Templates
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-center space-x-2 text-blue-600 dark:text-blue-400">
              <Clock className="h-5 w-5" />
              <span className="text-lg font-semibold">Launching Soon...</span>
            </div>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              We're working hard to bring you powerful webform templates for collecting leads. 
              This feature will be available in an upcoming release.
            </p>
            <div className="pt-4 flex justify-center space-x-6 text-xs text-gray-500 dark:text-gray-500">
              <div className="flex items-center space-x-1">
                <Settings className="h-3 w-3" />
                <span>Drag & Drop Builder</span>
              </div>
              <div className="flex items-center space-x-1">
                <Settings className="h-3 w-3" />
                <span>Custom Styling</span>
              </div>
              <div className="flex items-center space-x-1">
                <Settings className="h-3 w-3" />
                <span>Lead Integration</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}