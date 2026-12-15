import { useState } from "react";
import { useForm } from "./useForm";

type SignUp = { name: string; email: string; password: string; confirm: string; plan: string; terms: string };
export default function App() {
  const [done, setDone] = useState("");
  const f = useForm<SignUp>({
    initial: { name: "", email: "", password: "", confirm: "", plan: "", terms: "" },
    rules: {
      name: [{ required: true, message: "Tell us your name." }],
      email: [{ required: true, message: "E-mail is required." }, { email: true, message: "That e-mail doesn't look right." }],
      password: [{ min: 8, message: "Use at least 8 characters." }, { test: (v) => /\d/.test(v), message: "Add at least one number." }],
      confirm: [{ match: "password", message: "Passwords don't match." }],
      plan: [{ required: true, message: "Pick a plan." }],
      terms: [{ required: true, message: "Please accept the terms." }],
    },
    onSubmit: async (v) => { await new Promise((r) => setTimeout(r, 600)); setDone("Welcome aboard, " + v.name + "! ✓"); },
  });
  const field = (name: keyof SignUp, label: string, type = "text") => (
    <label>{label}<input type={type} {...f.register(name)} />{f.errors[name] && <span className="ff-err">{f.errors[name]}</span>}</label>
  );
  return (
    <form className="ff" onSubmit={f.handleSubmit} noValidate>
      <h2>Create an account</h2>
      {field("name", "Full name")}{field("email", "E-mail", "email")}{field("password", "Password", "password")}{field("confirm", "Confirm password", "password")}
      <label>Plan<select {...f.register("plan")}><option value="">Choose…</option><option value="starter">Starter</option><option value="pro">Pro</option></select>{f.errors.plan && <span className="ff-err">{f.errors.plan}</span>}</label>
      <label className="ff-row"><input type="checkbox" name="terms" checked={f.values.terms === "yes"} onChange={(e) => f.register("terms").onChange({ target: { value: e.target.checked ? "yes" : "" } } as React.ChangeEvent<HTMLInputElement>)} /> I accept the terms</label>
      {f.errors.terms && <span className="ff-err">{f.errors.terms}</span>}
      <button disabled={f.submitting}>{f.submitting ? "Creating…" : "Create account"}</button>
      <p className="ff-success" id="ok">{done}</p>
    </form>
  );
}
