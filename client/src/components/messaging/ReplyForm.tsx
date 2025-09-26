import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Send, Loader2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface Message {
  id: number;
  subject: string;
  content: string;
  priority: string;
  messageType: string;
  senderId: number;
  sender: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
  recipients: Array<{
    id: number;
    userId: number;
    isRead: boolean;
    readAt: string | null;
  }>;
  replyCount: number;
  createdAt: string;
  isRead: boolean;
  readAt: string | null;
}

interface ReplyFormProps {
  originalMessage: Message;
  onClose: () => void;
  onSuccess: () => void;
}

export function ReplyForm({ originalMessage, onClose, onSuccess }: ReplyFormProps) {
  const [subject, setSubject] = useState(`Re: ${originalMessage.subject}`);
  const [content, setContent] = useState("");
  const [priority, setPriority] = useState("normal");
  const queryClient = useQueryClient();

  const replyMutation = useMutation({
    mutationFn: async (data: { subject: string; content: string; priority: string }) => {
      return await apiRequest(`/api/messages/reply/${originalMessage.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: data.content,
          priority: data.priority
        })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/messages'] });
      queryClient.invalidateQueries({ queryKey: ['/api/messages/unread-count'] });
      onSuccess();
    },
    onError: (error) => {
      console.error('Failed to send reply:', error);
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    replyMutation.mutate({
      subject: subject.trim(), // Only used for display, not sent to backend
      content: content.trim(),
      priority
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 mt-4">
      <div className="space-y-2">
        <Label htmlFor="subject">Subject</Label>
        <Input
          id="subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Reply subject"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="priority">Priority</Label>
        <Select value={priority} onValueChange={setPriority}>
          <SelectTrigger>
            <SelectValue placeholder="Select priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="normal">Normal</SelectItem>
            <SelectItem value="high">High</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="content">Message</Label>
        <Textarea
          id="content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Type your reply..."
          rows={6}
          required
        />
      </div>

      <div className="flex justify-end space-x-2 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={replyMutation.isPending}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={!content.trim() || replyMutation.isPending}
          className="bg-blue-600 hover:bg-blue-700"
        >
          {replyMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Sending...
            </>
          ) : (
            <>
              <Send className="h-4 w-4 mr-2" />
              Send Reply
            </>
          )}
        </Button>
      </div>
    </form>
  );
}