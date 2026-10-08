import type { AppointmentRequest, AppointmentResult, CalendarProvider } from "@/lib/integrations/types";

export const googleCalendarProvider: CalendarProvider = {
  async bookAppointment(input: AppointmentRequest): Promise<AppointmentResult> {
    const accessToken = process.env.GOOGLE_CALENDAR_ACCESS_TOKEN?.trim();
    const calendarId = process.env.GOOGLE_CALENDAR_ID?.trim();
    if (!accessToken || !calendarId) throw new Error("Google Calendar is not configured.");
    const start = new Date(input.preferredTime);
    if (Number.isNaN(start.getTime())) throw new Error("preferredTime must be a valid ISO date-time.");
    const end = new Date(start.getTime() + 30 * 60_000);
    const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        summary: `${input.service} — ${input.name}`,
        description: `Atlas lead ${input.leadId}\nContact: ${input.contact}\nBusiness: ${input.businessId}`,
        start: { dateTime: start.toISOString(), timeZone: input.timezone },
        end: { dateTime: end.toISOString(), timeZone: input.timezone },
        extendedProperties: { private: { atlasBusinessId: input.businessId, atlasLeadId: input.leadId } },
      }),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Google Calendar request failed (${response.status}).`);
    const event = (await response.json()) as { id?: string; start?: { dateTime?: string } };
    if (!event.id) throw new Error("Google Calendar returned an event without an id.");
    return { id: event.id, status: "CONFIRMED", provider: "google-calendar", scheduledFor: event.start?.dateTime ?? start.toISOString() };
  },
};
