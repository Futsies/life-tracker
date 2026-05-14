import { useState, useEffect, useRef } from 'react';
import { 
  initializeDatabase, loadCategoriesFromDb, loadLogsFromDb, 
  saveCategoryToDb, saveLogToDb, saveCategoryOrder,
  renameCategoryInDb, deleteCategoryFromDb,
  loadCategoryColorsFromDb, updateCategoryColorInDb,
  loadCategoryDecaySettingsFromDb, updateCategoryDecaySettingsInDb,
  saveDailyNote, loadDailyNote, savePermanentNote, loadPermanentNote,
} from '../services/db';

// Modular Component Imports
import ChartView from './ChartView';
import TableView from './TableView';
import CategoryTreeView from './CategoryTreeView';
import EditCategoryModal from './EditCategory';
import DateTimelinePicker from './DateTimelinePicker';
import JournalingTab from './JournalingTab';
import DataViewTab from './DataViewTab';
import ProblemSolvingTab from './ProblemSolvingTab';
import RankingTab from './RankingTab';
import NavMenuDrawer from './NavMenuDrawer';

import { TrackerData } from '../types';
import { theme } from '../theme';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('main'); 
  
  // Modals
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [isAddCategoryModalOpen, setIsAddCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<{name: string, parent: string | null} | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<{name: string, parent: string | null} | null>(null);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isCalculatingDecay, setIsCalculatingDecay] = useState(false);
  const [chartData, setChartData] = useState<TrackerData[]>([]);

  const [categories, setCategories] = useState<Record<string, string[]>>({});
  const [categoryColors, setCategoryColors] = useState<Record<string, string>>({});
  const [categoryDecay, setCategoryDecay] = useState<Record<string, {rate: number, floor: number}>>({});
  
  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]); 
  const [selectedParent, setSelectedParent] = useState('');
  const [logTarget, setLogTarget] = useState('');
  const [logValue, setLogValue] = useState('');

  const [newParentName, setNewParentName] = useState('');
  const [targetParentForSub, setTargetParentForSub] = useState('');
  const [newSubName, setNewSubName] = useState('');

  const [journalDate, setJournalDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [journalNote, setJournalNote] = useState<string>('');
  const [isSavingNote, setIsSavingNote] = useState(false);

  const [permanentNote, setPermanentNote] = useState<string>('');
  const [isSavingPermanentNote, setIsSavingPermanentNote] = useState(false);

  const dailyDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const permDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [showDailyNote, setShowDailyNote] = useState(false);
  const [showPermNote, setShowPermNote] = useState(false);

  const [isNavDrawerOpen, setIsNavDrawerOpen] = useState(false);

  // --- DECAY ---
  const processDecayTimeline = (rawLogs: TrackerData[], loadedCategories: Record<string, string[]>, loadedDecay: Record<string, {rate: number, floor: number}>) => {
    if (rawLogs.length === 0) return [];

    const sortedLogs = [...rawLogs].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const startDate = new Date(sortedLogs[0].date);
    const endDate = new Date(); 
    
    const allDates: string[] = [];
    for (let d = startDate; d <= endDate; d.setDate(d.getDate() + 1)) {
      allDates.push(d.toISOString().split('T')[0]);
    }

    let runningTotals: Record<string, number> = {};

    const processedTimeline = allDates.map(dateStr => {
      const dayLog = sortedLogs.find(l => l.date === dateStr) || { date: dateStr };
      const processedRow: TrackerData = { date: dateStr };

      Object.keys(loadedCategories).forEach(parentCat => {
        const subs = loadedCategories[parentCat];

        let parentLogged = (dayLog[parentCat] as number) || 0;
        let parentCurrent = runningTotals[parentCat] || 0;
        
        if (parentLogged !== 0) {
          parentCurrent += parentLogged;
        } else {
          const rate = loadedDecay[parentCat]?.rate || 0;
          const floor = loadedDecay[parentCat]?.floor || 0;
          if (rate > 0) {
            parentCurrent -= rate;
            if (parentCurrent < floor) parentCurrent = floor; 
          }
        }
        runningTotals[parentCat] = parentCurrent;
        let totalDailyValue = parentCurrent; 

        subs.forEach(sub => {
          let subLogged = (dayLog[sub] as number) || 0;
          let subCurrent = runningTotals[sub] || 0;

          if (subLogged !== 0) {
            subCurrent += subLogged;
          } else {
            const subRate = loadedDecay[sub]?.rate || 0;
            const subFloor = loadedDecay[sub]?.floor || 0;
            if (subRate > 0) {
              subCurrent -= subRate;
              if (subCurrent < subFloor) subCurrent = subFloor;
            }
          }
          runningTotals[sub] = subCurrent;
          totalDailyValue += subCurrent;
        });

        processedRow[parentCat] = totalDailyValue;
      });

      return processedRow;
    });

    return processedTimeline;
  };

  const loadData = async (isInitialLoad = false) => {
    if (isInitialLoad) setIsLoading(true); 
    
    try {
      await initializeDatabase();
      const loadedCats = await loadCategoriesFromDb();
      const loadedColors = await loadCategoryColorsFromDb();
      const loadedDecay = await loadCategoryDecaySettingsFromDb();
      const rawLogs = await loadLogsFromDb();

      setCategories(loadedCats);
      setCategoryColors(loadedColors);
      setCategoryDecay(loadedDecay);

      if (isInitialLoad) {
        setIsCalculatingDecay(true);
        await new Promise(resolve => setTimeout(resolve, 1000)); 
      }
      
      const processedChartData = processDecayTimeline(rawLogs, loadedCats, loadedDecay);
      setChartData(processedChartData);

    } catch (error) {
      console.error("Failed to load database:", error);
    } finally {
      if (isInitialLoad) {
        setIsCalculatingDecay(false);
        setIsLoading(false);
      }
    }
  };

  useEffect(() => { loadData(true); }, []); 

  useEffect(() => {
    const parentKeys = Object.keys(categories);
    if (!parentKeys.includes(selectedParent) && parentKeys.length > 0) {
      setSelectedParent(parentKeys[0]);
      setLogTarget(parentKeys[0]);
    }
    if (!parentKeys.includes(targetParentForSub) && parentKeys.length > 0) {
        setTargetParentForSub(parentKeys[0]);
    }
  }, [categories]);

  const isNameTaken = (nameToCheck: string) => {
    const allParents = Object.keys(categories);
    const allSubs = Object.values(categories).flat();
    return allParents.includes(nameToCheck) || allSubs.includes(nameToCheck);
  };

  const handleParentChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedParent(e.target.value);
    setLogTarget(e.target.value);
  };

  const handleSaveLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logValue) return;
    try {
      await saveLogToDb(logDate, logTarget, parseFloat(logValue));
      await loadData(); 
      if (isLogModalOpen) setIsLogModalOpen(false); 
      setLogValue(''); 
    } catch (err) { alert("Failed to save log: " + err); }
  };

  const handleAddParentCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newParentName) return; 
    if (isNameTaken(newParentName)) return alert(`The name "${newParentName}" is already in use.`);
    try {
      await saveCategoryToDb(newParentName, ''); 
      await updateCategoryColorInDb(newParentName, theme.accent);
      await loadData();
      setNewParentName('');
      setIsAddCategoryModalOpen(false);
    } catch (err) { alert("Failed to create category: " + err); }
  };

  const handleAddSubcategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubName || !targetParentForSub) return;
    if (isNameTaken(newSubName)) return alert(`The name "${newSubName}" is already in use.`);
    try {
      await saveCategoryToDb(newSubName, targetParentForSub);
      await loadData();
      setNewSubName('');
      setIsAddCategoryModalOpen(false);
    } catch (err) { alert("Failed to create subcategory: " + err); }
  };

  const handleEditSave = async (newName: string, newColor: string, newDecayRate: number, newDecayFloor: number) => {
    if (!editingCategory) return;

    const oldName = editingCategory.name;
    const parentName = editingCategory.parent || newName;

    if (newName !== oldName) {
      if (isNameTaken(newName)) return alert(`The name "${newName}" is already in use.`);
      try { await renameCategoryInDb(oldName, newName); } 
      catch (err) { return alert("Failed to rename: " + err); }
    }

    try {
      await updateCategoryColorInDb(parentName, newColor);
      await updateCategoryDecaySettingsInDb(newName !== oldName ? newName : oldName, newDecayRate, newDecayFloor);

      setEditingCategory(null);
      await loadData(); 
    } catch (err) { alert("Failed to update settings: " + err); }
  };

  const executeDelete = async () => {
    if (!categoryToDelete) return;
    try {
      await deleteCategoryFromDb(categoryToDelete.name);
      setCategoryToDelete(null);
      setEditingCategory(null);
      await loadData();
    } catch (err) { alert("Failed to delete: " + err); }
  };

  const handleReorder = async (source: { name: string, parent: string | null }, target: { name: string, parent: string | null }) => {
    if (source.name === target.name) return;
    const newCategories = { ...categories };

    if (!source.parent) {
      if (target.parent) return; 
      const parentKeys = Object.keys(newCategories);
      parentKeys.splice(parentKeys.indexOf(source.name), 1);
      parentKeys.splice(parentKeys.indexOf(target.name), 0, source.name);
      const reorderedCategories: Record<string, string[]> = {};
      parentKeys.forEach(k => { reorderedCategories[k] = newCategories[k] });
      setCategories(reorderedCategories);
      await saveCategoryOrder(reorderedCategories);
      return;
    }

    if (source.parent) {
      newCategories[source.parent] = newCategories[source.parent].filter(s => s !== source.name);
      if (!target.parent) {
        newCategories[target.name].push(source.name);
      } else {
        const targetList = newCategories[target.parent];
        targetList.splice(targetList.indexOf(target.name), 0, source.name);
      }
      setCategories(newCategories);
      await saveCategoryOrder(newCategories);
    }
  };

  // Daily Journaling 
  useEffect(() => {
    const fetchNote = async () => {
      try {
        const note = await loadDailyNote(journalDate);
        setJournalNote(note);
      } catch (error) {
        console.error("Failed to load note:", error);
      }
    };
    if (activeTab === 'journaling') fetchNote();
  }, [journalDate, activeTab]);

  const handleJournalChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setJournalNote(val);
    
    if (dailyDebounceRef.current) clearTimeout(dailyDebounceRef.current);
    dailyDebounceRef.current = setTimeout(() => {
      saveDailyNote(journalDate, val);
      setIsSavingNote(true);
      setTimeout(() => setIsSavingNote(false), 2000);
    }, 1500);
  };

  const handleJournalBlur = () => {
    if (dailyDebounceRef.current) clearTimeout(dailyDebounceRef.current);
    saveDailyNote(journalDate, journalNote);
    setIsSavingNote(true);
    setTimeout(() => setIsSavingNote(false), 2000);
  };

  // Permanent Notepad
  useEffect(() => {
    const fetchPermNote = async () => {
      try {
        const note = await loadPermanentNote();
        setPermanentNote(note);
      } catch (error) {
        console.error("Failed to load permanent note:", error);
      }
    };
    if (activeTab === 'journaling') fetchPermNote();
  }, [activeTab]);

  const handlePermChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setPermanentNote(val);
    
    if (permDebounceRef.current) clearTimeout(permDebounceRef.current);
    permDebounceRef.current = setTimeout(() => {
      savePermanentNote(val);
      setIsSavingPermanentNote(true);
      setTimeout(() => setIsSavingPermanentNote(false), 2000);
    }, 1500);
  };

  const handlePermBlur = () => {
    if (permDebounceRef.current) clearTimeout(permDebounceRef.current);
    savePermanentNote(permanentNote);
    setIsSavingPermanentNote(true);
    setTimeout(() => setIsSavingPermanentNote(false), 2000);
  };

  const ActivityForm = (isModal: boolean) => (
    <form onSubmit={handleSaveLog} style={{ display: 'flex', alignItems: 'flex-end', gap: '15px', width: '100%', flexWrap: 'wrap' }}>
      <div style={{ width: '100%' }}>
        <DateTimelinePicker selectedDateStr={logDate} onDateChange={setLogDate} />
      </div>

      <div style={{ display: 'flex', gap: '15px', flex: '1 1 300px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', flex: '1 1 120px' }}>
          <label style={{ color: theme.textMuted, fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase' }}>Category</label>
          <select value={selectedParent} onChange={handleParentChange} style={{ padding: '8px 12px', backgroundColor: theme.bgTertiary, border: `1px solid ${theme.border}`, color: theme.textMain, borderRadius: '4px', fontSize: '14px' }}>
            {Object.keys(categories).length === 0 && <option disabled>Create a category first</option>}
            {Object.keys(categories).map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </select>
        </div>

        {categories[selectedParent] && categories[selectedParent].length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', flex: '1 1 120px' }}>
            <label style={{ color: theme.textMuted, fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase' }}>Subcategory</label>
            <select value={logTarget} onChange={(e) => setLogTarget(e.target.value)} style={{ padding: '8px 12px', backgroundColor: theme.bgTertiary, border: `1px solid ${theme.border}`, color: theme.textMain, borderRadius: '4px', fontSize: '14px' }}>
              <option value={selectedParent}>{selectedParent} (General)</option>
              {categories[selectedParent].map(sub => <option key={sub} value={sub}>{sub}</option>)}
            </select>
          </div>
        )} 

        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', flex: '1 1 80px' }}>
          <label style={{ color: theme.textMuted, fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase' }}>Value (+ / -)</label>
          <input type="number" step="1" value={logValue} onChange={(e) => setLogValue(e.target.value)} placeholder="e.g. 5" required style={{ padding: '8px 12px', backgroundColor: theme.bgTertiary, border: `1px solid ${theme.border}`, color: theme.textMain, borderRadius: '4px', fontSize: '14px' }} />
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', width: isModal ? '100%' : 'auto', marginTop: isModal ? '10px' : '0', flexShrink: 0 }}>
        {isModal ? (
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'nowrap' }}>
            <button type="submit" disabled={Object.keys(categories).length === 0} style={{ backgroundColor: theme.accent, color: 'white', border: 'none', padding: '0 25px', height: '35px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', opacity: Object.keys(categories).length === 0 ? 0.5 : 1 }}>
              Save
            </button>
            <button type="button" onClick={() => setIsLogModalOpen(false)} style={{ backgroundColor: theme.bgTertiary, color: theme.textMain, border: `1px solid ${theme.border}`, padding: '0 15px', height: '35px', borderRadius: '4px', cursor: 'pointer' }}>
              Cancel
            </button>
          </div>
        ) : (
          <button type="submit" disabled={Object.keys(categories).length === 0} style={{ backgroundColor: theme.accent, color: 'white', border: 'none', padding: '0 25px', height: '35px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', opacity: Object.keys(categories).length === 0 ? 0.5 : 1 }}>
            Save
          </button>
        )}
      </div>
    </form>
  );

  if (isLoading) return <div style={{ backgroundColor: theme.bgMain, color: theme.textMain, height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading Database...</div>;

  return (
    <div style={{ backgroundColor: theme.bgMain, color: theme.textMain, height: '100vh', display: 'flex', flexDirection: 'column', fontFamily: 'sans-serif', overflow: 'hidden' }}>
      
      {/* INITIALIZATION BLUR SCREEN */}
      {isCalculatingDecay && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
          display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
          zIndex: 9999, color: 'white'
        }}>
          <div style={{ fontSize: '50px', marginBottom: '20px', animation: 'spin 2s linear infinite' }}>⏳</div>
          <h2 style={{ margin: '0 0 10px 0', letterSpacing: '1.5px', textTransform: 'uppercase', color: theme.accent }}>Calculating Decay</h2>
          <p style={{ color: '#aaa', fontSize: '16px', margin: 0 }}>Processing timeline and syncing values...</p>
        </div>
      )}

      {/* HEADER */}
      <div style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${theme.border}` }}>
        <h2 style={{ margin: 0 }}>Life Tracker Dashboard</h2>
        
        <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
          {/* Quick Action Button remains easily accessible */}
          {activeTab !== 'main' && (
            <button 
              onClick={() => setIsLogModalOpen(true)} 
              style={{ backgroundColor: theme.accent, color: 'white', border: 'none', padding: '10px 20px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              + Log Activity
            </button>
          )}

          {/* HAMBURGER MENU BUTTON */}
          <button 
            onClick={() => setIsNavDrawerOpen(true)}
            style={{ 
              backgroundColor: theme.bgTertiary, 
              color: theme.textMain, 
              border: `1px solid ${theme.border}`, 
              padding: '10px', 
              borderRadius: '6px', 
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.2s ease'
            }}
            title="Open Menu"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
        </div>
      </div>

      {/* SLIDING DRAWER COMPONENT */}
      <NavMenuDrawer 
        isOpen={isNavDrawerOpen} 
        onClose={() => setIsNavDrawerOpen(false)} 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
      />

      {/* DYNAMIC CONTENT AREA */}
      <div style={{ flex: 1, padding: '20px', overflow: 'hidden' }}>
        
        {activeTab === 'main' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', height: '100%' }}>
            <div style={{ backgroundColor: theme.bgSecondary, padding: '10px 20px', borderRadius: '8px', flexShrink: 0 }}>
              <h3 style={{ marginTop: 0, marginBottom: '5px', fontSize: '16px' }}>Log New Value</h3>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <div style={{ width: '100%', maxWidth: '900px' }}>
                  {ActivityForm(false)}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '20px', flex: 1, minHeight: 0 }}>
              <div style={{ flex: 1, overflowY: 'auto', paddingRight: '5px' }}>
                <CategoryTreeView 
                  categories={categories} 
                  categoryColors={categoryColors}
                  onEditClick={(name, parent) => setEditingCategory({ name, parent })} 
                  onAddClick={() => setIsAddCategoryModalOpen(true)}
                  onReorder={handleReorder} 
                />
              </div>

              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '20px', height: '100%' }}>
                <div style={{ flex: 1, minHeight: 0 }}>
                   <ChartView data={chartData} categories={categories} categoryColors={categoryColors} />
                </div>
                
                <div style={{ backgroundColor: theme.bgSecondary, padding: '20px', borderRadius: '8px', flexShrink: 0, minHeight: '180px', display: 'flex', justifyContent: 'center', alignItems: 'center', border: `2px dashed ${theme.border}` }}>
                  <p style={{ color: theme.textMuted, fontStyle: 'italic', margin: 0 }}>* Placeholder for future feature *</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODULARIZED TAB BLOCKS */}
        {activeTab === 'journaling' && (
          <JournalingTab 
            categories={categories}
            categoryColors={categoryColors}
            journalDate={journalDate}
            journalNote={journalNote}
            permanentNote={permanentNote}
            isSavingNote={isSavingNote}
            isSavingPermanentNote={isSavingPermanentNote}
            showDailyNote={showDailyNote}
            showPermNote={showPermNote}
            setJournalDate={setJournalDate}
            handleJournalChange={handleJournalChange}
            handleJournalBlur={handleJournalBlur}
            handlePermChange={handlePermChange}
            handlePermBlur={handlePermBlur}
            setShowDailyNote={setShowDailyNote}
            setShowPermNote={setShowPermNote}
            setEditingCategory={setEditingCategory}
            setIsAddCategoryModalOpen={setIsAddCategoryModalOpen}
            handleReorder={handleReorder}
          />
        )}

        {activeTab === 'chart' && (
          <div style={{ height: '100%' }}>
             <ChartView data={chartData} categories={categories} categoryColors={categoryColors} />
          </div>
        )}

        {activeTab === 'dataView' && <DataViewTab onDataSaved={loadData} />}
        {activeTab === 'problemSolving' && <ProblemSolvingTab />}
        {activeTab === 'ranking' && <RankingTab />}

      </div>

      {/* ADD CATEGORY MODAL */}
      {isAddCategoryModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ backgroundColor: theme.bgSecondary, padding: '30px', borderRadius: '8px', width: '500px', border: `1px solid ${theme.border}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
               <h3 style={{ margin: 0 }}>Add Category</h3>
               <button onClick={() => setIsAddCategoryModalOpen(false)} style={{ backgroundColor: 'transparent', color: theme.textMuted, border: 'none', cursor: 'pointer', fontSize: '18px' }}>✕</button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div style={{ backgroundColor: theme.bgTertiary, padding: '15px', borderRadius: '8px' }}>
                <h4 style={{ margin: '0 0 10px 0', color: theme.textMuted }}>Create Main Category</h4>
                <form onSubmit={handleAddParentCategory} style={{ display: 'flex', gap: '10px' }}>
                  <input type="text" value={newParentName} onChange={(e) => setNewParentName(e.target.value)} placeholder="e.g. Health" required style={{ flex: 1, padding: '10px', backgroundColor: theme.bgSecondary, border: `1px solid ${theme.border}`, color: theme.textMain, borderRadius: '4px' }} />
                  <button type="submit" style={{ backgroundColor: theme.success, color: 'white', border: 'none', padding: '0 15px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Add</button>
                </form>
              </div>
              <div style={{ backgroundColor: theme.bgTertiary, padding: '15px', borderRadius: '8px' }}>
                <h4 style={{ margin: '0 0 10px 0', color: theme.textMuted }}>Add Subcategory</h4>
                <form onSubmit={handleAddSubcategory} style={{ display: 'flex', gap: '10px', flexDirection: 'column' }}>
                  <select value={targetParentForSub} onChange={(e) => setTargetParentForSub(e.target.value)} style={{ padding: '10px', backgroundColor: theme.bgSecondary, border: `1px solid ${theme.border}`, color: theme.textMain, borderRadius: '4px' }}>
                    {Object.keys(categories).length === 0 && <option disabled>Create a Main Category first</option>}
                    {Object.keys(categories).map(cat => <option key={cat} value={cat}>Under: {cat}</option>)}
                  </select>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <input type="text" value={newSubName} onChange={(e) => setNewSubName(e.target.value)} placeholder="e.g. Gym" required disabled={Object.keys(categories).length === 0} style={{ flex: 1, padding: '10px', backgroundColor: theme.bgSecondary, border: `1px solid ${theme.border}`, color: theme.textMain, borderRadius: '4px' }} />
                    <button type="submit" disabled={Object.keys(categories).length === 0} style={{ backgroundColor: theme.success, color: 'white', border: 'none', padding: '0 15px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', opacity: Object.keys(categories).length === 0 ? 0.5 : 1 }}>Add</button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT CATEGORY MODAL */}
      {editingCategory && (
        <EditCategoryModal 
          category={editingCategory}
          currentColor={categoryColors[editingCategory.parent || editingCategory.name] || theme.accent}
          currentDecayRate={categoryDecay[editingCategory.name]?.rate || 0}
          currentDecayFloor={categoryDecay[editingCategory.name]?.floor || 0}
          onClose={() => setEditingCategory(null)}
          onSave={handleEditSave}
          onDeleteClick={() => setCategoryToDelete(editingCategory)}
        />
      )}

      {/* DELETE WARNING MODAL */}
      {categoryToDelete && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.85)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000 }}>
          <div style={{ backgroundColor: theme.bgSecondary, padding: '40px', borderRadius: '12px', width: '450px', border: `2px solid ${theme.danger}`, textAlign: 'center', boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}>
            <div style={{ fontSize: '48px', marginBottom: '10px' }}>⚠️</div>
            <h2 style={{ margin: '0 0 15px 0', color: theme.danger, textTransform: 'uppercase', letterSpacing: '1px' }}>Delete Category?</h2>
            
            <p style={{ color: theme.textMain, fontSize: '16px', lineHeight: '1.5', marginBottom: '30px' }}>
              {(!categoryToDelete.parent && categories[categoryToDelete.name]?.length > 0) ? (
                <>
                  The category <strong>"{categoryToDelete.name}"</strong> has subcategories (<em>{categories[categoryToDelete.name].join(', ')}</em>). <br/><br/>
                  Would you still like to delete the category and delete the subcategories' data with it?
                </>
              ) : (
                <>
                  Are you absolutely sure you want to delete <strong>"{categoryToDelete.name}"</strong>?
                </>
              )}
              <br/><br/>
              <span style={{ color: theme.danger }}>This will permanently erase all historical data logged under it. This action cannot be undone.</span>
            </p>
            
            <div style={{ display: 'flex', justifyContent: 'center', gap: '15px' }}>
               <button type="button" onClick={() => setCategoryToDelete(null)} style={{ backgroundColor: theme.bgTertiary, color: theme.textMain, border: `1px solid ${theme.border}`, cursor: 'pointer', padding: '12px 24px', borderRadius: '6px', fontWeight: 'bold', fontSize: '16px' }}>Cancel</button>
               <button type="button" onClick={executeDelete} style={{ backgroundColor: theme.danger, color: 'white', border: 'none', cursor: 'pointer', padding: '12px 24px', borderRadius: '6px', fontWeight: 'bold', fontSize: '16px' }}>Yes, Delete It</button>
            </div>
          </div>
        </div>
      )}

      {/* LOG ACTIVITY MODAL */}
      {isLogModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ backgroundColor: theme.bgSecondary, padding: '30px', borderRadius: '8px', width: '500px', border: `1px solid ${theme.border}` }}>
            <h3 style={{ marginTop: 0, marginBottom: '20px' }}>Log New Value</h3>
            {ActivityForm(true)}
          </div>
        </div>
      )}
    </div>
  );
}