'use client';
import { useState } from 'react';
import Link from 'next/link';
import type { Row } from '@/lib/data';
export function Calendar({events,labs}:{events:Row[];labs:Row[]}){
 const [mode,setMode]=useState('month');const [date,setDate]=useState(()=>new Date());
 const start=new Date(date.getFullYear(),date.getMonth(),mode==='month'?1:date.getDate());
 start.setDate(start.getDate()-(start.getDay()+6)%7);
 const days=Array.from({length:mode==='month'?42:7},(_,i)=>new Date(start.getFullYear(),start.getMonth(),start.getDate()+i));
 const key=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 const wib=(s:string)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(s));
 return <section className="card section"><div className="section-heading"><h2>{date.toLocaleDateString('id-ID',{month:'long',year:'numeric'})}</h2><div className="actions"><button className="button" onClick={()=>setDate(new Date(date.getFullYear(),date.getMonth()-(mode==='month'?1:0),date.getDate()-(mode==='week'?7:0)))}>Sebelumnya</button><button className="button" onClick={()=>setDate(new Date())}>Hari ini</button><button className="button" onClick={()=>setDate(new Date(date.getFullYear(),date.getMonth()+(mode==='month'?1:0),date.getDate()+(mode==='week'?7:0)))}>Berikutnya</button><select aria-label="Tampilan kalender" value={mode} onChange={e=>setMode(e.target.value)}><option value="month">Bulanan</option><option value="week">Mingguan</option></select></div></div><div className="calendar-scroll"><div className="calendar">{['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(d=><div className="calendar-label" key={d}>{d}</div>)}{days.map(d=><div className={'calendar-day '+(d.getMonth()!==date.getMonth()?'muted':'')} key={key(d)}><strong>{d.getDate()}</strong>{events.filter(e=>wib(e.start_datetime)===key(d)&&e.status!=='cancelled').map(e=><Link key={e.id} href={'/app/schedules?q='+encodeURIComponent(e.activity_name)} className="calendar-event"><strong>{e.activity_name}</strong><small>{new Date(e.start_datetime).toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit'})} WIB · {labs.find(l=>l.id===e.laboratory_id)?.name}</small></Link>)}</div>)}</div></div></section>;
}
