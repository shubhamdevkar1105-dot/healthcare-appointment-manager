function formatDateTime(date) {
  return new Date(date).toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function appointmentConfirmation({ patientName, doctorName, scheduledAt }) {
  return {
    subject: 'Appointment Confirmed',
    html: `<p>Hi ${patientName},</p>
      <p>Your appointment with Dr. ${doctorName} on <strong>${formatDateTime(scheduledAt)}</strong> is confirmed.</p>
      <p>Please arrive a few minutes early. If you need to cancel or reschedule, please do so from your account.</p>`,
  };
}

function appointmentCancellation({ patientName, doctorName, scheduledAt, reason }) {
  return {
    subject: 'Appointment Cancelled',
    html: `<p>Hi ${patientName},</p>
      <p>Your appointment with Dr. ${doctorName} on <strong>${formatDateTime(scheduledAt)}</strong> has been cancelled.</p>
      ${reason ? `<p>Reason: ${reason}</p>` : ''}
      <p>Please book a new appointment at your convenience.</p>`,
  };
}

function appointmentReminder({ patientName, doctorName, scheduledAt }) {
  return {
    subject: 'Appointment Reminder',
    html: `<p>Hi ${patientName},</p>
      <p>This is a reminder for your upcoming appointment with Dr. ${doctorName} on
      <strong>${formatDateTime(scheduledAt)}</strong>.</p>`,
  };
}

function followUpReminder({ patientName, doctorName }) {
  return {
    subject: 'Follow-up Reminder',
    html: `<p>Hi ${patientName},</p>
      <p>This is a friendly reminder to schedule a follow-up appointment with Dr. ${doctorName}
      regarding your recent consultation.</p>`,
  };
}

function medicationReminder({ patientName, medicationName, dosage }) {
  return {
    subject: 'Medication Reminder',
    html: `<p>Hi ${patientName},</p>
      <p>This is a reminder to take your medication: <strong>${medicationName}</strong> (${dosage}).</p>`,
  };
}

function leaveNotification({ patientName, doctorName, oldScheduledAt }) {
  return {
    subject: 'Appointment Cancelled Due to Doctor Leave',
    html: `<p>Hi ${patientName},</p>
      <p>Dr. ${doctorName} is unavailable on <strong>${formatDateTime(oldScheduledAt)}</strong>, so your
      appointment has been cancelled. We're sorry for the inconvenience — please book a new slot.</p>`,
  };
}

module.exports = {
  appointmentConfirmation,
  appointmentCancellation,
  appointmentReminder,
  followUpReminder,
  medicationReminder,
  leaveNotification,
};
