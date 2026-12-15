
import Link from 'next/link'
import Image from 'next/image'
import {
  Shield,
  Upload,
  Users,
  Image as ImageIcon,
  Music,
  FileText,
  Search,
  HardDrive,
  Trash2,
  Lock,
  ChevronRight,
  Check,
  Globe,
  Send,
  MessageCircle,
  Mail,
  ArrowRight,
  FolderOpen,
  Video,
  Archive,
  FileSpreadsheet,
  Presentation,
  Star,
  Cloud,
  RefreshCw,
  Eye,
  BookOpen,
  Settings,
  Link2,
  HelpCircle,
  Download,
  Smartphone,
  UserPlus,
} from 'lucide-react'
import {
  Reveal,
  Floating,
} from '@/components/animations/Reveal'
import TranslatedText from '@/components/providers/TranslatedText'
const features = [
  {
    icon: Shield,
    title: 'Secure File Storage',
    description: 'Keep your documents and media in private, authenticated storage. Your files are private by default, and you control who can access shared content.',
    color: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400',
  },
  {
    icon: Upload,
    title: 'Easy Uploads',
    description: 'Upload files using the file picker or drag-and-drop interface and monitor upload progress.',
    color: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400',
  },
  {
    icon: Users,
    title: 'Family Sharing',
    description: 'Share selected folders with authorized family members using available access permissions.',
    color: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
  },
  {
    icon: ImageIcon,
    title: 'Photo & Video Library',
    description: 'Keep photos and videos organized. Preview supported images and play supported video formats in your browser.',
    color: 'bg-pink-50 dark:bg-pink-900/20 text-pink-600 dark:text-pink-400',
  },
  {
    icon: Music,
    title: 'Music & Audio',
    description: 'Organize audio files and play supported media directly in the browser.',
    color: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400',
  },
  {
    icon: FileText,
    title: 'Document Management',
    description: 'Store PDFs and other supported documents with preview and download options where available.',
    color: 'bg-cyan-50 dark:bg-cyan-900/20 text-cyan-600 dark:text-cyan-400',
  },
  {
    icon: Search,
    title: 'Smart Search',
    description: 'Find files by searching their names and using available file information.',
    color: 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400',
  },
  {
    icon: HardDrive,
    title: 'Storage Monitoring',
    description: 'Check your storage usage and available capacity from your dashboard.',
    color: 'bg-slate-50 dark:bg-slate-700/50 text-slate-600 dark:text-slate-400',
  },
  {
    icon: Trash2,
    title: 'Trash & Recovery',
    description: 'Manage deleted files and restore eligible items within the configured retention period.',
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
    description: 'Register with your name, email address, and password. Verify your email address and sign in to your personal FamilyVault dashboard.',
    icon: Shield,
  },
  {
    number: '02',
    title: 'Choose Your Storage',
    description: 'Google Drive is the recommended default. Connect your Google account to use it, or choose Supabase Storage as an alternative in Settings.',
    icon: Cloud,
  },
  {
    number: '03',
    title: 'Upload & Organize',
    description: 'Upload your photos, videos, documents, and other supported files. Create folders to keep everything organized.',
    icon: Upload,
  },
]

const userGuideSteps = [
  {
    number: '01',
    icon: UserPlus,
    title: 'Register and Sign In',
    description: 'Create your FamilyVault account, verify your email address, and sign in. Your personal dashboard is where you manage your files and account.',
    tip: 'Use an email address you can access because you may need it for verification and password recovery.',
  },
  {
    number: '02',
    icon: Settings,
    title: 'Set Up Your Storage',
    description: 'Open Settings and check your selected storage provider. Google Drive is recommended for new users. Connect your Google account when prompted. You can also select Supabase Storage.',
    tip: 'You do not need to connect Google Drive during registration. Connect it when you choose Google Drive for your uploads.',
  },
  {
    number: '03',
    icon: Upload,
    title: 'Upload Your First Files',
    description: 'Open My Files, choose Upload, and select the files you want to store. Follow the upload progress and wait for the upload to finish.',
    tip: 'The current upload limit is 50 MB per file. Check the application for supported formats and upload restrictions.',
  },
  {
    number: '04',
    icon: FolderOpen,
    title: 'Organize and Manage Files',
    description: 'Create folders, browse file categories, search for files, mark important items as favorites, and download files when needed.',
    tip: 'Use meaningful folder names so your documents, photos, and other content are easier to find later.',
  },
  {
    number: '05',
    icon: Users,
    title: 'Share with Family',
    description: 'Use the available family-sharing features to give authorized family members access to selected folders. Review permissions before sharing.',
    tip: 'Only share content with people you trust. Your personal files remain private unless you grant access.',
  },
]

const securityFeatures = [
  'Private storage by default — files are not publicly accessible',
  'Authenticated access required for file operations',
  'Server-side permission checks',
  'Secure password recovery with time-limited tokens',
  'Controlled sharing permissions',
  'Authorized, short-lived download links',
  'Storage quota monitoring',
  'Account and session management tools',
]

const faqs = [
  {
    q: 'What is FamilyVault?',
    a: 'FamilyVault is a digital storage platform designed to help individuals and families manage documents, photos, videos, music, and other digital files in one organized place.',
  },
  {
    q: 'How do I create an account?',
    a: 'Click Get Started Free, enter your name, email address, and password, and follow the email verification instructions. Then sign in to your dashboard.',
  },
  {
    q: 'Which storage provider should I choose?',
    a: 'Google Drive is the recommended default provider for new users. Supabase Storage is also available as an alternative.',
  },
  {
    q: 'Do I need to connect Google Drive during registration?',
    a: 'No. You can register first. Connect your Google account when you select Google Drive as your storage provider or when the application asks you to connect it.',
  },
  {
    q: 'Can I use FamilyVault without Google Drive?',
    a: 'Yes. You can choose Supabase Storage as an alternative in your storage settings.',
  },
  {
    q: 'Can I change my storage provider later?',
    a: 'Yes. You can change your selected provider in Settings. The change applies to future uploads. Existing files remain in the storage provider where they were originally saved.',
  },
  {
    q: 'Where are my files stored?',
    a: 'Files are stored using the provider selected for the upload. Google Drive uploads are stored in your connected Google Drive account. Supabase uploads use the configured Supabase Storage service.',
  },
  {
    q: 'Are my files private?',
    a: 'Files are private by default. Other users can access shared content only when they have been granted the appropriate access through FamilyVault.',
  },
  {
    q: 'Can I upload videos and large files?',
    a: 'FamilyVault supports uploads of permitted file types. The current upload limit is 50 MB per file. Check the upload interface for any additional restrictions.',
  },
  {
    q: 'Can I access FamilyVault from my phone?',
    a: 'Yes. FamilyVault is designed to work on supported mobile phones, tablets, laptops, and desktop computers through a web browser.',
  },
  {
    q: 'How do I organize my files?',
    a: 'Open My Files to browse your content. You can use folders, categories, search, and favorites to organize and find files.',
  },
  {
    q: 'Can I share files with family members?',
    a: 'Yes. FamilyVault provides sharing features for selected folders and authorized family members. Available permissions depend on the sharing options provided in your account.',
  },
  {
    q: 'What happens when I delete a file?',
    a: 'Deleted files can be managed through Trash. Eligible files may be restored within the configured retention period. Permanent deletion cannot be undone.',
  },
  {
    q: 'How much storage do I have?',
    a: 'Your storage quota depends on the account configuration. Check the dashboard or storage settings to see your current usage and available capacity.',
  },
  {
    q: 'Can I download my files?',
    a: 'Yes. You can download individual files and use available multi-file download options. Downloads require authorization.',
  },
  {
    q: 'What if an upload fails?',
    a: 'Check your internet connection, available storage, file size, and selected storage provider. If you use Google Drive, confirm that your Google account is connected. Try again and contact support if the problem continues.',
  },
  {
    q: 'How can I reset my password?',
    a: 'Choose Forgot Password on the sign-in page, enter your registered email address, and follow the password reset instructions sent to your inbox.',
  },
  {
    q: 'How can I get help?',
    a: 'If you are signed in, visit Help & Support from your dashboard. You can also contact the developer using the contact details on this page.',
  },
]

const helpfulTips = [
  {
    icon: Lock,
    title: 'Your files start private',
    description: 'Files are private by default. You decide when to share content and who should have access.',
  },
  {
    icon: Cloud,
    title: 'Two storage options',
    description: 'Google Drive is recommended. Supabase Storage is available as an alternative.',
  },
  {
    icon: RefreshCw,
    title: 'Changing providers',
    description: 'A provider change affects future uploads only. Existing files stay in their original storage location.',
  },
  {
    icon: Users,
    title: 'Share carefully',
    description: 'Review the selected folder and permissions before granting another person access.',
  },
  {
    icon: Trash2,
    title: 'Manage deleted files',
    description: 'Use Trash to review deleted files. Restoration is available only for eligible items within the retention period.',
  },
  {
    icon: HardDrive,
    title: 'Keep an eye on storage',
    description: 'Check your dashboard regularly so you know how much storage is available for new uploads.',
  },
]

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary-50 via-white to-white dark:from-navy-950 dark:via-slate-900 dark:to-slate-900 pt-16 pb-24">
        <div className="absolute inset-0 bg-grid opacity-40 dark:opacity-20" />

        <div className="container-custom relative z-10">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
            <Reveal className="flex-1 text-center lg:text-left space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full text-sm font-medium">
                <Cloud className="h-4 w-4" />
               <span><TranslatedText text="Secure Family Cloud Storage" /></span>
              </div>

              <h1 className="heading-xl">
               <TranslatedText text="Your Family's Digital Memories," />{' '}
                <span className="text-gradient">
  <TranslatedText text="Safely in One Place." />
</span>
              </h1>

              <p className="text-lg md:text-xl text-muted max-w-2xl mx-auto lg:mx-0 leading-relaxed">
             <TranslatedText text="FamilyVault helps you organize, store, and access your important family documents,photos, videos, music, and other digital files. Keep personal private,share selected folders with family members, and manage your digital memories from supported devices." />
              </p>

              <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                <Link href="/register" className="btn-primary text-base py-3.5 px-7">
                  <Shield className="h-5 w-5" />
                 <TranslatedText text="Get Started Free" />
                </Link>

                <Link href="#user-guide" className="btn-secondary text-base py-3.5 px-7">
                  <BookOpen className="h-5 w-5" />
                  <TranslatedText text="Learn How to Use It" />
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-6 justify-center lg:justify-start text-sm text-muted">
{['Private by default', 'Two storage options', 'Access from supported devices'].map((item) => (
  <div key={item} className="flex items-center gap-1.5">
    <Check className="h-4 w-4 text-green-500 flex-shrink-0" />
   <span>
  <TranslatedText text={item} />
</span>
  </div>
))}
              </div>
            </Reveal>

            {/* Illustrative dashboard preview */}
            <Reveal className="flex-1 w-full max-w-2xl" delay={0.2}>
              <Floating>
                <div className="relative">
                  <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-700 overflow-hidden">
                    <div className="flex items-center gap-2 px-4 py-3 bg-slate-50 dark:bg-slate-900 border-b border-gray-100 dark:border-slate-700">
                      <div className="flex gap-1.5">
                        <div className="w-3 h-3 rounded-full bg-red-400" />
                        <div className="w-3 h-3 rounded-full bg-yellow-400" />
                        <div className="w-3 h-3 rounded-full bg-green-400" />
                      </div>
                      <div className="flex-1 mx-3 bg-white dark:bg-slate-700 rounded-md px-3 py-1 text-xs text-slate-500 dark:text-slate-400 font-mono">
                        <TranslatedText text="familyvault.app/dashboard" />
                      </div>
                    </div>

                    <div className="p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white text-sm">
                            <TranslatedText text="Welcome to FamilyVault" />
                          </p>
                          <p className="text-xs text-slate-500">
                            <TranslatedText text="Your personal storage overview" />
                          </p>
                        </div>
                        <div className="flex items-center gap-2 bg-primary-600 text-white text-xs px-3 py-1.5 rounded-lg font-medium">
                          <Upload className="h-3.5 w-3.5" />
                          <TranslatedText text="Upload" />
                        </div>
                      </div>

                      <div className="rounded-lg bg-blue-50 dark:bg-blue-900/20 px-3 py-2 text-xs text-blue-700 dark:text-blue-300">
                        <TranslatedText text="Example dashboard preview — your actual files and storage usage will appear here." />
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: 'Files', value: 'Your files', icon: FileText, color: 'text-blue-500' },
                          { label: 'Folders', value: 'Your folders', icon: FolderOpen, color: 'text-purple-500' },
                          { label: 'Shared', value: 'Shared items', icon: Users, color: 'text-green-500' },
                        ].map(({ label, value, icon: Icon, color }) => (
                          <div key={label} className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3 text-center">
                            <Icon className={`h-4 w-4 mx-auto mb-1 ${color}`} />
                            <p className="text-sm font-bold text-slate-900 dark:text-white">
 {value}
</p>
<p className="text-xs text-slate-500">
  <TranslatedText text={label} />
</p>
                          </div>
                        ))}
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3">
                        <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-2">
                          <span className="font-medium">
                            <TranslatedText text="Storage Usage" />
                          </span>
                          <span>
                            <TranslatedText text="Shown in your dashboard" />
                          </span>
                        </div>
                        <div className="h-2 bg-slate-200 dark:bg-slate-600 rounded-full overflow-hidden">
                          <div className="h-full w-1/3 bg-gradient-to-r from-primary-500 to-primary-600 rounded-full" />
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          <TranslatedText text="Monitor your used and available storage" />
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                          <TranslatedText text="Organize Your Content" />
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { label: 'Documents', icon: FileText },
                            { label: 'Photos & Videos', icon: ImageIcon },
                            { label: 'Music & Audio', icon: Music },
                            { label: 'Folders', icon: FolderOpen },
                          ].map(({ label, icon: Icon }) => (
                            <div key={label} className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-700/50 text-xs text-slate-700 dark:text-slate-300">
                              <Icon className="h-4 w-4 text-primary-500" />
                             <TranslatedText text={label} />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="absolute -top-3 -right-3 bg-green-500 text-white text-xs font-semibold px-3 py-1.5 rounded-full shadow-lg">
                    <Check className="h-3 w-3 inline mr-1" />
                    <TranslatedText text="Private by Default" />
                  </div>

                  <div className="absolute -bottom-3 -left-3 bg-primary-600 text-white text-xs font-semibold px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    <TranslatedText text="Optional Family Sharing" />
                  </div>
                </div>
              </Floating>
            </Reveal>
          </div>
        </div>
      </section>

      {/* About FamilyVault */}
      <section className="section-padding bg-white dark:bg-slate-900">
        <div className="container-custom">
          <div className="flex flex-col lg:flex-row items-center gap-12">
            <div className="flex-1 space-y-5">
              <div className="badge bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300">
               <TranslatedText text="About FamilyVault" />
              </div>

             <h2 className="heading-lg">
  <TranslatedText text="What is FamilyVault?" />
</h2>

          <TranslatedText text="FamilyVault is a digital storage platform designed to make managing personal and family files easier. It gives users an organized space for important digital content and tools for sharing selected items with trusted family members." />

              <ul className="space-y-3">
                {[
                  'Store important personal and family documents',
                  'Preserve photos, videos, and memories',
                  'Organize music and audio recordings',
                  'Create folders for family members and events',
                  'Access files from supported devices',
                  'Share selected files with authorized family members',
                  'Monitor your storage usage',
                  'Manage deleted files through Trash',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
                    <Check className="h-4 w-4 text-primary-500 mt-0.5 flex-shrink-0" />
                   <TranslatedText text={item} />
                  </li>
                ))}
              </ul>

              <p className="text-sm text-slate-500 dark:text-slate-400 bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-100 dark:border-blue-800">
                <Lock className="h-4 w-4 text-blue-500 inline mr-1.5" />
                <TranslatedText text="Your personal files remain" />{' '}
<strong>
  <TranslatedText text="private by default" />
</strong>
<TranslatedText text=". Other people can access shared content only when you grant them permission." />
              </p>
            </div>

            <div className="flex-1 grid grid-cols-2 gap-4">
              {[
                { icon: Cloud, label: 'Cloud Storage', desc: 'Flexible storage options', color: 'bg-blue-500' },
                { icon: Users, label: 'Family Sharing', desc: 'Share selectively', color: 'bg-purple-500' },
                { icon: Shield, label: 'Privacy First', desc: 'You control access', color: 'bg-green-500' },
                { icon: RefreshCw, label: 'File Recovery', desc: 'Restore eligible files', color: 'bg-orange-500' },
              ].map(({ icon: Icon, label, desc, color }, index) => (
<Reveal key={label} delay={index * 0.08} hover className="card-hover text-center p-5">
  <div className={`w-12 h-12 ${color} rounded-2xl flex items-center justify-center mx-auto mb-3`}>
    <Icon className="h-6 w-6 text-white" />
  </div>

  <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
    <TranslatedText text={label} />
  </h3>

  <p className="text-sm text-slate-500 dark:text-slate-400">
    <TranslatedText text={desc} />
  </p>
</Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="section-padding bg-slate-50 dark:bg-slate-800/50" id="features">
        <div className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="badge bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 mb-4">
              <TranslatedText text="Features" />
            </div>
            <h2 className="heading-lg mb-4">
              <TranslatedText text="Everything Your Family Needs" />
            </h2>
            <p className="text-muted">
              <TranslatedText text="FamilyVault brings your digital file management needs into one organized platform." />
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map(({ icon: Icon, title, description, color }, index) => (
              <Reveal key={title} delay={index * 0.07} hover className="card-hover group">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${color}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white mb-2">
                  <TranslatedText text={title} />
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  <TranslatedText text={description} />
                </p>
              </Reveal>
            ))}
          </div>

          <div className="text-center mt-10">
            <Link href="/features" className="btn-outline inline-flex">
              <TranslatedText text="View All Features" />
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Storage Providers */}
      <section className="section-padding bg-white dark:bg-slate-900" id="storage">
        <div className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="badge bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 mb-4">
              <TranslatedText text="Flexible Storage"/>
            </div>
            <h2 className="heading-lg mb-4">
              <TranslatedText text="Choose Where Your Files Are Stored" />
            </h2>
          <p>
          <TranslatedText text="FamilyVault supports two storage providers for storing your files securely." />
          </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <Reveal className="card-hover border-2 border-primary-200 dark:border-primary-800 relative">
              <div className="absolute top-4 right-4 badge bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300">
                <TranslatedText text="Recommended" />
              </div>
              <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center mb-5">
                <HardDrive className="h-7 w-7 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                <TranslatedText text="Google Drive" />
              </h3>
              <TranslatedText text="Use your connected Google account to store files in your Google Drive. You must authorize FamilyVault to connect before uploading through this provider." />
              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                {[
                  'Recommended for new users',
                  'Files are stored in your connected Google Drive',
                  'Connect your Google account when prompted',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                    <TranslatedText text={item} />
                  </li>
                ))}
              </ul>
            </Reveal>

            <Reveal delay={0.1} className="card-hover">
              <div className="w-14 h-14 rounded-2xl bg-purple-50 dark:bg-purple-900/30 flex items-center justify-center mb-5">
                <Cloud className="h-7 w-7 text-purple-600 dark:text-purple-400" />
              </div>
              <div className="badge bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 mb-3">
                <TranslatedText text="Alternative" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
              <TranslatedText text="Supabase Storage" />
              </h3>
              <p>
                <TranslatedText text="Supabase Storage is an alternative storage option for FamilyVault." />
              </p>
              <p>
              <TranslatedText text="Choose the Supabase Storage option as an alternative when managing your storage preference in FamilyVault." />
              </p>
              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                {[
                  'Available as an alternative provider',
                  'No personal Google Drive connection required',
                  'Uses the configured FamilyVault storage service',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                    <TranslatedText text={item} />
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          <div className="max-w-4xl mx-auto mt-6 rounded-xl border border-blue-100 dark:border-blue-900 bg-blue-50 dark:bg-blue-900/20 p-5">
            <div className="flex items-start gap-3">
              <RefreshCw className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
                <TranslatedText text="Important: Changing your storage provider" />
                </h3>
              <TranslatedText text="Changing your selected provider affects future uploads only. Existing files remain in the provider where they were originally stored. FamilyVault does not automatically move existing files when you change this setting. Your account's storage usage is managed through FamilyVault." />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* File Categories */}
      <section className="section-padding bg-slate-50 dark:bg-slate-800/50">
        <div className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="heading-lg mb-4">
          <TranslatedText text="Supported File Categories" />
          </h2>

<p className="text-muted leading-relaxed">
  <TranslatedText text="FamilyVault supports a range of file categories to help you organize your digital content." />
</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {fileCategories.map(({ icon: Icon, label, ext, color }, index) => (
              <Reveal key={label} delay={index * 0.04} hover className="card-hover text-center p-4 group">
                <Icon className={`h-8 w-8 mx-auto mb-2 ${color}`} />
                <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm mb-1">
                  <TranslatedText text={label} />
                </p>
                <p className="text-xs text-muted">{ext}</p>
              </Reveal>
            ))}
          </div>

          <p className="text-center text-xs text-muted mt-6">
            <TranslatedText text="Current maximum upload size: 50 MB per file." />
          </p>
        </div>
      </section>

      {/* How It Works */}
      <section className="section-padding bg-gradient-to-b from-primary-50 to-white dark:from-navy-950 dark:to-slate-900" id="how-it-works">
        <div className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="badge bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 mb-4">
             <TranslatedText text="How It Works" />
            </div>
            <h2 className="heading-lg mb-4">
              <TranslatedText text="Get Started in Three Steps" />

            </h2>
            <p className="text-muted">
              <TranslatedText text="Create your account, choose a storage provider, and start organizing your files." />
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            <div className="hidden md:block absolute top-16 left-1/6 right-1/6 h-0.5 bg-gradient-to-r from-primary-200 via-primary-400 to-primary-200 dark:from-primary-800 dark:via-primary-600 dark:to-primary-800" />

            {steps.map(({ number, title, description, icon: Icon }, index) => (
              <Reveal key={number} delay={index * 0.12} className="relative text-center">
                <div className="w-16 h-16 bg-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-primary-200 dark:shadow-primary-900/50 relative z-10">
                  <Icon className="h-8 w-8 text-white" />
                </div>
                <div className="absolute top-0 right-1/3 md:right-auto md:left-1/2 md:-translate-x-1/2 -translate-y-1 w-6 h-6 bg-primary-100 dark:bg-primary-900 text-primary-600 dark:text-primary-400 rounded-full flex items-center justify-center text-xs font-bold z-20">
                  {number.replace('0', '')}
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">
                <TranslatedText text={title} />
                </h3>
                <p className="text-muted leading-relaxed">
                  <TranslatedText text={description} />
                </p>
              </Reveal>
            ))}
          </div>

          <div className="text-center mt-12">
            <Link href="/register" className="btn-primary text-base py-3.5 px-8">
              <Shield className="h-5 w-5" />
              <TranslatedText text="Get Started Free" />
            </Link>
          </div>
        </div>
      </section>

      {/* Beginner User Guide */}
      <section className="section-padding bg-white dark:bg-slate-900" id="user-guide">
        <div className="container-custom">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <div className="badge bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 mb-4">
              <TranslatedText text="Beginner&apos;s Guide" />
            </div>
          <h2 className="heading-lg mb-4">
          <TranslatedText text="How to Use FamilyVault" />
          </h2>
<p className="text-muted leading-relaxed">
  <TranslatedText text="New to FamilyVault? Follow these simple steps to set up your account, store your files, organize your content, and share selected folders with family." />
</p>
          </div>

          <div className="max-w-4xl mx-auto space-y-5">
            {userGuideSteps.map(({ number, icon: Icon, title, description, tip }, index) => (
              <Reveal key={number} delay={index * 0.06} className="card-hover">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex items-start gap-3 sm:w-52 flex-shrink-0">
                    <div className="w-12 h-12 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center flex-shrink-0">
                      <Icon className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-primary-600 dark:text-primary-400">
                       <TranslatedText text="STEP" /> {number}
                      </p>
                      <h3 className="font-bold text-slate-900 dark:text-white mt-1">
                        <TranslatedText text={title} />
                      </h3>
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-muted leading-relaxed">
                      <TranslatedText text={description} />
                    </p>
                    <div className="mt-3 rounded-lg bg-slate-50 dark:bg-slate-800 p-3 flex items-start gap-2">
                      <HelpCircle className="h-4 w-4 text-primary-500 mt-0.5 flex-shrink-0" />
  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
  <strong><TranslatedText text="Helpful tip:" /></strong>{' '}
  <TranslatedText text={tip} />
  </p>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          <div className="max-w-4xl mx-auto mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/register" className="btn-primary justify-center">
              <TranslatedText text="Create Your Account" />
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/dashboard/help" className="btn-secondary justify-center">
              <BookOpen className="h-4 w-4" />
              <TranslatedText text="Dashboard Help & Support" />
            </Link>
          </div>
        </div>
      </section>

      {/* Helpful Things to Know */}
      <section className="section-padding bg-slate-50 dark:bg-slate-800/50" id="helpful-tips">
        <div className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="badge bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 mb-4">
              <TranslatedText text="Helpful Information" />
            </div>
            <h2 className="heading-lg mb-4">
            <TranslatedText text="Things to Know Before You Start" />
            </h2>
            <p className="text-muted">
             <TranslatedText text="A few important details can help you use FamilyVault confidently and avoid common confusion." />
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {helpfulTips.map(({ icon: Icon, title, description }, index) => (
              <Reveal key={title} delay={index * 0.06} hover className="card-hover">
                <div className="w-11 h-11 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center mb-4">
                  <Icon className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white mb-2">
                  <TranslatedText text={title} />
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  <TranslatedText text={description} />
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Security */}
      <section className="section-padding bg-slate-900 dark:bg-slate-950 text-white" id="security">
        <div className="container-custom">
          <div className="flex flex-col lg:flex-row items-center gap-12">
            <div className="flex-1 space-y-6">
              <div className="badge bg-green-900/50 text-green-400 border border-green-800">
                <Shield className="h-3.5 w-3.5" />
                <TranslatedText text="Privacy & Security" />
              </div>

              <h2 className="text-3xl md:text-4xl font-bold text-white">
                <TranslatedText text="Your Privacy is the Priority" />
              </h2>

              <p className="text-slate-400 leading-relaxed">
               <TranslatedText text="FamilyVault is built with privacy-first principles. Your files are private by default, and access is checked through authenticated and authorized requests." />
              </p>

              <ul className="space-y-3">
                {securityFeatures.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-slate-300">
                    <div className="w-5 h-5 bg-green-500/20 rounded-full flex items-center justify-center mt-0.5 flex-shrink-0">
                      <Check className="h-3 w-3 text-green-400" />
                    </div>
                    <TranslatedText text={item} />
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex-1 grid grid-cols-2 gap-4">
              {[
                { icon: Lock, title: 'Private by Default', desc: 'Files are not publicly accessible', color: 'border-green-800 bg-green-900/20' },
                { icon: Eye, title: 'Authenticated Access', desc: 'Requests require verification', color: 'border-blue-800 bg-blue-900/20' },
                { icon: Shield, title: 'Permission Checks', desc: 'Access is checked by the server', color: 'border-purple-800 bg-purple-900/20' },
                { icon: RefreshCw, title: 'Secure Recovery', desc: 'Time-limited recovery links', color: 'border-orange-800 bg-orange-900/20' },
              ].map(({ icon: Icon, title, desc, color }, index) => (
                <Reveal key={title} delay={index * 0.08} hover className={`rounded-2xl border p-5 ${color}`}>
                  <Icon className="h-6 w-6 text-white mb-3" />
                  <p className="font-semibold text-white text-sm mb-1">
                    <TranslatedText text={title} />
                  </p>
                  <TranslatedText text={desc} />
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Personal Dashboard Preview */}
      <section className="section-padding bg-white dark:bg-slate-900">
        <div className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="heading-lg mb-4">
              <TranslatedText text="Your Personal Dashboard" />
            </h2>
            <p className="text-muted">
              <TranslatedText text="Manage files, folders, storage usage, favorites, and shared content from one organized dashboard." />
            </p>
          </div>

          <Reveal className="w-full">
            <div className="bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-xl">
              <div className="flex">
                <div className="hidden md:flex flex-col w-52 bg-slate-900 dark:bg-slate-950 p-4 space-y-1 min-h-96">
                  <div className="flex items-center gap-2 px-2 py-1.5 mb-4">
                    <div className="w-6 h-6 rounded-full bg-primary-600 flex items-center justify-center">
                      <Image
                        src="/images/family-logo.webp"
                        alt="FamilyVault"
                        width={16}
                        height={16}
                        className="rounded-full"
                      />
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
                    <div
                      key={label}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs ${
                        active
                          ? 'bg-primary-600 text-white'
                          : 'text-slate-400 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                     <TranslatedText text={label} />
                    </div>
                  ))}
                </div>

                <div className="flex-1 p-5 space-y-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white">
                       <TranslatedText text="Dashboard Overview" />
                      </h3>
                      <p className="text-xs text-muted mt-1">
                        <TranslatedText text="Example layout — actual information comes from your account." />
                      </p>
                    </div>
                    <div className="btn-primary text-xs py-1.5 px-3">
                      <Upload className="h-3.5 w-3.5" />
                      <TranslatedText text="Upload Files" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {[
                      { label: 'Total Files', icon: FileText, color: 'text-blue-500 bg-blue-50 dark:bg-blue-900/30' },
                      { label: 'Folders', icon: FolderOpen, color: 'text-purple-500 bg-purple-50 dark:bg-purple-900/30' },
                      { label: 'Shared', icon: Users, color: 'text-green-500 bg-green-50 dark:bg-green-900/30' },
                      { label: 'Favorites', icon: Star, color: 'text-yellow-500 bg-yellow-50 dark:bg-yellow-900/30' },
                    ].map(({ label, icon: Icon, color }) => (
                      <div key={label} className="bg-white dark:bg-slate-700/50 rounded-xl p-4 border border-slate-100 dark:border-slate-600">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${color}`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          <TranslatedText text={label} />
                        </p>
                        <p className="text-xs text-muted">
                          <TranslatedText text="Your account data" />
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="bg-white dark:bg-slate-700/50 rounded-xl p-4 border border-slate-100 dark:border-slate-600">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        <TranslatedText text="Storage Usage" />
                      </p>
                      <span className="text-xs text-muted">
                        <TranslatedText text="Your current usage" />
                      </span>
                    </div>
                    <div className="h-3 bg-slate-100 dark:bg-slate-600 rounded-full overflow-hidden">
                      <div className="h-full w-1/3 bg-gradient-to-r from-primary-500 to-primary-600 rounded-full" />
                    </div>
                    <div className="flex justify-between mt-2 text-xs text-muted">
                      <span>
                        <TranslatedText text="Used storage" />
                      </span>
                      <span>
                        <TranslatedText text="Available storage" />
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section className="section-padding bg-slate-50 dark:bg-slate-800/50" id="faq">
        <div className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="heading-lg mb-4">
  <TranslatedText text="Frequently Asked Questions" />
</h2>
            <p className="text-muted">
             <TranslatedText text="Find answers to common questions about using FamilyVault." />
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-5xl mx-auto">
            {faqs.map(({ q, a }, index) => (
              <Reveal
                key={q}
                delay={index % 2 === 0 ? 0 : 0.08}
                className="card"
              >
                <h3 className="font-semibold text-slate-900 dark:text-white mb-2 text-sm">
                 <TranslatedText text={q} />
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  <TranslatedText text={a} />
                  </p>
              </Reveal>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-10">
            <Link href="/faq" className="btn-outline inline-flex justify-center">
              <TranslatedText text="View All FAQs" />
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/dashboard/help" className="btn-secondary inline-flex justify-center">
              <BookOpen className="h-4 w-4" />
              <TranslatedText text="Help & Support" />
            </Link>
          </div>
        </div>
      </section>

      {/* Meet the Developer */}
      <section className="section-padding bg-white dark:bg-slate-900" id="developer">
        <div className="container-custom">
          <div className="max-w-4xl mx-auto">
            <Reveal className="w-full" hover>
              <div className="card shadow-lg border-primary-100 dark:border-primary-900/30">
                <div className="flex flex-col md:flex-row gap-8 items-center">
                  <div className="flex-shrink-0 text-center">
                    <div className="w-28 h-28 bg-gradient-to-br from-primary-400 to-navy-600 rounded-full flex items-center justify-center mx-auto mb-3 shadow-lg">
                      <span className="text-4xl font-bold text-white">MG</span>
                    </div>
                    <div className="badge bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-xs">
                      <TranslatedText text="Creator" />
                    </div>
                  </div>

                  <div className="flex-1 text-center md:text-left space-y-4">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                        <TranslatedText text="Meet the Developer" />
                      </h2>
                      <p className="text-lg font-semibold text-primary-600 dark:text-primary-400 mt-1">
                        Mandela Gewado
                      </p>
                      <p className="text-sm text-muted">
                        <TranslatedText text="Full-Stack Developer & Creator of FamilyVault" />
                      </p>
                    </div>

                    <p className="text-muted leading-relaxed text-sm">
                     <TranslatedText text="FamilyVault is a digital storage project developed to make storing, organizing, and sharing important personal and family files easier. It brings documents, photographs, videos, music, and other digital resources together in one organized environment, with a focus on usability, privacy, and reliable file management." />
                    </p>

                    <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                      <a
                        href="https://mande25.site.je"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary text-sm py-2 px-4"
                      >
                        <Globe className="h-4 w-4" />
                       <TranslatedText text="Visit Website" />
                      </a>

                      <a href="mailto:mgewado@gmail.com" className="btn-secondary text-sm py-2 px-4">
                        <Mail className="h-4 w-4" />
                        <TranslatedText text="Email" />
                      </a>

                      <a
                        href="https://t.me/mande96"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-xl transition-all text-sm"
                      >
                        <Send className="h-4 w-4" />
                        <TranslatedText text="Telegram" />
                      </a>

                      <a
                        href="https://wa.me/251989934325"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-xl transition-all text-sm"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <TranslatedText text="WhatsApp" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="section-padding bg-gradient-to-r from-primary-600 to-navy-700">
        <div className="container-custom text-center space-y-6">
          <Reveal className="space-y-6">
            <h2 className="text-3xl md:text-4xl font-bold text-white">
              <TranslatedText text="Ready to Organize Your Digital World?" />
            </h2>

            <p className="text-primary-100 text-lg max-w-2xl mx-auto">
              <TranslatedText text="Start with your own private storage space, organize your important files, and share selected content with the people you trust." />
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white text-primary-700 font-bold rounded-xl hover:bg-primary-50 transition-all shadow-lg text-base"
              >
                <Shield className="h-5 w-5" />
                <TranslatedText text="Create Your Account" />
              </Link>

              <Link
                href="#user-guide"
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl transition-all border border-white/20 text-base"
              >
                <BookOpen className="h-5 w-5" />
                <TranslatedText text="Read the User Guide" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  )
}
