'use client'

import React, { useEffect, useState, useCallback } from 'react'
import {
  FileSpreadsheet,
  FileText,
  Download,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Search,
  Calendar,
  Eye,
  X,
  Scale,
  BookOpen,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Landmark,
  Layers,
  ListChecks,
  Loader2,
} from 'lucide-react'
import { apiSlice, endpoints } from '@/lib/apiSlice'
import { toast } from 'sonner'

export type ReportKey =
  | 'trial-balance'
  | 'general-ledger'
  | 'income-account'
  | 'expenses-account'
  | 'income-expenses'
  | 'account-statement'
  | 'balance-sheet'
  | 'transactions'

const REPORT_TABS: Array<{ key: ReportKey; label: string; icon: any; shortDesc: string }> = [
  { key: 'trial-balance', label: '1. Trial Balance', icon: Scale, shortDesc: 'Debit & credit balance verification' },
  { key: 'general-ledger', label: '2. General Ledger', icon: BookOpen, shortDesc: 'Account-by-account running ledger' },
  { key: 'income-account', label: '3. Income Account', icon: TrendingUp, shortDesc: 'Categorized school income & fee receipts' },
  { key: 'expenses-account', label: '4. Expenses Account', icon: TrendingDown, shortDesc: 'Categorized operational expenditure' },
  { key: 'income-expenses', label: '5. Income & Expenses', icon: BarChart3, shortDesc: 'Surplus / deficit & receivables summary' },
  { key: 'account-statement', label: '6. Account Statement', icon: Landmark, shortDesc: 'Cash / Bank / Gateway running statement' },
  { key: 'balance-sheet', label: '7. Balance Sheet', icon: Layers, shortDesc: 'Assets = Liabilities + Equity as-at date' },
  { key: 'transactions', label: '8. Transaction Report', icon: ListChecks, shortDesc: 'Searchable audit register & detail drill-down' },
]

const fmtMoney = (val: unknown) =>
  `₦${Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const fmtDate = (val: unknown) => {
  if (!val) return '—'
  const d = new Date(String(val))
  return Number.isNaN(d.getTime()) ? String(val) : d.toISOString().split('T')[0]
}

interface FinancialReportsViewerProps {
  sessions: Array<{ id: number; schoolYear: string; isCurrent?: boolean }>
  classes: Array<{ id: number; name: string }>
  coaAccounts: Array<{ id: number; code: string; name: string; accountType: string }>
  financialAccounts: Array<{ id: number; name: string; accountType: string; glAccountId: number; currentBalance?: number }>
  initialReport?: ReportKey
}

export function FinancialReportsViewer({
  sessions,
  classes,
  coaAccounts,
  financialAccounts,
  initialReport = 'trial-balance',
}: FinancialReportsViewerProps) {
  const [activeReport, setActiveReport] = useState<ReportKey>(initialReport)
  const [period, setPeriod] = useState<string>('all')
  const [startDate, setStartDate] = useState<string>(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0])
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [asAtDate, setAsAtDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [sessionId, setSessionId] = useState<string>('all')
  const [termId, setTermId] = useState<string>('all')
  const [accountId, setAccountId] = useState<string>('all')
  const [financialAccountId, setFinancialAccountId] = useState<string>('')
  const [classId, setClassId] = useState<string>('all')
  const [txType, setTxType] = useState<string>('all')
  const [txStatus, setTxStatus] = useState<string>('all')
  const [paymentMethod, setPaymentMethod] = useState<string>('all')
  const [search, setSearch] = useState<string>('')

  const [reportData, setReportData] = useState<any | null>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const [exportingFormat, setExportingFormat] = useState<string | null>(null)

  // Transaction Detail Modal
  const [detailModal, setDetailModal] = useState<{ open: boolean; loading: boolean; data: any | null }>({
    open: false,
    loading: false,
    data: null,
  })

  useEffect(() => {
    if (!financialAccountId && financialAccounts.length > 0) {
      setFinancialAccountId(String(financialAccounts[0].id))
    }
  }, [financialAccounts, financialAccountId])

  const buildQueryString = useCallback(() => {
    const params = new URLSearchParams()
    if (activeReport === 'balance-sheet') {
      if (asAtDate) params.set('asAtDate', asAtDate)
    } else {
      params.set('period', period)
      if (period === 'custom' || period === 'daily' || period === 'weekly' || period === 'monthly' || period === 'yearly') {
        if (startDate) params.set('startDate', startDate)
        if (endDate && (period === 'custom' || period === 'weekly')) params.set('endDate', endDate)
      }
      if (sessionId && sessionId !== 'all') params.set('sessionId', sessionId)
      if (termId && termId !== 'all') params.set('termId', termId)
    }
    if (activeReport === 'general-ledger' && accountId !== 'all') params.set('accountId', accountId)
    if (activeReport === 'account-statement' && financialAccountId) params.set('financialAccountId', financialAccountId)
    if (activeReport === 'transactions') {
      if (classId !== 'all') params.set('classId', classId)
      if (txType !== 'all') params.set('transactionType', txType)
      if (txStatus !== 'all') params.set('status', txStatus)
      if (paymentMethod !== 'all') params.set('paymentMethod', paymentMethod)
      if (search.trim()) params.set('search', search.trim())
    }
    const qs = params.toString()
    return qs ? `?${qs}` : ''
  }, [
    activeReport,
    period,
    startDate,
    endDate,
    asAtDate,
    sessionId,
    termId,
    accountId,
    financialAccountId,
    classId,
    txType,
    txStatus,
    paymentMethod,
    search,
  ])

  const fetchReport = useCallback(async () => {
    setLoading(true)
    try {
      const qs = buildQueryString()
      const res = await apiSlice.get<{ success: boolean; data: any }>(
        endpoints.admin.accountingReport(activeReport, qs)
      )
      if (res?.success) {
        setReportData(res.data)
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to generate financial report.')
    } finally {
      setLoading(false)
    }
  }, [activeReport, buildQueryString])

  useEffect(() => {
    fetchReport()
  }, [fetchReport])

  const handleExport = async (format: 'pdf' | 'xlsx' | 'csv') => {
    setExportingFormat(format)
    try {
      const qs = buildQueryString()
      const stamp = new Date().toISOString().split('T')[0]
      await apiSlice.download(
        endpoints.admin.accountingReportExport(activeReport, format, qs),
        `${activeReport}-${stamp}.${format}`
      )
      toast.success(`Exported ${activeReport.replace('-', ' ')} as ${format.toUpperCase()}.`)
    } catch (err: any) {
      toast.error(err?.message || `Failed to export ${format.toUpperCase()}.`)
    } finally {
      setExportingFormat(null)
    }
  }

  const openTransactionDetail = async (sourceType: string, sourceId: number) => {
    setDetailModal({ open: true, loading: true, data: null })
    try {
      const res = await apiSlice.get<{ success: boolean; data: any }>(
        endpoints.admin.accountingTransactionDetail(sourceType, sourceId)
      )
      setDetailModal({ open: true, loading: false, data: res.data })
    } catch (err: any) {
      toast.error(err?.message || 'Could not load transaction detail.')
      setDetailModal({ open: false, loading: false, data: null })
    }
  }

  return (
    <div className="space-y-5">
      {/* 8-Report Selector Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {REPORT_TABS.map((tab) => {
          const Icon = tab.icon
          const active = activeReport === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveReport(tab.key)}
              className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs">
                <Icon size={15} className={active ? 'text-sky-400' : 'text-slate-500'} />
                <span className="truncate">{tab.label}</span>
              </div>
              <p className={`text-[10px] mt-1 truncate ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                {tab.shortDesc}
              </p>
            </button>
          )
        })}
      </div>

      {/* Period, Filter & Export Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-end gap-2.5">
            {activeReport === 'balance-sheet' ? (
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">As-At Date</label>
                <input
                  type="date"
                  value={asAtDate}
                  onChange={(e) => setAsAtDate(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 font-semibold"
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Period</label>
                  <select
                    value={period}
                    onChange={(e) => setPeriod(e.target.value)}
                    className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 font-semibold"
                  >
                    <option value="all">All Time</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="termly">Termly (Session + Term)</option>
                    <option value="yearly">Yearly</option>
                    <option value="custom">Custom Range</option>
                  </select>
                </div>

                {(period === 'custom' || period === 'daily' || period === 'monthly' || period === 'yearly') && (
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      {period === 'custom' ? 'Start Date' : 'Reference Date'}
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
                    />
                  </div>
                )}

                {(period === 'custom' || period === 'weekly') && (
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">End Date</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Session</label>
                  <select
                    value={sessionId}
                    onChange={(e) => setSessionId(e.target.value)}
                    className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 font-medium"
                  >
                    <option value="all">All Sessions</option>
                    {sessions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.schoolYear} {s.isCurrent ? '(Current)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Term</label>
                  <select
                    value={termId}
                    onChange={(e) => setTermId(e.target.value)}
                    className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 font-medium"
                  >
                    <option value="all">All Terms</option>
                    <option value="1">First Term</option>
                    <option value="2">Second Term</option>
                    <option value="3">Third Term</option>
                  </select>
                </div>
              </>
            )}

            {activeReport === 'general-ledger' && (
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Ledger Account</label>
                <select
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 max-w-[220px]"
                >
                  <option value="all">All Active Accounts</option>
                  {coaAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} — {a.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeReport === 'account-statement' && (
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Cash / Bank / Gateway</label>
                <select
                  value={financialAccountId}
                  onChange={(e) => setFinancialAccountId(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 font-semibold min-w-[210px]"
                >
                  {financialAccounts.map((fa) => (
                    <option key={fa.id} value={fa.id}>
                      {fa.name} ({fa.accountType})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Export Buttons: PDF, Excel, CSV + Refresh */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={fetchReport}
              disabled={loading}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
            <button
              type="button"
              onClick={() => handleExport('pdf')}
              disabled={exportingFormat !== null}
              className="px-3 py-1.5 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {exportingFormat === 'pdf' ? <Loader2 size={13} className="animate-spin" /> : <FileText size={13} />}
              PDF
            </button>
            <button
              type="button"
              onClick={() => handleExport('xlsx')}
              disabled={exportingFormat !== null}
              className="px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {exportingFormat === 'xlsx' ? <Loader2 size={13} className="animate-spin" /> : <FileSpreadsheet size={13} />}
              Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => handleExport('csv')}
              disabled={exportingFormat !== null}
              className="px-3 py-1.5 text-xs font-bold rounded-lg bg-slate-800 hover:bg-slate-900 text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {exportingFormat === 'csv' ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
              CSV
            </button>
          </div>
        </div>

        {/* Transaction Report Specific Filters */}
        {activeReport === 'transactions' && (
          <div className="pt-2 border-t border-slate-100 grid grid-cols-2 md:grid-cols-5 gap-2">
            <div className="relative col-span-2 md:col-span-1">
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ref, payer, desc..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
              />
            </div>
            <select
              value={txType}
              onChange={(e) => setTxType(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
            >
              <option value="all">All Types</option>
              <option value="FEE_PAYMENT">Fee Payment</option>
              <option value="OTHER_INCOME">Other Income</option>
              <option value="EXPENSE">Expense</option>
              <option value="FEE_REFUND">Fee Refund</option>
              <option value="FEE_DISCOUNT">Fee Discount</option>
              <option value="FEE_WAIVER">Fee Waiver</option>
              <option value="OPENING_BALANCE">Opening Balance</option>
              <option value="MANUAL_JOURNAL">Journal Entry</option>
              <option value="REVERSAL">Reversal</option>
            </select>
            <select
              value={txStatus}
              onChange={(e) => setTxStatus(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
            >
              <option value="all">All Statuses</option>
              <option value="SUCCESSFUL">Successful / Posted</option>
              <option value="PENDING">Pending</option>
              <option value="FAILED">Failed</option>
              <option value="REVERSED">Reversed</option>
              <option value="REFUNDED">Refunded</option>
            </select>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
            >
              <option value="all">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
            >
              <option value="all">All Methods</option>
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="POS">POS</option>
              <option value="Online">Online Gateway</option>
              <option value="Cheque">Cheque</option>
            </select>
          </div>
        )}
      </div>

      {/* Report Content Body */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center gap-2 text-slate-500">
            <Loader2 size={28} className="animate-spin text-blue-600" />
            <p className="text-xs font-semibold">Computing live ledger report...</p>
          </div>
        ) : !reportData ? (
          <div className="p-10 text-center text-sm text-slate-500">No report data loaded.</div>
        ) : (
          <div className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">{reportData.title}</h3>
                <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                  <Calendar size={12} /> {reportData.period?.label || 'All Time'} • Generated {new Date(reportData.generatedAt).toLocaleString()}
                </p>
              </div>
              {activeReport === 'trial-balance' && (
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                    reportData.totals?.isBalanced
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {reportData.totals?.isBalanced ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                  {reportData.totals?.isBalanced
                    ? 'BALANCED (Total Debits = Total Credits)'
                    : `IMBALANCE DETECTED: ${fmtMoney(reportData.totals?.difference)}`}
                </span>
              )}
              {activeReport === 'balance-sheet' && (
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                    reportData.equation?.isBalanced
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {reportData.equation?.isBalanced ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                  {reportData.equation?.isBalanced
                    ? 'BALANCED (Assets = Liabilities + Equity)'
                    : `OUT OF BALANCE: ${fmtMoney(reportData.equation?.difference)}`}
                </span>
              )}
            </div>

            {/* 1. TRIAL BALANCE */}
            {activeReport === 'trial-balance' && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-y border-slate-200 text-slate-600 uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3 text-left">Code</th>
                      <th className="py-2.5 px-3 text-left">Account Name</th>
                      <th className="py-2.5 px-3 text-left">Type</th>
                      <th className="py-2.5 px-3 text-right">Debit Balance</th>
                      <th className="py-2.5 px-3 text-right">Credit Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(reportData.rows || []).map((r: any) => (
                      <tr key={r.accountId} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-mono font-semibold text-slate-700">{r.code}</td>
                        <td className="py-2 px-3 font-semibold text-slate-900">{r.name}</td>
                        <td className="py-2 px-3">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">
                            {r.accountType}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right font-mono">{r.debitBalance > 0 ? fmtMoney(r.debitBalance) : '—'}</td>
                        <td className="py-2 px-3 text-right font-mono">{r.creditBalance > 0 ? fmtMoney(r.creditBalance) : '—'}</td>
                      </tr>
                    ))}
                    <tr className="bg-slate-900 text-white font-extrabold">
                      <td colSpan={3} className="py-2.5 px-3">TOTAL TRIAL BALANCE</td>
                      <td className="py-2.5 px-3 text-right font-mono">{fmtMoney(reportData.totals?.totalDebits)}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{fmtMoney(reportData.totals?.totalCredits)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* 2. GENERAL LEDGER */}
            {activeReport === 'general-ledger' && (
              <div className="space-y-4">
                {(reportData.accounts || []).length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No ledger entries recorded for this period.</p>
                ) : (
                  (reportData.accounts || []).map((acc: any) => (
                    <div key={acc.accountId} className="border border-slate-200 rounded-xl overflow-hidden">
                      <div className="bg-slate-50 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200">
                        <div className="font-bold text-xs text-slate-900">
                          <span className="font-mono text-blue-700 mr-2">{acc.code}</span>
                          {acc.name}{' '}
                          <span className="ml-1 text-[10px] uppercase text-slate-500">({acc.accountType})</span>
                        </div>
                        <div className="flex items-center gap-4 text-[11px]">
                          <span>Opening: <strong className="font-mono">{fmtMoney(acc.openingBalance)}</strong></span>
                          <span>Closing: <strong className="font-mono text-slate-900">{fmtMoney(acc.closingBalance)}</strong></span>
                        </div>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="bg-white border-b border-slate-100 text-[10px] uppercase text-slate-500">
                            <tr>
                              <th className="py-2 px-3 text-left">Date</th>
                              <th className="py-2 px-3 text-left">Ref</th>
                              <th className="py-2 px-3 text-left">Description</th>
                              <th className="py-2 px-3 text-right">Debit</th>
                              <th className="py-2 px-3 text-right">Credit</th>
                              <th className="py-2 px-3 text-right">Running Bal</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {(acc.entries || []).map((e: any) => (
                              <tr key={e.lineId} className="hover:bg-slate-50">
                                <td className="py-1.5 px-3 whitespace-nowrap">{fmtDate(e.date)}</td>
                                <td className="py-1.5 px-3 font-mono text-[11px]">{e.reference}</td>
                                <td className="py-1.5 px-3 text-slate-700">{e.description}</td>
                                <td className="py-1.5 px-3 text-right font-mono">{e.debit > 0 ? fmtMoney(e.debit) : '—'}</td>
                                <td className="py-1.5 px-3 text-right font-mono">{e.credit > 0 ? fmtMoney(e.credit) : '—'}</td>
                                <td className="py-1.5 px-3 text-right font-mono font-bold">{fmtMoney(e.runningBalance)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* 3. INCOME ACCOUNT */}
            {activeReport === 'income-account' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <p className="text-[10px] font-bold uppercase text-emerald-700">Gross Operating Income</p>
                    <p className="text-lg font-extrabold text-emerald-900 mt-1">{fmtMoney(reportData.totals?.grossIncome)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                    <p className="text-[10px] font-bold uppercase text-amber-700">Discounts & Waivers</p>
                    <p className="text-lg font-extrabold text-amber-900 mt-1">{fmtMoney(reportData.totals?.discountsAndWaivers)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                    <p className="text-[10px] font-bold uppercase text-blue-700">Net School Income</p>
                    <p className="text-lg font-extrabold text-blue-900 mt-1">{fmtMoney(reportData.totals?.netIncome)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-100 border border-slate-200">
                    <p className="text-[10px] font-bold uppercase text-slate-600">PTA / Trust Held (Liability)</p>
                    <p className="text-lg font-extrabold text-slate-900 mt-1">{fmtMoney(reportData.thirdPartyTrust?.totalHeld)}</p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 border-y border-slate-200 text-[10px] uppercase text-slate-600">
                      <tr>
                        <th className="py-2 px-3 text-left">Code</th>
                        <th className="py-2 px-3 text-left">Income Category</th>
                        <th className="py-2 px-3 text-right">Entries</th>
                        <th className="py-2 px-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(reportData.categories || []).map((c: any) => (
                        <tr key={c.accountId}>
                          <td className="py-2 px-3 font-mono">{c.code}</td>
                          <td className="py-2 px-3 font-semibold text-slate-900">{c.category}</td>
                          <td className="py-2 px-3 text-right">{c.transactionCount}</td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700">{fmtMoney(c.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 4. EXPENSES ACCOUNT */}
            {activeReport === 'expenses-account' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-rose-700">Total Operating Expenses</span>
                  <span className="text-xl font-extrabold text-rose-900">{fmtMoney(reportData.totals?.totalExpenses)}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 border-y border-slate-200 text-[10px] uppercase text-slate-600">
                      <tr>
                        <th className="py-2 px-3 text-left">Code</th>
                        <th className="py-2 px-3 text-left">Expense Category</th>
                        <th className="py-2 px-3 text-right">Entries</th>
                        <th className="py-2 px-3 text-right">Total Spent</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(reportData.categories || []).map((c: any) => (
                        <tr key={c.accountId}>
                          <td className="py-2 px-3 font-mono">{c.code}</td>
                          <td className="py-2 px-3 font-semibold text-slate-900">{c.category}</td>
                          <td className="py-2 px-3 text-right">{c.transactionCount}</td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-rose-700">{fmtMoney(c.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 5. INCOME & EXPENSES REPORT */}
            {activeReport === 'income-expenses' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                    <p className="text-[10px] font-bold uppercase text-emerald-700">Total Net Income</p>
                    <p className="text-xl font-extrabold text-emerald-900 mt-1">{fmtMoney(reportData.totals?.totalIncome)}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
                    <p className="text-[10px] font-bold uppercase text-rose-700">Total Expenses</p>
                    <p className="text-xl font-extrabold text-rose-900 mt-1">{fmtMoney(reportData.totals?.totalExpenses)}</p>
                  </div>
                  <div
                    className={`p-4 rounded-xl border ${
                      (reportData.totals?.netSurplusOrDeficit || 0) >= 0
                        ? 'bg-blue-50 border-blue-200 text-blue-900'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}
                  >
                    <p className="text-[10px] font-bold uppercase opacity-75">
                      {(reportData.totals?.netSurplusOrDeficit || 0) >= 0 ? 'Net Operating Surplus' : 'Net Operating Deficit'}
                    </p>
                    <p className="text-xl font-extrabold mt-1">{fmtMoney(reportData.totals?.netSurplusOrDeficit)}</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-slate-200 rounded-xl p-3">
                    <h4 className="text-xs font-extrabold text-emerald-800 uppercase mb-2">Income Breakdown</h4>
                    <div className="space-y-1.5">
                      {(reportData.incomeSummary || []).map((i: any) => (
                        <div key={i.code} className="flex justify-between text-xs">
                          <span className="text-slate-700">{i.code} — {i.category}</span>
                          <span className="font-mono font-bold">{fmtMoney(i.total)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="border border-slate-200 rounded-xl p-3">
                    <h4 className="text-xs font-extrabold text-rose-800 uppercase mb-2">Expenses Breakdown</h4>
                    <div className="space-y-1.5">
                      {(reportData.expenseSummary || []).map((e: any) => (
                        <div key={e.code} className="flex justify-between text-xs">
                          <span className="text-slate-700">{e.code} — {e.category}</span>
                          <span className="font-mono font-bold">{fmtMoney(e.total)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                {reportData.receivablesSummary && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    <div><span className="text-slate-500 block text-[10px] uppercase font-bold">Fees Billed</span><strong className="font-mono">{fmtMoney(reportData.receivablesSummary.totalBilled)}</strong></div>
                    <div><span className="text-slate-500 block text-[10px] uppercase font-bold">Fees Collected</span><strong className="font-mono text-emerald-700">{fmtMoney(reportData.receivablesSummary.totalCollected)}</strong></div>
                    <div><span className="text-slate-500 block text-[10px] uppercase font-bold">Outstanding Fees</span><strong className="font-mono text-amber-700">{fmtMoney(reportData.receivablesSummary.totalOutstanding)}</strong></div>
                    <div><span className="text-slate-500 block text-[10px] uppercase font-bold">Fee Refunds</span><strong className="font-mono text-rose-700">{fmtMoney(reportData.receivablesSummary.totalRefunded)}</strong></div>
                  </div>
                )}
              </div>
            )}

            {/* 6. ACCOUNT STATEMENT */}
            {activeReport === 'account-statement' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[10px] font-bold uppercase text-slate-500">Opening Balance</p>
                    <p className="text-base font-extrabold text-slate-900 mt-0.5">{fmtMoney(reportData.balances?.openingBalance)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <p className="text-[10px] font-bold uppercase text-emerald-700">Total Money In</p>
                    <p className="text-base font-extrabold text-emerald-900 mt-0.5">{fmtMoney(reportData.balances?.totalMoneyIn)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                    <p className="text-[10px] font-bold uppercase text-rose-700">Total Money Out</p>
                    <p className="text-base font-extrabold text-rose-900 mt-0.5">{fmtMoney(reportData.balances?.totalMoneyOut)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                    <p className="text-[10px] font-bold uppercase text-blue-700">Closing Balance</p>
                    <p className="text-base font-extrabold text-blue-900 mt-0.5">{fmtMoney(reportData.balances?.closingBalance)}</p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 border-y border-slate-200 text-[10px] uppercase text-slate-600">
                      <tr>
                        <th className="py-2 px-3 text-left">Date</th>
                        <th className="py-2 px-3 text-left">Reference</th>
                        <th className="py-2 px-3 text-left">Description</th>
                        <th className="py-2 px-3 text-right">Money In</th>
                        <th className="py-2 px-3 text-right">Money Out</th>
                        <th className="py-2 px-3 text-right">Running Bal</th>
                        <th className="py-2 px-3 text-center">Reconciled</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(reportData.rows || []).map((r: any) => (
                        <tr key={r.lineId} className="hover:bg-slate-50">
                          <td className="py-2 px-3 whitespace-nowrap">{fmtDate(r.date)}</td>
                          <td className="py-2 px-3 font-mono text-[11px]">{r.reference}</td>
                          <td className="py-2 px-3 text-slate-700">{r.description}</td>
                          <td className="py-2 px-3 text-right font-mono text-emerald-700">{r.moneyIn > 0 ? fmtMoney(r.moneyIn) : '—'}</td>
                          <td className="py-2 px-3 text-right font-mono text-rose-700">{r.moneyOut > 0 ? fmtMoney(r.moneyOut) : '—'}</td>
                          <td className="py-2 px-3 text-right font-mono font-bold">{fmtMoney(r.runningBalance)}</td>
                          <td className="py-2 px-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                r.reconciliationStatus === 'RECONCILED'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {r.reconciliationStatus}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 7. BALANCE SHEET */}
            {activeReport === 'balance-sheet' && (
              <div className="space-y-4">
                {!reportData.equation?.isBalanced && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <AlertTriangle size={15} /> Accounting Equation Imbalance Diagnostic
                    </p>
                    <p>
                      Assets ({fmtMoney(reportData.equation?.totalAssets)}) ≠ Liabilities + Equity ({fmtMoney(reportData.equation?.totalLiabilitiesAndEquity)}). Difference: {fmtMoney(reportData.equation?.difference)}.
                    </p>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* ASSETS */}
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="bg-slate-900 text-white px-4 py-2.5 flex justify-between text-xs font-extrabold">
                      <span>ASSETS</span>
                      <span className="font-mono">{fmtMoney(reportData.sections?.assets?.total)}</span>
                    </div>
                    <div className="p-3 space-y-2 text-xs">
                      {(reportData.sections?.assets?.items || []).map((a: any) => (
                        <div key={a.accountId} className="flex justify-between py-1 border-b border-slate-100 last:border-0">
                          <span><span className="font-mono text-slate-500 mr-1.5">{a.code}</span>{a.name}</span>
                          <span className="font-mono font-bold">{fmtMoney(a.balance)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* LIABILITIES & EQUITY */}
                  <div className="space-y-4">
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <div className="bg-amber-900 text-white px-4 py-2.5 flex justify-between text-xs font-extrabold">
                        <span>LIABILITIES</span>
                        <span className="font-mono">{fmtMoney(reportData.sections?.liabilities?.total)}</span>
                      </div>
                      <div className="p-3 space-y-2 text-xs">
                        {(reportData.sections?.liabilities?.items || []).map((l: any) => (
                          <div key={l.accountId} className="flex justify-between py-1 border-b border-slate-100 last:border-0">
                            <span>
                              <span className="font-mono text-slate-500 mr-1.5">{l.code}</span>
                              {l.name}
                              {l.isThirdPartyTrust && (
                                <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">TRUST</span>
                              )}
                            </span>
                            <span className="font-mono font-bold">{fmtMoney(l.balance)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <div className="bg-blue-900 text-white px-4 py-2.5 flex justify-between text-xs font-extrabold">
                        <span>EQUITY & ACCUMULATED FUNDS</span>
                        <span className="font-mono">{fmtMoney(reportData.sections?.equity?.total)}</span>
                      </div>
                      <div className="p-3 space-y-2 text-xs">
                        {(reportData.sections?.equity?.items || []).map((eq: any, idx: number) => (
                          <div key={eq.accountId || eq.code || idx} className={`flex justify-between py-1 border-b border-slate-100 last:border-0 ${eq.code === 'SURPLUS' ? 'font-bold text-blue-900' : ''}`}>
                            <span><span className="font-mono text-slate-500 mr-1.5">{eq.code}</span>{eq.name}</span>
                            <span className="font-mono font-bold">{fmtMoney(eq.balance)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 8. TRANSACTION REPORT */}
            {activeReport === 'transactions' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold uppercase text-slate-500 block">Transactions</span>
                    <strong className="text-base font-extrabold">{reportData.totals?.count || 0}</strong>
                    <span className="block text-[10px] text-slate-500">
                      {reportData.totals?.pendingOrFailedCount || 0} pending/failed (excluded from cash totals)
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <span className="text-[10px] font-bold uppercase text-emerald-700 block">Completed Money In</span>
                    <strong className="text-base font-extrabold text-emerald-900">{fmtMoney(reportData.totals?.totalMoneyIn)}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                    <span className="text-[10px] font-bold uppercase text-rose-700 block">Completed Money Out</span>
                    <strong className="text-base font-extrabold text-rose-900">{fmtMoney(reportData.totals?.totalMoneyOut)}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                    <span className="text-[10px] font-bold uppercase text-blue-700 block">Net Movement</span>
                    <strong className="text-base font-extrabold text-blue-900">{fmtMoney(reportData.totals?.netMovement)}</strong>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 border-y border-slate-200 text-[10px] uppercase text-slate-600">
                      <tr>
                        <th className="py-2 px-2.5 text-left">Date</th>
                        <th className="py-2 px-2.5 text-left">Reference</th>
                        <th className="py-2 px-2.5 text-left">Type</th>
                        <th className="py-2 px-2.5 text-left">Payer / Payee</th>
                        <th className="py-2 px-2.5 text-left">Category</th>
                        <th className="py-2 px-2.5 text-left">Method</th>
                        <th className="py-2 px-2.5 text-right">Amount</th>
                        <th className="py-2 px-2.5 text-center">Status</th>
                        <th className="py-2 px-2.5 text-right">Detail</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(reportData.transactions || []).map((tx: any) => (
                        <tr key={tx.id} className="hover:bg-slate-50">
                          <td className="py-2 px-2.5 whitespace-nowrap">{fmtDate(tx.date)}</td>
                          <td className="py-2 px-2.5 font-mono text-[11px]">{tx.reference}</td>
                          <td className="py-2 px-2.5 font-semibold text-slate-800">{tx.type}</td>
                          <td className="py-2 px-2.5 text-slate-700">{tx.payerPayee}</td>
                          <td className="py-2 px-2.5 text-slate-600">{tx.category}</td>
                          <td className="py-2 px-2.5 text-slate-600">{tx.paymentMethod}</td>
                          <td className="py-2 px-2.5 text-right font-mono font-bold">
                            {tx.moneyOut > 0 ? (
                              <span className="text-rose-700">-{fmtMoney(tx.amount)}</span>
                            ) : tx.moneyIn > 0 ? (
                              <span className="text-emerald-700">+{fmtMoney(tx.amount)}</span>
                            ) : (
                              <span>{fmtMoney(tx.amount)}</span>
                            )}
                          </td>
                          <td className="py-2 px-2.5 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                tx.status === 'SUCCESSFUL'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : tx.status === 'PENDING'
                                    ? 'bg-amber-100 text-amber-800'
                                    : tx.status === 'REVERSED' || tx.status === 'FAILED'
                                      ? 'bg-rose-100 text-rose-700'
                                      : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {tx.status}
                            </span>
                          </td>
                          <td className="py-2 px-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => openTransactionDetail(tx.sourceType, tx.sourceId)}
                              className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 cursor-pointer"
                              title="View full ledger & audit trail"
                            >
                              <Eye size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Transaction Detail & Double-Entry Audit Modal */}
      {detailModal.open && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="font-extrabold text-slate-900">Transaction Detail & Ledger Audit</h4>
              <button
                type="button"
                onClick={() => setDetailModal({ open: false, loading: false, data: null })}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            {detailModal.loading ? (
              <div className="py-10 flex justify-center"><Loader2 className="animate-spin text-blue-600" /></div>
            ) : detailModal.data ? (
              <div className="space-y-4 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 gap-2">
                  <div><span className="text-slate-500">Source Type:</span> <strong>{detailModal.data.sourceType}</strong></div>
                  <div><span className="text-slate-500">Status:</span> <strong>{detailModal.data.record?.status || detailModal.data.record?.approvalStatus}</strong></div>
                  <div><span className="text-slate-500">Reference:</span> <strong className="font-mono">{detailModal.data.record?.reference || detailModal.data.record?.referenceNo || detailModal.data.record?.entryNo}</strong></div>
                  <div><span className="text-slate-500">Amount:</span> <strong className="font-mono">{fmtMoney(detailModal.data.record?.amount || 0)}</strong></div>
                </div>
                {detailModal.data.journalEntry && (
                  <div className="space-y-2">
                    <h5 className="font-bold text-slate-800">Posted Double-Entry Journal ({detailModal.data.journalEntry.entryNo})</h5>
                    <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
                      <thead className="bg-slate-100 text-[10px] uppercase">
                        <tr>
                          <th className="py-1.5 px-2.5 text-left">Account</th>
                          <th className="py-1.5 px-2.5 text-right">Debit</th>
                          <th className="py-1.5 px-2.5 text-right">Credit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(detailModal.data.journalEntry.lines || []).map((l: any) => (
                          <tr key={l.id}>
                            <td className="py-1.5 px-2.5">{l.account?.code} — {l.account?.name}</td>
                            <td className="py-1.5 px-2.5 text-right font-mono">{Number(l.debit) > 0 ? fmtMoney(l.debit) : '—'}</td>
                            <td className="py-1.5 px-2.5 text-right font-mono">{Number(l.credit) > 0 ? fmtMoney(l.credit) : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {(detailModal.data.auditHistory || []).length > 0 && (
                  <div className="space-y-1.5">
                    <h5 className="font-bold text-slate-800">Audit Trail</h5>
                    {(detailModal.data.auditHistory || []).map((a: any) => (
                      <div key={a.id} className="p-2 rounded-lg bg-slate-50 border border-slate-100 flex justify-between">
                        <span><strong>{a.action}</strong> by {a.actorName}{a.reason ? ` — ${a.reason}` : ''}</span>
                        <span className="text-slate-500">{new Date(a.createdAt).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  )
}
