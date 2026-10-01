import { useTranslation } from 'react-i18next';
import { Divider } from 'primereact/divider';

export default function AuthDivider({ text }) {
  const { t } = useTranslation('auth');
  return (
    <Divider align="center" className="my-4">
      <span className="text-500 text-sm">{text ?? t('divider.or')}</span>
    </Divider>
  );
}
