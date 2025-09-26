import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { 
  Send, Paperclip, X, Users, Plus, Trash2, 
  FileText, Bold, Italic, Underline, Link, 
  AlignLeft, AlignCenter, Image, Smile, ChevronDown, AlertTriangle
} from 'lucide-react';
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
    htmlBody?: string;
    toEmails: string[];
    createdAt: string;
  };
}

interface Attachment {
  id: string;
  name: string;
  size: number;
  type: string;
}

interface OriginalAttachment {
  id: number;
  filename: string;
  fileSize: number;
  mimeType: string;
  isInline: boolean;
}

export function EnterpriseEmailComposer({ isOpen, onClose, type, originalMessage }: EmailComposerProps) {
  const [toRecipients, setToRecipients] = useState<string[]>(
    type === 'reply' && originalMessage ? [originalMessage.fromEmail] : []
  );
  const [ccRecipients, setCcRecipients] = useState<string[]>([]);
  const [bccRecipients, setBccRecipients] = useState<string[]>([]);
  const [subject, setSubject] = useState(
    type === 'reply' 
      ? `Re: ${originalMessage?.subject || ''}`
      : type === 'forward'
      ? `Fwd: ${originalMessage?.subject || ''}`
      : ''
  );
  const [body, setBody] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [originalAttachments, setOriginalAttachments] = useState<OriginalAttachment[]>([]);
  const [showCc, setShowCc] = useState(false);
  const [showBcc, setShowBcc] = useState(false);
  const [priority, setPriority] = useState<'low' | 'normal' | 'high'>('normal');
  const [currentRecipientInput, setCurrentRecipientInput] = useState('');
  const [activeRecipientField, setActiveRecipientField] = useState<'to' | 'cc' | 'bcc'>('to');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch original message attachments for forward
  const { data: fetchedOriginalAttachments } = useQuery<OriginalAttachment[]>({
    queryKey: ['/api/inbox/message', originalMessage?.id, 'attachments'],
    enabled: isOpen && type === 'forward' && !!originalMessage?.id,
    queryFn: async () => {
      const response = await fetch(`/api/inbox/message/${originalMessage?.id}/attachments`);
      if (!response.ok) throw new Error('Failed to fetch attachments');
      return response.json();
    },
  });

  // Update original attachments when fetched
  useEffect(() => {
    if (fetchedOriginalAttachments && type === 'forward') {
      setOriginalAttachments(fetchedOriginalAttachments);
    }
  }, [fetchedOriginalAttachments, type]);

  // Initialize dialog content when opened
  useEffect(() => {
    if (!isOpen) return;

    // Initialize recipients based on type
    if (type === 'reply' && originalMessage) {
      setToRecipients([originalMessage.fromEmail]);
    } else {
      setToRecipients([]);
    }
    setCcRecipients([]);
    setBccRecipients([]);
    
    // Initialize subject
    if (type === 'reply' && originalMessage) {
      setSubject(`Re: ${originalMessage.subject || ''}`);
    } else if (type === 'forward' && originalMessage) {
      setSubject(`Fwd: ${originalMessage.subject || ''}`);
    } else {
      setSubject('');
    }
    
    // Initialize body with forward/reply content
    if (type === 'forward' && originalMessage) {
      const date = new Date(originalMessage.createdAt).toLocaleString();
      const fromName = originalMessage.fromName || originalMessage.fromEmail;
      const toList = originalMessage.toEmails.join(', ');
      
      setBody(`\n\n---------- Forwarded message ----------
From: ${fromName} <${originalMessage.fromEmail}>
Date: ${date}
Subject: ${originalMessage.subject}
To: ${toList}

${originalMessage.body}`);
    } else if (type === 'reply' && originalMessage) {
      setBody(`\n\n--- Original Message ---\nFrom: ${originalMessage.fromEmail}\nSubject: ${originalMessage.subject}\n\n${originalMessage.body}`);
    } else {
      setBody('');
    }
    
    setAttachments([]);
    setOriginalAttachments([]);
    setShowCc(false);
    setShowBcc(false);
    setPriority('normal');
  }, [isOpen, type, originalMessage]);

  // Fetch CRM contacts for suggestions
  const { data: crmContacts = [] } = useQuery<Array<{email: string; name: string; type: string}>>({
    queryKey: ['/api/inbox/crm-contacts'],
    enabled: isOpen,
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
    setToRecipients([]);
    setCcRecipients([]);
    setBccRecipients([]);
    setSubject('');
    setBody('');
    setAttachments([]);
    setShowCc(false);
    setShowBcc(false);
    setPriority('normal');
    setCurrentRecipientInput('');
  };

  const addRecipient = (email: string, field: 'to' | 'cc' | 'bcc') => {
    if (!email.trim() || !email.includes('@')) return;
    
    const trimmedEmail = email.trim();
    const currentList = field === 'to' ? toRecipients : field === 'cc' ? ccRecipients : bccRecipients;
    
    if (currentList.includes(trimmedEmail)) return;
    
    if (field === 'to') {
      setToRecipients([...toRecipients, trimmedEmail]);
    } else if (field === 'cc') {
      setCcRecipients([...ccRecipients, trimmedEmail]);
    } else {
      setBccRecipients([...bccRecipients, trimmedEmail]);
    }
    setCurrentRecipientInput('');
  };

  const removeRecipient = (email: string, field: 'to' | 'cc' | 'bcc') => {
    if (field === 'to') {
      setToRecipients(toRecipients.filter(r => r !== email));
    } else if (field === 'cc') {
      setCcRecipients(ccRecipients.filter(r => r !== email));
    } else {
      setBccRecipients(bccRecipients.filter(r => r !== email));
    }
  };

  const handleAttachmentUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      const attachment: Attachment = {
        id: Math.random().toString(36).substr(2, 9),
        name: file.name,
        size: file.size,
        type: file.type,
      };
      setAttachments(prev => [...prev, attachment]);
    });
  };

  const removeAttachment = (attachmentId: string) => {
    setAttachments(attachments.filter(a => a.id !== attachmentId));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleSend = () => {
    if (toRecipients.length === 0 || !subject.trim() || !body.trim()) {
      return;
    }

    sendEmailMutation.mutate({
      to: toRecipients,
      cc: ccRecipients,
      bcc: bccRecipients,
      subject,
      body,
      priority,
      attachments: attachments.map(a => ({ name: a.name, size: a.size, type: a.type })),
    });
  };

  const filteredContacts = crmContacts.filter(contact =>
    contact.email.toLowerCase().includes(currentRecipientInput.toLowerCase()) ||
    contact.name.toLowerCase().includes(currentRecipientInput.toLowerCase())
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[85vh] flex flex-col overflow-hidden">
        <DialogHeader className="pb-4">
          <DialogTitle className="text-xl font-semibold">
            {type === 'compose' ? 'New Message' : type === 'reply' ? 'Reply' : 'Forward'}
          </DialogTitle>
          <DialogDescription>
            {type === 'compose' && 'Compose a new email message'}
            {type === 'reply' && `Reply to ${originalMessage?.fromEmail}`}
            {type === 'forward' && `Forward message: ${originalMessage?.subject}`}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1">
          <div className="flex flex-col space-y-4 p-1">
          {/* Recipients Section */}
          <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
            {/* To Field */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">To</Label>
                <div className="flex gap-2">
                  {!showCc && (
                    <Button variant="ghost" size="sm" onClick={() => setShowCc(true)}>
                      Cc
                    </Button>
                  )}
                  {!showBcc && (
                    <Button variant="ghost" size="sm" onClick={() => setShowBcc(true)}>
                      Bcc
                    </Button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 p-2 border rounded-md min-h-[40px] bg-background">
                {toRecipients.map(email => (
                  <Badge key={email} variant="secondary" className="flex items-center gap-1">
                    {email}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0"
                      onClick={() => removeRecipient(email, 'to')}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))}
                <div className="flex-1 min-w-[200px]">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="ghost" className="h-8 p-0 justify-start text-sm text-muted-foreground font-normal">
                        Add recipient...
                        <ChevronDown className="h-4 w-4 ml-auto" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-80 p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Search contacts..." />
                        <CommandList>
                          <CommandEmpty>No contacts found.</CommandEmpty>
                          <CommandGroup>
                            {filteredContacts.map(contact => (
                              <CommandItem
                                key={`to-${contact.email}`}
                                value={contact.email || ""}
                                onSelect={() => addRecipient(contact.email || "", 'to')}
                              >
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                                  <span>{contact.name}</span>
                                  <span className="text-muted-foreground text-xs">({contact.email})</span>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </div>

            {/* Cc Field */}
            {showCc && (
              <div className="space-y-2">
                <Label className="text-sm font-medium">Cc</Label>
                <div className="flex flex-wrap gap-2 p-2 border rounded-md min-h-[40px] bg-background">
                  {ccRecipients.map(email => (
                    <Badge key={email} variant="secondary" className="flex items-center gap-1">
                      {email}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-4 w-4 p-0"
                        onClick={() => removeRecipient(email, 'cc')}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </Badge>
                  ))}
                  <div className="flex-1 min-w-[200px]">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="ghost" className="h-8 p-0 justify-start text-sm text-muted-foreground font-normal">
                          Add Cc...
                          <ChevronDown className="h-4 w-4 ml-auto" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-80 p-0" align="start">
                        <Command>
                          <CommandInput placeholder="Search contacts..." />
                          <CommandList>
                            <CommandEmpty>No contacts found.</CommandEmpty>
                            <CommandGroup>
                              {filteredContacts.map(contact => (
                                <CommandItem
                                  key={`cc-${contact.email}`}
                                  value={contact.email || ""}
                                  onSelect={() => addRecipient(contact.email || "", 'cc')}
                                >
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-orange-500" />
                                    <span>{contact.name}</span>
                                    <span className="text-muted-foreground text-xs">({contact.email})</span>
                                  </div>
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              </div>
            )}

            {/* Bcc Field */}
            {showBcc && (
              <div className="space-y-2">
                <Label className="text-sm font-medium">Bcc</Label>
                <div className="flex flex-wrap gap-2 p-2 border rounded-md min-h-[40px] bg-background">
                  {bccRecipients.map(email => (
                    <Badge key={email} variant="secondary" className="flex items-center gap-1">
                      {email}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-4 w-4 p-0"
                        onClick={() => removeRecipient(email, 'bcc')}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </Badge>
                  ))}
                  <div className="flex-1 min-w-[200px]">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="ghost" className="h-8 p-0 justify-start text-sm text-muted-foreground font-normal">
                          Add Bcc...
                          <ChevronDown className="h-4 w-4 ml-auto" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-80 p-0" align="start">
                        <Command>
                          <CommandInput placeholder="Search contacts..." />
                          <CommandList>
                            <CommandEmpty>No contacts found.</CommandEmpty>
                            <CommandGroup>
                              {filteredContacts.map(contact => (
                                <CommandItem
                                  key={`bcc-${contact.email}`}
                                  value={contact.email || ""}
                                  onSelect={() => addRecipient(contact.email || "", 'bcc')}
                                >
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-gray-500" />
                                    <span>{contact.name}</span>
                                    <span className="text-muted-foreground text-xs">({contact.email})</span>
                                  </div>
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Subject and Priority */}
          <div className="flex gap-4">
            <div className="flex-1">
              <Label className="text-sm font-medium">Subject</Label>
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Enter subject..."
                className="mt-1"
              />
            </div>
            <div className="w-32">
              <Label className="text-sm font-medium">Priority</Label>
              <Select value={priority} onValueChange={(value: 'low' | 'normal' | 'high') => setPriority(value)}>
                <SelectTrigger className="mt-1">
                  <SelectValue>
                    {priority === 'high' && (
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                        <span>High</span>
                      </div>
                    )}
                    {priority !== 'high' && <span>Normal</span>}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="high">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-red-500" />
                      <span>High</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Formatting Toolbar */}
          <div className="flex items-center gap-1 p-2 border rounded-md bg-muted/30">
            <Button variant="ghost" size="sm">
              <Bold className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm">
              <Italic className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm">
              <Underline className="h-4 w-4" />
            </Button>
            <Separator orientation="vertical" className="h-6 mx-1" />
            <Button variant="ghost" size="sm">
              <AlignLeft className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm">
              <AlignCenter className="h-4 w-4" />
            </Button>
            <Separator orientation="vertical" className="h-6 mx-1" />
            <Button variant="ghost" size="sm">
              <Link className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm">
              <Image className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm">
              <Smile className="h-4 w-4" />
            </Button>
          </div>

          {/* Message Body */}
          <div className="flex-1 flex flex-col">
            <Label className="text-sm font-medium mb-2">Message</Label>
            <ScrollArea className="flex-1 border rounded-md">
              <Textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={type === 'forward' ? "Add your message above the forwarded content..." : "Write your message..."}
                className="min-h-[300px] border-0 resize-none focus-visible:ring-0 font-mono text-sm"
              />
            </ScrollArea>
          </div>

          {/* New Attachments */}
          {attachments.length > 0 && (
            <div className="space-y-2">
              <Label className="text-sm font-medium">New Attachments</Label>
              <div className="space-y-2 max-h-24 overflow-y-auto">
                {attachments.map(attachment => (
                  <div key={attachment.id} className="flex items-center justify-between p-2 border rounded bg-muted/30">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">{attachment.name}</span>
                      <span className="text-xs text-muted-foreground">({formatFileSize(attachment.size)})</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeAttachment(attachment.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Original Attachments (for forward) */}
          {type === 'forward' && originalAttachments.length > 0 && (
            <div className="space-y-2">
              <Label className="text-sm font-medium">Original Attachments</Label>
              <div className="space-y-2 max-h-24 overflow-y-auto">
                {originalAttachments.map(attachment => (
                  <div key={attachment.id} className="flex items-center justify-between p-2 border rounded bg-blue-50">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-medium">{attachment.filename}</span>
                      <span className="text-xs text-muted-foreground">({formatFileSize(attachment.fileSize)})</span>
                      <Badge className="bg-blue-100 text-blue-800 text-xs">Original</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          </div>
        </ScrollArea>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-4 border-t">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleAttachmentUpload}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Paperclip className="h-4 w-4 mr-2" />
              Attach
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              onClick={handleSend}
              disabled={sendEmailMutation.isPending || toRecipients.length === 0 || !subject.trim() || !body.trim()}
            >
              <Send className="h-4 w-4 mr-2" />
              {sendEmailMutation.isPending ? 'Sending...' : 'Send'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}