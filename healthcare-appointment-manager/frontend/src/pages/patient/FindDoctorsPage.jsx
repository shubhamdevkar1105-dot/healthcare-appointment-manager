import { useEffect, useState } from 'react';
import * as patientService from '../../services/patient.service';
import { Card, Input, Button, Alert, Spinner, TextArea, Badge } from '../../components/common/UI';

export default function FindDoctorsPage() {
  const [doctors, setDoctors] = useState(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [symptomsText, setSymptomsText] = useState('');
  const [message, setMessage] = useState('');
  const [booking, setBooking] = useState(false);

  function load(params) {
    patientService
      .listDoctors(params)
      .then(({ data }) => setDoctors(data.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load doctors'));
  }

  useEffect(() => load(), []);

  function handleSearch(e) {
    e.preventDefault();
    load({ name: search, specialization: search });
  }

  function selectDoctor(doc) {
    setSelectedDoctor(doc);
    setSlots(null);
    setSelectedSlot(null);
    setDate('');
    setMessage('');
  }

  function loadSlots(e) {
    e.preventDefault();
    setError('');
    patientService
      .getAvailableSlots(selectedDoctor.id, date)
      .then(({ data }) => setSlots(data.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load slots'));
  }

  async function handleBook(e) {
    e.preventDefault();
    setError('');
    setBooking(true);
    try {
      await patientService.bookAppointment({
        doctorId: selectedDoctor.id,
        scheduledAt: selectedSlot,
        symptomsText,
      });
      setMessage('Appointment booked! You will receive a confirmation email shortly.');
      setSelectedDoctor(null);
      setSlots(null);
      setSelectedSlot(null);
      setSymptomsText('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to book appointment');
    } finally {
      setBooking(false);
    }
  }

  if (selectedDoctor) {
    return (
      <div className="max-w-lg">
        <Button variant="outline" onClick={() => setSelectedDoctor(null)} className="mb-4">
          ← Back to doctors
        </Button>
        <Card>
          <h2 className="font-semibold text-lg text-gray-900">{selectedDoctor.user.name}</h2>
          <p className="text-sm text-gray-500 mb-4">{selectedDoctor.specialization}</p>

          {error && <Alert>{error}</Alert>}
          {message && <Alert type="success">{message}</Alert>}

          <form onSubmit={loadSlots} className="flex items-end gap-3 mb-4">
            <Input
              label="Select date"
              type="date"
              required
              min={new Date().toISOString().split('T')[0]}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mb-0"
            />
            <Button type="submit">View Slots</Button>
          </form>

          {slots && (
            <>
              {slots.length === 0 ? (
                <p className="text-sm text-gray-500">No available slots on this date.</p>
              ) : (
                <div className="grid grid-cols-3 gap-2 mb-4">
                  {slots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`text-sm px-2 py-2 rounded-md border ${
                        selectedSlot === slot
                          ? 'bg-primary-600 text-white border-primary-600'
                          : 'border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {new Date(slot).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {selectedSlot && (
            <form onSubmit={handleBook}>
              <TextArea
                label="Describe your symptoms"
                required
                minLength={3}
                rows={4}
                value={symptomsText}
                onChange={(e) => setSymptomsText(e.target.value)}
                placeholder="e.g. Persistent headache for 3 days, mild fever..."
              />
              <Button type="submit" className="w-full" disabled={booking}>
                {booking ? 'Booking...' : 'Confirm Appointment'}
              </Button>
            </form>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Find a Doctor</h1>
      <form onSubmit={handleSearch} className="flex gap-3 mb-6 max-w-md">
        <Input
          placeholder="Search by name or specialization"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="mb-0"
        />
        <Button type="submit">Search</Button>
      </form>

      {error && <Alert>{error}</Alert>}
      {!doctors && !error && <Spinner />}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {doctors?.map((doc) => (
          <Card key={doc.id}>
            <h3 className="font-semibold text-gray-900">{doc.user.name}</h3>
            <Badge color="blue">{doc.specialization}</Badge>
            {doc.bio && <p className="text-sm text-gray-500 mt-2">{doc.bio}</p>}
            <Button className="mt-4 w-full" onClick={() => selectDoctor(doc)}>
              View Availability
            </Button>
          </Card>
        ))}
      </div>
      {doctors?.length === 0 && <p className="text-gray-500">No doctors found.</p>}
    </div>
  );
}
