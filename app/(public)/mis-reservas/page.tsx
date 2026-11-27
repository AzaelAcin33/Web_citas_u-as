import { requireUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase-server'
import Link from 'next/link'

export default async function MisReservasPage() {
    const user = await requireUser()
    const supabase = await createClient()

    const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('profile_id', user.id)
        .maybeSingle()

    if (customerError) {
        console.error('Error buscando clientes:', customerError.message)
    }

    if (!customer) {
        return (
            <main className="min-h-screen bg-[#f7f4ee] px-6 py-16">
                <div className="mx-auto max-w-4xl text-center">
                    <h1 className="mb-4 text-4xl font-serif">Mis reservas</h1>
                    <p className="text-gray-600">
                        No hemos encontrado tu perfil de cliente.
                    </p>
                </div>
            </main>
        )
    }

    const { data: appointments, error } = await supabase
        .from('appointments')
        .select(`
            id,
            starts_at,
            ends_at,
            status,
            service_name_snapshot,
            price_snapshot,
            deposit_required,
            notes
        `)
        .eq('customer_id', customer.id)
        .order('starts_at', { ascending: false })

    if (error) {
        console.error('Error consultando reservas:', error.message)
    }

    const reservations = appointments ?? []

    const upcoming = reservations.filter(
        (appointment) =>
            new Date(appointment.starts_at) >= new Date() &&
            appointment.status !== 'cancelled' &&
            appointment.status !== 'completed'
    )

    const history = reservations.filter(
        (appointment) =>
            new Date(appointment.starts_at) < new Date() ||
            appointment.status === 'cancelled' ||
            appointment.status === 'completed'
    )

    function formatDate(date: string) {
        return new Intl.DateTimeFormat('es-ES', {
            dateStyle: 'long',
            timeStyle: 'short',
        }).format(new Date(date))
    }

    function formatTime(date: string) {
        return new Intl.DateTimeFormat('es-ES', {
            hour: '2-digit',
            minute: '2-digit',
        }).format(new Date(date))
    }

    function statusLabel(status: string) {
        const labels: Record<string, string> = {
            pending_payment: 'Pendiente de pago',
            confirmed: 'Confirmada',
            cancelled: 'Cancelada',
            completed: 'Completada',
        }

        return labels[status] ?? status
    }

    function statusColor(status: string) {
        const colors: Record<string, string> = {
            pending_payment: 'bg-amber-100 text-amber-800',
            confirmed: 'bg-green-100 text-green-800',
            cancelled: 'bg-red-100 text-red-800',
            completed: 'bg-blue-100 text-blue-800',
        }

        return colors[status] ?? 'bg-gray-100 text-gray-700'
    }

    function ReservationCard({
        appointment,
        showDetails = true,
    }: {
        appointment: (typeof reservations)[number]
        showDetails?: boolean
    }) {
        const remaining = Math.max(
            0,
            Number(appointment.price_snapshot) -
            Number(appointment.deposit_required)
        )

        return (
            <details className="group overflow-hidden rounded-2xl border border-[#e5ded1] bg-white shadow-sm">
                <summary className="cursor-pointer list-none p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h3 className="text-xl font-serif text-[#292824]">
                                {appointment.service_name_snapshot}
                            </h3>

                            <p className="mt-2 text-sm text-gray-500">
                                {formatDate(appointment.starts_at)}
                            </p>
                        </div>

                        <span className={`rounded-full px-4 py-2 text-sm ${statusColor(appointment.status)}`}>
                            {statusLabel(appointment.status)}
                        </span>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                        <div>
                            <p className="text-sm text-gray-500">Precio total</p>
                            <p className="text-lg font-semibold">
                                {Number(appointment.price_snapshot).toFixed(2)} €
                            </p>
                        </div>

                        <span className="rounded-full bg-[#f1ede4] px-4 py-2 text-sm text-[#5b5650] group-open:bg-[#e3dac9]">
                            Ver detalles ↓
                        </span>
                    </div>
                </summary>

                <div className="border-t border-[#e5ded1] bg-[#faf9f7] p-6">
                    <h4 className="mb-5 font-semibold text-[#292824]">
                        Detalles de tu reserva
                    </h4>

                    <div className="grid gap-5 sm:grid-cols-2">

                        <div>
                            <p className="text-sm text-gray-500">Servicio</p>
                            <p className="font-medium">
                                {appointment.service_name_snapshot}
                            </p>
                        </div>

                        <div>
                            <p className="text-sm text-gray-500">Fecha</p>
                            <p className="font-medium">
                                {formatDate(appointment.starts_at)}
                            </p>
                        </div>

                        <div>
                            <p className="text-sm text-gray-500">Hora de inicio</p>
                            <p className="font-medium">
                                {formatTime(appointment.starts_at)}
                            </p>
                        </div>

                        <div>
                            <p className="text-sm text-gray-500">Hora de finalización</p>
                            <p className="font-medium">
                                {formatTime(appointment.ends_at)}
                            </p>
                        </div>

                        <div>
                            <p className="text-sm text-gray-500">Estado</p>
                            <p className="font-medium">
                                {statusLabel(appointment.status)}
                            </p>
                        </div>

                        <div>
                            <p className="text-sm text-gray-500">Precio total</p>
                            <p className="font-medium">
                                {Number(appointment.price_snapshot).toFixed(2)} €
                            </p>
                        </div>

                    </div>

                    <div className="mt-6 rounded-xl border border-[#e5ded1] bg-white p-5">
                        <h4 className="mb-4 font-semibold">
                            Resumen económico
                        </h4>

                        <div className="space-y-3 text-sm">
                            <div className="flex justify-between gap-3">
                                <span className="text-gray-500">Precio del servicio</span>
                                <span>{Number(appointment.price_snapshot).toFixed(2)} €</span>
                            </div>

                            <div className="flex justify-between gap-3">
                                <span className="text-gray-500">Anticipo requerido</span>
                                <span>{Number(appointment.deposit_required).toFixed(2)} €</span>
                            </div>

                            <div className="flex justify-between gap-3 border-t border-gray-100 pt-3 font-semibold">
                                <span>Importe restante estimado</span>
                                <span>{remaining.toFixed(2)} €</span>
                            </div>
                        </div>

                        <p className="mt-3 text-xs text-gray-400">
                            El importe restante es una estimación calculada a partir del precio y el anticipo requerido.
                            No confirma por sí solo que el anticipo haya sido pagado.
                        </p>
                    </div>

                    {appointment.notes && (
                        <div className="mt-5">
                            <h4 className="mb-2 font-semibold">
                                Observaciones
                            </h4>
                            <p className="rounded-xl bg-white p-4 text-sm text-gray-600">
                                {appointment.notes}
                            </p>
                        </div>
                    )}
                </div>
            </details>
        )
    }

    return (
        <main className="min-h-screen bg-[#f7f4ee] px-6 py-16">
            <div className="mx-auto max-w-5xl">

                <div className="mb-12">
                    <h1 className="text-4xl font-serif text-[#292824]">
                        Mis reservas
                    </h1>

                    <p className="mt-3 text-gray-600">
                        Hola, {user.fullName}. Aquí puedes consultar tus citas.
                    </p>
                </div>

                {/* PRÓXIMAS CITAS */}

                <section className="mb-12">
                    <h2 className="mb-6 text-2xl font-serif">
                        Próximas citas
                    </h2>

                    {upcoming.length === 0 ? (
                        <div className="rounded-2xl border border-[#e5ded1] bg-white p-10 text-center">
                            <h3 className="text-xl font-serif">
                                Todavía no tienes reservas
                            </h3>

                            <Link
                                href="/reservas"
                                className="mt-6 inline-block rounded-full bg-[#292824] px-8 py-3 text-white"
                            >
                                Reservar una cita
                            </Link>
                        </div>
                    ) : (
                        <div className="grid gap-5">
                            {upcoming.map((appointment) => (
                                <ReservationCard
                                    key={appointment.id}
                                    appointment={appointment}
                                />
                            ))}
                        </div>
                    )}
                </section>

                {/* HISTORIAL */}

                <section>
                    <h2 className="mb-6 text-2xl font-serif">
                        Historial de reservas
                    </h2>

                    {history.length === 0 ? (
                        <p className="text-gray-500">
                            Todavía no tienes citas anteriores.
                        </p>
                    ) : (
                        <div className="grid gap-4">
                            {history.map((appointment) => (
                                <ReservationCard
                                    key={appointment.id}
                                    appointment={appointment}
                                />
                            ))}
                        </div>
                    )}
                </section>

                <div className="mt-10">
                    <Link
                        href="/mi-cuenta"
                        className="text-sm text-gray-500 underline"
                    >
                        Volver a mi cuenta
                    </Link>
                </div>

            </div>
        </main>
    )
}