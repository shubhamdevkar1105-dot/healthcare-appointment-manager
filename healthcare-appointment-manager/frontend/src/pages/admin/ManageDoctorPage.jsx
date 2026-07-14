import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import * as adminService from '../../services/admin.service';
import { Button, Input, Card, Alert, Spinner, Select } from '../../components/common/UI';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

export default function ManageDoctorPage() {
  const { doctorId } = useParams();
  const [doctor, setDoctor] = useState(null);
  const [hours, setHours] = useState([]);
  const [leaveDate, setLeaveDate] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function load() {
    adminService
      .getDoctor(doctorId)
      .then(({ data }) => {
        setDoctor(data.data);
        setHours(
          DAYS.map((day) => {
            const existing = data.data.workingHours.find((wh) => wh.dayOfWeek === day);
            return existing
              ? { dayOfWeek: day, startTime: existing.startTime, endTime: existing.endTime, enabled: true }
              : { dayOfWeek: day, startTime: '09:00', endTime: '17:00', enabled: false };
          })
        );
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load doctor'));
  }

  useEffect(load, [doctorId]);

  function updateDay(day, field, value) {
    setHours((prev) => prev.map((h) => (h.dayOfWeek === day ? { ...h, [field]: value } : h)));
  }

  async function saveHours(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const enabled = hours.filter((h) => h.enabled).map(({ dayOfWeek, startTime, endTime }) => ({
        dayOfWeek,
        startTime,
        endTime,
      }));
      await adminService.setWorkingHours(doctorId, enabled);
      setMessage('Working hours updated.');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update working hours');
    }
  }

  async function addLeave(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const result = await adminService.setLeave(doctorId, leaveDate, leaveReason);
      setMessage(
        `Leave added. ${result.data.data.affectedAppointments} affected appointment(s) were cancelled and patients notified.`
      );
      setLeaveDate('');
      setLeaveReason('');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add leave');
    }
  }

  async function removeLeave(leaveId) {
    await adminService.removeLeave(doctorId, leaveId);
    load();
  }

  if (!doctor) return <Spinner />;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{doctor.user.name}</h1>
        <p className="text-gray-500">{doctor.specialization}</p>
      </div>

      {error && <Alert>{error}</Alert>}
      {message && <Alert type="success">{message}</Alert>}

      <Card>
        <h2 className="font-semibold text-gray-900 mb-4">Working Hours</h2>
        <form onSubmit={saveHours} className="space-y-3">
          {hours.map((h) => (
            <div key={h.dayOfWeek} className="flex items-center gap-3">
              <label className="flex items-center gap-2 w-36">
                <input
                  type="checkbox"
                  checked={h.enabled}
                  onChange={(e) => updateDay(h.dayOfWeek, 'enabled', e.target.checked)}
                />
                <span className="text-sm">{h.dayOfWeek}</span>
              </label>
              <input
                type="time"
                disabled={!h.enabled}
                value={h.startTime}
                onChange={(e) => updateDay(h.dayOfWeek, 'startTime', e.target.value)}
                className="border rounded-md px-2 py-1 text-sm disabled:bg-gray-100"
              />
              <span className="text-gray-400">to</span>
              <input
                type="time"
                disabled={!h.enabled}
                value={h.endTime}
                onChange={(e) => updateDay(h.dayOfWeek, 'endTime', e.target.value)}
                className="border rounded-md px-2 py-1 text-sm disabled:bg-gray-100"
              />
            </div>
          ))}
          <Button type="submit">Save Working Hours</Button>
        </form>
      </Card>

      <Card>
        <h2 className="font-semibold text-gray-900 mb-4">Leave Days</h2>
        <form onSubmit={addLeave} className="flex items-end gap-3 mb-4">
          <Input
            label="Date"
            type="date"
            required
            value={leaveDate}
            onChange={(e) => setLeaveDate(e.target.value)}
            className="mb-0"
          />
          <Input
            label="Reason (optional)"
            value={leaveReason}
            onChange={(e) => setLeaveReason(e.target.value)}
            className="mb-0"
          />
          <Button type="submit">Add Leave</Button>
        </form>
        <ul className="divide-y divide-gray-100">
          {doctor.leaves.map((leave) => (
            <li key={leave.id} className="flex items-center justify-between py-2 text-sm">
              <span>
                {new Date(leave.date).toLocaleDateString()} {leave.reason && `— ${leave.reason}`}
              </span>
              <Button variant="outline" onClick={() => removeLeave(leave.id)}>
                Remove
              </Button>
            </li>
          ))}
          {doctor.leaves.length === 0 && <p className="text-gray-400 text-sm">No leave days configured.</p>}
        </ul>
      </Card>
    </div>
  );
}
