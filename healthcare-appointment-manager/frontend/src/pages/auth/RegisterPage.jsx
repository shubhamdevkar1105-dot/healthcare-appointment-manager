import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button, Input, Select, Alert, Card } from '../../components/common/UI';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
    address: '',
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
      const payload = { ...form };
      if (!payload.dateOfBirth) delete payload.dateOfBirth;
      if (!payload.gender) delete payload.gender;
      if (!payload.address) delete payload.address;
      if (!payload.phone) delete payload.phone;

      const user = await register(payload);
      navigate(`/${user.role.toLowerCase()}`);
    } catch (err) {
      const details = err.response?.data?.details;
      setError(Array.isArray(details) ? details.join(', ') : err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-8">
      <Card className="w-full max-w-md">
        <h1 className="text-xl font-bold text-gray-900 mb-1">Create your account</h1>
        <p className="text-sm text-gray-500 mb-6">Register as a patient</p>
        {error && <Alert>{error}</Alert>}
        <form onSubmit={handleSubmit}>
          <Input label="Full name" required value={form.name} onChange={update('name')} />
          <Input label="Email" type="email" required value={form.email} onChange={update('email')} />
          <Input
            label="Password"
            type="password"
            required
            minLength={8}
            value={form.password}
            onChange={update('password')}
          />
          <Input label="Phone" value={form.phone} onChange={update('phone')} />
          <Input
            label="Date of birth"
            type="date"
            value={form.dateOfBirth}
            onChange={update('dateOfBirth')}
          />
          <Select label="Gender" value={form.gender} onChange={update('gender')}>
            <option value="">Prefer not to say</option>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
            <option value="OTHER">Other</option>
          </Select>
          <Input label="Address" value={form.address} onChange={update('address')} />
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Creating account...' : 'Create account'}
          </Button>
        </form>
        <p className="text-sm text-gray-500 mt-4 text-center">
          Already have an account?{' '}
          <Link to="/login" className="text-primary-600 font-medium">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
