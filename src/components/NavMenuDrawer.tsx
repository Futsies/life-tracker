import React from 'react';
import { theme } from '../theme';

interface NavMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: string;
  setActiveTab: (tab: any) => void;
}

export default function NavMenuDrawer({ isOpen, onClose, activeTab, setActiveTab }: NavMenuDrawerProps) {
  const navItems = [
    { id: 'main', label: 'Main Dashboard' },
    { id: 'journaling', label: 'Journaling' },
    { id: 'chart', label: 'Analytics Charts' },
    { id: 'dataView', label: 'Data View' },
    { id: 'problemSolving', label: 'Problem Solving' },
    { id: 'ranking', label: 'Ranking System' },
  ];

  return (
    <>
      {/* FULL SCREEN BACKDROP: Fades in and closes the drawer when clicked */}
      <div 
        onClick={onClose}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          backdropFilter: 'blur(3px)',
          opacity: isOpen ? 1 : 0,
          pointerEvents: isOpen ? 'auto' : 'none',
          transition: 'opacity 0.3s ease',
          zIndex: 1000,
        }}
      />

      {/* SLIDING DRAWER PANEL: Anchored to the right edge */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width: '280px',
          backgroundColor: theme.bgSecondary,
          borderLeft: `1px solid ${theme.border}`,
          boxShadow: '-5px 0 25px rgba(0,0,0,0.5)',
          display: 'flex',
          flexDirection: 'column',
          padding: '25px 20px',
          boxSizing: 'border-box',
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          zIndex: 1001,
        }}
      >
        {/* DRAWER HEADER */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
          <h3 style={{ margin: 0, color: theme.textMuted, fontSize: '13px', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Navigation
          </h3>
          <button 
            onClick={onClose}
            style={{ 
              backgroundColor: 'transparent', 
              color: theme.textMuted, 
              border: 'none', 
              cursor: 'pointer', 
              fontSize: '18px',
              padding: '5px' 
            }}
          >
            ✕
          </button>
        </div>

        {/* NAVIGATION LINKS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  onClose();
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  width: '100%',
                  padding: '12px 16px',
                  backgroundColor: isActive ? theme.bgTertiary : 'transparent',
                  color: isActive ? theme.textMain : theme.textMuted,
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontSize: '15px',
                  fontWeight: isActive ? 'bold' : 'normal',
                  borderLeft: isActive ? `4px solid ${theme.accent}` : '4px solid transparent',
                  transition: 'all 0.15s ease',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* DRAWER FOOTER: Quick status info */}
        <div style={{ borderTop: `1px solid ${theme.border}`, paddingTop: '15px', textAlign: 'center' }}>
          <span style={{ fontSize: '11px', color: theme.textMuted }}>Life Tracker v.Beta
          </span>
        </div>
      </div>
    </>
  );
}