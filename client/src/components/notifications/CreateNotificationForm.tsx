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
import { Bell, Users, Calendar, AlertTriangle } from "lucide-react";

const createNotificationSchema = z.object({
  title: z.string().min(1, "Title is required"),
  content: z.string().min(1, "Content is required"),
  category: z.enum(["announcement", "policy", "system", "urgent"]),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  isGlobal: z.boolean().default(false),
  targetUserIds: z.array(z.number()).default([]),
  expiresAt: z.string().optional()
});

type CreateNotificationData = z.infer<typeof createNotificationSchema>;

interface CreateNotificationFormProps {
  onClose?: () => void;
  hideHeader?: boolean;
}

export function CreateNotificationForm({ onClose, hideHeader = false }: CreateNotificationFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);

  const form = useForm<CreateNotificationData>({
    resolver: zodResolver(createNotificationSchema),
    defaultValues: {
      title: "",
      content: "",
      category: "announcement",
      priority: "medium",
      isGlobal: false,
      targetUserIds: [],
      expiresAt: ""
    }
  });

  // Get list of users for targeting
  const { data: users = [] } = useQuery({
    queryKey: ['/api/users'],
    enabled: !form.watch('isGlobal')
  });

  const createNotificationMutation = useMutation({
    mutationFn: async (data: CreateNotificationData) => {
      const response = await fetch('/api/notifications/admin/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          ...data,
          expiresAt: data.expiresAt ? new Date(data.expiresAt).toISOString() : null,
          targetUserIds: data.isGlobal ? [] : data.targetUserIds
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create notification');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Notification created successfully"
      });
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      form.reset();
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

  const onSubmit = (data: CreateNotificationData) => {
    createNotificationMutation.mutate(data);
  };

  const isGlobal = form.watch('isGlobal');

  return (
    <div className="w-full">
      {!hideHeader && (
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Create System Notification
          </DialogTitle>
          <DialogDescription>
            Send announcements, alerts, and important information to users. Global notifications are sent to all active users, while targeted notifications go to specific recipients.
          </DialogDescription>
        </DialogHeader>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Title */}
            <div className="rounded-lg border border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-4">
              <div className="grid gap-3">
                <Label htmlFor="title" className="text-sm font-medium text-gray-900 flex items-center gap-2">
                  <Bell className="h-4 w-4 text-blue-600" />
                  Notification Title *
                </Label>
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input 
                          id="title"
                          placeholder="e.g., System Maintenance Notice, New Feature Announcement"
                          className="bg-white border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Content */}
            <div className="rounded-lg border border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-4">
              <div className="grid gap-3">
                <Label htmlFor="content" className="text-sm font-medium text-gray-900 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-blue-600" />
                  Message Content *
                </Label>
                <FormField
                  control={form.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Textarea 
                          id="content"
                          placeholder="Write your notification message here. Be clear and concise to ensure users understand the information or action required."
                          className="min-h-[120px] resize-none bg-white border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Category and Priority */}
            <div className="rounded-lg border border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-4">
              <div className="grid grid-cols-2 gap-6">
                <div className="grid gap-3">
                  <Label htmlFor="category" className="text-sm font-medium text-gray-900 flex items-center gap-2">
                    <Users className="h-4 w-4 text-blue-600" />
                    Category *
                  </Label>
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger id="category" className="bg-white border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                              <SelectValue placeholder="Select notification category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="announcement">Announcement</SelectItem>
                            <SelectItem value="policy">Policy</SelectItem>
                            <SelectItem value="system">System</SelectItem>
                            <SelectItem value="urgent">Urgent</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid gap-3">
                  <Label htmlFor="priority" className="text-sm font-medium text-gray-900 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-blue-600" />
                    Priority *
                  </Label>
                  <FormField
                    control={form.control}
                    name="priority"
                    render={({ field }) => (
                      <FormItem>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger id="priority" className="bg-white border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                              <SelectValue placeholder="Select priority level" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="low">Low - General information</SelectItem>
                            <SelectItem value="medium">Medium - Standard notifications</SelectItem>
                            <SelectItem value="high">High - Urgent attention required</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>

            {/* Global notification toggle */}
            <div className="rounded-lg border border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-4">
              <FormField
                control={form.control}
                name="isGlobal"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        className="mt-1 border-2 border-blue-300 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                      />
                    </FormControl>
                    <div className="space-y-2 leading-none flex-1">
                      <FormLabel className="text-sm font-medium text-gray-900 flex items-center gap-2">
                        <Users className="h-4 w-4 text-blue-600" />
                        Send to all users
                      </FormLabel>
                      <p className="text-sm text-gray-600">
                        When enabled, this notification will be sent to all active users in the system. If disabled, you can select specific recipients below.
                      </p>
                    </div>
                  </FormItem>
                )}
              />
            </div>

            {/* Target Users Selection */}
            {!isGlobal && (
              <div className="rounded-lg border border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-4">
                <div className="space-y-4">
                  <Label className="text-sm font-medium text-gray-900 flex items-center gap-2">
                    <Users className="h-4 w-4 text-blue-600" />
                    Target Recipients *
                  </Label>
                  <div className="bg-white border border-gray-200 rounded-lg p-4 max-h-64 overflow-y-auto">
                    {users.length > 0 ? (
                      <div className="space-y-3">
                        {users.map((user: any) => (
                          <div key={user.id} className="flex items-center space-x-3 p-2 rounded-md hover:bg-gray-50 border border-transparent hover:border-blue-200 transition-all">
                            <Checkbox
                              checked={selectedUsers.includes(user.id)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setSelectedUsers([...selectedUsers, user.id]);
                                  form.setValue('targetUserIds', [...selectedUsers, user.id]);
                                } else {
                                  const newSelection = selectedUsers.filter(id => id !== user.id);
                                  setSelectedUsers(newSelection);
                                  form.setValue('targetUserIds', newSelection);
                                }
                              }}
                              className="border-2 border-blue-300 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                            />
                            <div className="flex items-center gap-2 flex-1">
                              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                                <Users className="h-4 w-4 text-blue-600" />
                              </div>
                              <div>
                                <div className="font-medium text-gray-900">{user.fullName || `${user.firstName} ${user.lastName}`.trim() || user.username}</div>
                                <div className="text-xs text-gray-500">{user.email}</div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500 text-center py-6">No users available for selection</p>
                    )}
                  </div>
                  {selectedUsers.length > 0 && (
                    <div className="bg-blue-100 border border-blue-200 rounded-md px-3 py-2">
                      <p className="text-sm text-blue-800 font-medium">
                        {selectedUsers.length} recipient{selectedUsers.length > 1 ? 's' : ''} selected
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Expiration Date */}
            <div className="rounded-lg border border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-4">
              <div className="grid gap-3">
                <Label htmlFor="expiresAt" className="text-sm font-medium text-gray-900 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-blue-600" />
                  Expiration Date (Optional)
                </Label>
                <FormField
                  control={form.control}
                  name="expiresAt"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                          <Input 
                            id="expiresAt"
                            type="datetime-local"
                            className="max-w-sm pl-10 bg-white border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            {...field}
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <p className="text-xs text-gray-600">
                  Set when this notification should automatically expire and stop being displayed. Leave empty for permanent notifications.
                </p>
              </div>
            </div>

          {/* Action buttons */}
          <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 mt-6">
            {onClose && (
              <Button 
                type="button" 
                variant="outline" 
                onClick={onClose}
                disabled={createNotificationMutation.isPending}
                className="px-6 py-2 border-gray-300 hover:bg-gray-50"
              >
                Cancel
              </Button>
            )}
            <Button 
              type="submit" 
              disabled={createNotificationMutation.isPending || (!form.watch('isGlobal') && selectedUsers.length === 0)}
              className="min-w-[160px] px-6 py-2 bg-blue-600 hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              {createNotificationMutation.isPending ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Creating...
                </>
              ) : (
                <>
                  <Bell className="h-4 w-4 mr-2" />
                  Create Notification
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}