/**
 * Email Preview Component
 * Renders HTML email content preview for EMAIL activities
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Eye, Code } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

interface EmailPreviewProps {
  htmlContent: string;
  textContent: string;
  subject: string;
  toEmail: string;
}

export function EmailPreview({ htmlContent, textContent, subject, toEmail }: EmailPreviewProps) {
  const [previewMode, setPreviewMode] = useState<'html' | 'text'>('html');

  if (!htmlContent && !textContent) {
    return null;
  }

  return (
    <Card className="mt-6">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-4 w-4" />
              Email Preview
            </CardTitle>
            <p className="text-sm text-gray-600 mt-1">
              Preview how your email will appear to recipients
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant={previewMode === 'html' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setPreviewMode('html')}
              disabled={!htmlContent}
            >
              HTML
            </Button>
            <Button
              variant={previewMode === 'text' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setPreviewMode('text')}
              disabled={!textContent}
            >
              Text
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Email Headers */}
        <div className="border-b pb-4 mb-4 space-y-2">
          <div className="flex gap-4">
            <span className="font-medium text-sm">To:</span>
            <span className="text-sm text-gray-600">{toEmail || 'recipient@example.com'}</span>
          </div>
          <div className="flex gap-4">
            <span className="font-medium text-sm">Subject:</span>
            <span className="text-sm text-gray-600">{subject || 'No subject'}</span>
          </div>
        </div>

        {/* Email Content Preview */}
        <div className="min-h-[200px]">
          {previewMode === 'html' && htmlContent ? (
            <div className="border rounded-lg p-4 bg-white">
              <div 
                dangerouslySetInnerHTML={{ __html: htmlContent }}
                className="prose prose-sm max-w-none"
              />
            </div>
          ) : previewMode === 'text' && textContent ? (
            <div className="border rounded-lg p-4 bg-gray-50">
              <pre className="whitespace-pre-wrap text-sm font-mono">
                {textContent}
              </pre>
            </div>
          ) : (
            <div className="border rounded-lg p-8 text-center text-gray-500">
              <Code className="h-8 w-8 mx-auto mb-2 text-gray-400" />
              <p>No {previewMode} content available</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}