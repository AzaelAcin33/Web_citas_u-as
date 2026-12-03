"use server";

import { createClient } from "@/lib/supabase-server";
import { requireUser } from "@/lib/auth";
import { stripe } from "@/lib/stripe";
import { revalidatePath } from "next/cache";

type CancelResult = {
    success: boolean;
    message: string;
};

export async function cancelAppointment(
    appointmentId: string
): Promise<CancelResult> {
    const user = await requireUser();

    try {
        if (
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
                appointmentId
            )
        ) {
            return {
                success: false,
                message: "La reserva indicada no es válida.",
            };
        }

        const supabase = await createClient();

        // Recuperar el anticipo de esta reserva.
        const { data: payment, error: paymentError } = await supabase
            .from("payments")
            .select("id, status, provider, provider_reference")
            .eq("appointment_id", appointmentId)
            .eq("payment_type", "deposit")
            .maybeSingle();

        if (paymentError || !payment) {
            console.error("Error recuperando el pago:", paymentError);

            return {
                success: false,
                message: "No se ha podido comprobar el pago de la reserva.",
            };
        }

        // Si el pago está aprobado, no cancelamos automáticamente.
        if (payment.status === "approved") {
            return {
                success: false,
                message:
                    "Esta reserva tiene un anticipo pagado. Contacta con L'Atelier Nails para gestionar la cancelación.",
            };
        }

        // Si Stripe tiene una sesión pendiente, debemos cerrarla primero.
        if (payment.status === "pending") {
            // Si existe una sesión de Stripe, debemos cerrarla antes.
            if (
                payment.provider === "stripe" &&
                payment.provider_reference
            ) {
                const session = await stripe.checkout.sessions.retrieve(
                    payment.provider_reference
                );

                if (session.status === "complete") {
                    return {
                        success: false,
                        message:
                            "El pago se está procesando. Actualiza la página en unos instantes.",
                    };
                }

                if (session.status === "open") {
                    await stripe.checkout.sessions.expire(session.id);
                }
            } else if (
                payment.provider !== null ||
                payment.provider_reference !== null
            ) {
                return {
                    success: false,
                    message:
                        "No se puede cerrar el pago automáticamente. Contacta con L'Atelier Nails.",
                };
            }
        }

        // La función SQL comprueba propiedad, estado y antelación.
        const { data, error } = await supabase.rpc(
            "cancel_customer_appointment",
            {
                p_appointment_id: appointmentId,
            }
        );

        if (error || data !== true) {
            console.error("Error cancelando reserva:", error);

            return {
                success: false,
                message:
                    error?.message ||
                    "No se ha podido cancelar la reserva.",
            };
        }

        revalidatePath("/mis-reservas");

        return {
            success: true,
            message: "Tu reserva se ha cancelado correctamente.",
        };
    } catch (error) {
        console.error("Error en cancelAppointment:", error);

        return {
            success: false,
            message:
                "Ha ocurrido un error al cancelar la reserva. Inténtalo de nuevo.",
        };
    }
}