import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { ROUTES } from '@/constants/routes';
import { getErrorMessage } from '@/utils/apiError';
import PageLoader from '@/components/common/PageLoader';

/**
 * authen-service redirect về đây sau khi đăng nhập Google/Microsoft:
 *   /oauth2/callback#access_token=...&refresh_token=...&expires_in=...&provider=GOOGLE
 *   /oauth2/callback#error=...
 */
export default function OAuth2CallbackPage() {
  const { completeOAuthLogin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return; // StrictMode gọi effect 2 lần khi dev
    handled.current = true;

    const params = new URLSearchParams(window.location.hash.slice(1));
    // Xóa token khỏi thanh địa chỉ và lịch sử trình duyệt.
    window.history.replaceState(null, '', window.location.pathname);

    const err = params.get('error');
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');

    if (err || !accessToken) {
      setError(err || 'Không nhận được thông tin đăng nhập');
      return;
    }

    completeOAuthLogin({ accessToken, refreshToken })
      .then((user) => {
        toast.success(`Đăng nhập bằng ${params.get('provider') || 'SSO'} thành công. Xin chào ${user.fullName}!`);
        navigate(ROUTES.MAP, { replace: true });
      })
      .catch((e) => setError(getErrorMessage(e)));
  }, [completeOAuthLogin, navigate, toast]);

  if (!error) return <PageLoader message="Đang hoàn tất đăng nhập..." />;

  return (
    <div className="flex flex-column align-items-center justify-content-center gap-3 p-4" style={{ minHeight: '80vh' }}>
      <Message severity="error" text={error} />
      <Button label="Quay lại đăng nhập" icon="pi pi-arrow-left" onClick={() => navigate(ROUTES.LOGIN, { replace: true })} />
    </div>
  );
}
