import React, { useState } from 'react';
import './App.css';

function App() {
  const [cron, setCron] = useState({
    minute: '0',
    hour: '0',
    day: '0',
    month: '0',
    dayOfWeek: '0'
  });

  const [result, setResult] = useState<{ nextRun?: string, error?: string } | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCron({
      ...cron,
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
    </div>
  );
}

export default App;
