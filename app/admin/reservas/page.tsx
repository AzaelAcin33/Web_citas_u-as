"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { Appointment, AppointmentStatus, PaymentRecord } from "@/lib/types";
import { cancelAppointment, confirmManualDeposit, registerRemainingPayment } from "../appointments";
import AppointmentChangeRequests from "@/components/admin/AppointmentChangeRequests";
import RescheduleAppointment from "../../../components/admin/RescheduleAppointment";

export default function AdminReservasPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [customers, setCustomers] = useState<{
    id: string;
    full_name: string;
    phone: string | null;
    email: string | null;
  }[]>([]);

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadReservations() {
      const supabase = createClient();

      setLoading(true);
      setError(null);

      const [appointmentsResult, paymentsResult, customersResult] =
        await Promise.all([
          supabase.from("appointments").select("*").order("starts_at", { ascending: false }),
          supabase.from("payments").select("*").order("created_at", { ascending: false }),
          supabase.from("customers").select("id, full_name, phone, email"),
        ]);

      const queryError =
        appointmentsResult.error ||
        paymentsResult.error ||
        customersResult.error;

      if (queryError) {
        console.error("Error cargando reservas:", queryError);
        setError("No se pudieron cargar los datos de las reservas.");
        setLoading(false);
        return;
      }
      setAppointments(appointmentsResult.data ?? []);
      setPayments(paymentsResult.data ?? []);
      setCustomers(customersResult.data ?? []);
      setLoading(false);
    }
    loadReservations();
  }, []);

  const handleRescheduled = (
    id: string,
    newStartsAt: string,
    newEndsAt: string
  ) => {
    setAppointments((prev) =>
      prev.map((apt) =>
        apt.id === id
          ? {
            ...apt,
            starts_at: newStartsAt,
            ends_at: newEndsAt,
          }
          : apt
      )
    );
  };

  const updateAppointmentStatus = (id: string, status: AppointmentStatus) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a))
    );
  };

  const handleCancelAppointment = async (id: string) => {
    const confirmed = window.confirm(
      "¿Seguro que quieres cancelar la reserva?"
    );

    if (!confirmed) return;
    const result = await cancelAppointment(id);

    if (!result.success) {
      alert(result.message);
      return;
    }

    setAppointments((prev) =>
      prev.map((apt) =>
        apt.id === id ? { ...apt, status: "cancelled" } : apt
      )
    );

    alert(result.message);
  }

  const handleConfirmDeposit = async (id: string) => {
    const confirmed = window.confirm(
      "¿Has comprobado que has recibido el anticipo del 50%?"
    );
    if (!confirmed) return;

    const result = await confirmManualDeposit(id);

    if (!result.success) {
      alert(result.message);
      return;
    }

    setAppointments((prev) =>
      prev.map((apt) =>
        apt.id === id ? { ...apt, status: "confirmed" } : apt
      )
    );

    const supabase = createClient();
    const { data } = await supabase.from("payments").select("*").eq("appointment_id", id);

    if (data) setPayments((prev) => [
      ...prev.filter((payment) => payment.appointment_id !== id),
      ...data,
    ]);
    alert(result.message);
  }

  const handleRegisterRemainingPayment = async (apt: Appointment) => {
    const confirmed = window.confirm(
      `¿Has recibido los ${apt.price_snapshot - apt.deposit_required} € restantes de esta reserva?`
    );

    if (!confirmed) return;

    const result = await registerRemainingPayment(apt.id);

    if (!result.success) {
      alert(result.message);
      return;
    }

    setAppointments((prev) =>
      prev.map((appointment) =>
        appointment.id === apt.id
          ? { ...appointment, status: "completed" }
          : appointment
      )
    );

    const supabase = createClient();

    const { data, error } = await supabase
      .from("payments")
      .select("*")
      .eq("appointment_id", apt.id);

    if (error) {
      console.error("Error actualizando pagos:", error);
    } else if (data) {
      setPayments((prev) => [
        ...prev.filter((payment) => payment.appointment_id !== apt.id),
        ...data,
      ]);
    }

    alert(result.message);
  };

  const filteredAppointments = appointments.filter(
    (a) => statusFilter === "all" || a.status === statusFilter
  );

  if (loading) {
    return <div className="p-6">Cargando reservas...</div>;
  }

  if (error) {
    return <div className="p-6 text-red-600">{error}</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs uppercase tracking-[0.2em] text-[#878378] font-semibold">
            Agenda y Pagos
          </span>
          <h1 className="font-serif text-3xl font-semibold text-[#2D2C28] mt-1">
            Gestión de Reservas y Cobros (50%)
          </h1>
          <p className="text-xs text-[#5B5650] mt-1">
            Controla las citas reservadas, verifica el pago del anticipo del 50% y registra el cobro del importe restante al finalizar en cabina.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {[
            { id: "all", label: "Todas" },
            { id: "pending_payment", label: "Pendiente Anticipo" },
            { id: "confirmed", label: "Confirmadas (50%)" },
            { id: "completed", label: "Completadas" },
            { id: "cancelled", label: "Canceladas" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`px-3.5 py-2 rounded-full font-medium transition-colors ${statusFilter === f.id
                ? "bg-[#2D2C28] text-[#FAF9F7]"
                : "bg-[#F1EDE4] text-[#5B5650] hover:bg-[#E3DAC9]"
                }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Lista de citas */}
      <AppointmentChangeRequests />
      <div className="space-y-4">
        {filteredAppointments.map((apt) => {
          const customer = customers.find(
            (c) => c.id === apt.customer_id
          );
          const aptPayments = payments.filter((p) => p.appointment_id === apt.id);
          const paidAmount = aptPayments
            .filter((p) => p.status === "approved")
            .reduce((sum, p) => sum + p.amount, 0);
          const pendingAmount = Math.max(0, apt.price_snapshot - paidAmount);

          return (
            <div
              key={apt.id}
              className="p-6 rounded-3xl bg-[#FAF9F7] border border-[#EBE5D9] flex flex-col lg:flex-row lg:items-center justify-between gap-6 text-xs"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-serif text-lg font-semibold text-[#2D2C28]">
                    {apt.service_name_snapshot}
                  </span>
                  <span
                    className={`px-3 py-0.5 rounded-full text-[11px] font-medium ${apt.status === "confirmed"
                      ? "bg-[#E3DAC9] text-[#2D2C28]"
                      : apt.status === "completed"
                        ? "bg-[#2D2C28] text-[#FAF9F7]"
                        : apt.status === "pending_payment"
                          ? "bg-[#F1EDE4] border border-[#B6AEA1] text-[#5B5650]"
                          : "bg-[#EBE5D9] text-[#878378]"
                      }`}
                  >
                    Estado: {apt.status}
                  </span>
                </div>

                <p className="text-[#2D2C28] font-medium">
                  Clienta: {customer?.full_name} · Tel: {customer?.phone} · Email:{" "}
                  {customer?.email}
                </p>

                <p className="text-[#5B5650]">
                  Inicio:{" "}
                  <strong>
                    {new Date(apt.starts_at).toLocaleDateString("es-ES")} (
                    {new Date(apt.starts_at).toLocaleTimeString("es-ES", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    )
                  </strong>{" "}
                  · Notas: {apt.notes || "Sin notas"}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row lg:items-center gap-4 pt-4 lg:pt-0 border-t lg:border-t-0 border-[#EBE5D9]">
                <div className="p-3.5 rounded-2xl bg-[#F7F4EF] border border-[#EBE5D9] space-y-1 min-w-[210px]">
                  <div className="flex justify-between">
                    <span className="text-[#878378]">Total cita:</span>
                    <strong className="text-[#2D2C28]">{apt.price_snapshot} €</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#878378]">Anticipo requerido (50%):</span>
                    <span>{apt.deposit_required} €</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#878378]">Ya abonado:</span>
                    <strong className="text-[#2D2C28]">{paidAmount} €</strong>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-[#EBE5D9]">
                    <span className="text-[#5B5650] font-medium">Pendiente en salón:</span>
                    <strong className="text-[#2D2C28]">{pendingAmount} €</strong>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {apt.status === "pending_payment" && (
                    <button
                      type="button"
                      onClick={() => handleConfirmDeposit(apt.id)}
                      className="px-4 py-2 rounded-xl bg-[#E3DAC9] text-[#2D2C28] font-medium hover:bg-[#B6AEA1]"
                    >
                      Confirmar Anticipo Manual
                    </button>
                  )}
                  {(apt.status === "confirmed" ||
                    apt.status === "pending_payment") && (
                      <RescheduleAppointment
                        appointmentId={apt.id}
                        startsAt={apt.starts_at}
                        endsAt={apt.ends_at}
                        onRescheduled={(newStartsAt: string, newEndsAt: string) =>
                          handleRescheduled(apt.id, newStartsAt, newEndsAt)
                        }
                      />
                    )}
                  {apt.status === "confirmed" && pendingAmount > 0 && (
                    <button
                      type="button"
                      onClick={() => handleRegisterRemainingPayment(apt)}
                      className="px-4 py-2 rounded-xl bg-[#2D2C28] text-[#FAF9F7] font-medium hover:bg-[#5B5650]"
                    >
                      Cobrar 50% Restante ({pendingAmount} €) y Completar
                    </button>
                  )}
                  {apt.status !== "cancelled" && (
                    <button
                      type="button"
                      onClick={() => handleCancelAppointment(apt.id)}
                      className="px-4 py-2 rounded-xl border border-[#EBE5D9] text-[#878378] hover:text-[#2D2C28]"
                    >
                      Cancelar cita
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
