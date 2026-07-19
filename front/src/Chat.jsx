import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from './services/api';

function Chat() {
    const { matchId } = useParams();
    const navigate = useNavigate();
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState('');
    const messagesEndRef = useRef(null);

    useEffect(() => {
        const storedUser = JSON.parse(localStorage.getItem('user'));
        if (!storedUser) {
            navigate('/login');
            return;
        }
        setUser(storedUser);
        fetchMessages();
        const interval = setInterval(fetchMessages, 3000);
        return () => clearInterval(interval);
    }, [matchId]);

    const fetchMessages = async () => {
        try {
            const response = await api.get(`/posts/messages/${matchId}`);
            setMessages(response.data.messages || []);
            scrollToBottom();
            setError('');
        } catch (error) {
            console.error('Erreur chargement messages:', error);
            setError('Impossible de charger les messages.');
        } finally {
            setLoading(false);
        }
    };

    const scrollToBottom = () => {
        setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
    };

    const handleSend = async (e) => {
        e.preventDefault();
        if (!newMessage.trim()) return;
        setSending(true);
        setError('');
        try {
            await api.post('/posts/messages', {
                match_id: matchId,
                expediteur_id: user.id,
                contenu: newMessage
            });
            setNewMessage('');
            fetchMessages(); // recharge immédiatement
        } catch (error) {
            console.error('Erreur envoi message:', error);
            setError('❌ Échec de l\'envoi. Cliquez sur "Réessayer" pour renvoyer.');
        } finally {
            setSending(false);
        }
    };

    const retrySend = () => {
        if (newMessage.trim()) {
            handleSend(new Event('submit')); // réutiliser la même fonction
        }
    };

    if (loading) return <div style={styles.loading}>⏳ Chargement de la discussion...</div>;

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <button onClick={() => navigate('/dashboard')} style={styles.backBtn}>← Retour</button>
                <h2 style={styles.title}>💬 Discussion</h2>
            </div>
            <div style={styles.messagesContainer}>
                {messages.length === 0 ? (
                    <p style={styles.empty}>Aucun message. Commencez la conversation !</p>
                ) : (
                    messages.map((msg) => (
                        <div
                            key={msg.id}
                            style={{
                                ...styles.message,
                                alignSelf: msg.expediteur_id === user?.id ? 'flex-end' : 'flex-start',
                                backgroundColor: msg.expediteur_id === user?.id ? '#4CAF50' : '#e0e0e0',
                                color: msg.expediteur_id === user?.id ? 'white' : 'black',
                            }}
                        >
                            <div style={styles.msgHeader}>
                                <strong>{msg.prenom} {msg.nom}</strong>
                                <span style={styles.msgTime}>{new Date(msg.date_envoi).toLocaleTimeString()}</span>
                            </div>
                            <div>{msg.contenu}</div>
                        </div>
                    ))
                )}
                <div ref={messagesEndRef} />
            </div>

            {error && (
                <div style={styles.errorBox}>
                    {error}
                    <button onClick={retrySend} style={styles.retryBtn}>🔄 Réessayer</button>
                </div>
            )}

            <form onSubmit={handleSend} style={styles.inputForm}>
                <input
                    type="text"
                    placeholder="Écrivez un message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    style={styles.input}
                    disabled={sending}
                />
                <button type="submit" style={styles.sendBtn} disabled={sending}>
                    {sending ? '⏳' : 'Envoyer'}
                </button>
            </form>
        </div>
    );
}

const styles = {
    container: {
        maxWidth: '800px',
        margin: '20px auto',
        padding: '20px',
        fontFamily: 'Segoe UI, Arial, sans-serif',
        height: '80vh',
        display: 'flex',
        flexDirection: 'column'
    },
    header: {
        display: 'flex',
        alignItems: 'center',
        gap: '20px',
        marginBottom: '20px'
    },
    backBtn: {
        padding: '8px 16px',
        backgroundColor: '#f44336',
        color: 'white',
        border: 'none',
        borderRadius: '6px',
        cursor: 'pointer'
    },
    title: { margin: 0, fontSize: '24px' },
    messagesContainer: {
        flex: 1,
        overflowY: 'auto',
        border: '1px solid #ddd',
        borderRadius: '8px',
        padding: '15px',
        backgroundColor: '#f9f9f9',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        marginBottom: '15px'
    },
    message: {
        padding: '10px 14px',
        borderRadius: '12px',
        maxWidth: '70%',
        wordWrap: 'break-word'
    },
    msgHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        gap: '10px',
        fontSize: '12px',
        marginBottom: '4px',
        color: '#333'
    },
    msgTime: { fontSize: '10px', color: '#555' },
    empty: { textAlign: 'center', color: '#999', padding: '40px 0' },
    inputForm: {
        display: 'flex',
        gap: '10px'
    },
    input: {
        flex: 1,
        padding: '12px',
        borderRadius: '20px',
        border: '1px solid #ddd',
        outline: 'none',
        fontSize: '15px'
    },
    sendBtn: {
        padding: '12px 24px',
        backgroundColor: '#4CAF50',
        color: 'white',
        border: 'none',
        borderRadius: '20px',
        cursor: 'pointer'
    },
    errorBox: {
        padding: '10px',
        backgroundColor: '#ffebee',
        color: '#c62828',
        borderRadius: '8px',
        marginBottom: '10px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    retryBtn: {
        padding: '6px 12px',
        backgroundColor: '#2196F3',
        color: 'white',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer'
    },
    loading: { textAlign: 'center', padding: '40px', fontSize: '18px', color: '#999' }
};

export default Chat;