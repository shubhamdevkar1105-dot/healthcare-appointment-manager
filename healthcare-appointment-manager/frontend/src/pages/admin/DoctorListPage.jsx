import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as adminService from '../../services/admin.service';
import { Card, Badge, Spinner, Button, Alert } from '../../components/common/UI';

export default function DoctorListPage() {
  const [doctors, setDoctors] = useState(null);
  const [error, setError] = useState('');

  function load() {
    adminService
      .listDoctors()
      .then(({ data }) => setDoctors(data.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load doctors'));
  }

  useEffect(load, []);

  async function handleDeactivate(doctorId) {
    if (!window.confirm('Deactivate this doctor?')) return;
    await adminService.deleteDoctor(doctorId);
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Doctors</h1>
        <Link to="/admin/create-doctor">
          <Button>+ Add Doctor</Button>
        </Link>
      </div>

      {error && <Alert>{error}</Alert>}
      {!doctors && !error && <Spinner />}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {doctors?.map((doc) => (
          <Card key={doc.id}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">{doc.user.name}</h3>
                <p className="text-sm text-gray-500">{doc.specialization}</p>
              </div>
              <Badge color={doc.user.isActive ? 'green' : 'red'}>
                {doc.user.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            <p className="text-sm text-gray-500 mt-2">{doc.user.email}</p>
            <p className="text-xs text-gray-400 mt-1">Slot: {doc.slotDurationMinutes} min</p>
            <div className="flex gap-2 mt-4">
              <Link to={`/admin/doctors/${doc.id}`}>
                <Button variant="outline">Manage</Button>
              </Link>
              {doc.user.isActive && (
                <Button variant="danger" onClick={() => handleDeactivate(doc.id)}>
                  Deactivate
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>

      {doctors?.length === 0 && <p className="text-gray-500">No doctors yet. Add one to get started.</p>}
    </div>
  );
}
