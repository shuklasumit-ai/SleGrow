import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Send, Paperclip, X, Users } from 'lucide-react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';

interface EmailComposerProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'reply' | 'forward' | 'compose';
  originalMessage?: {
    id: number;
    subject: string;
    fromEmail: string;
    fromName?: string;
    body: string;
    toEmails: string[];
  };
}

export function EmailComposer({ isOpen, onClose, type, originalMessage }: EmailComposerProps) {
  const [to, setTo] = useState(type === 'reply' ? originalMessage?.fromEmail || '' : '');
  const [cc, setCc] = useState('');
  const [bcc, setBcc] = useState('');
  const [subject, setSubject] = useState(
    type === 'reply' 
      ? `Re: ${originalMessage?.subject || ''}`
      : type === 'forward'
      ? `Fwd: ${originalMessage?.subject || ''}`
      : ''
  );
  const [body, setBody] = useState(
    type === 'reply'
      ? `\n\n--- Original Message ---\nFrom: ${originalMessage?.fromEmail}\nSubject: ${originalMessage?.subject}\n\n${originalMessage?.body}`
      : type === 'forward'
      ? `\n\n--- Forwarded Message ---\nFrom: ${originalMessage?.fromEmail}\nSubject: ${originalMessage?.subject}\n\n${originalMessage?.body}`
      : ''
  );

  // Fetch CRM contacts for dropdown
  const { data: crmContacts = [] } = useQuery({
    queryKey: ['/api/inbox/crm-contacts'],
    enabled: isOpen && type === 'compose',
  });

  const queryClient = useQueryClient();

  const sendEmailMutation = useMutation({
    mutationFn: async (emailData: any) => {
      const response = await fetch('/api/inbox/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(emailData),
      });
      if (!response.ok) throw new Error('Failed to send email');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/inbox/messages'] });
      queryClient.invalidateQueries({ queryKey: ['/api/inbox/unread-count'] });
      onClose();
      resetForm();
    },
  });

  const resetForm = () => {
    setTo('');
    setCc('');
    setBcc('');
    setSubject('');
    setBody('');
  };

  const handleSend = () => {
    const emailData = {
      to: to.split(',').map(email => email.trim()),
      cc: cc ? cc.split(',').map(email => email.trim()) : [],
      bcc: bcc ? bcc.split(',').map(email => email.trim()) : [],
      subject,
      body,
      replyToId: type === 'reply' ? originalMessage?.id : undefined,
      forwardedFromId: type === 'forward' ? originalMessage?.id : undefined,
    };

    sendEmailMutation.mutate(emailData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>
              {type === 'reply' ? 'Reply' : type === 'forward' ? 'Forward' : 'Compose'} Email
            </span>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 flex flex-col space-y-4">
          {/* Email Fields */}
          <div className="space-y-3">
            <div>
              <Label htmlFor="to">To</Label>
              {type === 'compose' && crmContacts ? (
                <div className="flex gap-2 mt-1">
                  <Select onValueChange={(value) => setTo(value)}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Select CRM Contact" />
                    </SelectTrigger>
                    <SelectContent>

                      {Array.isArray(crmContacts) && crmContacts.map((contact: any) => (
                        <SelectItem key={contact.id} value={contact.email}>
                          {contact.name} ({contact.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    placeholder="Or type email manually"
                    className="flex-1"
                  />
                </div>
              ) : (
                <Input
                  id="to"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  placeholder="recipient@example.com"
                  className="mt-1"
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="cc">CC</Label>
                <Input
                  id="cc"
                  value={cc}
                  onChange={(e) => setCc(e.target.value)}
                  placeholder="cc@example.com"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="bcc">BCC</Label>
                <Input
                  id="bcc"
                  value={bcc}
                  onChange={(e) => setBcc(e.target.value)}
                  placeholder="bcc@example.com"
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Email subject"
                className="mt-1"
              />
            </div>
          </div>

          <Separator />

          {/* Email Body */}
          <div className="flex-1 flex flex-col">
            <Label htmlFor="body">Message</Label>
            <Textarea
              id="body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your message..."
              className="flex-1 min-h-[300px] mt-1 resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-4 border-t">
            <Button variant="outline" size="sm">
              <Paperclip className="h-4 w-4 mr-2" />
              Attach Files
            </Button>

            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                onClick={handleSend}
                disabled={!to || !subject || sendEmailMutation.isPending}
                className="bg-brand-blue hover:bg-brand-blue/90"
              >
                <Send className="h-4 w-4 mr-2" />
                {sendEmailMutation.isPending ? 'Sending...' : 'Send'}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}