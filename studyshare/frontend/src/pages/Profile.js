import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';

export default function Profile() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      api.get(`/items/user/${user.id}`)
        .then(res => setItems(res.data.items))
        .finally(() => setLoading(false));
    }
  }, [user]);

  const roleLabel = { admin: 'Администратор', moderator: 'Модератор', user: 'Пользователь' };

  return (
    <div>
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="profile-info">
          <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
          <div>
            <h2>{user.name}</h2>
            <p style={{ color: '#64748b', fontSize: '0.9rem' }}>{user.email}</p>
            <span className="role-badge">{roleLabel[user.role] || user.role}</span>
          </div>
        </div>
      </div>

      <div className="page-header">
        <h2>Мои объявления ({items.length})</h2>
        <Link to="/create" className="btn btn-primary btn-sm">+ Добавить</Link>
      </div>

      {loading ? (
        <div className="loader">Загрузка...</div>
      ) : items.length === 0 ? (
        <div className="empty">У вас ещё нет объявлений. <Link to="/create">Создать</Link></div>
      ) : (
        <div className="item-grid">
          {items.map(item => (
            <Link to={`/items/${item.id}`} key={item.id} className="item-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span className={`badge badge-${item.type}`}>
                  {item.type === 'exchange' ? '🔄 Обмен' : '🕐 Аренда'}
                </span>
                <span className={`badge badge-${item.status}`}>{item.status === 'active' ? 'Активно' : 'Закрыто'}</span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.description || 'Без описания'}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
