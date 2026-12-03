import { useState, type FormEvent } from "react"
import { Link, Navigate, useLocation, useNavigate } from "react-router"
import {
  AlertTriangle,
  Compass,
  Eye,
  EyeOff,
  Lock,
  Mail,
  UserRound,
} from "lucide-react"
import { useAuth } from "@/auth/authContext"
import { authErrorMessage } from "@/auth/authErrors"
import { Button } from "@/components/Button"
import { Chip } from "@/components/Chip"
import { LoadingScreen } from "@/components/LoadingScreen"
import { SectionTitle } from "@/components/SectionTitle"
import { useProfile } from "@/hooks/useProfile"
import { afterSignIn, paths } from "@/lib/paths"
import { supabase } from "@/lib/supabase"

type Mode = "signin" | "signup"
type LoginState = {
  from?: string
  signingOut?: boolean
}
type Role = "buyer" | "seller"

const emailLooksValid = (email: string) => /^\S+@\S+\.\S+$/.test(email)

export function LoginScreen() {
  const { loading, user } = useAuth()
  const profile = useProfile()
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as LoginState | null
  const from = state?.from

  const [mode, setMode] = useState<Mode>("signin")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState<Role>("buyer")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  // Already signed in (e.g. opened /login directly): go home.
  if (!busy && !loading && user && !state?.signingOut) {
    if (profile.isPending) return <LoadingScreen bare />
    return <Navigate to={afterSignIn(from, profile.data?.role)} replace />
  }
  if (loading) return <LoadingScreen bare />
  // Deliberate sign-out in progress: wait until the session is really gone.
  if (user && state?.signingOut) return <LoadingScreen bare />

  const switchMode = (next: Mode) => {
    setMode(next)
    setError("")
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError("")
    if (mode === "signup" && !name.trim())
      return setError("Please tell us your name.")
    if (!emailLooksValid(email.trim()))
      return setError("That email address doesn't look right.")
    if (mode === "signup" && password.length < 8) {
      return setError("Use a password with at least 8 characters.")
    }
    if (!password) return setError("Please enter your password.")

    setBusy(true)
    if (mode === "signin") {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) {
        setBusy(false)
        return setError(authErrorMessage(error))
      }
      const { data: me } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single()
      navigate(afterSignIn(from, me?.role), { replace: true })
      return
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      // The database trigger reads these; any role other than "seller"
      // becomes "buyer", and admin can never be set from here.
      options: { data: { display_name: name.trim(), role } },
    })
    if (error) {
      setBusy(false)
      return setError(authErrorMessage(error))
    }
    if (!data.session) {
      // Only happens if email confirmation is switched back on.
      setBusy(false)
      setMode("signin")
      return setError("Check your inbox to confirm your email, then sign in.")
    }
    navigate(
      role === "seller" ? paths.seller.onboarding : (from ?? paths.map),
      {
        replace: true,
      },
    )
  }

  const signingUp = mode === "signup"

  return (
    <div className="screen scroll-screen" style={{ bottom: 0 }}>
      <div className="map-top">
        <div className="brand-line">
          <div className="brand-mark">CT</div>
          <div>
            <span>Craft Trail</span>
            <p>Discover what’s made nearby</p>
          </div>
        </div>
      </div>
      <main className="content">
        <div className="ai-card pattern">
          <Compass size={24} />
          <span>{signingUp ? "Join the trail" : "Welcome back"}</span>
          <h2>{signingUp ? "Create your account" : "Sign in to your trail"}</h2>
          <p>
            {signingUp
              ? "Collect passport stamps, save pieces, and meet the hands behind the craft."
              : "Pick up where you left off: your stamps, saved pieces, and plans."}
          </p>
        </div>

        <div className="chip-row">
          <Chip active={!signingUp} onClick={() => switchMode("signin")}>
            Sign in
          </Chip>
          <Chip active={signingUp} onClick={() => switchMode("signup")}>
            Create account
          </Chip>
        </div>

        <form
          className="list-stack"
          style={{ marginTop: 16 }}
          onSubmit={submit}
          noValidate
        >
          {signingUp && (
            <label className="input-field">
              <UserRound size={18} />
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                autoComplete="name"
                maxLength={80}
                aria-label="Your name"
              />
            </label>
          )}
          <label className="input-field">
            <Mail size={18} />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              autoComplete="email"
              aria-label="Email"
            />
          </label>
          <label className="input-field">
            <Lock size={18} />
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={signingUp ? "Password (8+ characters)" : "Password"}
              autoComplete={signingUp ? "new-password" : "current-password"}
              aria-label="Password"
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </label>

          {signingUp && (
            <>
              <SectionTitle
                eyebrow="One last thing"
                title="How will you use Craft Trail?"
              />
              <div className="option-stack">
                <label>
                  <input
                    type="radio"
                    name="role"
                    checked={role === "buyer"}
                    onChange={() => setRole("buyer")}
                  />
                  <span>
                    <strong>I’m a buyer</strong>
                    <small>
                      Discover makers, collect stamps, plan craft trails
                    </small>
                  </span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="role"
                    checked={role === "seller"}
                    onChange={() => setRole("seller")}
                  />
                  <span>
                    <strong>I own a craft store</strong>
                    <small>
                      List your pieces, host events, welcome visitors
                    </small>
                  </span>
                </label>
              </div>
            </>
          )}

          {error && (
            <div className="pickup-note" role="alert">
              <AlertTriangle size={20} />
              <div>
                <strong>{error}</strong>
              </div>
            </div>
          )}

          <Button type="submit" className="full" disabled={busy}>
            {busy
              ? signingUp
                ? "Creating your account…"
                : "Signing in…"
              : signingUp
                ? "Create account"
                : "Sign in"}
          </Button>
          {signingUp && (
            <p
              style={{
                color: "var(--muted)",
                fontSize: 10,
                textAlign: "center",
              }}
            >
              By signing up you agree to the{" "}
              <Link
                className="text-action"
                style={{ fontSize: "inherit" }}
                to={paths.privacy}
              >
                Privacy Notice
              </Link>
            </p>
          )}
        </form>

        <div className="community-note">
          <span>Gawang lokal, kuwentong atin.</span>
          <p>Every trail helps Filipino craft communities thrive.</p>
        </div>
      </main>
    </div>
  )
}
