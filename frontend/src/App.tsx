import React, { useState, useEffect, useRef } from 'react';
import './App.css';

interface Task {
  id: string;
  name: string;
  cronExpression: string;
  message: string;
}

function App() {
  const [cron, setCron] = useState({
    minute: '0',
    hour: '0',
    day: '0',
    month: '0',
    dayOfWeek: '0'
  });

  const [result, setResult] = useState<{ nextRun?: string, error?: string } | null>(null);

  // Task Manager State
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTask, setNewTask] = useState({ name: '', message: '' });
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const res = await fetch('http://localhost:3000/tasks');
      const data = await res.json();
      setTasks(data);
    } catch (err) {
      console.error('Failed to fetch tasks', err);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCron({
      ...cron,
      [e.target.name]: e.target.value
    });
  };

  const handleTaskChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewTask({
      ...newTask,
      [e.target.name]: e.target.value
    });
  };

  const handleCheck = async () => {
    try {
      const response = await fetch('http://localhost:3000/cron/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cron)
      });
      const data = await response.json();
      if (data.valid) {
        const date = new Date(data.nextRun);
        const formatted = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')} ${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()}`;
        setResult({ nextRun: formatted, error: undefined });
      } else {
        setResult({ error: data.error, nextRun: undefined });
      }
    } catch (err) {
      setResult({ error: 'Không thể kết nối tới server', nextRun: undefined });
    }
  };

  const getCronString = () => `${cron.minute} ${cron.hour} ${cron.day} ${cron.month} ${cron.dayOfWeek}`;

  const handleCreateOrUpdateTask = async () => {
    if (!newTask.name || !newTask.message) {
      alert("Vui lòng điền đủ Tên và Lời nhắn");
      return;
    }
    const cronExpression = getCronString();

    try {
      const url = editingTaskId ? `http://localhost:3000/tasks/${editingTaskId}` : 'http://localhost:3000/tasks';
      const method = editingTaskId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newTask.name,
          cronExpression,
          message: newTask.message
        })
      });
      if (res.ok) {
        setNewTask({ name: '', message: '' });
        setEditingTaskId(null);
        fetchTasks();
      } else {
        const data = await res.json();
        alert("Lỗi: " + data.message);
      }
    } catch (err) {
      alert("Lỗi kết nối");
    }
  };

  const handleEditTask = (task: Task) => {
    setEditingTaskId(task.id);
    setNewTask({ name: task.name, message: task.message });
    
    // Parse cron expression to update cron state
    const parts = task.cronExpression.split(' ');
    if (parts.length === 5) {
      setCron({
        minute: parts[0],
        hour: parts[1],
        day: parts[2],
        month: parts[3],
        dayOfWeek: parts[4]
      });
    }
  };

  const handleCancelEdit = () => {
    setEditingTaskId(null);
    setNewTask({ name: '', message: '' });
  };

  const handleDeleteTask = async (id: string) => {
    if (!window.confirm("Bạn có chắc chắn muốn xoá?")) return;
    try {
      const res = await fetch(`http://localhost:3000/tasks/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        fetchTasks();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleExport = async () => {
    try {
      const res = await fetch('http://localhost:3000/tasks/export');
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
        alert("Lỗi khi xuất file Excel");
      }
    } catch (err) {
      alert("Lỗi kết nối");
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('http://localhost:3000/tasks/import', {
        method: 'POST',
        body: formData
      });
      
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        if (data.errorFileUrl) {
          if (window.confirm("Có một số dòng bị lỗi, bạn có muốn tải file báo lỗi về không?")) {
            window.open(data.errorFileUrl, '_blank');
          }
        }
        fetchTasks();
      } else {
        alert("Lỗi: " + (data.message || "Không thể import"));
      }
    } catch (err) {
      alert("Lỗi kết nối");
    } finally {
      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="container">
      <div className="title">Chu kỳ <span className="req">*</span> <span className="subtitle">(Theo quy tắc Cron expression syntax)</span></div>
      
      <div className="cron-card">
        <div className="cron-header">
          <div className="cron-col">
            <div className="col-title">PHÚT <span className="req">*</span></div>
            <div className="col-desc">(0-59)</div>
          </div>
          <div className="cron-col">
            <div className="col-title">GIỜ <span className="req">*</span></div>
            <div className="col-desc">(0-23)</div>
          </div>
          <div className="cron-col">
            <div className="col-title">NGÀY <span className="req">*</span></div>
            <div className="col-desc">(1-31)</div>
          </div>
          <div className="cron-col">
            <div className="col-title">THÁNG <span className="req">*</span></div>
            <div className="col-desc">(1-12)</div>
          </div>
          <div className="cron-col">
            <div className="col-title">THỨ TRONG TUẦN <span className="req">*</span></div>
            <div className="col-desc">(0-7)</div>
          </div>
        </div>

        <div className="cron-inputs">
          <div className="cron-col"><input type="text" name="minute" value={cron.minute} onChange={handleChange} /></div>
          <div className="cron-col"><input type="text" name="hour" value={cron.hour} onChange={handleChange} /></div>
          <div className="cron-col"><input type="text" name="day" value={cron.day} onChange={handleChange} /></div>
          <div className="cron-col"><input type="text" name="month" value={cron.month} onChange={handleChange} /></div>
          <div className="cron-col input-last"><input type="text" name="dayOfWeek" value={cron.dayOfWeek} onChange={handleChange} /></div>
        </div>

        <div className="cron-footer">
          <button className="btn-check" onClick={handleCheck}>
            <span className="icon">✓</span> Kiểm tra lần chạy tiếp theo
          </button>
          <div className="result-area">
            <div className="next-run">
              Lần chạy tiếp theo: {result?.nextRun ? result.nextRun : ''}
            </div>
            <div className="error" style={{ color: 'red' }}>
              {result?.error ? `Lỗi: ${result.error}` : ''}
            </div>
          </div>
        </div>
      </div>

      {/* Task Manager Section */}
      <div className="task-manager">
        <div className="task-manager-header">
          <div className="header-title">Quản lý Lịch hẹn (Tasks)</div>
          <div className="header-actions">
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
            <button className="btn-export" onClick={handleExport}>
              Export Excel
            </button>
          </div>
        </div>
        <div className="task-manager-content">
          <div className="task-form">
            <div className="form-group">
              <label>Tên Task</label>
              <input type="text" name="name" placeholder="VD: Gửi báo cáo" value={newTask.name} onChange={handleTaskChange} />
            </div>
            <div className="form-group">
              <label>Cron Expression (Lấy từ trên)</label>
              <input type="text" value={getCronString()} disabled style={{ backgroundColor: '#f0f0f0' }} />
            </div>
            <div className="form-group">
              <label>Lời nhắn khi chạy</label>
              <input type="text" name="message" placeholder="VD: Đã đến giờ gửi báo cáo!" value={newTask.message} onChange={handleTaskChange} />
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className={editingTaskId ? "btn-update" : "btn-create"} onClick={handleCreateOrUpdateTask}>
                {editingTaskId ? "Lưu thay đổi" : "+ Tạo Lịch hẹn"}
              </button>
              {editingTaskId && (
                <button className="btn-cancel" onClick={handleCancelEdit}>
                  Hủy
                </button>
              )}
            </div>
          </div>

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
              {tasks.map(task => (
                <tr key={task.id} style={{ backgroundColor: editingTaskId === task.id ? '#fff3cd' : 'inherit' }}>
                  <td>{task.name}</td>
                  <td><strong>{task.cronExpression}</strong></td>
                  <td>{task.message}</td>
                  <td style={{ display: 'flex', gap: '8px' }}>
                    <button className="btn-edit" onClick={() => handleEditTask(task)}>Sửa</button>
                    <button className="btn-delete" onClick={() => handleDeleteTask(task.id)}>Xoá</button>
                  </td>
                </tr>
              ))}
              {tasks.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', color: '#777' }}>Chưa có lịch hẹn nào. Hãy tạo một cái!</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}

export default App;
