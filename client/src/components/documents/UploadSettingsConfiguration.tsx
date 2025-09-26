import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { 
  Upload, 
  FileText, 
  AlertTriangle, 
  CheckCircle,
  Settings,
  HardDrive,
  FileCheck,
  Shield,
  Info
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface UploadSettings {
  maxFileSize: number; // in MB
  allowedFileTypes: string[];
  maxFilesPerUpload: number;
  requireDescription: boolean;
}

const DEFAULT_ALLOWED_TYPES = [
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
  'txt', 'rtf', 'odt', 'ods', 'odp',
  'jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg',
  'mp4', 'avi', 'mov', 'wmv', 'mp3', 'wav',
  'zip', 'rar', '7z', 'tar', 'gz'
];

const FILE_TYPE_CATEGORIES = {
  'Documents': ['pdf', 'doc', 'docx', 'txt', 'rtf', 'odt'],
  'Spreadsheets': ['xls', 'xlsx', 'ods'],
  'Presentations': ['ppt', 'pptx', 'odp'],
  'Images': ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg'],
  'Videos': ['mp4', 'avi', 'mov', 'wmv'],
  'Audio': ['mp3', 'wav'],
  'Archives': ['zip', 'rar', '7z', 'tar', 'gz']
};

export function UploadSettingsConfiguration() {
  const [settings, setSettings] = useState<UploadSettings>({
    maxFileSize: 50,
    allowedFileTypes: DEFAULT_ALLOWED_TYPES,
    maxFilesPerUpload: 10,
    requireDescription: false
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newFileType, setNewFileType] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const response = await fetch('/api/document-management/upload-settings');
      if (response.ok) {
        const data = await response.json();
        setSettings(data);
      }
    } catch (error) {
      console.error('Error loading upload settings:', error);
      toast({
        title: "Error",
        description: "Failed to load upload settings",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const response = await fetch('/api/document-management/upload-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(settings)
      });

      if (response.ok) {
        toast({
          title: "Settings Saved",
          description: "Upload settings have been updated successfully",
        });
      } else {
        throw new Error('Failed to save settings');
      }
    } catch (error) {
      console.error('Error saving upload settings:', error);
      toast({
        title: "Error",
        description: "Failed to save upload settings",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const updateSetting = (key: keyof UploadSettings, value: any) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const addFileType = () => {
    if (newFileType.trim() && !settings.allowedFileTypes.includes(newFileType.toLowerCase())) {
      updateSetting('allowedFileTypes', [...settings.allowedFileTypes, newFileType.toLowerCase()]);
      setNewFileType("");
    }
  };

  const removeFileType = (typeToRemove: string) => {
    updateSetting('allowedFileTypes', settings.allowedFileTypes.filter(type => type !== typeToRemove));
  };

  const toggleFileTypeCategory = (category: string, types: string[]) => {
    const allTypesSelected = types.every(type => settings.allowedFileTypes.includes(type));
    
    if (allTypesSelected) {
      // Remove all types in this category
      updateSetting('allowedFileTypes', settings.allowedFileTypes.filter(type => !types.includes(type)));
    } else {
      // Add all types in this category
      const newTypes = [...new Set([...settings.allowedFileTypes, ...types])];
      updateSetting('allowedFileTypes', newTypes);
    }
  };

  const formatFileSize = (sizeInMB: number): string => {
    if (sizeInMB >= 1024) {
      return `${(sizeInMB / 1024).toFixed(1)} GB`;
    }
    return `${sizeInMB} MB`;
  };

  const getStorageEstimate = (): string => {
    const totalPossibleSize = settings.maxFileSize * settings.maxFilesPerUpload;
    return formatFileSize(totalPossibleSize);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-center">
              <div className="text-center">
                <Settings className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">Loading upload settings...</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload Settings Configuration
          </CardTitle>
          <CardDescription>
            Configure file upload limitations, allowed file types, and upload behavior for your document management system.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              These settings apply to all document uploads across the system. Changes take effect immediately for new uploads.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      {/* File Size Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="h-5 w-5" />
            File Size Limitations
          </CardTitle>
          <CardDescription>
            Control the maximum file size and number of files that can be uploaded
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="maxFileSize">Maximum File Size (MB)</Label>
              <Input
                id="maxFileSize"
                type="number"
                min="1"
                max="1000"
                value={settings.maxFileSize}
                onChange={(e) => updateSetting('maxFileSize', parseInt(e.target.value) || 50)}
              />
              <p className="text-xs text-muted-foreground">
                Current limit: {formatFileSize(settings.maxFileSize)} per file
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="maxFiles">Maximum Files per Upload</Label>
              <Input
                id="maxFiles"
                type="number"
                min="1"
                max="50"
                value={settings.maxFilesPerUpload}
                onChange={(e) => updateSetting('maxFilesPerUpload', parseInt(e.target.value) || 10)}
              />
              <p className="text-xs text-muted-foreground">
                Users can upload up to {settings.maxFilesPerUpload} files at once
              </p>
            </div>
          </div>

          <Separator />

          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium">Storage Estimate</h4>
                <p className="text-sm text-muted-foreground">
                  Maximum storage per upload session
                </p>
              </div>
              <Badge variant="secondary" className="text-lg px-3 py-1">
                {getStorageEstimate()}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* File Type Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileCheck className="h-5 w-5" />
            Allowed File Types
          </CardTitle>
          <CardDescription>
            Manage which file types users can upload to the system
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Quick Category Toggles */}
          <div className="space-y-4">
            <h4 className="font-medium">File Type Categories</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Object.entries(FILE_TYPE_CATEGORIES).map(([category, types]) => {
                const allSelected = types.every(type => settings.allowedFileTypes.includes(type));
                const someSelected = types.some(type => settings.allowedFileTypes.includes(type));
                
                return (
                  <Button
                    key={category}
                    variant={allSelected ? "default" : someSelected ? "secondary" : "outline"}
                    size="sm"
                    onClick={() => toggleFileTypeCategory(category, types)}
                  >
                    {category}
                    {someSelected && !allSelected && (
                      <Badge variant="secondary" className="ml-1 text-xs">
                        {types.filter(type => settings.allowedFileTypes.includes(type)).length}
                      </Badge>
                    )}
                  </Button>
                );
              })}
            </div>
          </div>

          <Separator />

          {/* Selected File Types */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">Selected File Types ({settings.allowedFileTypes.length})</h4>
              <Badge variant="outline">
                {settings.allowedFileTypes.length} types allowed
              </Badge>
            </div>
            
            <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-3 border rounded-lg bg-gray-50">
              {settings.allowedFileTypes.map((type) => (
                <Badge
                  key={type}
                  variant="secondary"
                  className="cursor-pointer hover:bg-red-100 hover:text-red-800"
                  onClick={() => removeFileType(type)}
                >
                  .{type}
                  <button className="ml-1 hover:text-red-600">×</button>
                </Badge>
              ))}
            </div>
          </div>

          {/* Add Custom File Type */}
          <div className="space-y-2">
            <Label htmlFor="newFileType">Add Custom File Type</Label>
            <div className="flex gap-2">
              <Input
                id="newFileType"
                placeholder="e.g., dwg, ai, psd"
                value={newFileType}
                onChange={(e) => setNewFileType(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addFileType()}
              />
              <Button onClick={addFileType} disabled={!newFileType.trim()}>
                Add
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Enter file extension without the dot (e.g., "pdf" not ".pdf")
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Upload Behavior Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Upload Behavior
          </CardTitle>
          <CardDescription>
            Configure additional upload requirements and validation
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label>Require Description</Label>
              <p className="text-sm text-muted-foreground">
                Force users to add a description when uploading documents
              </p>
            </div>
            <Switch
              checked={settings.requireDescription}
              onCheckedChange={(checked) => updateSetting('requireDescription', checked)}
            />
          </div>

          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Security Note:</strong> All uploaded files are scanned for security. Executable files and scripts are automatically blocked regardless of these settings.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      {/* Save Settings */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium">Save Configuration</h4>
              <p className="text-sm text-muted-foreground">
                Apply these settings to all document uploads
              </p>
            </div>
            <Button onClick={saveSettings} disabled={saving}>
              {saving ? (
                <>
                  <Settings className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Save Settings
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}