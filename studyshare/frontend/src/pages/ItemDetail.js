import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function ItemDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    api.get(`/items/${id}`)
      .then(res => setItem(res.data.item))
      .catch(() => toast.error('Объявление не найдено'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleRequest = async () => {
    if (!user) return navigate('/login');
    setRequesting(true);
    try {
      await api.post('/requests', { item_id: id, message });
      toast.success('Заявка отправлена!');
      setMessage('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Ошибка');
    } finally {
      setRequesting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Удалить объявление?')) return;
    try {
      await api.delete(`/items/${id}`);
      toast.success('Объявление удалено');
      navigate('/');
    } catch {
      toast.error('Ошибка удаления');
    }
  };

  if (loading) return <div className="loader">Загрузка...</div>;
  if (!item) return <div className="empty">Объявление не найдено</div>;

  const isOwner = user && user.id === item.user_id;
  const formatDate = (d) => new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="item-detail">
      <button onClick={() => navigate(-1)} className="btn btn-outline btn-sm" style={{ marginBottom: 20 }}>
        ← Назад
      </button>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <h2>{item.title}</h2>
          <span className={`badge badge-${item.type}`}>
            {item.type === 'exchange' ? '🔄 Обмен' : '🕐 Аренда'}
          </span>
        </div>

        <div className="item-meta">
          <span>👤 {item.user_name}</span>
          {item.category_name && <span>📂 {item.category_name}</span>}
          <span>📅 {formatDate(item.created_at)}</span>
          <span className={`badge badge-${item.status}`}>{item.status === 'active' ? 'Активно' : 'Закрыто'}</span>
        </div>

        <div className="item-description">
          {item.description || 'Описание не указано'}
        </div>

        {isOwner ? (
          <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
            <button className="btn btn-danger" onClick={handleDelete}>Удалить</button>
          </div>
        ) : item.status === 'active' && (
          <div style={{ marginTop: 20, borderTop: '1px solid #f1f5f9', paddingTop: 20 }}>
            <h3 style={{ marginBottom: 12 }}>Оставить заявку</h3>
            <div className="form-group">
              <label>Сообщение (необязательно)</label>
              <textarea
                placeholder="Расскажите о себе или условиях обмена..."
                value={message}
                onChange={e => setMessage(e.target.value)}
              />
            </div>
            <button className="btn btn-primary" onClick={handleRequest} disabled={requesting}>
              {requesting ? 'Отправляем...' : '📨 Отправить заявку'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
