import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from './services/api';
import PostCard from './components/PostCard';
import CreatePostModal from './components/CreatePostModal';
import MatchNotifications from './MatchNotifications';
import './dashboard.css';

function Dashboard() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('mixte');
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [error, setError] = useState('');

    // Déconnexion
    const handleLogout = () => {
        localStorage.removeItem('user'); // ou localStorage.clear();
        navigate('/login');
    };

    useEffect(() => {
        const storedUser = JSON.parse(localStorage.getItem('user'));
        if (!storedUser || (storedUser.type !== 'NORMAL' && storedUser.type !== 'COACH')) {
            navigate('/login');
            return;
        }
        setUser(storedUser);
        const defaultTab = storedUser.type === 'ADMIN' ? 'mixte' : 'public';
        setActiveTab(defaultTab);
    }, []);

    useEffect(() => {
        fetchPosts();
    }, [activeTab]);

    const fetchPosts = async () => {
        setLoading(true);
        try {
            let endpoint = '/posts';
            if (activeTab === 'offres') {
                endpoint = '/posts?categorie=offre_coach';
            } else if (activeTab === 'public') {
                endpoint = '/posts?categorie=public';
            }
            console.log('🔍 Fetching:', `http://localhost:5001/api${endpoint}`);
            const response = await api.get(endpoint);
            console.log('✅ Réponse:', response.data);
            setPosts(response.data.posts || []);
            setError('');
        } catch (err) {
            console.error('❌ Erreur chargement posts:', err);
            setError(`Impossible de charger les posts. ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    const handlePostCreated = () => {
        setShowCreateModal(false);
        fetchPosts();
    };

    return (
        <div className="dashboard-container">
            {/* HEADER */}
            <div className="dashboard-header">
                <div className="dashboard-header-info">
                    <h1 className="dashboard-title">📰 Fil d'actualité</h1>
                    <div className="dashboard-user-info">
                        <span className="dashboard-user-name">👤 {user?.prenom} {user?.nom}</span>
                        <span className="dashboard-score">⭐ {user?.score_fiabilite || 50}</span>
                        <span className="dashboard-role">
                            {user?.type === 'COACH' ? '🏋️ Coach' : '🏃 Sportif'}
                        </span>
                    </div>
                    <div className="dashboard-user-actions">
                        <Link to={`/profile/${user?.id}`} className="dashboard-profile-link">
                            👤 Mon profil
                        </Link>
                        <Link to="/edit-profile" className="dashboard-edit-link">
                            ✏️ Modifier mon profil
                        </Link>
                        <button onClick={handleLogout} className="logout-btn">
                            🚪 Déconnexion
                        </button>
                    </div>
                </div>
                <div className="dashboard-header-actions">
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="dashboard-new-post-btn"
                    >
                        + Nouveau post
                    </button>
                </div>
            </div>

            {/* NOTIFICATIONS DE MATCH */}
            {user && (
                <MatchNotifications 
                    userId={user.id} 
                    onUpdate={fetchPosts}
                />
            )}

            {/* TABS */}
            <div className="dashboard-tabs">
                {user?.type === 'ADMIN' && (
                    <button
                        onClick={() => setActiveTab('mixte')}
                        className={`dashboard-tab-btn ${activeTab === 'mixte' ? 'active' : ''}`}
                    >
                        📰 Fil complet
                    </button>
                )}
                <button
                    onClick={() => setActiveTab('public')}
                    className={`dashboard-tab-btn ${activeTab === 'public' ? 'active' : ''}`}
                >
                    🏃 Posts sportifs
                </button>
                <button
                    onClick={() => setActiveTab('offres')}
                    className={`dashboard-tab-btn ${activeTab === 'offres' ? 'active' : ''}`}
                >
                    🏋️ Offres coachs
                </button>
            </div>

            {/* CONTENT */}
            {loading ? (
                <p className="dashboard-loading">⏳ Chargement...</p>
            ) : error ? (
                <p className="dashboard-error">{error}</p>
            ) : posts.length === 0 ? (
                <p className="dashboard-empty">
                    {activeTab === 'offres'
                        ? 'Aucune offre de coach pour le moment.'
                        : activeTab === 'public'
                        ? 'Aucun post sportif pour le moment.'
                        : 'Aucun post pour le moment. Soyez le premier à publier !'}
                </p>
            ) : (
                <div className="dashboard-posts">
                    {posts.map(post => (
                        <PostCard
                            key={post.post_id}
                            post={post}
                            currentUser={user}
                            onRefresh={fetchPosts}
                        />
                    ))}
                </div>
            )}

            {showCreateModal && (
                <CreatePostModal
                    onClose={() => setShowCreateModal(false)}
                    onSuccess={handlePostCreated}
                    currentUser={user}
                />
            )}
        </div>
    );
}

export default Dashboard;