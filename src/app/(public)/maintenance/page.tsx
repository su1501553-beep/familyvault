import type { Metadata } from 'next'
import { Settings, Clock, Mail } from 'lucide-react'

export const metadata: Metadata = { title: 'Maintenance' }

export default function MaintenancePage() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="space-y-6 max-w-md">
        <div className="w-20 h-20 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center mx-auto animate-spin" style={{ animationDuration: '4s' }}>
          <Settings className="h-10 w-10 text-yellow-500" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Under Maintenance</h1>
         <p className="text-muted">FamilyVault is currently undergoing scheduled maintenance. We&apos;ll be back shortly.</p>
        </div>
        <div className="card bg-slate-50 dark:bg-slate-800 text-left space-y-2">
          <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <Clock className="h-4 w-4 text-primary-500" />
            <span>Expected duration: A few minutes</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <Mail className="h-4 w-4 text-primary-500" />
            <a href="mailto:mgewado@gmail.com" className="hover:underline text-primary-600 dark:text-primary-400">mgewado@gmail.com</a>
          </div>
        </div>
        <p className="text-xs text-muted">Thank you for your patience.</p>
      </div>
    </div>
  )
}
