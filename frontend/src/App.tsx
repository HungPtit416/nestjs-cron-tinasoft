import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import { useAuth } from './auth/AuthContext';
import { LoginPage } from './components/LoginPage';
import { apiFetch } from './api/client';

interface Task {
  id: string;
  name: string;
  cronExpression: string;
  message: string;
}

function App() {
  const { user, loading, logout, hasPermission } = useAuth();

  const [cron, setCron] = useState({
    minute: '0',
    hour: '0',
    day: '0',
    month: '0',
    dayOfWeek: '0',
  });

  const [result, setResult] = useState<{ nextRun?: string; error?: string } | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTask, setNewTask] = useState({ name: '', message: '' });
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canViewTask = hasPermission('VIEW', 'TASK');
  const canCreateTask = hasPermission('CREATE', 'TASK');
  const canEditTask = hasPermission('EDIT', 'TASK');
  const canDeleteTask = hasPermission('DELETE', 'TASK');
  const canViewCron = hasPermission('VIEW', 'CRON');

  useEffect(() => {
    if (user && canViewTask) {
      fetchTasks();
    }
  }, [user, canViewTask]);

  const parseErrorMessage = async (res: Response) => {
    const data = await res.json().catch(() => ({}));
    const msg = data.message;
    if (Array.isArray(msg)) return msg.join(', ');
    return msg || `Lỗi ${res.status}`;
  };

  const fetchTasks = async () => {
    try {
      const res = await apiFetch('/tasks');
      if (!res.ok) {
        console.error(await parseErrorMessage(res));
        return;
      }
      setTasks(await res.json());
    } catch (err) {
      console.error('Failed to fetch tasks', err);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCron({ ...cron, [e.target.name]: e.target.value });
  };

  const handleTaskChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewTask({ ...newTask, [e.target.name]: e.target.value });
  };

  const handleCheck = async () => {
    if (!canViewCron) {
      setResult({ error: 'Bạn không có quyền kiểm tra cron', nextRun: undefined });
      return;
    }

    try {
      const response = await apiFetch('/cron/validate', {
        method: 'POST',
        body: JSON.stringify(cron),
      });
      const data = await response.json();
      if (data.valid) {
        const date = new Date(data.nextRun);
        const formatted = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')} ${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()}`;
        setResult({ nextRun: formatted, error: undefined });
      } else {
        setResult({ error: data.error, nextRun: undefined });
      }
    } catch {
      setResult({ error: 'Không thể kết nối tới server', nextRun: undefined });
    }
  };

  const getCronString = () =>
    `${cron.minute} ${cron.hour} ${cron.day} ${cron.month} ${cron.dayOfWeek}`;

  const handleCreateOrUpdateTask = async () => {
    if (!newTask.name || !newTask.message) {
      alert('Vui lòng điền đủ Tên và Lời nhắn');
      return;
    }

    const cronExpression = getCronString();
    const isEdit = Boolean(editingTaskId);

    if (isEdit && !canEditTask) {
      alert('Bạn không có quyền sửa task');
      return;
    }
    if (!isEdit && !canCreateTask) {
      alert('Bạn không có quyền tạo task');
      return;
    }

    try {
      const url = isEdit ? `/tasks/${editingTaskId}` : '/tasks';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await apiFetch(url, {
        method,
        body: JSON.stringify({ name: newTask.name, cronExpression, message: newTask.message }),
      });

      if (res.ok) {
        setNewTask({ name: '', message: '' });
        setEditingTaskId(null);
        fetchTasks();
      } else {
        alert('Lỗi: ' + (await parseErrorMessage(res)));
      }
    } catch {
      alert('Lỗi kết nối');
    }
  };

  const handleEditTask = (task: Task) => {
    if (!canEditTask) return;
    setEditingTaskId(task.id);
    setNewTask({ name: task.name, message: task.message });

    const parts = task.cronExpression.split(' ');
    if (parts.length === 5) {
      setCron({
        minute: parts[0],
        hour: parts[1],
        day: parts[2],
        month: parts[3],
        dayOfWeek: parts[4],
      });
    }
  };

  const handleCancelEdit = () => {
    setEditingTaskId(null);
    setNewTask({ name: '', message: '' });
  };

  const handleDeleteTask = async (id: string) => {
    if (!canDeleteTask) {
      alert('Bạn không có quyền xóa task');
      return;
    }
    if (!window.confirm('Bạn có chắc chắn muốn xoá?')) return;

    try {
      const res = await apiFetch(`/tasks/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchTasks();
      } else {
        alert('Lỗi: ' + (await parseErrorMessage(res)));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleExport = async () => {
    if (!canViewTask) return;

    try {
      const res = await apiFetch('/tasks/export');
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'tasks.xlsx';
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      } else {
        alert('Lỗi khi xuất file Excel: ' + (await parseErrorMessage(res)));
      }
    } catch {
      alert('Lỗi kết nối');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!canCreateTask) {
      alert('Bạn không có quyền import task');
      return;
    }

    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await apiFetch('/tasks/import', { method: 'POST', body: formData });
      const data = await res.json();

      if (res.ok) {
        alert(data.message);
        if (data.errorFileUrl) {
          if (window.confirm('Có một số dòng bị lỗi, bạn có muốn tải file báo lỗi về không?')) {
            window.open(data.errorFileUrl, '_blank');
          }
        }
        fetchTasks();
      } else {
        alert('Lỗi: ' + (data.message || 'Không thể import'));
      }
    } catch {
      alert('Lỗi kết nối');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  if (loading) {
    return <div className="loading-screen">Đang tải...</div>;
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="container">
      <div className="app-header">
        <div>
          <strong>{user.name || user.email}</strong>
          <span className="role-badge">{user.role}</span>
        </div>
        <button className="btn-logout" onClick={logout}>
          Đăng xuất
        </button>
      </div>

      <div className="title">
        Chu kỳ <span className="req">*</span>{' '}
        <span className="subtitle">(Theo quy tắc Cron expression syntax)</span>
      </div>

      <div className="cron-card">
        <div className="cron-header">
          <div className="cron-col">
            <div className="col-title">
              PHÚT <span className="req">*</span>
            </div>
            <div className="col-desc">(0-59)</div>
          </div>
          <div className="cron-col">
            <div className="col-title">
              GIỜ <span className="req">*</span>
            </div>
            <div className="col-desc">(0-23)</div>
          </div>
          <div className="cron-col">
            <div className="col-title">
              NGÀY <span className="req">*</span>
            </div>
            <div className="col-desc">(1-31)</div>
          </div>
          <div className="cron-col">
            <div className="col-title">
              THÁNG <span className="req">*</span>
            </div>
            <div className="col-desc">(1-12)</div>
          </div>
          <div className="cron-col">
            <div className="col-title">
              THỨ TRONG TUẦN <span className="req">*</span>
            </div>
            <div className="col-desc">(0-7)</div>
          </div>
        </div>

        <div className="cron-inputs">
          <div className="cron-col">
            <input type="text" name="minute" value={cron.minute} onChange={handleChange} />
          </div>
          <div className="cron-col">
            <input type="text" name="hour" value={cron.hour} onChange={handleChange} />
          </div>
          <div className="cron-col">
            <input type="text" name="day" value={cron.day} onChange={handleChange} />
          </div>
          <div className="cron-col">
            <input type="text" name="month" value={cron.month} onChange={handleChange} />
          </div>
          <div className="cron-col input-last">
            <input type="text" name="dayOfWeek" value={cron.dayOfWeek} onChange={handleChange} />
          </div>
        </div>

        <div className="cron-footer">
          {canViewCron ? (
            <button className="btn-check" onClick={handleCheck}>
              <span className="icon">✓</span> Kiểm tra lần chạy tiếp theo
            </button>
          ) : (
            <span className="permission-hint">Không có quyền kiểm tra cron</span>
          )}
          <div className="result-area">
            <div className="next-run">Lần chạy tiếp theo: {result?.nextRun ?? ''}</div>
            <div className="error" style={{ color: 'red' }}>
              {result?.error ? `Lỗi: ${result.error}` : ''}
            </div>
          </div>
        </div>
      </div>

      {canViewTask ? (
        <div className="task-manager">
          <div className="task-manager-header">
            <div className="header-title">Quản lý Lịch hẹn (Tasks)</div>
            <div className="header-actions">
              {canCreateTask && (
                <>
                  <input
                    type="file"
                    accept=".xlsx, .xls"
                    style={{ display: 'none' }}
                    ref={fileInputRef}
                    onChange={handleImport}
                  />
                  <button className="btn-import" onClick={() => fileInputRef.current?.click()}>
                    Import Excel
                  </button>
                </>
              )}
              <button className="btn-export" onClick={handleExport}>
                Export Excel
              </button>
            </div>
          </div>
          <div className="task-manager-content">
            {(canCreateTask || canEditTask) && (
              <div className="task-form">
                <div className="form-group">
                  <label>Tên Task</label>
                  <input
                    type="text"
                    name="name"
                    placeholder="VD: Gửi báo cáo"
                    value={newTask.name}
                    onChange={handleTaskChange}
                    disabled={editingTaskId ? !canEditTask : !canCreateTask}
                  />
                </div>
                <div className="form-group">
                  <label>Cron Expression (Lấy từ trên)</label>
                  <input
                    type="text"
                    value={getCronString()}
                    disabled
                    style={{ backgroundColor: '#f0f0f0' }}
                  />
                </div>
                <div className="form-group">
                  <label>Lời nhắn khi chạy</label>
                  <input
                    type="text"
                    name="message"
                    placeholder="VD: Đã đến giờ gửi báo cáo!"
                    value={newTask.message}
                    onChange={handleTaskChange}
                    disabled={editingTaskId ? !canEditTask : !canCreateTask}
                  />
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  {(editingTaskId ? canEditTask : canCreateTask) && (
                    <button
                      className={editingTaskId ? 'btn-update' : 'btn-create'}
                      onClick={handleCreateOrUpdateTask}
                    >
                      {editingTaskId ? 'Lưu thay đổi' : '+ Tạo Lịch hẹn'}
                    </button>
                  )}
                  {editingTaskId && (
                    <button className="btn-cancel" onClick={handleCancelEdit}>
                      Hủy
                    </button>
                  )}
                </div>
              </div>
            )}

            <table className="task-table">
              <thead>
                <tr>
                  <th>Tên Task</th>
                  <th>Chu kỳ (Cron)</th>
                  <th>Lời nhắn</th>
                  <th>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <tr
                    key={task.id}
                    style={{ backgroundColor: editingTaskId === task.id ? '#fff3cd' : 'inherit' }}
                  >
                    <td>{task.name}</td>
                    <td>
                      <strong>{task.cronExpression}</strong>
                    </td>
                    <td>{task.message}</td>
                    <td style={{ display: 'flex', gap: '8px' }}>
                      {canEditTask && (
                        <button className="btn-edit" onClick={() => handleEditTask(task)}>
                          Sửa
                        </button>
                      )}
                      {canDeleteTask && (
                        <button className="btn-delete" onClick={() => handleDeleteTask(task.id)}>
                          Xoá
                        </button>
                      )}
                      {!canEditTask && !canDeleteTask && (
                        <span className="permission-hint">Chỉ xem</span>
                      )}
                    </td>
                  </tr>
                ))}
                {tasks.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: '#777' }}>
                      Chưa có lịch hẹn nào. Hãy tạo một cái!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="no-permission-box">Tài khoản của bạn không có quyền xem danh sách task.</div>
      )}
    </div>
  );
}

export default App;
