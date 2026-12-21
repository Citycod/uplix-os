"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";
import {
  requestPasswordReset,
  setNewPassword,
  signIn,
  signUp,
} from "../actions";
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signUpSchema,
  type ForgotPasswordInput,
  type LoginInput,
  type ResetPasswordInput,
  type SignUpInput,
} from "../schemas";

function SubmitButton({ children, pending }: { children: string; pending: boolean }) {
  return <button className="auth-submit" type="submit" disabled={pending}>{pending ? "Please wait…" : children}</button>;
}

function FormError({ message }: { message: string | null }) {
  return message ? <p className="form-error" role="alert">{message}</p> : null;
}

function PasswordField({
  id,label,autoComplete,registration,error,
}: {
  id: string;
  label: string;
  autoComplete: string;
  registration: UseFormRegisterReturn;
  error?: string;
}) {
  const [visible,setVisible] = useState(false);
  const errorId = `${id}-error`;
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    <div className="password-field-control">
      <input id={id} type={visible ? "text" : "password"} autoComplete={autoComplete}
        aria-invalid={!!error} aria-describedby={error ? errorId : undefined} {...registration} />
      <button className="password-visibility-toggle" type="button" aria-label={visible ? "Hide password" : "Show password"} aria-controls={id}
        aria-pressed={visible} onClick={() => setVisible((value) => !value)}>
        {visible ? "Hide" : "Show"}
      </button>
    </div>
    {error && <p id={errorId} className="field-error">{error}</p>}
  </div>;
}

export function LoginForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema), mode: "onBlur",
  });

  async function submit(value: LoginInput) {
    setServerError(null);
    const result = await signIn(value);
    if (!result.ok) return setServerError(result.error);
    router.replace("/app/today");
    router.refresh();
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit(submit)} noValidate>
      <div className="field"><label htmlFor="login-email">Email address</label><input id="login-email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? "login-email-error" : undefined} {...register("email")} />{errors.email && <p id="login-email-error" className="field-error">{errors.email.message}</p>}</div>
      <PasswordField id="login-password" label="Password" autoComplete="current-password"
        registration={register("password")} error={errors.password?.message} />
      <FormError message={serverError} />
      <SubmitButton pending={isSubmitting}>Sign in</SubmitButton>
      <div className="auth-links"><Link href="/forgot-password">Reset password</Link><span>New here? <Link href="/signup">Create account</Link></span></div>
    </form>
  );
}

export function SignUpForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema), mode: "onBlur",
  });

  async function submit(value: SignUpInput) {
    setServerError(null);
    const result = await signUp(value);
    if (!result.ok) return setServerError(result.error);
    router.replace("/check-email");
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit(submit)} noValidate>
      <div className="field"><label htmlFor="signup-name">Full name</label><input id="signup-name" type="text" autoComplete="name" aria-invalid={!!errors.fullName} aria-describedby={errors.fullName ? "signup-name-error" : undefined} {...register("fullName")} />{errors.fullName && <p id="signup-name-error" className="field-error">{errors.fullName.message}</p>}</div>
      <div className="field"><label htmlFor="signup-email">Email address</label><input id="signup-email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? "signup-email-error" : undefined} {...register("email")} />{errors.email && <p id="signup-email-error" className="field-error">{errors.email.message}</p>}</div>
      <PasswordField id="signup-password" label="Password" autoComplete="new-password"
        registration={register("password")} error={errors.password?.message} />
      <FormError message={serverError} />
      <SubmitButton pending={isSubmitting}>Create account</SubmitButton>
      <p className="auth-footnote">Already have an account? <Link href="/login">Sign in</Link></p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema), mode: "onBlur",
  });

  async function submit(value: ForgotPasswordInput) {
    setServerError(null);
    const result = await requestPasswordReset(value);
    if (!result.ok) return setServerError(result.error);
    router.replace("/check-email?purpose=reset");
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit(submit)} noValidate>
      <div className="field"><label htmlFor="reset-email">Email address</label><input id="reset-email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? "reset-email-error" : undefined} {...register("email")} />{errors.email && <p id="reset-email-error" className="field-error">{errors.email.message}</p>}</div>
      <FormError message={serverError} />
      <SubmitButton pending={isSubmitting}>Send reset link</SubmitButton>
      <p className="auth-footnote"><Link href="/login">Return to sign in</Link></p>
    </form>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema), mode: "onBlur",
  });

  async function submit(value: ResetPasswordInput) {
    setServerError(null);
    const result = await setNewPassword(value);
    if (!result.ok) return setServerError(result.error);
    router.replace("/app/today");
    router.refresh();
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit(submit)} noValidate>
      <PasswordField id="new-password" label="New password" autoComplete="new-password"
        registration={register("password")} error={errors.password?.message} />
      <FormError message={serverError} />
      <SubmitButton pending={isSubmitting}>Save new password</SubmitButton>
    </form>
  );
}
