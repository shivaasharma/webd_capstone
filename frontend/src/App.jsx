import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import SubjectPage from './pages/SubjectPage';
import TeamPage from './pages/TeamPage';
import LibraryPage from './pages/LibraryPage';

function Guard({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen"><span className="spinner"/>Finding your study space…</div>;
  if (!user) return <Navigate to="/login" replace/>;
  if (role && user.role !== role) return <Navigate to="/" replace/>;
  return children;
}

export default function App() {
  const { user } = useAuth();
  return <Routes>
    <Route path="/login" element={user ? <Navigate to="/" replace/> : <AuthPage/>}/>
    <Route path="/register" element={user ? <Navigate to="/" replace/> : <AuthPage register/>}/>
    <Route path="/" element={<Guard><Dashboard/></Guard>}/>
    <Route path="/subjects/:id" element={<Guard><SubjectPage/></Guard>}/>
    <Route path="/team" element={<Guard role="hod"><TeamPage/></Guard>}/>
    <Route path="/library" element={<Guard><LibraryPage/></Guard>}/>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes>;
}
