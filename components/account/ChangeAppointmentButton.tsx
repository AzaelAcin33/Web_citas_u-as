"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase";
import { createAppointmentChangeRequest } from "@/actions/appointments/change-request";

const AVAILABLE_TIME_SLOTS = [
    "09:30",
    "10:30",
    "11:45",
    "13:00",
    "16:00",
    "17:15",
    "18:30",
];

type TimeRange = {
    starts_at: string;
    ends_at: string;
};

type BusinessHour = {
    weekday: number;
    opens_at: string | null;
    closes_at: string | null;
    is_closed: boolean;
};

type AvailabilityException = {
    id: string;
    starts_at: string;
    ends_at: string;
    reason: string | null;
};

function getLocalDateString(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getTimeRange(
    date: string,
    time: string,
    durationMinutes: number
) {
    const startsAt = new Date(`${date}T${time}:00`);
    const endsAt = new Date(
        startsAt.getTime() + durationMinutes * 60 * 1000
    );

    return { startsAt, endsAt };
}

export default function ChangeAppointmentButton({
    appointmentId,
    startsAt,
    endsAt,
}: {
    appointmentId: string;
    startsAt: string;
    endsAt: string;
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [selectedDate, setSelectedDate] = useState("");
    const [selectedTime, setSelectedTime] = useState("");
    const [customerNotes, setCustomerNotes] = useState("");

    const [businessHours, setBusinessHours] = useState<BusinessHour[]>([]);
    const [exceptions, setExceptions] = useState<AvailabilityException[]>([]);
    const [bookedAppointments, setBookedAppointments] = useState<TimeRange[]>([]);
    const [pendingRequests, setPendingRequests] = useState<TimeRange[]>([]);

    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const durationMinutes = Math.round(
        (new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60000
    );

    const today = getLocalDateString(new Date());

    const maximumDate = useMemo(() => {
        const date = new Date();
        date.setFullYear(date.getFullYear() + 1);
        return getLocalDateString(date);
    }, []);

    useEffect(() => {
        async function loadSchedule() {
            const supabase = createClient();

            const [hoursResult, exceptionsResult] = await Promise.all([
                supabase
                    .from("business_hours")
                    .select("weekday, opens_at, closes_at, is_closed")
                    .order("weekday"),

                supabase
                    .from("availability_exceptions")
                    .select("id, starts_at, ends_at, reason")
                    .order("starts_at"),
            ]);

            if (hoursResult.error) {
                setError("No se pudieron cargar los horarios del estudio.");
                return;
            }

            if (exceptionsResult.error) {
                setError("No se pudieron cargar las excepciones del calendario.");
                return;
            }

            setBusinessHours(hoursResult.data ?? []);
            setExceptions(exceptionsResult.data ?? []);
        }

        loadSchedule();
    }, []);

    useEffect(() => {
        if (!selectedDate) return;

        let cancelled = false;

        async function loadAvailability() {
            setLoading(true);
            setError("");
            setSelectedTime("");

            const supabase = createClient();

            const start = new Date(`${selectedDate}T00:00:00`);
            const end = new Date(`${selectedDate}T23:59:59.999`);

            const [appointmentsResult, requestsResult] = await Promise.all([
                supabase.rpc("get_booked_appointment_ranges", {
                    p_start: start.toISOString(),
                    p_end: end.toISOString(),
                }),

                supabase.rpc("get_pending_appointment_change_ranges", {
                    p_start: start.toISOString(),
                    p_end: end.toISOString(),
                }),
            ]);

            if (cancelled) return;

            if (appointmentsResult.error || requestsResult.error) {
                console.error(
                    "Error consultando disponibilidad:",
                    appointmentsResult.error || requestsResult.error
                );

                setError("No se ha podido consultar la disponibilidad.");
                setBookedAppointments([]);
                setPendingRequests([]);
            } else {
                // Excluimos la cita original para que no bloquee su propio cambio.
                const originalStart = new Date(startsAt).getTime();
                const originalEnd = new Date(endsAt).getTime();

                const appointments = (appointmentsResult.data ?? []).filter(
                    (appointment: TimeRange) =>
                        !(
                            new Date(appointment.starts_at).getTime() === originalStart &&
                            new Date(appointment.ends_at).getTime() === originalEnd
                        )
                );

                setBookedAppointments(appointments);
                setPendingRequests(requestsResult.data ?? []);
            }

            setLoading(false);
        }

        loadAvailability();

        return () => {
            cancelled = true;
        };
    }, [selectedDate, startsAt, endsAt]);

    function isSlotAvailable(slot: string) {
        if (!selectedDate || durationMinutes <= 0) return false;

        const date = new Date(`${selectedDate}T12:00:00`);
        const weekday = date.getDay();

        const businessHour = businessHours.find(
            (hour) => hour.weekday === weekday
        );

        if (
            !businessHour ||
            businessHour.is_closed ||
            !businessHour.opens_at ||
            !businessHour.closes_at
        ) {
            return false;
        }

        const { startsAt: slotStart, endsAt: slotEnd } = getTimeRange(
            selectedDate,
            slot,
            durationMinutes
        );

        const openingTime = businessHour.opens_at.slice(0, 5);
        const closingTime = businessHour.closes_at.slice(0, 5);

        if (
            slot < openingTime ||
            slotEnd > new Date(`${selectedDate}T${closingTime}:00`)
        ) {
            return false;
        }

        // No permitir horas que ya hayan pasado.
        if (slotStart <= new Date()) {
            return false;
        }

        const hasException = exceptions.some((exception) => {
            const exceptionStart = new Date(exception.starts_at);
            const exceptionEnd = new Date(exception.ends_at);

            return slotStart < exceptionEnd && slotEnd > exceptionStart;
        });

        if (hasException) return false;

        const hasAppointmentConflict = bookedAppointments.some(
            (appointment) => {
                const bookedStart = new Date(appointment.starts_at);
                const bookedEnd = new Date(appointment.ends_at);

                return slotStart < bookedEnd && slotEnd > bookedStart;
            }
        );

        if (hasAppointmentConflict) return false;

        const hasPendingRequestConflict = pendingRequests.some(
            (request) => {
                const requestStart = new Date(request.starts_at);
                const requestEnd = new Date(request.ends_at);

                return slotStart < requestEnd && slotEnd > requestStart;
            }
        );

        return !hasPendingRequestConflict;
    }

    const availableSlots = AVAILABLE_TIME_SLOTS.filter(isSlotAvailable);

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!selectedDate || !selectedTime) {
            setError("Selecciona una fecha y una hora disponible.");
            return;
        }

        if (!isSlotAvailable(selectedTime)) {
            setError("Esa hora ya no está disponible. Selecciona otra.");
            return;
        }

        setSubmitting(true);
        setError("");
        setMessage("");

        const requestedStartsAt = getTimeRange(
            selectedDate,
            selectedTime,
            durationMinutes
        ).startsAt.toISOString();

        const result = await createAppointmentChangeRequest(
            appointmentId,
            requestedStartsAt,
            customerNotes
        );

        setSubmitting(false);

        if (!result.success) {
            setError(result.message);
            return;
        }

        setMessage(result.message);
        setSelectedDate("");
        setSelectedTime("");
        setCustomerNotes("");
    }

    return (
        <div className="mt-5">
            {!isOpen ? (
                <button
                    type="button"
                    onClick={() => {
                        setIsOpen(true);
                        setMessage("");
                        setError("");
                    }}
                    className="rounded-full border border-[#B6AEA1] px-5 py-3 text-sm font-medium text-[#2D2C28] hover:bg-[#F1EDE4]"
                >
                    Solicitar cambio de fecha
                </button>
            ) : (
                <div className="rounded-2xl border border-[#E3DAC9] bg-white p-5 sm:p-6">
                    <div className="mb-5 flex items-center justify-between gap-3">
                        <div>
                            <h4 className="font-serif text-xl text-[#2D2C28]">
                                Cambiar fecha de tu cita
                            </h4>
                            <p className="mt-1 text-sm text-gray-500">
                                Selecciona un nuevo día y una hora disponible.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            className="text-sm text-gray-500 underline"
                        >
                            Cerrar
                        </button>
                    </div>

                    {message ? (
                        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                            {message}
                            <p className="mt-2 text-xs">
                                Tu reserva original continúa confirmada hasta que el administrador revise la solicitud.
                            </p>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-[#2D2C28]">
                                    Nueva fecha
                                </label>

                                <input
                                    type="date"
                                    value={selectedDate}
                                    min={today}
                                    max={maximumDate}
                                    onChange={(e) => {
                                        setSelectedDate(e.target.value);
                                        setError("");
                                    }}
                                    required
                                    className="w-full rounded-xl border border-[#B6AEA1] bg-[#F7F4EF] px-4 py-3 text-sm"
                                />

                                <p className="mt-2 text-xs text-gray-500">
                                    Puedes solicitar una fecha dentro de los próximos 365 días.
                                </p>
                            </div>

                            {selectedDate && (
                                <div>
                                    <label className="mb-3 block text-sm font-medium text-[#2D2C28]">
                                        Horas disponibles
                                    </label>

                                    {loading ? (
                                        <p className="text-sm text-gray-500">
                                            Consultando disponibilidad...
                                        </p>
                                    ) : availableSlots.length === 0 ? (
                                        <p className="rounded-xl bg-[#F7F4EF] p-4 text-sm text-gray-500">
                                            No hay horas disponibles para este día.
                                            Prueba con otra fecha.
                                        </p>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                            {availableSlots.map((slot) => (
                                                <button
                                                    key={slot}
                                                    type="button"
                                                    onClick={() => setSelectedTime(slot)}
                                                    className={`rounded-xl border px-4 py-3 text-sm transition-colors ${selectedTime === slot
                                                            ? "border-[#2D2C28] bg-[#2D2C28] text-white"
                                                            : "border-[#E5DED1] bg-[#F7F4EF] text-[#2D2C28] hover:border-[#B6AEA1]"
                                                        }`}
                                                >
                                                    {slot} h
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            <div>
                                <label className="mb-2 block text-sm font-medium text-[#2D2C28]">
                                    Comentario (opcional)
                                </label>

                                <textarea
                                    rows={3}
                                    maxLength={500}
                                    value={customerNotes}
                                    onChange={(e) => setCustomerNotes(e.target.value)}
                                    placeholder="Puedes explicar el motivo del cambio..."
                                    className="w-full rounded-xl border border-[#B6AEA1] bg-[#F7F4EF] px-4 py-3 text-sm"
                                />
                            </div>

                            {error && (
                                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                                    {error}
                                </p>
                            )}

                            <div className="rounded-xl bg-[#F1EDE4] p-4 text-xs leading-relaxed text-[#5B5650]">
                                Tu solicitud no modifica la reserva actual.
                                El cambio solo se realizará cuando el administrador lo apruebe.
                            </div>

                            <button
                                type="submit"
                                disabled={
                                    submitting ||
                                    loading ||
                                    !selectedTime ||
                                    !isSlotAvailable(selectedTime)
                                }
                                className="w-full rounded-full bg-[#2D2C28] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#5B5650] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {submitting
                                    ? "Enviando solicitud..."
                                    : "Enviar solicitud de cambio"}
                            </button>
                        </form>
                    )}
                </div>
            )}
        </div>
    );
}