"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";

const AVAILABLE_TIME_SLOTS = [
    "09:30",
    "10:30",
    "11:45",
    "13:00",
    "16:00",
    "17:15",
    "18:30",
];

type Props = {
    appointmentId: string;
    startsAt: string;
    endsAt: string;
    onRescheduled: (newStartsAt: string, newEndsAt: string) => void;
};

type BusinessHour = {
    weekday: number;
    opens_at: string | null;
    closes_at: string | null;
    is_closed: boolean;
};

type Exception = {
    starts_at: string;
    ends_at: string;
};

type BookedRange = {
    id: string;
    starts_at: string;
    ends_at: string;
};

export default function RescheduleAppointment({
    appointmentId,
    startsAt,
    endsAt,
    onRescheduled,
}: Props) {
    const [open, setOpen] = useState(false);
    const [date, setDate] = useState("");
    const [time, setTime] = useState("");
    const [businessHours, setBusinessHours] = useState<BusinessHour[]>([]);
    const [exceptions, setExceptions] = useState<Exception[]>([]);
    const [booked, setBooked] = useState<BookedRange[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const duration = new Date(endsAt).getTime() - new Date(startsAt).getTime();

    useEffect(() => {
        if (!open) return;

        async function loadSchedule() {
            setLoading(true);
            setError(null);

            const supabase = createClient();

            const [hoursResult, exceptionsResult] = await Promise.all([
                supabase.from("business_hours").select("*"),
                supabase.from("availability_exceptions").select("*"),
            ]);

            if (hoursResult.error || exceptionsResult.error) {
                setError("No se pudo cargar el horario del estudio.");
                setLoading(false);
                return;
            }

            setBusinessHours(hoursResult.data ?? []);
            setExceptions(exceptionsResult.data ?? []);
            setLoading(false);
        }

        loadSchedule();
    }, [open]);

    useEffect(() => {
        if (!date) return;

        async function loadBooked() {
            const supabase = createClient();

            const start = new Date(`${date}T00:00:00`);
            const end = new Date(`${date}T23:59:59.999`);

            const { data, error } = await supabase.rpc(
                "get_booked_appointment_ranges",
                {
                    p_start: start.toISOString(),
                    p_end: end.toISOString(),
                }
            );

            if (error) {
                setError("No se pudo comprobar la disponibilidad.");
                setBooked([]);
                return;
            }

            // La cita actual no debe bloquear su propio horario.
            setBooked(
                (data ?? []).filter(
                    (item: BookedRange) => item.id !== appointmentId
                )
            );
        }

        loadBooked();
    }, [date, appointmentId]);

    function isAvailable(slot: string) {
        if (!date) return false;

        const [hour, minute] = slot.split(":").map(Number);
        const start = new Date(`${date}T00:00:00`);
        start.setHours(hour, minute, 0, 0);

        const end = new Date(start.getTime() + duration);

        const weekday = new Date(`${date}T00:00:00`).getDay();
        const hours = businessHours.find((item) => item.weekday === weekday);

        if (!hours || hours.is_closed || !hours.opens_at || !hours.closes_at) {
            return false;
        }

        const opening = new Date(`${date}T${hours.opens_at.slice(0, 5)}:00`);
        const closing = new Date(`${date}T${hours.closes_at.slice(0, 5)}:00`);

        if (start < opening || end > closing || start <= new Date()) {
            return false;
        }

        const exceptionConflict = exceptions.some((item) => {
            const exceptionStart = new Date(item.starts_at);
            const exceptionEnd = new Date(item.ends_at);

            return start < exceptionEnd && end > exceptionStart;
        });

        if (exceptionConflict) return false;

        return !booked.some((item) => {
            const bookedStart = new Date(item.starts_at);
            const bookedEnd = new Date(item.ends_at);

            return start < bookedEnd && end > bookedStart;
        });
    }

    async function handleReschedule() {
        if (!date || !time || !isAvailable(time)) {
            setError("Selecciona una fecha y hora disponible.");
            return;
        }

        const [hour, minute] = time.split(":").map(Number);
        const newStart = new Date(`${date}T00:00:00`);
        newStart.setHours(hour, minute, 0, 0);

        const newStartsAt = newStart.toISOString();
        const newEndsAt = new Date(newStart.getTime() + duration).toISOString();

        if (
            !window.confirm(
                `¿Quieres cambiar la cita al ${newStart.toLocaleString("es-ES")}?`
            )
        ) {
            return;
        }

        setSaving(true);
        setError(null);

        const supabase = createClient();

        const { error: updateError } = await supabase.rpc(
            "admin_reschedule_appointment",
            {
                p_appointment_id: appointmentId,
                p_new_starts_at: newStartsAt,
            }
        );

        if (updateError) {
            setError(updateError.message);
            setSaving(false);
            return;
        }

        onRescheduled(newStartsAt, newEndsAt);
        setOpen(false);
        setSaving(false);
        setDate("");
        setTime("");
    }

    return (
        <div>
            <button
                type="button"
                onClick={() => setOpen(!open)}
                className="px-4 py-2 rounded-xl bg-[#E3DAC9] text-[#2D2C28] font-medium hover:bg-[#B6AEA1]"
            >
                {open ? "Cerrar reprogramación" : "Reprogramar cita"}
            </button>

            {open && (
                <div className="mt-3 p-4 rounded-xl bg-[#F1EDE4] border border-[#E3DAC9] space-y-4">
                    <div>
                        <label className="block text-xs font-semibold mb-2">
                            Nueva fecha
                        </label>

                        <input
                            type="date"
                            min={new Date().toLocaleDateString("en-CA")}
                            value={date}
                            onChange={(e) => {
                                setDate(e.target.value);
                                setTime("");
                                setError(null);
                            }}
                            className="w-full p-3 rounded-lg border border-[#B6AEA1] bg-white text-sm"
                        />
                    </div>

                    {date && (
                        <div>
                            <p className="text-xs font-semibold mb-2">
                                Horas disponibles
                            </p>

                            {loading ? (
                                <p className="text-xs">Cargando disponibilidad...</p>
                            ) : (
                                <div className="grid grid-cols-3 gap-2">
                                    {AVAILABLE_TIME_SLOTS.map((slot) => {
                                        const available = isAvailable(slot);

                                        return (
                                            <button
                                                key={slot}
                                                type="button"
                                                disabled={!available}
                                                onClick={() => setTime(slot)}
                                                className={`p-2 rounded-lg text-xs border ${time === slot
                                                    ? "bg-[#2D2C28] text-white border-[#2D2C28]"
                                                    : available
                                                        ? "bg-white border-[#B6AEA1]"
                                                        : "bg-gray-200 text-gray-400 border-gray-200 cursor-not-allowed"
                                                    }`}
                                            >
                                                {slot}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {error && (
                        <p className="text-xs text-red-600">{error}</p>
                    )}

                    <button
                        type="button"
                        disabled={!date || !time || saving || loading}
                        onClick={handleReschedule}
                        className="w-full p-3 rounded-lg bg-[#2D2C28] text-white text-xs font-semibold disabled:opacity-40"
                    >
                        {saving ? "Guardando..." : "Confirmar nueva fecha"}
                    </button>
                </div>
            )}
        </div>
    );
}