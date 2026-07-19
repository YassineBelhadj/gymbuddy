import { useState, useCallback } from 'react';
import api from "./services/api";
import { Link } from 'react-router-dom';

function InputField({ label, type, name, value, onChange, error, placeholder, ...props }) {
    return (
        <div style={inputGroupStyle}>
            <label style={labelStyle}>{label}</label>
            <input
                type={type}
                name={name}
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                style={{
                    ...inputStyle,
                    borderColor: error ? '#f44336' : '#ddd',
                    backgroundColor: error ? '#fff5f5' : '#fff'
                }}
                {...props}
            />
            {error && <span style={errorTextStyle}>{error}</span>}
        </div>
    );
}

const inputGroupStyle = { display: 'flex', flexDirection: 'column', gap: '5px' };
const labelStyle = { fontSize: '14px', fontWeight: '600', color: '#444' };
const inputStyle = { padding: '12px 14px', borderRadius: '10px', border: '2px solid #ddd', fontSize: '15px', transition: 'all 0.2s', outline: 'none' };
const errorTextStyle = { color: '#f44336', fontSize: '12px', fontWeight: '500' };

function Register() {
    const [activeTab, setActiveTab] = useState('normal');
    const [message, setMessage] = useState('');
    const [isError, setIsError] = useState(false);
    const [errors, setErrors] = useState({});

    const [normalData, setNormalData] = useState({
        email: '', password: '', confirmPassword: '', nom: '', prenom: '', date_naissance: ''
    });

    const [coachData, setCoachData] = useState({
        email: '', password: '', confirmPassword: '', nom: '', prenom: '', date_naissance: '',
        specialites: '', biographie: '', tarif_horaire: '', annees_experience: ''
    });

    const [certificatFile, setCertificatFile] = useState(null);
    const [certificatPreview, setCertificatPreview] = useState(null);

    const validateEmail = (email) => {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email) return "L'email est obligatoire";
        if (!regex.test(email)) return "Format invalide (ex: nom@email.com)";
        return "";
    };

    const validatePassword = (password) => {
        if (!password) return "Le mot de passe est obligatoire";
        if (password.length < 8) return "Minimum 8 caractères";
        if (!/[A-Z]/.test(password)) return "Doit contenir une majuscule";
        if (!/[a-z]/.test(password)) return "Doit contenir une minuscule";
        if (!/[0-9]/.test(password)) return "Doit contenir un chiffre";
        if (!/[!@#$%^&*]/.test(password)) return "Doit contenir un caractère spécial";
        return "";
    };

    const validateConfirmPassword = (password, confirm) => {
        if (!confirm) return "Confirmez votre mot de passe";
        if (password !== confirm) return "Les mots de passe ne correspondent pas";
        return "";
    };

    const validateName = (name) => {
        if (!name) return "Ce champ est obligatoire";
        if (name.length < 2) return "Minimum 2 caractères";
        if (name.length > 50) return "Maximum 50 caractères";
        if (!/^[a-zA-ZÀ-ÿ\s-]+$/.test(name)) return "Lettres, espaces et tirets uniquement";
        return "";
    };

    const validateDate = (date) => {
        if (!date) return "La date est obligatoire";
        const birthDate = new Date(date);
        const today = new Date();
        const age = today.getFullYear() - birthDate.getFullYear();
        if (age < 16) return "Vous devez avoir au moins 16 ans";
        if (age > 100) return "Date invalide";
        return "";
    };

    const validateSpecialites = (spec) => {
        if (!spec) return "Les spécialités sont obligatoires";
        if (spec.length < 3) return "Minimum 3 caractères";
        return "";
    };

    const validateBio = (bio) => {
        if (!bio) return "La biographie est obligatoire";
        if (bio.length < 20) return "Minimum 20 caractères";
        if (bio.length > 500) return "Maximum 500 caractères";
        return "";
    };

    const validateTarif = (tarif) => {
        if (!tarif) return "Le tarif est obligatoire";
        if (isNaN(tarif) || tarif <= 0) return "Doit être un nombre positif";
        if (tarif > 1000) return "Maximum 1000€";
        return "";
    };

    const validateExp = (exp) => {
        if (exp === '') return "Ce champ est obligatoire";
        if (isNaN(exp) || exp < 0) return "Doit être positif";
        if (exp > 50) return "Maximum 50 ans";
        return "";
    };

    const handleNormalChange = useCallback((e) => {
        const { name, value } = e.target;
        setNormalData(prev => ({ ...prev, [name]: value }));
        let error = "";
        switch (name) {
            case 'email': error = validateEmail(value); break;
            case 'password': 
                error = validatePassword(value);
                setErrors(prev => ({ ...prev, confirmPassword: validateConfirmPassword(value, prev.confirmPassword || '') }));
                break;
            case 'confirmPassword': error = validateConfirmPassword(normalData.password, value); break;
            case 'nom': case 'prenom': error = validateName(value); break;
            case 'date_naissance': error = validateDate(value); break;
            default: break;
        }
        setErrors(prev => ({ ...prev, [name]: error }));
    }, [normalData.password]);

    const handleCoachChange = useCallback((e) => {
        const { name, value } = e.target;
        setCoachData(prev => ({ ...prev, [name]: value }));
        let error = "";
        switch (name) {
            case 'email': error = validateEmail(value); break;
            case 'password': 
                error = validatePassword(value);
                setErrors(prev => ({ ...prev, confirmPassword: validateConfirmPassword(value, prev.confirmPassword || '') }));
                break;
            case 'confirmPassword': error = validateConfirmPassword(coachData.password, value); break;
            case 'nom': case 'prenom': error = validateName(value); break;
            case 'date_naissance': error = validateDate(value); break;
            case 'specialites': error = validateSpecialites(value); break;
            case 'biographie': error = validateBio(value); break;
            case 'tarif_horaire': error = validateTarif(value); break;
            case 'annees_experience': error = validateExp(value); break;
            default: break;
        }
        setErrors(prev => ({ ...prev, [name]: error }));
    }, [coachData.password]);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
        if (!allowedTypes.includes(file.type)) {
            setErrors(prev => ({ ...prev, certificat: "Format : PDF, JPG ou PNG" }));
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setErrors(prev => ({ ...prev, certificat: "Fichier trop grand (max 5MB)" }));
            return;
        }
        setCertificatFile(file);
        setErrors(prev => ({ ...prev, certificat: "" }));
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onloadend = () => setCertificatPreview(reader.result);
            reader.readAsDataURL(file);
        } else {
            setCertificatPreview(null);
        }
    };

    const validateNormalForm = () => {
        const newErrors = {
            email: validateEmail(normalData.email),
            password: validatePassword(normalData.password),
            confirmPassword: validateConfirmPassword(normalData.password, normalData.confirmPassword),
            nom: validateName(normalData.nom),
            prenom: validateName(normalData.prenom),
            date_naissance: validateDate(normalData.date_naissance)
        };
        setErrors(prev => ({ ...prev, ...newErrors }));
        return !Object.values(newErrors).some(e => e);
    };

    const validateCoachForm = () => {
        const newErrors = {
            email: validateEmail(coachData.email),
            password: validatePassword(coachData.password),
            confirmPassword: validateConfirmPassword(coachData.password, coachData.confirmPassword),
            nom: validateName(coachData.nom),
            prenom: validateName(coachData.prenom),
            date_naissance: validateDate(coachData.date_naissance),
            specialites: validateSpecialites(coachData.specialites),
            biographie: validateBio(coachData.biographie),
            tarif_horaire: validateTarif(coachData.tarif_horaire),
            annees_experience: validateExp(coachData.annees_experience),
            certificat: certificatFile ? "" : "Le certificat est obligatoire"
        };
        setErrors(prev => ({ ...prev, ...newErrors }));
        return !Object.values(newErrors).some(e => e);
    };

    // ========================================
    // ⭐⭐⭐ ICI EST LA CORRECTION ⭐⭐⭐
    // ========================================

    const handleSubmitNormal = async (e) => {
        e.preventDefault();
        if (!validateNormalForm()) {
            setMessage('❌ Veuillez corriger les erreurs');
            setIsError(true);
            return;
        }
        try {
            const { confirmPassword, ...dataToSend } = normalData;
            
            // ✅ CORRIGÉ : /auth/register/normal (pas /auth/register)
            const response = await api.post('/auth/register/normal', dataToSend);
            
            setMessage('✅ ' + response.data.message);
            setIsError(false);
            setNormalData({ email: '', password: '', confirmPassword: '', nom: '', prenom: '', date_naissance: '' });
            setErrors({});
        } catch (error) {
            console.log('❌ ERREUR NORMAL:', error);
            setMessage('❌ ' + (error.response?.data?.message || 'Erreur serveur'));
            setIsError(true);
        }
    };

    const handleSubmitCoach = async (e) => {
        e.preventDefault();
        if (!validateCoachForm()) {
            setMessage('❌ Veuillez corriger les erreurs');
            setIsError(true);
            return;
        }
        try {
            const formData = new FormData();
            Object.keys(coachData).forEach(key => {
                if (key !== 'confirmPassword') formData.append(key, coachData[key]);
            });
            formData.append('certificat', certificatFile);

            // ✅ CORRIGÉ : /auth/register/coach (pas /auth/register)
            const response = await api.post('/auth/register/coach', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            
            setMessage('✅ ' + response.data.message);
            setIsError(false);
            setCoachData({ email: '', password: '', confirmPassword: '', nom: '', prenom: '', date_naissance: '', specialites: '', biographie: '', tarif_horaire: '', annees_experience: '' });
            setCertificatFile(null);
            setCertificatPreview(null);
            setErrors({});
        } catch (error) {
            console.log('❌ ERREUR COACH:', error);
            setMessage('❌ ' + (error.response?.data?.message || 'Erreur serveur'));
            setIsError(true);
        }
    };

    return (
        <div style={styles.container}>
            <h2 style={styles.title}>🎯 Inscription GymBuddy</h2>

            {message && (
                <div style={isError ? styles.errorBox : styles.successBox}>
                    {message}
                </div>
            )}

            <div style={styles.tabsContainer}>
                <button
                    onClick={() => { setActiveTab('normal'); setErrors({}); setMessage(''); }}
                    style={activeTab === 'normal' ? styles.tabActiveNormal : styles.tab}
                >
                    🏃 Sportif
                </button>
                <button
                    onClick={() => { setActiveTab('coach'); setErrors({}); setMessage(''); }}
                    style={activeTab === 'coach' ? styles.tabActiveCoach : styles.tab}
                >
                    🏋️ Coach
                </button>
            </div>

            {activeTab === 'normal' && (
                <form onSubmit={handleSubmitNormal} style={styles.form} noValidate>
                    <h3 style={styles.subtitle}>🏃 Inscription Sportif</h3>
                    <InputField label="Email *" type="email" name="email" value={normalData.email} onChange={handleNormalChange} error={errors.email} placeholder="ex: yassine@email.com" />
                    <InputField label="Mot de passe *" type="password" name="password" value={normalData.password} onChange={handleNormalChange} error={errors.password} placeholder="8+ caractères, maj, min, chiffre, spécial" />
                    <InputField label="Confirmer le mot de passe *" type="password" name="confirmPassword" value={normalData.confirmPassword} onChange={handleNormalChange} error={errors.confirmPassword} placeholder="Répétez votre mot de passe" />
                    <InputField label="Nom *" type="text" name="nom" value={normalData.nom} onChange={handleNormalChange} error={errors.nom} placeholder="Votre nom" />
                    <InputField label="Prénom *" type="text" name="prenom" value={normalData.prenom} onChange={handleNormalChange} error={errors.prenom} placeholder="Votre prénom" />
                    <InputField label="Date de naissance *" type="date" name="date_naissance" value={normalData.date_naissance} onChange={handleNormalChange} error={errors.date_naissance} />
                    <button type="submit" style={styles.buttonNormal}>S'inscrire comme Sportif</button>
                </form>
            )}

            {activeTab === 'coach' && (
                <form onSubmit={handleSubmitCoach} style={styles.form} encType="multipart/form-data" noValidate>
                    <h3 style={styles.subtitle}>🏋️ Inscription Coach</h3>
                    <InputField label="Email *" type="email" name="email" value={coachData.email} onChange={handleCoachChange} error={errors.email} placeholder="ex: coach@email.com" />
                    <InputField label="Mot de passe *" type="password" name="password" value={coachData.password} onChange={handleCoachChange} error={errors.password} placeholder="8+ caractères, maj, min, chiffre, spécial" />
                    <InputField label="Confirmer le mot de passe *" type="password" name="confirmPassword" value={coachData.confirmPassword} onChange={handleCoachChange} error={errors.confirmPassword} placeholder="Répétez votre mot de passe" />
                    <InputField label="Nom *" type="text" name="nom" value={coachData.nom} onChange={handleCoachChange} error={errors.nom} placeholder="Votre nom" />
                    <InputField label="Prénom *" type="text" name="prenom" value={coachData.prenom} onChange={handleCoachChange} error={errors.prenom} placeholder="Votre prénom" />
                    <InputField label="Date de naissance *" type="date" name="date_naissance" value={coachData.date_naissance} onChange={handleCoachChange} error={errors.date_naissance} />
                    <InputField label="Spécialités *" type="text" name="specialites" value={coachData.specialites} onChange={handleCoachChange} error={errors.specialites} placeholder="ex: Musculation, Yoga, CrossFit" />

                    <div style={styles.inputGroup}>
                        <label style={styles.label}>Biographie *</label>
                        <textarea name="biographie" value={coachData.biographie} onChange={handleCoachChange} placeholder="Décrivez votre expérience (20-500 caractères)" rows="3" style={{ ...styles.textarea, borderColor: errors.biographie ? '#f44336' : '#ddd', backgroundColor: errors.biographie ? '#fff5f5' : '#fff' }} />
                        {errors.biographie && <span style={styles.errorText}>{errors.biographie}</span>}
                        <span style={styles.charCount}>{coachData.biographie.length}/500</span>
                    </div>

                    <InputField label="Tarif horaire (€) *" type="number" name="tarif_horaire" value={coachData.tarif_horaire} onChange={handleCoachChange} error={errors.tarif_horaire} placeholder="ex: 50" min="0" step="0.01" />
                    <InputField label="Années d'expérience *" type="number" name="annees_experience" value={coachData.annees_experience} onChange={handleCoachChange} error={errors.annees_experience} placeholder="ex: 5" min="0" max="50" />

                    <div style={{ ...styles.uploadSection, borderColor: errors.certificat ? '#f44336' : '#ddd', backgroundColor: errors.certificat ? '#fff5f5' : '#f9f9f9' }}>
                        <label style={styles.label}>📄 Certificat *</label>
                        <input type="file" name="certificat" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileChange} style={styles.fileInput} />
                        <small style={styles.hint}>PDF, JPG, PNG (max 5MB)</small>
                        {errors.certificat && <span style={styles.errorText}>{errors.certificat}</span>}
                        {certificatPreview && <div style={styles.preview}><img src={certificatPreview} alt="Aperçu" style={styles.previewImage} /></div>}
                        {certificatFile && !certificatPreview && <div style={styles.fileInfo}>✅ {certificatFile.name}</div>}
                    </div>

                    <div style={styles.note}>⏳ Après inscription, votre compte sera en attente de validation.</div>
                    <button type="submit" style={styles.buttonCoach}>S'inscrire comme Coach</button>
                </form>
            )}

            <div style={styles.loginLink}>
                <p>Déjà un compte ? <Link to="/login" style={styles.link}>Se connecter</Link></p>
            </div>
        </div>
    );
}

const styles = {
    container: { maxWidth: '480px', margin: '30px auto', padding: '30px', borderRadius: '16px', boxShadow: '0 8px 32px rgba(0,0,0,0.1)', fontFamily: 'Segoe UI, Arial, sans-serif', backgroundColor: '#fff' },
    title: { textAlign: 'center', color: '#333', marginBottom: '20px', fontSize: '24px' },
    subtitle: { color: '#555', marginBottom: '15px', fontSize: '18px', borderBottom: '2px solid #eee', paddingBottom: '10px' },
    tabsContainer: { display: 'flex', marginBottom: '25px', borderRadius: '12px', overflow: 'hidden', border: '1px solid #e0e0e0' },
    tab: { flex: 1, padding: '14px', border: 'none', backgroundColor: '#f5f5f5', cursor: 'pointer', fontSize: '15px', fontWeight: '600', color: '#666' },
    tabActiveNormal: { flex: 1, padding: '14px', border: 'none', backgroundColor: '#2196F3', color: 'white', cursor: 'pointer', fontSize: '15px', fontWeight: '600' },
    tabActiveCoach: { flex: 1, padding: '14px', border: 'none', backgroundColor: '#FF9800', color: 'white', cursor: 'pointer', fontSize: '15px', fontWeight: '600' },
    form: { display: 'flex', flexDirection: 'column', gap: '14px' },
    inputGroup: { display: 'flex', flexDirection: 'column', gap: '5px' },
    label: { fontSize: '14px', fontWeight: '600', color: '#444' },
    textarea: { padding: '12px 14px', borderRadius: '10px', border: '2px solid #ddd', fontSize: '15px', resize: 'vertical', minHeight: '80px', fontFamily: 'inherit' },
    errorText: { color: '#f44336', fontSize: '12px', fontWeight: '500' },
    charCount: { color: '#999', fontSize: '12px', textAlign: 'right' },
    hint: { color: '#888', fontSize: '12px' },
    buttonNormal: { padding: '16px', backgroundColor: '#2196F3', color: 'white', border: 'none', borderRadius: '10px', fontSize: '16px', fontWeight: '600', cursor: 'pointer', marginTop: '10px' },
    buttonCoach: { padding: '16px', backgroundColor: '#FF9800', color: 'white', border: 'none', borderRadius: '10px', fontSize: '16px', fontWeight: '600', cursor: 'pointer', marginTop: '10px' },
    uploadSection: { padding: '16px', borderRadius: '10px', border: '2px dashed #ccc' },
    fileInput: { padding: '8px 0', width: '100%' },
    preview: { marginTop: '10px', textAlign: 'center' },
    previewImage: { maxWidth: '100%', maxHeight: '150px', borderRadius: '8px' },
    fileInfo: { marginTop: '10px', padding: '10px', backgroundColor: '#e8f5e9', borderRadius: '6px', color: '#2e7d32', fontSize: '14px', fontWeight: '500' },
    note: { padding: '12px', backgroundColor: '#FFF8E1', borderRadius: '8px', fontSize: '13px', color: '#E65100', fontWeight: '500' },
    loginLink: { marginTop: '25px', paddingTop: '20px', borderTop: '1px solid #eee', textAlign: 'center' },
    link: { color: '#4CAF50', textDecoration: 'none', fontWeight: '600' },
    successBox: { padding: '14px', backgroundColor: '#d4edda', color: '#155724', borderRadius: '10px', marginBottom: '15px', textAlign: 'center', fontWeight: '500' },
    errorBox: { padding: '14px', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '10px', marginBottom: '15px', textAlign: 'center', fontWeight: '500' }
};

export default Register;