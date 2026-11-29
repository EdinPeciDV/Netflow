import { useEffect, useState, FormEvent } from 'react';
import api from '../api/client';
import './Profile.css';

interface UserProfile {
  id: string;
  email: string;
  role: string;
  createdAt: string;
  updatedAt: string;
}

export default function Profile() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [email, setEmail] = useState('');
  const [emailMsg, setEmailMsg] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');

  useEffect(() => {
    api
      .get<UserProfile>('/users/me')
      .then((res) => {
        setProfile(res.data);
        setEmail(res.data.email);
      })
      .catch(() => setError('Failed to load profile'))
      .finally(() => setLoading(false));
  }, []);

  async function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    setEmailMsg('');
    try {
      const res = await api.patch<UserProfile>('/users/me', { email });
      setProfile(res.data);
      setEmailMsg('Email updated');
    } catch (err: any) {
      setEmailMsg(err.response?.data?.message || 'Update failed');
    }
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    setPwMsg('');
    if (newPassword !== confirmPassword) {
      setPwMsg('Passwords do not match');
      return;
    }
    try {
      await api.patch('/users/me', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwMsg('Password changed');
    } catch (err: any) {
      setPwMsg(err.response?.data?.message || 'Password change failed');
    }
  }

  if (loading) return <p className="profile-loading">Loading…</p>;
  if (error) return <p className="profile-error">{error}</p>;

  return (
    <div className="profile-page">
      <h2>Profile & Settings</h2>

      <section className="profile-card">
        <h3>Account Info</h3>
        <div className="info-grid">
          <span className="info-label">Email</span>
          <span>{profile?.email}</span>
          <span className="info-label">Role</span>
          <span className="role-badge">{profile?.role}</span>
          <span className="info-label">Member since</span>
          <span>{profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : '—'}</span>
        </div>
      </section>

      <section className="profile-card">
        <h3>Change Email</h3>
        <form onSubmit={handleEmailSubmit} className="profile-form">
          <div className="field">
            <label>Email address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-footer">
            <button type="submit" className="btn-primary">Update Email</button>
            {emailMsg && <span className="form-msg">{emailMsg}</span>}
          </div>
        </form>
      </section>

      <section className="profile-card">
        <h3>Change Password</h3>
        <form onSubmit={handlePasswordSubmit} className="profile-form">
          <div className="field">
            <label>Current password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>New password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
            />
          </div>
          <div className="field">
            <label>Confirm new password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
            />
          </div>
          <div className="form-footer">
            <button type="submit" className="btn-primary">Change Password</button>
            {pwMsg && <span className="form-msg">{pwMsg}</span>}
          </div>
        </form>
      </section>
    </div>
  );
}
