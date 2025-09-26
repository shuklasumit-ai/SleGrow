import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Settings, Search, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CreateFieldDialog } from "./CreateFieldDialog";
import { CreateGroupDialog } from "./CreateGroupDialog";
import { EditFieldDialog } from "./EditFieldDialog";
import { EditGroupDialog } from "./EditGroupDialog";
import { apiRequest } from "@/lib/queryClient";
import type { FieldGroup, CustomFieldDefinition } from "@shared/schema";

export function CustomFieldManager() {
  const [activeTab, setActiveTab] = useState("fields");
  const [searchQuery, setSearchQuery] = useState("");
  const [createFieldOpen, setCreateFieldOpen] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [editFieldOpen, setEditFieldOpen] = useState(false);
  const [editGroupOpen, setEditGroupOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<number | undefined>();
  const [selectedField, setSelectedField] = useState<CustomFieldDefinition | null>(null);
  const [selectedGroupForEdit, setSelectedGroupForEdit] = useState<FieldGroup | null>(null);
  const queryClient = useQueryClient();

  // Fetch field groups
  const { data: groups = [], isLoading: groupsLoading } = useQuery({
    queryKey: ["/api/field-groups"],
  });

  // Fetch custom fields
  const { data: fields = [], isLoading: fieldsLoading } = useQuery({
    queryKey: ["/api/custom-fields", selectedGroup],
    queryFn: async () => {
      const url = selectedGroup ? `/api/custom-fields?groupId=${selectedGroup}` : `/api/custom-fields`;
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch custom fields');
      return response.json();
    },
  });

  // Search fields
  const { data: searchResults = [], isLoading: searchLoading } = useQuery({
    queryKey: ["/api/custom-fields/search", searchQuery],
    queryFn: async () => {
      if (searchQuery.length < 2) return [];
      const response = await fetch(`/api/custom-fields/search?q=${encodeURIComponent(searchQuery)}`);
      if (!response.ok) throw new Error('Search failed');
      return response.json();
    },
    enabled: searchQuery.length >= 2,
  });

  // Delete field mutation
  const deleteFieldMutation = useMutation({
    mutationFn: async (fieldId: number) => {
      await apiRequest(`/api/custom-fields/${fieldId}`, { method: 'DELETE' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/custom-fields"] });
    },
  });

  // Delete group mutation
  const deleteGroupMutation = useMutation({
    mutationFn: async (groupId: number) => {
      await apiRequest(`/api/field-groups/${groupId}`, { method: 'DELETE' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/field-groups"] });
      setSelectedGroup(undefined);
    },
  });

  const handleEditField = (field: CustomFieldDefinition) => {
    setSelectedField(field);
    setEditFieldOpen(true);
  };

  const handleEditGroup = (group: FieldGroup) => {
    setSelectedGroupForEdit(group);
    setEditGroupOpen(true);
  };

  const handleDeleteField = (fieldId: number) => {
    if (confirm('Are you sure you want to delete this custom field? This action cannot be undone.')) {
      deleteFieldMutation.mutate(fieldId);
    }
  };

  const handleDeleteGroup = (groupId: number) => {
    if (confirm('Are you sure you want to delete this field group? This action cannot be undone.')) {
      deleteGroupMutation.mutate(groupId);
    }
  };

  const getFieldTypeColor = (fieldType: string) => {
    const colors = {
      text: 'bg-blue-100 text-blue-800',
      email: 'bg-green-100 text-green-800',
      phone: 'bg-purple-100 text-purple-800',
      number: 'bg-orange-100 text-orange-800',
      date: 'bg-pink-100 text-pink-800',
      boolean: 'bg-gray-100 text-gray-800',
      dropdown: 'bg-indigo-100 text-indigo-800',
      multiselect: 'bg-yellow-100 text-yellow-800',
      textarea: 'bg-cyan-100 text-cyan-800',
    };
    return colors[fieldType as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const displayFields = searchQuery.length >= 2 ? searchResults : fields;
  const isLoading = searchQuery.length >= 2 ? searchLoading : fieldsLoading;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Custom Fields Management</h1>
          <p className="text-gray-600">
            Configure dynamic fields for lead capture and management
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setCreateGroupOpen(true)} variant="outline">
            <Plus className="h-4 w-4 mr-2" />
            New Group
          </Button>
          <Button onClick={() => setCreateFieldOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Field
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="fields">Custom Fields</TabsTrigger>
          <TabsTrigger value="groups">Field Groups</TabsTrigger>
        </TabsList>

        <TabsContent value="fields" className="space-y-4">
          {/* Search and Filters */}
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search fields..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="min-w-[150px] justify-start">
                  {selectedGroup 
                    ? groups.find((g: FieldGroup) => g.id === selectedGroup)?.name || "All Groups"
                    : "All Groups"
                  }
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48">
                <DropdownMenuItem onClick={() => setSelectedGroup(undefined)}>
                  All Groups
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {groups.map((group: FieldGroup) => (
                  <DropdownMenuItem key={group.id} onClick={() => setSelectedGroup(group.id)}>
                    {group.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Fields List */}
          {isLoading ? (
            <div className="text-center py-8">Loading custom fields...</div>
          ) : displayFields.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <p className="text-gray-500">
                  {searchQuery.length >= 2 ? "No fields found matching your search." : "No custom fields created yet."}
                </p>
                {searchQuery.length < 2 && (
                  <Button onClick={() => setCreateFieldOpen(true)} className="mt-4">
                    Create Your First Field
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {displayFields.map((field: CustomFieldDefinition) => (
                <Card key={field.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        {/* Row 1: Field Name and Type */}
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-base font-semibold text-gray-900">{field.label}</h3>
                          <Badge variant="outline" className={`${getFieldTypeColor(field.fieldType)} rounded px-2 py-1`}>
                            {field.fieldType.toUpperCase()}
                          </Badge>
                          {field.isRequired && (
                            <Badge variant="destructive" className="rounded px-2 py-1">REQUIRED</Badge>
                          )}
                        </div>
                        
                        {/* Row 2: Field Details and Properties */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="secondary" className="rounded px-2 py-1 font-mono text-xs">
                            {field.name}
                          </Badge>
                          {field.description && (
                            <span className="text-sm text-gray-600 flex-1 min-w-0 truncate">
                              {field.description}
                            </span>
                          )}
                          <div className="flex gap-1 ml-auto">
                            {field.isSearchable && (
                              <Badge variant="outline" className="rounded px-2 py-1 text-xs bg-green-50 text-green-700 border-green-200">
                                SEARCHABLE
                              </Badge>
                            )}
                            {field.isFilterable && (
                              <Badge variant="outline" className="rounded px-2 py-1 text-xs bg-blue-50 text-blue-700 border-blue-200">
                                FILTERABLE
                              </Badge>
                            )}
                            <Badge variant="outline" className="rounded px-2 py-1 text-xs bg-gray-50 text-gray-700">
                              ORDER #{field.sortOrder}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="ml-3 flex-shrink-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => handleEditField(field)}>
                            Edit Field
                          </DropdownMenuItem>
                          <DropdownMenuItem disabled>
                            Duplicate (Coming Soon)
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            className="text-red-600"
                            onClick={() => handleDeleteField(field.id)}
                          >
                            Delete Field
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="groups" className="space-y-4">
          {groupsLoading ? (
            <div className="text-center py-8">Loading field groups...</div>
          ) : groups.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <p className="text-gray-500">No field groups created yet.</p>
                <Button onClick={() => setCreateGroupOpen(true)} className="mt-4">
                  Create Your First Group
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {groups.map((group: FieldGroup) => (
                <Card key={group.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        {/* Row 1: Group Name and Sort Order */}
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-base font-semibold text-gray-900">{group.name}</h3>
                          <Badge variant="outline" className="rounded px-2 py-1 bg-purple-50 text-purple-700 border-purple-200">
                            ORDER #{group.sortOrder}
                          </Badge>
                          <Badge variant="secondary" className="rounded px-2 py-1 bg-gray-100 text-gray-700">
                            GROUP
                          </Badge>
                        </div>
                        
                        {/* Row 2: Description and Creation Date */}
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm text-gray-600 flex-1 truncate">
                            {group.description || "No description provided"}
                          </span>
                          <Badge variant="outline" className="rounded px-2 py-1 text-xs bg-gray-50 text-gray-600 border-gray-200 whitespace-nowrap">
                            CREATED {new Date(group.createdAt).toLocaleDateString()}
                          </Badge>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="ml-3 flex-shrink-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => handleEditGroup(group)}>
                            Edit Group
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => {
                              setSelectedGroup(group.id);
                              setActiveTab("fields");
                            }}
                          >
                            View Fields
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            className="text-red-600"
                            onClick={() => handleDeleteGroup(group.id)}
                          >
                            Delete Group
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Create dialogs */}
      <CreateFieldDialog
        open={createFieldOpen}
        onOpenChange={setCreateFieldOpen}
        groups={groups}
      />
      <CreateGroupDialog
        open={createGroupOpen}
        onOpenChange={setCreateGroupOpen}
      />
      
      {/* Edit dialogs */}
      <EditFieldDialog
        open={editFieldOpen}
        onOpenChange={setEditFieldOpen}
        field={selectedField}
        groups={groups}
      />
      <EditGroupDialog
        open={editGroupOpen}
        onOpenChange={setEditGroupOpen}
        group={selectedGroupForEdit}
      />
    </div>
  );
}