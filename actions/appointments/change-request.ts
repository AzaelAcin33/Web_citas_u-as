"use server";

import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase-server";
import { revalidatePath } from "next/cache";

export async function createAppointmentChangeRequest(
    appointmentId: string,
    requestedStartsAt: string,
    customerNotes: string
) {
    await requireUser();

    const supabase = await createClient();

    const { data, error } = await supabase.rpc(
        "create_customer_appointment_change_request",
        {
            p_appointment_id: appointmentId,
            p_requested_starts_at: requestedStartsAt,
            p_customer_notes: customerNotes.trim() || null,
        }
    );

    if (error) {
        console.error(
            "Error solicitando cambio de fecha:",
            error.message
        );

        return {
            success: false,
            message: error.message,
        };
    }

    revalidatePath("/mis-reservas");

    return {
        success: true,
        message: "Tu solicitud de cambio de fecha se ha enviado correctamente.",
        requestId: data,
    };
}