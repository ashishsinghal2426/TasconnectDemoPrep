import Link from 'next/link'

type Props = {
  href: string
  icon: string
  title: string
  subtitle: string
}

export default function DashboardTile({ href, icon, title, subtitle }: Props) {
  return (
    <Link
      href={href}
      className="group flex flex-col items-center gap-4 rounded-2xl border border-gray-100
                 bg-white p-8 shadow-sm hover:shadow-md hover:border-indigo-200
                 transition-all duration-200 cursor-pointer"
    >
      <span className="text-5xl" aria-hidden="true">{icon}</span>
      <div className="text-center">
        <p className="text-base font-semibold text-gray-900 group-hover:text-indigo-700 transition-colors">
          {title}
        </p>
        <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
      </div>
      <span className="text-indigo-400 group-hover:translate-x-1 transition-transform text-lg" aria-hidden="true">
        →
      </span>
    </Link>
  )
}
