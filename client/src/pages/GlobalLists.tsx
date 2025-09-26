import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Edit, Trash2, MoreVertical, List, Users, Upload } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { 
  insertGlobalListSchema, 
  updateGlobalListSchema,
  insertGlobalListItemSchema,
  type GlobalList, 
  type GlobalListItem 
} from "@shared/schema";

// Form schemas
const createListFormSchema = insertGlobalListSchema;
const createItemFormSchema = insertGlobalListItemSchema.omit({ listId: true });

type CreateListData = z.infer<typeof createListFormSchema>;
type CreateItemData = z.infer<typeof createItemFormSchema>;

export default function GlobalLists() {
  const [selectedList, setSelectedList] = useState<GlobalList | null>(null);
  const [showCreateListDialog, setShowCreateListDialog] = useState(false);
  const [showCreateItemDialog, setShowCreateItemDialog] = useState(false);
  const [showBulkCreateDialog, setShowBulkCreateDialog] = useState(false);
  const [editingList, setEditingList] = useState<GlobalList | null>(null);
  const [editingItem, setEditingItem] = useState<GlobalListItem | null>(null);
  const [bulkItems, setBulkItems] = useState<Array<{
    name: string;
    value: string;
    sortOrder: number;
    isActive: boolean;
  }>>([
    { name: "", value: "", sortOrder: 0, isActive: true },
    { name: "", value: "", sortOrder: 10, isActive: true },
    { name: "", value: "", sortOrder: 20, isActive: true },
  ]);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all global lists
  const { data: globalLists = [], isLoading: listsLoading } = useQuery({
    queryKey: ['/api/global-lists'],
    queryFn: () => apiRequest('/api/global-lists'),
  });

  // Fetch items for selected list
  const { data: listItems = [], isLoading: itemsLoading } = useQuery({
    queryKey: ['/api/global-lists', selectedList?.id, 'items'],
    queryFn: () => apiRequest(`/api/global-lists/${selectedList?.id}/items`),
    enabled: !!selectedList?.id,
  });

  // Create list mutation
  const createListMutation = useMutation({
    mutationFn: (data: CreateListData) => 
      apiRequest('/api/global-lists', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/global-lists'] });
      setShowCreateListDialog(false);
      createListForm.reset();
      toast({
        title: "Success",
        description: "Global list created successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create global list.",
        variant: "destructive",
      });
    },
  });

  // Update list mutation
  const updateListMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<CreateListData> }) =>
      apiRequest(`/api/global-lists/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/global-lists'] });
      setEditingList(null);
      toast({
        title: "Success",
        description: "Global list updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update global list.",
        variant: "destructive",
      });
    },
  });

  // Delete list mutation
  const deleteListMutation = useMutation({
    mutationFn: (id: number) =>
      apiRequest(`/api/global-lists/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/global-lists'] });
      if (selectedList && deleteListMutation.variables === selectedList.id) {
        setSelectedList(null);
      }
      toast({
        title: "Success",
        description: "Global list deleted successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete global list.",
        variant: "destructive",
      });
    },
  });

  // Create item mutation
  const createItemMutation = useMutation({
    mutationFn: (data: CreateItemData) =>
      apiRequest(`/api/global-lists/${selectedList?.id}/items`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ['/api/global-lists', selectedList?.id, 'items'] 
      });
      setShowCreateItemDialog(false);
      createItemForm.reset();
      toast({
        title: "Success",
        description: "List item created successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create list item.",
        variant: "destructive",
      });
    },
  });

  // Bulk create items mutation
  const bulkCreateItemsMutation = useMutation({
    mutationFn: async (items: CreateItemData[]) => {
      const results = [];
      for (const item of items) {
        const result = await apiRequest(`/api/global-lists/${selectedList?.id}/items`, {
          method: 'POST',
          body: JSON.stringify(item),
        });
        results.push(result);
      }
      return results;
    },
    onSuccess: (results) => {
      queryClient.invalidateQueries({ 
        queryKey: ['/api/global-lists', selectedList?.id, 'items'] 
      });
      setShowBulkCreateDialog(false);
      setBulkItems([
        { name: "", value: "", sortOrder: 0, isActive: true },
        { name: "", value: "", sortOrder: 10, isActive: true },
        { name: "", value: "", sortOrder: 20, isActive: true },
      ]);
      toast({
        title: "Success",
        description: `${results.length} items created successfully.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create items.",
        variant: "destructive",
      });
    },
  });

  // Update item mutation
  const updateItemMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<CreateItemData> }) =>
      apiRequest(`/api/global-list-items/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ['/api/global-lists', selectedList?.id, 'items'] 
      });
      setEditingItem(null);
      toast({
        title: "Success",
        description: "List item updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update list item.",
        variant: "destructive",
      });
    },
  });

  // Delete item mutation
  const deleteItemMutation = useMutation({
    mutationFn: (id: number) =>
      apiRequest(`/api/global-list-items/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ['/api/global-lists', selectedList?.id, 'items'] 
      });
      toast({
        title: "Success",
        description: "List item deleted successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete list item.",
        variant: "destructive",
      });
    },
  });

  // Forms
  const createListForm = useForm<CreateListData>({
    resolver: zodResolver(createListFormSchema),
    defaultValues: {
      name: "",
      description: "",
      isActive: true,
    },
  });

  const createItemForm = useForm<CreateItemData>({
    resolver: zodResolver(createItemFormSchema),
    defaultValues: {
      name: "",
      value: "",
      sortOrder: 0,
      isActive: true,
    },
  });

  const handleCreateList = (data: CreateListData) => {
    createListMutation.mutate(data);
  };

  const handleCreateItem = (data: CreateItemData) => {
    createItemMutation.mutate(data);
  };

  const handleBulkCreateItems = () => {
    const validItems = bulkItems.filter(item => item.name.trim() !== '');
    if (validItems.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one item with a name.",
        variant: "destructive",
      });
      return;
    }
    bulkCreateItemsMutation.mutate(validItems);
  };

  const addBulkItemRow = () => {
    const nextSortOrder = bulkItems.length > 0 
      ? Math.max(...bulkItems.map(item => item.sortOrder)) + 10 
      : 0;
    setBulkItems([...bulkItems, { 
      name: "", 
      value: "", 
      sortOrder: nextSortOrder, 
      isActive: true 
    }]);
  };

  const updateBulkItem = (index: number, field: string, value: any) => {
    const updatedItems = [...bulkItems];
    updatedItems[index] = { ...updatedItems[index], [field]: value };
    setBulkItems(updatedItems);
  };

  const removeBulkItemRow = (index: number) => {
    if (bulkItems.length > 1) {
      setBulkItems(bulkItems.filter((_, i) => i !== index));
    }
  };

  const handleEditList = (list: GlobalList) => {
    setEditingList(list);
    createListForm.reset({
      name: list.name,
      description: list.description || "",
      isActive: list.isActive,
    });
  };

  const handleUpdateList = (data: CreateListData) => {
    if (editingList) {
      updateListMutation.mutate({ id: editingList.id, data });
    }
  };

  const handleEditItem = (item: GlobalListItem) => {
    setEditingItem(item);
    createItemForm.reset({
      name: item.name,
      value: item.value || "",
      sortOrder: item.sortOrder,
      isActive: item.isActive,
    });
  };

  const handleUpdateItem = (data: CreateItemData) => {
    if (editingItem) {
      updateItemMutation.mutate({ id: editingItem.id, data });
    }
  };

  if (listsLoading) {
    return (
      <AppLayout title="Global Lists">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="mt-2 text-muted-foreground">Loading global lists...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Global Lists">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Global Lists</h1>
            <p className="text-muted-foreground">
              Manage dropdown values for custom fields across the system
            </p>
          </div>
          <Button onClick={() => setShowCreateListDialog(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create List
          </Button>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Global Lists Panel */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <List className="h-5 w-5" />
                Global Lists
              </CardTitle>
              <CardDescription>
                Create and manage lists for dropdown field values
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {globalLists.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <List className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No global lists created yet</p>
                  <p className="text-sm">Create your first list to get started</p>
                </div>
              ) : (
                globalLists.map((list: GlobalList) => (
                  <Card
                    key={list.id}
                    className={`cursor-pointer transition-colors hover:bg-accent/50 ${
                      selectedList?.id === list.id ? 'ring-2 ring-primary' : ''
                    }`}
                    onClick={() => setSelectedList(list)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium">{list.name}</h3>
                            <Badge variant={list.isActive ? "default" : "secondary"}>
                              {list.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </div>
                          {list.description && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {list.description}
                            </p>
                          )}
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" onClick={(e) => e.stopPropagation()}>
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={(e) => {
                              e.stopPropagation();
                              handleEditList(list);
                            }}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit List
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteListMutation.mutate(list.id);
                              }}
                              className="text-destructive"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete List
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </CardContent>
          </Card>

          {/* List Items Panel */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                List Items
                {selectedList && (
                  <Badge variant="outline" className="ml-2">
                    {selectedList.name}
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                {selectedList
                  ? `Manage items in the "${selectedList.name}" list. Click "Add Item" to create dropdown options.`
                  : "Select a list from the left panel to view and manage its items"
                }
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!selectedList ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Select a list to view items</p>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center">
                    <p className="text-sm text-muted-foreground">
                      Items will appear as dropdown options in custom fields
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowBulkCreateDialog(true)}
                      >
                        <Upload className="mr-2 h-4 w-4" />
                        Add Multiple
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => setShowCreateItemDialog(true)}
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        Add Single
                      </Button>
                    </div>
                  </div>

                  {itemsLoading ? (
                    <div className="text-center py-4">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
                    </div>
                  ) : listItems.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <p>No items in this list yet</p>
                      <p className="text-sm">Add your first item to get started</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {listItems.map((item: GlobalListItem) => (
                        <Card key={item.id}>
                          <CardContent className="p-3">
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium">{item.name}</span>
                                  {item.value && item.value !== item.name && (
                                    <Badge variant="outline" className="text-xs">
                                      {item.value}
                                    </Badge>
                                  )}
                                  <Badge variant={item.isActive ? "default" : "secondary"} className="text-xs">
                                    {item.isActive ? "Active" : "Inactive"}
                                  </Badge>
                                </div>
                              </div>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => handleEditItem(item)}>
                                    <Edit className="h-4 w-4 mr-2" />
                                    Edit Item
                                  </DropdownMenuItem>
                                  <DropdownMenuItem 
                                    onClick={() => deleteItemMutation.mutate(item.id)}
                                    className="text-destructive"
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete Item
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Create/Edit List Dialog */}
        <Dialog 
          open={showCreateListDialog || !!editingList} 
          onOpenChange={(open) => {
            if (!open) {
              setShowCreateListDialog(false);
              setEditingList(null);
              createListForm.reset();
            }
          }}
        >
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>
                {editingList ? 'Edit Global List' : 'Create Global List'}
              </DialogTitle>
              <DialogDescription>
                {editingList 
                  ? 'Update the global list information'
                  : 'Create a new global list for dropdown field values'
                }
              </DialogDescription>
            </DialogHeader>
            <Form {...createListForm}>
              <form onSubmit={createListForm.handleSubmit(editingList ? handleUpdateList : handleCreateList)} className="space-y-4">
                <FormField
                  control={createListForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>List Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Company Sizes" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createListForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Describe what this list is used for..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={createListMutation.isPending || updateListMutation.isPending}>
                    {editingList
                      ? (updateListMutation.isPending ? "Updating..." : "Update List")
                      : (createListMutation.isPending ? "Creating..." : "Create List")
                    }
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Bulk Create Items Dialog */}
        <Dialog 
          open={showBulkCreateDialog} 
          onOpenChange={(open) => {
            if (!open) {
              setShowBulkCreateDialog(false);
              setBulkItems([
                { name: "", value: "", sortOrder: 0, isActive: true },
                { name: "", value: "", sortOrder: 10, isActive: true },
                { name: "", value: "", sortOrder: 20, isActive: true },
              ]);
            }
          }}
        >
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-auto">
            <DialogHeader>
              <DialogTitle>Add Multiple Items</DialogTitle>
              <DialogDescription>
                Create multiple items at once for the "{selectedList?.name}" list
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <p className="text-sm text-muted-foreground">
                  Fill in the table below to create multiple dropdown options
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={addBulkItemRow}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Row
                </Button>
              </div>
              
              <div className="border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[300px]">Display Name*</TableHead>
                      <TableHead className="w-[200px]">Internal Value</TableHead>
                      <TableHead className="w-[120px]">Sort Order</TableHead>
                      <TableHead className="w-[100px]">Active</TableHead>
                      <TableHead className="w-[60px]">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bulkItems.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Input
                            placeholder="e.g., Small (1-10 employees)"
                            value={item.name}
                            onChange={(e) => updateBulkItem(index, 'name', e.target.value)}
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            placeholder="e.g., small"
                            value={item.value}
                            onChange={(e) => updateBulkItem(index, 'value', e.target.value)}
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            value={item.sortOrder}
                            onChange={(e) => updateBulkItem(index, 'sortOrder', parseInt(e.target.value) || 0)}
                          />
                        </TableCell>
                        <TableCell>
                          <input
                            type="checkbox"
                            checked={item.isActive}
                            onChange={(e) => updateBulkItem(index, 'isActive', e.target.checked)}
                            className="w-4 h-4"
                          />
                        </TableCell>
                        <TableCell>
                          {bulkItems.length > 1 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeBulkItemRow(index)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              
              <div className="text-sm text-muted-foreground">
                <p>• <strong>Display Name</strong>: What users see in dropdowns (required)</p>
                <p>• <strong>Internal Value</strong>: Technical value stored in database (optional, defaults to display name)</p>
                <p>• <strong>Sort Order</strong>: Controls the order in dropdowns (lower numbers appear first)</p>
              </div>
            </div>
            
            <DialogFooter>
              <Button 
                onClick={handleBulkCreateItems} 
                disabled={bulkCreateItemsMutation.isPending}
              >
                {bulkCreateItemsMutation.isPending 
                  ? "Creating Items..." 
                  : `Create ${bulkItems.filter(item => item.name.trim() !== '').length} Items`
                }
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create/Edit Single Item Dialog */}
        <Dialog 
          open={showCreateItemDialog || !!editingItem} 
          onOpenChange={(open) => {
            if (!open) {
              setShowCreateItemDialog(false);
              setEditingItem(null);
              createItemForm.reset();
            }
          }}
        >
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>
                {editingItem ? 'Edit List Item' : 'Create List Item'}
              </DialogTitle>
              <DialogDescription>
                {editingItem 
                  ? 'Update the list item information'
                  : `Add a new item to the "${selectedList?.name}" list`
                }
              </DialogDescription>
            </DialogHeader>
            <Form {...createItemForm}>
              <form onSubmit={createItemForm.handleSubmit(editingItem ? handleUpdateItem : handleCreateItem)} className="space-y-4">
                <FormField
                  control={createItemForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Display Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Small (1-10 employees)" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createItemForm.control}
                  name="value"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Internal Value</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., small (optional - defaults to display name)" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createItemForm.control}
                  name="sortOrder"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Sort Order</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="0" 
                          {...field} 
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={createItemMutation.isPending || updateItemMutation.isPending}>
                    {editingItem
                      ? (updateItemMutation.isPending ? "Updating..." : "Update Item")
                      : (createItemMutation.isPending ? "Creating..." : "Create Item")
                    }
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}