import type { Metadata } from 'next'
import SharedWithMeClient from './SharedWithMeClient'

export const metadata: Metadata = {
  title: 'Shared with Me',
}

export default function SharedWithMePage() {
  return <SharedWithMeClient />
}