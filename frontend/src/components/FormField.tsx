import type { ChangeEvent } from 'react';
import { getValueByPath, toInputDateValue } from '../utils';
import type { FieldConfig, OptionItem } from '../types';

interface FormFieldProps {
  field: FieldConfig;
  value: unknown;
  options?: OptionItem[];
  onChange: (fieldName: string, value: unknown) => void;
}

export function FormField({ field, value, options = [], onChange }: FormFieldProps) {
  const label = (
    <label className="field-label">
      <span>
        {field.label}
        {field.required ? ' *' : ''}
      </span>
      {field.helpText ? <small>{field.helpText}</small> : null}
    </label>
  );

  if (field.type === 'textarea') {
    return (
      <div className="field">
        {label}
        <textarea
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => onChange(field.name, event.target.value)}
        />
      </div>
    );
  }

  if (field.type === 'checkbox') {
    return (
      <label className="field checkbox-field">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(event) => onChange(field.name, event.target.checked)}
        />
        <span>{field.label}</span>
      </label>
    );
  }

  if (field.type === 'select' || field.type === 'multiselect') {
    const isMulti = field.type === 'multiselect';
    const selectValue = isMulti
      ? Array.isArray(value)
        ? value.map(String)
        : []
      : typeof value === 'string'
        ? value
        : '';

    return (
      <div className="field">
        {label}
        <select
          multiple={isMulti}
          value={selectValue}
          onChange={(event) => handleSelectChange(event, field.name, isMulti, onChange)}
        >
          {!isMulti ? <option value="">Не выбрано</option> : null}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  const inputType =
    field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text';
  const inputValue =
    field.type === 'date'
      ? toInputDateValue(value)
      : value === null || value === undefined
        ? ''
        : String(value);

  return (
    <div className="field">
      {label}
      <input
        type={inputType}
        value={inputValue}
        placeholder={field.placeholder}
        onChange={(event) => handleInputChange(event, field, onChange)}
      />
    </div>
  );
}

function handleInputChange(
  event: ChangeEvent<HTMLInputElement>,
  field: FieldConfig,
  onChange: (fieldName: string, value: unknown) => void,
) {
  const raw = event.target.value;

  if (field.type === 'number') {
    onChange(field.name, raw === '' ? '' : Number(raw));
    return;
  }

  if (field.type === 'date') {
    onChange(field.name, raw ? new Date(raw).toISOString() : '');
    return;
  }

  onChange(field.name, raw);
}

function handleSelectChange(
  event: ChangeEvent<HTMLSelectElement>,
  fieldName: string,
  isMulti: boolean,
  onChange: (fieldName: string, value: unknown) => void,
) {
  if (isMulti) {
    onChange(
      fieldName,
      Array.from(event.target.selectedOptions, (option) => option.value),
    );
    return;
  }

  onChange(fieldName, event.target.value);
}

export function isFieldVisible(field: FieldConfig, formState: Record<string, unknown>) {
  return field.visibleWhen ? field.visibleWhen(formState) : true;
}

export function buildPayload(fields: FieldConfig[], formState: Record<string, unknown>) {
  const payload: Record<string, unknown> = {};

  for (const field of fields) {
    if (!isFieldVisible(field, formState)) {
      continue;
    }

    const value = getValueByPath(formState, field.name);
    if (
      value === undefined ||
      value === null ||
      value === '' ||
      (Array.isArray(value) && value.length === 0)
    ) {
      continue;
    }

    assignPayloadValue(payload, field.name, value);
  }

  return payload;
}

function assignPayloadValue(payload: Record<string, unknown>, path: string, value: unknown) {
  const keys = path.split('.');
  let current: Record<string, unknown> = payload;

  keys.forEach((key, index) => {
    if (index === keys.length - 1) {
      current[key] = value;
      return;
    }

    const existing = current[key];
    if (!existing || typeof existing !== 'object' || Array.isArray(existing)) {
      current[key] = {};
    }
    current = current[key] as Record<string, unknown>;
  });
}
