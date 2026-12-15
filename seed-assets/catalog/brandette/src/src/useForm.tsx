import { useState } from "react";

export type Rule = { required?: boolean; email?: boolean; min?: number; match?: string; test?: (v: string) => boolean; message: string };
type Options<T> = { initial: T; rules: Partial<Record<keyof T, Rule[]>>; onSubmit: (values: T) => Promise<void> | void };

export function useForm<T extends Record<string, string>>({ initial, rules, onSubmit }: Options<T>) {
  const [values, setValues] = useState<T>(initial);
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function check(v: T): Partial<Record<keyof T, string>> {
    const out: Partial<Record<keyof T, string>> = {};
    for (const key of Object.keys(rules) as (keyof T)[]) {
      const val = v[key] ?? "";
      for (const r of rules[key] ?? []) {
        const bad = (r.required && !val.trim()) || (r.email && val && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val)) || (r.min !== undefined && val.length < r.min) || (r.match !== undefined && val !== v[r.match as keyof T]) || (r.test && !r.test(val));
        if (bad) { out[key] = r.message; break; }
      }
    }
    return out;
  }
  const errors = check(values);
  const visibleErrors = Object.fromEntries(Object.entries(errors).filter(([k]) => submitted || touched[k as keyof T])) as Partial<Record<keyof T, string>>;

  return {
    values, errors: visibleErrors, submitting,
    register: (name: keyof T) => ({
      name: String(name), value: values[name],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setValues((v) => ({ ...v, [name]: e.target.value })),
      onBlur: () => setTouched((t) => ({ ...t, [name]: true })),
      "aria-invalid": !!visibleErrors[name],
    }),
    reset: () => { setValues(initial); setTouched({}); setSubmitted(false); },
    handleSubmit: async (e: React.FormEvent) => {
      e.preventDefault(); setSubmitted(true);
      if (Object.keys(check(values)).length) return;
      setSubmitting(true); try { await onSubmit(values); } finally { setSubmitting(false); }
    },
  };
}
