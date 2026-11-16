import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

import AppLogo from './AppLogo'

/**
 * The boot frame.
 *
 * It used to autoplay a five-second logo animation. A video is the wrong
 * primitive for this: it has to download before it can start (so the first
 * frame is a black rectangle on a cold cache), it cannot be paused by a
 * reduced-motion preference, and five seconds is a long time to hold someone
 * who just tapped the icon. The mark itself, large and still, says the same
 * thing and is on screen immediately — it is already precached for the
 * welcome screen.
 */

const SPLASH_KEY = 'rheoson-splash-last'
const COOLDOWN_MS = 1000 * 60 * 30 // shows on a fresh load, or after 30 min
const HOLD_MS = 1900

export function useSplash() {
   const [show, setShow] = useState(false)

   useEffect(() => {
      const last = parseInt(localStorage.getItem(SPLASH_KEY) || '0', 10)
      const now = Date.now()
      if (now - last > COOLDOWN_MS) {
         setShow(true)
         localStorage.setItem(SPLASH_KEY, String(now))
      }
   }, [])

   const dismiss = () => setShow(false)
   return { show, dismiss }
}

interface SplashScreenProps {
   onDone: () => void
}

export default function SplashScreen({ onDone }: SplashScreenProps) {
   const [fading, setFading] = useState(false)

   useEffect(() => {
      const timer = setTimeout(() => {
         setFading(true)
         window.setTimeout(onDone, 500)
      }, HOLD_MS)
      return () => clearTimeout(timer)
   }, [onDone])

   const skip = () => {
      setFading(true)
      window.setTimeout(onDone, 300)
   }

   return (
      <AnimatePresence>
         {!fading && (
            <motion.div
               key='splash'
               initial={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               transition={{ duration: 0.5, ease: 'easeInOut' }}
               onClick={skip}
               className='fixed inset-0 z-[999] flex flex-col items-center justify-center bg-black'
            >
               <motion.div
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className='flex flex-col items-center'
               >
                  <AppLogo
                     size='3xl'
                     glow
                     className='h-36 w-36 rounded-[34px] sm:h-40 sm:w-40'
                  />
                  <p className='mt-7 text-[26px] font-black tracking-tight text-white'>
                     Rheoson
                  </p>
                  <p className='mt-2 text-[10px] font-semibold uppercase tracking-[0.32em] text-white/35'>
                     Music. Downloaded. Played.
                  </p>
               </motion.div>

               <motion.div
                  className='absolute bottom-0 left-0 h-[2px] rounded-full'
                  style={{ background: 'linear-gradient(90deg, #E5193A, #FF3B5C)' }}
                  initial={{ width: '0%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: HOLD_MS / 1000, ease: 'linear' }}
               />

               <p className='absolute bottom-6 right-6 text-[10px] uppercase tracking-widest text-white/20'>
                  tap to skip
               </p>
            </motion.div>
         )}
      </AnimatePresence>
   )
}
