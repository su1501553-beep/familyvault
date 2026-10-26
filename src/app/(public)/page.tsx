import Link from 'next/link'
import Image from 'next/image'
import {
  Shield, Upload, Users, Image as ImageIcon, Music, FileText,
  Search, HardDrive, Trash2, Lock, ChevronRight, Check,
  Globe, Send, MessageCircle, Phone, Mail, ArrowRight,
  FolderOpen, Video, Archive, FileSpreadsheet, Presentation,
  Star, Cloud, RefreshCw, Eye
} from 'lucide-react'

const features = [
  {
    icon: Shield,
    title: 'Secure File Storage',
    description: 'Store permitted documents and media in private, authenticated storage. Only you can access your files.',
    color: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400',
  },
  {
    icon: Upload,
    title: 'Easy Uploads',
    description: 'Upload one or multiple files using a file picker or drag-and-drop interface with progress tracking.',
    color: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400',
  },
  {
    icon: Users,
    title: 'Family Sharing',
    description: 'Invite family members and share selected folders with controlled permissions — viewer, contributor, or manager.',
    color: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
  },
  {
    icon: ImageIcon,
    title: 'Photo & Video Library',
    description: 'Browse photos with thumbnails, full-size viewer, and navigation. Play supported videos directly in the browser.',
    color: 'bg-pink-50 dark:bg-pink-900/20 text-pink-600 dark:text-pink-400',
  },
  {
    icon: Music,
    title: 'Music & Audio',
    description: 'Organize audio files and play supported media directly in the browser with track info and controls.',
    color: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400',
  },
  {
    icon: FileText,
    title: 'Document Management',
    description: 'Store PDFs and other supported document formats with preview support and easy download.',
    color: 'bg-cyan-50 dark:bg-cyan-900/20 text-cyan-600 dark:text-cyan-400',
  },
  {
    icon: Search,
    title: 'Smart Search',
    description: 'Find files using names, categories, dates, and other available metadata with instant results.',
    color: 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400',
  },
  {
    icon: HardDrive,
    title: 'Storage Monitoring',
    description: 'Track your storage usage and available capacity with visual charts and clear indicators.',
    color: 'bg-slate-50 dark:bg-slate-700/50 text-slate-600 dark:text-slate-400',
  },
  {
    icon: Trash2,
    title: 'Trash & Recovery',
    description: 'Restore eligible deleted files within the configured retention period. Permanent deletion requires confirmation.',
    color: 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400',
  },
]

const fileCategories = [
  { icon: FileText, label: 'Documents', ext: '.doc .docx .txt', color: 'text-blue-600 dark:text-blue-400' },
  { icon: FileText, label: 'PDFs', ext: '.pdf', color: 'text-red-600 dark:text-red-400' },
  { icon: ImageIcon, label: 'Images', ext: '.jpg .png .gif .webp', color: 'text-green-600 dark:text-green-400' },
  { icon: Video, label: 'Videos', ext: '.mp4 .mov .avi', color: 'text-purple-600 dark:text-purple-400' },
  { icon: Music, label: 'Music & Audio', ext: '.mp3 .wav .flac', color: 'text-orange-600 dark:text-orange-400' },
  { icon: Archive, label: 'Archives', ext: '.zip .tar .gz', color: 'text-yellow-600 dark:text-yellow-400' },
  { icon: FileSpreadsheet, label: 'Spreadsheets', ext: '.xls .xlsx .csv', color: 'text-teal-600 dark:text-teal-400' },
  { icon: Presentation, label: 'Presentations', ext: '.ppt .pptx', color: 'text-pink-600 dark:text-pink-400' },
  { icon: FolderOpen, label: 'Other Files', ext: 'and more...', color: 'text-slate-600 dark:text-slate-400' },
]

const steps = [
  {
    number: '01',
    title: 'Create Your Account',
    description: 'Register with your email address, verify it, and set a secure password. Your personal storage space is ready immediately.',
    icon: Shield,
  },
  {
    number: '02',
    title: 'Upload & Organize',
    description: 'Upload files using drag-and-drop or the file picker. Create folders, move files, and organize your digital life.',
    icon: Upload,
  },
  {
    number: '03',
    title: 'Access & Share',
    description: 'Access your files privately from any supported device. Share selected folders with authorized family members.',
    icon: Users,
  },
]

const securityFeatures = [
  'Private storage by default — your files are not public',
  'Authenticated access required for all file operations',
  'Server-side permission checks on every request',
  'Secure password recovery with time-limited tokens',
  'Controlled sharing permissions per folder',
  'Authorized, short-lived download links',
  'Configurable storage quotas per account',
  'Account and session management tools',
]

const faqs = [
  {
    q: 'What is FamilyVault?',
    a: 'FamilyVault is a digital storage platform designed to help individuals and families manage their important documents, photos, videos, music, and other digital files in one organized place.',
  },
  {
    q: 'How do I create an account?',
    a: 'Click "Get Started Free" on the home page, fill in your name, email, and password, then verify your email address. Your storage space will be ready immediately.',
  },
  {
    q: 'Can I upload videos and large files?',
    a: 'Yes. FamilyVault supports video uploads. File size limits and supported formats depend on the configured storage policy. Large files use multipart uploads for reliability.',
  },
  {
    q: 'Can I access files from my phone?',
    a: 'Yes. FamilyVault is fully responsive and works on Android phones, iPhones, tablets, laptops, and desktop computers through any supported browser.',
  },
  {
    q: 'Can I share files with family members?',
    a: 'Yes. You can invite family members by email, create a family group, and share selected folders with configurable permissions (viewer, contributor, or folder manager).',
  },
  {
    q: 'Are my files private by default?',
    a: 'Yes. All uploaded files are private by default. They are only visible to you unless you explicitly share them with authorized family members.',
  },
  {
    q: 'How much storage is available?',
    a: 'Storage capacity depends on the configured account quota. Your dashboard shows current usage and available storage at all times.',
  },
  {
    q: 'What happens when I delete a file?',
    a: 'Deleted files are moved to Trash. You can restore them within the configured retention period. Permanent deletion requires confirmation and removes the file completely.',
  },
  {
    q: 'How can I reset my password?',
    a: 'Click "Forgot Password" on the sign-in page, enter your email address, and follow the secure reset link sent to your inbox. Reset links are single-use and time-limited.',
  },
  {
    q: 'How do I contact the developer?',
    a: 'You can reach Mandela Gewado via email at mgewado@gmail.com, Telegram at t.me/mande96, WhatsApp at +251 989 934 325, or through the Contact page on this website.',
  },
  {
    q: 'Can I download my stored files?',
    a: 'Yes. You can download individual files or multiple files as a ZIP archive. Downloads use secure, authorized links that expire after a short period.',
  },
  {
    q: 'What happens if storage reaches its limit?',
    a: 'When your storage quota is reached, new uploads are blocked and you receive a notification. You can free space by deleting or permanently removing files from Trash.',
  },
]

export default function HomePage() {
  return (
    <>
      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary-50 via-white to-white dark:from-navy-950 dark:via-slate-900 dark:to-slate-900 pt-16 pb-24">
        <div className="absolute inset-0 bg-grid opacity-40 dark:opacity-20" />
        <div className="container-custom relative z-10">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
            {/* Text */}
            <div className="flex-1 text-center lg:text-left space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full text-sm font-medium">
                <Cloud className="h-4 w-4" />
                <span>Secure Family Cloud Storage</span>
              </div>
              <h1 className="heading-xl">
                Your Family's Digital Memories,{' '}
                <span className="text-gradient">Safely in One Place.</span>
              </h1>
              <p className="text-lg md:text-xl text-muted max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                FamilyVault helps you organize, store, and access your important family documents,
                photographs, videos, music, and other digital files in one convenient place. Keep
                personal files private, share selected folders with family members, and manage your
                digital memories from any supported device.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                <Link href="/register" className="btn-primary text-base py-3.5 px-7">
                  <Shield className="h-5 w-5" />
                  Get Started Free
                </Link>
                <Link href="/features" className="btn-secondary text-base py-3.5 px-7">
                  Explore Features
                  <ChevronRight className="h-5 w-5" />
                </Link>
              </div>
              <div className="flex items-center gap-6 justify-center lg:justify-start text-sm text-muted">
                {['No credit card required', 'Private by default', 'Access from any device'].map((item) => (
                  <div key={item} className="flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-green-500 flex-shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
            {/* Dashboard Preview */}
            <div className="flex-1 w-full max-w-2xl">
              <div className="relative">
                <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-700 overflow-hidden">
                  {/* Browser Bar */}
                  <div className="flex items-center gap-2 px-4 py-3 bg-slate-50 dark:bg-slate-900 border-b border-gray-100 dark:border-slate-700">
                    <div className="flex gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-red-400" />
                      <div className="w-3 h-3 rounded-full bg-yellow-400" />
                      <div className="w-3 h-3 rounded-full bg-green-400" />
                    </div>
                    <div className="flex-1 mx-3 bg-white dark:bg-slate-700 rounded-md px-3 py-1 text-xs text-slate-500 dark:text-slate-400 font-mono">
                      familyvault.app/dashboard
                    </div>
                  </div>
                  {/* Dashboard Content */}
                  <div className="p-4 space-y-4">
                    {/* Header Row */}
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white text-sm">Welcome back, Family!</p>
                        <p className="text-xs text-slate-500">Here's your storage overview</p>
                      </div>
                      <div className="flex items-center gap-2 bg-primary-600 text-white text-xs px-3 py-1.5 rounded-lg font-medium">
                        <Upload className="h-3.5 w-3.5" />
                        Upload
                      </div>
                    </div>
                    {/* Stats Row */}
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: 'Files', value: '248', icon: FileText, color: 'text-blue-500' },
                        { label: 'Folders', value: '18', icon: FolderOpen, color: 'text-purple-500' },
                        { label: 'Shared', value: '12', icon: Users, color: 'text-green-500' },
                      ].map(({ label, value, icon: Icon, color }) => (
                        <div key={label} className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3 text-center">
                          <Icon className={`h-4 w-4 mx-auto mb-1 ${color}`} />
                          <p className="text-lg font-bold text-slate-900 dark:text-white">{value}</p>
                          <p className="text-xs text-slate-500">{label}</p>
                        </div>
                      ))}
                    </div>
                    {/* Storage Bar */}
                    <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3">
                      <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-2">
                        <span className="font-medium">Storage Used</span>
                        <span>3.4 GB / 15 GB</span>
                      </div>
                      <div className="h-2 bg-slate-200 dark:bg-slate-600 rounded-full overflow-hidden">
                        <div className="h-full w-[23%] bg-gradient-to-r from-primary-500 to-primary-600 rounded-full" />
                      </div>
                      <p className="text-xs text-slate-500 mt-1">11.6 GB available</p>
                    </div>
                    {/* Recent Files */}
                    <div>
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Recent Files</p>
                      <div className="space-y-1.5">
                        {[
                          { name: 'Family_Photos_2024.zip', size: '245 MB', type: 'archive', color: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400' },
                          { name: 'Vacation_Video.mp4', size: '1.2 GB', type: 'video', color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400' },
                          { name: 'Birth_Certificate.pdf', size: '2.1 MB', type: 'pdf', color: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' },
                        ].map(({ name, size, type, color }) => (
                          <div key={name} className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                            <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 ${color}`}>
                              {type === 'archive' ? '📦' : type === 'video' ? '🎬' : '📄'}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">{name}</p>
                              <p className="text-xs text-slate-400">{size}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                {/* Floating badges */}
                <div className="absolute -top-3 -right-3 bg-green-500 text-white text-xs font-semibold px-3 py-1.5 rounded-full shadow-lg">
                  ✓ Files Secured
                </div>
                <div className="absolute -bottom-3 -left-3 bg-primary-600 text-white text-xs font-semibold px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  Family Sharing Active
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── What is FamilyVault ── */}
      <section className="section-padding bg-white dark:bg-slate-900">
        <div className="container-custom">
          <div className="flex flex-col lg:flex-row items-center gap-12">
            <div className="flex-1 space-y-5">
              <div className="badge bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300">
                About FamilyVault
              </div>
              <h2 className="heading-lg">What is FamilyVault?</h2>
              <p className="text-muted leading-relaxed">
                FamilyVault is a digital storage platform designed to make managing family files
                easier. It gives every user a private, organized space for their important digital
                content — and tools for sharing selected items with trusted family members.
              </p>
              <ul className="space-y-3">
                {[
                  'Store important personal and family documents',
                  'Preserve photos, videos, and memories',
                  'Organize music and audio recordings',
                  'Create folders for family members and events',
                  'Access files from any supported device',
                  'Share selected files with authorized family members',
                  'Monitor your storage usage',
                  'Recover deleted files within the retention period',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
                    <Check className="h-4 w-4 text-primary-500 mt-0.5 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="text-sm text-slate-500 dark:text-slate-400 bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-100 dark:border-blue-800">
                <Lock className="h-4 w-4 text-blue-500 inline mr-1.5" />
                Personal files remain <strong>private by default</strong>. They are only visible to
                others when you explicitly share them or grant access through an authorized family permission.
              </p>
            </div>
            <div className="flex-1 grid grid-cols-2 gap-4">
              {[
                { icon: Cloud, label: 'Cloud Storage', desc: 'Private & secure', color: 'bg-blue-500' },
                { icon: Users, label: 'Family Groups', desc: 'Share selectively', color: 'bg-purple-500' },
                { icon: Shield, label: 'Privacy First', desc: 'You control access', color: 'bg-green-500' },
                { icon: RefreshCw, label: 'File Recovery', desc: 'Restore deleted files', color: 'bg-orange-500' },
              ].map(({ icon: Icon, label, desc, color }) => (
                <div key={label} className="card-hover text-center p-5">
                  <div className={`w-12 h-12 ${color} rounded-2xl flex items-center justify-center mx-auto mb-3`}>
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                  <p className="font-semibold text-slate-900 dark:text-white text-sm">{label}</p>
                  <p className="text-xs text-muted mt-1">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="section-padding bg-slate-50 dark:bg-slate-800/50" id="features">
        <div className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="badge bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 mb-4">
              Features
            </div>
            <h2 className="heading-lg mb-4">Everything Your Family Needs</h2>
            <p className="text-muted">
              FamilyVault brings all your digital file management needs into one organized, accessible platform.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map(({ icon: Icon, title, description, color }) => (
              <div key={title} className="card-hover group">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${color}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white mb-2">{title}</h3>
                <p className="text-sm text-muted leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-10">
            <Link href="/features" className="btn-outline inline-flex">
              View All Features
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── File Categories ── */}
      <section className="section-padding bg-white dark:bg-slate-900">
        <div className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="heading-lg mb-4">Supported File Categories</h2>
            <p className="text-muted">
              Store a wide range of file types. Supported formats and maximum file sizes depend on the configured storage policy.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {fileCategories.map(({ icon: Icon, label, ext, color }) => (
              <div key={label} className="card-hover text-center p-4 group">
                <Icon className={`h-8 w-8 mx-auto mb-2 ${color}`} />
                <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm mb-1">{label}</p>
                <p className="text-xs text-muted">{ext}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section className="section-padding bg-gradient-to-b from-primary-50 to-white dark:from-navy-950 dark:to-slate-900" id="how-it-works">
        <div className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="badge bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 mb-4">
              How It Works
            </div>
            <h2 className="heading-lg mb-4">Get Started in Three Steps</h2>
            <p className="text-muted">
              FamilyVault is designed to be straightforward. From registration to file sharing, it takes just a few minutes.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {/* Connecting line */}
            <div className="hidden md:block absolute top-16 left-1/6 right-1/6 h-0.5 bg-gradient-to-r from-primary-200 via-primary-400 to-primary-200 dark:from-primary-800 dark:via-primary-600 dark:to-primary-800" />
            {steps.map(({ number, title, description, icon: Icon }) => (
              <div key={number} className="relative text-center">
                <div className="w-16 h-16 bg-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-primary-200 dark:shadow-primary-900/50 relative z-10">
                  <Icon className="h-8 w-8 text-white" />
                </div>
                <div className="absolute top-0 right-1/3 md:right-auto md:left-1/2 md:-translate-x-1/2 -translate-y-1 w-6 h-6 bg-primary-100 dark:bg-primary-900 text-primary-600 dark:text-primary-400 rounded-full flex items-center justify-center text-xs font-bold z-20">
                  {number.replace('0', '')}
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">{title}</h3>
                <p className="text-muted leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-12">
            <Link href="/register" className="btn-primary text-base py-3.5 px-8">
              <Shield className="h-5 w-5" />
              Get Started Free
            </Link>
          </div>
        </div>
      </section>

      {/* ── Security ── */}
      <section className="section-padding bg-slate-900 dark:bg-slate-950 text-white" id="security">
        <div className="container-custom">
          <div className="flex flex-col lg:flex-row items-center gap-12">
            <div className="flex-1 space-y-6">
              <div className="badge bg-green-900/50 text-green-400 border border-green-800">
                <Shield className="h-3.5 w-3.5" />
                Privacy & Security
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-white">
                Your Privacy is the Priority
              </h2>
              <p className="text-slate-400 leading-relaxed">
                FamilyVault is built with privacy-first principles. Your files are private by default,
                and every access is authenticated and authorized on the server.
              </p>
              <ul className="space-y-3">
                {securityFeatures.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-slate-300">
                    <div className="w-5 h-5 bg-green-500/20 rounded-full flex items-center justify-center mt-0.5 flex-shrink-0">
                      <Check className="h-3 w-3 text-green-400" />
                    </div>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex-1 grid grid-cols-2 gap-4">
              {[
                { icon: Lock, title: 'Private by Default', desc: 'Files are not publicly accessible', color: 'border-green-800 bg-green-900/20' },
                { icon: Eye, title: 'Authenticated Access', desc: 'Every request is verified', color: 'border-blue-800 bg-blue-900/20' },
                { icon: Shield, title: 'Permission Checks', desc: 'Server-side on every operation', color: 'border-purple-800 bg-purple-900/20' },
                { icon: RefreshCw, title: 'Secure Recovery', desc: 'Time-limited, single-use tokens', color: 'border-orange-800 bg-orange-900/20' },
              ].map(({ icon: Icon, title, desc, color }) => (
                <div key={title} className={`rounded-2xl border p-5 ${color}`}>
                  <Icon className="h-6 w-6 text-white mb-3" />
                  <p className="font-semibold text-white text-sm mb-1">{title}</p>
                  <p className="text-xs text-slate-400">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Dashboard Preview ── */}
      <section className="section-padding bg-white dark:bg-slate-900">
        <div className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="heading-lg mb-4">Your Personal Dashboard</h2>
            <p className="text-muted">
              A clear, organized view of all your files, storage usage, and shared content — available from any device.
            </p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-xl">
            {/* Sidebar + Content layout */}
            <div className="flex">
              {/* Sidebar */}
              <div className="hidden md:flex flex-col w-52 bg-slate-900 dark:bg-slate-950 p-4 space-y-1 min-h-96">
                <div className="flex items-center gap-2 px-2 py-1.5 mb-4">
                  <div className="w-6 h-6 rounded-full bg-primary-600 flex items-center justify-center">
                    <Image src="/images/family-logo.webp" alt="FV" width={16} height={16} className="rounded-full" />
                  </div>
                  <span className="text-white text-sm font-semibold">FamilyVault</span>
                </div>
                {[
                  { icon: HardDrive, label: 'Overview', active: true },
                  { icon: FolderOpen, label: 'My Files' },
                  { icon: ImageIcon, label: 'Images' },
                  { icon: Video, label: 'Videos' },
                  { icon: Music, label: 'Music' },
                  { icon: Users, label: 'Family Space' },
                  { icon: Star, label: 'Favorites' },
                  { icon: Trash2, label: 'Trash' },
                ].map(({ icon: Icon, label, active }) => (
                  <div key={label} className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs ${active ? 'bg-primary-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </div>
                ))}
              </div>
              {/* Main Content */}
              <div className="flex-1 p-5 space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 dark:text-white">Dashboard Overview</h3>
                  <button className="btn-primary text-xs py-1.5 px-3">
                    <Upload className="h-3.5 w-3.5" />
                    Upload Files
                  </button>
                </div>
                {/* Stats */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'Total Files', value: '248', icon: FileText, color: 'text-blue-500 bg-blue-50 dark:bg-blue-900/30' },
                    { label: 'Folders', value: '18', icon: FolderOpen, color: 'text-purple-500 bg-purple-50 dark:bg-purple-900/30' },
                    { label: 'Shared', value: '12', icon: Users, color: 'text-green-500 bg-green-50 dark:bg-green-900/30' },
                    { label: 'Favorites', value: '34', icon: Star, color: 'text-yellow-500 bg-yellow-50 dark:bg-yellow-900/30' },
                  ].map(({ label, value, icon: Icon, color }) => (
                    <div key={label} className="bg-white dark:bg-slate-700/50 rounded-xl p-4 border border-slate-100 dark:border-slate-600">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${color}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <p className="text-xl font-bold text-slate-900 dark:text-white">{value}</p>
                      <p className="text-xs text-muted">{label}</p>
                    </div>
                  ))}
                </div>
                {/* Storage */}
                <div className="bg-white dark:bg-slate-700/50 rounded-xl p-4 border border-slate-100 dark:border-slate-600">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">Storage Usage</p>
                    <span className="text-xs text-muted">3.4 GB of 15 GB used</span>
                  </div>
                  <div className="h-3 bg-slate-100 dark:bg-slate-600 rounded-full overflow-hidden">
                    <div className="h-full w-[23%] bg-gradient-to-r from-primary-500 to-primary-600 rounded-full" />
                  </div>
                  <div className="flex justify-between mt-2 text-xs text-muted">
                    <span>3.4 GB used</span>
                    <span className="text-green-500 font-medium">11.6 GB free</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="section-padding bg-slate-50 dark:bg-slate-800/50" id="faq">
        <div className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="heading-lg mb-4">Frequently Asked Questions</h2>
            <p className="text-muted">Answers to common questions about FamilyVault.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-5xl mx-auto">
            {faqs.map(({ q, a }) => (
              <div key={q} className="card">
                <h3 className="font-semibold text-slate-900 dark:text-white mb-2 text-sm">{q}</h3>
                <p className="text-sm text-muted leading-relaxed">{a}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-10">
            <Link href="/faq" className="btn-outline inline-flex">
              View All FAQs
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Meet the Developer ── */}
      <section className="section-padding bg-white dark:bg-slate-900" id="developer">
        <div className="container-custom">
          <div className="max-w-4xl mx-auto">
            <div className="card shadow-lg border-primary-100 dark:border-primary-900/30">
              <div className="flex flex-col md:flex-row gap-8 items-center">
                {/* Avatar */}
                <div className="flex-shrink-0 text-center">
                  <div className="w-28 h-28 bg-gradient-to-br from-primary-400 to-navy-600 rounded-full flex items-center justify-center mx-auto mb-3 shadow-lg">
                    <span className="text-4xl font-bold text-white">MG</span>
                  </div>
                  <div className="badge bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-xs">
                    Creator
                  </div>
                </div>
                {/* Info */}
                <div className="flex-1 text-center md:text-left space-y-4">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Meet the Developer</h2>
                    <p className="text-lg font-semibold text-primary-600 dark:text-primary-400 mt-1">Mandela Gewado</p>
                    <p className="text-sm text-muted">Full-Stack Developer & Creator of FamilyVault</p>
                  </div>
                  <p className="text-muted leading-relaxed text-sm">
                    FamilyVault is a digital storage project developed by Mandela Gewado to make storing,
                    organizing, and sharing important family files easier and more accessible. The platform
                    brings documents, photographs, videos, music, and other digital resources together in
                    one organized environment, with a focus on usability, privacy, and reliable file management.
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                    <a
                      href="https://mande25.site.je"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary text-sm py-2 px-4"
                    >
                      <Globe className="h-4 w-4" />
                      Visit Website
                    </a>
                    <a
                      href="mailto:mgewado@gmail.com"
                      className="btn-secondary text-sm py-2 px-4"
                    >
                      <Mail className="h-4 w-4" />
                      Email
                    </a>
                    <a
                      href="https://t.me/mande96"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-xl transition-all text-sm"
                    >
                      <Send className="h-4 w-4" />
                      Telegram
                    </a>
                    <a
                      href="https://wa.me/251989934325"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-xl transition-all text-sm"
                    >
                      <MessageCircle className="h-4 w-4" />
                      WhatsApp
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="section-padding bg-gradient-to-r from-primary-600 to-navy-700">
        <div className="container-custom text-center space-y-6">
          <h2 className="text-3xl md:text-4xl font-bold text-white">
            Ready to Organize Your Family's Digital World?
          </h2>
          <p className="text-primary-100 text-lg max-w-2xl mx-auto">
            Join FamilyVault today and keep your documents, photos, videos, and memories
            in one safe, organized place.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white text-primary-700 font-bold rounded-xl hover:bg-primary-50 transition-all shadow-lg text-base"
            >
              <Shield className="h-5 w-5" />
              Create Your Account
            </Link>
            <Link
              href="/about"
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl transition-all border border-white/20 text-base"
            >
              Learn More
              <ChevronRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
