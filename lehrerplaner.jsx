import React, { useState, useEffect, useCallback } from 'react';
import { Calendar, Users, BookOpen, CheckSquare, Plus, X, ChevronLeft, ChevronRight, Trash2, Star, Printer, Sun } from 'lucide-react';

const SUBJECTS = ['Englisch', 'Religion'];
const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'];
const PERIODS = [1,2,3,4,5,6,7,8];

// Warmes, freundliches Farbschema (Terrakotta, Salbei, Creme)
const PALETTE = {
  bg: '#FBF6EF',
  header: '#D97B5F',
  headerDark: '#C4664B',
  sage: '#8FA88A',
  sageDark: '#6F8A6A',
  cream: '#F5EDE1',
  card: '#FFFFFF',
  text: '#4A3F35',
  textMuted: '#8B7F71',
  border: '#E8DDD0',
  accent: '#E0A458',
};

const defaultClasses = [
  { id: 'c1', name: '7a', subject: 'Religion', students: ['Lena Voß','Finn Krüger','Mia Schmidt','Paul Hansen','Emma Wolf'] },
  { id: 'c2', name: '9b', subject: 'Religion', students: ['Ben Fischer','Lea Petersen','Noah Richter','Ida Lange'] },
  { id: 'c3', name: '9c', subject: 'Englisch', students: ['Lukas Meyer','Frieda Krause','Jonas Vogel','Marlene Sander'] },
  { id: 'c4', name: '12 LK', subject: 'Religion', students: ['Sophie Berger','Max Neumann','Clara Braun'] },
  { id: 'c5', name: '12 LK', subject: 'Englisch', students: ['Sophie Berger','Max Neumann','Clara Braun'] },
];

const defaultSchedule = {
  'Montag-1': 'c1', 'Montag-3': 'c3',
  'Dienstag-2': 'c2', 'Dienstag-5': 'c5',
  'Mittwoch-1': 'c4', 'Mittwoch-4': 'c1',
  'Donnerstag-3': 'c2', 'Donnerstag-6': 'c3',
  'Freitag-2': 'c5',
};

function useStorage(key, initial, shared=false) {
  const [value, setValue] = useState(initial);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    (async () => {
      try {
        const res = await window.storage.get(key, shared);
        if (res && res.value) setValue(JSON.parse(res.value));
      } catch (e) { /* not found yet */ }
      setLoaded(true);
    })();
  }, [key]);
  const save = useCallback(async (newVal) => {
    setValue(newVal);
    try { await window.storage.set(key, JSON.stringify(newVal), shared); }
    catch (e) { console.error('storage save failed', e); }
  }, [key, shared]);
  return [value, save, loaded];
}

const colorFor = (subject) => subject === 'Englisch' ? PALETTE.header : PALETTE.sage;

const germanDayIndex = () => {
  const jsDay = new Date().getDay();
  return jsDay === 0 || jsDay === 6 ? -1 : jsDay - 1;
};

export default function LehrerplanerApp() {
  const [tab, setTab] = useState('heute');
  const [classes, setClasses, classesLoaded] = useStorage('classes', defaultClasses);
  const [schedule, setSchedule, scheduleLoaded] = useStorage('schedule', defaultSchedule);
  const [grades, setGrades, gradesLoaded] = useStorage('grades', {});
  const [notes, setNotes, notesLoaded] = useStorage('notes', {});
  const [tasks, setTasks, tasksLoaded] = useStorage('tasks', []);
  const [events, setEvents, eventsLoaded] = useStorage('events', []);
  const [weekOffset, setWeekOffset] = useState(0);
  const [gradesJumpClass, setGradesJumpClass] = useState(null);

  const allLoaded = classesLoaded && scheduleLoaded && gradesLoaded && notesLoaded && tasksLoaded && eventsLoaded;

  if (!allLoaded) {
    return (
      <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'400px',color:PALETTE.header,fontFamily:'Arial, sans-serif'}}>
        Lade Lehrerplaner...
      </div>
    );
  }

  const goToGrades = (classId) => {
    setGradesJumpClass(classId);
    setTab('noten');
  };

  return (
    <div className="lp-root" style={{fontFamily:'Arial, Helvetica, sans-serif', background: PALETTE.bg, minHeight:'600px', borderRadius:'14px', overflow:'hidden', border:`1px solid ${PALETTE.border}`}}>
      <style>{`
        @media print {
          .lp-noprint { display: none !important; }
          .lp-root { border: none !important; border-radius: 0 !important; background: white !important; }
          .lp-print-only { display: block !important; }
        }
        .lp-print-only { display: none; }
      `}</style>
      <Header tab={tab} setTab={setTab} />
      <div style={{padding:'20px'}}>
        {tab==='heute' && <TodayView classes={classes} schedule={schedule} grades={grades} onOpenGrades={goToGrades} />}
        {tab==='woche' && <WeekView classes={classes} schedule={schedule} setSchedule={setSchedule} weekOffset={weekOffset} setWeekOffset={setWeekOffset} />}
        {tab==='klassen' && <ClassesView classes={classes} setClasses={setClasses} />}
        {tab==='noten' && <GradesView classes={classes} grades={grades} setGrades={setGrades} notes={notes} setNotes={setNotes} jumpClass={gradesJumpClass} clearJump={()=>setGradesJumpClass(null)} />}
        {tab==='kalender' && <CalendarTasksView tasks={tasks} setTasks={setTasks} events={events} setEvents={setEvents} />}
      </div>
    </div>
  );
}

function Header({ tab, setTab }) {
  const items = [
    { id: 'heute', label: 'Heute', icon: Sun },
    { id: 'woche', label: 'Woche', icon: Calendar },
    { id: 'klassen', label: 'Klassen', icon: Users },
    { id: 'noten', label: 'Noten & Beobachtung', icon: BookOpen },
    { id: 'kalender', label: 'Kalender & Aufgaben', icon: CheckSquare },
  ];
  return (
    <div className="lp-noprint" style={{background: PALETTE.header, color:'white', padding:'16px 20px'}}>
      <div style={{fontSize:'20px', fontWeight:'bold', marginBottom:'14px', display:'flex', alignItems:'center', gap:'8px'}}>
        🌻 Mein Lehrerplaner
      </div>
      <div style={{display:'flex', gap:'8px', flexWrap:'wrap'}}>
        {items.map(it => {
          const Icon = it.icon;
          const active = tab === it.id;
          return (
            <button key={it.id} onClick={() => setTab(it.id)}
              style={{
                display:'flex', alignItems:'center', gap:'6px',
                padding:'8px 14px', borderRadius:'20px', border:'none',
                background: active ? PALETTE.cream : 'rgba(255,255,255,0.18)',
                color: active ? PALETTE.headerDark : 'white',
                fontWeight: active ? 'bold' : 'normal',
                cursor:'pointer', fontSize:'14px', transition:'all 0.15s'
              }}>
              <Icon size={16} /> {it.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function avgGrade(arr) {
  return arr && arr.length ? (arr.reduce((s,g)=>s+g.value,0)/arr.length).toFixed(2) : null;
}

function TodayView({ classes, schedule, grades, onOpenGrades }) {
  const dayIdx = germanDayIndex();
  const todayName = dayIdx >= 0 ? DAYS[dayIdx] : null;
  const classById = (id) => classes.find(c => c.id === id);

  const todaysLessons = todayName
    ? PERIODS.map(p => ({ period: p, classId: schedule[`${todayName}-${p}`] })).filter(l => l.classId)
    : [];

  return (
    <div>
      <div style={{marginBottom:'16px'}}>
        <div style={{fontSize:'18px', fontWeight:'bold', color: PALETTE.headerDark}}>
          {new Date().toLocaleDateString('de-DE', { weekday:'long', day:'2-digit', month:'long', year:'numeric' })}
        </div>
        <div style={{color: PALETTE.textMuted, fontSize:'13px'}}>Deine heutigen Stunden auf einen Blick</div>
      </div>

      {!todayName ? (
        <div style={{...cardBase, textAlign:'center', color: PALETTE.textMuted, padding:'40px 0'}}>
          🌤️ Heute ist Wochenende — kein Unterricht.
        </div>
      ) : todaysLessons.length === 0 ? (
        <div style={{...cardBase, textAlign:'center', color: PALETTE.textMuted, padding:'40px 0'}}>
          Für heute sind keine Stunden im Stundenplan eingetragen.
        </div>
      ) : (
        <div style={{display:'flex', flexDirection:'column', gap:'10px'}}>
          {todaysLessons.map(({period, classId}) => {
            const cls = classById(classId);
            if (!cls) return null;
            const classGrades = grades[classId] || {};
            const studentCount = cls.students.length;
            const gradedCount = Object.values(classGrades).filter(g => g && g.length).length;
            return (
              <div key={period} style={{...cardBase, display:'flex', alignItems:'center', gap:'16px'}}>
                <div style={{
                  background: colorFor(cls.subject), color:'white', borderRadius:'10px',
                  width:'44px', height:'44px', display:'flex', alignItems:'center', justifyContent:'center',
                  fontWeight:'bold', fontSize:'16px', flexShrink:0
                }}>
                  {period}.
                </div>
                <div style={{flex:1}}>
                  <div style={{fontWeight:'bold', color: PALETTE.text, fontSize:'15px'}}>{cls.name} · {cls.subject}</div>
                  <div style={{color: PALETTE.textMuted, fontSize:'12px'}}>
                    {studentCount} Schüler*innen · {gradedCount} mit Noten erfasst
                  </div>
                </div>
                <button onClick={() => onOpenGrades(classId)} style={{
                  background: PALETTE.accent, color:'white', border:'none', borderRadius:'8px',
                  padding:'8px 14px', cursor:'pointer', fontSize:'13px', fontWeight:'bold', whiteSpace:'nowrap'
                }}>
                  Noten öffnen →
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function getWeekDates(offset) {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday + offset*7);
  return DAYS.map((_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
}

function WeekView({ classes, schedule, setSchedule, weekOffset, setWeekOffset }) {
  const [editingSlot, setEditingSlot] = useState(null);
  const weekDates = getWeekDates(weekOffset);
  const classById = (id) => classes.find(c => c.id === id);

  const assignClass = (slotKey, classId) => {
    const newSchedule = {...schedule};
    if (classId === '') delete newSchedule[slotKey];
    else newSchedule[slotKey] = classId;
    setSchedule(newSchedule);
    setEditingSlot(null);
  };

  const handlePrint = () => window.print();

  return (
    <div>
      <div className="lp-noprint" style={{display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'16px', flexWrap:'wrap', gap:'8px'}}>
        <button onClick={() => setWeekOffset(weekOffset-1)} style={navBtnStyle}><ChevronLeft size={18}/></button>
        <div style={{fontWeight:'bold', color: PALETTE.headerDark, fontSize:'16px', textAlign:'center'}}>
          {weekOffset === 0 ? 'Aktuelle Woche' : weekOffset > 0 ? `${weekOffset} Woche(n) voraus` : `${-weekOffset} Woche(n) zurück`}
          {' · '}{weekDates[0].toLocaleDateString('de-DE')} – {weekDates[4].toLocaleDateString('de-DE')}
        </div>
        <div style={{display:'flex', gap:'8px'}}>
          <button onClick={handlePrint} style={{...navBtnStyle, display:'flex', alignItems:'center', gap:'6px'}}>
            <Printer size={16}/> Drucken
          </button>
          <button onClick={() => setWeekOffset(weekOffset+1)} style={navBtnStyle}><ChevronRight size={18}/></button>
        </div>
      </div>

      <div className="lp-print-only" style={{marginBottom:'12px', fontWeight:'bold', fontSize:'16px', color:'#333'}}>
        Wochenübersicht · {weekDates[0].toLocaleDateString('de-DE')} – {weekDates[4].toLocaleDateString('de-DE')}
      </div>

      <div style={{overflowX:'auto'}}>
        <table style={{width:'100%', borderCollapse:'collapse', background: PALETTE.card, borderRadius:'10px', overflow:'hidden'}}>
          <thead>
            <tr>
              <th style={thStyle}>Std.</th>
              {DAYS.map((d,i) => (
                <th key={d} style={thStyle}>{d}<br/><span style={{fontWeight:'normal', fontSize:'11px'}}>{weekDates[i].toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})}</span></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERIODS.map(p => (
              <tr key={p}>
                <td style={{...tdStyle, fontWeight:'bold', color: PALETTE.textMuted, background: PALETTE.cream}}>{p}.</td>
                {DAYS.map(day => {
                  const slotKey = `${day}-${p}`;
                  const classId = schedule[slotKey];
                  const cls = classId ? classById(classId) : null;
                  const isEditing = editingSlot === slotKey;
                  return (
                    <td key={slotKey} style={{...tdStyle, minWidth:'110px', cursor:'pointer', position:'relative'}}
                        onClick={() => !isEditing && setEditingSlot(slotKey)}>
                      {isEditing ? (
                        <select autoFocus defaultValue={classId||''} onBlur={(e)=>assignClass(slotKey,e.target.value)}
                          onChange={(e)=>assignClass(slotKey,e.target.value)}
                          style={{width:'100%', fontSize:'12px', padding:'4px'}}>
                          <option value="">– leer –</option>
                          {classes.map(c => <option key={c.id} value={c.id}>{c.name} ({c.subject})</option>)}
                        </select>
                      ) : cls ? (
                        <div style={{background:colorFor(cls.subject), color:'white', borderRadius:'8px', padding:'6px 8px', fontSize:'12px'}}>
                          <div style={{fontWeight:'bold'}}>{cls.name}</div>
                          <div style={{opacity:0.85}}>{cls.subject}</div>
                        </div>
                      ) : (
                        <div style={{color: PALETTE.border, fontSize:'12px', textAlign:'center', padding:'8px 0'}}>+</div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="lp-noprint" style={{marginTop:'10px', fontSize:'12px', color: PALETTE.textMuted}}>Klicke auf ein Feld, um eine Klasse zuzuweisen.</div>
    </div>
  );
}

const navBtnStyle = { background: PALETTE.card, border:`1px solid ${PALETTE.border}`, borderRadius:'8px', padding:'8px 12px', cursor:'pointer', color: PALETTE.headerDark };
const thStyle = { padding:'10px 8px', background: PALETTE.cream, color: PALETTE.headerDark, fontSize:'13px', borderBottom:`2px solid ${PALETTE.border}`, textAlign:'center' };
const tdStyle = { padding:'8px', borderBottom:`1px solid ${PALETTE.border}`, textAlign:'center', fontSize:'13px' };
const cardBase = { background: PALETTE.card, borderRadius:'12px', padding:'16px', border:`1px solid ${PALETTE.border}` };
const inputStyle = { padding:'7px 10px', borderRadius:'8px', border:`1px solid ${PALETTE.border}`, fontSize:'13px' };
const addBtnStyle = { background: PALETTE.header, color:'white', border:'none', borderRadius:'8px', padding:'7px 10px', cursor:'pointer' };

function ClassesView({ classes, setClasses }) {
  const [selectedClass, setSelectedClass] = useState(null);
  const [newClassName, setNewClassName] = useState('');
  const [newClassSubject, setNewClassSubject] = useState('Englisch');
  const [newStudentName, setNewStudentName] = useState('');

  const addClass = () => {
    if (!newClassName.trim()) return;
    setClasses([...classes, { id: 'c'+Date.now(), name: newClassName, subject: newClassSubject, students: [] }]);
    setNewClassName('');
  };
  const deleteClass = (id) => {
    setClasses(classes.filter(c => c.id !== id));
    if (selectedClass === id) setSelectedClass(null);
  };
  const addStudent = (classId) => {
    if (!newStudentName.trim()) return;
    setClasses(classes.map(c => c.id === classId ? {...c, students:[...c.students, newStudentName]} : c));
    setNewStudentName('');
  };
  const removeStudent = (classId, idx) => {
    setClasses(classes.map(c => c.id === classId ? {...c, students: c.students.filter((_,i)=>i!==idx)} : c));
  };

  const activeClass = classes.find(c => c.id === selectedClass);

  return (
    <div style={{display:'flex', gap:'20px', flexWrap:'wrap'}}>
      <div style={{flex:'1 1 260px', minWidth:'240px'}}>
        <div style={cardBase}>
          <div style={{fontWeight:'bold', color: PALETTE.headerDark, marginBottom:'10px'}}>Klassen</div>
          {classes.map(c => (
            <div key={c.id} onClick={() => setSelectedClass(c.id)}
              style={{
                display:'flex', justifyContent:'space-between', alignItems:'center',
                padding:'8px 10px', borderRadius:'8px', marginBottom:'4px', cursor:'pointer',
                background: selectedClass===c.id ? colorFor(c.subject) : PALETTE.cream,
                color: selectedClass===c.id ? 'white' : PALETTE.text
              }}>
              <span>{c.name} <span style={{fontSize:'11px', opacity:0.8}}>({c.subject})</span></span>
              <Trash2 size={14} onClick={(e)=>{e.stopPropagation(); deleteClass(c.id);}} style={{cursor:'pointer'}}/>
            </div>
          ))}
          <div style={{marginTop:'12px', display:'flex', gap:'6px', flexWrap:'wrap'}}>
            <input value={newClassName} onChange={e=>setNewClassName(e.target.value)} placeholder="Klassenname"
              style={{...inputStyle, flex:'1 1 100px'}} onKeyDown={e=>e.key==='Enter' && addClass()} />
            <select value={newClassSubject} onChange={e=>setNewClassSubject(e.target.value)} style={inputStyle}>
              {SUBJECTS.map(s=><option key={s}>{s}</option>)}
            </select>
            <button onClick={addClass} style={addBtnStyle}><Plus size={16}/></button>
          </div>
        </div>
      </div>

      <div style={{flex:'2 1 400px', minWidth:'280px'}}>
        <div style={cardBase}>
          {!activeClass ? (
            <div style={{color: PALETTE.textMuted, textAlign:'center', padding:'40px 0'}}>Wähle links eine Klasse aus</div>
          ) : (
            <>
              <div style={{fontWeight:'bold', color: PALETTE.headerDark, marginBottom:'12px', fontSize:'16px'}}>
                {activeClass.name} · {activeClass.subject} ({activeClass.students.length} Schüler)
              </div>
              {activeClass.students.map((s, idx) => (
                <div key={idx} style={{display:'flex', justifyContent:'space-between', alignItems:'center', padding:'6px 0', borderBottom:`1px solid ${PALETTE.border}`}}>
                  <span>{s}</span>
                  <X size={14} onClick={()=>removeStudent(activeClass.id, idx)} style={{cursor:'pointer', color:'#C1584A'}}/>
                </div>
              ))}
              <div style={{marginTop:'12px', display:'flex', gap:'6px'}}>
                <input value={newStudentName} onChange={e=>setNewStudentName(e.target.value)} placeholder="Schülername"
                  style={{...inputStyle, flex:1}} onKeyDown={e=>e.key==='Enter' && addStudent(activeClass.id)} />
                <button onClick={()=>addStudent(activeClass.id)} style={addBtnStyle}><Plus size={16}/></button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function GradesView({ classes, grades, setGrades, notes, setNotes, jumpClass, clearJump }) {
  const [selectedClassId, setSelectedClassId] = useState(jumpClass || classes[0]?.id || '');
  const [newGrade, setNewGrade] = useState({});
  const [newNote, setNewNote] = useState({});

  useEffect(() => {
    if (jumpClass) {
      setSelectedClassId(jumpClass);
      clearJump();
    }
  }, [jumpClass]);

  const activeClass = classes.find(c => c.id === selectedClassId);

  const addGrade = (student, value) => {
    if (!value) return;
    const key = selectedClassId;
    const studentGrades = grades[key]?.[student] || [];
    setGrades({...grades, [key]: {...(grades[key]||{}), [student]: [...studentGrades, {value: parseFloat(value), date: new Date().toLocaleDateString('de-DE')}]}});
    setNewGrade({...newGrade, [student]: ''});
  };
  const addNote = (student, text) => {
    if (!text.trim()) return;
    const key = selectedClassId;
    const studentNotes = notes[key]?.[student] || [];
    setNotes({...notes, [key]: {...(notes[key]||{}), [student]: [...studentNotes, {text, date: new Date().toLocaleDateString('de-DE')}]}});
    setNewNote({...newNote, [student]: ''});
  };

  return (
    <div>
      <div style={{marginBottom:'16px'}}>
        <select value={selectedClassId} onChange={e=>setSelectedClassId(e.target.value)} style={{...inputStyle, fontSize:'14px'}}>
          {classes.map(c => <option key={c.id} value={c.id}>{c.name} · {c.subject}</option>)}
        </select>
      </div>
      {activeClass && (
        <div style={{display:'flex', flexDirection:'column', gap:'10px'}}>
          {activeClass.students.map(s => {
            const studentGrades = grades[selectedClassId]?.[s] || [];
            const studentNotes = notes[selectedClassId]?.[s] || [];
            return (
              <div key={s} style={cardBase}>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'8px'}}>
                  <span style={{fontWeight:'bold'}}>{s}</span>
                  <span style={{color: PALETTE.headerDark, fontWeight:'bold'}}>⌀ {avgGrade(studentGrades) || '–'}</span>
                </div>
                <div style={{display:'flex', flexWrap:'wrap', gap:'6px', marginBottom:'8px'}}>
                  {studentGrades.map((g,i) => (
                    <span key={i} style={{background: PALETTE.cream, padding:'3px 8px', borderRadius:'6px', fontSize:'12px'}}>
                      {g.value} <span style={{color: PALETTE.textMuted}}>({g.date})</span>
                    </span>
                  ))}
                </div>
                <div style={{display:'flex', gap:'6px', marginBottom:'10px'}}>
                  <input type="number" step="0.5" min="1" max="6" placeholder="Note (1-6)"
                    value={newGrade[s]||''} onChange={e=>setNewGrade({...newGrade,[s]:e.target.value})}
                    style={{...inputStyle, width:'110px'}} onKeyDown={e=>e.key==='Enter' && addGrade(s, newGrade[s])}/>
                  <button onClick={()=>addGrade(s, newGrade[s])} style={addBtnStyle}><Plus size={14}/></button>
                </div>
                {studentNotes.length > 0 && (
                  <div style={{marginBottom:'8px'}}>
                    {studentNotes.map((n,i) => (
                      <div key={i} style={{fontSize:'12px', color:'#5a5049', padding:'4px 0', borderTop:`1px solid ${PALETTE.border}`}}>
                        <Star size={11} style={{marginRight:'4px', display:'inline', color: PALETTE.accent}}/>{n.text} <span style={{color: PALETTE.textMuted}}>· {n.date}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div style={{display:'flex', gap:'6px'}}>
                  <input placeholder="Beobachtungsnotiz..." value={newNote[s]||''} onChange={e=>setNewNote({...newNote,[s]:e.target.value})}
                    style={{...inputStyle, flex:1}} onKeyDown={e=>e.key==='Enter' && addNote(s, newNote[s])}/>
                  <button onClick={()=>addNote(s, newNote[s]||'')} style={addBtnStyle}><Plus size={14}/></button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CalendarTasksView({ tasks, setTasks, events, setEvents }) {
  const [newTask, setNewTask] = useState('');
  const [newEvent, setNewEvent] = useState({ title:'', date:'' });

  const addTask = () => {
    if (!newTask.trim()) return;
    setTasks([...tasks, { id: Date.now(), text: newTask, done: false }]);
    setNewTask('');
  };
  const toggleTask = (id) => setTasks(tasks.map(t => t.id===id ? {...t, done:!t.done} : t));
  const deleteTask = (id) => setTasks(tasks.filter(t => t.id !== id));

  const addEvent = () => {
    if (!newEvent.title.trim() || !newEvent.date) return;
    setEvents([...events, {...newEvent, id: Date.now()}].sort((a,b)=>a.date.localeCompare(b.date)));
    setNewEvent({ title:'', date:'' });
  };
  const deleteEvent = (id) => setEvents(events.filter(e => e.id !== id));

  return (
    <div style={{display:'flex', gap:'20px', flexWrap:'wrap'}}>
      <div style={{flex:'1 1 320px', minWidth:'280px'}}>
        <div style={cardBase}>
          <div style={{fontWeight:'bold', color: PALETTE.headerDark, marginBottom:'10px'}}>Aufgaben / To-dos</div>
          {tasks.map(t => (
            <div key={t.id} style={{display:'flex', alignItems:'center', gap:'8px', padding:'6px 0', borderBottom:`1px solid ${PALETTE.border}`}}>
              <input type="checkbox" checked={t.done} onChange={()=>toggleTask(t.id)} />
              <span style={{flex:1, textDecoration: t.done?'line-through':'none', color: t.done?PALETTE.textMuted:PALETTE.text}}>{t.text}</span>
              <X size={14} onClick={()=>deleteTask(t.id)} style={{cursor:'pointer', color:'#C1584A'}}/>
            </div>
          ))}
          <div style={{marginTop:'10px', display:'flex', gap:'6px'}}>
            <input value={newTask} onChange={e=>setNewTask(e.target.value)} placeholder="Neue Aufgabe..."
              style={{...inputStyle, flex:1}} onKeyDown={e=>e.key==='Enter' && addTask()} />
            <button onClick={addTask} style={addBtnStyle}><Plus size={16}/></button>
          </div>
        </div>
      </div>

      <div style={{flex:'1 1 320px', minWidth:'280px'}}>
        <div style={cardBase}>
          <div style={{fontWeight:'bold', color: PALETTE.headerDark, marginBottom:'10px'}}>Termine</div>
          {events.map(e => (
            <div key={e.id} style={{display:'flex', justifyContent:'space-between', alignItems:'center', padding:'6px 0', borderBottom:`1px solid ${PALETTE.border}`}}>
              <span><strong>{new Date(e.date).toLocaleDateString('de-DE')}</strong> — {e.title}</span>
              <X size={14} onClick={()=>deleteEvent(e.id)} style={{cursor:'pointer', color:'#C1584A'}}/>
            </div>
          ))}
          <div style={{marginTop:'10px', display:'flex', gap:'6px', flexWrap:'wrap'}}>
            <input type="date" value={newEvent.date} onChange={e=>setNewEvent({...newEvent, date:e.target.value})} style={inputStyle} />
            <input placeholder="Titel" value={newEvent.title} onChange={e=>setNewEvent({...newEvent, title:e.target.value})}
              style={{...inputStyle, flex:1}} onKeyDown={e=>e.key==='Enter' && addEvent()} />
            <button onClick={addEvent} style={addBtnStyle}><Plus size={16}/></button>
          </div>
        </div>
      </div>
    </div>
  );
}
