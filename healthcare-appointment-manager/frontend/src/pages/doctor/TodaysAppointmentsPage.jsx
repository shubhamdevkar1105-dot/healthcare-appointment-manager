import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as doctorService from '../../services/doctor.service';
import { Card, Badge, Spinner, Alert, Button } from '../../components/common/UI';

const STATUS_COLORS = {
  PENDING: 'yellow',
  CONFIRMED: 'blue',
  CANCELLED: 'red',
  COMPLETED: 'green',
  RESCHEDULED: 'yellow',
};

export default function TodaysAppointmentsPage() {
  const [appointments, setAppointments] = useState(null);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [error, setError] = useState('');

  useEffect(() => {
    doctorService
      .getTodaysAppointments(date)
      .then(({ data }) => setAppointments(data.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load appointments'));
  }, [date]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="border rounded-md px-3 py-2 text-sm"
        />
      </div>

      {error && <Alert>{error}</Alert>}
      {!appointments && !error && <Spinner />}

      <div className="space-y-3">
        {appointments?.map((appt) => (
          <Card key={appt.id}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">{appt.patient.user.name}</h3>
                <p className="text-sm text-gray-500">
                  {new Date(appt.scheduledAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                </p>
                {appt.symptom && (
                  <p className="text-sm text-gray-600 mt-1">Symptoms: {appt.symptom.description}</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <Badge color={STATUS_COLORS[appt.status]}>{appt.status}</Badge>
                <Link to={`/doctor/appointments/${appt.id}`}>
                  <Button variant="outline">Open</Button>
                </Link>
              </div>
            </div>
          </Card>
        ))}
        {appointments?.length === 0 && <p className="text-gray-500">No appointments for this date.</p>}
      </div>
    </div>
  );
}
