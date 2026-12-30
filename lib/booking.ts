const PLACEHOLDER = "{{SKED_BOOKING_URL}}";
const FALLBACK = "https://health1stchiros.com/new-patients";
const STORED = /https:\/\/portal\.sked\.life\/new-patient\?key=[A-Za-z0-9]+/g;

export function bookingUrl(): string {
  return process.env.SKED_BOOKING_URL?.trim() || FALLBACK;
}

export function fillBooking(text: string | null): string | null {
  if (!text) return text;
  return text.split(PLACEHOLDER).join(bookingUrl()).replace(STORED, bookingUrl());
}
