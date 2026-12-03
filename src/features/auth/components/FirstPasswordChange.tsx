import { ArrowRight, Check, LoaderCircle, LockKeyhole, ShieldCheck } from 'lucide-react';
import type { FormEvent } from 'react';
import { MotionButton, MotionPresence } from '../../../shared/motion';
import { Surface } from '../../../shared/components/surface/Surface';
import { MotionIcon } from '../../../shared/icons';
import type { LoginStatus } from './LoginForm';

type Props = {
  employeeName: string;
  newPassword: string;
  confirmPassword: string;
  status: LoginStatus;
  error: string;
  onNewPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function FirstPasswordChange({
  employeeName,
  newPassword,
  confirmPassword,
  status,
  error,
  onNewPasswordChange,
  onConfirmPasswordChange,
  onSubmit,
}: Props) {
  const isPending = status === 'submitting' || status === 'success';
  return (
    <Surface as="section" variant="panel" className={`login-experience__panel${status === 'submitting' ? ' is-loading' : ''}`} aria-labelledby="password-change-title">
      <div className="login-panel__heading">
        <span className="login-panel__icon">
          <MotionIcon icon={LockKeyhole} variant="secure" state={status === 'error' ? 'error' : 'idle'} size={19} />
        </span>
        <span className="login-panel__eyebrow">BẢO MẬT TÀI KHOẢN</span>
        <h2 id="password-change-title">Tạo mật khẩu mới</h2>
        <div className="login-panel__identity-slot">
          <p>Xin chào {employeeName}. Đây là lần đăng nhập đầu tiên, hãy đổi mật khẩu tạm trước khi tiếp tục.</p>
        </div>
      </div>

      <form className="login-form" onSubmit={onSubmit} noValidate>
        <div className="login-form__field">
          <label htmlFor="login-new-password"><span>Mật khẩu mới</span></label>
          <Surface variant="control" className="login-form__input-wrap" interactive data-surface-state={status === 'error' ? 'error' : undefined}>
            <MotionIcon icon={LockKeyhole} variant="secure" size={18} />
            <input
              id="login-new-password"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => onNewPasswordChange(event.target.value)}
              placeholder="Tối thiểu 12 ký tự"
              minLength={12}
              maxLength={128}
              required
            />
          </Surface>
        </div>
        <div className="login-form__field">
          <label htmlFor="login-confirm-password"><span>Xác nhận mật khẩu mới</span></label>
          <Surface variant="control" className="login-form__input-wrap" interactive data-surface-state={status === 'error' ? 'error' : undefined}>
            <MotionIcon icon={LockKeyhole} variant="secure" size={18} />
            <input
              id="login-confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => onConfirmPasswordChange(event.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              minLength={12}
              maxLength={128}
              required
            />
          </Surface>
        </div>
        <div className="login-form__feedback-slot" aria-live="polite">
          {status === 'error' && (
            <MotionPresence preset="presence" className="login-form__feedback-presence">
              <div className="login-form__error" role="alert">
                <MotionIcon icon={ShieldCheck} variant="secure" state="error" size={17} />
                <span>{error}</span>
              </div>
            </MotionPresence>
          )}
          {status === 'success' && (
            <div className="login-form__success" role="status">
              <MotionIcon icon={Check} variant="secure" state="success" size={17} />
              <span>Đã cập nhật mật khẩu. Vui lòng đăng nhập lại.</span>
            </div>
          )}
        </div>
        <MotionButton
          variant="brand"
          motionState={status === 'submitting' ? 'loading' : status === 'error' || status === 'success' ? status : newPassword.length >= 12 && confirmPassword ? 'idle' : 'disabled'}
          motionPhase={status === 'submitting' ? 'activate' : 'press'}
          className="login-form__submit ro-button ro-button--primary"
          type="submit"
          disabled={newPassword.length < 12 || !confirmPassword || isPending}
          data-state={status}
          aria-busy={status === 'submitting'}
        >
          <span>{status === 'submitting' ? 'Đang cập nhật' : 'Đổi mật khẩu'}</span>
          <span className="login-form__submit-icon">
            {status === 'submitting'
              ? <MotionIcon icon={LoaderCircle} variant="secure" state="loading" size={19} />
              : <MotionIcon icon={ArrowRight} variant="arrow" size={19} />}
          </span>
        </MotionButton>
      </form>
    </Surface>
  );
}
