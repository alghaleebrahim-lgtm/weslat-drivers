import { useEffect, useState } from "react"
import { Toaster } from "@/components/ui/sonner"
import { Boot } from "@/components/Boot"
import { db } from "@/lib/data"
import Login from "./Login"
import { Shell } from "./Shell"
import { enter, unlockAudio, useStore } from "./store"
import Home from "./Home"
import Drivers from "./Drivers"
import Driver from "./Driver"
import AddDriver from "./AddDriver"
import LoadPlan from "./loadplan/LoadPlan"
import Settings, { Team } from "./Settings"
import { Empty } from "./ui"

function useHash() {
  const [h, setH] = useState(location.hash)
  useEffect(() => { const f = () => { setH(location.hash); window.scrollTo(0, 0) }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f) }, [])
  return h
}

export default function App() {
  const [auth, setAuth] = useState<"loading" | "out" | "in">("loading")
  const hash = useHash()
  const loaded = useStore((s) => s.loaded)
  const error = useStore((s) => s.error)

  useEffect(() => {
    db.session().then((s) => { if (s) { setAuth("in"); enter(s.email) } else setAuth("out") })
    // المتصفح ما بيسمح بالصوت قبل أول لمسة في الصفحة
    addEventListener("pointerdown", unlockAudio, { once: true })
  }, [])

  if (auth === "loading") return <Boot />
  if (auth === "out") return <Login onDone={(email) => { setAuth("in"); enter(email) }} />

  const [path, qs = ""] = (hash || "#/home").split("?")
  const [, page = "home", id] = path.split("/")
  const params = new URLSearchParams(qs)
  let body: React.ReactNode
  if (!loaded) body = <Boot />
  else if (error) body = <Empty>{error}</Empty>
  else body = ({
    home: <Home />, requests: <Drivers kind="requests" status={params.get("status") || undefined} key={qs} />, approved: <Drivers kind="approved" />, driver: <Driver id={id} />, load: <LoadPlan id={id} />,
    add: <AddDriver />, settings: <Settings />, team: <Team />,
  } as Record<string, React.ReactNode>)[page] || <Home />

  return (
    <>
      <Shell page={page}>{body}</Shell>
      <Toaster position="top-center" dir="rtl" />
    </>
  )
}
