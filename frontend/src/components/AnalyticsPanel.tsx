import { useMemo, useState } from 'react';
import { apiRequest, buildQueryString } from '../api';
import { getValueByPath, setValueByPath } from '../utils';
import type { AnalyticsConfig, OptionItem } from '../types';
import { FormField, isFieldVisible } from './FormField';

interface AnalyticsPanelProps {
  config: AnalyticsConfig;
  optionsMap: Record<string, OptionItem[]>;
}

export function AnalyticsPanel({ config, optionsMap }: AnalyticsPanelProps) {
  const [formState, setFormState] = useState<Record<string, unknown>>({});
  const [result, setResult] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const visibleFields = useMemo(
    () => config.fields.filter((field) => isFieldVisible(field, formState)),
    [config.fields, formState],
  );

  const handleRun = async () => {
    setLoading(true);
    setError('');

    try {
      const endpoint =
        typeof config.endpoint === 'function' ? config.endpoint(formState) : config.endpoint;
      const query = buildQueryString(formState);
      const data = await apiRequest(`${endpoint}${query}`);
      setResult(data);
    } catch (runError) {
      setError(runError instanceof Error ? runError.message : 'Не удалось выполнить запрос');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>{config.title}</h2>
          <p>{config.description}</p>
        </div>
        <div className="panel-actions">
          <button type="button" onClick={handleRun} disabled={loading}>
            Выполнить
          </button>
        </div>
      </div>

      <div className="analytics-layout">
        <div className="crud-form-card">
          <h3>Параметры</h3>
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
        </div>

        <div className="crud-table-card">
          <h3>Результат</h3>
          {loading ? <p>Загрузка...</p> : null}
          {error ? <p className="error-text">{error}</p> : null}
          {!loading && !error ? (
            <pre className="result-view">{JSON.stringify(result, null, 2)}</pre>
          ) : null}
        </div>
      </div>
    </section>
  );
}
