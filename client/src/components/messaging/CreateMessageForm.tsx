import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { MessageCircle, Users, Search } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

const createMessageSchema = z.object({
  recipientIds: z.array(z.number()).min(1, "At least one recipient is required"),
  subject: z.string().min(1, "Subject is required"),
  content: z.string().min(1, "Content is required"),
  priority: z.enum(["low", "normal", "high"]).default("normal"),
  messageType: z.enum(["direct", "group"]).default("direct")
});

type CreateMessageData = z.infer<typeof createMessageSchema>;

interface CreateMessageFormProps {
  onClose?: () => void;
}

export function CreateMessageForm({ onClose }: CreateMessageFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [userSearch, setUserSearch] = useState("");

  const form = useForm<CreateMessageData>({
    resolver: zodResolver(createMessageSchema),
    defaultValues: {
      recipientIds: [],
      subject: "",
      content: "",
      priority: "normal",
      messageType: "direct"
    }
  });

  // Get list of users for messaging
  const { data: users = [], isError: usersError, isLoading: usersLoading } = useQuery({
    queryKey: ['/api/messages/users', userSearch],
    queryFn: async () => {
      const params = userSearch ? `?search=${encodeURIComponent(userSearch)}` : '';
      const response = await fetch(`/api/messages/users${params}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (!response.ok) {
        throw new Error('Failed to fetch users');
      }
      const data = await response.json();
      return Array.isArray(data) ? data : [];
    }
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (data: CreateMessageData) => {
      const response = await fetch('/api/messages/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(data)
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to send message');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Message sent successfully"
      });
      queryClient.invalidateQueries({ queryKey: ['/api/messages'] });
      form.reset();
      setSelectedUsers([]);
      onClose?.();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: CreateMessageData) => {
    sendMessageMutation.mutate({
      ...data,
      messageType: data.recipientIds.length > 1 ? "group" : "direct"
    });
  };

  const handleUserToggle = (userId: number) => {
    const newSelection = selectedUsers.includes(userId)
      ? selectedUsers.filter(id => id !== userId)
      : [...selectedUsers, userId];
    
    setSelectedUsers(newSelection);
    form.setValue('recipientIds', newSelection);
  };

  // Ensure users is always an array and filter safely
  const safeUsers = Array.isArray(users) ? users : [];
  const filteredUsers = safeUsers.filter((user: any) =>
    (user.username?.toLowerCase() || '').includes(userSearch.toLowerCase()) ||
    (user.email?.toLowerCase() || '').includes(userSearch.toLowerCase()) ||
    (user.fullName?.toLowerCase() || '').includes(userSearch.toLowerCase()) ||
    (`${user.firstName || ''} ${user.lastName || ''}`.trim().toLowerCase()).includes(userSearch.toLowerCase())
  );

  return (
    <div className="max-w-4xl">
      <DialogHeader className="border-b border-gray-200 pb-4 mb-6">
        <DialogTitle className="text-xl font-semibold text-gray-900 flex items-center gap-2">
          <MessageCircle className="h-5 w-5 text-blue-600" />
          Compose Message
        </DialogTitle>
        <DialogDescription className="text-sm text-gray-600 mt-2">
          Send direct messages to individual team members or create group conversations. 
          Select recipients, set priority level, and compose your message below.
        </DialogDescription>
      </DialogHeader>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Recipients */}
            <div className="rounded-lg border border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-4">
              <div className="grid gap-4">
                <Label htmlFor="recipients" className="text-sm font-medium text-gray-900 flex items-center gap-2">
                  <Users className="h-4 w-4 text-blue-600" />
                  Message Recipients *
                </Label>
                
                {/* User search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    id="recipients"
                    placeholder="Search team members by name or email..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="pl-10 bg-white border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* User selection */}
                <div className="rounded-md border border-gray-200 bg-white shadow-sm">
                  <ScrollArea className="max-h-48">
                    <div className="p-3">
                      {filteredUsers.length > 0 ? (
                        <div className="space-y-2">
                          {filteredUsers.map((user: any) => (
                            <div key={user.id} className="flex items-center space-x-3 p-2 hover:bg-blue-50 rounded-md border border-transparent hover:border-blue-200 transition-colors">
                              <Checkbox
                                checked={selectedUsers.includes(user.id)}
                                onCheckedChange={() => handleUserToggle(user.id)}
                                className="border-gray-300 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                              />
                              <div className="flex-1">
                                <div className="text-sm font-medium text-gray-900">{user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.username}</div>
                                <div className="text-xs text-gray-500">{user.email}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground text-center py-8">
                          {userSearch ? "No team members found matching your search" : "No team members available for messaging"}
                        </p>
                      )}
                    </div>
                  </ScrollArea>
                  {selectedUsers.length > 0 && (
                    <div className="border-t border-gray-200 px-3 py-2 bg-gradient-to-r from-blue-50 to-indigo-50">
                      <p className="text-xs font-medium text-blue-700 flex items-center gap-2">
                        <MessageCircle className="h-3 w-3" />
                        {selectedUsers.length} recipient{selectedUsers.length > 1 ? 's' : ''} selected
                        {selectedUsers.length > 1 ? ' (Group message)' : ' (Direct message)'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Subject and Priority */}
            <div className="grid grid-cols-2 gap-6">
              <div className="grid gap-2">
                <Label htmlFor="subject" className="text-sm font-medium text-gray-900">Subject *</Label>
                <FormField
                  control={form.control}
                  name="subject"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input 
                          id="subject"
                          placeholder="e.g., Project Update, Meeting Request"
                          className="border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="priority" className="text-sm font-medium text-gray-900">Priority *</Label>
                <FormField
                  control={form.control}
                  name="priority"
                  render={({ field }) => (
                    <FormItem>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger id="priority" className="border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                            <SelectValue placeholder="Select message priority" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="low">Low - General information</SelectItem>
                          <SelectItem value="normal">Normal - Standard priority</SelectItem>
                          <SelectItem value="high">High - Urgent response needed</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Content */}
            <div className="grid gap-2">
              <Label htmlFor="content" className="text-sm font-medium text-gray-900">Message Content *</Label>
              <FormField
                control={form.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea 
                        id="content"
                        placeholder="Compose your message here. Be clear and professional in your communication."
                        className="min-h-[140px] resize-none border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <p className="text-xs text-muted-foreground">
                Keep your message concise and include all necessary details for effective communication.
              </p>
            </div>

          {/* Action buttons */}
          <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 bg-gray-50/50 -mx-6 px-6 mt-8">
            {onClose && (
              <Button 
                type="button" 
                variant="outline" 
                onClick={onClose}
                disabled={sendMessageMutation.isPending}
                className="border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </Button>
            )}
            <Button 
              type="submit" 
              disabled={sendMessageMutation.isPending || selectedUsers.length === 0}
              className="min-w-[140px] bg-blue-600 hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              {sendMessageMutation.isPending ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Sending...
                </>
              ) : (
                <>
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Send Message{selectedUsers.length > 1 ? ` (${selectedUsers.length})` : ''}
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}