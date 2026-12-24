import { useRef } from 'react'

/** Play button for a clip. Renders nothing until the pack has audio for it. */
export function Listen({ src, label }: { src?: string; label: string }) {
  const audio = useRef<HTMLAudioElement>(null)
  if (!src) return null
  const play = () => {
    if (!audio.current) return
    audio.current.currentTime = 0
    void audio.current.play()
  }
  return (
    <>
      <button type="button" className="listen" onClick={play} aria-label={`Listen to ${label}`}>Listen</button>
      <audio ref={audio} src={src} preload="none" />
    </>
  )
}
