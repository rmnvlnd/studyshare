import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import toast from 'react-hot-toast';

export default function MyRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = async () => {
    try {
      const res = await api.get('/requests/my');
      setRequests(res.data.requests);
    } catch {
      toast.error('Ошибка загрузки заявок');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRequests(); }, []);

  const handleDelete = async (id) => {
    try {
      await api.delete(`/requests/${id}`);
      toast.success('Заявка отменена');
      setRequests(prev => prev.filter(r => r.id !== id));
    } catch {
      toast.error('Ошибка');
    }
  };

  const statusLabel = { pending: 'На рассмотрении', accepted: 'Принята', rejected: 'Отклонена' };

  return (
    <div>
      <div className="page-header">
        <h1>📨 Мои заявки</h1>
      </div>

      {loading ? (
        <div className="loader">Загрузка...</div>
      ) : requests.length === 0 ? (
        <div className="empty">Вы ещё не отправляли заявок. <Link to="/">Смотреть объявления</Link></div>
      ) : (
        requests.map(r => (
          <div key={r.id} className="request-item">
            <div>
              <Link to={`/items/${r.item_id}`} style={{ fontWeight: 600, color: '#2563eb', textDecoration: 'none' }}>
                {r.item_title}
              </Link>
              <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: 4 }}>
                Владелец: {r.owner_name}
                {r.message && <span> · «{r.message}»</span>}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <span className={`badge badge-${r.status}`}>{statusLabel[r.status]}</span>
              {r.status === 'pending' && (
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r.id)}>Отменить</button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
