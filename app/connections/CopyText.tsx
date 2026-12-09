'use client'
import { useState } from 'react'

export default function CopyText({ text }: { text: string }) {
  const [done, setDone] = useState(false)
  return (
    <div className="btnrow" style={{ alignItems: 'center' }}>
      <code style={{ wordBreak: 'break-all' }}>{text}</code>
      <button type="button" className="btn ghost" onClick={async () => {
        await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 2000)
      }}>{done ? 'Copied ✅' : 'Copy'}</button>
    </div>
  )
}
