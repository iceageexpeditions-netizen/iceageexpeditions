"use client"

import { useEffect, useRef, type ReactNode } from "react"

/** Full-screen dialog for one image or video. Closes on Escape, backdrop click, or the button, then returns focus. */
export function Lightbox({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const opener = document.activeElement
    closeRef.current?.focus()
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
      if (opener instanceof HTMLElement) opener.focus()
    }
  }, [])

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(26,29,27,0.92)] p-4"
      onClick={onClose}
    >
      <button
        ref={closeRef}
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute top-4 right-4 z-10 grid h-12 w-12 place-items-center rounded-full bg-paper/20 text-white hover:bg-paper/40 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-none stroke-current stroke-2">
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </button>
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col items-center gap-4" onClick={(event) => event.stopPropagation()}>
        {children}
      </div>
    </div>
  )
}
