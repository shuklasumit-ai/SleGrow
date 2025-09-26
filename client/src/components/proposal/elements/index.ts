export { TextElement, TextElementProperties } from './TextElement';
export { ImageElement, ImageElementProperties } from './ImageElement';
export { FieldElement, FieldElementProperties } from './FieldElement';
export { TableElement, TableElementProperties } from './TableElement';

// Element type definitions
export interface BaseElement {
  id: string;
  type: 'text' | 'image' | 'merge_field' | 'table';
  style: {
    gridRow: string;
    gridColumn: string;
  };
  showBorder?: boolean;
}

export interface TextElementData extends BaseElement {
  type: 'text';
  content?: string;
  fontSize?: number;
  color?: string;
  alignment?: 'left' | 'center' | 'right' | 'justify';
}

export interface ImageElementData extends BaseElement {
  type: 'image';
  src?: string;
  alt?: string;
  width?: number;
  height?: number;
  objectFit?: 'cover' | 'contain' | 'fill' | 'scale-down';
}

export interface FieldElementData extends BaseElement {
  type: 'merge_field';
  fieldType?: string;
  fieldName?: string;
  format?: string;
  fontSize?: number;
  color?: string;
  alignment?: 'left' | 'center' | 'right' | 'justify';
}

export interface TableElementData extends BaseElement {
  type: 'table';
  rows?: number;
  cols?: number;
  data?: string[][];
  hasHeader?: boolean;
  headerBgColor?: string;
  headerTextColor?: string;
  cellBgColor?: string;
  cellTextColor?: string;
}

export type ElementData = TextElementData | ImageElementData | FieldElementData | TableElementData;