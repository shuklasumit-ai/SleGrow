import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Edit, Save, X, User, Building, Tag, Settings } from "lucide-react";
import type { Contact } from "@shared/schema";

interface ViewEditContactDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact: Contact | null;
  accountId: number | null;
}

export function ViewEditContactDialog({ open, onOpenChange, contact, accountId }: ViewEditContactDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    title: "",
    department: "",
    contactType: "business",
    contactSource: "manual",
    isDecisionMaker: false,
    isPrimary: false,
    isActive: true,
  });

  useEffect(() => {
    if (contact) {
      setFormData({
        firstName: contact.firstName || "",
        lastName: contact.lastName || "",
        email: contact.email || "",
        phone: contact.phone || "",
        title: contact.title || "",
        department: contact.department || "",
        contactType: contact.contactType || "business",
        contactSource: contact.contactSource || "manual",
        isDecisionMaker: contact.isDecisionMaker || false,
        isPrimary: contact.isPrimary || false,
        isActive: contact.isActive ?? true,
      });
    }
  }, [contact]);

  const updateContactMutation = useMutation({
    mutationFn: async (data: any) => {
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch(`/api/contacts/${contact?.id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: response.statusText }));
        throw new Error(error.message || error.error || `HTTP ${response.status}: ${response.statusText}`);
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/contacts'] });
      if (accountId) {
        queryClient.invalidateQueries({ queryKey: [`/api/accounts/${accountId}/complete`] });
      }
      toast({
        title: "Success",
        description: "Contact updated successfully",
      });
      setIsEditing(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update contact",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      toast({
        title: "Validation Error",
        description: "First name and last name are required",
        variant: "destructive",
      });
      return;
    }

    updateContactMutation.mutate(formData);
  };

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleClose = () => {
    setIsEditing(false);
    onOpenChange(false);
  };

  if (!contact) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader className="pb-4 border-b border-gray-200 dark:border-gray-700">
          <DialogTitle className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            {isEditing ? (
              <>
                <Edit className="h-5 w-5" />
                Edit Contact
              </>
            ) : (
              <>
                Contact Details
              </>
            )}
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            {isEditing ? "Update contact information and profile details" : "View complete contact profile and information"}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {/* Basic Information Section */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 pb-2 border-b border-gray-100 dark:border-gray-800">
              <User className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">Basic Information</h3>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName" className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  First Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="firstName"
                  value={formData.firstName}
                  onChange={(e) => handleInputChange("firstName", e.target.value)}
                  placeholder="John"
                  className="text-sm"
                  disabled={!isEditing}
                  required
                />
              </div>
              <div>
                <Label htmlFor="lastName" className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  Last Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="lastName"
                  value={formData.lastName}
                  onChange={(e) => handleInputChange("lastName", e.target.value)}
                  placeholder="Doe"
                  className="text-sm"
                  disabled={!isEditing}
                  required
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="email" className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  Email Address
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                  placeholder="john.doe@company.com"
                  className="text-sm"
                  disabled={!isEditing}
                />
              </div>
              <div>
                <Label htmlFor="phone" className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  Phone Number
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleInputChange("phone", e.target.value)}
                  placeholder="+1-555-123-4567"
                  className="text-sm"
                  disabled={!isEditing}
                />
              </div>
            </div>
          </div>

          {/* Professional Information Section */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 pb-2 border-b border-gray-100 dark:border-gray-800">
              <Building className="h-4 w-4 text-green-600 dark:text-green-400" />
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">Professional Information</h3>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="title" className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  Job Title
                </Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => handleInputChange("title", e.target.value)}
                  placeholder="Senior Manager"
                  className="text-sm"
                  disabled={!isEditing}
                />
              </div>
              <div>
                <Label htmlFor="department" className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  Department
                </Label>
                <Select 
                  value={formData.department} 
                  onValueChange={(value) => handleInputChange("department", value)}
                  disabled={!isEditing}
                >
                  <SelectTrigger className="text-sm">
                    <SelectValue placeholder="Select Department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Department</SelectItem>
                    <SelectItem value="Sales">Sales</SelectItem>
                    <SelectItem value="Marketing">Marketing</SelectItem>
                    <SelectItem value="Engineering">Engineering</SelectItem>
                    <SelectItem value="Product">Product</SelectItem>
                    <SelectItem value="Operations">Operations</SelectItem>
                    <SelectItem value="Finance">Finance</SelectItem>
                    <SelectItem value="HR">Human Resources</SelectItem>
                    <SelectItem value="IT">Information Technology</SelectItem>
                    <SelectItem value="Customer Success">Customer Success</SelectItem>
                    <SelectItem value="Support">Support</SelectItem>
                    <SelectItem value="Legal">Legal</SelectItem>
                    <SelectItem value="Executive">Executive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Contact Classification Section */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 pb-2 border-b border-gray-100 dark:border-gray-800">
              <Tag className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">Contact Classification</h3>
              <span className="text-xs text-gray-500">Helps organize and filter contacts</span>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="contactType" className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  Contact Type
                </Label>
                <Select 
                  value={formData.contactType} 
                  onValueChange={(value) => handleInputChange("contactType", value)}
                  disabled={!isEditing}
                >
                  <SelectTrigger className="text-sm">
                    <SelectValue placeholder="Select Contact Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="business">Business</SelectItem>
                    <SelectItem value="technical">Technical</SelectItem>
                    <SelectItem value="executive">Executive</SelectItem>
                    <SelectItem value="financial">Financial</SelectItem>
                    <SelectItem value="legal">Legal</SelectItem>
                    <SelectItem value="procurement">Procurement</SelectItem>
                    <SelectItem value="operations">Operations</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="contactSource" className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  Contact Source
                </Label>
                <Select 
                  value={formData.contactSource} 
                  onValueChange={(value) => handleInputChange("contactSource", value)}
                  disabled={!isEditing}
                >
                  <SelectTrigger className="text-sm">
                    <SelectValue placeholder="Select Contact Source" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Manual Entry</SelectItem>
                    <SelectItem value="lead_form">Lead Form</SelectItem>
                    <SelectItem value="website">Website</SelectItem>
                    <SelectItem value="referral">Referral</SelectItem>
                    <SelectItem value="cold_outreach">Cold Outreach</SelectItem>
                    <SelectItem value="event">Event/Conference</SelectItem>
                    <SelectItem value="social_media">Social Media</SelectItem>
                    <SelectItem value="email_campaign">Email Campaign</SelectItem>
                    <SelectItem value="phone_call">Phone Call</SelectItem>
                    <SelectItem value="import">Data Import</SelectItem>
                    <SelectItem value="partnership">Partnership</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Contact Attributes Section */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 pb-2 border-b border-gray-100 dark:border-gray-800">
              <Settings className="h-4 w-4 text-orange-600 dark:text-orange-400" />
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">Contact Attributes</h3>
              <span className="text-xs text-gray-500">Define contact importance and status</span>
            </div>
            
            <div className="grid grid-cols-3 gap-6">
              <div className="flex items-center space-x-3">
                <Switch
                  id="isDecisionMaker"
                  checked={formData.isDecisionMaker}
                  onCheckedChange={(checked) => handleInputChange("isDecisionMaker", checked)}
                  disabled={!isEditing}
                />
                <div>
                  <Label htmlFor="isDecisionMaker" className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    Decision Maker
                  </Label>
                  <p className="text-xs text-gray-500">Has authority to make purchase decisions</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <Switch
                  id="isPrimary"
                  checked={formData.isPrimary}
                  onCheckedChange={(checked) => handleInputChange("isPrimary", checked)}
                  disabled={!isEditing}
                />
                <div>
                  <Label htmlFor="isPrimary" className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    Primary Contact
                  </Label>
                  <p className="text-xs text-gray-500">Main point of contact for this account</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <Switch
                  id="isActive"
                  checked={formData.isActive}
                  onCheckedChange={(checked) => handleInputChange("isActive", checked)}
                  disabled={!isEditing}
                />
                <div>
                  <Label htmlFor="isActive" className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    Active Status
                  </Label>
                  <p className="text-xs text-gray-500">Contact is currently active in CRM</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <DialogFooter className="pt-6 border-t border-gray-200 dark:border-gray-700">
          {!isEditing ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                className="text-sm"
              >
                Close
              </Button>
              <Button
                type="button"
                onClick={() => setIsEditing(true)}
                className="text-sm"
              >
                <Edit className="h-4 w-4 mr-2" />
                Edit Contact
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditing(false)}
                className="text-sm"
              >
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={updateContactMutation.isPending}
                className="text-sm"
              >
                <Save className="h-4 w-4 mr-2" />
                {updateContactMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}