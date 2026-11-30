import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export default function RecuperarPasswordPage() {
    return (
        <main className="flex min-h-screen items-center justify-center bg-[#f7f4ee] px-6 py-16">
            <div className="w-full max-w-md rounded-2xl border border-[#e5ded1] bg-white p-8 shadow-sm">

                <h1 className="mb-3 text-center text-3xl font-serif text-[#292824]">
                    Recuperar contraseña
                </h1>

                <p className="mb-8 text-center text-sm text-gray-500">
                    Introduce tu correo electrónico y te enviaremos
                    un enlace para crear una nueva contraseña.
                </p>

                <ForgotPasswordForm />

            </div>
        </main>
    );
}