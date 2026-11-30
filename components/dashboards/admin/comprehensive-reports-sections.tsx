'use client'

import React from 'react'
import {
  Users,
  UserPlus,
  Search,
  ChevronLeft,
  ChevronRight,
  Package,
  AlertTriangle,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Download,
  Bus,
  Home,
  Phone,
  CheckCircle2,
} from 'lucide-react'

export function formatNaira(amount: number | string | null | undefined): string {
  const num = Number(amount || 0)
  return `₦${num.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
}

export function formatDateLabel(raw?: string | Date | null): string {
  if (!raw) return '—'
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function StatCard({
  label,
  value,
  subtext,
  tone = 'slate',
}: {
  label: string
  value: React.ReactNode
  subtext?: string
  tone?: 'slate' | 'emerald' | 'indigo' | 'rose' | 'amber' | 'blue'
}) {
  const toneStyles: Record<string, { wrap: string; label: string; value: string; sub: string }> = {
    slate: {
      wrap: 'border-slate-200/80 bg-white',
      label: 'text-slate-500',
      value: 'text-slate-900',
      sub: 'text-slate-500',
    },
    emerald: {
      wrap: 'border-emerald-200/80 bg-emerald-50/50',
      label: 'text-emerald-700',
      value: 'text-emerald-950',
      sub: 'text-emerald-700',
    },
    indigo: {
      wrap: 'border-indigo-200/80 bg-indigo-50/50',
      label: 'text-indigo-700',
      value: 'text-indigo-950',
      sub: 'text-indigo-700',
    },
    rose: {
      wrap: 'border-rose-200/80 bg-rose-50/50',
      label: 'text-rose-700',
      value: 'text-rose-950',
      sub: 'text-rose-700',
    },
    amber: {
      wrap: 'border-amber-200/80 bg-amber-50/50',
      label: 'text-amber-700',
      value: 'text-amber-950',
      sub: 'text-amber-700',
    },
    blue: {
      wrap: 'border-blue-200/80 bg-blue-50/50',
      label: 'text-blue-700',
      value: 'text-blue-950',
      sub: 'text-blue-700',
    },
  }
  const st = toneStyles[tone] || toneStyles.slate

  return (
    <div className={`min-w-0 p-4 sm:p-5 rounded-2xl border shadow-2xs ${st.wrap}`}>
      <span className={`text-[11px] font-bold uppercase tracking-wider block truncate ${st.label}`}>{label}</span>
      <p className={`text-xl sm:text-2xl font-black mt-1 truncate ${st.value}`}>{value}</p>
      {subtext && <p className={`text-xs mt-1 font-medium truncate ${st.sub}`}>{subtext}</p>}
    </div>
  )
}

export function ReportTableRegion({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label={label}
      className="w-full max-w-full overflow-x-auto focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
    >
      {children}
    </div>
  )
}

export function ReportPagination({
  page,
  totalItems,
  pageSize,
  onPageChange,
}: {
  page: number
  totalItems: number
  pageSize: number
  onPageChange: (nextPage: number) => void
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  if (totalItems <= pageSize) return null
  const start = (page - 1) * pageSize + 1
  const end = Math.min(totalItems, page * pageSize)

  return (
    <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-2 text-xs">
      <span className="text-slate-600 font-medium">
        Showing <strong className="text-slate-900">{start}</strong>–<strong className="text-slate-900">{end}</strong> of{' '}
        <strong className="text-slate-900">{totalItems}</strong> records
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-bold hover:bg-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronLeft size={13} /> Prev
        </button>
        <span className="px-2.5 py-1 rounded-lg bg-slate-200/70 font-black text-slate-800">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-bold hover:bg-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          Next <ChevronRight size={13} />
        </button>
      </div>
    </div>
  )
}

export function StudentRecordsSection({
  data,
  searchQuery,
  onSearchChange,
  sessionId,
  classId,
  statusFilter,
  onFilterChange,
}: {
  data: any
  searchQuery: string
  onSearchChange: (v: string) => void
  sessionId: string
  classId: string
  statusFilter: string
  onFilterChange: (next: { sessionId?: string; classId?: string; status?: string }) => void
}) {
  const [page, setPage] = React.useState(1)
  const pageSize = 20

  const filteredRecords = React.useMemo(() => {
    const rows = data?.records || []
    if (!searchQuery.trim()) return rows
    const q = searchQuery.toLowerCase()
    return rows.filter(
      (r: any) =>
        r.fullName.toLowerCase().includes(q) ||
        r.registerNo.toLowerCase().includes(q) ||
        r.className.toLowerCase().includes(q) ||
        r.parentName.toLowerCase().includes(q) ||
        r.parentPhone.toLowerCase().includes(q)
    )
  }, [data, searchQuery])

  React.useEffect(() => {
    setPage(1)
  }, [searchQuery, classId, statusFilter, sessionId])

  const paginated = filteredRecords.slice((page - 1) * pageSize, page * pageSize)
  const summary = data?.summary || {}

  return (
    <div className="space-y-6 min-w-0">
      {/* Filters Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
          <div className="min-w-0">
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Academic Session</label>
            <select
              value={sessionId}
              onChange={(e) => onFilterChange({ sessionId: e.target.value })}
              className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white cursor-pointer"
            >
              <option value="all">All Sessions (Master Roster)</option>
              {data?.sessions?.map((s: any) => (
                <option key={s.id} value={String(s.id)}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Classroom</label>
            <select
              value={classId}
              onChange={(e) => onFilterChange({ classId: e.target.value })}
              className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white cursor-pointer"
            >
              <option value="all">All Classes</option>
              {data?.classes?.map((c: any) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Student Status</label>
            <select
              value={statusFilter}
              onChange={(e) => onFilterChange({ status: e.target.value })}
              className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white cursor-pointer"
            >
              <option value="all">All Records ({summary.totalStudents ?? 0})</option>
              <option value="active">Active Students ({summary.activeStudents ?? 0})</option>
              <option value="alumni">Alumni / Graduated ({summary.alumniStudents ?? 0})</option>
              <option value="inactive">Inactive / Withdrawn ({summary.inactiveStudents ?? 0})</option>
            </select>
          </div>
        </div>

        <div className="relative w-full lg:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search name, reg no, parent, phone..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full min-h-[38px] pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-800"
          />
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <StatCard
          label="Total Student Records"
          value={summary.totalStudents ?? 0}
          subtext={`${summary.activeStudents ?? 0} Active • ${summary.alumniStudents ?? 0} Alumni`}
          tone="indigo"
        />
        <StatCard
          label="Gender Split (M / F)"
          value={`${summary.maleCount ?? 0} / ${summary.femaleCount ?? 0}`}
          subtext={
            (summary.totalStudents || 0) > 0
              ? `${Math.round(((summary.femaleCount || 0) / summary.totalStudents) * 100)}% Female`
              : 'No demographic data'
          }
          tone="blue"
        />
        <StatCard
          label="Guardian Profiles Linked"
          value={summary.parentLinkedCount ?? 0}
          subtext={`${summary.missingContactCount ?? 0} missing phone contact`}
          tone="emerald"
        />
        <StatCard
          label="Transport / Hostel"
          value={`${summary.transportCount ?? 0} / ${summary.hostelCount ?? 0}`}
          subtext="Bus Riders / Boarding Pupils"
          tone="amber"
        />
        <StatCard
          label="Inactive / Withdrawn"
          value={summary.inactiveStudents ?? 0}
          subtext="Archived from active roll"
          tone="rose"
        />
      </div>

      {/* Class Distribution Strip */}
      {(data?.classBreakdown || []).length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <Users size={15} className="text-indigo-600" /> Enrollment Distribution by Classroom
              </h3>
              <p className="text-xs text-slate-500">Gender and headcount breakdown across classes in scope.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {data.classBreakdown.map((c: any) => (
              <div key={c.classId} className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/70">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-xs text-slate-900 truncate">{c.className}</span>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-black shrink-0">
                    {c.total}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Boys: <strong className="text-slate-700">{c.male}</strong> • Girls:{' '}
                  <strong className="text-slate-700">{c.female}</strong>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Comprehensive Student Information Records Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-extrabold text-slate-900 text-sm">Master Student Information Directory</h3>
            <p className="text-xs text-slate-500">
              Complete student demographics, admission dates, guardian contacts, transport/boarding & status.
            </p>
          </div>
          <span className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-full">
            {filteredRecords.length} Matching Records
          </span>
        </div>

        <ReportTableRegion label="Student Information Directory Table">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-[11px] uppercase tracking-wider font-extrabold text-slate-600">
              <tr>
                <th className="py-3 px-4">Student & Reg No</th>
                <th className="py-3 px-3">Class & Arm</th>
                <th className="py-3 px-3">Gender / DOB</th>
                <th className="py-3 px-3">Admission Date</th>
                <th className="py-3 px-4">Parent / Guardian & Contact</th>
                <th className="py-3 px-3">Address / Blood</th>
                <th className="py-3 px-3">Services</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {paginated.length > 0 ? (
                paginated.map((st: any) => (
                  <tr key={st.studentId} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{st.fullName}</p>
                      <p className="text-[11px] font-mono text-slate-500">{st.registerNo}</p>
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-800">
                      {st.className} {st.sectionName && st.sectionName !== '-' ? `(${st.sectionName})` : ''}
                    </td>
                    <td className="py-3 px-3">
                      <span className="block">{st.gender}</span>
                      <span className="text-[11px] text-slate-400">{formatDateLabel(st.birthday)}</span>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                      {formatDateLabel(st.admissionDate)}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{st.parentName}</p>
                      <p className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                        <Phone size={10} className="shrink-0" /> {st.parentPhone}
                      </p>
                    </td>
                    <td className="py-3 px-3 max-w-[180px]">
                      <p className="truncate text-slate-600" title={st.address}>
                        {st.address}
                      </p>
                      <span className="text-[10px] font-bold text-rose-700">{st.bloodGroup}</span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold">
                        {st.transportAssigned && (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 inline-flex items-center gap-1">
                            <Bus size={10} /> Bus
                          </span>
                        )}
                        {st.hostelAssigned && (
                          <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 inline-flex items-center gap-1">
                            <Home size={10} /> Hostel
                          </span>
                        )}
                        {!st.transportAssigned && !st.hostelAssigned && <span className="text-slate-400">Day</span>}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          st.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : st.status === 'alumni'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {st.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-slate-400">
                    No student records found matching your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </ReportTableRegion>

        <ReportPagination page={page} totalItems={filteredRecords.length} pageSize={pageSize} onPageChange={setPage} />
      </div>
    </div>
  )
}

export function StudentRegistrationsSection({
  data,
  searchQuery,
  onSearchChange,
  period,
  anchorDate,
  termId,
  sessionId,
  onPeriodChange,
}: {
  data: any
  searchQuery: string
  onSearchChange: (v: string) => void
  period: 'daily' | 'weekly' | 'monthly' | 'termly'
  anchorDate: string
  termId: number
  sessionId: string
  onPeriodChange: (next: {
    period?: 'daily' | 'weekly' | 'monthly' | 'termly'
    date?: string
    termId?: number
    sessionId?: string
  }) => void
}) {
  const [page, setPage] = React.useState(1)
  const pageSize = 20

  const registrations = React.useMemo(() => {
    const rows = data?.registrations || []
    if (!searchQuery.trim()) return rows
    const q = searchQuery.toLowerCase()
    return rows.filter(
      (r: any) =>
        r.fullName.toLowerCase().includes(q) ||
        r.registerNo.toLowerCase().includes(q) ||
        r.className.toLowerCase().includes(q) ||
        r.parentName.toLowerCase().includes(q)
    )
  }, [data, searchQuery])

  React.useEffect(() => {
    setPage(1)
  }, [period, anchorDate, termId, searchQuery, sessionId])

  const paginated = registrations.slice((page - 1) * pageSize, page * pageSize)
  const regCounts = data?.summary?.registrations || {}
  const series = data?.registrationSeries || []
  const maxBar = Math.max(1, ...series.map((b: any) => Number(b.count || 0)))

  return (
    <div className="space-y-6 min-w-0">
      {/* Granularity Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'daily', label: 'Daily Intake' },
                { id: 'weekly', label: 'Weekly Intake' },
                { id: 'monthly', label: 'Monthly Intake' },
                { id: 'termly', label: 'Termly Intake' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onPeriodChange({ period: opt.id })}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  period === opt.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <Calendar size={14} className="text-slate-500" />
              <input
                type="date"
                value={anchorDate}
                onChange={(e) => onPeriodChange({ date: e.target.value })}
                aria-label="Reference Date"
                className="min-h-[36px] px-2.5 py-1 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white"
              />
            </div>

            {period === 'termly' && (
              <select
                value={termId}
                onChange={(e) => onPeriodChange({ termId: Number(e.target.value) })}
                aria-label="Academic Term"
                className="min-h-[36px] px-3 py-1 rounded-xl border border-indigo-200 text-xs font-bold text-indigo-900 bg-indigo-50/50 cursor-pointer"
              >
                <option value={1}>1st Term (Sep – Dec)</option>
                <option value={2}>2nd Term (Jan – Apr)</option>
                <option value={3}>3rd Term (May – Aug)</option>
              </select>
            )}

            <select
              value={sessionId}
              onChange={(e) => onPeriodChange({ sessionId: e.target.value })}
              aria-label="Academic Session"
              className="min-h-[36px] px-3 py-1 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white cursor-pointer"
            >
              <option value="all">All Sessions</option>
              {data?.sessions?.map((s: any) => (
                <option key={s.id} value={String(s.id)}>
                  {s.name}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-56">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search registrant..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full min-h-[36px] pl-8 pr-3 py-1 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 4 Period Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Daily Registrations"
          value={regCounts.daily ?? 0}
          subtext={`On ${formatDateLabel(anchorDate)}`}
          tone={period === 'daily' ? 'indigo' : 'slate'}
        />
        <StatCard
          label="Weekly Registrations"
          value={regCounts.weekly ?? 0}
          subtext="Selected Mon–Sun Week"
          tone={period === 'weekly' ? 'indigo' : 'emerald'}
        />
        <StatCard
          label="Monthly Registrations"
          value={regCounts.monthly ?? 0}
          subtext="Selected Calendar Month"
          tone={period === 'monthly' ? 'indigo' : 'blue'}
        />
        <StatCard
          label="Termly Registrations"
          value={regCounts.termly ?? 0}
          subtext={`Term ${data?.activeTermId ?? termId} Intake Window`}
          tone={period === 'termly' ? 'indigo' : 'amber'}
        />
      </div>

      {/* Visual Trend Bars */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <TrendingUp size={16} className="text-indigo-600" />
              {period === 'daily'
                ? 'Trailing 14-Day Student Registration Trend'
                : period === 'weekly'
                ? 'Trailing 8-Week Student Registration Trend'
                : period === 'termly'
                ? 'Academic Year Termly Registration Breakdown'
                : 'Trailing 12-Month Student Registration Trend'}
            </h3>
            <p className="text-xs text-slate-500">
              Active filter window: <strong>{data?.regWindowLabel || 'Selected Window'}</strong>
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-bold">
            {registrations.length} Registered in Window
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 lg:grid-cols-12 gap-2.5 pt-1">
          {series.map((b: any) => {
            const pct = Math.round((Number(b.count || 0) / maxBar) * 100)
            return (
              <div key={b.key} className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/70 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-600">
                  <span className="truncate">{b.label}</span>
                  <span className="font-black text-slate-900">{b.count}</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${Math.max(b.count > 0 ? 12 : 0, pct)}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Registrations Table for Selected Window */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <UserPlus size={15} className="text-emerald-600" /> Registered Students ({data?.regWindowLabel})
            </h3>
            <p className="text-xs text-slate-500">Admitted and enrolled student intake inside the selected timeframe.</p>
          </div>
        </div>

        <ReportTableRegion label="Student Registrations Table">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-[11px] uppercase tracking-wider font-extrabold text-slate-600">
              <tr>
                <th className="py-3 px-4">Admission Date</th>
                <th className="py-3 px-3">Reg No</th>
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-3">Class Admitted</th>
                <th className="py-3 px-3">Gender</th>
                <th className="py-3 px-4">Parent / Guardian</th>
                <th className="py-3 px-3">Contact Phone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {paginated.length > 0 ? (
                paginated.map((r: any) => (
                  <tr key={r.studentId} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-700">{formatDateLabel(r.admissionDate)}</td>
                    <td className="py-3 px-3 font-mono text-[11px] text-indigo-700 font-bold">{r.registerNo}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{r.fullName}</td>
                    <td className="py-3 px-3">
                      {r.className} {r.sectionName && r.sectionName !== '-' ? `(${r.sectionName})` : ''}
                    </td>
                    <td className="py-3 px-3">{r.gender}</td>
                    <td className="py-3 px-4">{r.parentName}</td>
                    <td className="py-3 px-3 font-mono text-[11px]">{r.parentPhone}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-400">
                    No student registrations recorded during {data?.regWindowLabel || 'this period'}. Try another period or click Monthly/Termly.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </ReportTableRegion>

        <ReportPagination page={page} totalItems={registrations.length} pageSize={pageSize} onPageChange={setPage} />
      </div>
    </div>
  )
}

export function InventoryValuationSection({
  data,
  searchQuery,
  onSearchChange,
  categoryFilter,
  stockStatusFilter,
  fromDate,
  toDate,
  onFilterChange,
  onExportSalesCsv,
}: {
  data: any
  searchQuery: string
  onSearchChange: (v: string) => void
  categoryFilter: string
  stockStatusFilter: string
  fromDate: string
  toDate: string
  onFilterChange: (next: { category?: string; stockStatus?: string; from?: string; to?: string }) => void
  onExportSalesCsv: () => void
}) {
  const [ledgerTab, setLedgerTab] = React.useState<'sales' | 'purchases' | 'all'>('sales')

  const filteredItems = React.useMemo(() => {
    const rows = data?.items || []
    if (!searchQuery.trim()) return rows
    const q = searchQuery.toLowerCase()
    return rows.filter(
      (i: any) =>
        i.name.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.status.toLowerCase().includes(q)
    )
  }, [data, searchQuery])

  const ledgerRows = React.useMemo(() => {
    const source =
      ledgerTab === 'sales'
        ? data?.salesLedger || []
        : ledgerTab === 'purchases'
        ? data?.purchaseLedger || []
        : data?.auditLedger || []
    if (!searchQuery.trim()) return source
    const q = searchQuery.toLowerCase()
    return source.filter(
      (t: any) =>
        t.itemName.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.issuedTo.toLowerCase().includes(q) ||
        t.referenceNo.toLowerCase().includes(q)
    )
  }, [data, ledgerTab, searchQuery])

  const sum = data?.summary || {}
  const categories: string[] = data?.categories || []

  return (
    <div className="space-y-6 min-w-0">
      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div>
          <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Category</label>
          <select
            value={categoryFilter}
            onChange={(e) => onFilterChange({ category: e.target.value })}
            className="w-full min-h-[38px] px-3 py-1.5 text-xs font-bold border border-slate-200 rounded-xl bg-white cursor-pointer"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Stock Status</label>
          <select
            value={stockStatusFilter}
            onChange={(e) => onFilterChange({ stockStatus: e.target.value })}
            className="w-full min-h-[38px] px-3 py-1.5 text-xs font-bold border border-slate-200 rounded-xl bg-white cursor-pointer"
          >
            <option value="all">All Stock Levels</option>
            <option value="adequate">Adequate Stock</option>
            <option value="low">Low Stock Warning / Critical</option>
            <option value="out">Out of Stock Only</option>
          </select>
        </div>

        <div>
          <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Sales Period From</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => onFilterChange({ from: e.target.value })}
            className="w-full min-h-[38px] px-3 py-1.5 text-xs font-bold border border-slate-200 rounded-xl bg-white"
          />
        </div>

        <div>
          <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Sales Period To</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => onFilterChange({ to: e.target.value })}
            className="w-full min-h-[38px] px-3 py-1.5 text-xs font-bold border border-slate-200 rounded-xl bg-white"
          />
        </div>

        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search item, category, buyer..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full min-h-[38px] pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl"
          />
        </div>
      </div>

      {/* Top Valuation & Sales Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 sm:gap-4">
        <StatCard
          label="Stock at Hand (Units)"
          value={(sum.totalStockUnitsOnHand ?? 0).toLocaleString()}
          subtext={`Across ${sum.totalUniqueSKUs ?? 0} Unique SKUs`}
          tone="indigo"
        />
        <StatCard
          label="Stock Book Value (Cost)"
          value={formatNaira(sum.totalAssetBookValue)}
          subtext="Inventory Asset at Cost Basis"
          tone="slate"
        />
        <StatCard
          label="Stock Retail Value"
          value={formatNaira(sum.totalRetailValue)}
          subtext={`+${formatNaira(sum.projectedStockProfit)} projected margin`}
          tone="emerald"
        />
        <StatCard
          label="Total Items Sold"
          value={`${(sum.totalSoldUnits ?? 0).toLocaleString()} Units`}
          subtext={`${(sum.totalPurchasedUnits ?? 0).toLocaleString()} total purchased`}
          tone="blue"
        />
        <StatCard
          label="Items Sold Revenue"
          value={formatNaira(sum.totalSalesRevenue)}
          subtext={`Est. Profit: ${formatNaira(sum.realizedGrossProfit)}`}
          tone="emerald"
        />
        <StatCard
          label="Low / Out-of-Stock Alerts"
          value={sum.lowStockCount ?? 0}
          subtext={`${sum.outOfStockCount ?? 0} completely out of stock`}
          tone="rose"
        />
      </div>

      {/* Category Valuation Summary */}
      {(data?.categorySummary || []).length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
          <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
            <Package size={16} className="text-indigo-600" /> Inventory Valuation Breakdown by Category
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {data.categorySummary.map((cat: any) => (
              <div key={cat.category} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-black text-xs text-slate-900">{cat.category}</span>
                  <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-600">
                    {cat.skuCount} SKUs
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 text-[11px] pt-1">
                  <span className="text-slate-500">Stock on Hand:</span>
                  <span className="font-black text-slate-900 text-right">{cat.stockOnHand.toLocaleString()} units</span>
                  <span className="text-slate-500">Cost Valuation:</span>
                  <span className="font-bold text-slate-800 text-right">{formatNaira(cat.bookValue)}</span>
                  <span className="text-slate-500">Qty Sold / Rev:</span>
                  <span className="font-bold text-emerald-700 text-right">
                    {cat.soldQty} ({formatNaira(cat.salesRevenue)})
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Item-Level Stock at Hand, Purchased, Sold & Valuation Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-extrabold text-slate-900 text-sm">Stock at Hand, Items Sold & Item Valuation Schedule</h3>
            <p className="text-xs text-slate-500">
              Unit cost, selling price, total purchased, items sold, current physical stock balance, book/retail valuation, and gross margin per item.
            </p>
          </div>
          <span className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-full">
            {filteredItems.length} Inventory Items
          </span>
        </div>

        <ReportTableRegion label="Inventory Valuation Schedule Table">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-[11px] uppercase tracking-wider font-extrabold text-slate-600">
              <tr>
                <th className="py-3 px-4">Item Name</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3 text-right">Bought</th>
                <th className="py-3 px-3 text-right">Sold</th>
                <th className="py-3 px-3 text-right">Stock at Hand</th>
                <th className="py-3 px-3 text-right">Unit Cost / Sell</th>
                <th className="py-3 px-3 text-right">Stock Cost Value</th>
                <th className="py-3 px-3 text-right">Stock Retail Value</th>
                <th className="py-3 px-3 text-right">Sales Revenue</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredItems.length > 0 ? (
                filteredItems.map((item: any) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {item.name}
                      <span className="block text-[10px] font-normal text-slate-400">Reorder at ≤ {item.reorderThreshold} {item.unit}</span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono">{item.totalPurchased}</td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-blue-700">{item.totalSold}</td>
                    <td className="py-3 px-3 text-right font-black text-slate-900">
                      {item.currentStock} <span className="text-[10px] font-normal text-slate-500">{item.unit}</span>
                    </td>
                    <td className="py-3 px-3 text-right text-[11px]">
                      <span className="block text-slate-600">{formatNaira(item.unitCost)}</span>
                      <span className="block text-emerald-700 font-semibold">{formatNaira(item.unitPrice)}</span>
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-slate-900">{formatNaira(item.bookValue)}</td>
                    <td className="py-3 px-3 text-right font-bold text-indigo-700">{formatNaira(item.retailValue)}</td>
                    <td className="py-3 px-3 text-right font-black text-emerald-700">
                      {formatNaira(item.salesRevenue)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-black inline-flex items-center gap-1 whitespace-nowrap ${
                          item.statusColor === 'rose'
                            ? 'bg-rose-100 text-rose-700 border border-rose-200'
                            : item.statusColor === 'amber'
                            ? 'bg-amber-100 text-amber-700 border border-amber-200'
                            : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {item.statusColor === 'rose' && <AlertTriangle size={11} />}
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="text-center py-8 text-slate-400">
                    No inventory items found matching your criteria. Add items in the Inventory module to populate valuation.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </ReportTableRegion>
      </div>

      {/* Items Sold & Stock Movement Audit Ledger */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-slate-900 text-sm">Items Sold & Stock Movement Audit Ledger</h3>
            <p className="text-xs text-slate-500">Traceable history of items sold/issued to students/staff and supplier restocks.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'sales', label: `Items Sold (${(data?.salesLedger || []).length})` },
                { id: 'purchases', label: `Restocks (${(data?.purchaseLedger || []).length})` },
                { id: 'all', label: `All Logs (${(data?.auditLedger || []).length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setLedgerTab(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  ledgerTab === t.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
            <button
              type="button"
              onClick={onExportSalesCsv}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={12} /> Export Sold Items CSV
            </button>
          </div>
        </div>

        <ReportTableRegion label="Inventory Transactions Ledger">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-[11px] uppercase tracking-wider font-extrabold text-slate-600">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-4">Item Name</th>
                <th className="py-3 px-3">Qty</th>
                <th className="py-3 px-3">Unit Price</th>
                <th className="py-3 px-3">Total Amount</th>
                <th className="py-3 px-4">Issued To / Reference</th>
                <th className="py-3 px-4">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {ledgerRows.length > 0 ? (
                ledgerRows.map((tx: any) => {
                  const isSale = String(tx.type || '').toUpperCase() === 'SALE'
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/60 transition">
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500">{formatDateLabel(tx.date)}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black inline-flex items-center gap-1 ${
                            isSale ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {isSale ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
                          {tx.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {tx.itemName}
                        <span className="block text-[10px] text-slate-400 font-normal">{tx.category}</span>
                      </td>
                      <td className="py-3 px-3 font-black text-slate-900">
                        {tx.quantity} {tx.unit}
                      </td>
                      <td className="py-3 px-3">{formatNaira(tx.unitPrice)}</td>
                      <td className="py-3 px-3 font-bold text-slate-900">{formatNaira(tx.totalAmount)}</td>
                      <td className="py-3 px-4">
                        <span className="block font-semibold text-slate-800">{tx.issuedTo}</span>
                        <span className="text-[10px] font-mono text-slate-400">{tx.referenceNo}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-500">{tx.notes}</td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-slate-400">
                    No {ledgerTab === 'sales' ? 'sold item transactions' : ledgerTab === 'purchases' ? 'restock transactions' : 'inventory movements'} logged in this filter window.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </ReportTableRegion>
      </div>
    </div>
  )
}

