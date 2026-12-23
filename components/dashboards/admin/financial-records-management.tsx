'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  Landmark,
  BarChart3,
  Receipt,
  BookOpen,
  Scale,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  TrendingUp,
  TrendingDown,
  Loader2,
  Database,
} from 'lucide-react'
import { apiSlice, endpoints } from '@/lib/apiSlice'
import { toast } from 'sonner'
import { FinancialReportsViewer } from './financial-reports-viewer'
import {
  IncomeExpensesAndApprovalsPanel,
  AccountsAndJournalsPanel,
  ReconciliationAndPeriodsPanel,
} from './accounting-operations-panels'
import { FinancePermissionsAndAuditPanel } from './finance-permissions-audit'

const fmtMoney = (v: unknown) =>
  `₦${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

type AccountingTab = 'overview' | 'reports' | 'income-expenses' | 'accounts-journals' | 'reconciliation' | 'permissions-audit'

export function FinancialRecordsManagement() {
  const [activeTab, setActiveTab] = useState<AccountingTab>('overview')
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)

  const [dashboard, setDashboard] = useState<any | null>(null)
  const [coaAccounts, setCoaAccounts] = useState<any[]>([])
  const [financialAccounts, setFinancialAccounts] = useState<any[]>([])
  const [sessions, setSessions] = useState<any[]>([])
  const [classes, setClasses] = useState<any[]>([])
  const [permissions, setPermissions] = useState<any>({})

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [permRes, dashRes, coaRes, finAccRes, sessRes, clsRes] = await Promise.all([
        apiSlice.get<{ success: boolean; data: any }>(endpoints.admin.accountingMyPermissions).catch(() => null),
        apiSlice.get<{ success: boolean; data: any }>(endpoints.admin.accountingDashboard()).catch(() => null),
        apiSlice.get<{ success: boolean; data: any[] }>(endpoints.admin.accountingCoa()).catch(() => null),
        apiSlice.get<{ success: boolean; data: any[] }>(endpoints.admin.accountingFinancialAccounts).catch(() => null),
        apiSlice.get<{ success: boolean; data: any[] }>(endpoints.admin.academicSessions).catch(() => null),
        apiSlice.get<{ success: boolean; classes?: any[]; data?: any[] }>(endpoints.admin.classes).catch(() => null),
      ])

      if (permRes?.success) setPermissions(permRes.data || {})
      if (dashRes?.success) setDashboard(dashRes.data)
      if (coaRes?.success) setCoaAccounts(coaRes.data || [])
      if (finAccRes?.success) setFinancialAccounts(finAccRes.data || [])
      if (sessRes?.success) setSessions(sessRes.data || [])
      if (clsRes) setClasses(clsRes.classes || clsRes.data || [])
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load financial accounting data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const handleSyncLedger = async () => {
    setSyncing(true)
    try {
      const res = await apiSlice.post<{ success: boolean; message?: string }>(endpoints.admin.accountingSyncLedger, {})
      toast.success(res?.message || 'Ledger synchronized with school finance records.')
      loadAll()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to synchronize ledger.')
    } finally {
      setSyncing(false)
    }
  }

  const kpis = dashboard?.kpis || {}

  return (
    <div className="space-y-6 pb-8">
      {/* Executive Header */}
      <div className="bg-gradient-to-r from-[#0b1739] via-[#0f2354] to-[#0b1739] rounded-2xl p-5 text-white shadow-lg border border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-sky-300">
              Ugbekun Double-Entry Accounting & Treasury
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold mt-0.5">
              Financial Accounting & 8 Reports Suite
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              100% live General Ledger balances — balanced double-entry journals, bank reconciliation, period locks & audit-ready exports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {kpis.trialBalanceIsBalanced !== undefined && (
              <span
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                  kpis.trialBalanceIsBalanced && kpis.balanceSheetIsBalanced
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                    : 'bg-rose-500/20 text-rose-200 border border-rose-400/30'
                }`}
              >
                {kpis.trialBalanceIsBalanced && kpis.balanceSheetIsBalanced ? (
                  <><CheckCircle2 size={14} /> Ledger Balanced</>
                ) : (
                  <><AlertTriangle size={14} /> Check Balance Sheet</>
                )}
              </span>
            )}
            {permissions?.canPostJournals && (
              <button
                type="button"
                onClick={handleSyncLedger}
                disabled={syncing}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer border border-white/15"
              >
                {syncing ? <Loader2 size={13} className="animate-spin" /> : <Database size={13} />}
                Sync Legacy Ledger
              </button>
            )}
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-5 flex flex-wrap gap-2">
          {[
            { id: 'overview', label: 'Executive Overview', icon: Landmark },
            { id: 'reports', label: 'All 8 Financial Reports', icon: BarChart3 },
            {
              id: 'income-expenses',
              label: `Income, Expenses & Approvals${kpis.pendingApprovalsCount ? ` (${kpis.pendingApprovalsCount})` : ''}`,
              icon: Receipt,
            },
            { id: 'accounts-journals', label: 'COA, Banks & Journals', icon: BookOpen },
            { id: 'reconciliation', label: 'Reconciliation & Period Locks', icon: Scale },
            { id: 'permissions-audit', label: 'Permissions & Audit Log', icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as AccountingTab)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  active
                    ? 'bg-white text-slate-950 shadow-md'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                <Icon size={14} /> {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* TAB 1: LIVE EXECUTIVE OVERVIEW */}
      {activeTab === 'overview' && (
        loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 flex flex-col items-center gap-2 text-slate-500">
            <Loader2 size={28} className="animate-spin text-blue-600" />
            <p className="text-xs font-semibold">Loading live General Ledger positions...</p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Live KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
                <div className="flex items-center justify-between text-emerald-600">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider">Net School Income</span>
                  <TrendingUp size={16} />
                </div>
                <p className="text-2xl font-extrabold text-slate-900 font-mono mt-2">{fmtMoney(kpis.totalIncome)}</p>
                <p className="text-[11px] text-slate-500 mt-1">Tuition, levies, donations & operating income</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
                <div className="flex items-center justify-between text-rose-600">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider">Total Expenses</span>
                  <TrendingDown size={16} />
                </div>
                <p className="text-2xl font-extrabold text-slate-900 font-mono mt-2">{fmtMoney(kpis.totalExpenses)}</p>
                <p className="text-[11px] text-slate-500 mt-1">All posted operational & staff expenses</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
                <div className="flex items-center justify-between text-blue-600">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider">Net Surplus / (Deficit)</span>
                  <Scale size={16} />
                </div>
                <p className={`text-2xl font-extrabold font-mono mt-2 ${(kpis.netSurplusOrDeficit || 0) >= 0 ? 'text-blue-900' : 'text-rose-700'}`}>
                  {fmtMoney(kpis.netSurplusOrDeficit)}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">Income minus expenses from General Ledger</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
                <div className="flex items-center justify-between text-indigo-600">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider">Cash & Bank Balance</span>
                  <Wallet size={16} />
                </div>
                <p className="text-2xl font-extrabold text-slate-900 font-mono mt-2">{fmtMoney(kpis.totalCashAndBank)}</p>
                <p className="text-[11px] text-slate-500 mt-1">Combined Cash, Bank & Gateway balances</p>
              </div>
            </div>

            {/* Balance Sheet Snapshot & Receivables */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase text-slate-600">Balance Sheet Equation</h3>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between"><span>Total Assets</span><strong className="font-mono">{fmtMoney(kpis.totalAssets)}</strong></div>
                  <div className="flex justify-between"><span>Total Liabilities</span><strong className="font-mono">{fmtMoney(kpis.totalLiabilities)}</strong></div>
                  <div className="flex justify-between"><span>Total Equity & Surplus</span><strong className="font-mono">{fmtMoney(kpis.totalEquity)}</strong></div>
                  <div className="flex justify-between pt-2 border-t border-slate-100 text-amber-800">
                    <span>PTA / Third-Party Trust Held</span>
                    <strong className="font-mono">{fmtMoney(kpis.thirdPartyTrustHeld)}</strong>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase text-slate-600">Student Fee Receivables</h3>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between"><span>Total Fees Billed</span><strong className="font-mono">{fmtMoney(dashboard?.receivablesSummary?.totalBilled)}</strong></div>
                  <div className="flex justify-between text-emerald-700"><span>Fees Collected</span><strong className="font-mono">{fmtMoney(dashboard?.receivablesSummary?.totalCollected)}</strong></div>
                  <div className="flex justify-between text-amber-700"><span>Outstanding Receivables</span><strong className="font-mono">{fmtMoney(dashboard?.receivablesSummary?.totalOutstanding)}</strong></div>
                  <div className="flex justify-between text-slate-600"><span>Discounts & Waivers</span><strong className="font-mono">{fmtMoney((dashboard?.receivablesSummary?.totalDiscounts || 0) + (dashboard?.receivablesSummary?.totalWaivers || 0))}</strong></div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase text-slate-600">Cash, Bank & Gateway Accounts</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('accounts-journals')}
                    className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                  >
                    Manage
                  </button>
                </div>
                <div className="space-y-2">
                  {(dashboard?.financialAccounts || financialAccounts).map((fa: any) => (
                    <div key={fa.id} className="flex items-center justify-between text-xs p-2 rounded-xl bg-slate-50 border border-slate-100">
                      <div>
                        <p className="font-bold text-slate-900">{fa.name}</p>
                        <p className="text-[10px] text-slate-500">{fa.accountType} • GL {fa.glCode || fa.glAccount?.code}</p>
                      </div>
                      <strong className="font-mono text-slate-900">{fmtMoney(fa.currentBalance)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick Launch All 8 Reports */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Generate & Export All 8 Financial Reports</h3>
                <p className="text-xs text-slate-500">
                  Trial Balance, General Ledger, Income Account, Expenses Account, Income & Expenses, Account Statement, Balance Sheet & Transaction Report (PDF, Excel & CSV).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('reports')}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <BarChart3 size={14} /> Open 8-Report Suite
              </button>
            </div>
          </div>
        )
      )}

      {/* TAB 2: ALL 8 FINANCIAL REPORTS */}
      {activeTab === 'reports' && (
        <FinancialReportsViewer
          sessions={sessions}
          classes={classes}
          coaAccounts={coaAccounts}
          financialAccounts={financialAccounts}
        />
      )}

      {/* TAB 3: INCOME, EXPENSES & APPROVALS */}
      {activeTab === 'income-expenses' && (
        <IncomeExpensesAndApprovalsPanel
          coaAccounts={coaAccounts}
          financialAccounts={financialAccounts}
          sessions={sessions}
          permissions={permissions}
          onRefreshAll={loadAll}
        />
      )}

      {/* TAB 4: COA, BANKS, OPENING BALANCES & JOURNALS */}
      {activeTab === 'accounts-journals' && (
        <AccountsAndJournalsPanel
          coaAccounts={coaAccounts}
          financialAccounts={financialAccounts}
          sessions={sessions}
          permissions={permissions}
          onRefreshAll={loadAll}
        />
      )}

      {/* TAB 5: BANK RECONCILIATION & PERIOD LOCKS */}
      {activeTab === 'reconciliation' && (
        <ReconciliationAndPeriodsPanel
          coaAccounts={coaAccounts}
          financialAccounts={financialAccounts}
          sessions={sessions}
          permissions={permissions}
          onRefreshAll={loadAll}
        />
      )}

      {/* TAB 6: PERMISSIONS & AUDIT TRAIL */}
      {activeTab === 'permissions-audit' && (
        <FinancePermissionsAndAuditPanel canManagePermissions={Boolean(permissions?.canManagePermissions)} />
      )}
    </div>
  )
}
