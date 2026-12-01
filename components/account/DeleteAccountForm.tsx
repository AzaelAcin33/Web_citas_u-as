"use client";

import { deleteAccount } from "@/actions/auth/auth";
import { useState } from "react";

export default function DeleteAccountForm() {
    const [confirmed, setConfirmed] = useState(false);

    return (
        <section className="mt-10 rounded-xl border border-red-200 p-6">
            <h2 className="text-lg font-semibold text-red-600">
                Eliminar mi cuenta
            </h2>

            <p className="mt-2 text-sm text-gray-600">
                Esta acción es permanente. Tu cuenta y tus datos personales
                se eliminarán o anonimizarán. Tus reservas y el historial
                de pagos se conservarán.
            </p>

            <form
                action={deleteAccount}
                onSubmit={(event) => {
                    if (!confirmed) {
                        event.preventDefault();
                        alert("Debes confirmar que deseas eliminar tu cuenta.");
                    }
                }}
                className="mt-5 space-y-4"
            >
                <label className="block text-sm font-medium">
                    Introduce tu contraseña actual
                    <input
                        type="password"
                        name="password"
                        required
                        maxLength={72}
                        autoComplete="current-password"
                        className="mt-2 w-full rounded-lg border px-3 py-2"
                        placeholder="Tu contraseña"
                    />
                </label>

                <label className="flex items-start gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={confirmed}
                        onChange={(event) => setConfirmed(event.target.checked)}
                        className="mt-1"
                    />
                    Confirmo que quiero eliminar permanentemente mi cuenta.
                </label>

                <button
                    type="submit"
                    disabled={!confirmed}
                    className="rounded-lg bg-red-600 px-5 py-2 text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    Eliminar mi cuenta definitivamente
                </button>
            </form>
        </section>
    );
}