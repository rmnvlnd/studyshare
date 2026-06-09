import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import toast from 'react-hot-toast';

export default function IncomingRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = async () => {
    try {
      const res = await api.get('/requests');
      setRequests(res.data.requests);
    } catch {
      toast.error('Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRequests(); }, []);

  const handleStatus = async (id, status) => {
    try {
      await api.put(`/requests/${id}`, { status });
      toast.success(status === 'accepted' ? 'Заявка принята!' : 'Заявка отклонена');
      setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));
    } catch {
      toast.error('Ошибка');
    }
  };

  const statusLabel = { pending: 'На рассмотрении', accepted: 'Принята', rejected: 'Отклонена' };

  return (
    <div>
      <div className="page-header">
        <h1>📬 Входящие заявки</h1>
      </div>

      {loading ? (
        <div className="loader">Загрузка...</div>
      ) : requests.length === 0 ? (
        <div className="empty">На ваши объявления пока нет заявок</div>
      ) : (
        requests.map(r => (
          <div key={r.id} className="request-item">
            <div>
              <Link to={`/items/${r.item_id}`} style={{ fontWeight: 600, color: '#2563eb', textDecoration: 'none' }}>
                {r.item_title}
              </Link>
              <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: 4 }}>
                От: <strong>{r.from_user_name}</strong>
                {r.message && <span> · «{r.message}»</span>}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <span className={`badge badge-${r.status}`}>{statusLabel[r.status]}</span>
              {r.status === 'pending' && (
                <>
                  <button className="btn btn-success btn-sm" onClick={() => handleStatus(r.id, 'accepted')}>✓ Принять</button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleStatus(r.id, 'rejected')}>✗ Отклонить</button>
                </>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
