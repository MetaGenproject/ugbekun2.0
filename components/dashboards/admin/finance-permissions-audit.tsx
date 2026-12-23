'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { ShieldCheck, History, Loader2, Save, Ban } from 'lucide-react'
import { apiSlice, endpoints } from '@/lib/apiSlice'
import { toast } from 'sonner'

const PERM_COLS = [
  { key: 'canViewReports', label: 'View Reports' },
  { key: 'canCollectFees', label: 'Collect Fees' },
  { key: 'canManageFees', label: 'Manage Fees' },
  { key: 'canRecordIncomeExpense', label: 'Income/Exp' },
  { key: 'canApproveTransactions', label: 'Approve' },
  { key: 'canPostJournals', label: 'Journals/COA' },
  { key: 'canReconcile', label: 'Reconcile' },
  { key: 'canClosePeriods', label: 'Close Periods' },
  { key: 'canManagePermissions', label: 'Delegate' },
]

export function FinancePermissionsAndAuditPanel({ canManagePermissions }: { canManagePermissions: boolean }) {
  const [staffList, setStaffList] = useState<any[]>([])
  const [auditLogs, setAuditLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [savingUserId, setSavingUserId] = useState<number | null>(null)
  const [drafts, setDrafts] = useState<Record<number, Record<string, boolean>>>({})

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [permRes, logRes] = await Promise.all([
        canManagePermissions
          ? apiSlice.get<{ success: boolean; data: any[] }>(endpoints.admin.accountingPermissions).catch(() => null)
          : Promise.resolve(null),
        apiSlice.get<{ success: boolean; data: any[] }>(endpoints.admin.accountingAuditLogs('?limit=80')),
      ])
      if (permRes?.success) {
        setStaffList(permRes.data || [])
        const map: Record<number, Record<string, boolean>> = {}
        for (const s of permRes.data || []) {
          map[s.userId] = { ...s.effectivePermissions }
        }
        setDrafts(map)
      }
      if (logRes?.success) {
        setAuditLogs(logRes.data || [])
      }
    } finally {
      setLoading(false)
    }
  }, [canManagePermissions])

  useEffect(() => {
    loadData()
  }, [loadData])

  const togglePerm = (userId: number, key: string) => {
    setDrafts((prev) => ({
      ...prev,
      [userId]: { ...(prev[userId] || {}), [key]: !prev[userId]?.[key] },
    }))
  }

  const handleSave = async (userId: number) => {
    setSavingUserId(userId)
    try {
      const res = await apiSlice.post<{ success: boolean; message?: string }>(endpoints.admin.accountingPermissions, {
        userId,
        ...(drafts[userId] || {}),
      })
      toast.success(res?.message || 'Permissions saved.')
      loadData()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save permissions.')
    } finally {
      setSavingUserId(null)
    }
  }

  const handleRevoke = async (userId: number, name: string) => {
    if (!window.confirm(`Revoke all school-wide financial permissions for ${name}?`)) return
    setSavingUserId(userId)
    try {
      await apiSlice.delete(endpoints.admin.accountingPermissionRevoke(userId))
      toast.success(`Financial access revoked for ${name}.`)
      loadData()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to revoke access.')
    } finally {
      setSavingUserId(null)
    }
  }

  return (
    <div className="space-y-6">
      {canManagePermissions && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div>
            <h4 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
              <ShieldCheck size={16} className="text-blue-600" /> Role-Based Financial Access & Delegation
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Accountants/Bursars have full operational access by default. Teachers and other staff have zero access unless explicitly granted below. Every grant/revocation is logged in the audit trail.
            </p>
          </div>
          {loading ? (
            <div className="py-6 flex justify-center"><Loader2 className="animate-spin text-blue-600" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-y border-slate-200 text-[10px] uppercase text-slate-600">
                  <tr>
                    <th className="py-2 px-3 text-left">Staff Member</th>
                    <th className="py-2 px-2 text-left">Role</th>
                    {PERM_COLS.map((c) => (
                      <th key={c.key} className="py-2 px-1.5 text-center">{c.label}</th>
                    ))}
                    <th className="py-2 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {staffList.map((s) => (
                    <tr key={s.userId} className="hover:bg-slate-50">
                      <td className="py-2 px-3">
                        <p className="font-bold text-slate-900">{s.name}</p>
                        <p className="text-[10px] text-slate-500">@{s.username}</p>
                      </td>
                      <td className="py-2 px-2">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold">{s.roleLabel}</span>
                      </td>
                      {PERM_COLS.map((c) => (
                        <td key={c.key} className="py-2 px-1.5 text-center">
                          <input
                            type="checkbox"
                            disabled={s.role === 9}
                            checked={Boolean(drafts[s.userId]?.[c.key])}
                            onChange={() => togglePerm(s.userId, c.key)}
                            className="cursor-pointer"
                          />
                        </td>
                      ))}
                      <td className="py-2 px-3 text-right whitespace-nowrap space-x-1.5">
                        {s.role !== 9 && (
                          <>
                            <button
                              type="button"
                              disabled={savingUserId === s.userId}
                              onClick={() => handleSave(s.userId)}
                              className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Save size={11} /> Save
                            </button>
                            <button
                              type="button"
                              disabled={savingUserId === s.userId}
                              onClick={() => handleRevoke(s.userId, s.name)}
                              className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Ban size={11} /> Revoke
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* LIVE FINANCIAL AUDIT LOG */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h4 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
          <History size={16} className="text-slate-600" /> Immutable Financial Audit Trail ({auditLogs.length})
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-y border-slate-200 text-[10px] uppercase text-slate-600">
              <tr>
                <th className="py-2 px-3 text-left">Timestamp</th>
                <th className="py-2 px-3 text-left">Actor</th>
                <th className="py-2 px-3 text-left">Action</th>
                <th className="py-2 px-3 text-left">Entity / Ref</th>
                <th className="py-2 px-3 text-left">Reason / Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="py-2 px-3 whitespace-nowrap text-slate-500">{new Date(log.createdAt).toLocaleString()}</td>
                  <td className="py-2 px-3 font-semibold text-slate-800">{log.actorName}</td>
                  <td className="py-2 px-3"><span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-[10px] font-bold">{log.action}</span></td>
                  <td className="py-2 px-3 font-mono text-[11px]">{log.entityType} {log.reference ? `• ${log.reference}` : log.entityId ? `#${log.entityId}` : ''}</td>
                  <td className="py-2 px-3 text-slate-600">{log.reason || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

