import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { X, Palette, Layout, Image as ImageIcon, Type, Info, Settings } from 'lucide-react';

export interface PageSettings {
  margins: {
    top: 'normal' | 'narrow' | 'wide';
    left: 'normal' | 'narrow' | 'wide';
    right: 'normal' | 'narrow' | 'wide';
    bottom: 'normal' | 'narrow' | 'wide';
  };
  background: {
    type: 'solid' | 'image';
    color: string;
    imageUrl?: string;
    opacity: number;
  };
  header: {
    enabled: boolean;
    content: string;
    textAlign: 'left' | 'center' | 'right';
    fontSize: 'small' | 'medium' | 'large';
    fontWeight: 'normal' | 'bold';
    color: string;
  };
  footer: {
    enabled: boolean;
    content: string;
    textAlign: 'left' | 'center' | 'right';
    fontSize: 'small' | 'medium' | 'large';
    fontWeight: 'normal' | 'bold';
    color: string;
  };
}

interface PagePropertiesProps {
  isOpen: boolean;
  onClose: () => void;
  pageSettings: PageSettings;
  onSettingsChange: (settings: PageSettings) => void;
}

const marginOptions = [
  { value: 'narrow', label: 'Narrow (0.5 inch)', inches: 0.5 },
  { value: 'normal', label: 'Normal (1 inch)', inches: 1.0 },
  { value: 'wide', label: 'Wide (1.5 inch)', inches: 1.5 }
];

export default function PageProperties({ isOpen, onClose, pageSettings, onSettingsChange }: PagePropertiesProps) {
  const [localSettings, setLocalSettings] = useState<PageSettings>(pageSettings);

  const updateSettings = (updates: Partial<PageSettings>) => {
    const newSettings = { ...localSettings, ...updates };
    setLocalSettings(newSettings);
    // Apply changes immediately for real-time preview
    onSettingsChange(newSettings);
  };

  const applySettings = () => {
    onSettingsChange(localSettings);
    onClose();
  };

  const updateMargins = (margin: keyof PageSettings['margins'], value: 'normal' | 'narrow' | 'wide') => {
    updateSettings({
      margins: {
        ...localSettings.margins,
        [margin]: value
      }
    });
  };

  const updateBackground = (updates: Partial<PageSettings['background']>) => {
    updateSettings({
      background: {
        ...localSettings.background,
        ...updates
      }
    });
  };

  const updateHeader = (updates: Partial<PageSettings['header']>) => {
    updateSettings({
      header: {
        ...localSettings.header,
        ...updates
      }
    });
  };

  const updateFooter = (updates: Partial<PageSettings['footer']>) => {
    updateSettings({
      footer: {
        ...localSettings.footer,
        ...updates
      }
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed top-0 right-0 h-full w-96 bg-white border-l border-gray-200 shadow-xl z-50 overflow-y-auto">
      <div className="p-6">
        {/* Professional Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Page Properties</h3>
              <p className="text-sm text-gray-500 mt-1">Configure A4 page layout and formatting</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              title="Close page properties"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          
          {/* Help Message */}
          <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-start space-x-2">
              <Info className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-1">A4 Page Configuration</p>
                <p>Configure margins, backgrounds, and headers/footers for your proposal template. All settings are optimized for A4 documents (210mm × 297mm).</p>
              </div>
            </div>
          </div>
        </div>

        <Tabs defaultValue="margins" className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-4">
            <TabsTrigger value="margins" className="text-xs flex items-center space-x-1">
              <Layout className="h-3 w-3" />
              <span>Margins</span>
            </TabsTrigger>
            <TabsTrigger value="background" className="text-xs flex items-center space-x-1">
              <Palette className="h-3 w-3" />
              <span>Background</span>
            </TabsTrigger>
            <TabsTrigger value="header" className="text-xs flex items-center space-x-1">
              <Type className="h-3 w-3" />
              <span>Header</span>
            </TabsTrigger>
            <TabsTrigger value="footer" className="text-xs flex items-center space-x-1">
              <Type className="h-3 w-3" />
              <span>Footer</span>
            </TabsTrigger>
          </TabsList>

          {/* Margins Tab */}
          <TabsContent value="margins" className="space-y-6">
            {/* Margins Help Message */}
            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
              <div className="flex items-start space-x-2">
                <Layout className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-green-800">
                  <p className="font-medium mb-1">Page Margins Configuration</p>
                  <p>Set individual margins for each side of the A4 page. Margins control the printable area and ensure proper document formatting for professional proposals.</p>
                </div>
              </div>
            </div>

            <Card className="p-4">
              <h4 className="text-sm font-semibold text-gray-900 mb-3">Page Margins</h4>
              <p className="text-xs text-gray-600 mb-4">
                Configure individual margins. Changes apply instantly to the A4 preview.
              </p>
              
              <div className="space-y-3">
                <div>
                  <Label htmlFor="top-margin">Top Margin</Label>
                  <Select 
                    value={localSettings.margins.top} 
                    onValueChange={(value) => updateMargins('top', value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {marginOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="left-margin">Left Margin</Label>
                  <Select 
                    value={localSettings.margins.left} 
                    onValueChange={(value) => updateMargins('left', value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {marginOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="right-margin">Right Margin</Label>
                  <Select 
                    value={localSettings.margins.right} 
                    onValueChange={(value) => updateMargins('right', value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {marginOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="bottom-margin">Bottom Margin</Label>
                  <Select 
                    value={localSettings.margins.bottom} 
                    onValueChange={(value) => updateMargins('bottom', value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {marginOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Margin Visual Feedback */}
              <div className="mt-4 p-3 bg-gray-50 rounded border">
                <div className="text-xs font-medium text-gray-700 mb-2">Current Margin Allocation</div>
                <div className="text-xs text-gray-600 grid grid-cols-2 gap-2">
                  <div>Top: {localSettings.margins.top} ({marginOptions.find(m => m.value === localSettings.margins.top)?.inches}" / {(marginOptions.find(m => m.value === localSettings.margins.top)?.inches || 1) * 25.4}mm)</div>
                  <div>Bottom: {localSettings.margins.bottom} ({marginOptions.find(m => m.value === localSettings.margins.bottom)?.inches}" / {(marginOptions.find(m => m.value === localSettings.margins.bottom)?.inches || 1) * 25.4}mm)</div>
                  <div>Left: {localSettings.margins.left} ({marginOptions.find(m => m.value === localSettings.margins.left)?.inches}" / {(marginOptions.find(m => m.value === localSettings.margins.left)?.inches || 1) * 25.4}mm)</div>
                  <div>Right: {localSettings.margins.right} ({marginOptions.find(m => m.value === localSettings.margins.right)?.inches}" / {(marginOptions.find(m => m.value === localSettings.margins.right)?.inches || 1) * 25.4}mm)</div>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* Background Tab */}
          <TabsContent value="background" className="space-y-6">
            {/* Background Help Message */}
            <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
              <div className="flex items-start space-x-2">
                <Palette className="h-4 w-4 text-purple-600 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-purple-800">
                  <p className="font-medium mb-1">Background Styling</p>
                  <p>Set professional backgrounds for your proposal pages. Choose solid colors or subtle background images to enhance your brand presentation.</p>
                </div>
              </div>
            </div>

            <Card className="p-4">
              <h4 className="text-sm font-semibold text-gray-900 mb-3">Page Background</h4>
              
              <div className="space-y-4">
                <div>
                  <Label>Background Type</Label>
                  <Select 
                    value={localSettings.background.type} 
                    onValueChange={(value) => updateBackground({ type: value as 'solid' | 'image' })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="solid">Solid Color</SelectItem>
                      <SelectItem value="image">Background Image</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {localSettings.background.type === 'solid' && (
                  <div>
                    <Label htmlFor="bg-color">Background Color</Label>
                    <div className="flex items-center space-x-2">
                      <Input
                        id="bg-color"
                        type="color"
                        value={localSettings.background.color}
                        onChange={(e) => updateBackground({ color: e.target.value })}
                        className="w-12 h-8 p-1 rounded"
                      />
                      <Input
                        value={localSettings.background.color}
                        onChange={(e) => updateBackground({ color: e.target.value })}
                        placeholder="#ffffff"
                        className="flex-1"
                      />
                    </div>
                  </div>
                )}

                {localSettings.background.type === 'image' && (
                  <div>
                    <Label htmlFor="bg-image">Background Image URL</Label>
                    <Input
                      id="bg-image"
                      value={localSettings.background.imageUrl || ''}
                      onChange={(e) => updateBackground({ imageUrl: e.target.value })}
                      placeholder="https://example.com/image.jpg"
                    />
                  </div>
                )}

                <div>
                  <Label htmlFor="bg-opacity">Background Opacity: {localSettings.background.opacity}%</Label>
                  <Input
                    id="bg-opacity"
                    type="range"
                    min="0"
                    max="100"
                    value={localSettings.background.opacity}
                    onChange={(e) => updateBackground({ opacity: parseInt(e.target.value) })}
                    className="w-full"
                  />
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* Header Tab */}
          <TabsContent value="header" className="space-y-6">
            {/* Header Help Message */}
            <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
              <div className="flex items-start space-x-2">
                <Type className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-yellow-800">
                  <p className="font-medium mb-1">Page Header Configuration</p>
                  <p>Add consistent headers to all pages with custom styling. Headers appear at the top and can include company names, logos, or document titles using merge fields.</p>
                </div>
              </div>
            </div>

            <Card className="p-4">
              <h4 className="text-sm font-semibold text-gray-900 mb-3">Page Header</h4>
              <p className="text-xs text-gray-600 mb-4">
                Header will occupy the first row of the grid when enabled
              </p>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="header-enabled">Enable Header</Label>
                  <Switch
                    id="header-enabled"
                    checked={localSettings.header.enabled}
                    onCheckedChange={(checked) => updateHeader({ enabled: checked })}
                  />
                </div>

                {localSettings.header.enabled && (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="header-content">Header Content</Label>
                      <Input
                        id="header-content"
                        value={localSettings.header.content}
                        onChange={(e) => updateHeader({ content: e.target.value })}
                        placeholder="Enter header text or merge fields like {{company_name}}"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>Text Alignment</Label>
                        <Select 
                          value={localSettings.header.textAlign} 
                          onValueChange={(value) => updateHeader({ textAlign: value as 'left' | 'center' | 'right' })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="left">Left</SelectItem>
                            <SelectItem value="center">Center</SelectItem>
                            <SelectItem value="right">Right</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label>Font Size</Label>
                        <Select 
                          value={localSettings.header.fontSize} 
                          onValueChange={(value) => updateHeader({ fontSize: value as 'small' | 'medium' | 'large' })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="small">Small (10px)</SelectItem>
                            <SelectItem value="medium">Medium (12px)</SelectItem>
                            <SelectItem value="large">Large (14px)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>Font Weight</Label>
                        <Select 
                          value={localSettings.header.fontWeight} 
                          onValueChange={(value) => updateHeader({ fontWeight: value as 'normal' | 'bold' })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="normal">Normal</SelectItem>
                            <SelectItem value="bold">Bold</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="header-color">Text Color</Label>
                        <div className="flex items-center space-x-2">
                          <Input
                            id="header-color"
                            type="color"
                            value={localSettings.header.color}
                            onChange={(e) => updateHeader({ color: e.target.value })}
                            className="w-12 h-8 p-1 rounded"
                          />
                          <Input
                            value={localSettings.header.color}
                            onChange={(e) => updateHeader({ color: e.target.value })}
                            placeholder="#000000"
                            className="flex-1 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </TabsContent>

          {/* Footer Tab */}
          <TabsContent value="footer" className="space-y-6">
            {/* Footer Help Message */}
            <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
              <div className="flex items-start space-x-2">
                <Type className="h-4 w-4 text-orange-600 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-orange-800">
                  <p className="font-medium mb-1">Page Footer Configuration</p>
                  <p>Add consistent footers to all pages with custom styling. Perfect for contact information, page numbers, or legal disclaimers using merge fields like {`{{page_number}}`}.</p>
                </div>
              </div>
            </div>

            <Card className="p-4">
              <h4 className="text-sm font-semibold text-gray-900 mb-3">Page Footer</h4>
              <p className="text-xs text-gray-600 mb-4">
                Footer will occupy the last row of the grid when enabled
              </p>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="footer-enabled">Enable Footer</Label>
                  <Switch
                    id="footer-enabled"
                    checked={localSettings.footer.enabled}
                    onCheckedChange={(checked) => updateFooter({ enabled: checked })}
                  />
                </div>

                {localSettings.footer.enabled && (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="footer-content">Footer Content</Label>
                      <Input
                        id="footer-content"
                        value={localSettings.footer.content}
                        onChange={(e) => updateFooter({ content: e.target.value })}
                        placeholder="Enter footer text or merge fields like {`{{page_number}}`}"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>Text Alignment</Label>
                        <Select 
                          value={localSettings.footer.textAlign} 
                          onValueChange={(value) => updateFooter({ textAlign: value as 'left' | 'center' | 'right' })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="left">Left</SelectItem>
                            <SelectItem value="center">Center</SelectItem>
                            <SelectItem value="right">Right</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label>Font Size</Label>
                        <Select 
                          value={localSettings.footer.fontSize} 
                          onValueChange={(value) => updateFooter({ fontSize: value as 'small' | 'medium' | 'large' })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="small">Small (10px)</SelectItem>
                            <SelectItem value="medium">Medium (12px)</SelectItem>
                            <SelectItem value="large">Large (14px)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>Font Weight</Label>
                        <Select 
                          value={localSettings.footer.fontWeight} 
                          onValueChange={(value) => updateFooter({ fontWeight: value as 'normal' | 'bold' })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="normal">Normal</SelectItem>
                            <SelectItem value="bold">Bold</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="footer-color">Text Color</Label>
                        <div className="flex items-center space-x-2">
                          <Input
                            id="footer-color"
                            type="color"
                            value={localSettings.footer.color}
                            onChange={(e) => updateFooter({ color: e.target.value })}
                            className="w-12 h-8 p-1 rounded"
                          />
                          <Input
                            value={localSettings.footer.color}
                            onChange={(e) => updateFooter({ color: e.target.value })}
                            placeholder="#000000"
                            className="flex-1 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Professional Summary */}
        <Card className="p-4 mt-6 bg-blue-50 border-blue-200">
          <div className="flex items-start space-x-2 mb-3">
            <Settings className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-semibold text-blue-900">Live Preview Active</h4>
              <p className="text-xs text-blue-700">All changes apply instantly to the A4 preview</p>
            </div>
          </div>
          <div className="text-xs text-blue-700 space-y-1">
            <div className="font-medium">Current Configuration:</div>
            <div>• Margins: Top({localSettings.margins.top}) Right({localSettings.margins.right}) Bottom({localSettings.margins.bottom}) Left({localSettings.margins.left})</div>
            <div>• Background: {localSettings.background.type === 'solid' ? `Color ${localSettings.background.color}` : 'Image'} ({localSettings.background.opacity}% opacity)</div>
            {localSettings.header.enabled && <div>• Header: "{localSettings.header.content || 'Header Content'}" ({localSettings.header.textAlign}, {localSettings.header.fontSize})</div>}
            {localSettings.footer.enabled && <div>• Footer: "{localSettings.footer.content || 'Footer Content'}" ({localSettings.footer.textAlign}, {localSettings.footer.fontSize})</div>}
          </div>
        </Card>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button onClick={applySettings}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}