import { useState } from 'react';
import { Mail, Archive, Trash2, Reply, ReplyAll, Forward, Star, Calendar, Clock, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import { formatDistanceToNow, format } from 'date-fns';

interface EmailMessage {
  id: number;
  subject: string;
  body?: string;
  htmlBody?: string;
  fromEmail: string;
  fromName?: string;
  toEmails: string[];
  ccEmails?: string[];
  bccEmails?: string[];
  direction: 'sent' | 'received';
  status: 'unread' | 'read' | 'archived' | 'deleted';
  priority: 'low' | 'normal' | 'high';
  sentAt?: string;
  readAt?: string;
  createdAt: string;
  attachments?: any[];
}

interface EmailMessageDetailProps {
  message: EmailMessage;
  onArchive: () => void;
  onDelete: () => void;
  onReply: () => void;
}

export function EmailMessageDetail({ message, onArchive, onDelete, onReply }: EmailMessageDetailProps) {
  const [showHtml, setShowHtml] = useState(true);
  const [showRawContent, setShowRawContent] = useState(false);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      case 'low': return 'bg-gray-100 text-gray-800 border-gray-200';
      default: return 'bg-blue-100 text-blue-800 border-blue-200';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'unread': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'read': return 'bg-green-100 text-green-800 border-green-200';
      case 'archived': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const renderEmailContent = () => {
    if (showRawContent) {
      return (
        <div className="bg-gray-50 p-4 rounded-lg">
          <pre className="text-sm text-gray-700 whitespace-pre-wrap font-mono">
            {message.body || 'No content available'}
          </pre>
        </div>
      );
    }

    if (showHtml && message.htmlBody) {
      return (
        <div className="prose prose-sm max-w-none">
          <div
            className="email-html-content"
            dangerouslySetInnerHTML={{ 
              __html: sanitizeHtmlContent(message.htmlBody) 
            }}
            style={{
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              lineHeight: '1.6',
              color: '#374151'
            }}
          />
        </div>
      );
    }

    return (
      <div className="prose prose-sm max-w-none">
        <div className="text-gray-800 leading-relaxed">
          {formatEmailThreadContent(message.body || 'No content available')}
        </div>
      </div>
    );
  };

  const formatEmailThreadContent = (content: string) => {
    // Split content by thread separators
    const parts = content.split('---THREAD_SEPARATOR---');
    console.log('Thread parts found:', parts.length);
    console.log('Original content contains separators:', content.includes('---THREAD_SEPARATOR---'));
    
    // If no separators found, just display the content normally
    if (parts.length === 1) {
      return (
        <div className="whitespace-pre-wrap">
          {content}
        </div>
      );
    }
    
    return (
      <div>
        {parts.map((part, index) => {
          const trimmedPart = part.trim();
          if (!trimmedPart) return null;
          
          // Check if this part contains email headers (From:, Date:, To:, Subject:)
          const hasEmailHeaders = /From: [^\n]+\nDate: [^\n]+\nTo: [^\n]+/i.test(trimmedPart);
          console.log(`Part ${index}: hasHeaders=${hasEmailHeaders}, length=${trimmedPart.length}`);
          
          if (index === 0) {
            // First part (current email) - no separator
            return (
              <div key={index} className="whitespace-pre-wrap">
                {trimmedPart}
              </div>
            );
          } else {
            // Subsequent email in thread - add separator and special formatting
            return (
              <div key={index} className="mt-6 pt-4 border-t-2 border-gray-300">
                <div className="text-gray-600 text-sm bg-gray-50 p-3 rounded-md mb-3">
                  <div className="font-medium text-gray-700 mb-1">📧 Previous Email in Thread</div>
                  {hasEmailHeaders ? formatEmailHeaders(trimmedPart) : <div className="text-xs">Email headers not detected</div>}
                </div>
                <div className="whitespace-pre-wrap text-gray-700">
                  {hasEmailHeaders ? getEmailBody(trimmedPart) : trimmedPart}
                </div>
              </div>
            );
          }
        }).filter(Boolean)}
      </div>
    );
  };

  const formatEmailHeaders = (content: string) => {
    const lines = content.split('\n');
    const headers = [];
    
    for (const line of lines) {
      if (line.startsWith('From:') || line.startsWith('Date:') || 
          line.startsWith('To:') || line.startsWith('Subject:')) {
        headers.push(line);
      } else if (headers.length > 0 && !line.startsWith('Cc:')) {
        // Stop when we hit content after headers
        break;
      } else if (line.startsWith('Cc:')) {
        headers.push(line);
      }
    }
    
    return (
      <div className="space-y-1">
        {headers.map((header, i) => (
          <div key={i} className="text-xs">
            <span className="font-medium">{header.split(':')[0]}:</span>
            <span className="ml-1">{header.split(':').slice(1).join(':').trim()}</span>
          </div>
        ))}
      </div>
    );
  };

  const getEmailBody = (content: string) => {
    const lines = content.split('\n');
    let bodyStart = 0;
    
    // Find where headers end and body starts
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.startsWith('From:') || line.startsWith('Date:') || 
          line.startsWith('To:') || line.startsWith('Subject:') || 
          line.startsWith('Cc:')) {
        continue;
      } else if (line.trim() === '') {
        bodyStart = i + 1;
        break;
      } else {
        bodyStart = i;
        break;
      }
    }
    
    return lines.slice(bodyStart).join('\n').trim();
  };

  const sanitizeHtmlContent = (html: string): string => {
    // Basic HTML sanitization - remove dangerous elements but preserve formatting
    let clean = html;
    
    // Remove script and style tags
    clean = clean.replace(/<script[^>]*>.*?<\/script>/gi, '');
    clean = clean.replace(/<style[^>]*>.*?<\/style>/gi, '');
    
    // Remove potentially dangerous attributes
    clean = clean.replace(/javascript:/gi, '');
    clean = clean.replace(/on\w+\s*=/gi, '');
    
    // Decode common HTML entities that might be double-encoded
    clean = clean.replace(/=3D/g, '=');
    clean = clean.replace(/&quot;/g, '"');
    clean = clean.replace(/&amp;/g, '&');
    clean = clean.replace(/&lt;/g, '<');
    clean = clean.replace(/&gt;/g, '>');
    
    return clean;
  };

  return (
    <div className="h-full flex flex-col">
      {/* Email Header */}
      <div className="border-b bg-white p-6 space-y-4">
        {/* Action Buttons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onReply}>
              <Reply className="h-4 w-4 mr-1" />
              Reply
            </Button>
            <Button variant="outline" size="sm">
              <ReplyAll className="h-4 w-4 mr-1" />
              Reply All
            </Button>
            <Button variant="outline" size="sm">
              <Forward className="h-4 w-4 mr-1" />
              Forward
            </Button>
          </div>
          
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onArchive}>
              <Archive className="h-4 w-4 mr-1" />
              Archive
            </Button>
            <Button variant="outline" size="sm" onClick={onDelete}>
              <Trash2 className="h-4 w-4 mr-1" />
              Delete
            </Button>
          </div>
        </div>

        {/* Email Subject - Prominently Displayed */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Mail className="h-5 w-5 text-brand-blue" />
            <h1 className="text-xl font-semibold text-gray-900 flex-1">
              {message.subject || '(No Subject)'}
            </h1>
            <div className="flex items-center gap-2">
              <Badge className={getPriorityColor(message.priority)} variant="outline">
                {message.priority}
              </Badge>
              <Badge className={getStatusColor(message.status)} variant="outline">
                {message.status}
              </Badge>
            </div>
          </div>
        </div>

        {/* Email Metadata */}
        <div className="bg-gray-50 p-4 rounded-lg space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <User className="h-4 w-4 text-gray-500" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-gray-900">
                  {message.direction === 'sent' ? 'To:' : 'From:'}
                </div>
                <div className="text-sm text-gray-600 truncate">
                  {message.direction === 'sent' 
                    ? message.toEmails.join(', ') 
                    : (message.fromName || message.fromEmail)
                  }
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <Clock className="h-4 w-4 text-gray-500" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-gray-900">
                  {message.direction === 'sent' ? 'Sent:' : 'Received:'}
                </div>
                <div className="text-sm text-gray-600">
                  {format(new Date(message.sentAt || message.createdAt), 'PPp')}
                </div>
              </div>
            </div>
          </div>

          {(message.ccEmails && message.ccEmails.length > 0) && (
            <div className="flex items-start gap-3 pt-2 border-t">
              <div className="text-sm font-medium text-gray-900 min-w-[3rem]">CC:</div>
              <div className="text-sm text-gray-600">
                {message.ccEmails.join(', ')}
              </div>
            </div>
          )}
        </div>

        {/* Content View Options */}
        {(message.htmlBody || message.body) && (
          <div className="flex items-center gap-6 pt-2">
            {message.htmlBody && (
              <div className="flex items-center gap-2">
                <Switch
                  checked={showHtml}
                  onCheckedChange={setShowHtml}
                  id="html-view"
                />
                <label htmlFor="html-view" className="text-sm text-gray-600">
                  HTML View
                </label>
              </div>
            )}
            
            <div className="flex items-center gap-2">
              <Switch
                checked={showRawContent}
                onCheckedChange={setShowRawContent}
                id="raw-view"
              />
              <label htmlFor="raw-view" className="text-sm text-gray-600">
                Raw Content
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Email Body - Clearly Separated */}
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="p-6">
            <div className="bg-white border rounded-lg p-6">
              <div className="mb-4 pb-4 border-b">
                <h2 className="text-lg font-medium text-gray-900 mb-2">Message Content</h2>
                <div className="text-sm text-gray-500">
                  {showRawContent ? 'Raw text content' : 
                   showHtml && message.htmlBody ? 'HTML formatted content' : 
                   'Plain text content'}
                </div>
              </div>
              
              {renderEmailContent()}
            </div>

            {/* Attachments */}
            {message.attachments && message.attachments.length > 0 && (
              <Card className="mt-6">
                <CardHeader>
                  <h3 className="text-lg font-medium">Attachments ({message.attachments.length})</h3>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {message.attachments.map((attachment, index) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 bg-gray-100 rounded-lg flex items-center justify-center">
                            <Calendar className="h-4 w-4 text-gray-600" />
                          </div>
                          <div>
                            <div className="text-sm font-medium">{attachment.filename}</div>
                            <div className="text-xs text-gray-500">{attachment.size}</div>
                          </div>
                        </div>
                        <Button variant="outline" size="sm">
                          Download
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}