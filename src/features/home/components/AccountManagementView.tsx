import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, Check, Copy, KeyRound, Plus, RefreshCw, Shield, UserRound, UserRoundCheck, UserRoundX, Pencil, Trash2 } from 'lucide-react';
import { DEPARTMENTS } from '../../../shared/config/departments';
import type { DepartmentId } from '../../../shared/domain/department';
import type { EmploymentType } from '../../../shared/domain/employee';
import {
  activateEmployeeAccount,
  batchEmployeeAccounts,
  type BatchAccountInput,
  updateEmployeeAccount,
  deleteEmployeeAccount,
  createEmployeeAccount,
  listEmployeeAccounts,
  getEmployeeAccountsRevision,
  resetEmployeePassword,
  suspendEmployeeAccount,
  type ManagedEmployeeAccount,
} from '../../auth/services/employeeAuthGateway';
import { readCachedEmployeeDirectory, writeCachedEmployeeDirectory } from '../../auth/services/employeeAccountDirectoryCache';
import './account-management.css';

type Props = {
  onBack: () => void;
};

export function AccountManagementView({ onBack }: Props) {
  const [accounts, setAccounts] = useState<ManagedEmployeeAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [directoryFreshness, setDirectoryFreshness] = useState<'checking' | 'current' | 'stale' | 'offline'>('checking');
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [confirmAction, setConfirmAction] = useState<{ userId: string; action: 'reset' | 'suspend' | 'activate' | 'delete' } | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showBatch, setShowBatch] = useState(false);
  const [batchText, setBatchText] = useState('');
  const [batchResults, setBatchResults] = useState<Array<{ employeeCode: string; status: string; error?: string; temporaryPassword?: string }>>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [employeeCode, setEmployeeCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [departmentId, setDepartmentId] = useState<DepartmentId>('fmcg');
  const [positionCode, setPositionCode] = useState<NonNullable<ManagedEmployeeAccount['position_code']>>('staff');
  const [employmentType, setEmploymentType] = useState<EmploymentType | ''>('');

  const refresh = useCallback(async () => {
    setError('');
    const cached = await readCachedEmployeeDirectory();
    if (cached) {
      setAccounts(cached.accounts);
      setLoading(false);
      setDirectoryFreshness('checking');
    } else {
      setLoading(true);
      setDirectoryFreshness('checking');
    }

    if (!navigator.onLine) {
      setDirectoryFreshness('offline');
      setLoading(false);
      return;
    }

    const revisionResult = await getEmployeeAccountsRevision();
    if (!revisionResult.ok) {
      setDirectoryFreshness(cached ? 'stale' : 'offline');
      setError(revisionResult.message);
      setLoading(false);
      return;
    }

    if (cached && cached.revision === revisionResult.revision) {
      setDirectoryFreshness('current');
      setLoading(false);
      return;
    }

    const result = await listEmployeeAccounts();
    if (result.ok) {
      const nextAccounts = result.accounts ?? [];
      setAccounts(nextAccounts);
      await writeCachedEmployeeDirectory(revisionResult.revision, nextAccounts);
      setDirectoryFreshness('current');
    } else {
      setDirectoryFreshness(cached ? 'stale' : 'offline');
      setError(result.message);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const updateOnlineState = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', updateOnlineState);
    window.addEventListener('offline', updateOnlineState);
    return () => {
      window.removeEventListener('online', updateOnlineState);
      window.removeEventListener('offline', updateOnlineState);
    };
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const runAction = async (userId: string, action: 'reset' | 'suspend' | 'activate' | 'delete') => {
    setBusyId(userId);
    setError('');
    setSuccess('');
    setTemporaryPassword('');
    setConfirmAction(null);
    const result = action === 'reset'
      ? await resetEmployeePassword(userId)
      : action === 'suspend'
        ? await suspendEmployeeAccount(userId)
        : action === 'activate'
          ? await activateEmployeeAccount(userId)
          : await deleteEmployeeAccount(userId);
    setBusyId('');
    if (!result.ok) {
      setError(result.message);
      return;
    }
    if (result.temporaryPassword) {
      setTemporaryPassword(result.temporaryPassword);
      setSuccess('Mật khẩu tạm chỉ hiển thị lần này. Hãy chuyển cho nhân viên qua kênh nội bộ an toàn.');
    } else {
      setSuccess(action === 'suspend' ? 'Đã khóa tài khoản.' : action === 'activate' ? 'Đã kích hoạt tài khoản.' : action === 'delete' ? 'Đã xóa hoàn toàn tài khoản và danh tính đăng nhập.' : 'Đã cập nhật tài khoản.');
    }
    await refresh();
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusyId('create');
    setError('');
    setSuccess('');
    setTemporaryPassword('');
    const result = editingId
      ? await updateEmployeeAccount(editingId, { displayName: displayName.trim(), departmentId, positionCode, employmentType: positionCode === 'staff' ? (employmentType || null) : null })
      : await createEmployeeAccount({ employeeCode: employeeCode.trim(), displayName: displayName.trim(), departmentId, positionCode, employmentType: positionCode === 'staff' ? (employmentType || null) : null });
    setBusyId('');
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setTemporaryPassword(result.temporaryPassword ?? '');
    setSuccess(editingId ? 'Đã cập nhật hồ sơ nhân viên.' : 'Đã cấp tài khoản. Mật khẩu tạm chỉ hiển thị lần này; hãy chuyển cho nhân viên qua kênh nội bộ an toàn.');
    setEditingId(null);
    setEmployeeCode('');
    setDisplayName('');
    setPositionCode('staff');
    setEmploymentType('');
    setShowCreate(false);
    await refresh();
  };


  const handleBatchSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const lines = batchText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (!lines.length || lines.length > 50) { setError('Batch cần từ 1 đến 50 dòng dữ liệu.'); return; }
    const items: BatchAccountInput[] = [];
    for (let index = 0; index < lines.length; index += 1) {
      const [actionRaw, codeRaw, nameRaw, departmentRaw, positionRaw, employmentRaw, ...extra] = lines[index].split('\t');
      const action = actionRaw?.trim().toLowerCase();
      const employeeCode = codeRaw?.trim();
      const displayName = nameRaw?.trim();
      const departmentId = departmentRaw?.trim().toLowerCase() as DepartmentId;
      const positionCode = positionRaw?.trim().toLowerCase() as NonNullable<ManagedEmployeeAccount['position_code']>;
      const employment = employmentRaw?.trim().toLowerCase();
      const isLifecycleAction = action === 'suspend' || action === 'activate';
      if (extra.length || !['create', 'update', 'suspend', 'activate'].includes(action ?? '') || !/^\d{4,12}$/.test(employeeCode ?? '') || (!isLifecycleAction && (!displayName || !DEPARTMENTS.some((department) => department.id === departmentId) || !['sm', 'dsm', 'tl', 'hs', 'staff'].includes(positionCode) || (positionCode === 'staff' ? !['full_time', 'part_time'].includes(employment ?? '') : employment !== '-' && employment !== '')))) {
        setError(`Dòng ${index + 1} không hợp lệ. Create/update cần 6 cột; suspend/activate chỉ cần action và employeeCode.`);
        return;
      }
      items.push({ action: action as BatchAccountInput['action'], employeeCode: employeeCode!, displayName: displayName ?? '', departmentId, positionCode, employmentType: positionCode === 'staff' ? employment as EmploymentType : null });
    }
    setBusyId('batch'); setError(''); setSuccess(''); setTemporaryPassword(''); setBatchResults([]);
    const result = await batchEmployeeAccounts(items);
    setBusyId('');
    if (!result.ok) { setError(result.message); return; }
    setBatchResults(result.results);
    setSuccess(`Batch hoàn tất: ${result.summary.created} tạo mới, ${result.summary.updated} cập nhật, ${result.summary.suspended} khóa, ${result.summary.activated} kích hoạt, ${result.summary.failed} lỗi.`);
    await refresh();
  };

  const copyTemporaryPassword = async () => {
    if (!temporaryPassword) return;
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      setSuccess('Đã sao chép mật khẩu tạm. Hãy gửi qua kênh nội bộ an toàn.');
    } catch {
      setError('Trình duyệt không cho phép sao chép. Hãy chọn và sao chép mật khẩu hiển thị.');
    }
  };

  const canManage = (account: ManagedEmployeeAccount) => account.role !== 'owner';

  return (
    <section className="scanner-settings-panel account-management" role="dialog" aria-modal="true" aria-labelledby="account-management-title">
      <header className="scanner-settings-header">
        <button type="button" className="scanner-settings-back" onClick={onBack} aria-label="Quay lại cài đặt"><ArrowLeft size={19} /></button>
        <div>
          <span className="scanner-settings-eyebrow">RETAILOS · ACCESS CONTROL</span>
          <h2 id="account-management-title">Quản lý tài khoản</h2>
          <p>Cấp quyền truy cập và kiểm soát trạng thái nhân viên</p>
        </div>
        <span className="account-management__role"><Shield size={14} /> OWNER</span>
      </header>

      <div className="account-management__toolbar">
        <div><strong>{accounts.length}</strong><span>Tài khoản</span></div>
        <button type="button" className="account-management__secondary" onClick={() => void refresh()} disabled={loading}>
          <RefreshCw size={15} /> Làm mới
        </button>
        <button type="button" className="account-management__primary" onClick={() => { setShowCreate((value) => !value); setError(''); setTemporaryPassword(''); }} disabled={!isOnline}>
          <Plus size={16} /> Cấp tài khoản
        </button>
        <button type="button" className="account-management__secondary" onClick={() => { setShowBatch((value) => !value); setError(''); setBatchResults([]); }} disabled={!isOnline}>Batch · 50 dòng</button>
      </div>

      {error && <p className="account-management__message is-error" role="alert">{error}</p>}
      {success && <p className="account-management__message is-success" role="status"><Check size={15} /> {success}</p>}
      {temporaryPassword && (
        <div className="account-management__temporary">
          <div><span>MẬT KHẨU TẠM · CHỈ HIỂN THỊ MỘT LẦN</span><strong>{temporaryPassword}</strong></div>
          <button type="button" onClick={() => void copyTemporaryPassword()} aria-label="Sao chép mật khẩu tạm"><Copy size={17} /></button>
        </div>
      )}


      {showBatch && (
        <form className="account-management__create account-management__batch" onSubmit={handleBatchSubmit}>
          <div className="account-management__section-title"><UserRound size={16} /> Batch cấp mới / cập nhật tài khoản</div>
          <p>Dán dữ liệu từ bảng tính theo 6 cột TAB; tối đa 50 dòng. Mỗi dòng được xử lý độc lập.</p>
          <div className="account-management__batch-format">action · employeeCode · displayName · departmentId · positionCode · employmentType</div>
          <p className="account-management__batch-example">create [TAB] 90000021 [TAB] Nguyễn Văn A [TAB] pg [TAB] staff [TAB] full_time<br />update [TAB] 90000022 [TAB] Trần Văn B [TAB] fmcg [TAB] tl [TAB] -<br />suspend [TAB] 90000023<br />activate [TAB] 90000024</p>
          <textarea value={batchText} onChange={(event) => setBatchText(event.target.value)} rows={7} spellCheck={false} placeholder="create&#9;90000021&#9;Nguyễn Văn A&#9;pg&#9;staff&#9;full_time" />
          <div className="account-management__create-actions">
            <button type="button" className="account-management__secondary" onClick={() => setShowBatch(false)}>Đóng</button>
            <button type="submit" className="account-management__primary" disabled={!isOnline || busyId === 'batch' || !batchText.trim()}>{busyId === 'batch' ? 'Đang xử lý batch…' : 'Thực hiện batch'}</button>
          </div>
          {batchResults.length > 0 && <div className="account-management__batch-results">
            {batchResults.map((result, index) => <div key={`${result.employeeCode}-${index}`}>
              <span>{result.employeeCode} · {result.status === 'created' ? 'Đã tạo' : result.status === 'updated' ? 'Đã cập nhật' : result.status === 'suspended' ? 'Đã khóa' : result.status === 'activated' ? 'Đã kích hoạt' : `Lỗi: ${result.error ?? 'unknown'}`}</span>
              {result.temporaryPassword && <strong>Mật khẩu tạm: {result.temporaryPassword}</strong>}
            </div>)}
          </div>}
        </form>
      )}

      {showCreate && (
        <form className="account-management__create" onSubmit={handleCreate}>
          <div className="account-management__section-title"><UserRound size={16} /> {editingId ? 'Cập nhật hồ sơ nhân viên' : 'Thông tin nhân viên mới'}</div>
          {!editingId && <label>Mã nhân viên
            <input value={employeeCode} onChange={(event) => setEmployeeCode(event.target.value.replace(/\D/g, '').slice(0, 12))} inputMode="numeric" autoComplete="off" minLength={4} maxLength={12} required placeholder="Ví dụ: 20286233" />
          </label>}
          <label>Họ và tên
            <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} autoComplete="off" maxLength={120} required placeholder="Tên hiển thị của nhân viên" />
          </label>
          <div className="account-management__fields">
            <label>Bộ phận
              <select value={departmentId} onChange={(event) => setDepartmentId(event.target.value as DepartmentId)}>
                {DEPARTMENTS.map((department) => <option key={department.id} value={department.id}>{department.label}</option>)}
              </select>
            </label>
            <label>Chức danh
              <select value={positionCode} onChange={(event) => setPositionCode(event.target.value as NonNullable<ManagedEmployeeAccount['position_code']>)}>
                <option value="sm">SM · Store Manager</option>
                <option value="dsm">DSM · Deputy Store Manager</option>
                <option value="tl">TL · Team Lead</option>
                <option value="hs">HS · Hỗ trợ TL</option>
                <option value="staff">Staff</option>
              </select>
            </label>
          </div>
          {positionCode === 'staff' && <label>Hình thức làm việc
            <select required value={employmentType} onChange={(event) => setEmploymentType(event.target.value as EmploymentType | '')}>
              <option value="" disabled>Chọn hình thức làm việc</option>
              <option value="full_time">Full-time</option>
              <option value="part_time">Part-time</option>
            </select>
          </label>}
          <div className="account-management__create-actions">
            <button type="button" className="account-management__secondary" onClick={() => { setShowCreate(false); setEditingId(null); }}>Hủy</button>
            <button type="submit" className="account-management__primary" disabled={!isOnline || busyId === 'create' || (!editingId && employeeCode.trim().length < 4) || !displayName.trim() || (positionCode === 'staff' && !employmentType)}>
              {busyId === 'create' ? 'Đang xử lý…' : editingId ? 'Lưu thay đổi' : 'Tạo tài khoản'}
            </button>
          </div>
        </form>
      )}

      <div className="account-management__list-heading">
        <strong>Danh sách nhân viên</strong>
        <span>{directoryFreshness === 'current' ? 'Đã đồng bộ' : directoryFreshness === 'checking' ? 'Đang kiểm tra thay đổi…' : directoryFreshness === 'offline' ? 'Đang ngoại tuyến · dữ liệu trên thiết bị' : 'Dữ liệu lưu trên thiết bị · chưa xác minh mới nhất'}</span>
      </div>
      <div className="account-management__list">
        {loading ? <p className="account-management__empty">Đang tải danh sách tài khoản…</p>
          : accounts.length === 0 ? <p className="account-management__empty">Chưa có tài khoản nhân viên nào.</p>
            : accounts.map((account) => (
              <article className="account-management__item" key={account.user_id}>
                <div className="account-management__avatar"><UserRound size={18} /></div>
                <div className="account-management__identity">
                  <strong>{account.display_name}</strong>
                  <span>{account.employee_code} · {account.department_id.toUpperCase()}</span>
                  <small>{account.position_code?.toUpperCase() ?? 'OWNER'}{account.position_code === 'staff' && account.employment_type ? ` · ${account.employment_type === 'full_time' ? 'FULL-TIME' : 'PART-TIME'}` : ''} · {account.must_change_password ? 'Chờ đổi mật khẩu' : 'Đã thiết lập mật khẩu'}</small>
                </div>
                <span className={`account-management__status ${account.status === 'active' ? 'is-active' : 'is-suspended'}`}>
                  {account.status === 'active' ? 'Hoạt động' : 'Đã khóa'}
                </span>
                {canManage(account) && (
                  <div className="account-management__actions">
                    {confirmAction?.userId === account.user_id ? (
                      <>
                        <span className="account-management__confirm-label">
                          {confirmAction.action === 'reset' ? 'Cấp mật khẩu mới?' : confirmAction.action === 'suspend' ? 'Khóa tài khoản?' : confirmAction.action === 'delete' ? 'Xóa vĩnh viễn tài khoản?' : 'Mở khóa tài khoản?'}
                        </span>
                        <button type="button" className="is-confirm" aria-label="Xác nhận thao tác tài khoản" disabled={!isOnline || busyId === account.user_id} onClick={() => void runAction(account.user_id, confirmAction.action)}>Xác nhận</button>
                        <button type="button" aria-label="Hủy thao tác tài khoản" onClick={() => setConfirmAction(null)}>Hủy</button>
                      </>
                    ) : (
                      <>
                        <button type="button" title="Chỉnh sửa hồ sơ" aria-label={`Chỉnh sửa ${account.display_name}`} onClick={() => { setEditingId(account.user_id); setDisplayName(account.display_name); setDepartmentId(account.department_id); setPositionCode(account.position_code ?? 'staff'); setEmploymentType(account.employment_type ?? ''); setShowCreate(true); setTemporaryPassword(''); setError(''); }}><Pencil size={15} /></button>
                        <button type="button" title="Cấp lại mật khẩu tạm" aria-label={`Cấp lại mật khẩu cho ${account.display_name}`} disabled={!isOnline || busyId === account.user_id} onClick={() => setConfirmAction({ userId: account.user_id, action: 'reset' })}>
                          <KeyRound size={15} />
                        </button>
                        <button type="button" title="Xóa hoàn toàn tài khoản" aria-label={`Xóa tài khoản ${account.display_name}`} disabled={!isOnline || busyId === account.user_id} onClick={() => setConfirmAction({ userId: account.user_id, action: 'delete' })}><Trash2 size={15} /></button>
                        {account.status === 'active'
                          ? <button type="button" title="Khóa tài khoản" aria-label={`Khóa tài khoản ${account.display_name}`} disabled={!isOnline || busyId === account.user_id} onClick={() => setConfirmAction({ userId: account.user_id, action: 'suspend' })}><UserRoundX size={15} /></button>
                          : <button type="button" title="Kích hoạt tài khoản" aria-label={`Kích hoạt tài khoản ${account.display_name}`} disabled={!isOnline || busyId === account.user_id} onClick={() => setConfirmAction({ userId: account.user_id, action: 'activate' })}><UserRoundCheck size={15} /></button>}
                      </>
                    )}
                  </div>
                )}
              </article>
            ))}
      </div>
      <p className="account-management__footnote">Mật khẩu tạm không được lưu lại. Nhân viên phải đổi mật khẩu trước khi sử dụng các chức năng vận hành. Không gửi mật khẩu qua nhóm chat công khai.</p>
    </section>
  );
}
