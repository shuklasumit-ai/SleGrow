import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { toast } from "sonner";
import { apiRequest } from "@/lib/queryClient";
import { insertActivityTypeSchema, updateActivityTypeSchema } from "@shared/schema";
import type { ActivityType, InsertActivityType, UpdateActivityType } from "@shared/schema";

interface ActivityTypeFormProps {
  activityType?: ActivityType;
  onSuccess: () => void;
}

export function ActivityTypeForm({ activityType, onSuccess }: ActivityTypeFormProps) {
  const isEditing = !!activityType;

  const form = useForm<InsertActivityType | UpdateActivityType>({
    resolver: zodResolver(isEditing ? updateActivityTypeSchema : insertActivityTypeSchema),
    defaultValues: {
      name: activityType?.name || "",
      description: activityType?.description || "",
      color: activityType?.color || "#3b82f6",
      icon: activityType?.icon || "Activity",
      isActive: activityType?.isActive ?? true,
      createdBy: activityType?.createdBy || undefined,
    },
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: InsertActivityType) => apiRequest("/api/activity-types", {
      method: "POST",
      body: JSON.stringify(data),
    }),
    onSuccess: () => {
      toast.success("Activity type created successfully");
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create activity type");
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data: UpdateActivityType) => 
      apiRequest(`/api/activity-types/${activityType!.id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      toast.success("Activity type updated successfully");
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update activity type");
    },
  });

  const onSubmit = (data: InsertActivityType | UpdateActivityType) => {
    if (isEditing) {
      updateMutation.mutate(data as UpdateActivityType);
    } else {
      createMutation.mutate(data as InsertActivityType);
    }
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name *</FormLabel>
              <FormControl>
                <Input
                  placeholder="Enter activity type name"
                  {...field}
                  disabled={isLoading}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Optional description for this activity type"
                  {...field}
                  disabled={isLoading}
                  rows={3}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="color"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Color</FormLabel>
                <FormControl>
                  <div className="flex items-center gap-2">
                    <Input
                      type="color"
                      {...field}
                      disabled={isLoading}
                      className="w-12 h-10 p-1 rounded"
                    />
                    <Input
                      placeholder="#3b82f6"
                      {...field}
                      disabled={isLoading}
                      className="flex-1"
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="icon"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Icon</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Activity"
                    {...field}
                    disabled={isLoading}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="isActive"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
              <div className="space-y-0.5">
                <FormLabel className="text-base">Active</FormLabel>
                <div className="text-sm text-muted-foreground">
                  Whether this activity type is available for use
                </div>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={isLoading}
                />
              </FormControl>
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-2 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={onSuccess}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isLoading}
            className="bg-brand-blue hover:bg-brand-blue/90"
          >
            {isLoading ? "Saving..." : isEditing ? "Update" : "Create"}
          </Button>
        </div>
      </form>
    </Form>
  );
}