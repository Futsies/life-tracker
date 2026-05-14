import React from 'react';
import { theme } from '../theme';

export default function Ranking() {
  return (
    <div style={{ 
      backgroundColor: theme.bgSecondary, 
      padding: '40px', 
      borderRadius: '8px', 
      height: '100%', 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      border: `2px dashed ${theme.border}` 
    }}>
      <p style={{ color: theme.textMuted, fontStyle: 'italic', margin: 0, fontSize: '16px' }}>
        * Ranking Canvas *
      </p>
    </div>
  );
}