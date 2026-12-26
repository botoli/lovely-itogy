import { useState } from 'react'
import { Heart } from 'lucide-react'

export function PusheenMascot() {
  const [happy, setHappy] = useState(false)
  return <button className={`mascot ${happy ? 'mascot-happy' : ''}`} type="button" aria-label="Погладить Пушина" onClick={() => setHappy(!happy)} aria-pressed={happy}>
    <img src="/assets/pusheen/1.webp" width="800" height="792" fetchPriority="high" alt="Пушин посылает воздушный поцелуй"/>
    {happy && <Heart className="mascot-heart" size={34} fill="currentColor" aria-hidden="true"/>}
  </button>
}
