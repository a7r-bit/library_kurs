export type FieldType =
  | 'text'
  | 'number'
  | 'date'
  | 'checkbox'
  | 'select'
  | 'multiselect'
  | 'textarea';

export interface OptionItem {
  label: string;
  value: string;
}

export interface FieldConfig {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  helpText?: string;
  options?: OptionItem[];
  optionsKey?: string;
  placeholder?: string;
  visibleWhen?: (formState: Record<string, unknown>) => boolean;
}

export interface ResourceConfig {
  id: string;
  title: string;
  endpoint: string;
  columns: Array<{
    key: string;
    label: string;
  }>;
  fields: FieldConfig[];
  toFormState?: (item: Record<string, any>) => Record<string, unknown>;
}

export interface AnalyticsConfig {
  id: string;
  title: string;
  description: string;
  endpoint: string | ((values: Record<string, unknown>) => string);
  fields: FieldConfig[];
}
