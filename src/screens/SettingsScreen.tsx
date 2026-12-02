import { useState, type FormEvent } from "react"
import { useNavigate } from "react-router"
import { AlertTriangle, LogOut, Settings2 } from "lucide-react"
import { useAuth } from "@/auth/authContext"
import { Button } from "@/components/Button"
import { ScreenHeader } from "@/components/ScreenHeader"
import { useProfile, useUpdateDisplayName } from "@/hooks/useProfile"
import { useSignOut } from "@/hooks/useSignOut"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

export function SettingsScreen({ seller = false }: { seller?: boolean }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const profile = useProfile()
  const updateName = useUpdateDisplayName()
  const { signOut } = useSignOut()
  const { toast } = useAppState()
  // null = untouched, so the field shows the saved name once it loads.
  const [draft, setDraft] = useState<string | null>(null)
  const saved = profile.data?.display_name ?? ""
  const name = draft ?? saved
  const changed = name.trim() !== saved && name.trim().length > 0

  const save = (event: FormEvent) => {
    event.preventDefault()
    if (!changed) return
    updateName.mutate(name.trim(), {
      onSuccess: () => {
        setDraft(null)
        toast("Display name saved")
      },
    })
  }

  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Settings"
        subtitle="Your Craft Trail account"
        goBack={() => navigate(seller ? paths.seller.profile : paths.profile)}
        action={<Settings2 size={22} />}
      />
      <main className="content">
        <form onSubmit={save}>
          <label className="input-label" style={{ marginTop: 0 }}>
            <span>Display name</span>
            <input
              value={name}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={80}
              autoComplete="name"
              placeholder="Your name"
            />
          </label>
          <label className="input-label">
            <span>Email</span>
            <input value={user?.email ?? ""} readOnly aria-readonly />
          </label>
          {updateName.isError && (
            <div className="pickup-note" role="alert">
              <AlertTriangle size={20} />
              <div>
                <strong>Couldn’t save your name. Please try again.</strong>
              </div>
            </div>
          )}
          <Button
            type="submit"
            className="full"
            disabled={!changed || updateName.isPending}
          >
            {updateName.isPending ? "Saving…" : "Save changes"}
          </Button>
        </form>
        <Button
          variant="secondary"
          className="full"
          icon={LogOut}
          onClick={signOut}
        >
          Sign out
        </Button>
        <div className="community-note">
          <span>Craft Trail</span>
          <p>Signed in as {user?.email}</p>
        </div>
      </main>
    </div>
  )
}
