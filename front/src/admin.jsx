import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from "./services/api";

function Admin() {
    const navigate = useNavigate();
    const [coaches, setCoaches] = useState([]);
    const [message, setMessage] = useState('');
    const [welcomeMessage, setWelcomeMessage] = useState('');

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user'));
        if (!user || user.type !== 'ADMIN') {
            navigate('/login');
            return;
        }

        const welcome = localStorage.getItem('welcomeMessage');
        if (welcome) {
            setWelcomeMessage(welcome);
            setTimeout(() => {
                localStorage.removeItem('welcomeMessage');
                setWelcomeMessage('');
            }, 3000);
        }

        fetchCoaches();
    }, []);

    const fetchCoaches = async () => {
        try {
            const response = await api.get('/auth/admin/coaches-pending');
            setCoaches(response.data.coaches);
            setMessage('');
        } catch (error) {
            console.error('Erreur fetchCoaches:', error);
            setMessage('❌ Erreur chargement des coaches');
        }
    };

    const handleApprove = async (coachId) => {
        try {
            await api.post(`/auth/admin/approve-coach/${coachId}`);
            setMessage('✅ Coach approuvé !');
            fetchCoaches();
        } catch (error) {
            setMessage('❌ Erreur lors de l\'approbation');
        }
    };

    const handleReject = async (coachId) => {
        try {
            await api.post(`/auth/admin/reject-coach/${coachId}`);
            setMessage('❌ Coach refusé');
            fetchCoaches();
        } catch (error) {
            setMessage('❌ Erreur lors du refus');
        }
    };

    const viewCertificat = (path) => {
        if (!path) return;
        const url = `http://localhost:5001/uploads/certificats/${path}`;
        window.open(url, '_blank');
    };

    return (
        <div style={{ padding: '30px' }}>
            <h1>👑 Tableau de bord Admin</h1>

            {welcomeMessage && (
                <div style={styles.successBox}>{welcomeMessage}</div>
            )}
            {message && (
                <p style={{ color: message.includes('✅') ? 'green' : 'red' }}>
                    {message}
                </p>
            )}

            <h2>⏳ Coaches en attente</h2>
            {coaches.length === 0 ? (
                <p>Aucun coach en attente</p>
            ) : (
                <div>
                    {coaches.map((coach) => (
                        <div key={coach.id} style={styles.coachCard}>
                            <div style={styles.coachInfo}>
                                <strong>{coach.prenom} {coach.nom}</strong> ({coach.email})
                            </div>
                            <div style={styles.coachDetails}>
                                <p><strong>Spécialités :</strong> {coach.specialites}</p>
                                <p><strong>Biographie :</strong> {coach.biographie}</p>
                                <p><strong>Tarif horaire :</strong> {coach.tarif_horaire} €</p>
                                <p><strong>Années d'expérience :</strong> {coach.annees_experience}</p>
                                <button onClick={() => viewCertificat(coach.certificat_path)} style={styles.certifButton}>
                                    📄 Voir le certificat
                                </button>
                            </div>
                            <div style={styles.actions}>
                                <button onClick={() => handleApprove(coach.id)} style={styles.approveButton}>
                                    ✅ Accepter
                                </button>
                                <button onClick={() => handleReject(coach.id)} style={styles.rejectButton}>
                                    ❌ Refuser
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

const styles = {
    successBox: {
        padding: '14px',
        backgroundColor: '#d4edda',
        color: '#155724',
        borderRadius: '10px',
        marginBottom: '15px',
        textAlign: 'center',
        fontWeight: '500'
    },
    coachCard: {
        border: '1px solid #ddd',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '16px',
        backgroundColor: '#f9f9f9'
    },
    coachInfo: {
        fontSize: '18px',
        fontWeight: 'bold',
        marginBottom: '8px'
    },
    coachDetails: {
        marginBottom: '12px'
    },
    certifButton: {
        padding: '6px 12px',
        backgroundColor: '#2196F3',
        color: 'white',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        marginTop: '8px'
    },
    actions: {
        display: 'flex',
        gap: '10px'
    },
    approveButton: {
        padding: '8px 16px',
        backgroundColor: '#4CAF50',
        color: 'white',
        border: 'none',
        borderRadius: '6px',
        cursor: 'pointer'
    },
    rejectButton: {
        padding: '8px 16px',
        backgroundColor: '#f44336',
        color: 'white',
        border: 'none',
        borderRadius: '6px',
        cursor: 'pointer'
    }
};

export default Admin;