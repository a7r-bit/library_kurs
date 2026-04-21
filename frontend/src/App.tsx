import { useEffect, useMemo, useState } from 'react';
import './App.css';
import { apiRequest } from './api';
import { analyticsConfigs, resourceConfigs } from './config';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { CrudPanel } from './components/CrudPanel';
import { Sidebar } from './components/Sidebar';
import type { OptionItem } from './types';

type Mode = 'crud' | 'analytics';

function App() {
  const [mode, setMode] = useState<Mode>('crud');
  const [activeCrudId, setActiveCrudId] = useState(
    resourceConfigs[0]?.id ?? '',
  );
  const [activeAnalyticsId, setActiveAnalyticsId] = useState(
    analyticsConfigs[0]?.id ?? '',
  );
  const [resources, setResources] = useState<
    Record<string, { items: Record<string, any>[]; total: number }>
  >({});
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});
  const [errorMap, setErrorMap] = useState<Record<string, string>>({});

  const activeResource = useMemo(
    () =>
      resourceConfigs.find((resource) => resource.id === activeCrudId) ??
      resourceConfigs[0],
    [activeCrudId],
  );

  const activeAnalytics = useMemo(
    () =>
      analyticsConfigs.find((item) => item.id === activeAnalyticsId) ??
      analyticsConfigs[0],
    [activeAnalyticsId],
  );

  const optionsMap = useMemo<Record<string, OptionItem[]>>(() => {
    return {
      faculties: toOptions(
        resources.faculties?.items ?? [],
        (item) => item.name,
      ),
      departments: toOptions(
        resources.departments?.items ?? [],
        (item) => item.name,
      ),
      studyGroups: toOptions(
        resources['study-groups']?.items ?? [],
        (item) => item.name,
      ),
      libraryPoints: toOptions(
        resources['library-points']?.items ?? [],
        (item) => item.name,
      ),
      authors: toOptions(
        resources.authors?.items ?? [],
        (item) => item.fullName,
      ),
      readers: toOptions(
        resources.readers?.items ?? [],
        (item) => `${item.lastName} ${item.firstName}`,
      ),
      publications: toOptions(
        resources.publications?.items ?? [],
        (item) => item.title,
      ),
      itemCopies: toOptions(
        resources['item-copies']?.items ?? [],
        (item) => item.inventoryNumber,
      ),
      loans: toOptions(resources.loans?.items ?? [], (item) => item.id),
    };
  }, [resources]);

  useEffect(() => {
    void Promise.all(
      resourceConfigs.map((resource) =>
        loadResource(resource.id, resource.endpoint),
      ),
    );
  }, []);

  async function loadResource(resourceId: string, endpoint: string) {
    setLoadingMap((current) => ({ ...current, [resourceId]: true }));
    setErrorMap((current) => ({ ...current, [resourceId]: '' }));

    try {
      const response = await apiRequest<{
        items: Record<string, any>[];
        total: number;
      }>(endpoint);
      setResources((current) => ({ ...current, [resourceId]: response }));
    } catch (error) {
      setErrorMap((current) => ({
        ...current,
        [resourceId]:
          error instanceof Error
            ? error.message
            : 'Не удалось загрузить данные',
      }));
    } finally {
      setLoadingMap((current) => ({ ...current, [resourceId]: false }));
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h1>Library Admin</h1>
          <p>CRUD и аналитика для библиотеки</p>
        </div>

        <div className="mode-switch">
          <button
            type="button"
            className={mode === 'crud' ? 'mode-button active' : 'mode-button'}
            onClick={() => setMode('crud')}
          >
            CRUD
          </button>
          <button
            type="button"
            className={
              mode === 'analytics' ? 'mode-button active' : 'mode-button'
            }
            onClick={() => setMode('analytics')}
          >
            Аналитика
          </button>
        </div>

        {mode === 'crud' ? (
          <Sidebar
            title="Сущности"
            items={resourceConfigs.map((resource) => ({
              id: resource.id,
              title: resource.title,
            }))}
            activeId={activeCrudId}
            onSelect={setActiveCrudId}
          />
        ) : (
          <Sidebar
            title="Отчёты"
            items={analyticsConfigs.map((item) => ({
              id: item.id,
              title: item.title,
            }))}
            activeId={activeAnalyticsId}
            onSelect={setActiveAnalyticsId}
          />
        )}
      </aside>

      <main className="content">
        {mode === 'crud' && activeResource ? (
          <CrudPanel
            config={activeResource}
            optionsMap={optionsMap}
            data={resources[activeResource.id] ?? { items: [], total: 0 }}
            loading={Boolean(loadingMap[activeResource.id])}
            error={errorMap[activeResource.id] ?? ''}
            onReload={() =>
              loadResource(activeResource.id, activeResource.endpoint)
            }
          />
        ) : null}

        {mode === 'analytics' && activeAnalytics ? (
          <AnalyticsPanel config={activeAnalytics} optionsMap={optionsMap} />
        ) : null}
      </main>
    </div>
  );
}

function toOptions(
  items: Record<string, any>[],
  labelResolver: (item: Record<string, any>) => string,
): OptionItem[] {
  return items.map((item) => ({
    value: String(item.id),
    label: labelResolver(item),
  }));
}

export default App;
