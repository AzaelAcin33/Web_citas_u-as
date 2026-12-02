import Link from "next/link";
import { createClient } from "@/lib/supabase-server";

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  const now = new Date();
  const startOfMonth = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  ).toISOString();

  // Citas futuras
  const { count: upcomingCount } = await supabase
    .from("appointments")
    .select("*", { count: "exact", head: true })
    .gte("starts_at", now.toISOString())
    .neq("status", "cancelled");

  // Citas pendientes de pago
  const { count: pendingCount } = await supabase
    .from("appointments")
    .select("*", { count: "exact", head: true })
    .eq("status", "pending_payment");

  // Clientes registrados
  const { count: customerCount } = await supabase
    .from("customers")
    .select("*", { count: "exact", head: true })
    .not("profile_id", "is", null);

  // Pagos aprobados del mes
  const { data: payments } = await supabase
    .from("payments")
    .select("amount")
    .eq("status", "approved")
    .gte("paid_at", startOfMonth);

  const monthlyRevenue = (payments ?? []).reduce(
    (total, payment) => total + Number(payment.amount),
    0
  );

  // Próximas reservas
  const { data: appointments } = await supabase
    .from("appointments")
    .select(`
      id,
      customer_id,
      starts_at,
      status,
      service_name_snapshot,
      price_snapshot,
      deposit_required,
      notes
    `)
    .gte("starts_at", now.toISOString())
    .neq("status", "cancelled")
    .order("starts_at", { ascending: true })
    .limit(6);

  // Obtener nombres de las clientas
  const customerIds = [
    ...new Set((appointments ?? []).map((apt) => apt.customer_id))
  ];

  const { data: customers } = customerIds.length
    ? await supabase
        .from("customers")
        .select("id, full_name")
        .in("id", customerIds)
    : { data: [] };

  const getCustomerName = (customerId: string) =>
    customers?.find((customer) => customer.id === customerId)
      ?.full_name ?? "Cliente";

  return (
    <div className="space-y-8">

      {/* Cabecera */}
      <div>
        <span className="text-xs uppercase tracking-[0.2em] text-[#878378] font-semibold">
          Resumen operativo
        </span>

        <h1 className="font-serif text-3xl font-semibold text-[#2D2C28] mt-1">
          Panel de Administración
        </h1>

        <p className="text-sm text-[#5B5650] mt-2">
          Bienvenida al centro de gestión de L'Atelier Nails.
        </p>
      </div>

      {/* Métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

        <MetricCard
          title="Próximas citas"
          value={upcomingCount ?? 0}
          description="Reservas futuras"
        />

        <MetricCard
          title="Pendientes de pago"
          value={pendingCount ?? 0}
          description="Citas pendientes de anticipo"
        />

        <MetricCard
          title="Ingresos del mes"
          value={`${monthlyRevenue.toFixed(2)} €`}
          description="Pagos aprobados"
        />

        <MetricCard
          title="Clientas registradas"
          value={customerCount ?? 0}
          description="Cuentas de clientas"
        />

      </div>

      {/* Contenido */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Agenda */}
        <section className="lg:col-span-8 rounded-3xl bg-white border border-[#EBE5D9] p-6">

          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="font-serif text-xl font-semibold">
              Próximas reservas
            </h2>

            <Link
              href="/admin/reservas"
              className="text-xs underline font-medium"
            >
              Ver todas
            </Link>
          </div>

          <div className="space-y-3">

            {appointments?.length ? (
              appointments.map((apt) => (
                <div
                  key={apt.id}
                  className="p-4 rounded-2xl bg-[#F7F4EF] border border-[#EBE5D9] flex flex-col sm:flex-row sm:justify-between gap-3"
                >
                  <div>
                    <strong className="text-sm">
                      {getCustomerName(apt.customer_id)}
                    </strong>

                    <p className="text-sm text-[#5B5650] mt-1">
                      {apt.service_name_snapshot}
                    </p>

                    <p className="text-xs text-[#878378] mt-1">
                      {new Date(apt.starts_at).toLocaleString("es-ES", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Europe/Madrid",
                      })}
                    </p>

                    <span className="text-xs text-[#878378] block mt-1">
                      {apt.status === "confirmed"
                        ? "Confirmada"
                        : apt.status === "pending_payment"
                        ? "Pendiente de pago"
                        : apt.status}
                    </span>
                  </div>

                  <div className="sm:text-right">
                    <strong className="font-serif text-lg">
                      {Number(apt.price_snapshot).toFixed(2)} €
                    </strong>

                    <p className="text-xs text-[#878378]">
                      Anticipo: {Number(apt.deposit_required).toFixed(2)} €
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-[#878378] py-8 text-center">
                No hay próximas reservas.
              </p>
            )}

          </div>
        </section>

        {/* Accesos rápidos */}
        <section className="lg:col-span-4 rounded-3xl bg-[#F1EDE4] border border-[#E3DAC9] p-6">

          <h2 className="font-serif text-xl font-semibold mb-5">
            Gestión rápida
          </h2>

          <div className="space-y-3">

            {[
              { href: "/admin/reservas", title: "Gestionar reservas" },
              { href: "/admin/servicios", title: "Gestionar servicios" },
              { href: "/admin/cursos", title: "Gestionar cursos" },
              { href: "/admin/galeria", title: "Gestionar galería" },
              { href: "/admin/clientes", title: "Gestionar clientas" },
              { href: "/admin/configuracion", title: "Configuración" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="block rounded-xl bg-white border border-[#E3DAC9] p-4 text-sm font-medium hover:border-[#2D2C28] transition"
              >
                {item.title} →
              </Link>
            ))}

          </div>
        </section>

      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  description,
}: {
  title: string;
  value: string | number;
  description: string;
}) {
  return (
    <div className="p-5 rounded-2xl bg-white border border-[#EBE5D9]">
      <span className="text-xs text-[#878378]">
        {title}
      </span>

      <p className="font-serif text-3xl font-semibold text-[#2D2C28] mt-2">
        {value}
      </p>

      <span className="text-[11px] text-[#5B5650] block mt-1">
        {description}
      </span>
    </div>
  );
}