import { useRef, useState, useEffect, useMemo } from 'react';
import { theme } from '../theme';

const getLocalISOString = (date: Date) => {
  const z = (n: number) => ('0' + n).slice(-2);
  return `${date.getFullYear()}-${z(date.getMonth() + 1)}-${z(date.getDate())}`;
};

export default function DateTimelinePicker({ 
  selectedDateStr, 
  onDateChange 
}: { 
  selectedDateStr: string, 
  onDateChange: (date: string) => void 
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);
  
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const timelineDays = useMemo(() => {
    const days = [];
    const today = new Date();
    for (let i = 60; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      days.push(d);
    }
    return days;
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, []);

  useEffect(() => {
    const el = document.getElementById(`date-${selectedDateStr}`);
    if (el && scrollRef.current && !isDragging) {
       el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [selectedDateStr, isDragging]);

  const handleWheel = (e: React.WheelEvent) => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft += e.deltaY;
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setStartX(e.pageX - (scrollRef.current?.offsetLeft || 0));
    setScrollLeft(scrollRef.current?.scrollLeft || 0);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - (scrollRef.current.offsetLeft || 0);
    const walk = (x - startX) * 2; 
    scrollRef.current.scrollLeft = scrollLeft - walk;
  };

  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  const handleArrowClick = (direction: 'prev' | 'next') => {
    const currentDate = new Date(selectedDateStr + 'T00:00:00');
    if (direction === 'prev') {
      currentDate.setDate(currentDate.getDate() - 1);
    } else {
      currentDate.setDate(currentDate.getDate() + 1);
    }

    const today = new Date();
    today.setHours(0,0,0,0);
    
    if (currentDate > today) return; 
    const minDate = new Date(today);
    minDate.setDate(minDate.getDate() - 60);
    if (currentDate < minDate) return; 

    onDateChange(getLocalISOString(currentDate));
  };

  const openNativeCalendar = () => {
    try {
      dateInputRef.current?.showPicker();
    } catch (e) {
      dateInputRef.current?.focus();
    }
  };

  const displayDateObj = new Date(selectedDateStr + 'T00:00:00'); 
  const formattedDisplayDate = displayDateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', userSelect: 'none' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
        <span style={{ color: theme.textMuted, fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase' }}>Selected Date</span>
        
        <div 
          onClick={openNativeCalendar} 
          style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', position: 'relative' }}
          title="Choose a date from calendar"
        >
          <span style={{ color: theme.accent, fontSize: '15px', fontWeight: 'bold' }}>{formattedDisplayDate}</span>
          
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={theme.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>

          <input 
            type="date" 
            ref={dateInputRef}
            value={selectedDateStr}
            max={getLocalISOString(new Date())}
            onChange={(e) => { if (e.target.value) onDateChange(e.target.value); }}
            style={{ position: 'absolute', opacity: 0, width: 0, height: 0, border: 'none', padding: 0, colorScheme: 'dark' }} 
          />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
        
        <button type="button" onClick={() => handleArrowClick('prev')} style={{ backgroundColor: theme.bgTertiary, color: theme.textMain, border: `1px solid ${theme.border}`, borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', flexShrink: 0 }}>‹</button>

        <div 
          ref={scrollRef}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUpOrLeave}
          onMouseLeave={handleMouseUpOrLeave}
          style={{ flex: 1, overflowX: 'hidden', cursor: isDragging ? 'grabbing' : 'grab' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', position: 'relative', padding: '5px 0', minWidth: 'max-content' }}>
            
            <div style={{ position: 'absolute', top: '17px', left: '10px', right: '10px', height: '2px', backgroundColor: theme.bgTertiary, zIndex: 0 }} />

            {timelineDays.map((d, index) => {
              const dateStr = getLocalISOString(d);
              const isSelected = dateStr === selectedDateStr;
              const isToday = index === timelineDays.length - 1;

              return (
                <div key={dateStr} id={`date-${dateStr}`} onClick={() => onDateChange(dateStr)} style={{ position: 'relative', zIndex: 1, minWidth: '45px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' }}>
                  <div style={{ height: '24px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    <div style={{
                      width: isSelected ? '18px' : '10px', height: isSelected ? '18px' : '10px', borderRadius: '50%',
                      backgroundColor: isSelected ? theme.accent : theme.bgMain, border: `2px solid ${isSelected ? theme.accent : theme.textMuted}`,
                      transition: 'all 0.15s ease', boxShadow: isSelected ? `0 0 10px ${theme.accent}80` : 'none'
                    }} />
                  </div>
                  <span style={{ fontSize: '11px', color: isSelected ? theme.textMain : theme.textMuted, fontWeight: isSelected ? 'bold' : 'normal', opacity: (isSelected || isToday) ? 1 : 0.5 }}>
                    {isToday ? 'Today' : d.getDate()}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <button type="button" onClick={() => handleArrowClick('next')} style={{ backgroundColor: theme.bgTertiary, color: theme.textMain, border: `1px solid ${theme.border}`, borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', flexShrink: 0 }}>›</button>

      </div>
    </div>
  );
}