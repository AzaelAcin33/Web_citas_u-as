"use client";

import Link from "next/link";
import { useState } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { registerUser } from "@/actions/auth/auth";

export default function RegistroPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [registered, setRegistered] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setValidationError(null);

    if (password !== confirmPassword) {
      setValidationError("Las contraseñas no coinciden.");
      return;
    }

    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecial = /[^A-Za-z0-9]/.test(password);

    if (
      password.length < 10 ||
      password.length > 72 ||
      !hasUpper ||
      !hasLower ||
      !hasNumber ||
      !hasSpecial
    ) {
      setValidationError(
        "La contraseña debe tener entre 10 y 72 caracteres e incluir mayúsculas, minúsculas, números y un carácter especial."
      );
      return;
    }

    const formData = new FormData(e.currentTarget);

    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      await registerUser(formData);
      return;
    }

    setValidationError(
      "No se ha podido conectar con el servicio de registro."
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#2D2C28]">
      <Navbar />

      <main className="flex-1 max-w-xl w-full mx-auto px-4 sm:px-6 py-14">
        <div className="bg-[#FAF9F7] border border-[#EBE5D9] rounded-3xl p-8 sm:p-10 space-y-6 shadow-2xs">

          <div className="space-y-1.5">
            <span className="text-xs uppercase tracking-[0.2em] text-[#878378] font-semibold">
              Registro de Clientas
            </span>

            <h1 className="font-serif text-3xl font-semibold text-[#2D2C28]">
              Crear Cuenta
            </h1>

            <p className="text-xs text-[#5B5650] leading-relaxed">
              Regístrate para reservar tus citas de uñas más rápido y consultar el estado de tus reservas y cursos.
            </p>
          </div>

          {registered ? (
            <div className="p-6 rounded-2xl bg-[#F1EDE4] border border-[#B6AEA1] space-y-4 text-xs">
              <p className="font-serif text-lg font-semibold text-[#2D2C28]">
                Bienvenida, {fullName}. Tu cuenta ha sido creada correctamente.
              </p>

              <p className="text-[#5B5650]">
                Ya puedes reservar tus citas de uñas con tus datos guardados o inscribirte en nuestras convocatorias de formación.
              </p>

              <div className="flex gap-3 pt-2">
                <Link
                  href="/reservas"
                  className="flex-1 text-center py-3 rounded-full bg-[#2D2C28] text-[#FAF9F7] font-medium"
                >
                  Reservar Cita Ahora
                </Link>

                <Link
                  href="/login"
                  className="flex-1 text-center py-3 rounded-full bg-[#FAF9F7] border border-[#B6AEA1] text-[#2D2C28] font-medium"
                >
                  Iniciar Sesión
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">

              {validationError && (
                <div className="p-3.5 rounded-xl bg-[#F1EDE4] border border-[#B6AEA1] text-[#2D2C28]">
                  {validationError}
                </div>
              )}

              {/* Nombre */}
              <div>
                <label
                  htmlFor="reg-fullname"
                  className="block font-medium text-[#2D2C28] mb-1.5"
                >
                  Nombre y apellidos
                </label>

                <input
                  id="reg-fullname"
                  name="full_name"
                  type="text"
                  required
                  maxLength={100}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ej. Laura Gómez Pérez"
                  className="w-full px-4 py-3 rounded-xl bg-[#F7F4EF] border border-[#B6AEA1] text-[#2D2C28] focus:outline-none focus:border-[#2D2C28]"
                />
              </div>

              {/* Correo electrónico */}
              <div>
                <label
                  htmlFor="reg-email"
                  className="block font-medium text-[#2D2C28] mb-1.5"
                >
                  Correo electrónico
                </label>

                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@email.com"
                  className="w-full px-4 py-3 rounded-xl bg-[#F7F4EF] border border-[#B6AEA1] text-[#2D2C28] focus:outline-none focus:border-[#2D2C28]"
                />
              </div>

              {/* Contraseña */}
              <div>
                <label
                  htmlFor="reg-password"
                  className="block font-medium text-[#2D2C28] mb-1.5"
                >
                  Contraseña
                </label>

                <div className="relative">
                  <input
                    id="reg-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    maxLength={72}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Introduce tu contraseña"
                    className="w-full px-4 py-3 pr-12 rounded-xl bg-[#F7F4EF] border border-[#B6AEA1] text-[#2D2C28] focus:outline-none focus:border-[#2D2C28]"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#878378] hover:text-[#2D2C28]"
                    aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  >
                    {showPassword ? (
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 3l18 18" />
                        <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                        <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 8.5 4.5 9.5 7-.4 1-1.2 2.2-2.3 3.2" />
                        <path d="M6.6 6.6C4.3 8 2.9 10.2 2.5 12c.5 1.2 2.1 3.8 5.5 5.5A10.5 10.5 0 0 0 12 19c1.1 0 2.1-.2 3-.5" />
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Confirmar contraseña */}
              <div>
                <label
                  htmlFor="reg-confirm-password"
                  className="block font-medium text-[#2D2C28] mb-1.5"
                >
                  Confirmar contraseña
                </label>

                <div className="relative">
                  <input
                    id="reg-confirm-password"
                    name="confirm_password"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    maxLength={72}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repite tu contraseña"
                    className="w-full px-4 py-3 pr-12 rounded-xl bg-[#F7F4EF] border border-[#B6AEA1] text-[#2D2C28] focus:outline-none focus:border-[#2D2C28]"
                  />

                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#878378] hover:text-[#2D2C28]"
                    aria-label={showConfirmPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  >
                    {showConfirmPassword ? (
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 3l18 18" />
                        <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                        <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 8.5 4.5 9.5 7-.4 1-1.2 2.2-2.3 3.2" />
                        <path d="M6.6 6.6C4.3 8 2.9 10.2 2.5 12c.5 1.2 2.1 3.8 5.5 5.5A10.5 10.5 0 0 0 12 19c1.1 0 2.1-.2 3-.5" />
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-[#2D2C28] text-[#FAF9F7] font-medium hover:bg-[#5B5650] transition-colors"
              >
                Crear Mi Cuenta
              </button>
            </form>
          )}

          <p className="text-xs text-center text-[#5B5650]">
            ¿Ya tienes una cuenta?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#2D2C28] underline underline-offset-4"
            >
              Inicia sesión aquí
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}