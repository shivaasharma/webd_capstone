import { NavLink, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  return <div className="app-frame">
    <aside className="sidebar">
      <Link className="brand" to="/"><span className="brand-mark">s.</span><span>syllabus<span className="brand-light">track</span></span></Link>
      <div className="side-caption">YOUR WORKSPACE</div>
      <nav className="side-nav"><NavLink to="/" end className={({isActive})=>`side-link ${isActive?'active':''}`}><span className="nav-glyph">⌂</span>Overview<span className="nav-arrow">↗</span></NavLink><Link className="side-link" to="/#subjects"><span className="nav-glyph">▤</span>My subjects<span className="nav-arrow">↓</span></Link><NavLink to="/library" className={({isActive})=>`side-link ${isActive?'active':''}`}><span className="nav-glyph">✳</span>Open library<span className="nav-arrow">↗</span></NavLink>{user?.role==='hod'&&<NavLink to="/team" className={({isActive})=>`side-link ${isActive?'active':''}`}><span className="nav-glyph">♙</span>People & roles<span className="nav-arrow">↗</span></NavLink>}</nav>
      <div className="sidebar-spacer"/>
      <div className="side-note"><span className="note-star">✳</span><p>Progress is built<br/>one topic at a time.</p><span className="note-dots">● ● ●</span></div>
      <div className="sidebar-user"><div className="avatar">{user?.name?.slice(0,1).toUpperCase()}</div><div className="user-copy"><b>{user?.name}</b><small>{user?.role}</small></div><button title="Sign out" onClick={logout} className="signout">↗</button></div>
      <div className="side-foot">SYLLABUSTRACK <span>v1.0</span></div>
    </aside>
    <main className="workspace">{children}</main>
  </div>;
}
