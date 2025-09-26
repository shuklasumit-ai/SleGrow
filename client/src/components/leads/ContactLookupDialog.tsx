import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Search, Plus, User, Mail, Phone, Building } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

interface Contact {
  id: number;
  firstName: string;
  lastName: string;
  title?: string;
  email: string;
  phone?: string;
  department?: string;
  contactType?: string;
  accountId?: number;
  accountName?: string;
}

interface ContactLookupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (contact: { id: number; name: string; email: string }) => void;
}

const createContactSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(100),
  lastName: z.string().min(1, "Last name is required").max(100),
  email: z.string().email("Invalid email address"),
  phone: z.string().optional(),
  title: z.string().optional(),
  department: z.string().optional(),
  contactType: z.string().optional(),
});

type CreateContactData = z.infer<typeof createContactSchema>;

export function ContactLookupDialog({ open, onOpenChange, onSelect }: ContactLookupDialogProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<CreateContactData>({
    resolver: zodResolver(createContactSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      title: "",
      department: "",
      contactType: "business",
    },
  });

  // Search contacts
  const { data: contacts = [], isLoading } = useQuery<Contact[]>({
    queryKey: ["/api/contacts/search", searchTerm],
    queryFn: async () => {
      if (!searchTerm.trim()) return [];
      const response = await apiRequest(`/api/contacts?search=${encodeURIComponent(searchTerm.trim())}`);
      return response as Contact[];
    },
    enabled: searchTerm.length > 1,
  });

  // Create contact mutation
  const createContactMutation = useMutation({
    mutationFn: async (data: CreateContactData) => {
      return await apiRequest("/api/contacts", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: (newContact) => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      const fullName = `${newContact.firstName} ${newContact.lastName}`;
      onSelect({ 
        id: newContact.id, 
        name: fullName,
        email: newContact.email 
      });
      toast({
        title: "Contact created successfully",
        description: `${fullName} has been added to your contacts.`,
      });
      onOpenChange(false);
      setShowCreateForm(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create contact",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleContactSelect = (contact: Contact) => {
    const fullName = `${contact.firstName} ${contact.lastName}`;
    onSelect({ 
      id: contact.id, 
      name: fullName,
      email: contact.email 
    });
    onOpenChange(false);
    setSearchTerm("");
  };

  const handleCreateSubmit = (data: CreateContactData) => {
    createContactMutation.mutate(data);
  };

  // Reset search when dialog closes
  useEffect(() => {
    if (!open) {
      setSearchTerm("");
      setShowCreateForm(false);
      form.reset();
    }
  }, [open, form]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <User className="h-5 w-5 mr-2" />
            {showCreateForm ? "Create New Contact" : "Search Contacts"}
          </DialogTitle>
          <DialogDescription>
            {showCreateForm 
              ? "Add a new contact to your database"
              : "Search for an existing contact or create a new one"
            }
          </DialogDescription>
        </DialogHeader>

        {!showCreateForm ? (
          <div className="space-y-4">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search contacts by name, email, or company..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                autoFocus
              />
            </div>

            {/* Search Results */}
            {searchTerm.length > 1 && (
              <div className="space-y-2">
                {isLoading ? (
                  <div className="text-center py-4">
                    <div className="text-sm text-muted-foreground">Searching...</div>
                  </div>
                ) : contacts.length > 0 ? (
                  <>
                    <div className="text-sm font-medium text-muted-foreground mb-3">
                      Found {contacts.length} contact{contacts.length > 1 ? 's' : ''}:
                    </div>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {contacts.map((contact) => (
                        <Card
                          key={contact.id}
                          className="p-3 cursor-pointer hover:bg-muted/50 transition-colors"
                          onClick={() => handleContactSelect(contact)}
                        >
                          <div className="flex justify-between items-start">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-2 mb-1">
                                <h4 className="font-medium text-sm">
                                  {contact.firstName} {contact.lastName}
                                </h4>
                                {contact.contactType && (
                                  <Badge variant="secondary" className="text-xs">
                                    {contact.contactType}
                                  </Badge>
                                )}
                              </div>
                              
                              <div className="space-y-1">
                                {contact.title && (
                                  <div className="flex items-center text-xs text-muted-foreground">
                                    <User className="h-3 w-3 mr-1" />
                                    {contact.title}
                                    {contact.department && ` • ${contact.department}`}
                                  </div>
                                )}
                                
                                <div className="flex items-center text-xs text-muted-foreground">
                                  <Mail className="h-3 w-3 mr-1" />
                                  {contact.email}
                                </div>
                                
                                {contact.phone && (
                                  <div className="flex items-center text-xs text-muted-foreground">
                                    <Phone className="h-3 w-3 mr-1" />
                                    {contact.phone}
                                  </div>
                                )}
                                
                                {contact.accountName && (
                                  <div className="flex items-center text-xs text-muted-foreground">
                                    <Building className="h-3 w-3 mr-1" />
                                    {contact.accountName}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="text-center py-6">
                    <User className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="font-medium mb-2">No contacts found</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      No contacts match your search. Create a new contact instead.
                    </p>
                    <Button onClick={() => setShowCreateForm(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Create New Contact
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Create New Option */}
            {searchTerm.length <= 1 && (
              <div className="text-center py-6">
                <User className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-sm text-muted-foreground mb-4">
                  Start typing to search for contacts, or create a new one.
                </p>
                <Button onClick={() => setShowCreateForm(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create New Contact
                </Button>
              </div>
            )}

            {/* Show Create Button in results */}
            {searchTerm.length > 1 && (
              <div className="border-t pt-4">
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => setShowCreateForm(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create New Contact Instead
                </Button>
              </div>
            )}
          </div>
        ) : (
          /* Create Contact Form */
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleCreateSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="John" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Address *</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="john.doe@company.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone</FormLabel>
                      <FormControl>
                        <Input placeholder="+1-555-0123" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Job Title</FormLabel>
                      <FormControl>
                        <Input placeholder="Sales Manager" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="department"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Department</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select department" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Sales">Sales</SelectItem>
                          <SelectItem value="Marketing">Marketing</SelectItem>
                          <SelectItem value="Engineering">Engineering</SelectItem>
                          <SelectItem value="Product">Product</SelectItem>
                          <SelectItem value="Finance">Finance</SelectItem>
                          <SelectItem value="Operations">Operations</SelectItem>
                          <SelectItem value="HR">Human Resources</SelectItem>
                          <SelectItem value="Executive">Executive</SelectItem>
                          <SelectItem value="IT">IT</SelectItem>
                          <SelectItem value="Legal">Legal</SelectItem>
                          <SelectItem value="Support">Support</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="contactType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select contact type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="business">Business</SelectItem>
                          <SelectItem value="technical">Technical</SelectItem>
                          <SelectItem value="executive">Executive</SelectItem>
                          <SelectItem value="financial">Financial</SelectItem>
                          <SelectItem value="legal">Legal</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-between pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreateForm(false)}
                >
                  Back to Search
                </Button>
                <Button 
                  type="submit" 
                  disabled={createContactMutation.isPending}
                >
                  {createContactMutation.isPending ? "Creating..." : "Create Contact"}
                </Button>
              </div>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}