import type { Metadata } from 'next'
import Link from 'next/link'
import {
  Shield, Upload, Users, Image as ImageIcon, Music, FileText,
  Search, HardDrive, Trash2, Lock, Check, ArrowRight,
  FolderOpen, Video, Archive, Star, Bell, Settings,
  RefreshCw, Eye, Download, Share2, Cloud
} from 'lucide-react'
import TranslatedText from '@/components/providers/TranslatedText'
export const metadata: Metadata = {
  title: 'Features',
  description: 'Explore all FamilyVault features — secure storage, family sharing, media previews, smart search, and more.',
}

const featureGroups = [
  {
    category: 'File Storage & Management',
    color: 'from-blue-500 to-primary-600',
    features: [
      { icon: Upload, title: 'Easy Uploads', desc: 'Drag-and-drop or file picker. Single and multiple file uploads with progress indicators and retry on error.' },
      { icon: Download, title: 'Secure Downloads', desc: 'Download individual files or multiple files as ZIP. Uses short-lived, authorized download links.' },
      { icon: FolderOpen, title: 'Folder Organization', desc: 'Create nested folders, rename, move, copy, and delete. Navigate with breadcrumbs.' },
      { icon: Search, title: 'Smart Search', desc: 'Find files by name, category, date, and metadata. Filter by type, size, owner, and sharing status.' },
      { icon: Star, title: 'Favorites', desc: 'Mark important files for quick access. Access all favorites from your sidebar.' },
      { icon: RefreshCw, title: 'File Actions', desc: 'Preview, rename, move, copy, share, view details, and see version history from any file.' },
    ],
  },
  {
    category: 'Media & Previews',
    color: 'from-purple-500 to-pink-600',
    features: [
      { icon: ImageIcon, title: 'Photo Library', desc: 'Thumbnail grid, full-size viewer, next/previous navigation, lazy loading, and image metadata.' },
      { icon: Video, title: 'Video Playback', desc: 'Play supported video formats directly in the browser with play/pause, seek, volume, and fullscreen.' },
      { icon: Music, title: 'Audio Player', desc: 'Play music and audio recordings with track info, seek controls, volume, and optional playlists.' },
      { icon: FileText, title: 'Document Preview', desc: 'PDF previews and supported document formats. Download fallback for unsupported types.' },
    ],
  },
  {
    category: 'Family Sharing',
    color: 'from-green-500 to-teal-600',
    features: [
      { icon: Users, title: 'Family Groups', desc: 'Create a family group and invite members by email. Accept or decline invitations.' },
      { icon: Share2, title: 'Controlled Sharing', desc: 'Share selected folders and files with configurable permissions: Viewer, Contributor, or Folder Manager.' },
      { icon: Lock, title: 'Revoke Access', desc: 'Revoke sharing permissions at any time. Family members only see what you explicitly share.' },
      { icon: Bell, title: 'Invitations', desc: 'Email-based family invitations with accept/decline. Manage pending invitations from your dashboard.' },
    ],
  },
  {
    category: 'Security & Privacy',
    color: 'from-red-500 to-orange-600',
    features: [
      { icon: Shield, title: 'Private by Default', desc: 'All files are private unless you explicitly share them. No public access.' },
      { icon: Eye, title: 'Server-Side Auth', desc: 'Every request is authenticated and authorized on the server — not just on the frontend.' },
      { icon: Lock, title: 'Secure Authentication', desc: 'Email/password with secure hashing, Google OAuth, Facebook OAuth, and email verification.' },
      { icon: RefreshCw, title: 'Password Recovery', desc: 'Single-use, time-limited reset tokens delivered securely. Tokens are invalidated after use.' },
    ],
  },
  {
    category: 'Account & Settings',
    color: 'from-slate-500 to-slate-700',
    features: [
      { icon: Settings, title: 'Profile Management', desc: 'Edit name, username, profile picture, and password. Manage connected social accounts.' },
      { icon: HardDrive, title: 'Storage Monitor', desc: 'Visual storage usage charts, quota tracking, and warnings when approaching limits.' },
      { icon: Trash2, title: 'Trash & Recovery', desc: 'Deleted files go to Trash. Restore within the retention period or permanently delete.' },
      { icon: Bell, title: 'Notifications', desc: 'In-app notifications for uploads, shares, invitations, security events, and storage warnings.' },
    ],
  },
  {
    category: 'Cloud Infrastructure',
    color: 'from-cyan-500 to-blue-600',
    features: [
      { icon: Cloud, title: 'Private Object Storage', desc: 'Files stored in private S3-compatible storage. No direct public URL access.' },
      { icon: Archive, title: 'File Versioning', desc: 'Retain previous file versions where supported. View version history and restore older versions.' },
      { icon: HardDrive, title: 'Storage Quotas', desc: 'Configurable storage limits per account. Quota enforcement on every upload operation.' },
      { icon: RefreshCw, title: 'Multipart Uploads', desc: 'Large files use multipart or resumable uploads for reliability and performance.' },
    ],
  },
]

export default function FeaturesPage() {
  return (
    <>
      <section className="bg-gradient-to-b from-primary-50 to-white dark:from-navy-950 dark:to-slate-900 py-20">
        <div className="container-custom text-center max-w-3xl mx-auto space-y-5">
          <div className="badge bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 mx-auto">
            <TranslatedText text="Features" />
          </div>
          <h1 className="heading-xl">
            <TranslatedText text="Everything You Need to Manage Family Files" />
          </h1>
          <p className="text-muted text-lg">
            <TranslatedText text="FamilyVault brings secure storage, media previews, family sharing, and smart organization together in one platform." />
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/register" className="btn-primary">
              <Shield className="h-5 w-5" />
              <TranslatedText text="Get Started Free" />
            </Link>
            <Link href="/how-it-works" className="btn-secondary">
              <TranslatedText text="How It Works" />
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>

      {featureGroups.map(({ category, color, features }) => (
        <section key={category} className="section-padding bg-white dark:bg-slate-900 odd:bg-slate-50 odd:dark:bg-slate-800/50">
          <div className="container-custom">
            <div className="mb-10">
              <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-white text-sm font-semibold bg-gradient-to-r ${color} mb-4`}>
                <TranslatedText text={category} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {features.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="card-hover">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-gradient-to-br ${color} bg-opacity-10`}>
                    <Icon className="h-5 w-5 text-white" />
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white mb-2 text-sm">
                    <TranslatedText text={title} />
                  </h3>
                  <p className="text-xs text-muted leading-relaxed">
                    <TranslatedText text={desc} />
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}

      <section className="section-padding bg-gradient-to-r from-primary-600 to-navy-700">
        <div className="container-custom text-center space-y-6">
          <h2 className="text-3xl font-bold text-white">
            <TranslatedText text="Ready to Get Started?" />
          </h2>
          <p className="text-primary-100">
            <TranslatedText text="Create your account and start organizing your family&apos;s digital world today." />
          </p>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-white text-primary-700 font-bold rounded-xl hover:bg-primary-50 transition-all shadow-lg"
          >
            <Shield className="h-5 w-5" />
            <TranslatedText text="Create Your Account" />
          </Link>
        </div>
      </section>
    </>
  )
}
