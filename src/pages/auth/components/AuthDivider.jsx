import { Divider } from 'primereact/divider';

export default function AuthDivider({ text = 'hoặc' }) {
  return (
    <Divider align="center" className="my-4">
      <span className="text-500 text-sm">{text}</span>
    </Divider>
  );
}
