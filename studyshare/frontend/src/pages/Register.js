import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) return toast.error('Заполните все поля');
    if (form.password.length < 6) return toast.error('Пароль минимум 6 символов');
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      toast.success('Аккаунт создан!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Ошибка регистрации');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="card">
        <h2>Регистрация</h2>
        <p>Присоединяйтесь к StudyShare 📚</p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Имя</label>
            <input placeholder="Ваше имя" value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" placeholder="your@email.ru" value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Пароль</label>
            <input type="password" placeholder="Минимум 6 символов" value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })} />
          </div>
          <button className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Создаём...' : 'Зарегистрироваться'}
          </button>
        </form>
        <p style={{ textAlign: 'center', marginTop: 16, color: '#64748b', fontSize: '0.9rem' }}>
          Уже есть аккаунт? <Link to="/login" style={{ color: '#2563eb' }}>Войти</Link>
        </p>
      </div>
    </div>
  );
}
