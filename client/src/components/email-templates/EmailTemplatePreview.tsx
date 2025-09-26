import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Globe, Lock } from "lucide-react";

interface EmailTemplatePreviewProps {
  template: any;
}

export default function EmailTemplatePreview({ template }: EmailTemplatePreviewProps) {
  const [activeTab, setActiveTab] = useState("html");

  return (
    <div className="space-y-6">
      {/* Template Info */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle>{template.name}</CardTitle>
              <CardDescription>Subject: {template.subject}</CardDescription>
            </div>
            <div className="flex gap-2">
              {template.isPublic ? (
                <Badge variant="default">
                  <Globe className="w-3 h-3 mr-1" />
                  Public
                </Badge>
              ) : (
                <Badge variant="secondary">
                  <Lock className="w-3 h-3 mr-1" />
                  Private
                </Badge>
              )}
              {template.categoryName && (
                <Badge variant="outline">{template.categoryName}</Badge>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <strong>Created:</strong> {new Date(template.createdAt).toLocaleDateString()}
            </div>
            <div>
              <strong>Last Modified:</strong> {new Date(template.updatedAt).toLocaleDateString()}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Content Preview */}
      <Card>
        <CardHeader>
          <CardTitle>Content Preview</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="html">HTML Preview</TabsTrigger>
              {template.textContent && (
                <TabsTrigger value="text">Plain Text</TabsTrigger>
              )}
              <TabsTrigger value="source">HTML Source</TabsTrigger>
            </TabsList>

            <TabsContent value="html" className="mt-4">
              <div className="border rounded-lg p-4 bg-white min-h-[400px]">
                <div
                  dangerouslySetInnerHTML={{ __html: template.htmlContent }}
                  className="prose max-w-none"
                />
              </div>
            </TabsContent>

            {template.textContent && (
              <TabsContent value="text" className="mt-4">
                <div className="border rounded-lg p-4 bg-gray-50 min-h-[400px]">
                  <pre className="whitespace-pre-wrap font-mono text-sm">
                    {template.textContent}
                  </pre>
                </div>
              </TabsContent>
            )}

            <TabsContent value="source" className="mt-4">
              <div className="border rounded-lg p-4 bg-gray-50 min-h-[400px]">
                <pre className="whitespace-pre-wrap font-mono text-sm overflow-auto">
                  {template.htmlContent}
                </pre>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Available Fields */}
      {template.availableFields && Object.keys(template.availableFields).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Dynamic Fields Used</CardTitle>
            <CardDescription>
              The following dynamic fields are available in this template
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(template.availableFields).map(([entity, fields]: [string, any]) => 
                fields && fields.length > 0 && (
                  <div key={entity} className="space-y-2">
                    <h4 className="font-medium capitalize">{entity} Fields</h4>
                    <div className="flex flex-wrap gap-2">
                      {fields.map((field: string) => (
                        <Badge key={field} variant="outline" className="text-xs">
                          {`{{${entity}.${field}}}`}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}