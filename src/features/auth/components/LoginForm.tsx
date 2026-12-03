import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { MotionButton, MotionPresence } from '../../../shared/motion';
import { Surface } from '../../../shared/components/surface/Surface';
import { MotionIcon } from '../../../shared/icons';

export type LoginStatus = 'idle' | 'submitting' | 'success' | 'error';

type Props = {
  employeeCode: string;
  password: string;
  status: LoginStatus;
  error: string;
  notice?: string;
  onEmployeeCodeChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function LoginForm({
  employeeCode,
  password,
  status,
  error,
  notice,
  onEmployeeCodeChange,
  onPasswordChange,
  onSubmit,
}: Props) {
  const [showPassword, setShowPassword] = useState(false);
  const isPending = status === 'submitting' || status === 'success';
  return (
    <Surface
      as="section"
      variant="panel"
      className={`login-experience__panel${status === 'submitting' ? ' is-loading' : ''}`}
      aria-labelledby="login-title"
    >
      <div className="login-panel__heading">
        <span className="login-panel__icon">
          <MotionIcon
            icon={LockKeyhole}
            variant="secure"
            state={status === 'error' || status === 'success' ? status : 'idle'}
            size={19}
          />
        </span>
        <span className="login-panel__eyebrow">CHÀO MỪNG TRỞ LẠI</span>
        <h2 id="login-title">Đăng nhập</h2>
        <div className="login-panel__identity-slot" aria-live="polite">
          <p>Sử dụng mã nhân viên và mật khẩu được cấp.</p>
        </div>
      </div>

      <form className="login-form" onSubmit={onSubmit} noValidate>
        <div className="login-form__field">
          <label htmlFor="login-employee-code"><span>Mã nhân viên</span></label>
          <Surface
            variant="control"
            className="login-form__input-wrap"
            interactive
            data-surface-state={status === 'error' ? 'error' : undefined}
            aria-invalid={status === 'error' || undefined}
          >
            <MotionIcon icon={UserRound} variant="secure" state={status === 'error' ? 'error' : undefined} size={18} />
            <input
              id="login-employee-code"
              name="employeeCode"
              type="text"
              inputMode="numeric"
              autoComplete="username"
              enterKeyHint="next"
              value={employeeCode}
              onChange={(event) => onEmployeeCodeChange(event.target.value.replace(/\D/g, ''))}
              placeholder="Nhập mã được cấp"
              aria-invalid={status === 'error'}
              required
            />
          </Surface>
        </div>

        <div className="login-form__field">
          <label htmlFor="login-password"><span>Mật khẩu</span></label>
          <Surface
            variant="control"
            className="login-form__input-wrap"
            interactive
            data-surface-state={status === 'error' ? 'error' : undefined}
          >
            <MotionIcon icon={LockKeyhole} variant="secure" size={18} />
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              enterKeyHint="go"
              value={password}
              onChange={(event) => onPasswordChange(event.target.value)}
              placeholder="Nhập mật khẩu"
              aria-invalid={status === 'error'}
              aria-describedby={status === 'error' ? 'login-error' : undefined}
              required
            />
            <button className="login-form__password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} aria-pressed={showPassword}>
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </Surface>
        </div>

        <div className="login-form__feedback-slot" aria-live="polite">
          {status === 'error' && (
            <MotionPresence preset="presence" className="login-form__feedback-presence">
              <div className="login-form__error" id="login-error" role="alert">
                <MotionIcon icon={ShieldCheck} variant="secure" state="error" size={17} />
                <span>{error}</span>
              </div>
            </MotionPresence>
          )}
          {status === 'success' && (
            <MotionPresence preset="presence" className="login-form__feedback-presence">
              <div className="login-form__success" role="status">
                <MotionIcon icon={Check} variant="secure" state="success" size={17} />
                <span>Đã xác thực. Đang mở không gian làm việc…</span>
              </div>
            </MotionPresence>
          )}
          {notice && status === 'idle' && (
            <div className="login-form__success" role="status">
              <MotionIcon icon={Check} variant="secure" state="success" size={17} />
              <span>{notice}</span>
            </div>
          )}
        </div>

        <MotionButton
          variant="brand"
          motionState={status === 'submitting'
            ? 'loading'
            : status === 'error' || status === 'success'
              ? status
              : employeeCode.trim() && password ? 'idle' : 'disabled'}
          motionPhase={status === 'submitting' ? 'activate' : 'press'}
          className="login-form__submit ro-button ro-button--primary"
          type="submit"
          disabled={!employeeCode.trim() || !password || isPending}
          data-state={status}
          aria-busy={status === 'submitting'}
        >
          <span>{status === 'submitting' ? 'Đang xác thực' : status === 'success' ? 'Đang mở RetailOS' : 'Đăng nhập'}</span>
          <span className="login-form__submit-icon">
            {status === 'submitting'
              ? <MotionIcon icon={LoaderCircle} variant="secure" state="loading" size={19} />
              : status === 'success'
                ? <MotionIcon icon={Check} variant="secure" state="success" size={19} />
                : <MotionIcon icon={ArrowRight} variant="arrow" size={19} />}
          </span>
        </MotionButton>
      </form>
    </Surface>
  );
}
