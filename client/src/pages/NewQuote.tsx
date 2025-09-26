
import { useLocation, Link } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ArrowLeft, FileText, Info, CheckCircle, AlertCircle, Clock } from "lucide-react";
import { QuoteBuilder } from "@/components/quotes/QuoteBuilder";
import { useState } from "react";

export default function NewQuote() {
  const location = useLocation();
  const [quoteProgress, setQuoteProgress] = useState(20); // Track completion progress
  
  // Get lead info from location state if available
  const leadInfo = location.state || {};

  const handleProgressUpdate = (progress: number) => {
    setQuoteProgress(progress);
  };

  return (
    <AppLayout title="New Quote">
      <div className="flex flex-col space-y-6">
        {/* Professional Header Section */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 rounded-lg p-6 border">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start space-y-4 sm:space-y-0">
            <div className="flex items-start space-x-4">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <FileText className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <div className="flex items-center space-x-3 mb-2">
                  <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Create New Quote</h1>
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                    Draft
                  </Badge>
                </div>
                {leadInfo.leadName && (
                  <p className="text-gray-600 dark:text-gray-400 flex items-center space-x-2">
                    <span>for</span>
                    <Badge variant="secondary" className="font-medium">
                      {leadInfo.leadName}
                    </Badge>
                  </p>
                )}
                <div className="flex items-center space-x-4 mt-3">
                  <div className="flex items-center space-x-2">
                    <Clock className="h-4 w-4 text-gray-500" />
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      Started {new Date().toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Progress: {quoteProgress}%
                    </span>
                    <Progress value={quoteProgress} className="w-24" />
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Button variant="outline" size="sm" asChild>
                <Link to="/quotes">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Quotes
                </Link>
              </Button>
            </div>
          </div>
        </div>

        {/* Help and Guidelines Section */}
        <div className="space-y-6">
          {/* First Row - Quote Creation Guidelines (Full Width) */}
          <Alert className="border-blue-200 bg-blue-50 dark:bg-blue-950/20">
            <Info className="h-4 w-4 text-blue-600" />
            <AlertTitle className="text-blue-800 dark:text-blue-200">Quote Creation Guidelines</AlertTitle>
            <AlertDescription className="text-blue-700 dark:text-blue-300">
              <ul className="mt-2 space-y-1 text-sm">
                <li>• Select a lead to inherit account currency and contact information</li>
                <li>• Add products with appropriate pricing and quantities</li>
                <li>• Apply volume discounts and tiered pricing where applicable</li>
                <li>• Include relevant taxes and fees based on customer location</li>
                <li>• Preview the quote before sending to ensure professional formatting</li>
              </ul>
            </AlertDescription>
          </Alert>
          
          {/* Second Row - Best Practices and Important Notes (Two Columns) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="border-green-200 bg-green-50 dark:bg-green-950/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-green-800 dark:text-green-200 flex items-center">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Best Practices
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-green-700 dark:text-green-300 space-y-2">
                <p>✓ Use clear, descriptive product names</p>
                <p>✓ Include detailed line item descriptions</p>
                <p>✓ Set realistic delivery timeframes</p>
                <p>✓ Apply consistent discount policies</p>
              </CardContent>
            </Card>
            
            <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-amber-800 dark:text-amber-200 flex items-center">
                  <AlertCircle className="h-4 w-4 mr-2" />
                  Important Notes
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-amber-700 dark:text-amber-300 space-y-2">
                <p>• Prices shown in account currency</p>
                <p>• Manual pricing may require approval</p>
                <p>• Quote validity period is mandatory</p>
                <p>• All fees are calculated automatically</p>
              </CardContent>
            </Card>
          </div>
        </div>
        
        {/* Quote Builder Component */}
        <QuoteBuilder
          initialData={leadInfo}
          isEditing={false}
          onProgressUpdate={handleProgressUpdate}
        />
      </div>
    </AppLayout>
  );
}
