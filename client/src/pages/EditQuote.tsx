import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, AlertCircle, Clock } from "lucide-react";
import { SimpleQuoteForm } from "@/components/quotes/SimpleQuoteForm";

export default function EditQuote() {
  const { id } = useParams<{ id: string }>();
  const quoteId = parseInt(id || '0');

  // Fetch quote data for editing
  const { data: quote, isLoading } = useQuery({
    queryKey: ['/api/quotes', quoteId, 'complete'],
    queryFn: async () => {
      const response = await fetch(`/api/quotes/${quoteId}/complete`);
      if (!response.ok) throw new Error('Failed to fetch quote');
      return response.json();
    },
    enabled: !!quoteId,
  });

  if (isLoading) {
    return (
      <AppLayout title="Edit Quote">
        <div className="flex items-center justify-center p-8">
          <div className="text-center">
            <Clock className="h-8 w-8 animate-spin mx-auto mb-2 text-muted-foreground" />
            <p className="text-muted-foreground">Loading quote...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!quote) {
    return (
      <AppLayout title="Quote Not Found">
        <div className="flex items-center justify-center p-8">
          <div className="text-center">
            <AlertCircle className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-muted-foreground">Quote not found</p>
            <Button asChild className="mt-4">
              <Link to="/quotes">Back to Quotes</Link>
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title={`Edit Quote ${quote.quoteNumber}`}>
      <div className="flex flex-col space-y-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0">
          <div className="flex items-center space-x-4">
            <Button variant="outline" size="sm" asChild>
              <Link to={`/quotes/${quote.id}`}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Quote
              </Link>
            </Button>
            <div>
              <h1 className="text-2xl font-bold">Edit Quote</h1>
              <p className="text-muted-foreground">{quote.quoteNumber}</p>
            </div>
          </div>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>Quote Details</CardTitle>
          </CardHeader>
          <CardContent>
            <SimpleQuoteForm
              initialData={quote}
              isEditing={true}
              quoteId={quote.id}
            />
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}