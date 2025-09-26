import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  FolderTree, 
  Plus, 
  Folder,
  FolderOpen,
  Edit,
  Trash2,
  ChevronRight,
  ChevronDown,
  FileText,
  Hash,
  Tag,
  Layers,
  Target,
  FolderPlus,
  Info,
  Type,
  Home,
  Palette,
  Link,
  AlertTriangle
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

// Available icons for categories
const CATEGORY_ICONS = [
  { value: "folder", label: "Folder", icon: Folder },
  { value: "folder-open", label: "Open Folder", icon: FolderOpen },
  { value: "file-text", label: "Document", icon: FileText },
  { value: "layers", label: "Layers", icon: Layers },
  { value: "tag", label: "Tag", icon: Tag },
  { value: "target", label: "Target", icon: Target },
  { value: "hash", label: "Hash", icon: Hash }
];

// Color options for categories
const CATEGORY_COLORS = [
  { value: "blue", label: "Blue", color: "bg-blue-500" },
  { value: "green", label: "Green", color: "bg-green-500" },
  { value: "purple", label: "Purple", color: "bg-purple-500" },
  { value: "red", label: "Red", color: "bg-red-500" },
  { value: "yellow", label: "Yellow", color: "bg-yellow-500" },
  { value: "indigo", label: "Indigo", color: "bg-indigo-500" },
  { value: "pink", label: "Pink", color: "bg-pink-500" },
  { value: "gray", label: "Gray", color: "bg-gray-500" }
];

// Form schema for document taxonomy
const taxonomySchema = z.object({
  name: z.string().min(1, "Category name is required"),
  description: z.string().optional(),
  parentId: z.number().optional(),
  icon: z.string().default("folder"),
  color: z.string().default("blue"),
  sortOrder: z.number().default(0),
  isSystemProtected: z.boolean().default(false),
  linkedEntityTypes: z.array(z.string()).default([]),
  createdBy: z.number()
});

type TaxonomyFormData = z.infer<typeof taxonomySchema>;

// Entity types that can be linked to categories
const ENTITY_TYPES = [
  { value: "lead", label: "Leads" },
  { value: "account", label: "Accounts" },
  { value: "contact", label: "Contacts" },
  { value: "opportunity", label: "Opportunities" },
  { value: "activity", label: "Activities" },
  { value: "product", label: "Products" },
  { value: "quote", label: "Quotes" }
];

interface CategoryNode {
  id: number;
  name: string;
  description?: string;
  parentId?: number;
  level: number;
  path: string;
  icon: string;
  color: string;
  documentCount: number;
  isSystemProtected: boolean;
  linkedEntityTypes: string[];
  children?: CategoryNode[];
  isExpanded?: boolean;
}

interface DocumentTaxonomyManagementProps {}

export function DocumentTaxonomyManagement({}: DocumentTaxonomyManagementProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedParent, setSelectedParent] = useState<number | undefined>();
  const [expandedNodes, setExpandedNodes] = useState<Set<number>>(new Set());
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch taxonomy data from API
  const { data: taxonomyData = [], isLoading, error } = useQuery({
    queryKey: ['/api/document-management/document-taxonomy'],
    queryFn: async () => {
      const response = await fetch('/api/document-management/document-taxonomy');
      if (!response.ok) {
        throw new Error('Failed to fetch taxonomy data');
      }
      return response.json();
    }
  });

  // Transform flat taxonomy data to hierarchical structure
  const buildHierarchy = (items: any[]): CategoryNode[] => {
    const itemMap = new Map();
    const rootItems: CategoryNode[] = [];

    // First pass: create all items
    items.forEach(item => {
      const node: CategoryNode = {
        id: item.id,
        name: item.name,
        description: item.description,
        parentId: item.parentId,
        level: item.level,
        path: item.path,
        icon: item.icon || 'folder',
        color: item.color || 'blue',
        documentCount: item.documentCount || 0,
        isSystemProtected: item.isSystemProtected || false,
        linkedEntityTypes: item.linkedEntityTypes || [],
        children: []
      };
      itemMap.set(item.id, node);
    });

    // Second pass: build hierarchy
    items.forEach(item => {
      const node = itemMap.get(item.id);
      if (item.parentId && itemMap.has(item.parentId)) {
        const parent = itemMap.get(item.parentId);
        parent.children.push(node);
      } else {
        rootItems.push(node);
      }
    });

    return rootItems;
  };

  const categories = buildHierarchy(taxonomyData.filter((item: any) => item.isActive !== false));

  // Calculate statistics
  const totalCategories = taxonomyData.length;
  const rootCategories = taxonomyData.filter((item: any) => item.level === 0).length;
  const totalDocuments = taxonomyData.reduce((sum: number, item: any) => sum + (item.documentCount || 0), 0);
  const maxDepth = Math.max(...taxonomyData.map((item: any) => item.level || 0)) + 1;

  const form = useForm<TaxonomyFormData>({
    resolver: zodResolver(taxonomySchema),
    defaultValues: {
      name: "",
      description: "",
      icon: "folder",
      color: "blue",
      sortOrder: 0,
      isSystemProtected: false,
      linkedEntityTypes: [],
      createdBy: 1 // TODO: Get from auth context
    }
  });

  const getIconComponent = (iconName: string) => {
    const iconInfo = CATEGORY_ICONS.find(i => i.value === iconName);
    return iconInfo?.icon || Folder;
  };

  const getColorClass = (colorName: string) => {
    const colorInfo = CATEGORY_COLORS.find(c => c.value === colorName);
    return colorInfo?.color || "bg-blue-500";
  };

  const toggleNode = (nodeId: number) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
    }
    setExpandedNodes(newExpanded);
  };

  const renderCategoryTree = (nodes: CategoryNode[], level = 0) => {
    return nodes.map((node) => {
      const IconComponent = getIconComponent(node.icon);
      const hasChildren = node.children && node.children.length > 0;
      const isExpanded = expandedNodes.has(node.id);

      return (
        <div key={node.id} className="space-y-1">
          <div
            className={`flex items-center space-x-2 p-2 rounded-lg hover:bg-muted/50 cursor-pointer ${
              level > 0 ? `ml-${level * 4}` : ""
            }`}
            style={{ marginLeft: level * 16 }}
          >
            {hasChildren && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                onClick={() => toggleNode(node.id)}
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </Button>
            )}
            
            {!hasChildren && <div className="w-6" />}
            
            <div className={`p-1.5 rounded ${getColorClass(node.color)}`}>
              <IconComponent className="h-4 w-4 text-white" />
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2">
                <p className="font-medium truncate">{node.name}</p>
                <Badge variant="secondary" className="text-xs">
                  {node.documentCount}
                </Badge>
                {node.isSystemProtected && (
                  <Badge variant="outline" className="text-xs">
                    Protected
                  </Badge>
                )}
              </div>
              {node.description && (
                <p className="text-sm text-muted-foreground truncate">
                  {node.description}
                </p>
              )}
              {node.linkedEntityTypes.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1">
                  {node.linkedEntityTypes.map((type) => (
                    <Badge key={type} variant="outline" className="text-xs">
                      {ENTITY_TYPES.find(e => e.value === type)?.label || type}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
            
            <div className="flex space-x-1">
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => setSelectedParent(node.id)}
              >
                <Plus className="h-4 w-4" />
              </Button>
              
              {!node.isSystemProtected && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
          </div>
          
          {hasChildren && isExpanded && (
            <div className="space-y-1">
              {renderCategoryTree(node.children!, level + 1)}
            </div>
          )}
        </div>
      );
    });
  };

  const flattenCategories = (nodes: CategoryNode[], result: CategoryNode[] = []): CategoryNode[] => {
    nodes.forEach(node => {
      result.push(node);
      if (node.children) {
        flattenCategories(node.children, result);
      }
    });
    return result;
  };

  const onSubmit = async (data: TaxonomyFormData) => {
    setIsLoading(true);
    try {
      // TODO: Implement API call to save category
      console.log("Saving category:", data);
      setIsDialogOpen(false);
      form.reset();
      setSelectedParent(undefined);
    } catch (error) {
      console.error("Error saving category:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // When selectedParent changes, open dialog and set parent
  if (selectedParent && !isDialogOpen) {
    form.setValue("parentId", selectedParent);
    setIsDialogOpen(true);
  }

  const allCategories = flattenCategories(categories);

  if (error) {
    return (
      <div className="space-y-6">
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            Failed to load taxonomy data. Please refresh the page or contact support if the problem persists.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Document Taxonomy</h2>
          <p className="text-muted-foreground">
            Create hierarchical categories to organize your documents
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) setSelectedParent(undefined); }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Category
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            <DialogHeader className="flex-shrink-0 border-b border-border pb-4">
              <div className="flex items-center space-x-3">
                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                  <FolderPlus className="h-5 w-5 text-white" />
                </div>
                <div>
                  <DialogTitle className="text-xl font-semibold">Create Document Category</DialogTitle>
                  <DialogDescription className="text-sm text-muted-foreground mt-1">
                    Set up a new category with intelligent organization and CRM integration
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-auto">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8 p-6">
                  {/* Section 1: Basic Information */}
                  <div className="space-y-6">
                    <div className="flex items-center space-x-2 pb-2 border-b border-gray-100">
                      <Info className="h-4 w-4 text-blue-600" />
                      <h3 className="text-lg font-semibold text-gray-900">Basic Information</h3>
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem className="space-y-3">
                            <FormLabel className="text-sm font-medium text-gray-700">
                              Category Name *
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Input 
                                  placeholder="e.g., Customer Contracts, Sales Proposals" 
                                  className="h-11 pl-4 pr-4 text-sm border-gray-200 focus:border-blue-500 focus:ring-blue-500/20"
                                  {...field} 
                                />
                                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                                  <Type className="h-4 w-4 text-gray-400" />
                                </div>
                              </div>
                            </FormControl>
                            <FormDescription className="text-xs text-gray-500">
                              Choose a clear, descriptive name that reflects the document type
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="parentId"
                        render={({ field }) => (
                          <FormItem className="space-y-3">
                            <FormLabel className="text-sm font-medium text-gray-700">
                              Parent Category
                            </FormLabel>
                            <Select onValueChange={(value) => field.onChange(value === "none" ? undefined : parseInt(value))}>
                              <FormControl>
                                <SelectTrigger className="h-11 border-gray-200 focus:border-blue-500">
                                  <div className="flex items-center space-x-2">
                                    <FolderTree className="h-4 w-4 text-gray-400" />
                                    <SelectValue placeholder="Select parent category (optional)" />
                                  </div>
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className="max-h-64">
                                <SelectItem value="none" className="py-3">
                                  <div className="flex items-center space-x-2">
                                    <Home className="h-4 w-4 text-gray-400" />
                                    <span>Root Level (No Parent)</span>
                                  </div>
                                </SelectItem>
                                {allCategories.map((category) => (
                                  <SelectItem key={category.id} value={category.id.toString()} className="py-3">
                                    <div className="flex items-center space-x-2" style={{ paddingLeft: category.level * 16 }}>
                                      <div className={`h-3 w-3 rounded ${getColorClass(category.color)}`}></div>
                                      <span>{category.name}</span>
                                      <Badge variant="outline" className="ml-auto text-xs">
                                        Level {category.level + 1}
                                      </Badge>
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormDescription className="text-xs text-gray-500">
                              Create hierarchy by selecting a parent category
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem className="space-y-3">
                          <FormLabel className="text-sm font-medium text-gray-700">
                            Description
                          </FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Describe what types of documents belong in this category and when to use it..."
                              className="min-h-[100px] resize-none border-gray-200 focus:border-blue-500 focus:ring-blue-500/20"
                              {...field} 
                            />
                          </FormControl>
                          <FormDescription className="text-xs text-gray-500">
                            Help your team understand when and how to use this category
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Section 2: Visual Appearance */}
                  <div className="space-y-6">
                    <div className="flex items-center space-x-2 pb-2 border-b border-gray-100">
                      <Palette className="h-4 w-4 text-purple-600" />
                      <h3 className="text-lg font-semibold text-gray-900">Visual Appearance</h3>
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <FormField
                        control={form.control}
                        name="icon"
                        render={({ field }) => (
                          <FormItem className="space-y-3">
                            <FormLabel className="text-sm font-medium text-gray-700">
                              Category Icon
                            </FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger className="h-11 border-gray-200 focus:border-blue-500">
                                  <SelectValue placeholder="Choose an icon to represent this category" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className="max-h-64">
                                {CATEGORY_ICONS.map((icon) => {
                                  const IconComponent = icon.icon;
                                  return (
                                    <SelectItem key={icon.value} value={icon.value} className="py-3">
                                      <div className="flex items-center space-x-3">
                                        <div className="h-8 w-8 rounded-md bg-gray-100 flex items-center justify-center">
                                          <IconComponent className="h-4 w-4 text-gray-600" />
                                        </div>
                                        <span className="font-medium">{icon.label}</span>
                                      </div>
                                    </SelectItem>
                                  );
                                })}
                              </SelectContent>
                            </Select>
                            <FormDescription className="text-xs text-gray-500">
                              Visual icon to help users quickly identify this category
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="color"
                        render={({ field }) => (
                          <FormItem className="space-y-3">
                            <FormLabel className="text-sm font-medium text-gray-700">
                              Category Color
                            </FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger className="h-11 border-gray-200 focus:border-blue-500">
                                  <SelectValue placeholder="Select a color theme" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className="max-h-64">
                                {CATEGORY_COLORS.map((color) => (
                                  <SelectItem key={color.value} value={color.value} className="py-3">
                                    <div className="flex items-center space-x-3">
                                      <div className={`h-6 w-6 rounded-md ${color.color} border border-gray-200`} />
                                      <span className="font-medium">{color.label}</span>
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormDescription className="text-xs text-gray-500">
                              Color theme for visual organization and branding
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  {/* Section 3: CRM Integration */}
                  <div className="space-y-6">
                    <div className="flex items-center space-x-2 pb-2 border-b border-gray-100">
                      <Link className="h-4 w-4 text-green-600" />
                      <h3 className="text-lg font-semibold text-gray-900">CRM Integration</h3>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex items-start space-x-3">
                          <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                          <div>
                            <h4 className="text-sm font-semibold text-blue-900 mb-1">Entity Linking</h4>
                            <p className="text-sm text-blue-800">
                              Choose which CRM entities this category can connect to. This enables automatic document organization 
                              based on your business relationships (leads, accounts, opportunities, etc.).
                            </p>
                          </div>
                        </div>
                      </div>

                      <FormField
                        control={form.control}
                        name="linkedEntityTypes"
                        render={({ field }) => (
                          <FormItem className="space-y-4">
                            <FormLabel className="text-sm font-medium text-gray-700">
                              Linked Entity Types
                            </FormLabel>
                            <FormDescription className="text-xs text-gray-500">
                              Select which CRM entities can be associated with documents in this category
                            </FormDescription>
                            <div className="grid grid-cols-2 gap-3">
                              {ENTITY_TYPES.map((entityType) => (
                                <div 
                                  key={entityType.value} 
                                  className="flex items-center space-x-3 p-3 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50/50 transition-colors"
                                >
                                  <input
                                    type="checkbox"
                                    id={entityType.value}
                                    checked={field.value?.includes(entityType.value) || false}
                                    onChange={(e) => {
                                      const currentValues = field.value || [];
                                      if (e.target.checked) {
                                        field.onChange([...currentValues, entityType.value]);
                                      } else {
                                        field.onChange(currentValues.filter(v => v !== entityType.value));
                                      }
                                    }}
                                    className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 flex-shrink-0 mt-0"
                                  />
                                  <label htmlFor={entityType.value} className="text-sm font-medium text-gray-700 cursor-pointer flex-1 leading-4">
                                    {entityType.label}
                                  </label>
                                </div>
                              ))}
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  {/* Enhanced Form Actions */}
                  <div className="flex items-center justify-between pt-8 border-t border-gray-100">
                    <div className="text-xs text-gray-500">
                      * Required fields must be completed
                    </div>
                    <div className="flex space-x-3">
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => { setIsDialogOpen(false); setSelectedParent(undefined); }}
                        className="px-6"
                      >
                        Cancel
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={isLoading}
                        className="px-6 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
                      >
                        {isLoading ? (
                          <div className="flex items-center space-x-2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            <span>Creating...</span>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-2">
                            <FolderPlus className="h-4 w-4" />
                            <span>Create Category</span>
                          </div>
                        )}
                      </Button>
                    </div>
                  </div>
                </form>
              </Form>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <FolderTree className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Categories</p>
                <p className="text-xl font-bold">
                  {isLoading ? <div className="animate-pulse bg-gray-200 h-6 w-8 rounded"></div> : totalCategories}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Layers className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Root Categories</p>
                <p className="text-xl font-bold">
                  {isLoading ? <div className="animate-pulse bg-gray-200 h-6 w-4 rounded"></div> : rootCategories}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <FileText className="h-5 w-5 text-purple-600" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Documents</p>
                <p className="text-xl font-bold">
                  {isLoading ? <div className="animate-pulse bg-gray-200 h-6 w-8 rounded"></div> : totalDocuments}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Target className="h-5 w-5 text-orange-600" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Max Depth</p>
                <p className="text-xl font-bold">
                  {isLoading ? <div className="animate-pulse bg-gray-200 h-6 w-4 rounded"></div> : maxDepth}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Category Tree */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <FolderTree className="h-5 w-5" />
            <span>Category Hierarchy</span>
          </CardTitle>
          <CardDescription>
            Manage your document taxonomy structure
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4 py-8">
              {/* Loading skeleton */}
              {[1, 2, 3, 4, 5].map((item) => (
                <div key={item} className="flex items-center space-x-3 p-3 rounded-lg">
                  <div className="animate-pulse bg-gray-200 h-8 w-8 rounded"></div>
                  <div className="flex-1 space-y-2">
                    <div className="animate-pulse bg-gray-200 h-4 w-48 rounded"></div>
                    <div className="animate-pulse bg-gray-200 h-3 w-32 rounded"></div>
                  </div>
                  <div className="animate-pulse bg-gray-200 h-6 w-12 rounded-full"></div>
                </div>
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="text-center py-12">
              <FolderTree className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Categories Created</h3>
              <p className="text-muted-foreground mb-4">
                Create your first document category to start organizing files
              </p>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create Category
              </Button>
            </div>
          ) : (
            <ScrollArea className="h-96">
              <div className="space-y-1">
                {renderCategoryTree(categories)}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}