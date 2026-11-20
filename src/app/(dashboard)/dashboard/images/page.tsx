import type { Metadata } from 'next'
import ImagesClient from './ImagesClient'

export const metadata: Metadata = {
  title: 'Images',
}

export default function ImagesPage() {
  return <ImagesClient />
}