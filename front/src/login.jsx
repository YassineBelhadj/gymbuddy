import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from './services/api';

function Login() {
    const [selectedRole, setSelectedRole] = useState('sportif');
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [message, setMessage] = useState('');
    const [isError, setIsError] = useState(false);

    const handleChange = (e) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                email: formData.email,
                password: formData.password,
                role: selectedRole
            };
            console.log('📤 Envoi au backend (payload) :', payload);

            const response = await api.post('/auth/login', payload);
            setMessage('✅ ' + response.data.message);
            setIsError(false);

            localStorage.setItem('user', JSON.stringify(response.data.user));

            const user = response.data.user;

            setTimeout(() => {
                if (user.type === 'ADMIN') {
                    window.location.href = '/admin';
                } else {
                    window.location.href = '/dashboard';
                }
            }, 2000);

        } catch (error) {
            console.error('❌ Erreur de connexion :', error.response?.data || error.message);
            setMessage('❌ ' + (error.response?.data?.message || 'Erreur serveur'));
            setIsError(true);
        }
    };

    const roleColors = {
        sportif: { bg: '#2196F3', text: 'white' },
        coach: { bg: '#FF9800', text: 'white' },
        admin: { bg: '#9C27B0', text: 'white' }
    };

    const currentColor = roleColors[selectedRole] || roleColors.sportif;

    return (
        <div style={styles.container}>
            <h2 style={styles.title}>
                {selectedRole === 'sportif' && '🏃'}
                {selectedRole === 'coach' && '🏋️'}
                {selectedRole === 'admin' && '👑'}
                {' '}Connexion {selectedRole === 'sportif' && 'Sportif'}
                {selectedRole === 'coach' && 'Coach'}
                {selectedRole === 'admin' && 'Admin'}
            </h2>

            <div style={styles.tabsContainer}>
                <button
                    onClick={() => setSelectedRole('sportif')}
                    style={selectedRole === 'sportif' ? styles.tabActiveSportif : styles.tab}
                >
                    🏃 Sportif
                </button>
                <button
                    onClick={() => setSelectedRole('coach')}
                    style={selectedRole === 'coach' ? styles.tabActiveCoach : styles.tab}
                >
                    🏋️ Coach
                </button>
                <button
                    onClick={() => setSelectedRole('admin')}
                    style={selectedRole === 'admin' ? styles.tabActiveAdmin : styles.tab}
                >
                    👑 Admin
                </button>
            </div>

            {message && (
                <div style={isError ? styles.errorBox : styles.successBox}>
                    {message}
                </div>
            )}

            <form onSubmit={handleSubmit} style={styles.form}>
                <input
                    type="email"
                    name="email"
                    placeholder="Email"
                    value={formData.email}
                    onChange={handleChange}
                    style={styles.input}
                    required
                />
                <input
                    type="password"
                    name="password"
                    placeholder="Mot de passe"
                    value={formData.password}
                    onChange={handleChange}
                    style={styles.input}
                    required
                />
                <button 
                    type="submit" 
                    style={{
                        ...styles.button,
                        backgroundColor: currentColor.bg,
                    }}
                >
                    Se connecter en tant que {selectedRole === 'sportif' && 'Sportif'}
                    {selectedRole === 'coach' && 'Coach'}
                    {selectedRole === 'admin' && 'Admin'}
                </button>
            </form>

            <div style={styles.registerLink}>
                <p>Pas encore de compte ? <Link to="/" style={styles.link}>S'inscrire</Link></p>
            </div>
        </div>
    );
}

const styles = {
    container: {
        maxWidth: '480px',
        margin: '50px auto',
        padding: '30px',
        borderRadius: '16px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
        fontFamily: 'Segoe UI, Arial, sans-serif',
        backgroundColor: '#fff'
    },
    title: {
        textAlign: 'center',
        color: '#333',
        marginBottom: '20px',
        fontSize: '24px'
    },
    tabsContainer: {
        display: 'flex',
        marginBottom: '25px',
        borderRadius: '12px',
        overflow: 'hidden',
        border: '1px solid #e0e0e0'
    },
    tab: {
        flex: 1,
        padding: '14px',
        border: 'none',
        backgroundColor: '#f5f5f5',
        cursor: 'pointer',
        fontSize: '15px',
        fontWeight: '600',
        color: '#666'
    },
    tabActiveSportif: {
        flex: 1,
        padding: '14px',
        border: 'none',
        backgroundColor: '#2196F3',
        color: 'white',
        cursor: 'pointer',
        fontSize: '15px',
        fontWeight: '600'
    },
    tabActiveCoach: {
        flex: 1,
        padding: '14px',
        border: 'none',
        backgroundColor: '#FF9800',
        color: 'white',
        cursor: 'pointer',
        fontSize: '15px',
        fontWeight: '600'
    },
    tabActiveAdmin: {
        flex: 1,
        padding: '14px',
        border: 'none',
        backgroundColor: '#9C27B0',
        color: 'white',
        cursor: 'pointer',
        fontSize: '15px',
        fontWeight: '600'
    },
    form: {
        display: 'flex',
        flexDirection: 'column',
        gap: '14px'
    },
    input: {
        padding: '12px 14px',
        borderRadius: '10px',
        border: '2px solid #ddd',
        fontSize: '15px',
        outline: 'none',
        transition: 'all 0.2s',
        backgroundColor: '#fff'
    },
    button: {
        padding: '16px',
        color: 'white',
        border: 'none',
        borderRadius: '10px',
        fontSize: '16px',
        fontWeight: '600',
        cursor: 'pointer',
        marginTop: '10px',
        transition: 'background-color 0.2s'
    },
    successBox: {
        padding: '14px',
        backgroundColor: '#d4edda',
        color: '#155724',
        borderRadius: '10px',
        marginBottom: '15px',
        textAlign: 'center',
        fontWeight: '500'
    },
    errorBox: {
        padding: '14px',
        backgroundColor: '#f8d7da',
        color: '#721c24',
        borderRadius: '10px',
        marginBottom: '15px',
        textAlign: 'center',
        fontWeight: '500'
    },
    registerLink: {
        marginTop: '25px',
        paddingTop: '20px',
        borderTop: '1px solid #eee',
        textAlign: 'center'
    },
    link: {
        color: '#2196F3',
        textDecoration: 'none',
        fontWeight: '600'
    }
};

export default Login;