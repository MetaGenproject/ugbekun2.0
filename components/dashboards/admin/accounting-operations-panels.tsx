'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  Plus,
  CheckCircle2,
  XCircle,
  Lock,
  Unlock,
  RotateCcw,
  Upload,
  Link2,
  AlertTriangle,
  Landmark,
  BookOpen,
  Scale,
  Settings,
  Loader2,
  Archive,
} from 'lucide-react'
import { apiSlice, endpoints } from '@/lib/apiSlice'
import { toast } from 'sonner'

const fmtMoney = (v: unknown) =>
  `₦${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

interface OpsProps {
  coaAccounts: any[]
  financialAccounts: any[]
  sessions: Array<{ id: number; schoolYear: string; isCurrent?: boolean }>
  permissions: any
  onRefreshAll: () => void
}

export function IncomeExpensesAndApprovalsPanel({ coaAccounts, financialAccounts, sessions, permissions, onRefreshAll }: OpsProps) {
  const [txType, setTxType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE')
  const [glAccountId, setGlAccountId] = useState('')
  const [financialAccountId, setFinancialAccountId] = useState('')
  const [amount, setAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer')
  const [payeeVendor, setPayeeVendor] = useState('')
  const [referenceNo, setReferenceNo] = useState('')
  const [attachmentUrl, setAttachmentUrl] = useState('')
  const [description, setDescription] = useState('')
  const [transactionDate, setTransactionDate] = useState(new Date().toISOString().split('T')[0])
  const [sessionId, setSessionId] = useState('')
  const [termId, setTermId] = useState('1')
  const [isThirdPartyTrust, setIsThirdPartyTrust] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [officeTxList, setOfficeTxList] = useState<any[]>([])
  const [approvals, setApprovals] = useState<any>({ officeTransactions: [], feeRefunds: [], journalEntries: [], totalPending: 0 })
  const [loading, setLoading] = useState(false)

  const filteredGl = coaAccounts.filter((a) =>
    txType === 'INCOME'
      ? a.accountType === 'INCOME' || a.isThirdPartyTrust
      : a.accountType === 'EXPENSE'
  )

  useEffect(() => {
    if (!financialAccountId && financialAccounts.length > 0) {
      setFinancialAccountId(String(financialAccounts[0].id))
    }
    if (!sessionId && sessions.length > 0) {
      const cur = sessions.find((s) => s.isCurrent) || sessions[0]
      setSessionId(String(cur.id))
    }
  }, [financialAccounts, financialAccountId, sessions, sessionId])

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [txRes, appRes] = await Promise.all([
        apiSlice.get<{ success: boolean; data: any[] }>(endpoints.admin.officeTransactions),
        permissions?.canApproveTransactions
          ? apiSlice.get<{ success: boolean; data: any }>(endpoints.admin.accountingApprovals).catch(() => null)
          : Promise.resolve(null),
      ])
      if (txRes?.success) setOfficeTxList(txRes.data || [])
      if (appRes?.success) setApprovals(appRes.data)
    } catch {
      // handled softly
    } finally {
      setLoading(false)
    }
  }, [permissions?.canApproveTransactions])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleRecordEntry = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!amount || Number(amount) <= 0) {
      toast.error('Enter a valid amount greater than zero.')
      return
    }
    if (!description.trim()) {
      toast.error('Description / narration is required.')
      return
    }
    setSubmitting(true)
    try {
      const selectedGl = coaAccounts.find((a) => String(a.id) === glAccountId)
      const res = await apiSlice.post<{ success: boolean; message?: string }>(endpoints.admin.officeTransactions, {
        type: txType,
        voucherHeadName: selectedGl?.name || (txType === 'INCOME' ? 'Other Operating Income' : 'Other Expenses'),
        glAccountId: glAccountId ? Number(glAccountId) : undefined,
        financialAccountId: financialAccountId ? Number(financialAccountId) : undefined,
        amount: Number(amount),
        paymentMethod,
        payeeVendor: payeeVendor.trim() || undefined,
        referenceNo: referenceNo.trim() || undefined,
        attachmentUrl: attachmentUrl.trim() || undefined,
        description: description.trim(),
        transactionDate,
        sessionId: sessionId ? Number(sessionId) : undefined,
        termId: Number(termId),
        isThirdPartyTrust: txType === 'INCOME' ? (isThirdPartyTrust || Boolean(selectedGl?.isThirdPartyTrust)) : false,
      })
      toast.success(res?.message || `${txType === 'INCOME' ? 'Income' : 'Expense'} posted to ledger.`)
      setAmount('')
      setPayeeVendor('')
      setReferenceNo('')
      setAttachmentUrl('')
      setDescription('')
      setIsThirdPartyTrust(false)
      loadData()
      onRefreshAll()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to record entry.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleVoidTx = async (id: number) => {
    const reason = window.prompt('Enter mandatory reason for reversing/voiding this transaction:')
    if (!reason || !reason.trim()) return
    try {
      await apiSlice.post(endpoints.admin.officeTransactionVoid(id), { reason: reason.trim() })
      toast.success('Transaction reversed with balanced audit trail.')
      loadData()
      onRefreshAll()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to reverse transaction.')
    }
  }

  const handleApprovalAction = async (kind: 'tx' | 'refund' | 'journal', id: number, approve: boolean) => {
    let reason = ''
    if (!approve) {
      reason = window.prompt('Enter rejection reason:') || ''
      if (!reason.trim()) return
    }
    try {
      const url =
        kind === 'tx'
          ? approve ? endpoints.admin.approveOfficeTx(id) : endpoints.admin.rejectOfficeTx(id)
          : kind === 'refund'
            ? approve ? endpoints.admin.approveFeeRefund(id) : endpoints.admin.rejectFeeRefund(id)
            : endpoints.admin.accountingJournalApprove(id)
      await apiSlice.post(url, approve ? {} : { reason })
      toast.success(approve ? 'Approved and posted to ledger.' : 'Rejected.')
      loadData()
      onRefreshAll()
    } catch (err: any) {
      toast.error(err?.message || 'Approval action failed.')
    }
  }

  return (
    <div className="space-y-5">
      {/* Pending Approvals Queue */}
      {permissions?.canApproveTransactions && (approvals.totalPending || 0) > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-3">
          <h4 className="text-xs font-extrabold uppercase text-amber-900 flex items-center gap-2">
            <AlertTriangle size={15} /> Pending Approval Queue ({approvals.totalPending})
          </h4>
          <div className="space-y-2">
            {(approvals.officeTransactions || []).map((t: any) => (
              <div key={`tx-${t.id}`} className="bg-white p-3 rounded-xl border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-slate-900">{t.type}: {t.voucherHeadName}</span> — {t.description}
                  <span className="block text-[11px] text-slate-500">Vendor: {t.payeeVendor || '—'} • Amount: <strong className="font-mono text-slate-900">{fmtMoney(t.amount)}</strong></span>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => handleApprovalAction('tx', t.id, true)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold flex items-center gap-1 cursor-pointer">
                    <CheckCircle2 size={13} /> Approve
                  </button>
                  <button type="button" onClick={() => handleApprovalAction('tx', t.id, false)} className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold flex items-center gap-1 cursor-pointer">
                    <XCircle size={13} /> Reject
                  </button>
                </div>
              </div>
            ))}
            {(approvals.feeRefunds || []).map((r: any) => (
              <div key={`ref-${r.id}`} className="bg-white p-3 rounded-xl border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-slate-900">Fee Refund {r.reference}</span> — {r.reason}
                  <span className="block text-[11px] text-slate-500">Amount: <strong className="font-mono text-slate-900">{fmtMoney(r.amount)}</strong></span>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => handleApprovalAction('refund', r.id, true)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold flex items-center gap-1 cursor-pointer">
                    <CheckCircle2 size={13} /> Approve
                  </button>
                  <button type="button" onClick={() => handleApprovalAction('refund', r.id, false)} className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold flex items-center gap-1 cursor-pointer">
                    <XCircle size={13} /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Record Income or Expense Form */}
      {permissions?.canRecordIncomeExpense && (
        <form onSubmit={handleRecordEntry} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-extrabold text-sm text-slate-900">Record School Income or Expense</h4>
              <p className="text-xs text-slate-500">Posts automatically to balanced double-entry journals (instant posting by default).</p>
            </div>
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => { setTxType('EXPENSE'); setGlAccountId(''); setIsThirdPartyTrust(false) }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${txType === 'EXPENSE' ? 'bg-rose-600 text-white' : 'text-slate-600'}`}
              >
                Expense Outflow
              </button>
              <button
                type="button"
                onClick={() => { setTxType('INCOME'); setGlAccountId('') }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${txType === 'INCOME' ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}
              >
                Other Income / Grant / PTA
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-600 mb-1">Ledger Category *</label>
              <select value={glAccountId} onChange={(e) => setGlAccountId(e.target.value)} required className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50">
                <option value="">Select category...</option>
                {filteredGl.map((a) => (
                  <option key={a.id} value={a.id}>{a.code} — {a.name}{a.isThirdPartyTrust ? ' (Trust Liability)' : ''}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Cash / Bank Account *</label>
              <select value={financialAccountId} onChange={(e) => setFinancialAccountId(e.target.value)} required className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50">
                {financialAccounts.map((fa) => (
                  <option key={fa.id} value={fa.id}>{fa.name} ({fa.accountType})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Amount (₦) *</label>
              <input type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required placeholder="0.00" className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-mono font-bold" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Date *</label>
              <input type="date" value={transactionDate} onChange={(e) => setTransactionDate(e.target.value)} required className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">{txType === 'INCOME' ? 'Payer / Donor' : 'Vendor / Payee'}</label>
              <input type="text" value={payeeVendor} onChange={(e) => setPayeeVendor(e.target.value)} placeholder={txType === 'INCOME' ? 'e.g. Alumni Association' : 'e.g. Power Holding / Stationery Ltd'} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Payment Method</label>
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50">
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="POS">POS</option>
                <option value="Cheque">Cheque</option>
                <option value="Online">Online Gateway</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Session</label>
              <select value={sessionId} onChange={(e) => setSessionId(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50">
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>{s.schoolYear}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Term</label>
              <select value={termId} onChange={(e) => setTermId(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50">
                <option value="1">First Term</option>
                <option value="2">Second Term</option>
                <option value="3">Third Term</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block font-bold text-slate-600 mb-1">Description / Narration *</label>
              <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} required placeholder="Detailed reason for voucher..." className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Reference / Voucher No</label>
              <input type="text" value={referenceNo} onChange={(e) => setReferenceNo(e.target.value)} placeholder="Auto-generated if blank" className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Receipt / Supporting Link</label>
              <input type="text" value={attachmentUrl} onChange={(e) => setAttachmentUrl(e.target.value)} placeholder="Optional receipt URL or ref" className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50" />
            </div>
          </div>

          {txType === 'INCOME' && (
            <label className="flex items-center gap-2 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 cursor-pointer">
              <input type="checkbox" checked={isThirdPartyTrust} onChange={(e) => setIsThirdPartyTrust(e.target.checked)} />
              Record as PTA / Third-Party Trust Liability (2110) — excluded from school operating income
            </label>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submitting ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              Post {txType === 'INCOME' ? 'Income Receipt' : 'Expense Voucher'}
            </button>
          </div>
        </form>
      )}

      {/* Recorded Vouchers Register */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
        <h4 className="font-extrabold text-sm text-slate-900">Recorded Non-Fee Income & Expense Vouchers ({officeTxList.length})</h4>
        {loading ? (
          <div className="py-8 flex justify-center"><Loader2 className="animate-spin text-blue-600" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-y border-slate-200 text-[10px] uppercase text-slate-600">
                <tr>
                  <th className="py-2 px-3 text-left">Date</th>
                  <th className="py-2 px-3 text-left">Ref</th>
                  <th className="py-2 px-3 text-left">Type / Head</th>
                  <th className="py-2 px-3 text-left">Payee / Vendor</th>
                  <th className="py-2 px-3 text-left">Description</th>
                  <th className="py-2 px-3 text-right">Amount</th>
                  <th className="py-2 px-3 text-center">Status</th>
                  <th className="py-2 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {officeTxList.slice(0, 50).map((tx: any) => (
                  <tr key={tx.id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 whitespace-nowrap">{tx.transactionDate ? new Date(tx.transactionDate).toISOString().split('T')[0] : '—'}</td>
                    <td className="py-2 px-3 font-mono text-[11px]">{tx.referenceNo || `VCH-${tx.id}`}</td>
                    <td className="py-2 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold mr-1.5 ${tx.type === 'INCOME' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                        {tx.type}
                      </span>
                      <span className="font-semibold">{tx.voucherHeadName}</span>
                    </td>
                    <td className="py-2 px-3 text-slate-600">{tx.payeeVendor || '—'}</td>
                    <td className="py-2 px-3 text-slate-700 max-w-[240px] truncate">{tx.description}</td>
                    <td className="py-2 px-3 text-right font-mono font-bold">{fmtMoney(tx.amount)}</td>
                    <td className="py-2 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        tx.status === 'VOIDED' || tx.approvalStatus === 'REJECTED'
                          ? 'bg-rose-100 text-rose-700'
                          : tx.approvalStatus === 'PENDING_APPROVAL'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        {tx.status === 'VOIDED' ? 'REVERSED' : tx.approvalStatus || tx.status}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right">
                      {tx.status !== 'VOIDED' && permissions?.canRecordIncomeExpense && (
                        <button
                          type="button"
                          onClick={() => handleVoidTx(tx.id)}
                          className="text-rose-600 hover:underline font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw size={12} /> Reverse
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export function AccountsAndJournalsPanel({ coaAccounts, financialAccounts, sessions, permissions, onRefreshAll }: OpsProps) {
  const [subView, setSubView] = useState<'coa' | 'banks' | 'opening' | 'journals'>('coa')
  const [journals, setJournals] = useState<any[]>([])
  const [loadingJournals, setLoadingJournals] = useState(false)

  // New COA form
  const [coaForm, setCoaForm] = useState({ code: '', name: '', accountType: 'EXPENSE', categoryGroup: '', description: '', isThirdPartyTrust: false })
  // New Financial Account form
  const [bankForm, setBankForm] = useState({ name: '', accountType: 'BANK', bankName: '', accountName: '', accountNumber: '', openingBalance: '', isDefault: false })
  // Opening Balance form
  const [openForm, setOpenForm] = useState({ accountId: '', amount: '', entryDate: new Date().toISOString().split('T')[0], description: '' })
  // Manual Journal form
  const [journalDesc, setJournalDesc] = useState('')
  const [journalDate, setJournalDate] = useState(new Date().toISOString().split('T')[0])
  const [journalRef, setJournalRef] = useState('')
  const [journalLines, setJournalLines] = useState([
    { accountId: '', debit: '', credit: '', memo: '' },
    { accountId: '', debit: '', credit: '', memo: '' },
  ])

  const loadJournals = useCallback(async () => {
    setLoadingJournals(true)
    try {
      const res = await apiSlice.get<{ success: boolean; data: any[] }>(endpoints.admin.accountingJournals('?limit=60'))
      if (res?.success) setJournals(res.data || [])
    } finally {
      setLoadingJournals(false)
    }
  }, [])

  useEffect(() => {
    if (subView === 'journals') loadJournals()
  }, [subView, loadJournals])

  const totalDebit = journalLines.reduce((s, l) => s + (Number(l.debit) || 0), 0)
  const totalCredit = journalLines.reduce((s, l) => s + (Number(l.credit) || 0), 0)
  const isJournalBalanced = totalDebit > 0 && Math.abs(totalDebit - totalCredit) < 0.005

  const handleCreateCoa = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await apiSlice.post(endpoints.admin.accountingCoa(), coaForm)
      toast.success(`Account ${coaForm.code} — ${coaForm.name} created.`)
      setCoaForm({ code: '', name: '', accountType: 'EXPENSE', categoryGroup: '', description: '', isThirdPartyTrust: false })
      onRefreshAll()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create account.')
    }
  }

  const handleArchiveCoa = async (id: number) => {
    if (!window.confirm('Archive this custom ledger account? Historical transactions will remain intact.')) return
    try {
      const res = await apiSlice.post<{ success: boolean; message?: string }>(endpoints.admin.accountingCoaArchive(id), {})
      toast.success(res?.message || 'Account archived.')
      onRefreshAll()
    } catch (err: any) {
      toast.error(err?.message || 'Cannot archive account.')
    }
  }

  const handleCreateBank = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await apiSlice.post(endpoints.admin.accountingFinancialAccounts, {
        ...bankForm,
        openingBalance: Number(bankForm.openingBalance || 0),
      })
      toast.success(`Financial account "${bankForm.name}" created.`)
      setBankForm({ name: '', accountType: 'BANK', bankName: '', accountName: '', accountNumber: '', openingBalance: '', isDefault: false })
      onRefreshAll()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create financial account.')
    }
  }

  const handlePostOpening = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await apiSlice.post(endpoints.admin.accountingOpeningBalances, {
        accountId: Number(openForm.accountId),
        amount: Number(openForm.amount),
        entryDate: openForm.entryDate,
        description: openForm.description || undefined,
      })
      toast.success('Opening balance posted to General Ledger.')
      setOpenForm({ accountId: '', amount: '', entryDate: new Date().toISOString().split('T')[0], description: '' })
      onRefreshAll()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to post opening balance.')
    }
  }

  const handlePostJournal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isJournalBalanced) {
      toast.error('Journal entry is unbalanced. Total Debits must equal Total Credits.')
      return
    }
    try {
      const res = await apiSlice.post<{ success: boolean; message?: string }>(endpoints.admin.accountingJournals(), {
        entryDate: journalDate,
        reference: journalRef.trim() || undefined,
        description: journalDesc.trim(),
        lines: journalLines.map((l) => ({
          accountId: Number(l.accountId),
          debit: Number(l.debit || 0),
          credit: Number(l.credit || 0),
          memo: l.memo.trim() || journalDesc.trim(),
        })),
      })
      toast.success(res?.message || 'Manual journal posted.')
      setJournalDesc('')
      setJournalRef('')
      setJournalLines([
        { accountId: '', debit: '', credit: '', memo: '' },
        { accountId: '', debit: '', credit: '', memo: '' },
      ])
      loadJournals()
      onRefreshAll()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to post manual journal.')
    }
  }

  const handleReverseJournal = async (id: number) => {
    const reason = window.prompt('Enter mandatory audit reason for reversing this journal entry:')
    if (!reason || !reason.trim()) return
    try {
      await apiSlice.post(endpoints.admin.accountingJournalReverse(id), { reason: reason.trim() })
      toast.success('Journal entry reversed cleanly.')
      loadJournals()
      onRefreshAll()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to reverse journal.')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'coa', label: 'Chart of Accounts', icon: BookOpen },
          { id: 'banks', label: 'Cash, Bank & Gateway Accounts', icon: Landmark },
          { id: 'opening', label: 'Opening Balances', icon: Scale },
          { id: 'journals', label: 'Manual Journals & Reversals', icon: Plus },
        ].map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubView(t.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border ${
                subView === t.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon size={14} /> {t.label}
            </button>
          )
        })}
      </div>

      {/* CHART OF ACCOUNTS */}
      {subView === 'coa' && (
        <div className="space-y-4">
          {permissions?.canPostJournals && (
            <form onSubmit={handleCreateCoa} className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-6 gap-2.5 text-xs">
              <input required value={coaForm.code} onChange={(e) => setCoaForm({ ...coaForm, code: e.target.value })} placeholder="Code (e.g. 5110)" className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-mono" />
              <input required value={coaForm.name} onChange={(e) => setCoaForm({ ...coaForm, name: e.target.value })} placeholder="Custom Subcategory Name" className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 md:col-span-2" />
              <select value={coaForm.accountType} onChange={(e) => setCoaForm({ ...coaForm, accountType: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-semibold">
                <option value="ASSET">ASSET</option>
                <option value="LIABILITY">LIABILITY</option>
                <option value="EQUITY">EQUITY</option>
                <option value="INCOME">INCOME</option>
                <option value="EXPENSE">EXPENSE</option>
              </select>
              <input value={coaForm.categoryGroup} onChange={(e) => setCoaForm({ ...coaForm, categoryGroup: e.target.value })} placeholder="Group label (optional)" className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer">
                + Add Account
              </button>
            </form>
          )}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-600">
                <tr>
                  <th className="py-2.5 px-3 text-left">Code</th>
                  <th className="py-2.5 px-3 text-left">Account Name</th>
                  <th className="py-2.5 px-3 text-left">Type</th>
                  <th className="py-2.5 px-3 text-left">Normal Bal</th>
                  <th className="py-2.5 px-3 text-right">Current Balance</th>
                  <th className="py-2.5 px-3 text-right">Protection</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coaAccounts.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-mono font-bold text-slate-800">{a.code}</td>
                    <td className="py-2 px-3 font-semibold text-slate-900">
                      {a.name}
                      {a.isThirdPartyTrust && <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">TRUST LIABILITY</span>}
                    </td>
                    <td className="py-2 px-3"><span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold">{a.accountType}</span></td>
                    <td className="py-2 px-3 text-slate-500">{a.normalBalance}</td>
                    <td className="py-2 px-3 text-right font-mono font-bold">{fmtMoney(a.currentBalance)}</td>
                    <td className="py-2 px-3 text-right">
                      {a.isSystem ? (
                        <span className="text-[10px] font-bold text-slate-400">Core Account</span>
                      ) : permissions?.canPostJournals ? (
                        <button type="button" onClick={() => handleArchiveCoa(a.id)} className="text-rose-600 hover:underline text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer">
                          <Archive size={12} /> Archive
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FINANCIAL ACCOUNTS */}
      {subView === 'banks' && (
        <div className="space-y-4">
          {permissions?.canPostJournals && (
            <form onSubmit={handleCreateBank} className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-6 gap-2.5 text-xs">
              <input required value={bankForm.name} onChange={(e) => setBankForm({ ...bankForm, name: e.target.value })} placeholder="Display Name (e.g. Zenith Fees Acct)" className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 md:col-span-2" />
              <select value={bankForm.accountType} onChange={(e) => setBankForm({ ...bankForm, accountType: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-semibold">
                <option value="BANK">Bank Account</option>
                <option value="CASH">Cash Desk</option>
                <option value="PAYMENT_GATEWAY">Payment Gateway</option>
              </select>
              <input value={bankForm.bankName} onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })} placeholder="Bank / Provider Name" className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50" />
              <input value={bankForm.accountNumber} onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })} placeholder="Account Number" className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-mono" />
              <input type="number" step="0.01" min="0" value={bankForm.openingBalance} onChange={(e) => setBankForm({ ...bankForm, openingBalance: e.target.value })} placeholder="Opening Bal (₦)" className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-mono" />
              <div className="md:col-span-6 flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input type="checkbox" checked={bankForm.isDefault} onChange={(e) => setBankForm({ ...bankForm, isDefault: e.target.checked })} />
                  Set as default account for this channel
                </label>
                <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold cursor-pointer">+ Add Financial Account</button>
              </div>
            </form>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {financialAccounts.map((fa) => (
              <div key={fa.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold">{fa.accountType}</span>
                  {fa.isDefault && <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">DEFAULT</span>}
                </div>
                <h5 className="font-extrabold text-sm text-slate-900">{fa.name}</h5>
                <p className="text-[11px] text-slate-500">
                  {fa.bankName || 'School Treasury'} {fa.accountNumber ? `• ${fa.accountNumber}` : ''} • GL {fa.glAccount?.code || fa.glCode}
                </p>
                <p className="text-xl font-extrabold font-mono text-slate-900 pt-1">{fmtMoney(fa.currentBalance)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* OPENING BALANCES */}
      {subView === 'opening' && (
        <form onSubmit={handlePostOpening} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 max-w-2xl">
          <div>
            <h4 className="font-extrabold text-sm text-slate-900">Post Opening Balance</h4>
            <p className="text-xs text-slate-500">Automatically creates a balanced double-entry journal offsetting Opening Capital (3010).</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-600 mb-1">Asset or Liability Account *</label>
              <select required value={openForm.accountId} onChange={(e) => setOpenForm({ ...openForm, accountId: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50">
                <option value="">Select account...</option>
                {coaAccounts.filter((a) => ['ASSET', 'LIABILITY'].includes(a.accountType)).map((a) => (
                  <option key={a.id} value={a.id}>{a.code} — {a.name} ({a.accountType})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Opening Amount (₦) *</label>
              <input required type="number" step="0.01" min="0.01" value={openForm.amount} onChange={(e) => setOpenForm({ ...openForm, amount: e.target.value })} placeholder="0.00" className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-mono font-bold" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Effective Date *</label>
              <input required type="date" value={openForm.entryDate} onChange={(e) => setOpenForm({ ...openForm, entryDate: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Narration</label>
              <input value={openForm.description} onChange={(e) => setOpenForm({ ...openForm, description: e.target.value })} placeholder="e.g. Opening cash balance brought forward" className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50" />
            </div>
          </div>
          <button type="submit" disabled={!permissions?.canPostJournals} className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer disabled:opacity-50">
            Post Opening Balance
          </button>
        </form>
      )}

      {/* MANUAL JOURNALS */}
      {subView === 'journals' && (
        <div className="space-y-4">
          {permissions?.canPostJournals && (
            <form onSubmit={handlePostJournal} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-extrabold text-sm text-slate-900">Create Manual Double-Entry Journal</h4>
                <span className={`px-3 py-1 rounded-full font-bold text-[11px] ${isJournalBalanced ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'}`}>
                  Debits: {fmtMoney(totalDebit)} | Credits: {fmtMoney(totalCredit)} {isJournalBalanced ? '✓ BALANCED' : '✕ UNBALANCED'}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <input required type="date" value={journalDate} onChange={(e) => setJournalDate(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50" />
                <input value={journalRef} onChange={(e) => setJournalRef(e.target.value)} placeholder="Reference (optional)" className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50" />
                <input required value={journalDesc} onChange={(e) => setJournalDesc(e.target.value)} placeholder="Journal narration / reason *" className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50" />
              </div>
              <div className="space-y-2">
                {journalLines.map((line, idx) => (
                  <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                    <select
                      required
                      value={line.accountId}
                      onChange={(e) => setJournalLines((prev) => prev.map((l, i) => (i === idx ? { ...l, accountId: e.target.value } : l)))}
                      className="md:col-span-5 px-2.5 py-2 border border-slate-200 rounded-xl bg-slate-50"
                    >
                      <option value="">Select Account...</option>
                      {coaAccounts.map((a) => (
                        <option key={a.id} value={a.id}>{a.code} — {a.name} ({a.accountType})</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Debit"
                      value={line.debit}
                      onChange={(e) => setJournalLines((prev) => prev.map((l, i) => (i === idx ? { ...l, debit: e.target.value, credit: e.target.value ? '' : l.credit } : l)))}
                      className="md:col-span-2 px-2.5 py-2 border border-slate-200 rounded-xl bg-slate-50 font-mono"
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Credit"
                      value={line.credit}
                      onChange={(e) => setJournalLines((prev) => prev.map((l, i) => (i === idx ? { ...l, credit: e.target.value, debit: e.target.value ? '' : l.debit } : l)))}
                      className="md:col-span-2 px-2.5 py-2 border border-slate-200 rounded-xl bg-slate-50 font-mono"
                    />
                    <input
                      placeholder="Line memo"
                      value={line.memo}
                      onChange={(e) => setJournalLines((prev) => prev.map((l, i) => (i === idx ? { ...l, memo: e.target.value } : l)))}
                      className="md:col-span-3 px-2.5 py-2 border border-slate-200 rounded-xl bg-slate-50"
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-between">
                <button
                  type="button"
                  onClick={() => setJournalLines((prev) => [...prev, { accountId: '', debit: '', credit: '', memo: '' }])}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  + Add Line
                </button>
                <button
                  type="submit"
                  disabled={!isJournalBalanced}
                  className="px-5 py-2 rounded-xl bg-slate-900 text-white font-bold cursor-pointer disabled:opacity-40"
                >
                  Post Balanced Journal
                </button>
              </div>
            </form>
          )}

          {/* Journal History */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <h4 className="font-extrabold text-sm text-slate-900">Recent Journal Entries ({journals.length})</h4>
            {loadingJournals ? (
              <div className="py-8 flex justify-center"><Loader2 className="animate-spin text-blue-600" /></div>
            ) : (
              <div className="space-y-2.5">
                {journals.map((je) => (
                  <div key={je.id} className="border border-slate-200 rounded-xl p-3 text-xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold text-blue-700 mr-2">{je.entryNo}</span>
                        <span className="font-bold text-slate-900">{je.description}</span>
                        <span className="ml-2 text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold">{je.sourceType}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500">{new Date(je.entryDate).toISOString().split('T')[0]}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${je.status === 'POSTED' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                          {je.status}
                        </span>
                        {je.status === 'POSTED' && permissions?.canPostJournals && (
                          <button type="button" onClick={() => handleReverseJournal(je.id)} className="text-rose-600 hover:underline font-bold cursor-pointer">
                            Reverse
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-1 bg-slate-50 rounded-lg p-2">
                      {(je.lines || []).map((l: any) => (
                        <div key={l.id} className="flex justify-between text-[11px]">
                          <span>{l.account?.code} — {l.account?.name}</span>
                          <span className="font-mono font-semibold">
                            {Number(l.debit) > 0 ? `Dr ${fmtMoney(l.debit)}` : `Cr ${fmtMoney(l.credit)}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export function ReconciliationAndPeriodsPanel({ financialAccounts, sessions, permissions, onRefreshAll }: OpsProps) {
  const [selectedFinAccId, setSelectedFinAccId] = useState<string>('')
  const [reconData, setReconData] = useState<any | null>(null)
  const [csvInput, setCsvInput] = useState('')
  const [periods, setPeriods] = useState<any[]>([])
  const [settings, setSettings] = useState<any | null>(null)
  const [periodForm, setPeriodForm] = useState({ name: '', startDate: '', endDate: '', sessionId: '', termId: '1' })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!selectedFinAccId && financialAccounts.length > 0) {
      const bank = financialAccounts.find((a) => a.accountType === 'BANK') || financialAccounts[0]
      setSelectedFinAccId(String(bank.id))
    }
  }, [financialAccounts, selectedFinAccId])

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [recRes, perRes, setRes] = await Promise.all([
        apiSlice.get<{ success: boolean; data: any }>(
          endpoints.admin.accountingReconciliation(selectedFinAccId ? `?financialAccountId=${selectedFinAccId}` : '')
        ),
        apiSlice.get<{ success: boolean; data: any[] }>(endpoints.admin.accountingPeriods),
        apiSlice.get<{ success: boolean; data: any }>(endpoints.admin.accountingSettings),
      ])
      if (recRes?.success) setReconData(recRes.data)
      if (perRes?.success) setPeriods(perRes.data || [])
      if (setRes?.success) setSettings(setRes.data)
    } finally {
      setLoading(false)
    }
  }, [selectedFinAccId])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!csvInput.trim() || !selectedFinAccId) return
    try {
      const res = await apiSlice.post<{ success: boolean; message?: string }>(endpoints.admin.accountingReconciliationImport, {
        financialAccountId: Number(selectedFinAccId),
        csvText: csvInput,
      })
      toast.success(res?.message || 'Bank statement lines imported.')
      setCsvInput('')
      loadAll()
    } catch (err: any) {
      toast.error(err?.message || 'Import failed.')
    }
  }

  const handleMatchLine = async (stmtId: number, journalLineId: number | null) => {
    try {
      await apiSlice.post(endpoints.admin.accountingReconciliationMatch(stmtId), {
        journalLineId,
        matchStatus: journalLineId ? 'MATCHED' : 'UNMATCHED',
      })
      toast.success(journalLineId ? 'Matched statement line to ledger.' : 'Unmatched line.')
      loadAll()
    } catch (err: any) {
      toast.error(err?.message || 'Match failed.')
    }
  }

  const handleCreatePeriod = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await apiSlice.post(endpoints.admin.accountingPeriods, {
        ...periodForm,
        sessionId: periodForm.sessionId ? Number(periodForm.sessionId) : undefined,
        termId: Number(periodForm.termId),
      })
      toast.success('Accounting period created.')
      setPeriodForm({ name: '', startDate: '', endDate: '', sessionId: '', termId: '1' })
      loadAll()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create period.')
    }
  }

  const handleTogglePeriod = async (p: any) => {
    try {
      if (p.status === 'OPEN') {
        if (!window.confirm(`Lock & close "${p.name}"? No further postings will be allowed inside this date range.`)) return
        await apiSlice.post(endpoints.admin.accountingPeriodClose(p.id), {})
        toast.success(`Period "${p.name}" closed and locked.`)
      } else {
        const reason = window.prompt(`Enter mandatory audit reason to reopen "${p.name}":`)
        if (!reason || !reason.trim()) return
        await apiSlice.post(endpoints.admin.accountingPeriodReopen(p.id), { reason: reason.trim() })
        toast.success(`Period "${p.name}" reopened.`)
      }
      loadAll()
      onRefreshAll()
    } catch (err: any) {
      toast.error(err?.message || 'Period update failed.')
    }
  }

  const handleSaveSettings = async (patch: any) => {
    try {
      const res = await apiSlice.put<{ success: boolean; data: any }>(endpoints.admin.accountingSettings, patch)
      if (res?.success) {
        setSettings(res.data)
        toast.success('Finance approval controls updated.')
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update settings.')
    }
  }

  return (
    <div className="space-y-6">
      {/* BANK RECONCILIATION */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-extrabold text-sm text-slate-900">Bank & Gateway Statement Reconciliation</h4>
            <p className="text-xs text-slate-500">Import bank CSV lines, auto-detect duplicates & reference matches, and reconcile against ledger.</p>
          </div>
          <select
            value={selectedFinAccId}
            onChange={(e) => setSelectedFinAccId(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-slate-50 font-bold"
          >
            {financialAccounts.map((fa) => (
              <option key={fa.id} value={fa.id}>{fa.name} ({fa.accountType})</option>
            ))}
          </select>
        </div>

        {reconData?.summary && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">Ledger Balance</span>
              <strong className="font-mono">{fmtMoney(reconData.summary.ledgerBalance)}</strong>
            </div>
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
              <span className="text-[10px] font-bold uppercase text-blue-700 block">Statement Balance</span>
              <strong className="font-mono">{reconData.summary.statementBalance !== null ? fmtMoney(reconData.summary.statementBalance) : '—'}</strong>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <span className="text-[10px] font-bold uppercase text-emerald-700 block">Matched</span>
              <strong>{reconData.summary.matchedCount}</strong>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
              <span className="text-[10px] font-bold uppercase text-amber-800 block">Unmatched / Outstanding</span>
              <strong>{reconData.summary.unmatchedStatementCount} / {reconData.summary.outstandingLedgerCount}</strong>
            </div>
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
              <span className="text-[10px] font-bold uppercase text-rose-700 block">Duplicates Flagged</span>
              <strong>{reconData.summary.duplicateStatementCount}</strong>
            </div>
          </div>
        )}

        {permissions?.canReconcile && (
          <form onSubmit={handleImportCsv} className="space-y-2 text-xs">
            <label className="block font-bold text-slate-700">Import Bank Statement CSV (columns: Date, Reference, Description, Money In, Money Out, Balance)</label>
            <textarea
              rows={3}
              value={csvInput}
              onChange={(e) => setCsvInput(e.target.value)}
              placeholder={`Date,Reference,Description,Money In,Money Out,Balance\n2026-12-20,PAY-0001,Parent Transfer,150000,0,450000`}
              className="w-full p-3 border border-slate-200 rounded-xl bg-slate-50 font-mono text-[11px]"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
              <Upload size={13} /> Import & Auto-Match Statement
            </button>
          </form>
        )}

        {loading ? (
          <div className="py-6 flex justify-center"><Loader2 className="animate-spin text-blue-600" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-y border-slate-200 text-[10px] uppercase text-slate-600">
                <tr>
                  <th className="py-2 px-3 text-left">Date</th>
                  <th className="py-2 px-3 text-left">Ref</th>
                  <th className="py-2 px-3 text-left">Statement Description</th>
                  <th className="py-2 px-3 text-right">Money In</th>
                  <th className="py-2 px-3 text-right">Money Out</th>
                  <th className="py-2 px-3 text-center">Status</th>
                  <th className="py-2 px-3 text-right">Match Ledger Line</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(reconData?.statementLines || []).map((line: any) => (
                  <tr key={line.id}>
                    <td className="py-2 px-3">{new Date(line.statementDate).toISOString().split('T')[0]}</td>
                    <td className="py-2 px-3 font-mono">{line.reference || '—'}</td>
                    <td className="py-2 px-3">{line.description}</td>
                    <td className="py-2 px-3 text-right font-mono text-emerald-700">{Number(line.moneyIn) > 0 ? fmtMoney(line.moneyIn) : '—'}</td>
                    <td className="py-2 px-3 text-right font-mono text-rose-700">{Number(line.moneyOut) > 0 ? fmtMoney(line.moneyOut) : '—'}</td>
                    <td className="py-2 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        line.matchStatus === 'MATCHED' ? 'bg-emerald-100 text-emerald-700' : line.matchStatus === 'DUPLICATE' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
                      }`}>{line.matchStatus}</span>
                    </td>
                    <td className="py-2 px-3 text-right">
                      {line.matchStatus === 'MATCHED' ? (
                        <button type="button" onClick={() => handleMatchLine(line.id, null)} className="text-slate-500 hover:text-rose-600 font-bold cursor-pointer">Unmatch</button>
                      ) : permissions?.canReconcile ? (
                        <select
                          defaultValue=""
                          onChange={(e) => e.target.value && handleMatchLine(line.id, Number(e.target.value))}
                          className="px-2 py-1 border border-slate-200 rounded-lg bg-slate-50 text-[11px] max-w-[180px]"
                        >
                          <option value="">Match to ledger...</option>
                          {(reconData?.ledgerLines || []).filter((jl: any) => !jl.isMatched).map((jl: any) => (
                            <option key={jl.id} value={jl.id}>
                              {jl.reference} ({jl.moneyIn > 0 ? `+${jl.moneyIn}` : `-${jl.moneyOut}`})
                            </option>
                          ))}
                        </select>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* PERIOD CLOSING & APPROVAL CONTROLS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h4 className="font-extrabold text-sm text-slate-900 flex items-center gap-2"><Lock size={15} /> Accounting Period Locks</h4>
          {permissions?.canClosePeriods && (
            <form onSubmit={handleCreatePeriod} className="grid grid-cols-2 gap-2 text-xs">
              <input required placeholder="Period Name (e.g. Q1 / First Term 2026)" value={periodForm.name} onChange={(e) => setPeriodForm({ ...periodForm, name: e.target.value })} className="col-span-2 px-3 py-2 border border-slate-200 rounded-xl bg-slate-50" />
              <input required type="date" value={periodForm.startDate} onChange={(e) => setPeriodForm({ ...periodForm, startDate: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50" />
              <input required type="date" value={periodForm.endDate} onChange={(e) => setPeriodForm({ ...periodForm, endDate: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50" />
              <button type="submit" className="col-span-2 py-2 rounded-xl bg-slate-900 text-white font-bold cursor-pointer">+ Add Accounting Period</button>
            </form>
          )}
          <div className="space-y-2">
            {periods.map((p) => (
              <div key={p.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-slate-900">{p.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {new Date(p.startDate).toISOString().split('T')[0]} → {new Date(p.endDate).toISOString().split('T')[0]}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.status === 'CLOSED' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                    {p.status}
                  </span>
                  {permissions?.canClosePeriods && (
                    <button type="button" onClick={() => handleTogglePeriod(p)} className="px-2.5 py-1 rounded-lg border border-slate-200 font-bold hover:bg-slate-50 flex items-center gap-1 cursor-pointer">
                      {p.status === 'OPEN' ? <><Lock size={12} /> Close</> : <><Unlock size={12} /> Reopen</>}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FINANCE APPROVAL SETTINGS */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h4 className="font-extrabold text-sm text-slate-900 flex items-center gap-2"><Settings size={15} /> Posting & Approval Controls</h4>
          <p className="text-xs text-slate-500">
            Expenses and refunds default to instant posting for authorized Bursar/Admin users. Toggle opt-in approval gates below when dual control is desired.
          </p>
          {settings && (
            <div className="space-y-3 text-xs">
              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <span className="font-bold text-slate-800">Require approval before posting Expenses</span>
                <input
                  type="checkbox"
                  disabled={!permissions?.canClosePeriods}
                  checked={Boolean(settings.requireExpenseApproval)}
                  onChange={(e) => handleSaveSettings({ requireExpenseApproval: e.target.checked })}
                />
              </label>
              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <span className="font-bold text-slate-800">Require approval before posting Fee Refunds</span>
                <input
                  type="checkbox"
                  disabled={!permissions?.canClosePeriods}
                  checked={Boolean(settings.requireRefundApproval)}
                  onChange={(e) => handleSaveSettings({ requireRefundApproval: e.target.checked })}
                />
              </label>
              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <span className="font-bold text-slate-800">Require approval before posting Manual Journals</span>
                <input
                  type="checkbox"
                  disabled={!permissions?.canClosePeriods}
                  checked={Boolean(settings.requireJournalApproval)}
                  onChange={(e) => handleSaveSettings({ requireJournalApproval: e.target.checked })}
                />
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

