import { requireUser } from '@/lib/auth'
import { logoutUser } from '@/actions/auth/auth'
import Link from 'next/link'
import PreferencesSettings from "@/components/account/PreferencesSettings";
import { updateProfile } from "@/actions/account/update-profile";
import { createClient } from "@/lib/supabase-server";
import DeleteAccountForm from "@/components/account/DeleteAccountForm";

export default async function MiCuentaPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string; accountDeleted?: string; }>;
}) {
  const params = await searchParams;
  const accountDeleted = params.accountDeleted === "1";
  const user = await requireUser()

  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("phone")
    .eq("id", user.id)
    .maybeSingle();

  const { data: customer } = await supabase
    .from("customers")
    .select("phone")
    .eq("profile_id", user.id)
    .maybeSingle();

  const phone = profile?.phone || customer?.phone || "";

  return (
    <main className="min-h-screen bg-[#f7f4ee] px-6 py-16">
      <div className="mx-auto max-w-3xl">

        <h1 className="mb-3 text-4xl font-serif text-[#292824]">
          Mi cuenta
        </h1>

        <p className="mb-10 text-[#77736b]">
          Bienvenid@ a tu espacio personal.
        </p>

        {accountDeleted && (
          <p className="mb-6 rounded-xl bg-green-50 p-4 text-sm text-green-700">
            Tu cuenta se ha eliminado correctamente. Gracias por haber confiado en L'Atelier Nails.
          </p>
        )}

        <section className="rounded-2xl border border-[#e5ded1] bg-white p-8 shadow-sm">

          <h2 className="mb-6 text-2xl font-serif">
            Mis datos personales
          </h2>

          { /* Mensajes de resultado */}

          {params.success === "profile-updated" && (
            <p className="mb-5 rounded-xl bg-green-50 p-4 text-sm text-green-700">
              Tus datos se han actualizado correctamente.
            </p>
          )}

          {params.error && (
            <p className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {params.error === "delete-invalid" &&
                "Introduce tu contraseña para continuar."}

              {params.error === "delete-forbidden" &&
                "Esta cuenta no tiene permisos para realizar esta acción."}

              {params.error === "delete-password" &&
                "La contraseña introducida no es correcta."}

              {params.error === "delete-customer" &&
                "No hemos podido preparar la eliminación de tu cuenta. Inténtalo más tarde."}

              {params.error === "delete-account" &&
                "No hemos podido eliminar tu cuenta. Tus datos podrían necesitar una revisión."}

              {![
                "delete-invalid",
                "delete-forbidden",
                "delete-password",
                "delete-customer",
                "delete-account"
              ].includes(params.error) &&
                "No se pudieron actualizar tus datos. Comprueba la información e inténtalo de nuevo."}
            </p>
          )}
          <form action={updateProfile} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm text-gray-500">
                Nombre completo
              </label>

              <input
                type="text"
                name="full_name"
                defaultValue={user.fullName}
                maxLength={100}
                required
                className="w-full rounded-xl border border-[#e5ded1] px-4 py-3 outline-none focus:border-[#b6aea1]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-500">
                Correo electrónico
              </label>

              <input
                type="email"
                value={user.email}
                disabled
                className="w-full rounded-xl border border-[#e5ded1] bg-gray-100 px-4 py-3 text-gray-500"
              />

              <p className="mt-1 text-xs text-gray-400">
                El correo electrónico no se puede modificar desde aquí.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-500">
                Teléfono
              </label>

              <input
                type="tel"
                name="phone"
                defaultValue={phone}
                maxLength={20}
                required
                placeholder="+34 600 000 000"
                className="w-full rounded-xl border border-[#e5ded1] px-4 py-3 outline-none focus:border-[#b6aea1]"
              />
            </div>

            <button
              type="submit"
              className="rounded-xl bg-[#292824] px-6 py-3 font-medium text-white transition hover:bg-[#45433e]"
            >
              Guardar cambios
            </button>

          </form>

        </section>
        <PreferencesSettings />

        <DeleteAccountForm />

        <div className="mt-6 grid gap-4 sm:grid-cols-2">

          <Link
            href="/mis-reservas"
            className="rounded-xl border border-[#ded6c8] bg-white p-5 transition hover:bg-[#eee8dc]"
          >
            <h3 className="font-semibold">Mis reservas</h3>
            <p className="mt-1 text-sm text-gray-500">
              Consulta tus citas.
            </p>
          </Link>

          <form action={logoutUser}>
            <button
              type="submit"
              className="w-full rounded-xl bg-[#292824] p-5 text-left text-white transition hover:bg-[#45433e]"
            >
              <h3 className="font-semibold">Cerrar sesión</h3>
              <p className="mt-1 text-sm text-gray-300">
                Salir de tu cuenta.
              </p>
            </button>
          </form>

        </div>

      </div>
    </main>
  )
}