import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { EmployeeSession } from '../../../shared/domain/employee';
import { LoginDock } from '../components/LoginDock';
import { LoginForm, type LoginStatus } from '../components/LoginForm';
import { LoginHero } from '../components/LoginHero';
import { FirstPasswordChange } from '../components/FirstPasswordChange';
import { authenticateEmployee, changeEmployeePassword, signOutCurrentDevice, type EmployeeAuthProfile } from '../services/employeeAuthGateway';
import { supabaseClient } from '../services/supabaseClient';
import { registerPwaUpdateBlocker } from '../../../shared/pwa/updateSafety';
import { getMotionOrigin, MotionPage, useMotionState } from '../../../shared/motion';
import type { MotionOrigin } from '../../../shared/motion';
import '../../../styles/login-experience.css';
import '../../../styles/login-compact-landscape.css';

type Props = {
  onAuthenticated: (session: EmployeeSession, origin?: MotionOrigin) => void;
};

export default function LoginExperience({ onAuthenticated }: Props) {
  const [employeeCode, setEmployeeCode] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<LoginStatus>('idle');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pendingSession, setPendingSession] = useState<EmployeeSession | null>(null);
  const [pendingOrigin, setPendingOrigin] = useState<MotionOrigin | null>(null);
  const [passwordChangeProfile, setPasswordChangeProfile] = useState<EmployeeAuthProfile | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const transitionTimer = useRef<number | null>(null);
  const { prefersReducedMotion } = useMotionState();

  useEffect(() => registerPwaUpdateBlocker('auth-login-flow', () => {
    if (status === 'submitting') return 'Đang xử lý xác thực hoặc đổi mật khẩu. Hãy chờ thao tác hoàn tất trước khi cập nhật.';
    if (status === 'success' || pendingSession) return 'Đang hoàn tất đăng nhập và mở RetailOS. Hãy chờ chuyển trang trước khi cập nhật.';
    if (passwordChangeProfile) return 'Đang ở quy trình đổi mật khẩu bắt buộc. Hãy hoàn tất quy trình trước khi cập nhật.';
    return null;
  }), [passwordChangeProfile, pendingSession, status]);

  useEffect(() => {
    if (!pendingSession) return;
    transitionTimer.current = window.setTimeout(() => {
      onAuthenticated(pendingSession, pendingOrigin ?? undefined);
    }, prefersReducedMotion ? 0 : 180);
    return () => {
      if (transitionTimer.current !== null) {
        window.clearTimeout(transitionTimer.current);
        transitionTimer.current = null;
      }
    };
  }, [onAuthenticated, pendingOrigin, pendingSession, prefersReducedMotion]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === 'submitting' || status === 'success' || passwordChangeProfile) return;

    setStatus('submitting');
    setError('');
    setNotice('');
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const submitButton = submitter instanceof HTMLElement
      ? submitter
      : event.currentTarget.querySelector<HTMLButtonElement>('.login-form__submit');
    setPendingOrigin(submitButton ? getMotionOrigin(submitButton) : null);
    const submittedCode = employeeCode.trim();
    const submittedPassword = password;

    // Let the pressed/loading state paint before the network request starts.
    window.setTimeout(() => {
      void (async () => {
        const result = await authenticateEmployee({
          employeeCode: submittedCode,
          password: submittedPassword,
        });
        if (!result.ok) {
          setError(result.message);
          setStatus('error');
          setPendingSession(null);
          setPendingOrigin(null);
          return;
        }

        if (result.mustChangePassword) {
          setPasswordChangeProfile(result.profile);
          setStatus('idle');
          setError('');
          return;
        }

        setStatus('success');
        setPendingSession(result.employee);
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      })();
    }, 120);
  };

  const handlePasswordChange = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === 'submitting' || !passwordChangeProfile) return;
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*()_+\\-=[\\]{};':"\\\\|<>?,./`~])[\\s\\S]{8,128}$/.test(newPassword)) {
      setError('Mật khẩu cần từ 8 đến 128 ký tự, gồm chữ thường, chữ in hoa, chữ số và ký tự đặc biệt.');
      setStatus('error');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      setStatus('error');
      return;
    }
    if (newPassword === password) {
      setError('Mật khẩu mới phải khác mật khẩu tạm hiện tại.');
      setStatus('error');
      return;
    }

    setStatus('submitting');
    setError('');
    void (async () => {
      const { data } = await supabaseClient?.auth.getSession() ?? { data: { session: null } };
      if (!data.session?.access_token) {
        setError('Phiên xác thực đã hết hạn. Hãy đăng nhập lại bằng mật khẩu tạm.');
        setStatus('error');
        setPasswordChangeProfile(null);
        await signOutCurrentDevice();
        return;
      }

      const result = await changeEmployeePassword({
        accessToken: data.session.access_token,
        currentPassword: password,
        newPassword,
      });
      if (!result.ok) {
        setError(result.message);
        setStatus('error');
        return;
      }

      await signOutCurrentDevice();
      setPasswordChangeProfile(null);
      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setStatus('idle');
      setNotice('Mật khẩu đã được cập nhật. Hãy đăng nhập lại bằng mật khẩu mới.');
      setPendingSession(null);
      setPendingOrigin(null);
    })();
  };

  const updateEmployeeCode = (value: string) => {
    if (status === 'success' || status === 'submitting' || passwordChangeProfile) return;
    setEmployeeCode(value);
    setPassword('');
    setStatus('idle');
    setError('');
    setNotice('');
    setPendingSession(null);
    setPendingOrigin(null);
  };

  const updatePassword = (value: string) => {
    if (status === 'success' || status === 'submitting') return;
    setPassword(value);
    setStatus('idle');
    setError('');
    setNotice('');
    setPendingSession(null);
    setPendingOrigin(null);
  };

  return (
    <main className={`login-experience${status === 'success' ? ' is-authenticating' : ''}`}>
      <MotionPage phase={status === 'success' ? 'reveal' : 'travel'} className="login-experience__layout">
        <LoginHero />
        {passwordChangeProfile ? (
          <FirstPasswordChange
            employeeName={passwordChangeProfile.display_name}
            newPassword={newPassword}
            confirmPassword={confirmPassword}
            status={status}
            error={error}
            onNewPasswordChange={(value) => {
              setNewPassword(value);
              setStatus('idle');
              setError('');
            }}
            onConfirmPasswordChange={(value) => {
              setConfirmPassword(value);
              setStatus('idle');
              setError('');
            }}
            onSubmit={handlePasswordChange}
          />
        ) : (
          <LoginForm
            employeeCode={employeeCode}
            password={password}
            status={status}
            error={error}
            notice={notice}
            onEmployeeCodeChange={updateEmployeeCode}
            onPasswordChange={updatePassword}
            onSubmit={handleSubmit}
          />
        )}
      </MotionPage>
      <LoginDock />
    </main>
  );
}
