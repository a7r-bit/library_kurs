import { useMemo, useState } from 'react';
import { apiRequest } from '../api';
import { getValueByPath, setValueByPath, formatDisplayValue } from '../utils';
import type { OptionItem, ResourceConfig } from '../types';
import { buildPayload, FormField, isFieldVisible } from './FormField';

interface CrudPanelProps {
  config: ResourceConfig;
  optionsMap: Record<string, OptionItem[]>;
  data: {
    items: Record<string, any>[];
    total: number;
  };
  loading: boolean;
  error: string;
  onReload: () => Promise<void>;
}

export function CrudPanel({
  config,
  optionsMap,
  data,
  loading,
  error,
  onReload,
}: CrudPanelProps) {
  const [formState, setFormState] = useState<Record<string, unknown>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string>('');

  const items = data.items ?? [];
  const total = data.total ?? items.length;

  const visibleFields = useMemo(
    () => config.fields.filter((field) => isFieldVisible(field, formState)),
    [config.fields, formState],
  );

  const handleEdit = (item: Record<string, any>) => {
    setSelectedId(String(item.id));
    setLocalError('');
    setFormState(config.toFormState ? config.toFormState(item) : item);
  };

  const handleReset = () => {
    setSelectedId(null);
    setFormState({});
    setLocalError('');
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setLocalError('');

    try {
      const payload = buildPayload(config.fields, formState);
      const path = selectedId ? `${config.endpoint}/${selectedId}` : config.endpoint;

      await apiRequest(path, {
        method: selectedId ? 'PATCH' : 'POST',
        body: payload,
      });

      handleReset();
      await onReload();
    } catch (submissionError) {
      setLocalError(
        submissionError instanceof Error ? submissionError.message : 'Не удалось сохранить запись',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm('Удалить запись?');
    if (!confirmed) {
      return;
    }

    setSubmitting(true);
    setLocalError('');
    try {
      await apiRequest(`${config.endpoint}/${id}`, { method: 'DELETE' });
      if (selectedId === id) {
        handleReset();
      }
      await onReload();
    } catch (deleteError) {
      setLocalError(deleteError instanceof Error ? deleteError.message : 'Не удалось удалить запись');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>{config.title}</h2>
          <p>Записей: {total}</p>
        </div>
        <div className="panel-actions">
          <button type="button" onClick={onReload}>
            Обновить
          </button>
          <button type="button" onClick={handleReset}>
            Новая запись
          </button>
        </div>
      </div>

      <div className="crud-layout">
        <div className="crud-table-card">
          {loading ? <p>Загрузка...</p> : null}
          {error ? <p className="error-text">{error}</p> : null}
          {!loading && !error ? (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    {config.columns.map((column) => (
                      <th key={column.key}>{column.label}</th>
                    ))}
                    <th>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={String(item.id)}>
                      {config.columns.map((column) => (
                        <td key={column.key}>{formatDisplayValue(getValueByPath(item, column.key))}</td>
                      ))}
                      <td>
                        <div className="row-actions">
                          <button type="button" onClick={() => handleEdit(item)}>
                            Изменить
                          </button>
                          <button type="button" className="danger" onClick={() => handleDelete(String(item.id))}>
                            Удалить
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>

        <div className="crud-form-card">
          <h3>{selectedId ? 'Редактирование' : 'Создание'}</h3>
          <div className="form-grid">
            {visibleFields.map((field) => (
              <FormField
                key={field.name}
                field={field}
                value={getValueByPath(formState, field.name)}
                options={field.options ?? (field.optionsKey ? optionsMap[field.optionsKey] ?? [] : [])}
                onChange={(fieldName, value) =>
                  setFormState((current) => setValueByPath(current, fieldName, value))
                }
              />
            ))}
          </div>
          {localError ? <p className="error-text">{localError}</p> : null}
          <div className="form-actions">
            <button type="button" onClick={handleSubmit} disabled={submitting}>
              {selectedId ? 'Сохранить' : 'Создать'}
            </button>
            <button type="button" className="secondary" onClick={handleReset} disabled={submitting}>
              Очистить
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
