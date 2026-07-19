import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Register from './Register';
import Login from './Login';
import Admin from './Admin';
import Dashboard from './Dashboard';
import Profile from './Profile';
import Chat from './Chat';
import ProfileEdit from './ProfileEdit';   // ← nom corrigé

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Register />} />
                <Route path="/login" element={<Login />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/profile/:userId" element={<Profile />} />
                <Route path="/edit-profile" element={<ProfileEdit />} />   {/* ← nom corrigé */}
                <Route path="/chat/:matchId" element={<Chat />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;