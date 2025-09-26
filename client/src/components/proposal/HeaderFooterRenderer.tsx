import React from 'react';

interface HeaderFooterSettings {
  enabled: boolean;
  content: string;
  textAlign: 'left' | 'center' | 'right';
  fontSize: 'small' | 'medium' | 'large';
  fontWeight: 'normal' | 'bold';
  color: string;
}

interface HeaderFooterRendererProps {
  type: 'header' | 'footer';
  settings: HeaderFooterSettings;
  gridCols: number;
  gridRows?: number;
  isEditor?: boolean;
  marginStyle?: React.CSSProperties;
}

const HeaderFooterRenderer: React.FC<HeaderFooterRendererProps> = ({
  type,
  settings,
  gridCols,
  gridRows,
  isEditor = false,
  marginStyle = {}
}) => {
  if (!settings.enabled) return null;

  // Determine alignment classes
  const alignmentClass = 
    settings.textAlign === 'center' ? 'justify-center' :
    settings.textAlign === 'right' ? 'justify-end' : 'justify-start';

  // Determine font size classes
  const fontSizeClass = 
    settings.fontSize === 'small' ? 'text-xs' :
    settings.fontSize === 'large' ? 'text-base' : 'text-sm';

  // Determine font weight classes
  const fontWeightClass = settings.fontWeight === 'bold' ? 'font-bold' : 'font-medium';

  // Base classes
  const baseClasses = `flex items-center ${alignmentClass} ${fontSizeClass} ${fontWeightClass}`;

  // Style object
  const style: React.CSSProperties = {
    minHeight: '32px',
    padding: '6px',
    color: settings.color || '#374151',
    ...marginStyle
  };

  if (isEditor) {
    // Editor version - part of the grid
    return (
      <div 
        className={`${baseClasses} ${
          type === 'header' ? 'border-b' : 'border-t'
        } border-gray-300`}
        style={{ 
          ...style,
          gridColumn: `1 / span ${gridCols}`,
          gridRow: type === 'header' ? '1' : gridRows?.toString()
        }}
        dangerouslySetInnerHTML={{ __html: settings.content || `${type.charAt(0).toUpperCase() + type.slice(1)} Content` }}
      />
    );
  } else {
    // Preview version - absolute positioned
    return (
      <div 
        className={`absolute ${
          type === 'header' ? 'top-0' : 'bottom-0'
        } left-0 right-0 ${
          type === 'header' ? 'border-b' : 'border-t'
        } border-gray-200 p-2`}
        style={marginStyle}
      >
        <div 
          className={baseClasses}
          style={{
            textAlign: settings.textAlign || 'left',
            color: settings.color || '#374151'
          }}
          dangerouslySetInnerHTML={{ __html: settings.content }} 
        />
      </div>
    );
  }
};

export default HeaderFooterRenderer;