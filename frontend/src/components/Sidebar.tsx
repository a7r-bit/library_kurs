interface SidebarItem {
  id: string;
  title: string;
}

interface SidebarProps {
  title: string;
  items: SidebarItem[];
  activeId: string;
  onSelect: (id: string) => void;
}

export function Sidebar({ title, items, activeId, onSelect }: SidebarProps) {
  return (
    <div className="sidebar-section">
      <h2>{title}</h2>
      <div className="sidebar-items">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={item.id === activeId ? 'sidebar-button active' : 'sidebar-button'}
            onClick={() => onSelect(item.id)}
          >
            {item.title}
          </button>
        ))}
      </div>
    </div>
  );
}
