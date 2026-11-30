"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";

export default function ForgotPasswordForm() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        setError("");
        setLoading(true);

        const normalizedEmail = email.trim().toLowerCase();

        if (
            !normalizedEmail ||
            normalizedEmail.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
        ) {
            setError("Introduce un correo electrónico válido.");
            setLoading(false);
            return;
        }

        const supabase = createClient();

        const { error } = await supabase.auth.resetPasswordForEmail(
            normalizedEmail,
            {
                redirectTo: `${window.location.origin}/auth/reset-password`,
            }
        );

        if (error) {
            console.error("Error solicitando recuperación:", error.message);
            setError("No se pudo enviar el correo. Inténtalo de nuevo.");
            setLoading(false);
            return;
        }

        setSent(true);
        setLoading(false);
    }

    return (
        <div>
            {sent ? (
                <div className="rounded-xl bg-green-50 p-5 text-center text-sm text-green-800">
                    Si existe una cuenta asociada a ese correo, recibirás
                    un email con las instrucciones para recuperar tu contraseña.
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-5">

                    <div>
                        <label className="mb-2 block text-sm font-medium">
                            Correo electrónico
                        </label>

                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="tu@email.com"
                            className="w-full rounded-xl border border-[#e5ded1] px-4 py-3 outline-none focus:border-[#b6aea1]"
                        />
                    </div>

                    {error && (
                        <p className="text-sm text-red-600">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-xl bg-[#292824] px-6 py-3 font-medium text-white transition hover:bg-[#45433e] disabled:opacity-50"
                    >
                        {loading
                            ? "Enviando..."
                            : "Enviar enlace de recuperación"}
                    </button>

                </form>
            )}

            <Link
                href="/login"
                className="mt-6 block text-center text-sm text-gray-500 underline"
            >
                Volver al inicio de sesión
            </Link>
        </div>
    );
}