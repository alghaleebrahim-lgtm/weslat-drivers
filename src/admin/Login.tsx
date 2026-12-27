import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Logo } from "@/components/Logo"
import { db } from "@/lib/data"

export default function Login({ onDone }: { onDone: (email: string) => void }) {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError("")
    try {
      await db.login(username, password)
      const s = await db.session()
      onDone(s?.email || "")
    } catch (err) { setError(err instanceof Error ? err.message : "تعذّر الدخول"); setLoading(false) }
  }
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6">
      <div className="rounded-2xl bg-white px-5 py-3 shadow-xs"><Logo className="h-12" /></div>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">تسجيل الدخول</CardTitle>
          <CardDescription>ادخل بحسابك في لوحة سائقين وصلت.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="flex flex-col gap-4">
            <div className="grid gap-2">
              <Label htmlFor="un">اسم المستخدم</Label>
              <Input id="un" dir="ltr" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="اسم المستخدم" value={username} onChange={(e) => setUsername(e.target.value)} required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pw">كلمة المرور</Label>
              <Input id="pw" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!error} />
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
            <Button type="submit" className="w-full" disabled={loading}>{loading && <Spinner />} دخول</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
