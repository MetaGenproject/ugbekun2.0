'use client'

import { useEffect, useState, useMemo, useRef } from 'react'
import {
  BarChart3,
  DollarSign,
  Users,
  CheckSquare,
  GraduationCap,
  RefreshCw,
  Sparkles,
  UserCheck,
  Search,
  Download,
  Clock,
  Package,
  MessageSquare,
  UserPlus,
  Loader2,
} from 'lucide-react'
import { toast } from 'sonner'
import { apiSlice, endpoints } from '@/lib/apiSlice'
import {
  StatCard,
  ReportTableRegion,
  ReportPagination,
  StudentRecordsSection,
  StudentRegistrationsSection,
  InventoryValuationSection,
  formatNaira,
  formatDateLabel,
} from './comprehensive-reports-sections'

export type MainReportCategory =
  | 'student-records'
  | 'student-registrations'
  | 'attendance'
  | 'financial'
  | 'admissions'
  | 'inventory'
  | 'staff'
  | 'academic'
  | 'ai-reports'

const CATEGORY_TABS: Array<{ id: MainReportCategory; label: string; icon: any }> = [
  { id: 'student-records', label: 'Student Info Records', icon: Users },
  { id: 'student-registrations', label: 'Registrations (D/W/M/T)', icon: UserPlus },
  { id: 'attendance', label: 'Attendance Analytics', icon: CheckSquare },
  { id: 'financial', label: 'Fee Debtor Aging', icon: DollarSign },
  { id: 'admissions', label: 'Admissions Funnel', icon: BarChart3 },
  { id: 'inventory', label: 'Inventory Valuation', icon: Package },
  { id: 'staff', label: 'Staff Punctuality', icon: UserCheck },
  { id: 'academic', label: 'Academic Performance', icon: GraduationCap },
  { id: 'ai-reports', label: 'OSe AI Summary', icon: Sparkles },
]

export function ComprehensiveReports({
  initialCategory = 'student-records',
}: {
  initialCategory?: MainReportCategory
}) {
  const [activeCategory, setActiveCategory] = useState<MainReportCategory>(initialCategory)
  const [loading, setLoading] = useState<boolean>(false)
  const [exportingCsv, setExportingCsv] = useState<boolean>(false)
  const [searchQuery, setSearchQuery] = useState('')
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  // Student Info Records & Registration Intake State
  const [studentRecordsData, setStudentRecordsData] = useState<any>(null)
  const [srSessionId, setSrSessionId] = useState<string>('all')
  const [srClassId, setSrClassId] = useState<string>('all')
  const [srStatus, setSrStatus] = useState<string>('all')
  const [regPeriod, setRegPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'termly'>('monthly')
  const [regAnchorDate, setRegAnchorDate] = useState<string>(() => new Date().toISOString().split('T')[0])
  const [regTermId, setRegTermId] = useState<number>(() => {
    const m = new Date().getMonth() + 1
    return m >= 9 ? 1 : m <= 4 ? 2 : 3
  })

  // Attendance Analytics State
  const [attendanceData, setAttendanceData] = useState<any>(null)
  const [selectedClassId, setSelectedClassId] = useState<string>('all')
  const [selectedMonth, setSelectedMonth] = useState<string>('all')
  const [selectedYear, setSelectedYear] = useState<number>(() => new Date().getFullYear())
  const [attPage, setAttPage] = useState(1)

  // Fee Debtor Aging State
  const [financialData, setFinancialData] = useState<any>(null)
  const [finSessionId, setFinSessionId] = useState<string>('')
  const [finClassId, setFinClassId] = useState<string>('all')
  const [agingFilter, setAgingFilter] = useState<string>('all')
  const [reminderSending, setReminderSending] = useState<number | null>(null)
  const [debtorPage, setDebtorPage] = useState(1)

  // Admissions Funnel State
  const [admissionsData, setAdmissionsData] = useState<any>(null)
  const [admSessionId, setAdmSessionId] = useState<string>('')

  // Inventory Valuation State
  const [inventoryData, setInventoryData] = useState<any>(null)
  const [invCategoryFilter, setInvCategoryFilter] = useState<string>('all')
  const [invStockStatus, setInvStockStatus] = useState<string>('all')
  const [invFromDate, setInvFromDate] = useState<string>('')
  const [invToDate, setInvToDate] = useState<string>('')

  // Staff Attendance State
  const [staffData, setStaffData] = useState<any>(null)
  const [staffMonth, setStaffMonth] = useState<string>('all')
  const [staffYear, setStaffYear] = useState<number>(() => new Date().getFullYear())

  // Academic / Comprehensive Summary State
  const [comprehensiveData, setComprehensiveData] = useState<any>(null)

  useEffect(() => {
    setActiveCategory(initialCategory)
  }, [initialCategory])

  useEffect(() => {
    tabRefs.current[activeCategory]?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    })
  }, [activeCategory])

  // Fetch Handlers (apiSlice returns parsed JSON directly)
  const fetchStudentRecords = async (overrides?: {
    sessionId?: string
    classId?: string
    status?: string
    period?: 'daily' | 'weekly' | 'monthly' | 'termly'
    date?: string
    termId?: number
  }) => {
    const sess = overrides?.sessionId ?? srSessionId
    const cls = overrides?.classId ?? srClassId
    const st = overrides?.status ?? srStatus
    const per = overrides?.period ?? regPeriod
    const dt = overrides?.date ?? regAnchorDate
    const tId = overrides?.termId ?? regTermId
    try {
      setLoading(true)
      const q = new URLSearchParams()
      if (sess) q.append('sessionId', sess)
      if (cls) q.append('classId', cls)
      if (st) q.append('status', st)
      q.append('period', per)
      if (dt) q.append('date', dt)
      if (tId) q.append('termId', String(tId))
      const res = await apiSlice.get<any>(endpoints.admin.reportStudentRecords(`?${q.toString()}`))
      if (res?.success) {
        setStudentRecordsData(res)
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load student information report.')
    } finally {
      setLoading(false)
    }
  }

  const fetchAttendanceReport = async (
    classId = selectedClassId,
    month = selectedMonth,
    year = selectedYear
  ) => {
    try {
      setLoading(true)
      const q = new URLSearchParams()
      if (classId) q.append('classId', classId)
      if (month) q.append('month', month)
      if (year) q.append('year', String(year))
      const res = await apiSlice.get<any>(endpoints.admin.reportAttendanceAnalytics(`?${q.toString()}`))
      if (res?.success) {
        setAttendanceData(res)
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load attendance analytics.')
    } finally {
      setLoading(false)
    }
  }

  const fetchFinancialReport = async (sessionId = finSessionId, classId = finClassId) => {
    try {
      setLoading(true)
      const q = new URLSearchParams()
      if (sessionId) q.append('sessionId', sessionId)
      if (classId) q.append('classId', classId)
      const res = await apiSlice.get<any>(endpoints.admin.reportFinancialAging(q.toString() ? `?${q.toString()}` : ''))
      if (res?.success) {
        setFinancialData(res)
        if (!sessionId && res.sessionId) {
          setFinSessionId(String(res.sessionId))
        }
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load fee debtor aging report.')
    } finally {
      setLoading(false)
    }
  }

  const fetchAdmissionsReport = async (sessionId = admSessionId) => {
    try {
      setLoading(true)
      const q = new URLSearchParams()
      if (sessionId) q.append('sessionId', sessionId)
      const res = await apiSlice.get<any>(endpoints.admin.reportAdmissionsFunnel(q.toString() ? `?${q.toString()}` : ''))
      if (res?.success) {
        setAdmissionsData(res)
        if (!sessionId && res.sessionId) {
          setAdmSessionId(String(res.sessionId))
        }
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load admissions funnel report.')
    } finally {
      setLoading(false)
    }
  }

  const fetchInventoryReport = async (overrides?: {
    category?: string
    stockStatus?: string
    from?: string
    to?: string
  }) => {
    const cat = overrides?.category ?? invCategoryFilter
    const st = overrides?.stockStatus ?? invStockStatus
    const from = overrides?.from ?? invFromDate
    const to = overrides?.to ?? invToDate
    try {
      setLoading(true)
      const q = new URLSearchParams()
      if (cat && cat !== 'all') q.append('category', cat)
      if (st && st !== 'all') q.append('stockStatus', st)
      if (from) q.append('from', from)
      if (to) q.append('to', to)
      const res = await apiSlice.get<any>(endpoints.admin.reportInventoryValuation(q.toString() ? `?${q.toString()}` : ''))
      if (res?.success) {
        setInventoryData(res)
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load inventory valuation report.')
    } finally {
      setLoading(false)
    }
  }

  const fetchStaffReport = async (month = staffMonth, year = staffYear) => {
    try {
      setLoading(true)
      const q = new URLSearchParams()
      if (month) q.append('month', month)
      if (year) q.append('year', String(year))
      const res = await apiSlice.get<any>(endpoints.admin.reportStaffAttendanceAudit(`?${q.toString()}`))
      if (res?.success) {
        setStaffData(res)
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load staff attendance audit.')
    } finally {
      setLoading(false)
    }
  }

  const fetchComprehensiveSummary = async () => {
    try {
      setLoading(true)
      const [compRes] = await Promise.all([
        apiSlice.get<any>(endpoints.admin.comprehensiveReports),
        !financialData ? apiSlice.get<any>(endpoints.admin.reportFinancialAging()).then((r) => r?.success && setFinancialData(r)).catch(() => null) : Promise.resolve(),
        !inventoryData ? apiSlice.get<any>(endpoints.admin.reportInventoryValuation()).then((r) => r?.success && setInventoryData(r)).catch(() => null) : Promise.resolve(),
        !staffData ? apiSlice.get<any>(endpoints.admin.reportStaffAttendanceAudit()).then((r) => r?.success && setStaffData(r)).catch(() => null) : Promise.resolve(),
      ])
      const payload = compRes?.data ?? compRes
      if (payload) {
        setComprehensiveData(payload)
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load comprehensive summary.')
    } finally {
      setLoading(false)
    }
  }

  const refreshActiveCategory = () => {
    if (activeCategory === 'student-records' || activeCategory === 'student-registrations') {
      fetchStudentRecords()
    } else if (activeCategory === 'attendance') {
      fetchAttendanceReport()
    } else if (activeCategory === 'financial') {
      fetchFinancialReport()
    } else if (activeCategory === 'admissions') {
      fetchAdmissionsReport()
    } else if (activeCategory === 'inventory') {
      fetchInventoryReport()
    } else if (activeCategory === 'staff') {
      fetchStaffReport()
    } else {
      fetchComprehensiveSummary()
    }
  }

  useEffect(() => {
    refreshActiveCategory()
  }, [activeCategory])

  // Authenticated CSV Export with active filters
  const handleExportCsv = async (overrideType?: string) => {
    const csvType =
      overrideType ||
      (activeCategory === 'financial'
        ? 'finance'
        : activeCategory === 'academic' || activeCategory === 'ai-reports'
        ? 'student-records'
        : activeCategory)

    const q = new URLSearchParams()
    if (csvType === 'student-records' || csvType === 'student-registrations') {
      if (srSessionId) q.append('sessionId', srSessionId)
      if (srClassId) q.append('classId', srClassId)
      if (srStatus) q.append('status', srStatus)
      q.append('period', regPeriod)
      if (regAnchorDate) q.append('date', regAnchorDate)
      if (regTermId) q.append('termId', String(regTermId))
    } else if (csvType === 'attendance') {
      q.append('classId', selectedClassId)
      q.append('month', selectedMonth)
      q.append('year', String(selectedYear))
    } else if (csvType === 'finance') {
      if (finSessionId) q.append('sessionId', finSessionId)
      if (finClassId) q.append('classId', finClassId)
    } else if (csvType === 'admissions') {
      if (admSessionId) q.append('sessionId', admSessionId)
    } else if (csvType === 'inventory' || csvType === 'inventory-sales') {
      if (invCategoryFilter !== 'all') q.append('category', invCategoryFilter)
      if (invStockStatus !== 'all') q.append('stockStatus', invStockStatus)
      if (invFromDate) q.append('from', invFromDate)
      if (invToDate) q.append('to', invToDate)
    } else if (csvType === 'staff') {
      q.append('month', staffMonth)
      q.append('year', String(staffYear))
    }

    try {
      setExportingCsv(true)
      const filename = `ugbekun_${csvType}_${new Date().toISOString().split('T')[0]}.csv`
      await apiSlice.download(endpoints.admin.reportExportCsv(csvType, q.toString()), filename)
      toast.success(`Exported ${filename}`)
    } catch (err: any) {
      toast.error(err?.message || 'Failed to export CSV report.')
    } finally {
      setExportingCsv(false)
    }
  }

  // Send Fee Reminder Notification via live backend endpoint
  const handleSendReminder = async (debtor: any) => {
    if (!debtor?.invoiceId) return
    setReminderSending(debtor.invoiceId)
    try {
      const res = await apiSlice.post<any>(endpoints.admin.sendParentReminder, {
        invoiceId: debtor.invoiceId,
      })
      toast.success(
        res?.message ||
          `Fee reminder queued for ${debtor.parentName} (${debtor.parentPhone}) — Balance: ${formatNaira(debtor.balance)}`
      )
    } catch (err: any) {
      toast.error(err?.message || 'Failed to dispatch parent fee reminder.')
    } finally {
      setReminderSending(null)
    }
  }

  const filteredAttendanceStudents = useMemo(() => {
    const list = attendanceData?.students || []
    if (!searchQuery.trim()) return list
    const q = searchQuery.toLowerCase()
    return list.filter(
      (s: any) =>
        s.studentName.toLowerCase().includes(q) ||
        s.admissionNo.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q) ||
        s.remarks.toLowerCase().includes(q)
    )
  }, [attendanceData, searchQuery])

  const filteredDebtors = useMemo(() => {
    let list = financialData?.debtors || []
    if (agingFilter !== 'all') {
      list = list.filter((d: any) => d.agingBucket === agingFilter)
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      list = list.filter(
        (d: any) =>
          d.studentName.toLowerCase().includes(q) ||
          d.className.toLowerCase().includes(q) ||
          d.parentName.toLowerCase().includes(q) ||
          (d.invoiceNo && d.invoiceNo.toLowerCase().includes(q))
      )
    }
    return list
  }, [financialData, agingFilter, searchQuery])

  useEffect(() => {
    setAttPage(1)
  }, [searchQuery, selectedClassId, selectedMonth, selectedYear])

  useEffect(() => {
    setDebtorPage(1)
  }, [searchQuery, agingFilter, finClassId, finSessionId])

  const attPageSize = 20
  const pagedAttendanceStudents = filteredAttendanceStudents.slice(
    (attPage - 1) * attPageSize,
    attPage * attPageSize
  )
  const debtorPageSize = 20
  const pagedDebtors = filteredDebtors.slice((debtorPage - 1) * debtorPageSize, debtorPage * debtorPageSize)

  return (
    <div className="space-y-6 w-full max-w-full min-w-0">
      {/* Header Banner */}
      <div className="relative rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-6 shadow-sm overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute right-0 top-0 w-80 h-80 bg-gradient-to-br from-indigo-100/60 via-purple-50/40 to-transparent rounded-full blur-3xl opacity-70" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 min-w-0">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-700">
                School Admin Intelligence Hub
              </span>
              <span className="text-xs text-slate-400 font-medium">Live PostgreSQL Analytics</span>
            </div>
            <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight flex flex-wrap items-center gap-2">
              <BarChart3 className="text-indigo-600 shrink-0" size={24} />
              <span>Central School Reports & Audit Center</span>
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm font-medium">
              Student directory records, daily/weekly/monthly/termly registrations, attendance analytics, fee debtor aging, admissions funnel, and inventory valuation.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleExportCsv()}
              disabled={exportingCsv}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs shadow-sm flex items-center gap-2 transition cursor-pointer"
            >
              {exportingCsv ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              Export {activeCategory.replace('-', ' ').toUpperCase()} CSV
            </button>
            <button
              type="button"
              onClick={refreshActiveCategory}
              disabled={loading}
              className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition cursor-pointer disabled:opacity-50"
              title="Refresh Data"
              aria-label="Refresh Report Data"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* Category Sub-Menu Tabs (single scrollable row) */}
      <div
        role="tablist"
        aria-label="School Report Categories"
        className="flex items-center gap-1.5 overflow-x-auto p-1.5 bg-white border border-slate-200/80 rounded-2xl shadow-2xs min-w-0"
      >
        {CATEGORY_TABS.map((tab) => {
          const Icon = tab.icon
          const selected = activeCategory === tab.id
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el
              }}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveCategory(tab.id)}
              className={`relative px-3.5 py-2.5 rounded-xl font-bold text-xs shrink-0 transition flex items-center gap-2 cursor-pointer ${
                selected
                  ? 'bg-indigo-600 text-white shadow-xs border-b-2 border-indigo-900'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* SECTION 1: TOTAL STUDENT INFORMATION RECORDS */}
      {activeCategory === 'student-records' && (
        <StudentRecordsSection
          data={studentRecordsData}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sessionId={srSessionId}
          classId={srClassId}
          statusFilter={srStatus}
          onFilterChange={(next) => {
            if (next.sessionId !== undefined) setSrSessionId(next.sessionId)
            if (next.classId !== undefined) setSrClassId(next.classId)
            if (next.status !== undefined) setSrStatus(next.status)
            fetchStudentRecords(next)
          }}
        />
      )}

      {/* SECTION 2: STUDENT REGISTRATION INTAKE (DAILY, WEEKLY, MONTHLY, TERMLY) */}
      {activeCategory === 'student-registrations' && (
        <StudentRegistrationsSection
          data={studentRecordsData}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          period={regPeriod}
          anchorDate={regAnchorDate}
          termId={regTermId}
          sessionId={srSessionId}
          onPeriodChange={(next) => {
            if (next.period !== undefined) setRegPeriod(next.period)
            if (next.date !== undefined) setRegAnchorDate(next.date)
            if (next.termId !== undefined) setRegTermId(next.termId)
            if (next.sessionId !== undefined) setSrSessionId(next.sessionId)
            fetchStudentRecords(next)
          }}
        />
      )}

      {/* SECTION 3: ATTENDANCE ANALYTICS */}
      {activeCategory === 'attendance' && (
        <div className="space-y-6 min-w-0">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Target Class</label>
                <select
                  value={selectedClassId}
                  onChange={(e) => {
                    const val = e.target.value
                    setSelectedClassId(val)
                    fetchAttendanceReport(val, selectedMonth, selectedYear)
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white cursor-pointer"
                >
                  <option value="all">All Classes (School-Wide)</option>
                  {attendanceData?.classes?.map((c: any) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Month Period</label>
                <select
                  value={selectedMonth}
                  onChange={(e) => {
                    const val = e.target.value
                    setSelectedMonth(val)
                    fetchAttendanceReport(selectedClassId, val, selectedYear)
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white cursor-pointer"
                >
                  <option value="all">All Months (Full Term / Session)</option>
                  {[
                    'January',
                    'February',
                    'March',
                    'April',
                    'May',
                    'June',
                    'July',
                    'August',
                    'September',
                    'October',
                    'November',
                    'December',
                  ].map((mName, idx) => (
                    <option key={idx + 1} value={String(idx + 1)}>
                      {mName} {selectedYear}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Year</label>
                <select
                  value={selectedYear}
                  onChange={(e) => {
                    const yr = Number(e.target.value)
                    setSelectedYear(yr)
                    fetchAttendanceReport(selectedClassId, selectedMonth, yr)
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white cursor-pointer"
                >
                  {[new Date().getFullYear() + 1, new Date().getFullYear(), new Date().getFullYear() - 1].map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="relative w-full lg:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search student or remark..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[38px] pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              label="Cohort Enrolled"
              value={`${attendanceData?.summary?.enrolledCount ?? 0} Students`}
              subtext={attendanceData?.selectedClassName || 'Selected Cohort'}
              tone="slate"
            />
            <StatCard
              label="Attendance Rate"
              value={`${attendanceData?.summary?.overallAttendanceRate ?? 0}%`}
              subtext={`Across ${attendanceData?.schoolDays ?? 0} Recorded School Days`}
              tone="emerald"
            />
            <StatCard
              label="Total Absences"
              value={`${attendanceData?.summary?.totalAbsences ?? 0} Days`}
              subtext={`${attendanceData?.summary?.totalPresent ?? 0} total present marks`}
              tone="rose"
            />
            <StatCard
              label="Late Arrivals"
              value={`${attendanceData?.summary?.totalLate ?? 0} Flags`}
              subtext={`${attendanceData?.summary?.totalRecordsLogged ?? 0} total entries`}
              tone="amber"
            />
          </div>

          {/* Class Roll-up Summary when viewing school-wide or multi-class */}
          {(attendanceData?.classBreakdown || []).length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
              <h3 className="font-extrabold text-slate-900 text-sm">Classroom Attendance Summary</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {attendanceData.classBreakdown.map((cls: any) => (
                  <div key={cls.classId} className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/70 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">{cls.className}</span>
                      <span className="font-black text-indigo-700">{cls.attendanceRate}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          cls.attendanceRate >= 90
                            ? 'bg-emerald-500'
                            : cls.attendanceRate >= 75
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                        style={{ width: `${Math.min(100, cls.attendanceRate)}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Present: {cls.present} • Absent: {cls.absent} • Late: {cls.late}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Student Attendance Drill-Down Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm">Student Attendance Drill-Down</h3>
                <p className="text-xs text-slate-500">Individual student presence, absences, punctuality flags, and attendance rate.</p>
              </div>
              <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-full">
                {filteredAttendanceStudents.length} Students
              </span>
            </div>

            <ReportTableRegion label="Student Attendance Drill-Down Table">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/70 border-b border-slate-100 text-[11px] uppercase tracking-wider font-extrabold text-slate-600">
                  <tr>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-3">Admission No</th>
                    <th className="py-3 px-3">Class</th>
                    <th className="py-3 px-3">Present</th>
                    <th className="py-3 px-3">Absent</th>
                    <th className="py-3 px-3">Rate (%)</th>
                    <th className="py-3 px-4">Punctuality Flags</th>
                    <th className="py-3 px-4">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {pagedAttendanceStudents.length > 0 ? (
                    pagedAttendanceStudents.map((st: any) => (
                      <tr key={st.studentId} className="hover:bg-slate-50/60 transition">
                        <td className="py-3.5 px-4 font-bold text-slate-900">{st.studentName}</td>
                        <td className="py-3.5 px-3 text-slate-500 font-mono text-[11px]">{st.admissionNo}</td>
                        <td className="py-3.5 px-3 text-slate-600">{st.className} ({st.sectionName})</td>
                        <td className="py-3.5 px-3 font-semibold text-emerald-700">{st.presentDays} days</td>
                        <td className="py-3.5 px-3 font-semibold text-rose-600">{st.absentDays} days</td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-slate-900">{st.attendanceRate}%</span>
                            <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  st.attendanceRate >= 90 ? 'bg-emerald-500' : st.attendanceRate >= 75 ? 'bg-amber-500' : 'bg-rose-500'
                                }`}
                                style={{ width: `${Math.min(100, st.attendanceRate)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                              st.totalDaysRecorded === 0
                                ? 'bg-slate-100 text-slate-500'
                                : st.lateDays === 0
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                                : st.lateDays <= 2
                                ? 'bg-amber-50 text-amber-700 border border-amber-200/60'
                                : 'bg-rose-50 text-rose-700 border border-rose-200/60'
                            }`}
                          >
                            {st.lateDays > 0 && <Clock size={11} />}
                            {st.punctualityFlag}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">{st.remarks}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-slate-400">
                        No students or attendance roll calls found for this class and period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </ReportTableRegion>

            <ReportPagination
              page={attPage}
              totalItems={filteredAttendanceStudents.length}
              pageSize={attPageSize}
              onPageChange={setAttPage}
            />
          </div>
        </div>
      )}

      {/* SECTION 4: FEE DEBTOR AGING & FINANCIAL LEDGER */}
      {activeCategory === 'financial' && (
        <div className="space-y-6 min-w-0">
          {/* Session & Class Filters */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-xl">
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Academic Session</label>
                <select
                  value={finSessionId || 'all'}
                  onChange={(e) => {
                    const sid = e.target.value
                    setFinSessionId(sid)
                    fetchFinancialReport(sid, finClassId)
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white cursor-pointer"
                >
                  <option value="all">All Academic Sessions</option>
                  {financialData?.sessions?.map((s: any) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Filter by Class</label>
                <select
                  value={finClassId}
                  onChange={(e) => {
                    const cid = e.target.value
                    setFinClassId(cid)
                    fetchFinancialReport(finSessionId, cid)
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white cursor-pointer"
                >
                  <option value="all">All Classes</option>
                  {financialData?.classes?.map((c: any) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="relative w-full sm:w-64">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search debtor, invoice, class..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[38px] pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Tuition Invoiced"
              value={formatNaira(financialData?.revenueMetrics?.totalTuitionInvoiced)}
              subtext={`${financialData?.revenueMetrics?.totalInvoices ?? 0} Invoices Issued`}
              tone="slate"
            />
            <StatCard
              label="Total Collected"
              value={formatNaira(financialData?.revenueMetrics?.totalPaymentsCollected)}
              subtext={`${financialData?.revenueMetrics?.collectionEfficiency ?? 0}% Collection Efficiency`}
              tone="emerald"
            />
            <StatCard
              label="Outstanding Balance Due"
              value={formatNaira(financialData?.revenueMetrics?.outstandingBalanceDue)}
              subtext="Uncollected Debtors Portfolio"
              tone="rose"
            />
            <StatCard
              label="Active Debtors"
              value={`${financialData?.revenueMetrics?.uniqueDebtorCount ?? financialData?.debtors?.length ?? 0} Students`}
              subtext={`${financialData?.debtors?.length ?? 0} overdue invoices`}
              tone="amber"
            />
          </div>

          {/* Overdue Aging Buckets */}
          <div className="space-y-3">
            <h3 className="font-extrabold text-slate-900 text-sm">Overdue Fees Aging Schedule (Click to Filter Debtors)</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {(financialData?.agingSchedule || []).map((bucket: any) => {
                const isSelected = agingFilter === bucket.key
                return (
                  <button
                    key={bucket.key}
                    type="button"
                    onClick={() => setAgingFilter(agingFilter === bucket.key ? 'all' : bucket.key)}
                    className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                      isSelected ? 'ring-2 ring-indigo-600 bg-white border-indigo-300 shadow-sm' : 'bg-white border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="text-xs font-black text-slate-900">{bucket.range}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          bucket.riskColor === 'rose'
                            ? 'bg-rose-100 text-rose-700'
                            : bucket.riskColor === 'amber'
                            ? 'bg-amber-100 text-amber-700'
                            : bucket.riskColor === 'blue'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {bucket.riskLevel}
                      </span>
                    </div>
                    <p className="text-xl font-black text-slate-900 mt-2">{formatNaira(bucket.overdueBalance)}</p>
                    <p className="text-xs text-slate-500 mt-1">{bucket.studentCount} Invoices Overdue</p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Per-Class Arrears Summary */}
          {(financialData?.classSummary || []).length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
              <h3 className="font-extrabold text-slate-900 text-sm">Fee Billing & Arrears Summary by Class</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {financialData.classSummary.map((c: any) => (
                  <div key={c.className} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{c.className}</span>
                      <span className="text-[10px] font-bold text-slate-500">{c.debtorCount} debtors</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Invoiced: <strong className="text-slate-800">{formatNaira(c.invoiced)}</strong>
                    </p>
                    <p className="text-[11px] text-rose-700">
                      Balance Due: <strong>{formatNaira(c.outstanding)}</strong>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Debtor Drill-Down Ledger */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm">Student Debtor Drill-Down Ledger</h3>
                <p className="text-xs text-slate-500">Overdue balances, invoice line items, and parent reminder dispatch.</p>
              </div>
              {agingFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setAgingFilter('all')}
                  className="px-2.5 py-1 text-xs font-bold text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition cursor-pointer"
                >
                  Clear Filter ({agingFilter})
                </button>
              )}
            </div>

            <ReportTableRegion label="Student Debtor Ledger Table">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/70 border-b border-slate-100 text-[11px] uppercase tracking-wider font-extrabold text-slate-600">
                  <tr>
                    <th className="py-3 px-4">Student & Class</th>
                    <th className="py-3 px-3">Invoice</th>
                    <th className="py-3 px-3">Total Invoiced</th>
                    <th className="py-3 px-3">Paid</th>
                    <th className="py-3 px-3">Balance Due</th>
                    <th className="py-3 px-3">Overdue Aging</th>
                    <th className="py-3 px-4">Parent Contact & Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {pagedDebtors.length > 0 ? (
                    pagedDebtors.map((d: any) => (
                      <tr key={d.invoiceId} className="hover:bg-slate-50/60 transition">
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-900">{d.studentName}</p>
                          <p className="text-[11px] text-slate-500">{d.className} • {d.admissionNo}</p>
                        </td>
                        <td className="py-3.5 px-3 font-mono text-[11px] text-slate-600">
                          {d.invoiceNo}
                          <span className="block text-[10px] text-slate-400">{d.termLabel}</span>
                        </td>
                        <td className="py-3.5 px-3 font-semibold text-slate-800">{formatNaira(d.totalFee)}</td>
                        <td className="py-3.5 px-3 font-semibold text-emerald-700">{formatNaira(d.paidAmount)}</td>
                        <td className="py-3.5 px-3 font-black text-rose-600">{formatNaira(d.balance)}</td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              d.daysOverdue > 90
                                ? 'bg-rose-100 text-rose-700'
                                : d.daysOverdue > 60
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {d.daysOverdue} days ({d.agingBucket})
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <div>
                              <span className="block text-[11px] font-semibold text-slate-800">{d.parentName}</span>
                              <span className="block text-[11px] font-mono text-slate-500">{d.parentPhone}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSendReminder(d)}
                              disabled={reminderSending === d.invoiceId}
                              className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[10px] transition cursor-pointer inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              <MessageSquare size={10} />
                              {reminderSending === d.invoiceId ? 'Sending...' : 'Send Reminder'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-slate-400">
                        No outstanding fee debtors found matching the selected criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </ReportTableRegion>

            <ReportPagination
              page={debtorPage}
              totalItems={filteredDebtors.length}
              pageSize={debtorPageSize}
              onPageChange={setDebtorPage}
            />
          </div>

          {/* Financial Collections Ledger */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm">Recent Fee Collections Audit Ledger</h3>
                <p className="text-xs text-slate-500">Latest recorded fee receipts, payment channels, and references.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(financialData?.paymentMethods || []).map((pm: any) => (
                  <span key={pm.method} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
                    {pm.method}: {formatNaira(pm.totalAmount)} ({pm.count})
                  </span>
                ))}
              </div>
            </div>

            <ReportTableRegion label="Fee Collections Ledger Table">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/70 border-b border-slate-100 text-[11px] uppercase tracking-wider font-extrabold text-slate-600">
                  <tr>
                    <th className="py-3 px-4">Receipt No</th>
                    <th className="py-3 px-3">Student Name</th>
                    <th className="py-3 px-3">Amount</th>
                    <th className="py-3 px-3">Method</th>
                    <th className="py-3 px-4">Reference</th>
                    <th className="py-3 px-4">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {(financialData?.financialLedger || []).length > 0 ? (
                    financialData.financialLedger.map((tx: any) => (
                      <tr key={tx.paymentId} className="hover:bg-slate-50/60 transition">
                        <td className="py-3 px-4 font-mono font-bold text-indigo-600">{tx.receiptNo}</td>
                        <td className="py-3 px-3 font-bold text-slate-900">{tx.studentName}</td>
                        <td className="py-3 px-3 font-black text-emerald-700">{formatNaira(tx.amount)}</td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 capitalize">
                            {tx.paymentMethod}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-500">{tx.bankReference}</td>
                        <td className="py-3 px-4 text-slate-400 text-[11px]">{formatDateLabel(tx.paymentDate)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-slate-400">
                        No fee payments recorded in this session yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </ReportTableRegion>
          </div>
        </div>
      )}

      {/* SECTION 5: ADMISSIONS FUNNEL & DEMOGRAPHICS */}
      {activeCategory === 'admissions' && (
        <div className="space-y-6 min-w-0">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">Admissions Intake Funnel Progression</h3>
                <p className="text-xs text-slate-500">Live online application stages, direct desk admissions, and total session enrollments.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={admSessionId || 'all'}
                  onChange={(e) => {
                    const sid = e.target.value
                    setAdmSessionId(sid)
                    fetchAdmissionsReport(sid)
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white cursor-pointer"
                >
                  <option value="all">All Sessions</option>
                  {admissionsData?.sessions?.map((s: any) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold">
                  Overall Conversion Rate: {admissionsData?.funnel?.conversionRate ?? 0}%
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
              {[
                { stage: 'Total Intake Pool', count: admissionsData?.funnel?.totalPipelineLeads ?? 0, desc: 'Online + Direct desk', color: 'from-slate-700 to-slate-900 text-white' },
                { stage: 'Online Applications', count: admissionsData?.funnel?.onlineApplications ?? 0, desc: `${admissionsData?.funnel?.pendingReview ?? 0} pending review`, color: 'from-blue-600 to-indigo-700 text-white' },
                { stage: 'In Screening', count: admissionsData?.funnel?.screening ?? 0, desc: 'Evaluation / Test', color: 'from-indigo-600 to-purple-700 text-white' },
                { stage: 'Approved Online', count: admissionsData?.funnel?.approvedOnline ?? 0, desc: `${admissionsData?.funnel?.onlineApprovalRate ?? 0}% approval rate`, color: 'from-purple-600 to-pink-700 text-white' },
                { stage: 'Direct Admissions', count: admissionsData?.funnel?.directIntake ?? 0, desc: 'Admin desk onboarded', color: 'from-amber-600 to-orange-700 text-white' },
                { stage: 'Active Enrolled', count: admissionsData?.funnel?.enrolled ?? 0, desc: 'Seated in classrooms', color: 'from-emerald-600 to-teal-700 text-white' },
              ].map((step, idx) => (
                <div key={idx} className={`p-4 rounded-xl bg-gradient-to-br ${step.color} shadow-sm space-y-1`}>
                  <p className="text-[10px] font-bold uppercase tracking-wider opacity-90">{step.stage}</p>
                  <p className="text-2xl font-black">{step.count}</p>
                  <p className="text-[11px] opacity-80">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
              <h3 className="font-extrabold text-slate-900 text-sm">Cohort Gender Demographics</h3>
              <p className="text-xs text-slate-500">Gender split across {admissionsData?.demographics?.totalEnrolled ?? 0} enrolled pupils.</p>
              <div className="space-y-4 pt-2">
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-800 mb-1">
                    <span>Female ({admissionsData?.demographics?.femaleCount ?? 0})</span>
                    <span>{admissionsData?.demographics?.femalePercent ?? 0}%</span>
                  </div>
                  <div className="w-full h-3 bg-pink-100 rounded-full overflow-hidden">
                    <div className="h-full bg-pink-500 rounded-full" style={{ width: `${admissionsData?.demographics?.femalePercent ?? 0}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-800 mb-1">
                    <span>Male ({admissionsData?.demographics?.maleCount ?? 0})</span>
                    <span>{admissionsData?.demographics?.malePercent ?? 0}%</span>
                  </div>
                  <div className="w-full h-3 bg-blue-100 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: `${admissionsData?.demographics?.malePercent ?? 0}%` }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
              <h3 className="font-extrabold text-slate-900 text-sm">Classroom Seat Allocation & Capacity Utilization</h3>
              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                {(admissionsData?.classCapacities || []).map((cls: any) => (
                  <div key={cls.classId} className="p-3 rounded-xl border border-slate-100 bg-slate-50/60 space-y-2">
                    <div className="flex justify-between items-center text-xs gap-2">
                      <span className="font-bold text-slate-900 truncate">{cls.className}</span>
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full shrink-0 ${cls.isFull ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {cls.enrolledSeats} / {cls.capacity} ({cls.utilizationRate}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${cls.utilizationRate >= 95 ? 'bg-rose-500' : cls.utilizationRate >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                        style={{ width: `${Math.min(100, cls.utilizationRate)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm">Recent Online Admission Applications</h3>
                <p className="text-xs text-slate-500">Live online admission applicants sorted by application date.</p>
              </div>
            </div>
            <ReportTableRegion label="Recent Online Admission Applications Table">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/70 border-b border-slate-100 text-[11px] uppercase tracking-wider font-extrabold text-slate-600">
                  <tr>
                    <th className="py-3 px-4">Reference</th>
                    <th className="py-3 px-4">Applicant</th>
                    <th className="py-3 px-3">Target Class</th>
                    <th className="py-3 px-3">Gender</th>
                    <th className="py-3 px-3">Form Fee</th>
                    <th className="py-3 px-3">Apply Date</th>
                    <th className="py-3 px-4">Stage Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {(admissionsData?.recentApplications || []).length > 0 ? (
                    admissionsData.recentApplications.map((app: any) => (
                      <tr key={app.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-mono text-[11px] text-indigo-700">{app.referenceNo}</td>
                        <td className="py-3 px-4 font-bold text-slate-900">{app.applicantName}</td>
                        <td className="py-3 px-3">{app.targetClass}</td>
                        <td className="py-3 px-3">{app.gender}</td>
                        <td className="py-3 px-3">{app.paymentStatus} ({formatNaira(app.paymentAmount)})</td>
                        <td className="py-3 px-3 text-slate-500">{formatDateLabel(app.applyDate)}</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800">
                            {app.statusLabel}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-slate-400">
                        No online admissions submitted yet; direct enrollments are counted in the funnel above.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </ReportTableRegion>
          </div>
        </div>
      )}

      {/* SECTION 6: INVENTORY VALUATION, STOCK AT HAND & ITEMS SOLD */}
      {activeCategory === 'inventory' && (
        <InventoryValuationSection
          data={inventoryData}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          categoryFilter={invCategoryFilter}
          stockStatusFilter={invStockStatus}
          fromDate={invFromDate}
          toDate={invToDate}
          onExportSalesCsv={() => handleExportCsv('inventory-sales')}
          onFilterChange={(next) => {
            if (next.category !== undefined) setInvCategoryFilter(next.category)
            if (next.stockStatus !== undefined) setInvStockStatus(next.stockStatus)
            if (next.from !== undefined) setInvFromDate(next.from)
            if (next.to !== undefined) setInvToDate(next.to)
            fetchInventoryReport(next)
          }}
        />
      )}

      {/* SECTION 7: STAFF ATTENDANCE & PUNCTUALITY */}
      {activeCategory === 'staff' && (
        <div className="space-y-6 min-w-0">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Month</label>
                <select
                  value={staffMonth}
                  onChange={(e) => {
                    const m = e.target.value
                    setStaffMonth(m)
                    fetchStaffReport(m, staffYear)
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold bg-white cursor-pointer"
                >
                  <option value="all">All Months</option>
                  {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => (
                    <option key={i + 1} value={String(i + 1)}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Year</label>
                <select
                  value={staffYear}
                  onChange={(e) => {
                    const y = Number(e.target.value)
                    setStaffYear(y)
                    fetchStaffReport(staffMonth, y)
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold bg-white cursor-pointer"
                >
                  {[new Date().getFullYear() + 1, new Date().getFullYear(), new Date().getFullYear() - 1].map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-xl border border-indigo-100">
              Period: {staffData?.period || `${staffYear} Full Period`}
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Active Staff Roster" value={`${staffData?.summary?.totalStaff ?? 0} Personnel`} tone="slate" />
            <StatCard label="Cohort Punctuality" value={`${staffData?.summary?.avgPunctuality ?? 0}%`} tone="emerald" />
            <StatCard label="Staff Presence Rate" value={`${staffData?.summary?.avgPresenceRate ?? 0}%`} tone="indigo" />
            <StatCard label="Excused Leaves" value={`${staffData?.summary?.totalExcusedLeaves ?? 0} Days`} tone="amber" />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="font-extrabold text-slate-900 text-sm">Staff Attendance & Punctuality Audits</h3>
            </div>
            <ReportTableRegion label="Staff Attendance Audit Table">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/70 border-b border-slate-100 text-[11px] uppercase tracking-wider font-extrabold text-slate-600">
                  <tr>
                    <th className="py-3 px-4">Staff Member</th>
                    <th className="py-3 px-3">Role / Department</th>
                    <th className="py-3 px-3">Days Present</th>
                    <th className="py-3 px-3">Punctuality Rate</th>
                    <th className="py-3 px-3">Latest Clock-In</th>
                    <th className="py-3 px-3">Excused Leaves</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {(staffData?.staffLogs || []).length > 0 ? (
                    staffData.staffLogs.map((st: any) => (
                      <tr key={st.staffId} className="hover:bg-slate-50/60 transition">
                        <td className="py-3.5 px-4 font-bold text-slate-900">{st.name}</td>
                        <td className="py-3.5 px-3 text-slate-500">{st.role} • {st.department}</td>
                        <td className="py-3.5 px-3 font-semibold text-emerald-700">{st.daysPresent} / {st.totalWorkingDays}</td>
                        <td className="py-3.5 px-3 font-black text-slate-900">{st.punctualityRate}%</td>
                        <td className="py-3.5 px-3 font-mono text-[11px] text-slate-600">{st.avgClockIn}</td>
                        <td className="py-3.5 px-3 text-slate-500">{st.excusedLeaves} Days</td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800">
                            {st.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-slate-400">
                        No staff records found for this branch.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </ReportTableRegion>
          </div>
        </div>
      )}

      {/* SECTION 8: ACADEMIC PERFORMANCE */}
      {activeCategory === 'academic' && (
        <div className="space-y-6 min-w-0">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard label="Enrolled Students" value={comprehensiveData?.students?.totalStudents ?? 0} tone="slate" />
            <StatCard label="Overall Term Average" value={`${comprehensiveData?.examinations?.avgScore ?? 0}%`} tone="emerald" />
            <StatCard label="Marks Recorded" value={comprehensiveData?.examinations?.totalMarksRecorded ?? 0} tone="indigo" />
            <StatCard label="Grade A Count" value={`${comprehensiveData?.examinations?.gradeDistribution?.A ?? 0} Scores`} tone="amber" />
          </div>

          {(comprehensiveData?.examinations?.classByClass || []).length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
              <h3 className="font-extrabold text-slate-900 text-sm">Academic Examination Average by Class</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {comprehensiveData.examinations.classByClass.map((cls: any) => (
                  <div key={cls.className} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">{cls.className}</span>
                      <span className="font-black text-indigo-700">{cls.average}% avg</span>
                    </div>
                    <p className="text-[11px] text-slate-500">{cls.total} recorded subject marks</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 9: LIVE OSE EXECUTIVE INTELLIGENCE SUMMARY */}
      {activeCategory === 'ai-reports' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <div className="p-6 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white rounded-2xl space-y-4 shadow-md">
            <div className="flex items-center gap-2">
              <Sparkles size={22} className="text-amber-400" />
              <h4 className="font-extrabold text-base text-white">Live Executive School Intelligence Summary</h4>
            </div>
            <p className="text-sm text-slate-200 font-medium leading-relaxed">
              Your school currently tracks{' '}
              <strong>{comprehensiveData?.students?.totalStudents ?? 0}</strong> active enrolled students across{' '}
              <strong>{comprehensiveData?.students?.totalClasses ?? 0}</strong> classrooms with an overall recorded term score average of{' '}
              <strong>{comprehensiveData?.examinations?.avgScore ?? 0}%</strong>. Fee collections stand at{' '}
              <strong>{formatNaira(financialData?.revenueMetrics?.totalPaymentsCollected ?? comprehensiveData?.fees?.totalCollected)}</strong> (
              <strong>{financialData?.revenueMetrics?.collectionEfficiency ?? comprehensiveData?.fees?.collectionRate ?? 0}%</strong> efficiency), with{' '}
              <strong>{formatNaira(financialData?.revenueMetrics?.outstandingBalanceDue ?? comprehensiveData?.fees?.totalOutstanding)}</strong> outstanding across{' '}
              <strong>{financialData?.debtors?.length ?? 0}</strong> overdue invoices. Inventory holds{' '}
              <strong>{(inventoryData?.summary?.totalStockUnitsOnHand ?? 0).toLocaleString()}</strong> units at hand (cost book value{' '}
              <strong>{formatNaira(inventoryData?.summary?.totalAssetBookValue)}</strong>, items sold revenue{' '}
              <strong>{formatNaira(inventoryData?.summary?.totalSalesRevenue)}</strong>), with{' '}
              <strong>{inventoryData?.summary?.lowStockCount ?? 0}</strong> low/out-of-stock item alert(s).
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
              <div className="p-3 bg-white/10 rounded-xl">
                <span className="text-slate-400 text-[10px] uppercase font-bold">Recorded Attendance</span>
                <p className="text-emerald-400 font-black text-base mt-0.5">
                  {comprehensiveData?.attendance?.attendanceRate ?? 0}%
                </p>
              </div>
              <div className="p-3 bg-white/10 rounded-xl">
                <span className="text-slate-400 text-[10px] uppercase font-bold">Fee Collection Rate</span>
                <p className="text-emerald-400 font-black text-base mt-0.5">
                  {financialData?.revenueMetrics?.collectionEfficiency ?? comprehensiveData?.fees?.collectionRate ?? 0}%
                </p>
              </div>
              <div className="p-3 bg-white/10 rounded-xl">
                <span className="text-slate-400 text-[10px] uppercase font-bold">Staff Punctuality</span>
                <p className="text-emerald-400 font-black text-base mt-0.5">
                  {staffData?.summary?.avgPunctuality ?? 0}%
                </p>
              </div>
              <div className="p-3 bg-white/10 rounded-xl">
                <span className="text-slate-400 text-[10px] uppercase font-bold">Stock Alerts</span>
                <p className="text-amber-400 font-black text-base mt-0.5">
                  {inventoryData?.summary?.lowStockCount ?? 0} Item(s)
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
