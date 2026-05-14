import React from 'react';
import CategoryTreeView from './CategoryTreeView';
import DateTimelinePicker from './DateTimelinePicker';
import { theme } from '../theme';

interface JournalingTabProps {
  categories: Record<string, string[]>;
  categoryColors: Record<string, string>;
  journalDate: string;
  journalNote: string;
  permanentNote: string;
  isSavingNote: boolean;
  isSavingPermanentNote: boolean;
  showDailyNote: boolean;
  showPermNote: boolean;
  setJournalDate: (date: string) => void;
  handleJournalChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  handleJournalBlur: () => void;
  handlePermChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  handlePermBlur: () => void;
  setShowDailyNote: React.Dispatch<React.SetStateAction<boolean>>;
  setShowPermNote: React.Dispatch<React.SetStateAction<boolean>>;
  setEditingCategory: (cat: { name: string; parent: string | null } | null) => void;
  setIsAddCategoryModalOpen: (isOpen: boolean) => void;
  handleReorder: (source: { name: string; parent: string | null }, target: { name: string; parent: string | null }) => Promise<void>;
}

export default function JournalingTab({
  categories,
  categoryColors,
  journalDate,
  journalNote,
  permanentNote,
  isSavingNote,
  isSavingPermanentNote,
  showDailyNote,
  showPermNote,
  setJournalDate,
  handleJournalChange,
  handleJournalBlur,
  handlePermChange,
  handlePermBlur,
  setShowDailyNote,
  setShowPermNote,
  setEditingCategory,
  setIsAddCategoryModalOpen,
  handleReorder,
}: JournalingTabProps) {
  return (
    <div style={{ display: 'flex', gap: '20px', height: '100%' }}>
      {/* COLUMN 1: Life Structure Tree */}
      <div style={{ flex: 1, backgroundColor: theme.bgSecondary, padding: '20px', borderRadius: '8px', overflowY: 'auto' }}>
        <CategoryTreeView 
          categories={categories} 
          categoryColors={categoryColors}
          onEditClick={(name, parent) => setEditingCategory({ name, parent })} 
          onAddClick={() => setIsAddCategoryModalOpen(true)}
          onReorder={handleReorder} 
        />
      </div>

      {/* COLUMN 2: Daily Notes & Placeholder */}
      <div style={{ flex: 1.4, display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
        <div style={{ flex: 1, backgroundColor: theme.bgSecondary, padding: '15px 20px', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <DateTimelinePicker selectedDateStr={journalDate} onDateChange={setJournalDate} />
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '5px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ color: theme.textMuted, fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase' }}>Daily Log</span>
              <span 
                onClick={() => setShowDailyNote(!showDailyNote)} 
                style={{ cursor: 'pointer', color: showDailyNote ? theme.accent : theme.textMuted, display: 'flex', alignItems: 'center', transition: 'color 0.2s ease' }} 
                title={showDailyNote ? "Hide Note" : "Show Note"}
              >
                {showDailyNote ? (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                ) : (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                    <line x1="1" y1="1" x2="23" y2="23"></line>
                  </svg>
                )}
              </span>
            </div>
            <span style={{ color: theme.accent, fontSize: '12px', fontWeight: 'bold', opacity: isSavingNote ? 1 : 0, transition: 'opacity 0.3s ease' }}>Saved! ✓</span>
          </div>

          <textarea 
            value={journalNote}
            onChange={handleJournalChange}
            onBlur={handleJournalBlur}
            placeholder={`What's on your mind for ${new Date(journalDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}?`}
            style={{ 
              flex: 1, width: '100%', boxSizing: 'border-box', padding: '15px', 
              backgroundColor: theme.bgTertiary, border: `1px solid ${theme.border}`, 
              color: theme.textMain, borderRadius: '8px', resize: 'none', 
              fontFamily: 'inherit', fontSize: '14px',
              filter: showDailyNote ? 'none' : 'blur(6px)',
              transition: 'filter 0.3s ease'
            }} 
          />
        </div>

        <div style={{ flex: 1, backgroundColor: theme.bgSecondary, padding: '20px', borderRadius: '8px', border: `2px dashed ${theme.border}`, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <p style={{ color: theme.textMuted, fontStyle: 'italic', margin: 0 }}>* Placeholder for future feature *</p>
        </div>
      </div>

      {/* COLUMN 3: Permanent Notepad */}
      <div style={{ flex: 1.1, backgroundColor: theme.bgSecondary, padding: '15px 20px', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '5px' }}>
              <h3 style={{ margin: 0 }}>Permanent Notepad</h3>
              <span 
                onClick={() => setShowPermNote(!showPermNote)} 
                style={{ cursor: 'pointer', color: showPermNote ? theme.accent : theme.textMuted, display: 'flex', alignItems: 'center', transition: 'color 0.2s ease' }} 
                title={showPermNote ? "Hide Note" : "Show Note"}
              >
                {showPermNote ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                    <line x1="1" y1="1" x2="23" y2="23"></line>
                  </svg>
                )}
              </span>
            </div>
            <p style={{ color: theme.textMuted, fontSize: '13px', margin: 0 }}>
              Global goals, rules, or persistent thoughts.
            </p>
          </div>
          <span style={{ color: theme.accent, fontSize: '12px', fontWeight: 'bold', opacity: isSavingPermanentNote ? 1 : 0, transition: 'opacity 0.3s ease', marginTop: '3px' }}>Saved! ✓</span>
        </div>
        
        <textarea 
          value={permanentNote}
          onChange={handlePermChange}
          onBlur={handlePermBlur}
          placeholder="Write your permanent rules or scratchpad notes here..."
          style={{ 
            flex: 1, width: '100%', boxSizing: 'border-box', padding: '15px', marginTop: '10px',
            backgroundColor: theme.bgTertiary, border: `1px solid ${theme.border}`, 
            color: theme.textMain, borderRadius: '8px', resize: 'none', 
            fontFamily: 'inherit', fontSize: '14px',
            filter: showPermNote ? 'none' : 'blur(6px)',
            transition: 'filter 0.3s ease'
          }} 
        />
      </div>
    </div>
  );
}