import { useState } from 'react';
import { theme } from '../theme';

export default function CategoryTreeView({ 
  categories,
  categoryColors,
  onEditClick,
  onReorder,
  onAddClick
}: { 
  categories: Record<string, string[]>, 
  onEditClick: (name: string, parent: string | null) => void,
  categoryColors: Record<string, string>,
  onReorder: (source: {name: string, parent: string | null}, target: {name: string, parent: string | null}) => void,
  onAddClick: () => void
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [draggedItem, setDraggedItem] = useState<{name: string, parent: string | null} | null>(null);
  const [dragOverItem, setDragOverItem] = useState<string | null>(null);

  const toggleExpand = (parent: string, e: React.MouseEvent) => {
    e.stopPropagation(); 
    setExpanded(prev => ({ ...prev, [parent]: !prev[parent] }));
  };

  const handleDragStart = (e: React.DragEvent, name: string, parent: string | null) => {
    e.stopPropagation();
    e.dataTransfer.setData('text/plain', name); 
    e.dataTransfer.effectAllowed = 'move';
    setDraggedItem({ name, parent });
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDragOver = (e: React.DragEvent, name: string) => {
    e.preventDefault(); 
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    setDragOverItem(name);
  };

  const handleDrop = (e: React.DragEvent, name: string, parent: string | null) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverItem(null); 
    if (draggedItem) {
      onReorder(draggedItem, { name, parent });
      setDraggedItem(null);
    }
  };

  const handleTreeDragLeave = () => {
    setDragOverItem(null);
  };

  return (
    <div 
      onDragLeave={handleTreeDragLeave}
      onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }} 
      onDragEnter={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }}
      style={{ backgroundColor: theme.bgSecondary, borderRadius: '8px', padding: '20px', minHeight: '100%' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h3 style={{ margin: 0, color: theme.textMain }}>Life Structure</h3>
        <button 
          onClick={onAddClick} 
          style={{ backgroundColor: 'transparent', color: theme.accent, border: `1px solid ${theme.accent}`, padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', transition: 'background-color 0.2s' }}
          onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'rgba(88, 101, 242, 0.1)'}
          onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
        >
          + Add Category
        </button>
      </div>
      
      {Object.keys(categories).length === 0 ? (
        <p style={{ color: theme.textMuted }}>No categories created yet.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {Object.entries(categories).map(([parent, subs]) => {
            const isOpen = expanded[parent];
            const isDragOver = dragOverItem === parent;

            return (
              <div key={parent}>
                <div 
                  draggable
                  onDragStart={(e) => handleDragStart(e, parent, null)}
                  onDragEnter={handleDragEnter}
                  onDragOver={(e) => handleDragOver(e, parent)}
                  onDrop={(e) => handleDrop(e, parent, null)}
                  style={{ 
                    padding: '8px 12px', backgroundColor: isDragOver ? theme.bgMain : theme.bgTertiary, borderLeft: `4px solid ${theme.accent}`, borderRadius: '4px', 
                    display: 'flex', alignItems: 'center', gap: '10px', border: isDragOver ? `2px dashed ${theme.accent}` : '2px solid transparent', cursor: 'grab'
                  }}
                >
                  {subs.length > 0 ? (
                    <button onClick={(e) => toggleExpand(parent, e)} style={{ background: 'none', border: 'none', color: theme.textMuted, cursor: 'pointer', fontSize: '12px', padding: '5px', width: '24px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                      {isOpen ? '▼' : '▶'}
                    </button>
                  ) : <span style={{ width: '24px' }}></span>}
                  
                  <div style={{ fontWeight: 'bold', flex: 1 }}>
                    <span style={{ fontSize: '18px', marginRight: '8px', color: categoryColors[parent] || theme.accent }}>❖</span>
                    {parent}
                  </div>

                  <button onClick={() => onEditClick(parent, null)} style={{ background: 'none', border: 'none', color: theme.textMuted, cursor: 'pointer', padding: '5px', fontSize: '18px', fontWeight: 'bold' }}>
                    ⋮
                  </button>
                </div>
                
                {isOpen && subs.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px', marginLeft: '36px', borderLeft: `2px solid ${theme.border}`, paddingLeft: '15px' }}>
                    {subs.map(sub => {
                      const isSubDragOver = dragOverItem === sub;
                      return (
                        <div 
                          key={sub}
                          draggable
                          onDragStart={(e) => handleDragStart(e, sub, parent)}
                          onDragEnter={handleDragEnter}
                          onDragOver={(e) => handleDragOver(e, sub)}
                          onDrop={(e) => handleDrop(e, sub, parent)}
                          style={{ 
                            padding: '8px 12px', backgroundColor: isSubDragOver ? theme.bgMain : theme.bgTertiary, borderRadius: '4px', cursor: 'grab', color: theme.textMuted, 
                            display: 'flex', alignItems: 'center', gap: '10px', border: isSubDragOver ? `2px dashed ${theme.accentHover}` : '2px solid transparent'
                          }}
                        >
                          <span style={{ fontSize: '14px' }}>↳</span> 
                          <div style={{ flex: 1 }}>{sub}</div>
                        
                          <button onClick={() => onEditClick(sub, parent)} style={{ background: 'none', border: 'none', color: theme.textMuted, cursor: 'pointer', padding: '5px', fontSize: '18px', fontWeight: 'bold' }}>
                            ⋮
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}