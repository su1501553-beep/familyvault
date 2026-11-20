
'use client'

import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'

type FadeInProps = {
  children: ReactNode
  className?: string
  delay?: number
}

export function FadeIn({
  children,
  className,
  delay = 0,
}: FadeInProps) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <motion.div
      className={className}
      initial={
        shouldReduceMotion
          ? false
          : { opacity: 0, y: 18 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: shouldReduceMotion ? 0 : 0.45,
        delay: shouldReduceMotion ? 0 : delay,
        ease: 'easeOut',
      }}
    >
      {children}
    </motion.div>
  )
}

type HoverCardProps = {
  children: ReactNode
  className?: string
}

export function HoverCard({
  children,
  className,
}: HoverCardProps) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <motion.div
      className={className}
      whileHover={
        shouldReduceMotion
          ? undefined
          : {
              y: -5,
              scale: 1.01,
            }
      }
      whileTap={
        shouldReduceMotion
          ? undefined
          : { scale: 0.98 }
      }
      transition={{
        duration: 0.2,
        ease: 'easeOut',
      }}
    >
      {children}
    </motion.div>
  )
}
