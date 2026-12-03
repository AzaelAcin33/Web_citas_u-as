"use client";

import { useState, useTransition } from "react";
import { cancelAppointment } from "@/actions/appointments/cancel";

type Props = {
    appointmentId: string;
    startsAt: string;
};

export default function CancelAppointmentButton({
    appointmentId,
    startsAt,
}: Props) {
    const [isPending, startTransition] = useTransition();
    const [message, setMessage] = useState("");
    const [success, setSuccess] = useState(false);

    const hoursRemaining =
        (new Date(startsAt).getTime() - Date.now()) / (1000 * 60 * 60);

    const canCancel = hoursRemaining >= 24;

    function handleCancel() {
        const confirmed = window.confirm(
            "¿Seguro que quieres cancelar esta reserva?\n\nLa cancelación no implica la devolución automática del anticipo."
        );

        if (!confirmed) return;

        setMessage("");

        startTransition(async () => {
            const result = await cancelAppointment(appointmentId);

            setMessage(result.message);
            setSuccess(result.success);

            if (result.success) {
                window.location.reload();
            }
        });
    }

    if (!canCancel) {
        return (
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-amber-900">
                    Ya no puedes cancelar esta reserva desde la web.
                </p>

                <p className="mt-1 text-sm text-amber-800">
                    Las cancelaciones deben realizarse con al menos 24 horas
                    de antelación. Ponte en contacto directamente con
                    L&apos;Atelier Nails para gestionar esta cancelación.
                </p>
            </div>
        );
    }

    return (
        <div className="mt-6 border-t border-gray-100 pt-5">
            <button
                type="button"
                onClick={handleCancel}
                disabled={isPending}
                className="rounded-full border border-red-300 px-6 py-3 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
                {isPending ? "Cancelando..." : "Cancelar reserva"}
            </button>

            {message && (
                <p
                    role="status"
                    className={`mt-3 text-sm ${success ? "text-green-700" : "text-red-700"
                        }`}
                >
                    {message}
                </p>
            )}
        </div>
    );
}