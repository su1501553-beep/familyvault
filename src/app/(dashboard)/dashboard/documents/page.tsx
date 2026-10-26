import type { Metadata } from 'next'
import { FileText, Download, Eye } from 'lucide-react'

export const metadata: Metadata = { title: 'Documents' }

const docs = [
  { name: 'Birth_Certificate.pdf', size: '2.1 MB', date: '3 days ago', type: 'PDF' },
  { name: 'Tax_Returns_2023.pdf', size: '1.8 MB', date: '2 weeks ago', type: 'PDF' },
  { name: 'Grocery_List.docx', size: '24 KB', date: '1 month ago', type: 'DOCX' },
  { name: 'Family_Budget.xlsx', size: '120 KB', date: '2 months ago', type: 'XLSX' },
  { name: 'Insurance_Policy.pdf', size: '3.2 MB', date: '3 months ago', type: 'PDF' },
  { name: 'School_Report.docx', size: '450 KB', date: '4 months ago', type: 'DOCX' },
]

const typeColors: Record<string, string> = {
  PDF: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400',
  DOCX: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
  XLSX: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
}

export default function DocumentsPage() {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <FileText className="h-6 w-6 text-blue-500" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Documents</h1>
        <span className="badge bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-xs">{docs.length} files</span>
      </div>
      <div className="card overflow-hidden p-0">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700">
            <tr>
              <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider">Name</th>
              <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider">Type</th>
              <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider hidden md:table-cell">Size</th>
              <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider hidden lg:table-cell">Modified</th>
              <th className="p-4" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
            {docs.map(({ name, size, date, type }) => (
              <tr key={name} className="group hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                <td className="p-4"><div className="flex items-center gap-2.5"><FileText className="h-5 w-5 text-slate-400 flex-shrink-0" /><span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[180px]">{name}</span></div></td>
                <td className="p-4"><span className={`badge text-xs ${typeColors[type] ?? 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400'}`}>{type}</span></td>
                <td className="p-4 text-muted hidden md:table-cell">{size}</td>
                <td className="p-4 text-muted hidden lg:table-cell">{date}</td>
                <td className="p-4"><div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-400 hover:text-blue-500"><Eye className="h-3.5 w-3.5" /></button>
                  <button className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-400 hover:text-primary-600"><Download className="h-3.5 w-3.5" /></button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
