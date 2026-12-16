import { useEffect, useRef, useState } from 'react';
import { Camera, Check, ChevronRight, Globe2, KeyRound, Mail, Moon, Pencil, ShieldCheck, Sun, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { authApi } from '../../api/auth.api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { LANGUAGES, useLocale } from '../../context/LocaleContext.jsx';
import { ROLE_LABELS } from '../../utils/roles.js';
import { getSupabaseClient } from '../../services/supabaseAuth.js';

const EMPTY_PROFILE = { fullName: '', organization: '', taxId: '', locale: 'es' };

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'U';
}

function isCompanyAdmin(role) {
  return ['admin_maestro', 'admin', 'pyme'].includes(role);
}

export default function ProfilePage() {
  const { user, updateProfile, refreshSession } = useAuth();
  const { changeLanguage } = useLocale();
  const fileInput = useRef(null);
  const [form, setForm] = useState(EMPTY_PROFILE);
  const [email, setEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('mitis-theme') || 'Claro'; } catch { return 'Claro'; }
  });
  const [saving, setSaving] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const canEditCompany = isCompanyAdmin(user?.role);

  useEffect(() => {
    setForm({
      fullName: user?.fullName || '',
      organization: user?.organization || '',
      taxId: user?.taxId || '',
      locale: user?.locale || 'es'
    });
    setEmail(user?.email || '');
  }, [user]);

  useEffect(() => {
    let active = true;
    if (!user?.avatarPath) {
      setAvatarUrl('');
      return undefined;
    }
    authApi.avatarUrl()
      .then((result) => { if (active) setAvatarUrl(result.url || ''); })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [user?.avatarPath]);

  const clearFeedback = () => { setError(''); setMessage(''); };

  async function saveProfile(event) {
    event.preventDefault();
    clearFeedback();
    const fullName = form.fullName.trim();
    const organization = form.organization.trim();
    if (!fullName) return setError('Escribe tu nombre completo.');
    if (canEditCompany && !organization) return setError('Escribe el nombre de la empresa.');

    setSaving('profile');
    try {
      const payload = { fullName, locale: form.locale };
      if (canEditCompany) {
        payload.organization = organization;
        payload.taxId = form.taxId.trim();
      }
      await updateProfile(payload);
      changeLanguage(form.locale);
      setMessage('Los datos del perfil se guardaron correctamente.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving('');
    }
  }

  async function requestEmailChange(event) {
    event.preventDefault();
    clearFeedback();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setError('Escribe un correo válido.');
    }
    if (user?.authProvider !== 'google' && !emailPassword) {
      return setError('Confirma tu contraseña actual para cambiar el correo.');
    }

    setSaving('email');
    try {
      const result = await authApi.requestEmailChange({
        email: email.trim(),
        ...(emailPassword ? { currentPassword: emailPassword } : {})
      });
      setEmailPassword('');
      setMessage(result.mensaje);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving('');
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    clearFeedback();
    if (user?.authProvider !== 'google' && !currentPassword) {
      return setError('Escribe tu contraseña actual.');
    }
    if (newPassword.length < 8 || !/[0-9!@#$]/.test(newPassword) || /(123|abc|qwerty)/i.test(newPassword)) {
      return setError('La nueva contraseña debe tener 8 caracteres e incluir un número o símbolo.');
    }
    if (newPassword !== confirmPassword) return setError('Las contraseñas nuevas no coinciden.');

    setSaving('password');
    try {
      await authApi.changePassword({
        ...(currentPassword ? { currentPassword } : {}),
        password: newPassword
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setMessage('La contraseña se actualizó correctamente.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving('');
    }
  }

  async function uploadAvatar(file) {
    clearFeedback();
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      return setError('La foto debe estar en formato JPG, PNG o WebP.');
    }
    if (file.size > 2 * 1024 * 1024) return setError('La foto no puede superar 2 MB.');

    setSaving('avatar');
    try {
      const upload = await authApi.createAvatarUploadUrl({ contentType: file.type });
      const { error: uploadError } = await getSupabaseClient()
        .storage
        .from('mitis-avatars')
        .uploadToSignedUrl(upload.path, upload.token, file, { contentType: file.type });
      if (uploadError) throw uploadError;

      const saved = await authApi.saveAvatar(upload.path);
      setAvatarUrl(saved.avatarUrl);
      await refreshSession();
      setMessage('La foto de perfil se actualizó correctamente.');
    } catch (requestError) {
      setError(requestError.message || 'No pudimos actualizar la foto de perfil.');
    } finally {
      setSaving('');
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  function changeTheme(value) {
    setTheme(value);
    document.documentElement.classList.toggle('dark', value === 'Noche');
    try { localStorage.setItem('mitis-theme', value); } catch { /* La preferencia queda activa durante esta sesión. */ }
  }

  return (
    <div className="profile-page">
      <header className="profile-page__head">
        <div>
          <p className="profile-page__eyebrow">Espacio personal</p>
          <h1>Mi perfil</h1>
          <p className="profile-page__intro">Actualiza tu identidad, tus datos de empresa y la seguridad de tu cuenta.</p>
        </div>
      </header>

      <section className="profile-hero">
        <div className="profile-hero__glow" />
        <div className="profile-hero__identity">
          <div className="profile-avatar">
            {avatarUrl ? <img src={avatarUrl} alt={`Foto de ${user?.fullName || 'usuario'}`} /> : <span>{initials(user?.fullName)}</span>}
            <button type="button" aria-label="Cambiar foto" onClick={() => fileInput.current?.click()} disabled={saving === 'avatar'}>
              <Camera size={14} />
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={(event) => uploadAvatar(event.target.files?.[0])}
            />
          </div>
          <div>
            <div className="profile-hero__name"><h2>{user?.fullName || 'Usuario'}</h2></div>
            <p>{user?.email || 'Correo no disponible'}</p>
            <div className="profile-hero__meta">
              <span><UserRound size={14} /> {ROLE_LABELS[user?.role] || user?.role || 'Cuenta'}</span>
              <span><Globe2 size={14} /> {LANGUAGES.find((item) => item.code === form.locale)?.label || 'Español'}</span>
            </div>
          </div>
        </div>
        {canEditCompany && (
          <div className="profile-hero__company">
            <div className="profile-company-mark">{initials(user?.organization).slice(0, 2)}</div>
            <div>
              <small>EMPRESA</small>
              <strong>{user?.organization || 'Sin empresa registrada'}</strong>
              {user?.taxId && <span>{user.taxId}</span>}
            </div>
          </div>
        )}
      </section>

      {(error || message) && (
        <p className={`mitis-dashboard-message ${error ? 'is-error' : ''}`} role={error ? 'alert' : 'status'}>
          {error || message}
        </p>
      )}

      <div className="profile-layout">
        <section className="profile-main">
          <Card icon={<UserRound size={18} />} title="Identidad y preferencias" subtitle="La información de tu cuenta autenticada.">
            <form className="profile-form" onSubmit={saveProfile}>
              <label>
                <span>Nombre completo</span>
                <input value={form.fullName} maxLength={150} autoComplete="name" onChange={(event) => setForm((value) => ({ ...value, fullName: event.target.value }))} required />
              </label>
              <label>
                <span>Idioma</span>
                <select value={form.locale} onChange={(event) => setForm((value) => ({ ...value, locale: event.target.value }))}>
                  {LANGUAGES.map((language) => <option value={language.code} key={language.code}>{language.label}</option>)}
                </select>
              </label>
              <button className="mitis-button primary" type="submit" disabled={saving === 'profile'}>
                <Check size={15} /> {saving === 'profile' ? 'Guardando…' : 'Guardar perfil'}
              </button>
            </form>
          </Card>

          {canEditCompany && (
            <Card icon={<ShieldCheck size={18} />} title="Datos de empresa" subtitle="Solo la administración de la empresa puede modificar estos datos.">
              <form className="profile-form" onSubmit={saveProfile}>
                <label>
                  <span>Nombre de empresa</span>
                  <input value={form.organization} maxLength={150} autoComplete="organization" onChange={(event) => setForm((value) => ({ ...value, organization: event.target.value }))} required />
                </label>
                <label>
                  <span>Identificación legal</span>
                  <input value={form.taxId} maxLength={40} onChange={(event) => setForm((value) => ({ ...value, taxId: event.target.value }))} />
                </label>
                <button className="mitis-button secondary" type="submit" disabled={saving === 'profile'}>
                  <Pencil size={15} /> {saving === 'profile' ? 'Guardando…' : 'Guardar empresa'}
                </button>
              </form>
            </Card>
          )}

          <Card icon={<Mail size={18} />} title="Correo electrónico" subtitle="El cambio queda pendiente hasta confirmar el nuevo correo.">
            <form className="profile-form" onSubmit={requestEmailChange}>
              <label>
                <span>Correo actual</span>
                <input value={user?.email || ''} readOnly />
              </label>
              <label>
                <span>Nuevo correo</span>
                <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
              </label>
              {user?.authProvider !== 'google' && (
                <label>
                  <span>Contraseña actual</span>
                  <input type="password" autoComplete="current-password" value={emailPassword} onChange={(event) => setEmailPassword(event.target.value)} required />
                </label>
              )}
              <button className="mitis-button secondary" type="submit" disabled={saving === 'email'}>
                <Mail size={15} /> {saving === 'email' ? 'Enviando…' : 'Enviar confirmación'}
              </button>
            </form>
          </Card>

          <Card icon={<KeyRound size={18} />} title="Contraseña" subtitle="Usa una contraseña única de al menos 8 caracteres.">
            <form className="profile-form" onSubmit={changePassword}>
              {user?.authProvider !== 'google' && (
                <label>
                  <span>Contraseña actual</span>
                  <input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
                </label>
              )}
              <label>
                <span>Nueva contraseña</span>
                <input type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
              </label>
              <label>
                <span>Confirmar nueva contraseña</span>
                <input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
              </label>
              <button className="mitis-button secondary" type="submit" disabled={saving === 'password'}>
                <KeyRound size={15} /> {saving === 'password' ? 'Actualizando…' : 'Actualizar contraseña'}
              </button>
            </form>
          </Card>
        </section>

        <aside className="profile-aside">
          <article className="profile-card profile-card--appearance">
            <div className="profile-aside__title"><div><h2>Apariencia</h2><p>Preferencia de este dispositivo.</p></div></div>
            <div className="profile-theme-picker">
              <ThemeButton active={theme === 'Claro'} onClick={() => changeTheme('Claro')} icon={<Sun size={17} />} name="Claro" kind="light" />
              <ThemeButton active={theme === 'Noche'} onClick={() => changeTheme('Noche')} icon={<Moon size={17} />} name="Noche" kind="dark" />
            </div>
          </article>
          <article className="profile-privacy-note">
            <ShieldCheck size={19} />
            <div>
              <strong>Tu información está protegida</strong>
              <p>Consulta, descarga o gestiona tus datos personales.</p>
              <Link to="/cuenta/privacidad">Centro de privacidad <ChevronRight size={14} /></Link>
            </div>
          </article>
        </aside>
      </div>
    </div>
  );
}

function Card({ icon, title, subtitle, children }) {
  return (
    <article className="profile-card">
      <div className="profile-card__heading">
        <div className="profile-icon">{icon}</div>
        <div><h2>{title}</h2><p>{subtitle}</p></div>
      </div>
      {children}
    </article>
  );
}

function ThemeButton({ active, onClick, icon, name, kind }) {
  return (
    <button type="button" className={active ? 'active' : ''} onClick={onClick}>
      <span className={`profile-theme-swatch profile-theme-swatch--${kind}`}>{icon}</span>
      <strong>{name}</strong>
      {active && <Check size={15} />}
    </button>
  );
}
