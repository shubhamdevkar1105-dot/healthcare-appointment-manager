import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as adminService from '../../services/admin.service';
import { Button, Input, TextArea, Alert, Card } from '../../components/common/UI';

export default function CreateDoctorPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    specialization: '',
    bio: '',
    slotDurationMinutes: 30,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await adminService.createDoctor({ ...form, slotDurationMinutes: Number(form.slotDurationMinutes) });
      navigate('/admin');
    } catch (err) {
      const details = err.response?.data?.details;
      setError(Array.isArray(details) ? details.join(', ') : err.response?.data?.message || 'Failed to create doctor');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Add Doctor</h1>
      <Card>
        {error && <Alert>{error}</Alert>}
        <form onSubmit={handleSubmit}>
          <Input label="Full name" required value={form.name} onChange={update('name')} />
          <Input label="Email" type="email" required value={form.email} onChange={update('email')} />
          <Input
            label="Temporary password"
            type="password"
            required
            minLength={8}
            value={form.password}
            onChange={update('password')}
          />
          <Input label="Phone" value={form.phone} onChange={update('phone')} />
          <Input
            label="Specialization"
            required
            value={form.specialization}
            onChange={update('specialization')}
          />
          <Input
            label="Slot duration (minutes)"
            type="number"
            min={5}
            max={180}
            value={form.slotDurationMinutes}
            onChange={update('slotDurationMinutes')}
          />
          <TextArea label="Bio" value={form.bio} onChange={update('bio')} rows={3} />
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Creating...' : 'Create Doctor'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
