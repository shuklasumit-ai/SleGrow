import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { AlertCircle, Mail, Clock, Paperclip, Eye, X } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ObjectUploader } from '../ObjectUploader';
import { apiRequest } from '@/lib/queryClient';

interface EmailActivityComposerProps {
  initialData?: any;
  onFieldChange: (fieldId: string, value: any) => void;
  fieldValues: any;
}

export default function EmailActivityComposer({ initialData, onFieldChange, fieldValues }: EmailActivityComposerProps) {
  const [useTemplate, setUseTemplate] = useState(fieldValues?.use_template || false);
  const [emailType, setEmailType] = useState(fieldValues?.email_type || 'HTML Email');
  const [scheduleEmail, setScheduleEmail] = useState(fieldValues?.schedule_send || false);
  const [selectedTemplate, setSelectedTemplate] = useState(fieldValues?.email_template_id || '');
  const [attachments, setAttachments] = useState<Array<{id: string, name: string, url: string}>>(
    fieldValues?.attachments || []
  );

  // Fetch email templates
  const { data: emailTemplates = [] } = useQuery<any[]>({
    queryKey: ['/api/email-templates'],
    enabled: useTemplate,
  });

  // Fetch selected template details
  const { data: templateDetails } = useQuery<any>({
    queryKey: ['/api/email-templates', selectedTemplate],
    enabled: useTemplate && !!selectedTemplate,
  });

  // Update template content when template is selected
  useEffect(() => {
    if (templateDetails && useTemplate) {
      if (emailType === 'HTML Email' && templateDetails.htmlContent) {
        onFieldChange('html_content', templateDetails.htmlContent);
        onFieldChange('content', templateDetails.textContent || '');
      } else {
        onFieldChange('content', templateDetails.textContent || templateDetails.htmlContent || '');
      }
      if (templateDetails.subject) {
        onFieldChange('subject', templateDetails.subject);
      }
    }
  }, [templateDetails, useTemplate, emailType, onFieldChange]);

  const handleTemplateToggle = (checked: boolean) => {
    setUseTemplate(checked);
    onFieldChange('use_template', checked);
    if (!checked) {
      setSelectedTemplate('');
      onFieldChange('email_template_id', '');
    }
  };

  const handleEmailTypeChange = (value: string) => {
    setEmailType(value);
    onFieldChange('email_type', value);
  };

  const handleScheduleToggle = (checked: boolean) => {
    setScheduleEmail(checked);
    onFieldChange('schedule_send', checked);
  };

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplate(templateId);
    onFieldChange('email_template_id', templateId);
  };

  const validateEmails = (emailString: string) => {
    if (!emailString.trim()) return [];
    const emails = emailString.split(',').map(email => email.trim()).filter(email => email);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emails.filter(email => emailRegex.test(email));
  };

  const ccEmails = validateEmails(fieldValues?.cc_recipients || '');
  const bccEmails = validateEmails(fieldValues?.bcc_recipients || '');
  const totalRecipients = 1 + ccEmails.length + bccEmails.length;

  return (
    <div className="space-y-6">
      {/* Email Configuration */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Mail className="h-5 w-5 text-blue-600" />
            Email Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Email Type Selection */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="email_type">Email Type</Label>
              <Select value={emailType} onValueChange={handleEmailTypeChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Text Email">Text Email</SelectItem>
                  <SelectItem value="HTML Email">HTML Email</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Select 
                value={fieldValues?.priority || 'Normal'} 
                onValueChange={(value) => onFieldChange('priority', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Low">Low</SelectItem>
                  <SelectItem value="Normal">Normal</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Template Usage */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Switch
                id="use_template"
                checked={useTemplate}
                onCheckedChange={handleTemplateToggle}
              />
              <Label htmlFor="use_template" className="text-sm font-medium">
                Use Email Template
              </Label>
            </div>

            {useTemplate && (
              <div className="space-y-2">
                <Label htmlFor="email_template_id">Select Template</Label>
                <Select value={selectedTemplate} onValueChange={handleTemplateSelect}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose an email template..." />
                  </SelectTrigger>
                  <SelectContent>
                    {emailTemplates.map((template) => (
                      <SelectItem key={template.id} value={template.id.toString()}>
                        <div className="flex items-center justify-between w-full">
                          <span>{template.name}</span>
                          {template.isPublic ? (
                            <Badge variant="secondary" className="ml-2">Public</Badge>
                          ) : (
                            <Badge variant="outline" className="ml-2">Private</Badge>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                {selectedTemplate && templateDetails && (
                  <Alert>
                    <Eye className="h-4 w-4" />
                    <AlertDescription>
                      Template Preview: "{templateDetails.subject}" - {templateDetails.htmlContent ? 'HTML' : 'Text'} format
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Recipients */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Mail className="h-5 w-5 text-green-600" />
            Recipients ({totalRecipients})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="recipient">To (Primary Recipient) *</Label>
            <Input
              id="recipient"
              type="email"
              placeholder="recipient@example.com"
              value={fieldValues?.recipient || ''}
              onChange={(e) => onFieldChange('recipient', e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cc_recipients">CC Recipients</Label>
            <Textarea
              id="cc_recipients"
              placeholder="cc1@example.com, cc2@example.com"
              value={fieldValues?.cc_recipients || ''}
              onChange={(e) => onFieldChange('cc_recipients', e.target.value)}
              rows={2}
            />
            <p className="text-xs text-muted-foreground">
              Comma-separated list of CC email addresses {ccEmails.length > 0 && `(${ccEmails.length} valid)`}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="bcc_recipients">BCC Recipients</Label>
            <Textarea
              id="bcc_recipients"
              placeholder="bcc1@example.com, bcc2@example.com"
              value={fieldValues?.bcc_recipients || ''}
              onChange={(e) => onFieldChange('bcc_recipients', e.target.value)}
              rows={2}
            />
            <p className="text-xs text-muted-foreground">
              Comma-separated list of BCC email addresses {bccEmails.length > 0 && `(${bccEmails.length} valid)`}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Email Content */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Mail className="h-5 w-5 text-purple-600" />
            Email Content
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="subject">Subject *</Label>
            <Input
              id="subject"
              placeholder="Enter email subject"
              value={fieldValues?.subject || ''}
              onChange={(e) => onFieldChange('subject', e.target.value)}
              required
            />
          </div>

          {emailType === 'Text Email' ? (
            <div className="space-y-2">
              <Label htmlFor="content">Email Content *</Label>
              <Textarea
                id="content"
                placeholder="Enter your email content here..."
                value={fieldValues?.content || ''}
                onChange={(e) => onFieldChange('content', e.target.value)}
                rows={8}
                required
              />
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="html_content">HTML Content *</Label>
                <Textarea
                  id="html_content"
                  placeholder="Enter HTML email content..."
                  value={fieldValues?.html_content || ''}
                  onChange={(e) => onFieldChange('html_content', e.target.value)}
                  rows={10}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  You can use HTML tags for rich formatting
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="content">Plain Text Alternative</Label>
                <Textarea
                  id="content"
                  placeholder="Plain text version (optional but recommended)"
                  value={fieldValues?.content || ''}
                  onChange={(e) => onFieldChange('content', e.target.value)}
                  rows={4}
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Advanced Options */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Clock className="h-5 w-5 text-orange-600" />
            Advanced Options
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="schedule_send"
                checked={scheduleEmail}
                onCheckedChange={handleScheduleToggle}
              />
              <Label htmlFor="schedule_send" className="text-sm font-medium">
                Schedule Email
              </Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="request_read_receipt"
                checked={fieldValues?.request_read_receipt || false}
                onCheckedChange={(checked) => onFieldChange('request_read_receipt', checked)}
              />
              <Label htmlFor="request_read_receipt" className="text-sm font-medium">
                Request Read Receipt
              </Label>
            </div>
          </div>

          {scheduleEmail && (
            <div className="space-y-2">
              <Label htmlFor="scheduled_time">Schedule Time</Label>
              <Input
                id="scheduled_time"
                type="datetime-local"
                value={fieldValues?.scheduled_time || ''}
                onChange={(e) => onFieldChange('scheduled_time', e.target.value)}
              />
            </div>
          )}

          {/* File Attachments */}
          <div className="space-y-4">
            <Label className="flex items-center gap-2 text-lg font-semibold text-blue-600">
              <Paperclip className="h-5 w-5" />
              📎 ENHANCED FILE ATTACHMENTS - NEW VERSION
            </Label>
            
            <ObjectUploader
              maxNumberOfFiles={5}
              maxFileSize={25 * 1024 * 1024} // 25MB
              onGetUploadParameters={async () => {
                const response = await apiRequest('/api/objects/upload', {
                  method: 'POST',
                });
                return {
                  method: 'PUT' as const,
                  url: response.uploadURL,
                };
              }}
              onComplete={(result) => {
                if (result.successful && result.successful.length > 0) {
                  const newAttachments = result.successful.map((upload: any) => ({
                    id: Math.random().toString(36).substr(2, 9),
                    name: upload.name,
                    url: upload.uploadURL,
                  }));
                  const updatedAttachments = [...attachments, ...newAttachments];
                  setAttachments(updatedAttachments);
                  onFieldChange('attachments', updatedAttachments);
                }
              }}
              buttonClassName="w-full"
            >
              <div className="flex items-center gap-2">
                <Paperclip className="h-4 w-4" />
                <span>Add Files</span>
              </div>
            </ObjectUploader>

            {attachments.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  {attachments.length} file{attachments.length !== 1 ? 's' : ''} attached
                </p>
                <div className="space-y-1">
                  {attachments.map((attachment) => (
                    <div key={attachment.id} className="flex items-center justify-between p-2 bg-muted rounded-md">
                      <div className="flex items-center gap-2">
                        <Paperclip className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{attachment.name}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const updatedAttachments = attachments.filter(a => a.id !== attachment.id);
                          setAttachments(updatedAttachments);
                          onFieldChange('attachments', updatedAttachments);
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Email Summary */}
      <Card className="bg-blue-50 dark:bg-blue-950">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg text-blue-700 dark:text-blue-300">Email Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium">Type:</span> {emailType}
            </div>
            <div>
              <span className="font-medium">Priority:</span> {fieldValues?.priority || 'Normal'}
            </div>
            <div>
              <span className="font-medium">Total Recipients:</span> {totalRecipients}
            </div>
            <div>
              <span className="font-medium">Template:</span> {useTemplate ? 'Yes' : 'No'}
            </div>
            <div>
              <span className="font-medium">Attachments:</span> {attachments.length}
            </div>
            <div>
              <span className="font-medium">Scheduled:</span> {scheduleEmail ? 'Yes' : 'No'}
            </div>
          </div>
          
          {scheduleEmail && fieldValues?.scheduled_time && (
            <Alert>
              <Clock className="h-4 w-4" />
              <AlertDescription>
                Scheduled for: {new Date(fieldValues.scheduled_time).toLocaleString()}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}