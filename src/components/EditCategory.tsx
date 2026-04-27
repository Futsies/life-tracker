import { useState, useEffect } from 'react';
import { theme } from '../theme';

type EditCategoryModalProps = {
  category: { name: string, parent: string | null };
  currentColor: string;
  currentDecayRate: number;
  currentDecayFloor: number;
  onClose: () => void;
  onSave: (newName: string, newColor: string, newDecayRate: number, newDecayFloor: number) => void;
  onDeleteClick: () => void;
};

export default function EditCategoryModal({ category, currentColor, currentDecayRate, currentDecayFloor, onClose, onSave, onDeleteClick }: EditCategoryModalProps) {
  const [editNewName, setEditNewName] = useState(category.name);
  const [editColor, setEditColor] = useState(currentColor);
  const [editDecayRate, setEditDecayRate] = useState<number | string>(currentDecayRate);
  const [editDecayFloor, setEditDecayFloor] = useState<number | string>(currentDecayFloor);

  useEffect(() => {
    setEditNewName(category.name);
    setEditColor(currentColor);
    setEditDecayRate(currentDecayRate);
    setEditDecayFloor(currentDecayFloor);
  }, [category.name, currentColor, currentDecayRate, currentDecayFloor]);

  const handleSaveClick = () => {
    const finalRate = parseFloat(editDecayRate as string) || 0;
    const finalFloor = parseFloat(editDecayFloor as string) || 0;
    onSave(editNewName, editColor, finalRate, finalFloor);
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
      <div style={{ backgroundColor: theme.bgSecondary, padding: '30px', borderRadius: '8px', width: '450px', border: `1px solid ${theme.border}` }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
           <h3 style={{ margin: 0 }}>Edit Category</h3>
           <button onClick={onClose} style={{ backgroundColor: 'transparent', color: theme.textMuted, border: 'none', cursor: 'pointer', fontSize: '18px' }}>✕</button>
        </div>
        
        <div style={{ backgroundColor: theme.bgTertiary, padding: '15px', borderRadius: '8px', marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <label style={{ color: theme.textMuted, fontSize: '14px' }}>Rename Category</label>
            <input type="text" value={editNewName} onChange={(e) => setEditNewName(e.target.value)} style={{ width: '100%', boxSizing: 'border-box', padding: '10px', backgroundColor: theme.bgSecondary, border: `1px solid ${theme.border}`, color: theme.textMain, borderRadius: '4px' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', paddingTop: '10px', borderTop: `1px solid ${theme.border}` }}>
            <label style={{ color: theme.textMuted, fontSize: '14px' }}>Category Color</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <input type="color" value={editColor} onChange={(e) => setEditColor(e.target.value)} style={{ width: '40px', height: '40px', padding: '0', border: 'none', borderRadius: '4px', cursor: 'pointer', backgroundColor: 'transparent' }} />
              <span style={{ color: theme.textMuted, fontSize: '13px', fontStyle: 'italic' }}>* Subcategories share this color.</span>
            </div>
          </div>
          <p style={{ margin: 0, fontSize: '14px', paddingTop: '10px', borderTop: `1px solid ${theme.border}` }}><strong>Type:</strong> {category.parent ? `Subcategory of ${category.parent}` : 'Main Category'}</p>
        </div>

        <div style={{ backgroundColor: theme.bgTertiary, padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
          <h4 style={{ margin: '0 0 15px 0', color: theme.textMain }}>Punishment Mechanics</h4>
          <div style={{ display: 'flex', gap: '15px' }}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <label style={{ color: theme.textMuted, fontSize: '14px' }}>Daily Decay Rate (-)</label>
              <input 
                type="number" 
                step="1"
                value={editDecayRate} 
                onChange={(e) => setEditDecayRate(e.target.value)}
                style={{ width: '100%', boxSizing: 'border-box', padding: '10px', backgroundColor: theme.bgSecondary, border: `1px solid ${theme.border}`, color: theme.textMain, borderRadius: '4px' }} 
              />
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <label style={{ color: theme.textMuted, fontSize: '14px' }}>Hard Floor Limit</label>
              <input 
                type="number" 
                step="1"
                value={editDecayFloor} 
                onChange={(e) => setEditDecayFloor(e.target.value)}
                style={{ width: '100%', boxSizing: 'border-box', padding: '10px', backgroundColor: theme.bgSecondary, border: `1px solid ${theme.border}`, color: theme.textMain, borderRadius: '4px' }} 
              />
            </div>
          </div>
          <p style={{ color: theme.textMuted, fontSize: '12px', fontStyle: 'italic', margin: '10px 0 0 0' }}>
            Example: A decay of 1.5 will subtract 1.5 points every day until it hits the Floor Limit.
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
           <button type="button" onClick={onDeleteClick} style={{ backgroundColor: 'transparent', color: theme.danger, border: `1px solid ${theme.danger}`, cursor: 'pointer', padding: '10px 15px', borderRadius: '4px', fontWeight: 'bold' }}>Delete Category</button>
           
           <div style={{ display: 'flex', gap: '10px' }}>
             <button type="button" onClick={onClose} style={{ backgroundColor: theme.bgTertiary, color: theme.textMain, border: `1px solid ${theme.border}`, cursor: 'pointer', padding: '10px 20px', borderRadius: '4px', fontWeight: 'bold' }}>Close</button>
             <button type="button" onClick={handleSaveClick} disabled={editNewName.trim() === ''} style={{ backgroundColor: theme.accent, color: 'white', border: 'none', padding: '10px 25px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', opacity: (editNewName.trim() === '') ? 0.5 : 1 }}>Save</button>
           </div>
        </div>

      </div>
    </div>
  );
}