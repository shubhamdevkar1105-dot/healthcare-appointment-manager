# System Design Write-up
### Healthcare Appointment & Follow-up Manager

## 1. Architecture Overview

The system is a three-tier application: a React (Vite) frontend, an Express + Prisma REST API, and a PostgreSQL database. Role-based JWT auth (Admin / Doctor / Patient) gates access at the middleware layer, with each role restricted to its own routes and resources. Background cron jobs handle time-based work (reminders, retries) independently of request/response cycles, and an LLM service (with automatic provider fallback) and a Google Calendar service sit behind the appointment workflow as pluggable integrations that must never block a booking.

## 2. Double-Booking Prevention

Double-booking is prevented at two layers, not one, because relying on application logic alone is unsafe under concurrent requests:

- **Application-level check:** Before creating an appointment, the service queries existing appointments for that doctor and time slot (excluding cancelled ones) to give the user immediate, friendly feedback if the slot looks free.
- **Database-level guarantee:** A composite unique constraint on `(doctorId, slotStartTime)` (excluding cancelled status via a partial index, or enforced via a check in the transaction) is the real source of truth. The booking write happens inside a Prisma transaction: read the slot state, then attempt the insert. If two patients hit "Book" for the same slot within milliseconds of each other, the database constraint rejects the second insert with a unique-violation error, which the error handler maps to a clean `409 Conflict` ("This slot was just booked, please choose another"). This makes the system safe against race conditions regardless of how many server instances are running, because the guarantee lives in the database, not in server memory.

## 3. Slot Hold Mechanism

Because booking involves a multi-step form (pick a slot → fill symptoms → confirm), a slot shouldn't be lockable indefinitely by someone who abandons the flow. The approach: slots are computed on-demand from the doctor's working hours, slot duration, existing confirmed bookings, and leave days — there is no separate "held" row until the patient submits the final booking request. This avoids the complexity of expiring holds and stale locks. The trade-off is accepted deliberately: a slot can theoretically be taken by another patient between "viewing" and "confirming," which is why the final booking call re-validates availability inside the transaction described above and returns a conflict error if it's gone. For a production system with high contention, this could be upgraded to a short-lived (e.g. 2-minute) soft hold row with a `expiresAt` timestamp, cleaned up by a cron sweep or checked-and-ignored if expired — the schema is structured so this can be added without breaking existing bookings.

## 4. Doctor Leave Conflict Handling

When an admin marks a doctor on leave for a date, the system does not silently invalidate bookings. The leave-update handler:

1. Writes the leave record.
2. Queries all non-cancelled appointments for that doctor on that date.
3. For each affected appointment, marks it as `CANCELLED_BY_LEAVE` (a distinct status from a patient-initiated cancellation, so it's auditable) and triggers the standard notification path (email + calendar event deletion) with a message explaining the reason and inviting rebooking.
4. This runs inside the same transaction as the leave write, so leave and cancellation are atomic — the system never ends up in a state where a doctor is on leave but a patient still has a confirmed slot with no notice.

## 5. Notification Failure Handling

Email and Google Calendar are both external dependencies that can and do fail (as seen with real SMTP/OAuth misconfiguration during testing). The system treats them as best-effort side effects, never as blockers:

- **Booking flow never fails because of a notification failure.** The appointment is committed to the database first; email/calendar calls happen after, wrapped in try/catch.
- **Retry with backoff:** failed emails are logged to an `EmailLog` (or similar) table with status `PENDING_RETRY` and an attempt count. A cron job runs periodically (e.g. hourly) and retries pending emails up to a max attempt count (3), after which they're marked `PERMANENTLY_FAILED` and surfaced in logs for manual follow-up rather than retried forever.
- **Calendar sync failures** are logged but don't roll back the appointment; the doctor/patient still see the booking in-app even if the calendar event creation failed, and the failure is visible in structured logs for debugging.

## 6. LLM Integration and Failure Handling

Both the pre-visit and post-visit LLM calls are wrapped so a provider outage degrades gracefully instead of breaking the user flow:

- A primary provider (e.g. Groq/OpenAI) is tried first; on failure, a secondary provider is attempted automatically.
- If both fail, the appointment booking or notes-saving action still succeeds — the AI fields are simply left null, and the UI shows a placeholder rather than an error. This was verified directly during testing: with an invalid API key, appointments still booked correctly and the failure was isolated to the summary field.
- Responses are requested in strict JSON, parsed defensively, and never trusted as free text to avoid downstream rendering issues.

---
*Word count: ~790*
