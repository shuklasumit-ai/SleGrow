# Professional Enterprise-Grade Dialog Box UI Standard

## Standard Prompt for Consistent Dialog Design

When creating or updating any dialog box component in the application, use the following professional enterprise-grade UI pattern:

### Dialog Container Structure
```jsx
<Dialog open={open} onOpenChange={onOpenChange}>
  <DialogContent className="max-w-4xl max-h-[95vh] overflow-hidden flex flex-col">
    {/* Header Section */}
    <DialogHeader className="flex-shrink-0 border-b pb-4">
      <DialogTitle className="flex items-center gap-3 text-xl font-bold text-gray-900">
        <div className="flex items-center justify-center w-10 h-10 bg-blue-100 rounded-lg">
          <IconComponent className="h-5 w-5 text-blue-600" />
        </div>
        Dialog Title
      </DialogTitle>
      <DialogDescription className="text-sm text-gray-600 mt-2">
        Comprehensive description explaining the purpose and functionality
      </DialogDescription>
    </DialogHeader>

    {/* Scrollable Content Section */}
    <div className="flex-1 overflow-y-auto px-1">
      <div className="space-y-6 py-2">
        
        {/* Content Cards - Each section as professional card */}
        <div className="bg-white rounded-lg border shadow-sm">
          <div className="p-4 border-b bg-gray-50 rounded-t-lg">
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <SectionIcon className="h-4 w-4" />
              Section Title
            </h3>
          </div>
          <div className="p-4">
            {/* Section content */}
          </div>
        </div>

        {/* Conditional sections with same card pattern */}
        
      </div>
    </div>

    {/* Footer Section */}
    <DialogFooter className="flex-shrink-0 border-t pt-4 bg-gray-50 flex justify-between items-center">
      <div className="flex items-center text-sm text-gray-500">
        {/* Status information */}
      </div>
      <div className="flex gap-3">
        <Button variant="outline" className="px-6">Cancel</Button>
        <Button className="bg-blue-600 hover:bg-blue-700 text-white px-6">
          Primary Action
        </Button>
      </div>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

### Key Design Principles

1. **Professional Header**: Icon in colored rounded background, large title, descriptive subtitle
2. **Card-Based Sections**: Each functional area is a separate card with header and content
3. **Scrollable Content**: Middle section scrolls while header and footer remain fixed
4. **Consistent Spacing**: 6-unit spacing between cards, 4-unit padding within cards
5. **Professional Footer**: Status info on left, action buttons on right
6. **Color Scheme**: Blue accent colors, gray backgrounds, consistent text hierarchy

### Information Cards Pattern

For informational content (settings, alerts, etc.):
```jsx
<div className="bg-blue-50 rounded-lg border border-blue-200">
  <div className="p-4 border-b border-blue-200 bg-blue-100 rounded-t-lg">
    <h3 className="text-sm font-semibold text-blue-900 flex items-center gap-2">
      <AlertTriangle className="h-4 w-4" />
      Information Title
    </h3>
  </div>
  <div className="p-4 space-y-3">
    {/* Information content */}
  </div>
</div>
```

### Form Field Standards

- Labels: `className="text-sm font-medium text-gray-700"`
- Select triggers: `className="mt-1"`
- Required indicators: Red asterisk with `<span className="text-red-500 ml-1">*</span>`
- Help text: `className="text-xs text-gray-500 mt-1"`

### Badge System

Use consistent badge styling:
```jsx
<Badge variant="secondary" className="text-xs">
  {content.toUpperCase()}
</Badge>
```

This standard ensures all dialog boxes maintain professional enterprise-grade appearance and consistent user experience across the entire application.