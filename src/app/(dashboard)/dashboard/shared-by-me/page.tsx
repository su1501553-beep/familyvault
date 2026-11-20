import type { Metadata } from 'next'
import SharedByMeClient from './SharedByMeClient'

export const metadata: Metadata = {
  title: 'Shared by Me',
}

export default function SharedByMePage() {
  return <SharedByMeClient />
}