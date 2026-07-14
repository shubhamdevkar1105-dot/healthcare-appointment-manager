import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import * as doctorService from '../../services/doctor.service';
import { Card, Badge, Spinner, Alert, Button, TextArea, Input } from '../../components/common/UI';

export default function AppointmentDetailPage() {
  const { appointmentId } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const [rx, setRx] = useState({
    medicationName: '',
    dosage: '',
    frequencyPerDay: 1,
    durationDays: 7,
    instructions: '',
    startDate: new Date().toISOString().split('T')[0],
  });
  const [savingRx, setSavingRx] = useState(false);
  const [generatingSummary, setGeneratingSummary] = useState(false);

  function load() {
    doctorService
      .getAppointmentDetails(appointmentId)
      .then(({ data }) => {
        setAppointment(data.data);
        setNotes(data.data.consultationNote?.notes || '');
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load appointment'));
  }

  useEffect(load, [appointmentId]);

  async function handleSaveNotes(e) {
    e.preventDefault();
    setSavingNotes(true);
    setError('');
    try {
      await doctorService.addConsultationNote(appointmentId, notes);
      setMessage('Consultation note saved.');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save note');
    } finally {
      setSavingNotes(false);
    }
  }

  async function handleAddPrescription(e) {
    e.preventDefault();
    setSavingRx(true);
    setError('');
    try {
      await doctorService.addPrescription(appointmentId, {
        ...rx,
        frequencyPerDay: Number(rx.frequencyPerDay),
        durationDays: Number(rx.durationDays),
      });
      setMessage('Prescription added and medication reminders scheduled.');
      setRx({ ...rx, medicationName: '', dosage: '', instructions: '' });
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add prescription');
    } finally {
      setSavingRx(false);
    }
  }

  async function handleGenerateSummary() {
    setGeneratingSummary(true);
    setError('');
    try {
      await doctorService.generatePatientSummary(appointmentId);
      setMessage('Patient-friendly summary generated.');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate summary');
    } finally {
      setGeneratingSummary(false);
    }
  }

  if (!appointment) return <Spinner />;

  const postSummary = appointment.aiSummaries?.find((s) => s.type === 'POST_CONSULTATION');
  const preSummary = appointment.aiSummaries?.find((s) => s.type === 'PRE_APPOINTMENT');

  return (
    <div className="max-w-3xl space-y-6">
      <Link to="/doctor" className="text-sm text-primary-600">
        ← Back to appointments
      </Link>

      {error && <Alert>{error}</Alert>}
      {message && <Alert type="success">{message}</Alert>}

      <Card>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{appointment.patient.user.name}</h1>
            <p className="text-sm text-gray-500">{appointment.patient.user.email}</p>
            <p className="text-sm text-gray-500">{appointment.patient.user.phone}</p>
          </div>
          <Badge>{appointment.status}</Badge>
        </div>
        <p className="text-sm text-gray-500 mt-2">
          {new Date(appointment.scheduledAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
        </p>
      </Card>

      {appointment.symptom && (
        <Card>
          <h2 className="font-semibold text-gray-900 mb-2">Symptoms</h2>
          <p className="text-sm text-gray-600">{appointment.symptom.description}</p>
          {preSummary && (
            <div className="mt-3 bg-blue-50 rounded-md p-3 text-sm">
              <p>
                <span className="font-medium">Chief complaint:</span> {preSummary.chiefComplaint}
              </p>
              <p>
                <span className="font-medium">Urgency:</span> {preSummary.urgency}
              </p>
              {preSummary.followUpQuestions?.length > 0 && (
                <div className="mt-1">
                  <span className="font-medium">Suggested follow-up questions:</span>
                  <ul className="list-disc list-inside">
                    {preSummary.followUpQuestions.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      <Card>
        <h2 className="font-semibold text-gray-900 mb-3">Consultation Notes</h2>
        <form onSubmit={handleSaveNotes}>
          <TextArea rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} required minLength={3} />
          <Button type="submit" disabled={savingNotes}>
            {savingNotes ? 'Saving...' : 'Save Notes'}
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="font-semibold text-gray-900 mb-3">Add Prescription</h2>
        <form onSubmit={handleAddPrescription} className="grid grid-cols-2 gap-x-4">
          <Input
            label="Medication name"
            required
            value={rx.medicationName}
            onChange={(e) => setRx({ ...rx, medicationName: e.target.value })}
          />
          <Input
            label="Dosage"
            required
            placeholder="e.g. 500mg"
            value={rx.dosage}
            onChange={(e) => setRx({ ...rx, dosage: e.target.value })}
          />
          <Input
            label="Frequency per day"
            type="number"
            min={1}
            max={10}
            required
            value={rx.frequencyPerDay}
            onChange={(e) => setRx({ ...rx, frequencyPerDay: e.target.value })}
          />
          <Input
            label="Duration (days)"
            type="number"
            min={1}
            max={365}
            required
            value={rx.durationDays}
            onChange={(e) => setRx({ ...rx, durationDays: e.target.value })}
          />
          <Input
            label="Start date"
            type="date"
            required
            value={rx.startDate}
            onChange={(e) => setRx({ ...rx, startDate: e.target.value })}
          />
          <Input
            label="Instructions"
            value={rx.instructions}
            onChange={(e) => setRx({ ...rx, instructions: e.target.value })}
          />
          <Button type="submit" disabled={savingRx} className="col-span-2">
            {savingRx ? 'Saving...' : 'Add Prescription'}
          </Button>
        </form>

        {appointment.prescriptions?.length > 0 && (
          <ul className="mt-4 divide-y divide-gray-100 text-sm">
            {appointment.prescriptions.map((p) => (
              <li key={p.id} className="py-2">
                {p.medicationName} — {p.dosage}, {p.frequencyPerDay}x/day for {p.durationDays} days
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <h2 className="font-semibold text-gray-900 mb-3">Patient-Friendly Summary (AI)</h2>
        {postSummary ? (
          <p className="text-sm text-gray-600 bg-green-50 rounded-md p-3">{postSummary.patientSummary}</p>
        ) : (
          <>
            <p className="text-sm text-gray-500 mb-3">
              Generate a plain-language explanation of your notes for the patient. Requires consultation
              notes to be saved first.
            </p>
            <Button
              onClick={handleGenerateSummary}
              disabled={generatingSummary || !appointment.consultationNote}
            >
              {generatingSummary ? 'Generating...' : 'Generate Summary'}
            </Button>
          </>
        )}
      </Card>
    </div>
  );
}
