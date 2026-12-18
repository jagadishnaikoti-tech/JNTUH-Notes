import { useEffect, useState } from "react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { KeyRound, LogIn, Mail } from "lucide-react";
import {
  AuthInput,
  AuthMessage,
  AuthPage,
  AuthSubmit,
  GoogleButton,
  AuthDivider,
} from "../components/AuthForm.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import {
  authErrorMessage,
  isValidEmail,
  safeNext,
} from "../lib/userAuth.js";

export default function SignIn() {
  const {
    status,
    isAuthenticated,
    configured,
    signIn,
    signInWithGoogle,
    pendingGoogleLink,
    clearPendingGoogleLink,
  } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"), "/account");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (pendingGoogleLink?.email) {
      setEmail((prev) => prev || pendingGoogleLink.email);
    }
  }, [pendingGoogleLink]);

  // Already signed in (including after a reload with a saved session).
  if (isAuthenticated) return <Navigate to={next} replace />;

  async function onSubmit(event) {
    event.preventDefault();
    if (submitting || googleSubmitting) return;

    const errors = {};
    if (!isValidEmail(email)) errors.email = "Enter a valid email address.";
    if (!password) errors.password = "Enter your password.";
    setFieldErrors(errors);
    setError("");
    if (Object.keys(errors).length) return;

    setSubmitting(true);
    try {
      const result = await signIn({ email, password, remember });
      if (pendingGoogleLink && !result?.linkedGoogle) {
        // Password sign-in succeeded but did not match the pending Google link.
        clearPendingGoogleLink();
      }
      navigate(next, { replace: true });
    } catch (err) {
      // Link failures are part of the Google flow; ordinary sign-in failures
      // keep the original password-specific wording.
      setError(authErrorMessage(err, pendingGoogleLink ? "google" : "password"));
    } finally {
      setSubmitting(false);
    }
  }

  async function onGoogleSignIn() {
    if (submitting || googleSubmitting) return;
    setError("");
    setGoogleSubmitting(true);
    try {
      const result = await signInWithGoogle({ next });
      if (result?.redirected) return; // Browser will navigate away.
      if (result?.user) navigate(next, { replace: true });
    } catch (err) {
      // For link-required, context stores pending state and we show guidance.
      if (err?.code === "auth/account-exists-with-different-credential") {
        setError(
          "An account already exists for this email. Sign in with your password below to securely link Google sign-in to your existing account."
        );
      } else {
        setError(authErrorMessage(err, "google"));
      }
    } finally {
      setGoogleSubmitting(false);
    }
  }

  if (status === "loading") {
    return (
      <AuthPage title="Sign in">
        <p className="auth-loading-line" role="status">
          Checking your session…
        </p>
      </AuthPage>
    );
  }

  const signedOutForSecurity = location.state?.reason === "session";

  return (
    <AuthPage
      title="Sign in"
      subtitle="Access your JNTUH Notes account to keep your study tools in one place."
    >
      {signedOutForSecurity ? (
        <AuthMessage tone="info">
          Your session has ended. Please sign in again to continue.
        </AuthMessage>
      ) : null}

      {!configured ? (
        <AuthMessage tone="error">
          Sign-in is not available right now because the site is not connected to
          its authentication service.
        </AuthMessage>
      ) : (
        <>
          {error ? <AuthMessage>{error}</AuthMessage> : null}
          {pendingGoogleLink?.email ? (
            <AuthMessage tone="info">
              Google sign-in is ready to link to{" "}
              <strong>{pendingGoogleLink.email}</strong>. Sign in with your password
              once to confirm it’s your account.
            </AuthMessage>
          ) : null}

          <GoogleButton
            onClick={onGoogleSignIn}
            loading={googleSubmitting}
            disabled={submitting || googleSubmitting}
          />

          <AuthDivider label="OR" />

          <form className="auth-form" onSubmit={onSubmit} noValidate>
            <AuthInput
              id="signin-email"
              label="Email"
              icon={Mail}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              placeholder="you@example.com"
              error={fieldErrors.email}
              disabled={submitting || googleSubmitting}
              required
            />

            <AuthInput
              id="signin-password"
              label="Password"
              icon={KeyRound}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="Your password"
              error={fieldErrors.password}
              disabled={submitting || googleSubmitting}
              reveal
              required
            />

            <div className="auth-form-row">
              <label className="auth-check">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  disabled={submitting || googleSubmitting}
                />
                <span>Keep me signed in</span>
              </label>
              <Link className="auth-inline-link" to="/forgot-password">
                Forgot password?
              </Link>
            </div>

            <AuthSubmit
              submitting={submitting}
              loadingChildren="Signing in…"
              icon={LogIn}
              disabled={googleSubmitting}
            >
              {pendingGoogleLink ? "Sign in and link Google" : "Sign in"}
            </AuthSubmit>
          </form>
        </>
      )}

      <p className="auth-alt">
        New to JNTUH Notes?{" "}
        <Link to={`/signup?next=${encodeURIComponent(next)}`}>
          Create an account
        </Link>
      </p>
    </AuthPage>
  );
}
