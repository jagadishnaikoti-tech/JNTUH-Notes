import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  observeStudentAuth,
  reloadStudent,
  resendVerificationEmail,
  sendPasswordReset,
  signInStudent,
  signOutStudent,
  signUpStudent,
  updateStudentDisplayName,
  signInWithGoogle as signInWithGoogleService,
  linkGoogleCredential,
  resolveGoogleRedirect,
  consumeGoogleRedirectNext,
  GoogleLinkRequiredError,
} from "../lib/userAuth.js";
import { loadUserProfile } from "../lib/userProfile.js";

/**
 * Public (student) authentication state.
 *
 * Mounted once around the public layout, so the whole site sees the same
 * session. The admin area has its own provider and is unaffected by this one.
 */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: "loading", user: null });
  const [profile, setProfile] = useState(null);
  // Locally applied display name. Firebase's updateProfile() mutates the User
  // object in place, so relying on object identity alone would not re-render.
  const [localName, setLocalName] = useState("");
  // Pending Google credential kept in memory only for the approved safe linking
  // flow (user must sign in with existing password before linking).
  const [pendingGoogleLink, setPendingGoogleLink] = useState(null);

  useEffect(() => observeStudentAuth(setState), []);

  // Complete redirect-based Google sign-in fallback (when popup is blocked).
  useEffect(() => {
    let active = true;
    resolveGoogleRedirect()
      .then((user) => {
        if (!active) return;
        if (!user) {
          // No redirect result; clear any stale target from an abandoned redirect.
          consumeGoogleRedirectNext();
          return;
        }
        const next = consumeGoogleRedirectNext();
        window.location.assign(next);
      })
      .catch((err) => {
        // Clear any stale redirect target on failure.
        consumeGoogleRedirectNext();
        console.warn("[auth] google redirect result:", err?.code || err);
      });
    return () => {
      active = false;
    };
  }, []);

  const uid = state.user?.uid || null;

  // Reset the locally applied name whenever the signed-in identity changes.
  useEffect(() => {
    setLocalName("");
  }, [uid]);

  // Keep the Firestore profile in step with the signed-in user. Best-effort:
  // a missing profile simply falls back to the Auth display name/email.
  useEffect(() => {
    let active = true;
    if (state.status === "signed-in" && uid) {
      loadUserProfile(uid)
        .then((data) => {
          if (active) setProfile(data);
        })
        .catch(() => {});
    } else {
      setProfile(null);
    }
    return () => {
      active = false;
    };
  }, [state.status, uid]);

  const value = useMemo(() => {
    const user = state.user || null;
    const name = (localName || user?.displayName || profile?.displayName || "").trim();
    const displayName =
      name || (user?.email ? user.email.split("@")[0] : "");

    return {
      status: state.status,
      user,
      profile,
      loading: state.status === "loading",
      configured: state.status !== "unconfigured",
      isAuthenticated: state.status === "signed-in",
      displayName,
      initial: (displayName || user?.email || "?").trim().charAt(0).toUpperCase(),
      pendingGoogleLink,
      clearPendingGoogleLink: () => setPendingGoogleLink(null),
      signIn: async ({ email, password, remember }) => {
        const signedInUser = await signInStudent({ email, password, remember });
        // Safe linking: only link when there is a pending Google credential and
        // the user proved ownership of the existing account via password sign-in.
        // Email guard prevents linking to a different account than the one that
        // triggered the conflict.
        if (pendingGoogleLink?.credential) {
          const pendingEmail = String(pendingGoogleLink.email || "").trim().toLowerCase();
          const signedEmail = String(signedInUser?.email || "").trim().toLowerCase();
          if (pendingEmail && signedEmail && pendingEmail === signedEmail) {
            try {
              await linkGoogleCredential(signedInUser, pendingGoogleLink.credential);
              setPendingGoogleLink(null);
              return { user: signedInUser, linkedGoogle: true };
            } catch (linkErr) {
              setPendingGoogleLink(null);
              throw linkErr;
            }
          }
          // Signed in to a different account; discard pending credential (memory only).
          setPendingGoogleLink(null);
        }
        return { user: signedInUser, linkedGoogle: false };
      },
      signUp: signUpStudent,
      signInWithGoogle: async (options) => {
        try {
          const result = await signInWithGoogleService(options);
          if (result?.user) setPendingGoogleLink(null);
          return result;
        } catch (err) {
          if (err instanceof GoogleLinkRequiredError) {
            setPendingGoogleLink({ email: err.email, credential: err.credential });
          }
          throw err;
        }
      },
      signOut: async () => {
        setPendingGoogleLink(null);
        await signOutStudent();
      },
      sendPasswordReset,
      resendVerificationEmail,
      updateDisplayName: async (target, nextName) => {
        const saved = await updateStudentDisplayName(target, nextName);
        setLocalName(saved);
        return saved;
      },
      reload: reloadStudent,
    };
  }, [state, profile, localName, pendingGoogleLink]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
