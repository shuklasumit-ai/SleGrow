import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { LeadStage, InsertLeadStage, UpdateLeadStage } from "@shared/schema";

interface LeadStageFormProps {
  leadStage?: LeadStage;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: InsertLeadStage | UpdateLeadStage) => void;
  isLoading?: boolean;
}

const PRESET_COLORS = [
  "#10b981", // Green
  "#3b82f6", // Blue  
  "#f59e0b", // Yellow
  "#ef4444", // Red
  "#8b5cf6", // Purple
  "#06b6d4", // Cyan
  "#f97316", // Orange
  "#ec4899", // Pink
  "#84cc16", // Lime
  "#6366f1", // Indigo
];

export function LeadStageForm({ leadStage, isOpen, onOpenChange, onSubmit, isLoading = false }: LeadStageFormProps) {
  const [formData, setFormData] = useState<InsertLeadStage | UpdateLeadStage>({
    name: leadStage?.name || "",
    description: leadStage?.description || "",
    color: leadStage?.color || "#3b82f6",
    sortOrder: leadStage?.sortOrder || 0,
    isBeginStage: leadStage?.isBeginStage || false,
    isEndStage: leadStage?.isEndStage || false,
  });

  // Update form data when leadStage prop changes
  useEffect(() => {
    if (leadStage) {
      setFormData({
        name: leadStage.name || "",
        description: leadStage.description || "",
        color: leadStage.color || "#3b82f6",
        sortOrder: leadStage.sortOrder || 0,
        isBeginStage: leadStage.isBeginStage || false,
        isEndStage: leadStage.isEndStage || false,
      });
    } else {
      // Reset form for create mode
      setFormData({
        name: "",
        description: "",
        color: "#3b82f6",
        sortOrder: 0,
        isBeginStage: false,
        isEndStage: false,
      });
    }
  }, [leadStage]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const handleReset = () => {
    setFormData({
      name: leadStage?.name || "",
      description: leadStage?.description || "",
      color: leadStage?.color || "#3b82f6",
      sortOrder: leadStage?.sortOrder || 0,
      isBeginStage: leadStage?.isBeginStage || false,
      isEndStage: leadStage?.isEndStage || false,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>
            {leadStage ? "Edit Lead Stage" : "Create Lead Stage"}
          </DialogTitle>
          <DialogDescription>
            {leadStage 
              ? "Update the lead stage information below." 
              : "Add a new lead stage to organize your lead lifecycle management."
            }
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex-1 overflow-y-auto">
          <form id="lead-stage-form" onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-6">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-medium block">
                  Name *
                </Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., New Lead, Qualified, Proposal"
                  required
                  className="text-sm"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description" className="text-sm font-medium block">
                  Description
                </Label>
                <Textarea
                  id="description"
                  value={formData.description || ""}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe this lead stage..."
                  rows={3}
                  className="text-sm resize-none"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="sortOrder" className="text-sm font-medium block">
                  Sort Order
                </Label>
                <Input
                  id="sortOrder"
                  type="number"
                  value={formData.sortOrder || 0}
                  onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) || 0 })}
                  placeholder="0"
                  min="0"
                  className="text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Lower numbers appear first in lists
                </p>
              </div>
              
              <div className="space-y-3">
                <Label className="text-sm font-medium block">
                  Color
                </Label>
                <div className="grid grid-cols-5 gap-2 mb-3">
                  {PRESET_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={cn(
                        "w-8 h-8 rounded-full border-2 transition-all",
                        formData.color === color 
                          ? "border-gray-800 ring-2 ring-gray-300" 
                          : "border-gray-200 hover:border-gray-400"
                      )}
                      style={{ backgroundColor: color }}
                      onClick={() => setFormData({ ...formData, color })}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="color"
                    value={formData.color || "#3b82f6"}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="w-16 h-8 p-1 border rounded"
                  />
                  <Badge 
                    className="text-white text-xs px-2 py-1"
                    style={{ backgroundColor: formData.color || "#3b82f6" }}
                  >
                    Preview
                  </Badge>
                </div>
              </div>

              {/* Stage Type Settings */}
              <div className="space-y-4 border-t pt-6">
                <Label className="text-sm font-medium block">Stage Type Settings</Label>
                
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-1">
                    <Label htmlFor="beginStage" className="text-sm font-medium">
                      Begin Stage
                    </Label>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      Mark as the starting stage for new leads (only one allowed)
                    </p>
                  </div>
                  <div className="flex-shrink-0 pt-1">
                    <Switch
                      id="beginStage"
                      checked={formData.isBeginStage || false}
                      onCheckedChange={(checked) => 
                        setFormData({ 
                          ...formData, 
                          isBeginStage: checked,
                          // If begin stage is selected, cannot be end stage
                          isEndStage: checked ? false : formData.isEndStage
                        })
                      }
                    />
                  </div>
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-1">
                    <Label htmlFor="endStage" className="text-sm font-medium">
                      End Stage
                    </Label>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      Mark as a termination stage (multiple end stages allowed)
                    </p>
                  </div>
                  <div className="flex-shrink-0 pt-1">
                    <Switch
                      id="endStage"
                      checked={formData.isEndStage || false}
                      onCheckedChange={(checked) => 
                        setFormData({ 
                          ...formData, 
                          isEndStage: checked,
                          // If end stage is selected, cannot be begin stage
                          isBeginStage: checked ? false : formData.isBeginStage
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
        
        <DialogFooter className="gap-3 pt-6 border-t flex-shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              handleReset();
              onOpenChange(false);
            }}
            disabled={isLoading}
            className="text-sm"
          >
            Cancel
          </Button>
          <Button 
            type="submit" 
            disabled={isLoading || !formData.name?.trim()}
            className="text-sm"
            form="lead-stage-form"
          >
            {isLoading ? "Saving..." : leadStage ? "Update Lead Stage" : "Create Lead Stage"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}