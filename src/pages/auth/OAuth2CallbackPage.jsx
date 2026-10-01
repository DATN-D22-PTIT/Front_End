import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { OAUTH2_CALLBACK_PARAMS, ROUTES } from '@/constants/routes';
import { getErrorMessage } from '@/utils/apiError';
import PageLoader from '@/components/ui/PageLoader';

/**
 * authen-service redirect về đây sau khi đăng nhập Google/Microsoft:
 *   /oauth2/callback#access_token=...&refresh_token=...&expires_in=...&provider=GOOGLE
 *   /oauth2/callback#error_code=auth.social.cancelled&error=<thông báo đã dịch>
 *   /oauth2/callback#error=...   (bản cũ, chỉ có thông báo)
 */

// Mã lỗi backend -> khóa dịch (namespace auth).
const OAUTH_ERROR_KEYS = {
  'auth.social.cancelled': 'oauth.errors.cancelled',
  'auth.social.loginFailed': 'oauth.errors.loginFailed',
  'auth.social.emailExists': 'oauth.errors.emailExists',
  'auth.social.noIdentity': 'oauth.errors.noIdentity',
  'auth.social.providerUnsupported': 'oauth.errors.providerUnsupported',
  'auth.account.locked': 'oauth.errors.accountLocked',
};
// Thông báo backend của các mã này có chứa dữ liệu cụ thể (vd. email) nên ưu tiên hiển thị nguyên văn.
const PREFER_BACKEND_TEXT = ['auth.social.emailExists'];

/** Lỗi hiển thị: { key } dịch khi render (đổi ngôn ngữ vẫn đúng) hoặc { text } nguyên văn từ backend. */
function oauthError(code, text) {
  if (code && text && PREFER_BACKEND_TEXT.includes(code)) return { text };
  if (code && OAUTH_ERROR_KEYS[code]) return { key: OAUTH_ERROR_KEYS[code] };
  if (text) return { text };
  return { key: code ? 'oauth.errors.generic' : 'oauth.noCredentials' };
}
export default function OAuth2CallbackPage() {
  const { t } = useTranslation('auth');
  const { completeOAuthLogin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return; // StrictMode gọi effect 2 lần khi dev
    handled.current = true;

    const params = new URLSearchParams(window.location.hash.slice(1));
    // Xóa token khỏi thanh địa chỉ và lịch sử trình duyệt.
    window.history.replaceState(null, '', window.location.pathname);

    const errorCode = params.get(OAUTH2_CALLBACK_PARAMS.ERROR_CODE);
    const errorText = params.get(OAUTH2_CALLBACK_PARAMS.ERROR);
    const accessToken = params.get(OAUTH2_CALLBACK_PARAMS.ACCESS_TOKEN);
    const refreshToken = params.get(OAUTH2_CALLBACK_PARAMS.REFRESH_TOKEN);

    if (errorCode || errorText || !accessToken) {
      setError(oauthError(errorCode, errorText));
      return;
    }

    completeOAuthLogin({ accessToken, refreshToken })
      .then((user) => {
        toast.success(t('oauth.success', { provider: params.get(OAUTH2_CALLBACK_PARAMS.PROVIDER) || 'SSO', name: user.fullName }));
        navigate(ROUTES.MAP, { replace: true });
      })
      .catch((e) => setError({ text: getErrorMessage(e) }));
  }, [completeOAuthLogin, navigate, toast, t]);

  if (!error) return <PageLoader message={t('oauth.completing')} />;

  return (
    <div className="flex flex-column align-items-center justify-content-center gap-3 p-4 oauth2-callback">
      <Message severity="error" text={error.key ? t(error.key) : error.text} />
      <Button label={t('oauth.backToLogin')} icon="pi pi-arrow-left" onClick={() => navigate(ROUTES.LOGIN, { replace: true })} />
    </div>
  );
}
