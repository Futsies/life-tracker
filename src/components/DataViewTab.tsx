import React, { useState, useEffect } from 'react';
import { loadCategoriesFromDb, loadCategoryColorsFromDb, loadLogsFromDb, saveLogToDb } from '../services/db';
import { TrackerData } from '../types';
import { theme } from '../theme';

interface DataViewTabProps {
  onDataSaved: () => Promise<void>;
}

export default function DataViewTab({ onDataSaved }: DataViewTabProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [columns, setColumns] = useState<string[]>([]);
  const [dates, setDates] = useState<string[]>([]);

  const [matrixState, setMatrixState] = useState<Record<string, Record<string, number>>>({});
  
  const [editedCells, setEditedCells] = useState<Record<string, boolean>>({});

  const [categories, setCategories] = useState<Record<string, string[]>>({});
  const [categoryColors, setCategoryColors] = useState<Record<string, string>>({});

  // Fetch data and assemble the spreadsheet grid
  const loadSpreadsheetData = async () => {
    setIsLoading(true);
    try {
      const loadedCats = await loadCategoriesFromDb();
      const loadedColors = await loadCategoryColorsFromDb();
      const rawLogs: TrackerData[] = await loadLogsFromDb();

      setCategories(loadedCats);
      setCategoryColors(loadedColors);

      const orderedTargets: string[] = [];
      Object.keys(loadedCats).forEach(parentCat => {
        // 1. Push the main parent category first
        orderedTargets.push(parentCat);
        
        // 2. If it has subcategories, push them immediately next to it
        if (loadedCats[parentCat] && loadedCats[parentCat].length > 0) {
          loadedCats[parentCat].forEach(subCat => {
            orderedTargets.push(subCat);
          });
        }
      });
      setColumns(orderedTargets);

      const dateSet = new Set<string>();
      const today = new Date();
      for (let i = 0; i <= 30; i++) {
        const d = new Date();
        d.setDate(today.getDate() - i);
        dateSet.add(d.toISOString().split('T')[0]);
      }
      rawLogs.forEach(log => {
        if (log.date) dateSet.add(log.date);
      });

      const sortedDates = Array.from(dateSet).sort((a, b) => b.localeCompare(a));
      setDates(sortedDates);

      const initialMatrix: Record<string, Record<string, number>> = {};
      sortedDates.forEach(dateStr => {
        initialMatrix[dateStr] = {};
        const existingRow = rawLogs.find(l => l.date === dateStr);
        orderedTargets.forEach(target => {
          initialMatrix[dateStr][target] = existingRow ? (existingRow[target] as number) || 0 : 0;
        });
      });

      setMatrixState(initialMatrix);
      setEditedCells({});
    } catch (error) {
      console.error("Failed to load spreadsheet data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSpreadsheetData();
  }, []);

  const getColumnColor = (colName: string) => {
    if (categoryColors[colName]) return categoryColors[colName];
    
    // If it's a subcategory, find its parent and inherit the color
    for (const parent of Object.keys(categories)) {
      if (categories[parent].includes(colName)) {
        return categoryColors[parent] || theme.accent;
      }
    }
    return theme.textMain; // Fallback default
  };

  // Handle cell input modifications smoothly in local state
  const handleCellChange = (date: string, target: string, valueStr: string) => {
    const numericVal = valueStr === '' ? 0 : parseFloat(valueStr);
    
    setMatrixState(prev => ({
      ...prev,
      [date]: {
        ...prev[date],
        [target]: numericVal
      }
    }));

    const cellKey = `${date}|${target}`;
    setEditedCells(prev => ({
      ...prev,
      [cellKey]: true
    }));
  };

  // Batch commit all edited cells
  const handleBatchSave = async () => {
    const edits = Object.keys(editedCells);
    if (edits.length === 0) return;

    setIsSaving(true);
    try {
      for (const cellKey of edits) {
        const [date, target] = cellKey.split('|');
        const value = matrixState[date][target];
        await saveLogToDb(date, target, value);
      }
      await onDataSaved();

      setSaveSuccess(true);
      setEditedCells({});
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (error) {
      alert("Batch save encountered an error: " + error);
    } finally {
      setIsSaving(false);
    }
  };

  const pendingCount = Object.keys(editedCells).length;

  if (isLoading) {
    return (
      <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: theme.textMuted }}>
        Loading Spreadsheet Matrix...
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '15px' }}>
      
      {/* TOP ACTION BAR */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        backgroundColor: theme.bgSecondary, 
        padding: '12px 20px', 
        borderRadius: '8px',
        flexShrink: 0
      }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '16px' }}>Data View Matrix</h3>
          <p style={{ margin: 0, fontSize: '12px', color: theme.textMuted }}>
            Bulk edit raw values directly. Modified cells highlight automatically.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          {pendingCount > 0 && (
            <span style={{ fontSize: '13px', color: theme.accent, fontWeight: 'bold' }}>
              {pendingCount} unsaved edit{pendingCount > 1 ? 's' : ''}
            </span>
          )}

          {saveSuccess && (
            <span style={{ fontSize: '13px', color: theme.success, fontWeight: 'bold' }}>
              ✓ Synced Successfully
            </span>
          )}

          <button
            onClick={loadSpreadsheetData}
            disabled={isSaving}
            style={{
              backgroundColor: theme.bgTertiary,
              color: theme.textMain,
              border: `1px solid ${theme.border}`,
              padding: '8px 15px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '13px'
            }}
          >
            Reset
          </button>

          <button
            onClick={handleBatchSave}
            disabled={pendingCount === 0 || isSaving}
            style={{
              backgroundColor: theme.accent,
              color: 'white',
              border: 'none',
              padding: '8px 20px',
              borderRadius: '4px',
              cursor: pendingCount === 0 ? 'not-allowed' : 'pointer',
              fontWeight: 'bold',
              fontSize: '13px',
              opacity: pendingCount === 0 ? 0.5 : 1,
              transition: 'opacity 0.2s ease'
            }}
          >
            {isSaving ? 'Syncing...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* SPREADSHEET CONTAINER */}
      <div style={{ 
        flex: 1, 
        overflow: 'auto', 
        backgroundColor: theme.bgSecondary, 
        borderRadius: '8px',
        border: `1px solid ${theme.border}`,
        position: 'relative'
      }}>
        <table style={{ 
          borderCollapse: 'separate', 
          borderSpacing: 0, 
          width: 'max-content', 
          textAlign: 'left',
          fontSize: '13px'
        }}>
          
          <thead>
            <tr>
              {/* FROZEN TOP-LEFT CORNER */}
              <th style={{
                position: 'sticky',
                top: 0,
                left: 0,
                backgroundColor: theme.bgTertiary,
                padding: '12px',
                borderBottom: `2px solid ${theme.border}`,
                borderRight: `2px solid ${theme.border}`,
                zIndex: 3,
                width: '110px',
                minWidth: '110px',
                color: theme.textMuted,
                fontWeight: 'bold',
                textTransform: 'uppercase',
                fontSize: '11px'
              }}>
                Date
              </th>

              {/* CATEGORY HEADERS */}
              {columns.map(col => {
                const colColor = getColumnColor(col);
                return (
                  <th key={col} style={{
                    position: 'sticky',
                    top: 0,
                    backgroundColor: theme.bgTertiary,
                    padding: '12px 15px', 
                    borderTop: `3px solid ${colColor}`, 
                    borderBottom: `2px solid ${theme.border}`,
                    borderRight: `1px solid ${theme.border}`,
                    zIndex: 2,
                    width: '120px',    
                    minWidth: '120px', 
                    fontWeight: 'bold',
                    color: colColor,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }} title={col}>
                    {col}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {dates.map(dateStr => (
              <tr key={dateStr} style={{ borderBottom: `1px solid ${theme.border}` }}>
                
                {/* FROZEN DATE COLUMN */}
                <td style={{
                  position: 'sticky',
                  left: 0,
                  backgroundColor: theme.bgTertiary,
                  padding: '10px 12px',
                  borderBottom: `1px solid ${theme.border}`,
                  borderRight: `2px solid ${theme.border}`,
                  zIndex: 1,
                  fontWeight: 'bold',
                  color: theme.textMuted,
                  whiteSpace: 'nowrap'
                }}>
                  {dateStr}
                </td>

                {/* EDITABLE INPUT CELLS */}
                {columns.map(col => {
                  const cellKey = `${dateStr}|${col}`;
                  const isEdited = editedCells[cellKey];
                  const val = matrixState[dateStr]?.[col];
                  const displayVal = val === 0 ? '' : val; 

                  return (
                    <td key={col} style={{
                      padding: 0,
                      borderBottom: `1px solid ${theme.border}`,
                      borderRight: `1px solid ${theme.border}`,
                      backgroundColor: isEdited ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                      transition: 'background-color 0.2s ease',
                      width: '120px',
                      minWidth: '120px'
                    }}>
                      <input
                        type="number"
                        step="1"
                        value={displayVal !== undefined ? displayVal : ''}
                        onChange={(e) => handleCellChange(dateStr, col, e.target.value)}
                        placeholder="-"
                        style={{
                          width: '100%',
                          boxSizing: 'border-box',
                          padding: '10px 15px',
                          border: 'none',
                          backgroundColor: 'transparent',
                          color: isEdited ? theme.accent : theme.textMain,
                          fontWeight: isEdited ? 'bold' : 'normal',
                          outline: 'none',
                          fontFamily: 'inherit',
                          fontSize: '13px',
                          textAlign: 'left'
                        }}
                      />
                    </td>
                  );
                })}

              </tr>
            ))}
          </tbody>

        </table>
      </div>

    </div>
  );
}