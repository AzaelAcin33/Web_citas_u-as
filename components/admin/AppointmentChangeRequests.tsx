"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";

type ChangeRequest = {
  id: string;
  appointment_id: string;
  customer_id: string;
  requested_starts_at: string;
  requested_ends_at: string;
  customer_notes: string | null;
  admin_notes: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
};

type Appointment = {
  id: string;
  starts_at: string;
  ends_at: string;
  service_name_snapshot: string;
};

type Customer = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
};

function formatDate(date: string) {
  return new Date(date).toLocaleString("es-ES", {
    dateStyle: "long",
    timeStyle: "short",
  });
}

export default function AppointmentChangeRequests() {
  const [requests, setRequests] = useState<ChangeRequest[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    const supabase = createClient();

    setLoading(true);
    setError(null);

    const { data, error: requestError } = await supabase
      .from("appointment_change_requests")
      .select("*")
      .order("created_at", { ascending: false });

    if (requestError) {
      console.error(requestError);
      setError("No se pudieron cargar las solicitudes de cambio.");
      setLoading(false);
      return;
    }

    const requestData = (data ?? []) as ChangeRequest[];
    setRequests(requestData);

    const appointmentIds = [...new Set(requestData.map((r) => r.appointment_id))];
    const customerIds = [...new Set(requestData.map((r) => r.customer_id))];

    if (appointmentIds.length === 0) {
      setAppointments([]);
      setCustomers([]);
      setLoading(false);
      return;
    }

    const [appointmentResult, customerResult] = await Promise.all([
      supabase
        .from("appointments")
        .select("id, starts_at, ends_at, service_name_snapshot")
        .in("id", appointmentIds),

      supabase
        .from("customers")
        .select("id, full_name, phone, email")
        .in("id", customerIds),
    ]);

    if (appointmentResult.error || customerResult.error) {
      console.error(
        appointmentResult.error || customerResult.error
      );
      setError("No se pudieron cargar los datos de las citas.");
      setLoading(false);
      return;
    }

    setAppointments(appointmentResult.data ?? []);
    setCustomers(customerResult.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const reviewRequest = async (
    requestId: string,
    decision: "approved" | "rejected"
  ) => {
    const actionText = decision === "approved" ? "aceptar" : "rechazar";

    if (!window.confirm(`¿Seguro que quieres ${actionText} esta solicitud?`)) {
      return;
    }

    setProcessingId(requestId);
    setError(null);

    const supabase = createClient();

    const { error: reviewError } = await supabase.rpc(
      "review_appointment_change_request",
      {
        p_request_id: requestId,
        p_decision: decision,
        p_admin_notes: null,
      }
    );

    if (reviewError) {
      console.error(reviewError);
      setError(
        reviewError.message ||
        "No se pudo procesar la solicitud. Comprueba la disponibilidad."
      );
      setProcessingId(null);
      return;
    }

    await loadRequests();
    setProcessingId(null);
  };

  const pendingRequests = requests.filter(
    (request) => request.status === "pending"
  );

  const reviewedRequests = requests.filter(
    (request) => request.status !== "pending"
  );

  const getAppointment = (id: string) =>
    appointments.find((appointment) => appointment.id === id);

  const getCustomer = (id: string) =>
    customers.find((customer) => customer.id === id);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs uppercase tracking-[0.2em] text-[#878378] font-semibold">
            Notificaciones
          </span>

          <h2 className="font-serif text-2xl font-semibold text-[#2D2C28] mt-1">
            Solicitudes de cambio de fecha
          </h2>
        </div>

        <span className="px-4 py-2 rounded-full bg-[#E3DAC9] text-[#2D2C28] text-xs font-semibold">
          {pendingRequests.length} pendientes
        </span>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#878378]">
          Cargando solicitudes...
        </p>
      ) : (
        <>
          {pendingRequests.length === 0 && (
            <div className="p-6 rounded-2xl bg-[#F1EDE4] border border-[#EBE5D9] text-sm text-[#5B5650]">
              No tienes solicitudes de cambio pendientes.
            </div>
          )}

          <div className="space-y-4">
            {pendingRequests.map((request) => {
              const appointment = getAppointment(request.appointment_id);
              const customer = getCustomer(request.customer_id);

              return (
                <article
                  key={request.id}
                  className="p-5 sm:p-6 rounded-2xl bg-[#FAF9F7] border-2 border-[#D8C8A8] space-y-4"
                >
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <h3 className="font-semibold text-[#2D2C28] text-base">
                        {customer?.full_name ?? "Clienta"}
                      </h3>

                      <p className="text-xs text-[#878378]">
                        {customer?.email ?? ""}
                        {customer?.phone ? ` · ${customer.phone}` : ""}
                      </p>
                    </div>

                    <span className="px-3 py-1 rounded-full bg-[#E3DAC9] text-[#2D2C28] text-xs font-semibold">
                      Pendiente de revisión
                    </span>
                  </div>

                  <div className="text-sm text-[#5B5650] space-y-1">
                    <p>
                      <strong>Servicio:</strong>{" "}
                      {appointment?.service_name_snapshot ?? "Cita"}
                    </p>

                    <p>
                      <strong>Fecha original:</strong>{" "}
                      {appointment
                        ? formatDate(appointment.starts_at)
                        : "No disponible"}
                    </p>

                    <p>
                      <strong>Nueva fecha solicitada:</strong>{" "}
                      <span className="font-semibold text-[#2D2C28]">
                        {formatDate(request.requested_starts_at)}
                      </span>
                    </p>

                    {request.customer_notes && (
                      <div className="mt-3 p-3 rounded-xl bg-[#F1EDE4]">
                        <strong>Mensaje de la clienta:</strong>
                        <p className="mt-1">{request.customer_notes}</p>
                      </div>
                    )}

                    <p className="text-xs text-[#878378] pt-2">
                      Solicitud recibida: {formatDate(request.created_at)}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button
                      type="button"
                      disabled={processingId === request.id}
                      onClick={() =>
                        reviewRequest(request.id, "approved")
                      }
                      className="flex-1 px-4 py-3 rounded-xl bg-[#2D2C28] text-[#FAF9F7] font-medium hover:bg-[#5B5650] disabled:opacity-50"
                    >
                      {processingId === request.id
                        ? "Procesando..."
                        : "Aceptar cambio"}
                    </button>

                    <button
                      type="button"
                      disabled={processingId === request.id}
                      onClick={() =>
                        reviewRequest(request.id, "rejected")
                      }
                      className="flex-1 px-4 py-3 rounded-xl border border-[#B6AEA1] text-[#5B5650] font-medium hover:bg-[#F1EDE4] disabled:opacity-50"
                    >
                      Rechazar solicitud
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {reviewedRequests.length > 0 && (
            <details className="pt-3">
              <summary className="cursor-pointer text-sm font-medium text-[#5B5650]">
                Ver solicitudes revisadas ({reviewedRequests.length})
              </summary>

              <div className="space-y-3 mt-4">
                {reviewedRequests.map((request) => {
                  const customer = getCustomer(request.customer_id);

                  return (
                    <div
                      key={request.id}
                      className="p-4 rounded-xl bg-[#F1EDE4] border border-[#EBE5D9] text-sm"
                    >
                      <p className="font-semibold text-[#2D2C28]">
                        {customer?.full_name ?? "Clienta"}
                      </p>

                      <p className="text-[#5B5650]">
                        Fecha solicitada:{" "}
                        {formatDate(request.requested_starts_at)}
                      </p>

                      <p className="text-xs mt-1">
                        Resultado:{" "}
                        <strong>
                          {request.status === "approved"
                            ? "Aprobada"
                            : "Rechazada"}
                        </strong>
                      </p>

                      {request.admin_notes && (
                        <p className="text-xs mt-1 text-[#5B5650]">
                          Comentario: {request.admin_notes}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </details>
          )}
        </>
      )}
    </section>
  );
}