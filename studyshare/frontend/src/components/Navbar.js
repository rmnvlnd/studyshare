import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success('Вы вышли из системы');
    navigate('/');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-logo">📚 StudyShare</Link>
      <div className="navbar-links">
        <Link to="/">Объявления</Link>
        {user ? (
          <>
            <Link to="/create">+ Добавить</Link>
            <Link to="/my-requests">Мои заявки</Link>
            <Link to="/incoming-requests">Отклики</Link>
            <Link to="/profile">{user.name}</Link>
            <button onClick={handleLogout} className="btn btn-nav btn-sm">Выйти</button>
          </>
        ) : (
          <>
            <Link to="/login">Войти</Link>
            <Link to="/register" className="btn-nav">Регистрация</Link>
          </>
        )}
      </div>
    </nav>
  );
}
