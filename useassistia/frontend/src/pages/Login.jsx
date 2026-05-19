import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { t } from "../i18n";
import { supabase } from "../services/supabase";
import { useAuthStore } from "../store/authStore";

export default function Login() {
  const navigate = useNavigate();
  const setUser = useAuthStore((state) => state.setUser);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setErrorMessage("");

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (!error && data.session) {
        setUser(data.user);
        navigate("/onboarding");
        return;
      }

      const signup = await supabase.auth.signUp({ email, password });
      if (signup.error) throw signup.error;

      if (!signup.data.session) {
        setErrorMessage(t("login.confirmEmail"));
        return;
      }

      setUser(signup.data.user);
      navigate("/onboarding");
    } catch (error) {
      setErrorMessage(error.message || t("login.error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-app px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-line bg-white p-5">
        <div className="mb-6 text-2xl font-bold">UseAssist<span className="text-primary">IA</span></div>
        <h1 className="text-xl font-semibold">{t("login.title")}</h1>
        <label className="mt-5 block text-sm font-medium">{t("login.email")}</label>
        <input className="field mt-2" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        <label className="mt-4 block text-sm font-medium">{t("login.password")}</label>
        <input className="field mt-2" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} />
        {errorMessage && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{errorMessage}</div>}
        <button className="button-primary mt-6 w-full" disabled={loading}>{t("login.submit")}</button>
      </form>
    </main>
  );
}
