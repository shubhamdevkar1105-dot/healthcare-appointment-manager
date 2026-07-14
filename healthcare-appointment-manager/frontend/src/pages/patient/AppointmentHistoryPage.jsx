import { useEffect, useState } from 'react';
import * as patientService from '../../services/patient.service';
import { Card, Badge, Spinner, Button, Alert } from '../../components/common/UI';

const STATUS_COLORS = {
  PENDING: 'yellow',
  CONFIRMED: 'blue',
  CANCELLED: 'red',
  COMPLETED: 'green',
  RESCHEDULED: 'yellow',
};

export default function AppointmentHistoryPage() {
  const [appointments, setAppointments] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  function load() {
    patientService
      .getHistory()
      .then(({ data }) => setAppointments(data.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load history'));
  }

  useEffect(load, []);

  async function handleCancel(appointmentId) {
    const reason = window.prompt('Reason for cancellation (optional):') || '';
    try {
      await patientService.cancelAppointment(appointmentId, reason);
      setMessage('Appointment cancelled.');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel appointment');
    }
  }

  if (!appointments) return <Spinner />;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Appointments</h1>
      {error && <Alert>{error}</Alert>}
      {message && <Alert type="success">{message}</Alert>}

      <div className="space-y-4">
        {appointments.map((appt) => (
          <Card key={appt.id}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">Dr. {appt.doctor.user.name}</h3>
                <p className="text-sm text-gray-500">
                  {new Date(appt.scheduledAt).toLocaleString([], {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>
              </div>
              <Badge color={STATUS_COLORS[appt.status]}>{appt.status}</Badge>
            </div>

            {appt.symptom && (
              <p className="text-sm text-gray-600 mt-3">
                <span className="font-medium">Symptoms:</span> {appt.symptom.description}
              </p>
            )}

            {appt.aiSummaries
              ?.filter((s) => s.type === 'PRE_APPOINTMENT')
              .map((s) => (
                <div key={s.id} className="mt-2 text-sm bg-blue-50 rounded-md p-3">
                  <p>
                    <span className="font-medium">Chief complaint:</span> {s.chiefComplaint}
                  </p>
                  <p>
                    <span className="font-medium">Urgency:</span> {s.urgency}
                  </p>
                </div>
              ))}

            {appt.consultationNote && (
              <div className="mt-3 text-sm bg-gray-50 rounded-md p-3">
                <p className="font-medium text-gray-700 mb-1">Consultation notes</p>
                <p className="text-gray-600">{appt.consultationNote.notes}</p>
              </div>
            )}

            {appt.aiSummaries
              ?.filter((s) => s.type === 'POST_CONSULTATION')
              .map((s) => (
                <div key={s.id} className="mt-2 text-sm bg-green-50 rounded-md p-3">
                  <p className="font-medium text-gray-700 mb-1">Summary for you</p>
                  <p className="text-gray-600">{s.patientSummary}</p>
                </div>
              ))}

            {appt.prescriptions?.length > 0 && (
              <div className="mt-3 text-sm">
                <p className="font-medium text-gray-700 mb-1">Prescriptions</p>
                <ul className="list-disc list-inside text-gray-600">
                  {appt.prescriptions.map((p) => (
                    <li key={p.id}>
                      {p.medicationName} — {p.dosage}, {p.frequencyPerDay}x/day for {p.durationDays} days
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {['PENDING', 'CONFIRMED', 'RESCHEDULED'].includes(appt.status) && (
              <Button variant="danger" className="mt-4" onClick={() => handleCancel(appt.id)}>
                Cancel Appointment
              </Button>
            )}
          </Card>
        ))}
        {appointments.length === 0 && <p className="text-gray-500">No appointments yet.</p>}
      </div>
    </div>
  );
}
