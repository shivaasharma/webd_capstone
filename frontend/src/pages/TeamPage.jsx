import { useCallback, useEffect, useState } from 'react';
import AppShell from '../components/AppShell';
import { request } from '../api';

export default function TeamPage() {
  const [users,setUsers]=useState([]); const [search,setSearch]=useState(''); const [error,setError]=useState(''); const [saved,setSaved]=useState(''); const [busyId,setBusyId]=useState('');
  const load=useCallback(async()=>{try{const data=await request('/users');setUsers(data.users);setError('');}catch(err){setError(err.message);}},[]);
  useEffect(()=>{load();},[load]);
  async function changeRole(userId,role){setBusyId(userId);setError('');setSaved('');try{const data=await request(`/users/${userId}/role`,{method:'PATCH',body:JSON.stringify({role})});setUsers((prev)=>prev.map((person)=>person.id===userId?data.user:person));setSaved('Role updated.');}catch(err){setError(err.message);await load();}finally{setBusyId('');}}
  const filtered=users.filter((person)=>`${person.name} ${person.email} ${person.role}`.toLowerCase().includes(search.toLowerCase()));
  return <AppShell><main className="team-page"><div className="dashboard-topline"><span>YOUR PEOPLE <i className="live-dot"/> ROLE MANAGEMENT</span><span>{users.length} ACCOUNTS</span></div><div className="team-heading"><div><span className="eyebrow">HOD WORKSPACE</span><h1>People & roles</h1><p>Give each account the right place in the learning journey.</p></div><div className="team-count"><b>{String(users.length).padStart(2,'0')}</b><span>people</span></div></div>{error&&<div className="alert page-alert">{error}</div>}{saved&&<div className="success-alert">✓ {saved}</div>}
    <section className="people-card"><div className="people-toolbar"><div><span className="eyebrow">YOUR SCHOOL COMMUNITY</span><h2>Accounts <span>{filtered.length}</span></h2></div><input aria-label="Search accounts" value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search name or email…"/></div>
      <div className="people-table"><div className="people-row people-header"><span>PERSON</span><span>EMAIL ADDRESS</span><span>ROLE</span></div>{filtered.map((person)=>{const initials=person.name.split(/\s+/).map((part)=>part[0]).slice(0,2).join('').toUpperCase();return <div className="people-row" key={person.id}><div className="person-name"><i>{initials}</i><b>{person.name}</b></div><span className="person-email">{person.email}</span><label className="role-select"><select aria-label={`Role for ${person.name}`} value={person.role} disabled={busyId===person.id} onChange={(e)=>changeRole(person.id,e.target.value)}><option value="student">Student</option><option value="teacher">Teacher</option><option value="hod">HOD</option></select></label></div>;})}{filtered.length===0&&<div className="people-empty">No accounts match that search.</div>}</div>
    </section><p className="team-footnote"><span>✳</span> New registrations start as students. Promote an account to teacher before assigning them to a subject.</p></main></AppShell>;
}
