import type { Metadata } from 'next'
import ArchivesClient from './ArchivesClient'

export const metadata: Metadata = {
  title: 'Archives',
}

export default function ArchivesPage() {
  return <ArchivesClient />
}